import type { WebSocket } from "ws";

export function handleVoiceConnection(ws: WebSocket) {
  ws.send(JSON.stringify({ type: "ready" }));
  ws.on("message", (msg: Buffer | ArrayBuffer | Buffer[]) => {
    const bytes = Array.isArray(msg)
      ? msg.reduce((s, b) => s + b.length, 0)
      : (msg as Buffer).length ?? (msg as ArrayBuffer).byteLength;
    console.log("[voice] message bytes:", bytes);
  });
  ws.on("close", () => console.log("[voice] closed"));
}
