"use client";
import { useTickets } from "./useTickets";
import { TicketCard } from "./TicketCard";

export default function BaristaPage() {
  const { tickets, escalations, advance, resolveEscalation } = useTickets();
  const cols = {
    placed: tickets.filter((t) => t.status === "placed" || t.status === "escalated"),
    in_progress: tickets.filter((t) => t.status === "in_progress"),
    ready: tickets.filter((t) => t.status === "ready"),
  };

  return (
    <main className="min-h-screen p-6 bg-neutral-50">
      {escalations.map((e) => (
        <div
          key={e.id}
          className="mb-3 rounded-xl bg-red-600 text-white p-4 flex justify-between gap-4"
        >
          <div>
            <strong>HELP NEEDED — {e.reason.replace("_", " ")}</strong>
            {e.transcript_snippet && (
              <p className="text-sm opacity-90 mt-1">&quot;{e.transcript_snippet}&quot;</p>
            )}
          </div>
          <button
            onClick={() => resolveEscalation(e.id)}
            className="bg-white text-red-700 px-3 rounded shrink-0"
          >
            Got it
          </button>
        </div>
      ))}
      <div className="grid grid-cols-3 gap-4">
        {(["placed", "in_progress", "ready"] as const).map((col) => (
          <section key={col}>
            <h2 className="font-semibold mb-2 uppercase text-xs tracking-wide">
              {col.replace("_", " ")}
            </h2>
            <div className="space-y-3">
              {cols[col].map((t) => (
                <TicketCard
                  key={t.id}
                  t={t}
                  onAdvance={() =>
                    advance(
                      t.id,
                      col === "placed"
                        ? "in_progress"
                        : col === "in_progress"
                          ? "ready"
                          : "completed"
                    )
                  }
                />
              ))}
              {cols[col].length === 0 && (
                <p className="text-xs text-neutral-400">—</p>
              )}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
