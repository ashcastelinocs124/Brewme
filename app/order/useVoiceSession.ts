"use client";
import { useEffect, useRef, useState } from "react";
import type { CartSummary } from "@/lib/tools/types";

export type Turn = { role: "user" | "assistant"; text: string };

export function useVoiceSession(active: boolean) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [cart, setCart] = useState<CartSummary | null>(null);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;

    async function start() {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = new AudioContext({ sampleRate: 48000 });
      audioCtxRef.current = ctx;
      if (ctx.state === "suspended") await ctx.resume();
      await ctx.audioWorklet.addModule("/pcm-worklet.js");
      const src = ctx.createMediaStreamSource(stream);
      const node = new AudioWorkletNode(ctx, "pcm-worklet");
      src.connect(node);

      const ws = new WebSocket(`ws://${location.host}/api/voice`);
      wsRef.current = ws;
      ws.binaryType = "arraybuffer";

      ws.onopen = () => ws.send(JSON.stringify({ type: "start" }));
      ws.onmessage = (e) => handleServerEvent(JSON.parse(e.data));
      ws.onclose = () => setListening(false);

      node.port.onmessage = (e) => {
        if (cancelled || ws.readyState !== ws.OPEN) return;
        const b64 = bufToBase64(e.data as ArrayBuffer);
        ws.send(JSON.stringify({ type: "audio", pcm: b64 }));
      };

      setListening(true);
    }

    function handleServerEvent(evt: any) {
      if (evt.type === "interim") {
        setTurns((prev) => {
          const last = prev[prev.length - 1];
          if (last?.role === "user") {
            return [...prev.slice(0, -1), { role: "user", text: evt.text }];
          }
          return [...prev, { role: "user", text: evt.text }];
        });
      } else if (evt.type === "final") {
        setTurns((prev) => {
          const last = prev[prev.length - 1];
          if (last?.role === "user") {
            return [...prev.slice(0, -1), { role: "user", text: evt.text }];
          }
          return [...prev, { role: "user", text: evt.text }];
        });
      } else if (evt.type === "assistant_text") {
        setTurns((prev) => {
          const last = prev[prev.length - 1];
          if (last?.role === "assistant")
            return [...prev.slice(0, -1), { ...last, text: last.text + evt.text }];
          return [...prev, { role: "assistant", text: evt.text }];
        });
        setSpeaking(true);
      } else if (evt.type === "audio") {
        playAudioChunk(evt.mp3);
      } else if (evt.type === "tool") {
        const r = evt.result;
        if (r && typeof r === "object") {
          if ("lines" in r) setCart(r as CartSummary);
          else if (r.ok && r.cart) setCart(r.cart as CartSummary);
        }
      } else if (evt.type === "turn_complete") {
        setSpeaking(false);
      } else if (evt.type === "error") {
        console.error("[voice] server error:", evt.message);
        setError(`Server: ${evt.message}`);
      }
    }

    start().catch((err) => {
      console.error("[voice] start failed:", err);
      setError(err?.message ? `${err.name ?? "Error"}: ${err.message}` : String(err));
    });
    return () => {
      cancelled = true;
      wsRef.current?.close();
      audioCtxRef.current?.close();
    };
  }, [active]);

  return { turns, cart, listening, speaking, error };
}

function bufToBase64(buf: ArrayBuffer): string {
  let s = "";
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.byteLength; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s);
}

let currentAudio: HTMLAudioElement | null = null;
const audioQueue: string[] = [];
function playAudioChunk(b64: string) {
  audioQueue.push(b64);
  if (!currentAudio) playNext();
}
function playNext() {
  const b64 = audioQueue.shift();
  if (!b64) {
    currentAudio = null;
    return;
  }
  const audio = new Audio("data:audio/mp3;base64," + b64);
  currentAudio = audio;
  audio.onended = playNext;
  audio.onerror = playNext;
  audio.play().catch(() => playNext());
}
