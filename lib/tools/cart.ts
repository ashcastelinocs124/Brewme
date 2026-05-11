import { supabaseServer } from "../supabase";
import type { CartLine, CartSummary } from "./types";

export async function loadCart(orderId: string): Promise<CartSummary> {
  const db = supabaseServer();
  const { data: order, error: oe } = await db
    .from("orders")
    .select("id,status,total_cents")
    .eq("id", orderId)
    .single();
  if (oe || !order) throw oe ?? new Error("order not found");

  const { data: rows, error: re } = await db
    .from("order_items")
    .select(
      "id, menu_item_id, quantity, unit_price_cents, notes, selected_modifiers, menu_items(name)"
    )
    .eq("order_id", orderId)
    .order("created_at");
  if (re) throw re;

  const lines: CartLine[] = (rows ?? []).map((r: any) => ({
    order_item_id: r.id,
    menu_item_id: r.menu_item_id,
    name: r.menu_items?.name ?? "",
    quantity: r.quantity,
    unit_price_cents: r.unit_price_cents,
    line_total_cents: r.unit_price_cents * r.quantity,
    selected_modifiers: r.selected_modifiers ?? [],
    notes: r.notes,
  }));
  const subtotal = lines.reduce((s, l) => s + l.line_total_cents, 0);
  return {
    order_id: order.id,
    status: order.status,
    lines,
    subtotal_cents: subtotal,
    total_cents: subtotal,
  };
}

export async function recomputeOrderTotal(orderId: string): Promise<number> {
  const db = supabaseServer();
  const { data } = await db
    .from("order_items")
    .select("unit_price_cents,quantity")
    .eq("order_id", orderId);
  const total = (data ?? []).reduce((s, r) => s + r.unit_price_cents * r.quantity, 0);
  await db.from("orders").update({ total_cents: total }).eq("id", orderId);
  return total;
}
