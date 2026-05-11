import { supabaseServer } from "../supabase";

export type EscalationReason =
  | "allergy"
  | "low_confidence"
  | "customer_request"
  | "payment_fail"
  | "out_of_stock";

export async function escalate(input: {
  order_id: string;
  reason: EscalationReason;
  transcript_snippet?: string;
}): Promise<{ ok: true; escalation_id: string }> {
  const db = supabaseServer();
  const { data, error } = await db
    .from("escalations")
    .insert({
      order_id: input.order_id,
      reason: input.reason,
      transcript_snippet: input.transcript_snippet ?? null,
    })
    .select("id")
    .single();
  if (error || !data) throw error ?? new Error("insert failed");
  await db.from("orders").update({ status: "escalated" }).eq("id", input.order_id);
  return { ok: true, escalation_id: data.id };
}
