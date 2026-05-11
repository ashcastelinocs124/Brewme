import type { Turn } from "./useVoiceSession";

export function TranscriptPanel({ turns }: { turns: Turn[] }) {
  return (
    <div className="flex-1 overflow-y-auto space-y-3">
      {turns.length === 0 && (
        <p className="text-neutral-400">Tap &quot;Tap to order&quot; and start speaking.</p>
      )}
      {turns.map((t, i) => (
        <div key={i} className={t.role === "user" ? "text-right" : "text-left"}>
          <span
            className={`inline-block px-3 py-2 rounded-2xl max-w-[80%] ${
              t.role === "user" ? "bg-blue-600 text-white" : "bg-neutral-100 text-neutral-900"
            }`}
          >
            {t.text}
          </span>
        </div>
      ))}
    </div>
  );
}
