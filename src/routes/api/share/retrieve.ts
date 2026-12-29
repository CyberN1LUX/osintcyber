import { createFileRoute } from "@tanstack/react-router";

import { apiJson } from "@/lib/api/http";
import { getShare } from "@/lib/share";

/** GET /api/share/retrieve?token=<token>
 *
 * Returns the shared LookupResult if the token exists and has not expired.
 */
export const Route = createFileRoute("/api/share/retrieve")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const token = url.searchParams.get("token") ?? "";
        if (token.length === 0) {
          return apiJson({ ok: false, error: "token required" }, 400);
        }
        const result = getShare(token);
        if (result === null) {
          return apiJson({ ok: false, error: "link expired or not found" }, 410);
        }
        return apiJson({ ok: true, result });
      },
    },
  },
});
