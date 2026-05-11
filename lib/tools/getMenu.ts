import { supabaseServer } from "../supabase";
import type { MenuItem } from "./types";

export async function getMenu(opts?: { include_unavailable?: boolean }): Promise<MenuItem[]> {
  const includeUnavailable = opts?.include_unavailable ?? false;
  const db = supabaseServer();

  const { data, error } = await db
    .from("menu_items")
    .select(
      `id, name, description, category, base_price_cents, available, allergens,
       modifier_groups (
         id, name, required, min_select, max_select, display_order,
         modifiers ( id, name, price_delta_cents, available, allergens )
       )`
    )
    .order("category");

  if (error) throw error;

  const rows = (data ?? []).map((r: any) => ({
    id: r.id,
    name: r.name,
    description: r.description,
    category: r.category,
    base_price_cents: r.base_price_cents,
    available: r.available,
    allergens: r.allergens ?? [],
    modifier_groups: (r.modifier_groups ?? [])
      .sort((a: any, b: any) => a.display_order - b.display_order)
      .map((g: any) => ({
        id: g.id,
        name: g.name,
        required: g.required,
        min_select: g.min_select,
        max_select: g.max_select,
        modifiers: g.modifiers ?? [],
      })),
  })) as MenuItem[];

  return includeUnavailable ? rows : rows.filter((r) => r.available);
}
