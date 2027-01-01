import { createServer } from "vite";
import { dailyStore } from "./daily.mjs";
import { readFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

const port = 4387,
  host = "127.0.0.1",
  origin = "http://" + host + ":" + port;
const dir = resolve("../adventure-private");
mkdirSync(dir, { recursive: true });
const daily = dailyStore(resolve(dir, "progress.sqlite"));
const server = await createServer({
  server: { port, host, strictPort: true, open: false },
  plugins: [
    {
      name: "adventure-loopback",
      enforce: "pre",
      transform(code, id) {
        if (id.replaceAll("\\", "/").endsWith("/src/lib/pokeayman-bridge.ts"))
          return {
            code:
              "if(typeof window!== 'undefined'){" +
              readFileSync("public/pokeayman/adventure-readonly.js", "utf8") +
              "}\n" +
              code,
            map: null,
          };
      },
      configureServer(vite) {
        vite.middlewares.use(async (req, res, next) => {
          if (req.headers.host !== host + ":" + port || /adventure-private/i.test(req.url))
            return res.writeHead(403).end();
          if (req.url !== "/__adventure") return next();
          res.setHeader("Cache-Control", "no-store");
          if (
            req.method !== "POST" ||
            req.headers.origin !== origin ||
            req.headers["content-type"] !== "application/json"
          )
            return res.writeHead(403).end();
          try {
            let body = "";
            for await (const chunk of req) {
              body += chunk;
              if (body.length > 80000) throw Error();
            }
            const result = daily(JSON.parse(body));
            res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(result));
          } catch {
            res.writeHead(400).end();
          }
        });
      },
    },
  ],
});
await server.listen();
console.log(origin);
