import { describe, it, expect } from "vitest";
import { supabaseServer } from "../../supabase";

describe("supabase connection", () => {
  it("can read menu_items", async () => {
    const db = supabaseServer();
    const { data, error } = await db.from("menu_items").select("id").limit(1);
    expect(error).toBeNull();
    expect(data).toBeDefined();
    expect(data!.length).toBeGreaterThan(0);
  });
});
