import { createFileRoute } from "@tanstack/react-router";

import { CLEAR_UNLIMITED_COOKIE, isUnlimited, unlimitedCookie, verifyAccessKey } from "@/lib/access";
import { apiJson, isRecord } from "@/lib/api/http";

/** Server-side owner access session: the key never appears in browser code or UI. */

export const Route = createFileRoute("/api/access")({
  server: {
    handlers: {
      GET: async ({ request }) => apiJson({ unlimited: await isUnlimited(request) }),
      POST: async ({ request }) => {
        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return apiJson({ ok: false }, 400);
        }
        const key = isRecord(body) ? body["key"] : undefined;
        if (!(await verifyAccessKey(key))) return apiJson({ ok: false }, 401);
        const res = apiJson({ ok: true, unlimited: true });
        res.headers.delete("access-control-allow-origin");
        res.headers.set("set-cookie", await unlimitedCookie());
        return res;
      },
      DELETE: async () => {
        const res = apiJson({ ok: true, unlimited: false });
        res.headers.delete("access-control-allow-origin");
        res.headers.set("set-cookie", CLEAR_UNLIMITED_COOKIE);
        return res;
      },
    },
  },
});
