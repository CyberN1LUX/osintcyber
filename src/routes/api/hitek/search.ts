import { createFileRoute } from "@tanstack/react-router";

import { lookupNumber } from "@/lib/api/hitek";
import { apiJson } from "@/lib/api/http";

/** GET /api/hitek/search?number=<phone> */

export const Route = createFileRoute("/api/hitek/search")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const number = (url.searchParams.get("number") ?? "").replace(/[\s\-().]/g, "");

        if (number.length < 8 || number.length > 15) {
          return apiJson({ ok: false, error: "number must have 8-15 digits" }, 400);
        }
        return apiJson(await lookupNumber(number));
      },
    },
  },
});
