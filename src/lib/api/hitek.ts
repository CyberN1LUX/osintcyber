/**
 * Node/TS port of the HITEK/ICMR phone lookup (from attached main.py).
 * Runs directly inside the web app server (no separate Python service).
 *
 * Uses DuckDB (httpfs) to query sorted phone index parquet parts from the
 * HuggingFace bucket. Requires the `duckdb` npm package.
 */

import { errorText } from "./http";

type Row = Record<string, unknown>;

function rowText(row: Row, key: string): string {
  const value = row[key];
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" || typeof value === "boolean" || typeof value === "bigint") return String(value);
  return "";
}

const BUCKET = (process.env["ICMR_BUCKET"] ?? "Rdy7d3r/Rdy7d3r-r0x7d3r").trim();
const BUCKET_BASE = `https://huggingface.co/buckets/${BUCKET}/resolve`;
const PHONE_PARTS = 7;
const DUPLICATE_CAP = 2;
const HTTP_TIMEOUT_S = Math.max(1, Math.min(Number(process.env["ICMR_HTTP_TIMEOUT_S"] ?? "3600") || 3600, 2147483));
const HTTP_RETRIES = Math.max(0, Number(process.env["ICMR_HTTP_RETRIES"] ?? "3") || 3);

const PHONE_RANGES: Array<[number | null, number | null]> = [
  [null, 7310463827],
  [7310463827, 8077394733],
  [8077394734, 8780538380],
  [8780538381, 9313336069],
  [9313336069, 9703053944],
  [9703053945, 9990701360],
  [9990701361, null],
];

function bucketUrl(name: string): string {
  return `${BUCKET_BASE}/${name}?download=true`;
}

const REMOTE_PHONE = Array.from({ length: PHONE_PARTS }, (_, i) => bucketUrl(`idx_phone.${i}.parquet`));

function sqlLiteral(value: string): string {
  return "'" + value.replace(/'/g, "''") + "'";
}

function normalizeNumber(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  return digits;
}

function phoneVariants(value: string): string[] {
  const out = [value];
  if (value.length === 12 && value.startsWith("91")) out.push(value.slice(2));
  if (value.length === 11 && value.startsWith("0")) out.push(value.slice(1));
  return [...new Set(out)];
}

function phoneCandidates(value: string): number[] {
  if (!/^\d+$/.test(value)) return Array.from({ length: PHONE_PARTS }, (_, i) => i);
  const n = Number(value);
  const out: number[] = [];
  for (let i = 0; i < PHONE_RANGES.length; i += 1) {
    const range = PHONE_RANGES[i];
    if (range === undefined) continue;
    const [lo, hi] = range;
    if ((lo === null || n >= lo) && (hi === null || n <= hi)) out.push(i);
  }
  return out.length > 0 ? out : Array.from({ length: PHONE_PARTS }, (_, i) => i);
}

function personKey(row: Row): string {
  const ph = rowText(row, "phoneNumber");
  const ad = rowText(row, "aadharNumber");
  if (ph || ad) return `${ph}|${ad}`;
  return `${rowText(row, "name")}|${rowText(row, "fathersName")}`;
}

function capDuplicates(rows: Row[]): Row[] {
  const seen = new Map<string, number>();
  const out: Row[] = [];
  for (const row of rows) {
    const key = personKey(row);
    const n = seen.get(key) ?? 0;
    if (n < DUPLICATE_CAP) {
      seen.set(key, n + 1);
      out.push(row);
    }
  }
  return out;
}

type DuckConn = {
  run: (sql: string, cb: (err: Error | null) => void) => void;
  all: (sql: string, cb: (err: Error | null, rows: Row[]) => void) => void;
};

type DuckDatabase = { connect: () => DuckConn };
type DuckDbModule = { Database: new (path: string) => DuckDatabase };

function isDuckDbModule(value: unknown): value is DuckDbModule {
  if (typeof value !== "object" || value === null) return false;
  const maybe = value as { Database?: unknown };
  return typeof maybe.Database === "function";
}

function resolveDuckDbModule(imported: unknown): DuckDbModule {
  if (isDuckDbModule(imported)) return imported;
  if (typeof imported === "object" && imported !== null) {
    const maybeDefault = (imported as { default?: unknown }).default;
    if (isDuckDbModule(maybeDefault)) return maybeDefault;
  }
  throw new Error("DuckDB module loaded but Database constructor was not found.");
}

let connPromise: Promise<DuckConn> | null = null;

function run(conn: DuckConn, sql: string): Promise<void> {
  return new Promise((resolve, reject) => {
    conn.run(sql, (err) => {
      if (err) {
        reject(err);
        return;
      }
      resolve();
    });
  });
}

function all(conn: DuckConn, sql: string): Promise<Row[]> {
  return new Promise((resolve, reject) => {
    conn.all(sql, (err, rows) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(rows ?? []);
    });
  });
}

async function getConn(): Promise<DuckConn> {
  if (connPromise !== null) return connPromise;
  connPromise = (async () => {
    let imported: unknown;
    try {
      const pkg = "duckdb";
      imported = await import(/* @vite-ignore */ pkg);
    } catch (error) {
      connPromise = null;
      throw new Error(
        `DuckDB dependency is missing. Run "npm install duckdb" in the project. (${errorText(error)})`,
        { cause: error },
      );
    }
    let mod: DuckDbModule;
    try {
      mod = resolveDuckDbModule(imported);
    } catch (error) {
      connPromise = null;
      throw error instanceof Error ? error : new Error(String(error));
    }
    const db = new mod.Database(":memory:");
    const conn = db.connect();
    await run(conn, "INSTALL httpfs; LOAD httpfs;");
    await run(conn, `SET http_timeout = ${HTTP_TIMEOUT_S}`);
    await run(conn, `SET http_retries = ${HTTP_RETRIES}`);
    await run(conn, "SET enable_progress_bar = false");
    return conn;
  })();
  return connPromise;
}

async function queryPhone(value: string): Promise<{ rows: Row[]; rawCount: number; partsQueried: number }> {
  const conn = await getConn();
  const candidates = phoneCandidates(value);
  const paths = candidates.map((i) => REMOTE_PHONE[i]).filter((p): p is string => typeof p === "string");
  const fetchLimit = 20 * DUPLICATE_CAP + 20;
  const sql =
    `SELECT * FROM read_parquet([${paths.map(sqlLiteral).join(", ")}]) ` +
    `WHERE phoneNumber = ${sqlLiteral(value)} LIMIT ${fetchLimit}`;

  try {
    const rows = await all(conn, sql);
    return { rows: capDuplicates(rows).slice(0, 20), rawCount: rows.length, partsQueried: paths.length };
  } catch (error) {
    const msg = errorText(error).toLowerCase();
    const missing = msg.includes("404") || msg.includes("not found") || msg.includes("no files");
    if (missing && paths.length < REMOTE_PHONE.length) {
      const allPaths = REMOTE_PHONE;
      const fallbackSql =
        `SELECT * FROM read_parquet([${allPaths.map(sqlLiteral).join(", ")}]) ` +
        `WHERE phoneNumber = ${sqlLiteral(value)} LIMIT ${fetchLimit}`;
      const rows = await all(conn, fallbackSql);
      return { rows: capDuplicates(rows).slice(0, 20), rawCount: rows.length, partsQueried: allPaths.length };
    }
    throw error;
  }
}

export function status(): Record<string, unknown> {
  return {
    ok: true,
    mode: "embedded-node",
    bucket: BUCKET,
    engine: "duckdb",
  };
}

export async function lookupNumber(number: string): Promise<Record<string, unknown>> {
  const normalized = normalizeNumber(number);
  if (normalized.length < 10 || normalized.length > 15) {
    return { ok: false, error: "number must have 10-15 digits" };
  }

  const started = Date.now();
  try {
    let result: { rows: Row[]; rawCount: number; partsQueried: number } = {
      rows: [],
      rawCount: 0,
      partsQueried: 0,
    };
    let matched = normalized;
    for (const variant of phoneVariants(normalized)) {
      result = await queryPhone(variant);
      if (result.rows.length > 0) {
        matched = variant;
        break;
      }
    }

    if (result.rows.length === 0) {
      return { ok: false, error: "No record found for this number.", status: "not_found", phone: normalized };
    }

    return {
      ok: true,
      phone: matched,
      data: {
        status: "success",
        phone: matched,
        Data: {
          Main_Records: result.rows,
          Alt_Records: [],
        },
        meta: {
          mode: "embedded-node",
          index: "idx_phone",
          parts_queried: result.partsQueried,
          elapsed_ms: Date.now() - started,
          raw_matches: { phoneNumber: result.rawCount, otherNumber: 0, aadharNumber: 0 },
          dedup_cap: DUPLICATE_CAP,
          cached: false,
        },
      },
    };
  } catch (error) {
    return { ok: false, error: `HITEK lookup failed: ${errorText(error)}` };
  }
}
