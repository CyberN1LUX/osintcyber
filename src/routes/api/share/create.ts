import { createFileRoute } from "@tanstack/react-router";

import { apiJson, isRecord } from "@/lib/api/http";
import { createShare } from "@/lib/share";
import type { LookupResult } from "@/lib/osint/mock-data";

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
        if (typeof result !== "object" || result === null) {
          return apiJson({ ok: false, error: "result required" }, 400);
        }
        const share = createShare(result as LookupResult, { ttlSeconds });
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
