import { createClient } from "@deepgram/sdk";
import { env } from "../env";

const dg = createClient(env.DEEPGRAM_API_KEY);

export async function synthesize(text: string): Promise<AsyncIterable<Buffer>> {
  const res = await dg.speak.request(
    { text },
    { model: "aura-2-thalia-en", encoding: "mp3" }
  );
  const stream = await res.getStream();
  if (!stream) throw new Error("Deepgram TTS returned no stream");

  return (async function* () {
    const reader = stream.getReader();
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (value) yield Buffer.from(value);
    }
  })();
}
