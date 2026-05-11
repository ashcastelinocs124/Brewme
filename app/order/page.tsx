"use client";
import { useState } from "react";
import { useVoiceSession } from "./useVoiceSession";
import { TranscriptPanel } from "./TranscriptPanel";
import { CartPanel } from "./CartPanel";

export default function OrderPage() {
  const [started, setStarted] = useState(false);
  const session = useVoiceSession(started);

  return (
    <main className="min-h-screen grid grid-cols-[1fr_360px] gap-4 p-6 bg-neutral-50">
      <section className="rounded-2xl bg-white shadow p-6 flex flex-col min-h-[80vh]">
        <header className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-semibold">BrewFlow</h1>
          {!started && (
            <button
              onClick={() => setStarted(true)}
              className="px-6 py-3 rounded-full bg-black text-white font-medium"
            >
              Tap to order
            </button>
          )}
          {started && (
            <span className="text-sm text-neutral-500">
              {session.listening ? "Listening…" : session.speaking ? "Speaking…" : "Ready"}
            </span>
          )}
        </header>
        {session.error && (
          <div className="mb-4 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800">
            <strong>Voice session failed:</strong> {session.error}
          </div>
        )}
        <TranscriptPanel turns={session.turns} />
      </section>
      <aside>
        <CartPanel cart={session.cart} />
      </aside>
    </main>
  );
}
