// Worker only. No service credentials or Supabase error bodies go back to the browser.
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const reply = (status, body = {}) =>
  Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
async function digest(value) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}
export async function adventure(request, env, transport = fetch) {
  if (request.method !== "POST") return reply(405);
  if (
    request.headers.get("origin") !== new URL(request.url).origin ||
    !request.headers.get("content-type")?.startsWith("application/json")
  )
    return reply(403);
  const raw = await request.text();
  if (raw.length > 524288) return reply(413);
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return reply(400);
  }
  const {
    role,
    classId,
    studentId,
    action,
    date,
    revision,
    attempts,
    goal,
    reward,
    active,
    group,
    stage,
  } = data || {};
  if (
    !uuid.test(classId) ||
    ![0, 1, 2].includes(role) ||
    ![
      "read",
      "step",
      "claim",
      "launch",
      "words",
      "settings",
      "assign",
      "allocate",
      "award",
      "answer",
      "close",
      "limit",
      "buddy",
    ].includes(action)
  )
    return reply(400);
  if (
    action === "words" &&
    data.listIds !== undefined &&
    (!Array.isArray(data.listIds) ||
      data.listIds.some((x) => typeof x !== "string" || !x || x.length > 256))
  )
    return reply(400);
  const value = (k) => env?.[k] || globalThis.__env__?.[k] || process.env[k];
  const api = value("SUPABASE_URL"),
    key = value("SUPABASE_SERVICE_ROLE_KEY");
  if (!api || !key || !api.startsWith("https://")) return reply(503);
  try {
    let actor,
      session,
      fingerprint = null,
      pin = null;
    if (role === 2) {
      if (!uuid.test(studentId)) return reply(403);
      actor = studentId;
      if (action === "read" && typeof data.pin === "string" && /^[0-9]{4,6}$/.test(data.pin)) {
        pin = data.pin;
        session = crypto.randomUUID() + crypto.randomUUID();
      } else if (typeof data.session !== "string" || data.session.length !== 72) return reply(403);
      fingerprint = await digest(session || data.session);
    } else {
      const auth = request.headers.get("authorization");
      if (!auth?.startsWith("Bearer ") || ["null", "undefined", ""].includes(auth.slice(7).trim()))
        return reply(401);
      const publicKey =
        value("SUPABASE_PUBLISHABLE_KEY") || import.meta.env?.VITE_SUPABASE_PUBLISHABLE_KEY;
      if (!publicKey) return reply(503);
      const user = await transport(new URL("/auth/v1/user", api), {
        headers: { apikey: publicKey, Authorization: auth },
        redirect: "manual",
      });
      if (user.status !== 200) return reply([401, 403].includes(user.status) ? 401 : 503);
      actor = (await user.json()).id;
      if (!uuid.test(actor)) return reply(401);
    }
    const headers = { "Content-Type": "application/json", apikey: key };
    if (!key.startsWith("sb_secret_")) headers.Authorization = "Bearer " + key;
    const rpcOptions = {
      method: "POST",
      headers,
      redirect: "manual",
      body: JSON.stringify({
        p_role: role,
        p_actor: actor,
        p_class: classId,
        p_pin: pin,
        p_fingerprint: fingerprint,
        p_input: {
          action,
          date,
          revision,
          attempts,
          goal,
          reward,
          active,
          group,
          stage,
          ...Object.fromEntries(
            [
              "teacher",
              "requestId",
              "amount",
              "ceiling",
              "targets",
              "questions",
              "type",
              "title",
              "days",
              "limit",
              "pass",
              "job",
              "index",
              "value",
              "run",
              "offset",
              "buddy",
              "item",
              "listIds",
              "audience",
            ].map((k) => [k, data[k]]),
          ),
        },
      }),
    };
    let response = await transport(new URL("/rest/v1/rpc/adventure_v3", api), rpcOptions);
    if (
      response.status === 404 &&
      ["read", "words", "settings", "step"].includes(action) &&
      (await response.clone().json()).code === "PGRST202"
    ) {
      response = await transport(new URL("/rest/v1/rpc/adventure_v2", api), rpcOptions);
    }
    // Keep the daily adventure running during a schema rollout. Never replay
    // writes on network, authorization, or database errors.
    if (
      response.status === 404 &&
      ["read", "words", "settings", "step"].includes(action) &&
      (await response.json()).code === "PGRST202"
    ) {
      response = await transport(new URL("/rest/v1/rpc/adventure_v1", api), rpcOptions);
    }
    if (!response.ok) return reply(503);
    const snapshot = await response.json();
    if (!snapshot?.students || snapshot.denied) return reply(403);
    return reply(200, { ...snapshot, session });
  } catch {
    return reply(503);
  }
}
