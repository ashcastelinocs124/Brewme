import { describe, it, expect } from "vitest";
import { getCart } from "../getCart";
import { supabaseServer } from "../../supabase";

describe("getCart", () => {
  it("returns an empty cart for a brand-new order", async () => {
    const db = supabaseServer();
    const { data: o } = await db.from("orders").insert({}).select("id").single();
    const cart = await getCart({ order_id: o!.id });
    expect(cart.lines).toEqual([]);
    expect(cart.total_cents).toBe(0);
    expect(cart.status).toBe("cart");
  });
});
