import { binding } from "./ai-provider.server";

// Only Supabase verifies the token. Never trust client role, display name or user_metadata.
export async function aiAccess(request: Request, speech?: string): Promise<Response | null> {
  const authorization = request.headers.get("Authorization");
  const deny = (status: number, message: string) => Response.json({ message }, { status });
  if (!authorization?.startsWith("Bearer ")) return deny(401, "Sign in to use AI.");
  const url = binding("SUPABASE_URL") || import.meta.env["VITE_SUPABASE_URL"];
  const apikey = binding("SUPABASE_PUBLISHABLE_KEY") || import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !apikey) return deny(503, "AI authentication unavailable.");
  const read = async (path: string) => {
    const response = await fetch(url + path, { headers: { authorization, apikey },
      redirect: "manual", signal: AbortSignal.timeout(8000) });
    if (response.status >= 300 && response.status < 400) {
      await response.body?.cancel().catch(() => {});
      throw new Error("Unexpected authentication redirect");
    }
    return response;
  };
  try {
    const user = await read("/auth/v1/user");
    if (!user.ok) return deny(401, "Please sign in again.");
    const { id, is_anonymous } = await user.json() as { id?: string; is_anonymous?: boolean };
    if (!id || is_anonymous) return deny(403, "Account required.");
    const allowed = binding("AI_ALLOWED_USER_IDS");
    if (allowed && !allowed.split(",").map(s => s.trim()).includes(id)) return deny(403, "AI access restricted.");
    const roles = await read("/rest/v1/user_roles?select=role&user_id=eq." + encodeURIComponent(id));
    if (!roles.ok) return deny(403, "Cannot verify access.");
    const rows = await roles.json() as { role: string }[];
    if (rows.some(r => r.role === "admin" || r.role === "teacher")) return null;
    const assignments = await read("/rest/v1/class_teachers?select=teacher_id&limit=1&teacher_id=eq." + encodeURIComponent(id));
    if (assignments.ok && (await assignments.json() as unknown[]).length) return null;
    if (speech) {
      for (const field of ["vocab_word", "vocab_sentence"]) {
        const params = new URLSearchParams({ select: "id", limit: "1", "data->>type": "eq.vocab_word",
          ["data->>" + field]: "eq." + speech });
        const saved = await read("/rest/v1/app_records?" + params);
        if (saved.ok && (await saved.json() as unknown[]).length) return null;
      }
    }
    return deny(403, speech ? "Choose a saved word or sentence." : "Teacher access required.");
  } catch {
    return deny(503, "AI authentication unavailable.");
  }
}
