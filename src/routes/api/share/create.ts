import { createFileRoute } from "@tanstack/react-router";

import { apiJson, isRecord } from "@/lib/api/http";
import { createShare } from "@/lib/share";
import type { LookupResult, ResultField } from "@/lib/osint/mock-data";

function isLookupResult(value: unknown): value is LookupResult {
  if (!isRecord(value)) return false;
  if (typeof value["demo"] !== "boolean") return false;
  if (typeof value["notice"] !== "string") return false;
  if (typeof value["toolId"] !== "string") return false;
  if (typeof value["tool"] !== "string") return false;
  if (typeof value["query"] !== "string") return false;
  if (typeof value["generatedAt"] !== "string") return false;
  if (!Array.isArray(value["fields"])) return false;
  return value["fields"].every(
    (field): field is ResultField =>
      isRecord(field) && typeof field["label"] === "string" && typeof field["value"] === "string"
  );
}

/** POST /api/share/create
 *
 * Body: { result: LookupResult, ttlSeconds?: number }
 * Returns: { token, url, expiresAt }
 */
export const Route = createFileRoute("/api/share/create")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return apiJson({ ok: false, error: "invalid json" }, 400);
        }
        if (!isRecord(body)) {
          return apiJson({ ok: false, error: "invalid body" }, 400);
        }
        const result = body["result"];
        const ttlRaw = body["ttlSeconds"];
        const ttlSeconds =
          typeof ttlRaw === "number" && Number.isFinite(ttlRaw) && ttlRaw > 0 && ttlRaw <= 86400
            ? Math.floor(ttlRaw)
            : 3600;
        if (!isLookupResult(result)) {
          return apiJson({ ok: false, error: "result required" }, 400);
        }
        const share = createShare(result, { ttlSeconds });
        return apiJson({
          ok: true,
          token: share.token,
          url: share.url,
          expiresAt: share.expiresAt,
        });
      },
    },
  },
});
