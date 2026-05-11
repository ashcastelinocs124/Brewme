import { supabaseServer } from "../supabase";
import { getMenu } from "./getMenu";
import { loadCart, recomputeOrderTotal } from "./cart";
import type { CartSummary } from "./types";

export type AddItemError =
  | { kind: "item_unavailable" }
  | { kind: "missing_required_modifier"; group_name: string }
  | { kind: "modifier_unavailable"; name: string }
  | { kind: "invalid_modifier"; detail: string };

export type AddItemResult =
  | { ok: true; cart: CartSummary; order_item_id: string }
  | { ok: false; error: AddItemError };

export async function addItem(input: {
  order_id: string;
  item_id: string;
  quantity: number;
  modifiers: { group_id: string; modifier_id: string }[];
  notes?: string;
}): Promise<AddItemResult> {
  const menu = await getMenu({ include_unavailable: true });
  const item = menu.find((m) => m.id === input.item_id);
  if (!item) return { ok: false, error: { kind: "invalid_modifier", detail: "unknown item_id" } };
  if (!item.available) return { ok: false, error: { kind: "item_unavailable" } };

  for (const group of item.modifier_groups) {
    if (!group.required) continue;
    const picked = input.modifiers.filter((m) => m.group_id === group.id);
    if (picked.length < group.min_select) {
      return { ok: false, error: { kind: "missing_required_modifier", group_name: group.name } };
    }
  }

  let unit_price = item.base_price_cents;
  const resolved: {
    group_id: string;
    modifier_id: string;
    name: string;
    price_delta_cents: number;
  }[] = [];
  for (const sel of input.modifiers) {
    const group = item.modifier_groups.find((g) => g.id === sel.group_id);
    if (!group) return { ok: false, error: { kind: "invalid_modifier", detail: "group not on item" } };
    const mod = group.modifiers.find((m) => m.id === sel.modifier_id);
    if (!mod) return { ok: false, error: { kind: "invalid_modifier", detail: "modifier not in group" } };
    if (!mod.available) return { ok: false, error: { kind: "modifier_unavailable", name: mod.name } };
    unit_price += mod.price_delta_cents;
    resolved.push({
      group_id: group.id,
      modifier_id: mod.id,
      name: mod.name,
      price_delta_cents: mod.price_delta_cents,
    });
  }

  const db = supabaseServer();
  const { data: inserted, error } = await db
    .from("order_items")
    .insert({
      order_id: input.order_id,
      menu_item_id: item.id,
      quantity: input.quantity,
      unit_price_cents: unit_price,
      notes: input.notes ?? null,
      selected_modifiers: resolved,
    })
    .select("id")
    .single();
  if (error || !inserted) throw error ?? new Error("insert failed");

  await recomputeOrderTotal(input.order_id);
  const cart = await loadCart(input.order_id);
  return { ok: true, cart, order_item_id: inserted.id };
}
