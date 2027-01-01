import { rolldown } from "rolldown";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
const entry = "scripts/adventure-local/entry.jsx";
const bundle = await rolldown({
  input: entry,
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
routes.set("/" + entry, ["text/javascript; charset=utf-8", js.code]);
routes.set("/", routes.get("/adventure.html"));
createServer((req, res) => {
  const item = routes.get(req.url.split("?")[0]);
  if (!item || req.method !== "GET") {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, {
    "Content-Type": item[0],
    "Cache-Control": "no-store",
    "Content-Security-Policy":
      "default-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'none'; frame-ancestors 'self'",
  });
  res.end(item[1]);
}).listen(4386, "127.0.0.1", () => console.log("http://127.0.0.1:4386/"));
