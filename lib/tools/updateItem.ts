import { supabaseServer } from "../supabase";
import { loadCart, recomputeOrderTotal } from "./cart";
import { addItem } from "./addItem";
import type { CartSummary } from "./types";

export type UpdateItemResult =
  | { ok: true; cart: CartSummary }
  | { ok: false; error: { kind: "not_found" } | { kind: "invalid"; detail: string } };

export async function updateItem(input: {
  order_id: string;
  order_item_id: string;
  quantity?: number;
  modifiers?: { group_id: string; modifier_id: string }[];
  notes?: string;
}): Promise<UpdateItemResult> {
  const db = supabaseServer();
  const { data: existing, error } = await db
    .from("order_items")
    .select("id, order_id, menu_item_id, quantity, notes, selected_modifiers")
    .eq("id", input.order_item_id)
    .single();
  if (error || !existing) return { ok: false, error: { kind: "not_found" } };

  if (input.modifiers) {
    await db.from("order_items").delete().eq("id", input.order_item_id);
    const re = await addItem({
      order_id: input.order_id,
      item_id: existing.menu_item_id,
      quantity: input.quantity ?? existing.quantity,
      modifiers: input.modifiers,
      notes: input.notes ?? existing.notes ?? undefined,
    });
    if (!re.ok) return { ok: false, error: { kind: "invalid", detail: JSON.stringify(re.error) } };
    return { ok: true, cart: re.cart };
  }

  const patch: Record<string, unknown> = {};
  if (input.quantity !== undefined) patch.quantity = input.quantity;
  if (input.notes !== undefined) patch.notes = input.notes;
  if (Object.keys(patch).length > 0) {
    await db.from("order_items").update(patch).eq("id", input.order_item_id);
  }
  await recomputeOrderTotal(input.order_id);
  return { ok: true, cart: await loadCart(input.order_id) };
}
