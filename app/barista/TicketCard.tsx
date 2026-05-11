import type { Ticket } from "./useTickets";

export function TicketCard({ t, onAdvance }: { t: Ticket; onAdvance: () => void }) {
  const next =
    t.status === "placed" ? "Start" : t.status === "in_progress" ? "Ready" : "Done";
  return (
    <article className="rounded-xl bg-white shadow p-4 border">
      <header className="flex justify-between text-xs text-neutral-500 mb-2">
        <span>#{t.id.slice(0, 6)}</span>
        <span>{new Date(t.created_at).toLocaleTimeString()}</span>
      </header>
      <ul className="space-y-1 text-sm">
        {t.items.map((it, i) => (
          <li key={i}>
            <span className="font-medium">
              {it.quantity}× {it.name}
            </span>
            <div className="text-xs text-neutral-500">
              {it.modifiers.map((m) => m.name).join(", ")}
              {it.notes ? ` · ${it.notes}` : ""}
            </div>
          </li>
        ))}
      </ul>
      <button
        onClick={onAdvance}
        className="mt-3 w-full py-2 rounded-md bg-black text-white text-sm"
      >
        {next}
      </button>
    </article>
  );
}
