import type { WebSocket } from "ws";
import { createSttStream } from "./deepgramStt";
import { synthesize } from "./deepgramTts";
import { Agent } from "./openaiAgent";
import { supabaseServer } from "../supabase";

type ClientEvent =
  | { type: "start" }
  | { type: "audio"; pcm: string }
  | { type: "end_turn" };

type ServerEvent =
  | { type: "ready"; order_id: string }
  | { type: "interim"; text: string }
  | { type: "final"; text: string }
  | { type: "assistant_text"; text: string }
  | { type: "tool"; name: string; result: unknown }
  | { type: "audio"; mp3: string }
  | { type: "turn_complete" }
  | { type: "error"; message: string };

export async function handleVoiceConnection(ws: WebSocket) {
  let agent: Agent | null = null;
  let stt: ReturnType<typeof createSttStream> | null = null;
  let orderId: string | null = null;
  let speakingBuffer = "";

  const send = (e: ServerEvent) =>
    ws.readyState === ws.OPEN && ws.send(JSON.stringify(e));

  async function startSession() {
    const db = supabaseServer();
    const { data, error } = await db.from("orders").insert({}).select("id").single();
    if (error || !data) {
      send({ type: "error", message: "could not create order" });
      return;
    }
    orderId = data.id;
    agent = new Agent({ order_id: orderId! });
    stt = createSttStream({
      onInterim: (text) => send({ type: "interim", text }),
      onFinal: async (text) => {
        send({ type: "final", text });
        await runAgentTurn(text);
      },
      onError: (err) => send({ type: "error", message: String(err) }),
    });
    send({ type: "ready", order_id: orderId! });
  }

  async function runAgentTurn(userText: string) {
    if (!agent) return;
    try {
      for await (const evt of agent.handleUserTurn(userText)) {
        if (evt.type === "text_delta") {
          speakingBuffer += evt.text;
          send({ type: "assistant_text", text: evt.text });
          await maybeFlushTts();
        } else if (evt.type === "tool_result") {
          send({ type: "tool", name: evt.name, result: evt.result });
        } else if (evt.type === "turn_complete") {
          await flushTts(true);
          send({ type: "turn_complete" });
        }
      }
    } catch (err) {
      send({ type: "error", message: String(err) });
    }
  }

  async function maybeFlushTts() {
    const match = speakingBuffer.match(/^([\s\S]*?[.!?])\s+/);
    if (!match) return;
    const sentence = match[1];
    speakingBuffer = speakingBuffer.slice(match[0].length);
    await speak(sentence);
  }

  async function flushTts(force: boolean) {
    if (speakingBuffer.trim().length === 0) return;
    if (!force) return;
    const sentence = speakingBuffer.trim();
    speakingBuffer = "";
    await speak(sentence);
  }

  async function speak(text: string) {
    try {
      const parts: Buffer[] = [];
      for await (const chunk of await synthesize(text)) parts.push(chunk);
      if (parts.length === 0) return;
      // Concatenate into one playable MP3 per sentence. Deepgram streams raw
      // bytes that aren't framed-aligned, so per-chunk <Audio> elements stall
      // in browsers — one Buffer per speak() call plays cleanly.
      const merged = Buffer.concat(parts);
      send({ type: "audio", mp3: merged.toString("base64") });
    } catch (err) {
      send({ type: "error", message: "tts: " + String(err) });
    }
  }

  ws.on("message", async (raw: Buffer | ArrayBuffer | Buffer[]) => {
    let evt: ClientEvent;
    try {
      const str =
        raw instanceof Buffer
          ? raw.toString("utf8")
          : Array.isArray(raw)
            ? Buffer.concat(raw).toString("utf8")
            : Buffer.from(raw as ArrayBuffer).toString("utf8");
      evt = JSON.parse(str);
    } catch {
      return;
    }
    if (evt.type === "start") return startSession();
    if (evt.type === "audio" && stt) {
      const pcm = Buffer.from(evt.pcm, "base64");
      stt.send(pcm);
    }
  });

  ws.on("close", () => {
    stt?.close();
  });
}
