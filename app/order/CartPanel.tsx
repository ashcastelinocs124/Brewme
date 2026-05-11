import type { CartSummary } from "@/lib/tools/types";

export function CartPanel({ cart }: { cart: CartSummary | null }) {
  return (
    <div className="rounded-2xl bg-white shadow p-4 sticky top-6">
      <h2 className="font-semibold mb-3">Your order</h2>
      {!cart || cart.lines.length === 0 ? (
        <p className="text-neutral-400 text-sm">Empty</p>
      ) : (
        <ul className="space-y-2 text-sm">
          {cart.lines.map((l) => (
            <li key={l.order_item_id} className="flex justify-between gap-3">
              <span className="min-w-0">
                <span className="font-medium">
                  {l.quantity} × {l.name}
                </span>
                {l.selected_modifiers.length > 0 && (
                  <span className="block text-xs text-neutral-500">
                    {l.selected_modifiers.map((m) => m.name).join(", ")}
                  </span>
                )}
              </span>
              <span className="shrink-0">${(l.line_total_cents / 100).toFixed(2)}</span>
            </li>
          ))}
        </ul>
      )}
      {cart && cart.lines.length > 0 && (
        <div className="mt-4 pt-3 border-t flex justify-between font-medium">
          <span>Total</span>
          <span>${(cart.total_cents / 100).toFixed(2)}</span>
        </div>
      )}
    </div>
  );
}
