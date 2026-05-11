import { describe, it, expect } from "vitest";
import { addItem } from "../addItem";
import { removeItem } from "../removeItem";
import { getMenu } from "../getMenu";
import { supabaseServer } from "../../supabase";

describe("removeItem", () => {
  it("removes a line and updates total", async () => {
    const db = supabaseServer();
    const { data: o } = await db.from("orders").insert({}).select("id").single();
    const drip = (await getMenu()).find((i) => i.name === "Drip Coffee")!;
    const sg = drip.modifier_groups.find((g) => g.name === "Size")!;
    const add = await addItem({
      order_id: o!.id,
      item_id: drip.id,
      quantity: 1,
      modifiers: [{ group_id: sg.id, modifier_id: sg.modifiers[0].id }],
    });
    if (!add.ok) throw new Error("setup failed");
    const r = await removeItem({ order_id: o!.id, order_item_id: add.order_item_id });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.cart.lines.length).toBe(0);
      expect(r.cart.total_cents).toBe(0);
    }
  });
});
