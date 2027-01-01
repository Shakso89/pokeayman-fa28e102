import { it, expect, vi, beforeEach, afterEach } from "vitest";
import { aiAccess } from "../lib/ai-access.server";

const mock = vi.fn();
const body = { contents: [{ parts: [{ text: "example" }] }] };
const ok = () => Response.json({ output: [{ content: [{ type: "output_text", text: "[]" }] }] });
const request = new Request("https://example.org/api/generate-vocab-list", {headers: {Authorization:"Bearer session"}});

beforeEach(() => {
  vi.resetModules();
  vi.stubGlobal("fetch", mock.mockReset());
  vi.stubGlobal("__env__", { GEMINI_API_KEY:"test-google", OPENAI_API_KEY:"test-openai",
    SUPABASE_URL:"https://auth.example.org", SUPABASE_PUBLISHABLE_KEY:"public" });
});
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

it("rejects missing auth before provider calls",async () => {
  expect((await aiAccess(new Request(request.url)))?.status).toBe(401);
  expect(mock).not.toHaveBeenCalled();
});
it("does not trust self-declared admin metadata", async () => {
  mock.mockResolvedValueOnce(Response.json({id:"abc",user_metadata:{role:"admin"}}))
    .mockResolvedValueOnce(Response.json([])).mockResolvedValueOnce(Response.json([]));
  expect((await aiAccess(request))?.status).toBe(403);
});
it("allows verified teachers", async () => {
  mock.mockResolvedValueOnce(Response.json({id:"abc"})).mockResolvedValueOnce(Response.json([{role:"teacher"}]));
  expect(await aiAccess(request)).toBeNull();
});
it("routes images and text on 429, respects Retry-After and recovers", async () => {
  vi.useFakeTimers();
  const {generateJson} = await import("../lib/ai-provider.server");
  mock.mockResolvedValueOnce(new Response(null,{status:429,headers:{"retry-after":"90"}}))
    .mockResolvedValueOnce(ok()).mockResolvedValueOnce(ok())
    .mockResolvedValueOnce(Response.json({ candidates:[{content:{parts:[{text:"[1]"}]}}] }));
  expect(await generateJson({contents:[{parts:[{inlineData:{mimeType:"image/png",data:"AAA="}}]}]},["model"])).toBe("[]");
  expect(mock.mock.calls[0]![0]).not.toContain("test-google");
  expect(mock.mock.calls[0]![1].headers.get("x-goog-api-key")).toBe("test-google");
  expect(mock.mock.calls[1]![1].body).toContain("data:image/png;base64,AAA=");
  expect(mock.mock.calls[1]![1].headers.get("Authorization")).toBe("Bearer test-openai");
  vi.advanceTimersByTime(80000);
  await generateJson(body,["model"]);
  expect(mock.mock.calls[2]![0]).toContain("api.openai.com");
  vi.advanceTimersByTime(11000);
  expect(await generateJson(body,["model"])).toBe("[1]");
});
it("never retries rejected credentials with another account",async()=>{
  const {generateJson} = await import("../lib/ai-provider.server");
  mock.mockResolvedValueOnce(new Response("sensitive",{status:403}));
  await expect(generateJson(body,["m"])).rejects.toThrow("AI service unavailable");
  expect(mock).toHaveBeenCalledTimes(1);
});
it("falls back to PCM speech on outage",async()=>{
  const {generateAudio} = await import("../lib/ai-provider.server");
  mock.mockResolvedValueOnce(new Response(null,{status:503})).mockResolvedValueOnce(new Response(new Uint8Array([1,2])));
  expect(await generateAudio("Hi",["tts"])).toEqual(new Uint8Array([1,2]));
  expect(mock.mock.calls[1]![0]).toBe("https://api.openai.com/v1/audio/speech");
});
it("stops after both quotas are exhausted",async()=>{
  const {generateJson} = await import("../lib/ai-provider.server");
  mock.mockImplementation(async()=>new Response(null,{status:429}));
  for(let i=0;i<2;i++) await expect(generateJson(body,["m"])).rejects.toMatchObject({status:429});
  expect(mock).toHaveBeenCalledTimes(2);
});

it.each([301, 302, 303, 307, 308])("rejects %i without following or switching providers", async status => {
  const { generateJson } = await import("../lib/ai-provider.server");
  const redirect = () => new Response(null, { status, headers: { Location: "https://other.invalid/" } });
  mock.mockResolvedValueOnce(redirect());
  expect((await aiAccess(request))?.status).toBe(503);
  mock.mockResolvedValueOnce(Response.json({ id: "example" })).mockResolvedValueOnce(redirect());
  expect((await aiAccess(request))?.status).toBe(503);
  mock.mockResolvedValueOnce(redirect());
  await expect(generateJson(body, ["m"])).rejects.toMatchObject({ status: 502 });
  expect(mock).toHaveBeenCalledTimes(4);
  for (const [, init] of mock.mock.calls) expect(init.redirect).toBe("manual");
});
