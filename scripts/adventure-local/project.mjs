import { createServer } from "vite";
import { workspaceDB, id } from "./workspace-db.mjs";
import { randomBytes } from "node:crypto";
import { readFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

const port = 4387,
  host = "127.0.0.1",
  origin = "http://" + host + ":" + port;
const dir = resolve("../adventure-private");
mkdirSync(dir, { recursive: true });
const { db, call } = await workspaceDB();
const sessions = new Map();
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
            const { classId, role, studentId, previewRoster, ...input } = JSON.parse(body);
            // Isolated, in-memory replica. No account credentials or writes to the hosted database.
            await db.query("insert into classes values($1) on conflict do nothing", [classId]);
            await db.query(
              "insert into class_teachers select $1,$2 where not exists(select from class_teachers where teacher_id=$1 and class_id=$2)",
              [id(4), classId],
            );
            for (const [key, value] of Object.entries(previewRoster)) {
              await db.query("insert into students values($1,'6789',$2) on conflict do nothing", [
                key,
                value,
              ]);
              await db.query(
                "insert into class_students select $1,$2 where not exists(select from class_students where student_id=$1 and class_id=$2)",
                [key, classId],
              );
            }
            const sessionKey = classId + studentId;
            const login = role === 2 && !sessions.has(sessionKey);
            if (login) sessions.set(sessionKey, randomBytes(32).toString("hex"));
            const result = await call({
              p_class: classId,
              p_role: role,
              p_actor: role === 2 ? studentId : id(role === 1 ? 4 : 3),
              p_pin: login ? "6789" : null,
              p_fingerprint: role === 2 ? sessions.get(sessionKey) : null,
              p_input: input,
            });
            if (result.denied) return res.writeHead(403).end();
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
