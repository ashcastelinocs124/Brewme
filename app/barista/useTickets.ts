"use client";
import { useEffect, useRef, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase";

export type Ticket = {
  id: string;
  status: "placed" | "in_progress" | "ready" | "escalated";
  total_cents: number;
  created_at: string;
  items: {
    name: string;
    quantity: number;
    modifiers: { name: string }[];
    notes: string | null;
  }[];
};

export type Escalation = {
  id: string;
  order_id: string;
  reason: string;
  transcript_snippet: string | null;
};

export function useTickets() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [escalations, setEscalations] = useState<Escalation[]>([]);
  const prevCountRef = useRef(0);

  useEffect(() => {
    const db = supabaseBrowser();

    async function fetchAll() {
      const { data } = await db
        .from("orders")
        .select(
          `id,status,total_cents,created_at,order_items(menu_items(name),quantity,selected_modifiers,notes)`
        )
        .in("status", ["placed", "in_progress", "ready", "escalated"])
        .order("created_at");
      const next: Ticket[] = (data ?? []).map((r: any) => ({
        id: r.id,
        status: r.status,
        total_cents: r.total_cents,
        created_at: r.created_at,
        items: (r.order_items ?? []).map((it: any) => ({
          name: it.menu_items?.name ?? "?",
          quantity: it.quantity,
          modifiers: it.selected_modifiers ?? [],
          notes: it.notes,
        })),
      }));
      if (next.length > prevCountRef.current) playChime();
      prevCountRef.current = next.length;
      setTickets(next);

      const { data: esc } = await db
        .from("escalations")
        .select("*")
        .eq("resolved", false)
        .order("created_at", { ascending: false });
      setEscalations(esc ?? []);
    }

    fetchAll();

    const ch1 = db
      .channel("orders")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, fetchAll)
      .subscribe();
    const ch2 = db
      .channel("order_items")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "order_items" },
        fetchAll
      )
      .subscribe();
    const ch3 = db
      .channel("escalations")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "escalations" },
        fetchAll
      )
      .subscribe();

    return () => {
      db.removeChannel(ch1);
      db.removeChannel(ch2);
      db.removeChannel(ch3);
    };
  }, []);

  async function advance(id: string, to: "in_progress" | "ready" | "completed") {
    await supabaseBrowser().from("orders").update({ status: to }).eq("id", id);
  }
  async function resolveEscalation(id: string) {
    await supabaseBrowser().from("escalations").update({ resolved: true }).eq("id", id);
  }

  return { tickets, escalations, advance, resolveEscalation };
}

function playChime() {
  if (typeof Audio === "undefined") return;
  try {
    const a = new Audio("/chime.mp3");
    a.volume = 0.4;
    a.play().catch(() => {});
  } catch {
    /* ignore */
  }
}
