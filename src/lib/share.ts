/** Signed, expiring share links for private lookup results.
 *
 * A share is a random, unguessable token stored server-side with a TTL.
 * Anyone holding the token can fetch the result until it expires.
 * No signing key is needed: the token itself is the capability, and it is
 * revoked automatically when the TTL elapses or the server restarts.
 */

import type { LookupResult } from "@/lib/osint/mock-data";

const encoder = new TextEncoder();
const store = new Map<string, { result: LookupResult; expiresAt: number }>();

// Sweep expired entries every minute so memory does not grow forever.
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of store) {
    if (now > entry.expiresAt) store.delete(key);
  }
}, 60_000).unref?.();

function randomToken(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Create a shareable link for a result. Returns the token and full URL. */
export function createShare(
  result: LookupResult,
  { ttlSeconds }: { ttlSeconds?: number } = {},
): { token: string; url: string; expiresAt: number } {
  const token = randomToken();
  const expiresAt = Date.now() + (ttlSeconds ?? 3600) * 1000;
  store.set(token, { result, expiresAt });
  const url = `${typeof window !== "undefined" ? window.location.origin : ""}/api/share/retrieve?token=${token}`;
  return { token, url, expiresAt };
}

/** Retrieve a shared result by token. Returns null if missing or expired. */
export function getShare(token: string): LookupResult | null {
  const entry = store.get(token);
  if (entry === undefined) return null;
  if (Date.now() > entry.expiresAt) {
    store.delete(token);
    return null;
  }
  return entry.result;
}

/** Number of active (non-expired) shares. */
export function activeShares(): number {
  const now = Date.now();
  let count = 0;
  for (const entry of store.values()) {
    if (now <= entry.expiresAt) count += 1;
  }
  return count;
}
