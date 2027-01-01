import { createFileRoute } from "@tanstack/react-router";

const requests = new Map<string, { count: number; reset: number }>();

function extractPCMFromWav(wavBytes: Uint8Array): Uint8Array {
  if (
    wavBytes.length > 44 &&
    wavBytes[0] === 0x52 && // R
    wavBytes[1] === 0x49 && // I
    wavBytes[2] === 0x46 && // F
    wavBytes[3] === 0x46    // F
  ) {
    const view = new DataView(wavBytes.buffer, wavBytes.byteOffset, wavBytes.byteLength);
    let offset = 12;
    while (offset + 8 <= wavBytes.length) {
      const chunkId = String.fromCharCode(
        wavBytes[offset] ?? 0,
        wavBytes[offset + 1] ?? 0,
        wavBytes[offset + 2] ?? 0,
        wavBytes[offset + 3] ?? 0
      );
      const chunkSize = view.getUint32(offset + 4, true);
      const chunkDataStart = offset + 8;
      if (chunkId === "data") {
        // Extract strictly the audio PCM data declared in data chunk, ignoring trailing metadata/C2PA signatures.
        const chunkDataEnd = Math.min(wavBytes.length, chunkDataStart + chunkSize);
        const pcm = wavBytes.subarray(chunkDataStart, chunkDataEnd);
        const evenLength = pcm.byteLength - (pcm.byteLength % 2);
        return pcm.subarray(0, evenLength);
      }
      // Chunks are 2-byte aligned in RIFF
      offset = chunkDataStart + chunkSize + (chunkSize % 2);
    }
  }
  const evenLength = wavBytes.byteLength - (wavBytes.byteLength % 2);
  return wavBytes.subarray(0, evenLength);
}

const GEMINI_TTS_MODELS = [
  "gemini-2.5-flash-preview-tts",
  "gemini-3.8-flash-lite-tts",
  "gemini-3.1-flash-tts-preview",
  "gemini-3.8-flash-tts",
];

export const Route = createFileRoute("/api/vocabulary-speech")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const origin = request.headers.get("origin");
        if (origin && origin !== new URL(request.url).origin) return Response.json({ message: "This voice is available inside PokéAyman only." }, { status: 403 });
        const ip = request.headers.get("cf-connecting-ip") || "preview";
        const now = Date.now();
        if (requests.size > 1000) for (const [key, entry] of requests) if (entry.reset < now) requests.delete(key);
        const limit = requests.get(ip);
        if (limit && limit.reset > now && limit.count >= 40) return Response.json({ message: "Please wait a minute before reading more words." }, { status: 429, headers: { "Retry-After": "60" } });
        requests.set(ip, limit && limit.reset > now ? { ...limit, count: limit.count + 1 } : { count: 1, reset: now + 60000 });
        let text: string;
        try {
          const input = await request.json();
          if (typeof input.text !== "string" || !input.text.trim() || input.text.length > 600) throw new Error("Invalid text");
          // Clean text: strip surrounding quotes, markdown, formatting artifacts, and extra whitespace.
          text = input.text
            .trim()
            .replace(/^["'`]+|["'`]+$/g, "")
            .replace(/\*\*|__|[*_`#]/g, "")
            .replace(/\s+/g, " ")
            .trim();
          if (!text) throw new Error("Empty text");
        } catch {
          return Response.json({ message: "Choose a saved vocabulary word or sentence to read." }, { status: 400 });
        }
        const { aiAccess } = await import("@/lib/ai-access.server");
        const denied = await aiAccess(request, text);
        if (denied) return denied;
        const { generateAudio, ProviderFailure } = await import("@/lib/ai-provider.server");
        try {
          const wavBytes = await generateAudio(text, GEMINI_TTS_MODELS);
          const pcmBytes = extractPCMFromWav(wavBytes);
          let pcmBase64: string;
          if (typeof Buffer !== "undefined") {
            pcmBase64 = Buffer.from(pcmBytes.buffer, pcmBytes.byteOffset, pcmBytes.byteLength).toString("base64");
          } else {
            let binary = "";
            const chunkSize = 8192;
            for (let i = 0; i < pcmBytes.byteLength; i += chunkSize) {
              binary += String.fromCharCode.apply(null, Array.from(pcmBytes.subarray(i, i + chunkSize)));
            }
            pcmBase64 = btoa(binary);
          }
          const ssePayload = `data: ${JSON.stringify({ type: "speech.audio.delta", audio: pcmBase64 })}\n\ndata: ${JSON.stringify({ type: "speech.audio.done" })}\n\n`;

          return new Response(ssePayload, {
            status: 200,
            headers: {
              "Content-Type": "text/event-stream",
              "Cache-Control": "no-cache",
            },
          });
        } catch (error) {
          if (error instanceof ProviderFailure && error.status === 429) {
            return Response.json({ message: "Speech is busy." }, { status: 429, headers: { "Retry-After": "60" } });
          }
          return Response.json({ message: "Speech synthesis temporarily unavailable." }, { status: 503 });
        }
      },
    },
  },
});
