/** Server-only owner access check. Never import from client components. */

const COOKIE = "n1lux-unlimited";
const encoder = new TextEncoder();

function configuredKey(): string {
  return (process.env["N1LUX_ACCESS_KEY"] ?? "").trim();
}

/** Owner deployment flag: no key prompt or secret needed in the browser. */
export function isOwnerSite(): boolean {
  return (process.env["N1LUX_UNLIMITED"] ?? "").trim() === "1";
}

async function digestToken(): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    encoder.encode(`n1lux-access:${configuredKey()}`),
  );
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function verifyAccessKey(raw: unknown): Promise<boolean> {
  const expected = configuredKey();
  const given = typeof raw === "string" ? raw.trim().toUpperCase() : "";
  if (expected === "" || given === "" || given.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < given.length; i += 1) {
    diff |= given.charCodeAt(i) ^ expected.toUpperCase().charCodeAt(i);
  }
  return diff === 0;
}

function readCookie(request: Request): string | null {
  for (const part of (request.headers.get("cookie") ?? "").split(";")) {
    const eq = part.indexOf("=");
    if (eq < 0) continue;
    if (part.slice(0, eq).trim() === COOKIE) return part.slice(eq + 1).trim();
  }
  return null;
}

export async function isUnlimited(request: Request): Promise<boolean> {
  if (isOwnerSite()) return true;
  const key = configuredKey();
  if (key === "") return false;
  return readCookie(request) === (await digestToken());
}

export async function unlimitedCookie(): Promise<string> {
  return `${COOKIE}=${await digestToken()}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000`;
}

export const CLEAR_UNLIMITED_COOKIE = `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
