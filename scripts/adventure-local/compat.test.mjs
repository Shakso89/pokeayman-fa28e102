import { adventure } from "../../src/lib/adventure.server.js";
import assert from "node:assert/strict";
import test from "node:test";
const origin = "https://example.invalid",
  id = crypto.randomUUID();
async function exercise(action, status, code) {
  const calls = [];
  const req = new Request(origin + "/api/adventure", {
    method: "POST",
    headers: { origin, "content-type": "application/json" },
    body: JSON.stringify({ classId: id, studentId: id, action, role: 2, session: "x".repeat(72) }),
  });
  const result = await adventure(
    req,
    { SUPABASE_URL: origin, SUPABASE_SERVICE_ROLE_KEY: "fixture" },
    async (url, o) => {
      assert.equal(o.redirect, "manual");
      calls.push(url.pathname.split("/").pop());
      return calls.length === 1
        ? Response.json({ code }, { status })
        : Response.json({ ok: true, students: { [id]: {} } });
    },
  );
  return [calls, result.status];
}
test("Daily adventure stays available before the assignment migration", async () => {
  assert.deepEqual(await exercise("read", 404, "PGRST202"), [
    ["adventure_v3", "adventure_v2"],
    200,
  ]);
});
test("No fallback for new actions, redirects or permission errors", async () => {
  for (const testCase of [
    ["claim", 404, "PGRST202"],
    ["launch",404,"PGRST202"],
    ["claim", 403, "42501"],
    ["read", 302, ""],
    ["read", 404, "other"],
  ])
    assert.deepEqual(await exercise(...testCase), [["adventure_v3"], 503]);
});

test("Staff identity uses public key and service access only follows verified user", async () => {
  for (const status of [200, 401, 503, 302]) {
    const calls = [];
    const req = new Request(origin + "/api/adventure", {
      method: "POST",
      headers: { origin, "content-type": "application/json", Authorization: "Bearer fixture" },
      body: JSON.stringify({ role: 1, classId: id, action: "read" }),
    });
    const result = await adventure(
      req,
      {
        SUPABASE_URL: origin,
        SUPABASE_PUBLISHABLE_KEY: "public",
        SUPABASE_SERVICE_ROLE_KEY: "private",
      },
      async (url, o) => {
        calls.push([url.pathname, o.headers.apikey, o.redirect]);
        return url.pathname === "/auth/v1/user"
          ? Response.json({ id }, { status })
          : Response.json({ students: {} });
      },
    );
    assert.equal(result.status, [302, 503].includes(status) ? 503 : status);
    assert.deepEqual(calls, [
      ["/auth/v1/user", "public", "manual"],
      ...(status === 200 ? [["/rest/v1/rpc/adventure_v3", "private", "manual"]] : []),
    ]);
  }
});
