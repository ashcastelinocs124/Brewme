import { getMenu } from "./getMenu";
import type { MenuItem } from "./types";

export async function searchMenu(opts: {
  query?: string;
  filter_allergens?: string[];
}): Promise<MenuItem[]> {
  const all = await getMenu();
  const q = opts.query?.toLowerCase().trim();
  const excluded = new Set(opts.filter_allergens ?? []);

  return all.filter((item) => {
    if (excluded.size > 0 && item.allergens.some((a) => excluded.has(a))) return false;
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      (item.description?.toLowerCase().includes(q) ?? false) ||
      item.category.toLowerCase().includes(q)
    );
  });
}
