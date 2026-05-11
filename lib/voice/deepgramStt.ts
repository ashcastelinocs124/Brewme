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
    utterance_end_ms: 1000,
    encoding: "linear16",
    sample_rate: 16000,
    channels: 1,
  };
  const conn = dg.listen.live(opts);

  // Deepgram emits multiple `is_final: true` chunks per utterance (one per phrase
  // boundary). We accumulate them and only flush as a single `onFinal` when an
  // utterance actually ends — either via `speech_final: true` (endpointing) or
  // an explicit `UtteranceEnd` event after silence > utterance_end_ms.
  let utteranceBuf: string[] = [];
  const flush = () => {
    if (utteranceBuf.length === 0) return;
    const joined = utteranceBuf.join(" ").replace(/\s+/g, " ").trim();
    utteranceBuf = [];
    if (joined) cb.onFinal(joined);
  };

  conn.on(LiveTranscriptionEvents.Transcript, (evt: any) => {
    const alt = evt?.channel?.alternatives?.[0];
    if (!alt) return;
    const text: string = alt.transcript ?? "";
    if (!text) return;
    if (evt.is_final) {
      utteranceBuf.push(text);
      if (evt.speech_final) flush();
      else cb.onInterim(utteranceBuf.join(" "));
    } else {
      // Show pending finals + the live interim so the UI doesn't lose context
      // mid-utterance.
      const live = utteranceBuf.length > 0 ? utteranceBuf.join(" ") + " " + text : text;
      cb.onInterim(live);
    }
  });
  conn.on(LiveTranscriptionEvents.UtteranceEnd, () => flush());
  conn.on(LiveTranscriptionEvents.Error, cb.onError);

  return {
    send: (pcm: Buffer) =>
      conn.send(pcm.buffer.slice(pcm.byteOffset, pcm.byteOffset + pcm.byteLength)),
    close: () => {
      flush();
      conn.finish();
    },
  };
}
