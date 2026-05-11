import { describe, it, expect } from "vitest";
import { escalate } from "../escalate";
import { supabaseServer } from "../../supabase";

describe("escalate", () => {
  it("inserts a row in escalations and flips order status", async () => {
    const db = supabaseServer();
    const { data: o } = await db.from("orders").insert({}).select("id").single();
    const r = await escalate({
      order_id: o!.id,
      reason: "allergy",
      transcript_snippet: "I'm allergic to nuts",
    });
    expect(r.ok).toBe(true);
    const { data: row } = await db
      .from("escalations")
      .select("*")
      .eq("order_id", o!.id)
      .single();
    expect(row?.reason).toBe("allergy");
    const { data: order } = await db
      .from("orders")
      .select("status")
      .eq("id", o!.id)
      .single();
    expect(order?.status).toBe("escalated");
  });
});
