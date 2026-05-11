import { describe, it, expect, beforeEach } from "vitest";
import { addItem } from "../addItem";
import { confirmOrder } from "../confirmOrder";
import { getMenu } from "../getMenu";
import { supabaseServer } from "../../supabase";

async function seededOrder() {
  const db = supabaseServer();
  const { data: o } = await db.from("orders").insert({}).select("id").single();
  const drip = (await getMenu()).find((i) => i.name === "Drip Coffee")!;
  const sg = drip.modifier_groups.find((g) => g.name === "Size")!;
  await addItem({
    order_id: o!.id,
    item_id: drip.id,
    quantity: 1,
    modifiers: [{ group_id: sg.id, modifier_id: sg.modifiers[0].id }],
  });
  return o!.id as string;
}

describe("confirmOrder", () => {
  beforeEach(() => {
    delete process.env.DEMO_FORCE_PAYMENT_FAIL;
  });

  it("succeeds when payment toggle is off", async () => {
    process.env.DEMO_FORCE_PAYMENT_FAIL = "false";
    const id = await seededOrder();
    const r = await confirmOrder({ order_id: id });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.order.payment_status).toBe("paid");
      expect(r.order.status).toBe("placed");
      expect(r.eta_minutes).toBeGreaterThan(0);
    }
  });

  it("fails payment when toggle is on", async () => {
    process.env.DEMO_FORCE_PAYMENT_FAIL = "true";
    const id = await seededOrder();
    const r = await confirmOrder({ order_id: id });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.kind).toBe("payment_failed");
  });

  it("refuses to confirm an empty order", async () => {
    process.env.DEMO_FORCE_PAYMENT_FAIL = "false";
    const db = supabaseServer();
    const { data: o } = await db.from("orders").insert({}).select("id").single();
    const r = await confirmOrder({ order_id: o!.id });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.kind).toBe("empty_cart");
  });
});
