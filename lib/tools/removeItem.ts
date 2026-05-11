import { supabaseServer } from "../supabase";
import { loadCart, recomputeOrderTotal } from "./cart";
import type { CartSummary } from "./types";

export async function removeItem(input: {
  order_id: string;
  order_item_id: string;
}): Promise<{ ok: true; cart: CartSummary } | { ok: false; error: { kind: "not_found" } }> {
  const db = supabaseServer();
  const { error } = await db.from("order_items").delete().eq("id", input.order_item_id);
  if (error) return { ok: false, error: { kind: "not_found" } };
  await recomputeOrderTotal(input.order_id);
  return { ok: true, cart: await loadCart(input.order_id) };
}
