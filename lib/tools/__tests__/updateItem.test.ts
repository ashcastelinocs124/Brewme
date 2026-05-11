import { describe, it, expect } from "vitest";
import { addItem } from "../addItem";
import { updateItem } from "../updateItem";
import { getMenu } from "../getMenu";
import { supabaseServer } from "../../supabase";

describe("updateItem", () => {
  it("changes quantity and recomputes line total", async () => {
    const db = supabaseServer();
    const { data: o } = await db.from("orders").insert({}).select("id").single();
    const menu = await getMenu();
    const americano = menu.find((i) => i.name === "Americano")!;
    const sizeGroup = americano.modifier_groups.find((g) => g.name === "Size")!;
    const tempGroup = americano.modifier_groups.find((g) => g.name === "Temperature")!;

    const add = await addItem({
      order_id: o!.id,
      item_id: americano.id,
      quantity: 1,
      modifiers: [
        { group_id: sizeGroup.id, modifier_id: sizeGroup.modifiers[0].id },
        { group_id: tempGroup.id, modifier_id: tempGroup.modifiers[0].id },
      ],
    });
    expect(add.ok).toBe(true);
    if (!add.ok) return;

    const result = await updateItem({
      order_id: o!.id,
      order_item_id: add.order_item_id,
      quantity: 3,
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.cart.lines[0].quantity).toBe(3);
      expect(result.cart.lines[0].line_total_cents).toBe(result.cart.lines[0].unit_price_cents * 3);
    }
  });
});
