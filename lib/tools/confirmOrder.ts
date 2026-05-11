import { supabaseServer } from "../supabase";
import { loadCart } from "./cart";

export type ConfirmResult =
  | {
      ok: true;
      order: { id: string; status: string; payment_status: "paid"; total_cents: number };
      eta_minutes: number;
    }
  | { ok: false; error: { kind: "empty_cart" } | { kind: "payment_failed" } };

export async function confirmOrder(input: { order_id: string }): Promise<ConfirmResult> {
  const cart = await loadCart(input.order_id);
  if (cart.lines.length === 0) return { ok: false, error: { kind: "empty_cart" } };

  const forceFail = process.env.DEMO_FORCE_PAYMENT_FAIL === "true";
  const db = supabaseServer();

  if (forceFail) {
    await db.from("orders").update({ payment_status: "failed" }).eq("id", input.order_id);
    return { ok: false, error: { kind: "payment_failed" } };
  }

  const eta = Math.max(2, Math.round(cart.lines.reduce((s, l) => s + l.quantity, 0) * 1.5));
  await db
    .from("orders")
    .update({ status: "placed", payment_status: "paid" })
    .eq("id", input.order_id);

  return {
    ok: true,
    order: {
      id: input.order_id,
      status: "placed",
      payment_status: "paid",
      total_cents: cart.total_cents,
    },
    eta_minutes: eta,
  };
}
