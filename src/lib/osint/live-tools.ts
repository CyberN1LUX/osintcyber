import type { LookupResult, ResultField } from "./mock-data";
import { getTool, type ToolId } from "./tools";

/** Browser-side adapters for the JSON APIs under /api/... */

const LIVE_TOOLS: ReadonlySet<ToolId> = new Set<ToolId>([
  "number",
  "numberIndia",
  "aadhaar",
  "ration",
  "familyId",
  "abha",
  "pmjayId",
  "rationOtp",
]);

const HIDDEN_KEYS: ReadonlySet<string> = new Set([
  "raw",
  "token",
  "tokens",
  "accessToken",
  "access_token",
  "refreshToken",
  "refresh_token",
  "authorization",
  "key",
  "userid",
  "txnId",
  "imeiNo",
  "otp",
  "ok",
  "error_code",
  "errorCode",
  "error_desc",
  "errorDesc",
  "search_status",
  "searchStatus",
  "search_details",
  "searchDetails",
  "query",
  "type_code",
  "state_code",
  "id_type",
  "identifier",
  "photo_url",
  "photo_data_uri",
  "photo",
  "image",
  "avatar",
  "imageUrl",
  "profilePic",
  "rc",
  "rd",
  "rs",
  "trkr",
  "apitrkr",
  "formtrkr",
  "sessionId",
  "access",
  "enhanced",
  "score",
  "ruleName",
  "spamType",
  "nationalFormat",
  "dialingCode",
  "Developer",
  "developer",
  "meta",
  "parts_queried",
  "elapsed_ms",
  "raw_matches",
  "dedup_cap",
  "cached",
  "alt_lookup",
  "raw_count",
  "dedup",
  "searched_fields",
]);

const STRIP_WRAPPER_KEYS: ReadonlySet<string> = new Set([
  "data",
  "cards",
  "beneficiaries",
  "details",
  "result",
  "results",
  "response",
  "pd",
  "phones",
  "addresses",
]);

const PHOTO_KEYS = ["photo_data_uri", "photo_url", "photo", "image", "avatar", "imageUrl", "profilePic"] as const;

const LABEL_OVERRIDES: Readonly<Record<string, string>> = {
  "pmjay id": "PM-JAY ID",
  "abha id": "ABHA ID",
  "ration card number": "Ration Card",
  "state name": "State",
  "card holder": "Card Status",
  "aadhaar last six": "Aadhaar Last 6",
  "year of birth": "Birth Year",
  "relation with head": "Relation",
  "e164 format": "Phone",
  "number type": "Line Type",
  "country code": "Country",
  "phonenumber": "Phone Number",
  "aadharnumber": "Aadhaar Number",
  "othernumber": "Other Number",
  "fathersname": "Father's Name",
  "pincode": "Pincode",
};

export type LiveOptions = {
  state: string;
};

export type StateOption = { state: string; code: string };

export function isLiveTool(toolId: ToolId): boolean {
  return LIVE_TOOLS.has(toolId);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readString(record: Record<string, unknown>, key: string): string {
  const value = record[key];
  return typeof value === "string" ? value.trim() : "";
}

function cleanText(raw: string): string {
  return raw.replace(/^[,\s]+|[,\s]+$/g, "").replace(/\s{2,}/g, " ");
}

function isImageBlobOrUrl(value: string): boolean {
  return (
    value.startsWith("data:image/") ||
    value.startsWith("/api/ayushman/photo") ||
    value.startsWith("http://") && value.includes("/photo") ||
    value.startsWith("https://") && value.includes("/photo")
  );
}

async function fetchJson(url: string): Promise<unknown> {
  const response = await fetch(url, { headers: { accept: "application/json" } });
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new Error(`The API returned an invalid response (${response.status}).`);
  }
  if (!response.ok) {
    const message = isRecord(body) ? readString(body, "error") : "";
    throw new Error(message !== "" ? message : `The API request failed (${response.status}).`);
  }
  return body;
}

async function fetchRecord(url: string): Promise<Record<string, unknown>> {
  const body = await fetchJson(url);
  if (!isRecord(body)) throw new Error("The API returned an unexpected response.");
  return body;
}

function formatLabel(path: string): string {
  const normalized = path
    .replace(/\[(\d+)\]/g, " #$1")
    .replace(/[._-]+/g, " ")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/\s+/g, " ")
    .trim();
  const mapped = LABEL_OVERRIDES[normalized.toLowerCase()];
  if (mapped !== undefined) return mapped;
  return normalized.replace(/\b\w/g, (char) => char.toUpperCase());
}

function asText(value: unknown): string {
  if (typeof value === "string") return cleanText(value);
  if (typeof value === "number" || typeof value === "boolean" || typeof value === "bigint") {
    return String(value);
  }
  return JSON.stringify(value) ?? "";
}

function joinPath(prefix: string, segment: string): string {
  if (STRIP_WRAPPER_KEYS.has(segment)) return prefix;
  return prefix === "" ? segment : `${prefix}.${segment}`;
}

function flatten(value: unknown, prefix = "", depth = 0): ResultField[] {
  if (depth > 5) return [];
  if (Array.isArray(value)) {
    if (value.length === 0) return [];
    const primitives = value.every(
      (item) => typeof item === "string" || typeof item === "number" || typeof item === "boolean",
    );
    if (primitives) {
      const joined = value.map(asText).filter((item) => item !== "").join(", ");
      return joined === "" || prefix === "" ? [] : [{ label: formatLabel(prefix), value: joined }];
    }
    if (value.length === 1) {
      return flatten(value[0], prefix, depth + 1);
    }
    return value.flatMap((item, index) => {
      const nextPrefix = prefix === "" ? `#${index + 1}` : `${prefix}[${index + 1}]`;
      return flatten(item, nextPrefix, depth + 1);
    });
  }
  if (isRecord(value)) {
    return Object.entries(value).flatMap(([key, item]) => {
      if (HIDDEN_KEYS.has(key) || item === null || item === "") return [];
      const path = joinPath(prefix, key);
      if (Array.isArray(item) || isRecord(item)) return flatten(item, path, depth + 1);
      const text = asText(item);
      if (text === "" || isImageBlobOrUrl(text)) return [];
      return [{ label: formatLabel(path), value: text }];
    });
  }
  const text = asText(value);
  if (prefix === "" || text === "" || isImageBlobOrUrl(text)) return [];
  return [{ label: formatLabel(prefix), value: text }];
}

function photosFrom(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(photosFrom);
  if (!isRecord(value)) return [];
  let direct = "";
  for (const key of PHOTO_KEYS) {
    const candidate = readString(value, key);
    if (candidate !== "") {
      direct = candidate;
      break;
    }
  }
  const nested = Object.entries(value)
    .filter(([key]) => !PHOTO_KEYS.some((photoKey) => photoKey === key))
    .flatMap(([, item]) => photosFrom(item));
  return direct === "" ? nested : [direct, ...nested];
}

function pushField(fields: ResultField[], label: string, value: string): void {
  const cleaned = cleanText(value);
  if (cleaned !== "") fields.push({ label, value: cleaned });
}

function formatAyushmanFields(body: Record<string, unknown>): ResultField[] {
  const cardsRaw = body["cards"];
  const cards = Array.isArray(cardsRaw) ? cardsRaw.filter(isRecord) : [];
  const topBeneficiariesRaw = body["beneficiaries"];
  const topBeneficiaries = Array.isArray(topBeneficiariesRaw)
    ? topBeneficiariesRaw.filter(isRecord)
    : [];

  const fields: ResultField[] = [];
  const members: Record<string, unknown>[] = [];

  if (cards.length > 0) {
    const firstCard = cards[0];
    if (firstCard !== undefined) {
      pushField(fields, "Ration Card", readString(firstCard, "ration_card_number"));
      pushField(fields, "State", readString(firstCard, "state_name"));
    }
    for (const card of cards) {
      const cardMembers = card["beneficiaries"];
      if (Array.isArray(cardMembers)) {
        for (const member of cardMembers) {
          if (isRecord(member)) members.push(member);
        }
      }
    }
  } else {
    members.push(...topBeneficiaries);
  }

  members.forEach((member, index) => {
    const prefix = members.length > 1 ? `Member ${index + 1} ` : "";
    pushField(fields, `${prefix}Name`, readString(member, "name"));
    pushField(fields, `${prefix}PM-JAY ID`, readString(member, "pmjay_id"));
    pushField(fields, `${prefix}ABHA ID`, readString(member, "abha_id"));
    pushField(fields, `${prefix}Eligible`, readString(member, "eligible"));
    pushField(fields, `${prefix}Card Status`, readString(member, "card_holder"));
    pushField(fields, `${prefix}Aadhaar Last 6`, readString(member, "aadhaar_last_six"));
    pushField(fields, `${prefix}Gender`, readString(member, "gender"));
    const birthYear = readString(member, "year_of_birth");
    const age = readString(member, "age");
    if (birthYear !== "") {
      pushField(fields, `${prefix}Birth Year`, birthYear);
    } else if (age !== "") {
      pushField(fields, `${prefix}Age`, age);
    }
    pushField(fields, `${prefix}Relation`, readString(member, "relation_with_head"));
    pushField(fields, `${prefix}Address`, readString(member, "address"));
    pushField(fields, `${prefix}Scheme`, readString(member, "scheme"));
  });

  if (fields.length > 0) return fields;
  const fallback = cards.length > 0 ? cards : topBeneficiaries;
  return flatten(fallback);
}

function formatTruecallerFields(payload: unknown): ResultField[] {
  const root = isRecord(payload) && Array.isArray(payload["data"]) ? payload["data"] : payload;
  const records = Array.isArray(root) ? root.filter(isRecord) : isRecord(root) ? [root] : [];
  if (records.length === 0) return flatten(payload);

  const fields: ResultField[] = [];
  records.forEach((person, index) => {
    const prefix = records.length > 1 ? `Match ${index + 1} ` : "";
    pushField(fields, `${prefix}Name`, readString(person, "name"));
    pushField(fields, `${prefix}Gender`, readString(person, "gender"));

    const phones = Array.isArray(person["phones"]) ? person["phones"].filter(isRecord) : [];
    const firstPhone = phones[0];
    if (firstPhone !== undefined) {
      pushField(
        fields,
        `${prefix}Phone`,
        readString(firstPhone, "e164Format") || readString(firstPhone, "nationalFormat"),
      );
      pushField(fields, `${prefix}Carrier`, readString(firstPhone, "carrier"));
      pushField(fields, `${prefix}Line Type`, readString(firstPhone, "numberType"));
    }

    const addresses = Array.isArray(person["addresses"]) ? person["addresses"].filter(isRecord) : [];
    const firstAddr = addresses[0];
    if (firstAddr !== undefined) {
      const addrParts = [
        readString(firstAddr, "street"),
        readString(firstAddr, "city"),
        readString(firstAddr, "countryCode"),
      ].filter((part) => part !== "");
      pushField(fields, `${prefix}Location`, addrParts.join(", "));
      pushField(fields, `${prefix}Timezone`, readString(firstAddr, "timeZone"));
    }

    const internet = Array.isArray(person["internetAddresses"])
      ? person["internetAddresses"].filter(isRecord)
      : [];
    const emails = internet
      .filter((entry) => readString(entry, "service").toLowerCase() === "email")
      .map((entry) => readString(entry, "id"))
      .filter((id) => id !== "");
    if (emails.length > 0) {
      pushField(fields, `${prefix}Email`, emails.join(", "));
    }

    const spam = isRecord(person["spamInfo"]) ? person["spamInfo"] : null;
    if (spam !== null) {
      const spamScore = spam["spamScore"];
      if (typeof spamScore === "number") {
        pushField(fields, `${prefix}Spam Score`, String(spamScore));
      }
    }
  });

  return fields.length > 0 ? fields : flatten(payload);
}

function formatMeraRationFields(body: Record<string, unknown>): ResultField[] {
  const fields: ResultField[] = [];
  pushField(fields, "Ration Card", readString(body, "rationCardNumber"));
  pushField(fields, "Aadhaar", readString(body, "aadhaar"));
  const details = isRecord(body["details"]) ? body["details"] : null;
  if (details !== null) {
    pushField(fields, "Status", readString(details, "status"));
  }
  pushField(fields, "Message", readString(body, "message"));
  return fields.length > 0 ? fields : flatten(body);
}

function hitekRecords(value: unknown): Record<string, unknown>[] {
  if (!isRecord(value)) return [];
  const data = isRecord(value["Data"]) ? value["Data"] : isRecord(value["data"]) ? value["data"] : value;
  const out: Record<string, unknown>[] = [];
  for (const key of ["Main_Records", "Alt_Records", "Aadhar_Records", "results"]) {
    const items = data[key];
    if (Array.isArray(items)) {
      for (const item of items) {
        if (isRecord(item)) out.push(item);
      }
    }
  }
  return out;
}

function formatHitekFields(payload: unknown): ResultField[] {
  const root = isRecord(payload) ? payload : {};
  // payload may be the outer {ok, phone, data:{...hitek body...}} or the hitek body itself
  const hitekBody = isRecord(root["data"]) ? root["data"] : root;
  const records = hitekRecords(hitekBody);
  if (records.length === 0) {
    // Fallback: try flattening the hitek body without meta noise
    return flatten(hitekBody);
  }

  const fields: ResultField[] = [];
  records.forEach((record, index) => {
    const prefix = records.length > 1 ? `Record ${index + 1} ` : "";
    pushField(fields, `${prefix}Name`, readString(record, "name"));
    pushField(fields, `${prefix}Father's Name`, readString(record, "fathersName"));
    pushField(fields, `${prefix}Mobile Number`, readString(record, "phoneNumber"));
    pushField(fields, `${prefix}Other Number`, readString(record, "otherNumber"));
    pushField(fields, `${prefix}Aadhaar Number`, readString(record, "aadharNumber"));
    pushField(fields, `${prefix}Address`, readString(record, "address"));
    pushField(fields, `${prefix}District`, readString(record, "district"));
    pushField(fields, `${prefix}Town`, readString(record, "town"));
    pushField(fields, `${prefix}State`, readString(record, "state"));
    pushField(fields, `${prefix}Pincode`, readString(record, "pincode"));
    pushField(fields, `${prefix}Source`, readString(record, "source"));

    // Include any extra fields not covered above
    for (const [key, value] of Object.entries(record)) {
      if (
        [
          "name",
          "fathersName",
          "phoneNumber",
          "otherNumber",
          "aadharNumber",
          "address",
          "district",
          "town",
          "state",
          "pincode",
          "source",
        ].includes(key)
      ) {
        continue;
      }
      if (HIDDEN_KEYS.has(key) || value === null || value === "") continue;
      const text = asText(value);
      if (text === "" || isImageBlobOrUrl(text)) continue;
      fields.push({ label: `${prefix}${formatLabel(key)}`, value: text });
    }
  });

  return fields;
}

function resultBase(toolId: ToolId, query: string): LookupResult {
  return {
    demo: false,
    notice: "Live API result",
    toolId,
    tool: getTool(toolId)?.name ?? toolId,
    query,
    generatedAt: new Date().toISOString(),
    fields: [],
  };
}

function payloadOf(body: Record<string, unknown>): unknown {
  return isRecord(body["data"]) ? body["data"] : body;
}

export async function fetchStates(): Promise<StateOption[]> {
  const body = await fetchJson("/api/ayushman/states");
  if (!Array.isArray(body)) return [];
  return body.flatMap((item) => {
    if (!isRecord(item)) return [];
    const state = readString(item, "state");
    const code = readString(item, "code");
    return state === "" || code === "" ? [] : [{ state, code }];
  });
}

export function normalizeLivePayload(
  toolId: ToolId,
  body: Record<string, unknown>,
): { fields: ResultField[]; photos: string[] } {
  const payload = payloadOf(body);
  let fields: ResultField[];
  if (toolId === "aadhaar" || toolId === "ration" || toolId === "abha" || toolId === "pmjayId") {
    fields = formatAyushmanFields(body);
  } else if (toolId === "number") {
    fields = formatTruecallerFields(payload);
  } else if (toolId === "numberIndia") {
    fields = formatHitekFields(body);
  } else if (toolId === "rationOtp") {
    fields = formatMeraRationFields(body);
  } else {
    fields = flatten(payload);
  }

  const photoSource =
    toolId === "aadhaar" || toolId === "ration" || toolId === "abha" || toolId === "pmjayId"
      ? (body["cards"] ?? body["beneficiaries"] ?? payload)
      : payload;

  return {
    fields,
    photos: [...new Set(photosFrom(photoSource))],
  };
}

export async function runLiveLookup(
  toolId: ToolId,
  query: string,
  options: LiveOptions,
): Promise<LookupResult> {
  const base = resultBase(toolId, query);
  let body: Record<string, unknown>;

  switch (toolId) {
    case "number":
      body = await fetchRecord(
        `/api/truecaller/search?number=${encodeURIComponent(query)}&country=IN`,
      );
      break;
    case "numberIndia":
      body = await fetchRecord(`/api/hitek/search?number=${encodeURIComponent(query)}`);
      break;
    case "aadhaar":
      body = await fetchRecord(
        `/api/ayushman/aadhaar?id=${encodeURIComponent(query)}&state=${encodeURIComponent(options.state)}`,
      );
      break;
    case "ration":
      body = await fetchRecord(
        `/api/ayushman/ration?id=${encodeURIComponent(query)}&state=${encodeURIComponent(options.state)}`,
      );
      break;
    case "familyId":
      body = await fetchRecord(`/api/family-info/lookup?card=${encodeURIComponent(query)}`);
      break;
    case "abha":
      body = await fetchRecord(
        `/api/ayushman/abha?id=${encodeURIComponent(query)}&state=${encodeURIComponent(options.state)}`,
      );
      break;
    case "pmjayId":
      body = await fetchRecord(
        `/api/ayushman/pmjay-id?id=${encodeURIComponent(query)}&state=${encodeURIComponent(options.state)}`,
      );
      break;
    case "rationOtp":
      body = await fetchRecord(`/api/mera-ration/lookup?aadhaar=${encodeURIComponent(query)}`);
      break;
    default:
      throw new Error(`${getTool(toolId)?.name ?? toolId} is not connected to a live API.`);
  }

  if (body["ok"] === false) {
    const error = readString(body, "error");
    throw new Error(error !== "" ? error : "The lookup did not return any data.");
  }

  const normalized = normalizeLivePayload(toolId, body);
  return {
    ...base,
    fields: normalized.fields,
    photos: normalized.photos,
    raw: body,
  };
}
