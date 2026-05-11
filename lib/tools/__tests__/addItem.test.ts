import { describe, it, expect } from "vitest";
import { addItem } from "../addItem";
import { getMenu } from "../getMenu";
import { supabaseServer } from "../../supabase";

async function freshOrder() {
  const db = supabaseServer();
  const { data } = await db.from("orders").insert({}).select("id").single();
  return data!.id as string;
}

describe("addItem", () => {
  it("adds a fully-specified latte and returns authoritative line total", async () => {
    const menu = await getMenu();
    const latte = menu.find((i) => i.name === "Latte")!;
    const size = latte.modifier_groups.find((g) => g.name === "Size")!;
    const milk = latte.modifier_groups.find((g) => g.name === "Milk")!;
    const temp = latte.modifier_groups.find((g) => g.name === "Temperature")!;
    const large = size.modifiers.find((m) => m.name === "Large")!;
    const oat = milk.modifiers.find((m) => m.name === "Oat")!;
    const hot = temp.modifiers.find((m) => m.name === "Hot")!;

    const orderId = await freshOrder();
    const result = await addItem({
      order_id: orderId,
      item_id: latte.id,
      quantity: 2,
      modifiers: [
        { group_id: size.id, modifier_id: large.id },
        { group_id: milk.id, modifier_id: oat.id },
        { group_id: temp.id, modifier_id: hot.id },
      ],
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      const expectedUnit =
        latte.base_price_cents +
        large.price_delta_cents +
        oat.price_delta_cents +
        hot.price_delta_cents;
      expect(result.cart.lines[0].unit_price_cents).toBe(expectedUnit);
      expect(result.cart.lines[0].line_total_cents).toBe(expectedUnit * 2);
      expect(result.cart.total_cents).toBe(expectedUnit * 2);
    }
  });

  it("rejects when a required modifier group is missing", async () => {
    const menu = await getMenu();
    const latte = menu.find((i) => i.name === "Latte")!;
    const orderId = await freshOrder();
    const r = await addItem({ order_id: orderId, item_id: latte.id, quantity: 1, modifiers: [] });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.kind).toBe("missing_required_modifier");
  });

  it("rejects unavailable items", async () => {
    const db = supabaseServer();
    const { data } = await db
      .from("menu_items")
      .insert({ name: "TestUnavail", category: "espresso", base_price_cents: 100, available: false })
      .select("id")
      .single();
    const orderId = await freshOrder();
    const r = await addItem({ order_id: orderId, item_id: data!.id, quantity: 1, modifiers: [] });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.kind).toBe("item_unavailable");
    await db.from("menu_items").delete().eq("id", data!.id);
  });
});
