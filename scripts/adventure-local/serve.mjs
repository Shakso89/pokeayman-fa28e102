import { rolldown } from "rolldown";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
const workspace = process.argv.includes("--workspace");
const entry = workspace
  ? "scripts/adventure-local/workspace.jsx"
  : "scripts/adventure-local/entry.jsx";
const runtime = workspace ? await import("./workspace-db.mjs") : null;
const database = workspace ? await runtime.workspaceDB() : null;
const { adventure } = await import("../../src/lib/adventure.server.js");
const port = process.argv.includes("--lists")
  ? 4398
  : process.argv.includes("--journey")
    ? 4395
    : process.argv.includes("--races")
      ? 4394
      : process.argv.includes("--class")
        ? 4393
        : process.argv.includes("--check")
          ? 4392
          : workspace
            ? 4391
            : 4386;
const origin = "http://127.0.0.1:" + port;
const bundle = await rolldown({
  input: entry,
  plugins: [
    {
      name: "inline",
      resolveId(n) {
        if (n.endsWith("races.css?inline")) return "races";
        if (n.endsWith(".css?inline")) return "styles";
      },
      async load(n) {
        if (n === "races")
          return (
            "export default " +
            JSON.stringify(await readFile("src/components/adventure/races.css", "utf8"))
          );
        if (n === "styles")
          return (
            "export default " +
            JSON.stringify(await readFile("src/components/adventure/adventure.css", "utf8"))
          );
      },
    },
  ],
  resolve: { modules: [resolve("node_modules"), "node_modules"] },
  transform: { define: { "process.env.NODE_ENV": '"production"' } },
});
const {
  output: [js],
} = await bundle.generate({ format: "iife", minify: true });
await bundle.close();
const routes = new Map();
for (const [path, type] of [
  ["adventure.html", "text/html; charset=utf-8"],
  ["src/components/adventure/adventure.css", "text/css"],
  ...["eevee-cute", "pikachu-happy-lightning", "bulbasaur-winking-cute"].map((id) => [
    "pokeayman/assets/avatars/" + id + ".png",
    "image/png",
  ]),
  ...["fox", "tiger", "lion", "deer", "elephant", "whale"].map((id) => [
    "scripts/adventure-local/audio/" + id + ".wav",
    "audio/wav",
  ]),
  ...["coastal.jpg", "coastal-dark.jpg", "jakarta.woff2"].map((file) => [
    "pokeayman/" + file,
    file.endsWith(".jpg") ? "image/jpeg" : "font/woff2",
  ]),
  ...["fox", "tiger", "deer", "elephant", "whale", "lion"].map((id) => [
    "scripts/adventure-local/img/" + id + ".jpg",
    "image/jpeg",
  ]),
])
  routes.set("/" + path, [
    type,
    await readFile(path.startsWith("pokeayman/") ? "public/" + path : path),
  ]);
async function previewShop() {
  const species = await readFile("public/pokeayman/shop-catalog.js", "utf8");
  const shop = await readFile("public/pokeayman/index.html", "utf8");
  const catalog = shop.slice(
    shop.indexOf("const pokemonCatalog = (() =>"),
    shop.indexOf("let pokemonCatalogHydrated"),
  );
  if (!catalog.includes("return catalog;")) throw Error("Missing shop catalog");
  return (
    species +
    "\n{const getPokemonName=id=>window.pokeaymanShopSpecies[id].name;" +
    catalog +
    "\nwindow.previewCatalog=pokemonCatalog;}\n"
  );
}
routes.set("/scripts/adventure-local/entry.jsx", [
  "text/javascript; charset=utf-8",
  (workspace ? await previewShop() : "") + "\n" + js.code,
]);
routes.set("/", routes.get("/adventure.html"));
createServer(async (req, res) => {
  if (req.headers.host !== "127.0.0.1:" + port) return res.writeHead(403).end();
  if (workspace && req.url === "/api/adventure" && req.method === "POST") {
    try {
      let body = "";
      for await (const part of req) {
        body += part;
        if (body.length > 524288) throw Error();
      }
      const request = new Request(origin + req.url, { method: "POST", headers: req.headers, body });
      const out = await adventure(
        request,
        {
          SUPABASE_URL: "https://local.invalid",
          SUPABASE_SERVICE_ROLE_KEY: "local-only",
          SUPABASE_PUBLISHABLE_KEY: "local-public",
        },
        async (url, opts) => {
          if (url.pathname === "/auth/v1/user")
            return Response.json({
              id: runtime.id(opts.headers.Authorization === "Bearer 0" ? 3 : 4),
            });
          if (url.pathname !== "/rest/v1/rpc/adventure_v3") throw Error();
          return Response.json(await database.call(JSON.parse(opts.body)));
        },
      );
      return res.writeHead(out.status, Object.fromEntries(out.headers)).end(await out.text());
    } catch {
      return res.writeHead(400).end();
    }
  }
  const item = routes.get(req.url.split("?")[0]);
  if (!item || req.method !== "GET") {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, {
    "Content-Type": item[0],
    "Cache-Control": "no-store",
    "Content-Security-Policy":
      "default-src 'self'; img-src 'self' https://cdn.jsdelivr.net https://raw.githubusercontent.com; style-src 'self' 'unsafe-inline'; connect-src 'self'; frame-ancestors 'self'",
  });
  res.end(item[1]);
}).listen(port, "127.0.0.1", () => console.log(origin));
