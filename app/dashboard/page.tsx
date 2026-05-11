"use client";
import { useStats } from "./useStats";
import { PaymentToggle } from "./PaymentToggle";

export default function DashboardPage() {
  const s = useStats();
  const max = Math.max(1, ...s.popular.map((p) => p.count));

  return (
    <main className="min-h-screen p-6 bg-neutral-50">
      <header className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-semibold">Today</h1>
        <PaymentToggle />
      </header>

      <section className="grid grid-cols-4 gap-4 mb-6">
        <Tile label="Orders" value={s.orders_today.toString()} />
        <Tile label="Revenue" value={`$${(s.revenue_cents / 100).toFixed(2)}`} />
        <Tile label="Avg order" value={`$${(s.aov_cents / 100).toFixed(2)}`} />
        <Tile label="Active now" value={s.active_count.toString()} />
      </section>

      <section className="grid grid-cols-2 gap-4">
        <div className="rounded-xl bg-white shadow p-4">
          <h2 className="font-semibold mb-3">Popular today</h2>
          <ul className="space-y-2">
            {s.popular.map((p) => (
              <li key={p.name}>
                <div className="flex justify-between text-sm mb-1">
                  <span>{p.name}</span>
                  <span>{p.count}</span>
                </div>
                <div className="h-2 bg-neutral-100 rounded-full">
                  <div
                    className="h-2 bg-black rounded-full"
                    style={{ width: `${(p.count / max) * 100}%` }}
                  />
                </div>
              </li>
            ))}
            {s.popular.length === 0 && (
              <li className="text-neutral-400 text-sm">No orders yet today.</li>
            )}
          </ul>
        </div>
        <div className="rounded-xl bg-white shadow p-4">
          <h2 className="font-semibold mb-3">Recent orders</h2>
          <ul className="divide-y">
            {s.recent.map((r) => (
              <li key={r.id} className="py-2 flex justify-between text-sm">
                <span>
                  #{r.id.slice(0, 6)} ·{" "}
                  <span className="text-neutral-500">{r.status}</span>
                </span>
                <span>${(r.total_cents / 100).toFixed(2)}</span>
              </li>
            ))}
            {s.recent.length === 0 && (
              <li className="py-2 text-neutral-400 text-sm">Nothing yet.</li>
            )}
          </ul>
        </div>
      </section>
    </main>
  );
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-white shadow p-4">
      <div className="text-xs uppercase tracking-wide text-neutral-500">{label}</div>
      <div className="text-3xl font-semibold mt-1">{value}</div>
    </div>
  );
}
