import { createFileRoute } from "@tanstack/react-router";

// Public browser API keys only. Never return arbitrary environment variables.
export const Route = createFileRoute("/api/public/giphy-config")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const section = new URL(request.url).searchParams.get("section");
        const bindings = (globalThis as typeof globalThis & { __env__?: Record<string, string> })
          .__env__;
        const key =
          section === "grammar"
            ? (bindings?.GIPHY_GRAMMAR_WEB_KEY ?? process.env.GIPHY_GRAMMAR_WEB_KEY)
            : section === "vocabulary"
              ? (bindings?.GIPHY_VOCABULARY_WEB_KEY ?? process.env.GIPHY_VOCABULARY_WEB_KEY)
              : undefined;
        return Response.json(key ? { key } : { message: "GIPHY is not configured." }, {
          status: key ? 200 : 404,
          headers: { "Cache-Control": "no-store", "Cross-Origin-Resource-Policy": "same-origin" },
        });
      },
    },
  },
});
