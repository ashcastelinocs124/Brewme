import { describe, it, expect } from "vitest";
import { searchMenu } from "../searchMenu";

describe("searchMenu", () => {
  it("returns items whose name or description matches the query", async () => {
    const r = await searchMenu({ query: "latte" });
    expect(r.length).toBeGreaterThan(0);
    expect(
      r.every(
        (i) =>
          i.name.toLowerCase().includes("latte") ||
          (i.description?.toLowerCase().includes("latte") ?? false)
      )
    ).toBe(true);
  });

  it("filters out items whose default allergens overlap the excluded set", async () => {
    const r = await searchMenu({ filter_allergens: ["gluten"] });
    expect(r.every((i) => !i.allergens.includes("gluten"))).toBe(true);
    expect(r.some((i) => i.name === "GF Banana Bread")).toBe(true);
  });

  it("combines query + allergen filter", async () => {
    const r = await searchMenu({ query: "tea", filter_allergens: ["dairy"] });
    expect(r.every((i) => !i.allergens.includes("dairy"))).toBe(true);
  });
});
