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
    ["adventure_v2", "adventure_v1"],
    200,
  ]);
});
test("No fallback for new actions, redirects or permission errors", async () => {
  for (const testCase of [
    ["answer", 404, "PGRST202"],
    ["claim", 403, "42501"],
    ["read", 302, ""],
    ["read", 404, "other"],
  ])
    assert.deepEqual(await exercise(...testCase), [["adventure_v2"], 503]);
});
