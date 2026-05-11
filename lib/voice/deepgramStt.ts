import { createClient, LiveTranscriptionEvents, type LiveSchema } from "@deepgram/sdk";
import { env } from "../env";

export type SttCallbacks = {
  onInterim: (text: string) => void;
  onFinal: (text: string) => void;
  onError: (err: unknown) => void;
};

export function createSttStream(cb: SttCallbacks) {
  const dg = createClient(env.DEEPGRAM_API_KEY);
  const opts: LiveSchema = {
    model: "nova-3",
    interim_results: true,
    smart_format: true,
    endpointing: 300,
    encoding: "linear16",
    sample_rate: 16000,
    channels: 1,
  };
  const conn = dg.listen.live(opts);

  conn.on(LiveTranscriptionEvents.Transcript, (evt: any) => {
    const alt = evt?.channel?.alternatives?.[0];
    if (!alt) return;
    const text: string = alt.transcript ?? "";
    if (!text) return;
    if (evt.is_final) cb.onFinal(text);
    else cb.onInterim(text);
  });
  conn.on(LiveTranscriptionEvents.Error, cb.onError);

  return {
    send: (pcm: Buffer) =>
      conn.send(pcm.buffer.slice(pcm.byteOffset, pcm.byteOffset + pcm.byteLength)),
    close: () => conn.finish(),
  };
}
