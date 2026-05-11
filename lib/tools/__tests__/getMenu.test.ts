import { describe, it, expect } from "vitest";
import { getMenu } from "../getMenu";

describe("getMenu", () => {
  it("returns menu items with modifier groups and modifiers nested", async () => {
    const menu = await getMenu();
    expect(menu.length).toBeGreaterThanOrEqual(15);
    const latte = menu.find((i) => i.name === "Latte");
    expect(latte).toBeDefined();
    expect(latte!.modifier_groups.length).toBeGreaterThan(0);
    const size = latte!.modifier_groups.find((g) => g.name === "Size");
    expect(size).toBeDefined();
    expect(size!.modifiers.length).toBe(3);
  });

  it("excludes unavailable items when include_unavailable is false (default)", async () => {
    const menu = await getMenu();
    expect(menu.every((i) => i.available)).toBe(true);
  });

  it("includes unavailable items when explicitly requested", async () => {
    const menu = await getMenu({ include_unavailable: true });
    expect(menu.length).toBeGreaterThanOrEqual(15);
  });
});
