"use client";
import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase";

export type Stats = {
  orders_today: number;
  revenue_cents: number;
  aov_cents: number;
  active_count: number;
  popular: { name: string; count: number }[];
  recent: { id: string; status: string; total_cents: number; created_at: string }[];
};

const empty: Stats = {
  orders_today: 0,
  revenue_cents: 0,
  aov_cents: 0,
  active_count: 0,
  popular: [],
  recent: [],
};

export function useStats(): Stats {
  const [s, setS] = useState<Stats>(empty);

  useEffect(() => {
    const db = supabaseBrowser();

    async function refresh() {
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);
      const iso = startOfDay.toISOString();

      const { data: orders } = await db
        .from("orders")
        .select("id,status,total_cents,created_at,order_items(menu_items(name),quantity)")
        .gte("created_at", iso)
        .in("status", ["placed", "in_progress", "ready", "completed"]);

      const list = orders ?? [];
      const revenue = list.reduce((s, o: any) => s + (o.total_cents ?? 0), 0);
      const counts: Record<string, number> = {};
      for (const o of list as any[]) {
        for (const it of o.order_items ?? []) {
          const k = it.menu_items?.name ?? "?";
          counts[k] = (counts[k] ?? 0) + (it.quantity ?? 0);
        }
      }
      const popular = Object.entries(counts)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

      const recent = [...list]
        .sort((a: any, b: any) => b.created_at.localeCompare(a.created_at))
        .slice(0, 10)
        .map((o: any) => ({
          id: o.id,
          status: o.status,
          total_cents: o.total_cents,
          created_at: o.created_at,
        }));

      setS({
        orders_today: list.length,
        revenue_cents: revenue,
        aov_cents: list.length ? Math.round(revenue / list.length) : 0,
        active_count: list.filter((o: any) =>
          ["placed", "in_progress"].includes(o.status)
        ).length,
        popular,
        recent,
      });
    }

    refresh();
    const ch = db
      .channel("dash-orders")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, refresh)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "order_items" },
        refresh
      )
      .subscribe();
    return () => {
      db.removeChannel(ch);
    };
  }, []);

  return s;
}
