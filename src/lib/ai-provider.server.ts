import type { GeminiBody } from "./vocab-sentences";

type Task = "text" | "speech";
type Provider = "gemini" | "openai";
const cooldown = new Map<string, number>();

// Secrets are read at request time. Never take keys, hosts or models from a request.
export function binding(name: string): string {
  return ((globalThis as any).__env__?.[name] || process.env[name] || "").trim();
}

export class ProviderFailure extends Error {
  constructor(readonly status: number) { super("AI service unavailable"); }
}

async function run<T>(task: Task, models: string[],
  invoke: (provider: Provider, model: string, key: string) => Promise<Response>,
  decode: (provider: Provider, res: Response) => Promise<T>): Promise<T> {
  let status = 503;
  const providers: Provider[] = ["gemini", "openai"];
  if (binding("AI_PRIMARY") === "openai") providers.reverse();
  for (const provider of providers) {
    const key = binding(provider === "gemini" ? "GEMINI_API_KEY" : "OPENAI_API_KEY");
    if (!key) continue;
    const slot = provider + ":" + task;
    if ((cooldown.get(slot) || 0) > Date.now()) { status = 429; continue; }
    const choices = provider === "gemini" ? models :
      [task === "text" ? "gpt-4.1-mini" : "gpt-4o-mini-tts"];
    for (const model of choices) {
      let res: Response;
      try { res = await invoke(provider, model, key); }
      catch { status = 503; break; }
      if (res.ok) {
        try { return await decode(provider, res); }
        catch { throw new ProviderFailure(502); }
      }
      status = res.status;
      const retry = res.headers.get("Retry-After");
      await res.body?.cancel().catch(() => {});
      // Fail closed on redirects, without retrying another model or provider.
      if (status >= 300 && status < 400) throw new ProviderFailure(502);
      if (status === 404) continue;
      if (status === 429 || status >= 500) {
        const ms = retry && /^\d+$/.test(retry) ? Number(retry) * 1000 : Date.parse(retry || "") - Date.now();
        cooldown.set(slot, Date.now() + (ms > 0 ? ms : status === 429 ? 60000 : 10000));
        break;
      }
      // Don't forward invalid, unauthorized or policy-rejected requests elsewhere.
      throw new ProviderFailure(status);
    }
  }
  throw new ProviderFailure(status);
}

function post(provider: Provider, model: string, key: string, payload: unknown, task: Task) {
  const google = provider === "gemini";
  const url = google ? "https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent"
    : "https://api.openai.com/v1/" + (task === "text" ? "responses" : "audio/speech");
  const headers = new Headers({ "Content-Type": "application/json" });
  headers.set(google ? "x-goog-api-key" : "Authorization", google ? key : "Bearer " + key);
  return fetch(url, { method: "POST", headers, redirect: "manual",
    body: JSON.stringify(payload), signal: AbortSignal.timeout(30000) });
}

export function generateJson(body: GeminiBody, models: string[]) {
  return run("text", models, (provider, model, key) => {
    const payload = provider === "gemini" ?
      { ...body, generationConfig: { ...body.generationConfig, responseMimeType: "application/json" } } :
      { model, store: false, instructions: "Return only the requested JSON, without markdown.",
        max_output_tokens: body.generationConfig?.maxOutputTokens ?? 4096,
        temperature: body.generationConfig?.temperature,
        input: body.contents.map(({ parts }) => ({ role: "user", content: parts.map(p =>
          p.inlineData ? { type: "input_image", image_url: "data:" + p.inlineData.mimeType + ";base64," + p.inlineData.data }
            : { type: "input_text", text: p.text }) })) };
    return post(provider, model, key, payload, "text");
  }, async (provider, res) => {
    const data: any = await res.json();
    const parts: any[] = provider === "gemini" ? data.candidates?.[0]?.content?.parts || []
      : data.output?.flatMap((item: any) => item.content || []).filter((p: any) => p.type === "output_text") || [];
    const text = parts.filter(p => !p.thought && typeof p.text === "string").map(p => p.text).join("");
    if (!text) throw new Error();
    return text;
  });
}

export function generateAudio(text: string, models: string[]) {
  return run("speech", models, (provider, model, key) => post(provider, model, key,
    provider === "gemini" ? { contents: [{ parts: [{ text }] }],
      generationConfig: { responseModalities: ["AUDIO"], speechConfig: {
        voiceConfig: { prebuiltVoiceConfig: { voiceName: "Kore" } } } } }
      : { model, input: text, voice: "coral", response_format: "pcm" }, "speech"),
    async (provider, res) => {
      if (provider === "openai") return new Uint8Array(await res.arrayBuffer());
      const data: any = await res.json();
      const encoded = data.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!encoded) throw new Error();
      return Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
    });
}
