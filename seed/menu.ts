import "../lib/loadDotenv";
import { supabaseServer } from "../lib/supabase";

type ModSpec = { name: string; price_delta_cents?: number; allergens?: string[] };
type GroupSpec = { name: string; required?: boolean; min?: number; max?: number; mods: ModSpec[] };
type ItemSpec = {
  name: string;
  description: string;
  category: "espresso" | "brewed" | "tea" | "cold" | "pastry";
  price: number;
  allergens?: string[];
  groups?: GroupSpec[];
};

const sizes: GroupSpec = {
  name: "Size", required: true, min: 1, max: 1,
  mods: [
    { name: "Small" },
    { name: "Medium", price_delta_cents: 50 },
    { name: "Large", price_delta_cents: 100 },
  ],
};

const milks: GroupSpec = {
  name: "Milk", required: true, min: 1, max: 1,
  mods: [
    { name: "Whole", allergens: ["dairy"] },
    { name: "Oat" },
    { name: "Almond", allergens: ["nuts"] },
    { name: "Soy", allergens: ["soy"] },
    { name: "Skim", allergens: ["dairy"] },
  ],
};

const temp: GroupSpec = {
  name: "Temperature", required: true, min: 1, max: 1,
  mods: [{ name: "Hot" }, { name: "Iced" }],
};

const shots: GroupSpec = {
  name: "Extra shots", required: false, min: 0, max: 4,
  mods: [{ name: "Extra shot", price_delta_cents: 75 }],
};

const decaf: GroupSpec = {
  name: "Caffeine", required: false, min: 0, max: 1,
  mods: [{ name: "Decaf" }],
};

const items: ItemSpec[] = [
  { name: "Espresso", description: "Double shot", category: "espresso", price: 3.0,
    groups: [decaf, shots] },
  { name: "Americano", description: "Espresso with hot water", category: "espresso", price: 3.5,
    groups: [sizes, temp, decaf, shots] },
  { name: "Latte", description: "Espresso with steamed milk", category: "espresso", price: 4.5,
    groups: [sizes, temp, milks, decaf, shots] },
  { name: "Cappuccino", description: "Espresso, steamed milk, foam", category: "espresso", price: 4.25,
    groups: [sizes, milks, decaf, shots] },
  { name: "Macchiato", description: "Espresso marked with foam", category: "espresso", price: 4.5,
    groups: [sizes, milks, decaf, shots] },
  { name: "Mocha", description: "Espresso, chocolate, steamed milk", category: "espresso", price: 5.0,
    allergens: ["dairy"], groups: [sizes, temp, milks, decaf, shots] },
  { name: "Flat White", description: "Espresso with microfoam", category: "espresso", price: 4.75,
    groups: [sizes, milks, decaf, shots] },
  { name: "Drip Coffee", description: "House blend", category: "brewed", price: 2.75,
    groups: [sizes, decaf] },
  { name: "Cold Brew", description: "16-hour steeped", category: "cold", price: 4.0,
    groups: [sizes] },
  { name: "Iced Latte", description: "Espresso over ice with milk", category: "cold", price: 4.75,
    groups: [sizes, milks, shots] },
  { name: "Matcha Latte", description: "Whisked matcha with milk", category: "tea", price: 5.25,
    groups: [sizes, temp, milks] },
  { name: "Chai Latte", description: "Spiced black tea with milk", category: "tea", price: 4.75,
    groups: [sizes, temp, milks] },
  { name: "Earl Grey", description: "Bergamot black tea", category: "tea", price: 3.0,
    groups: [sizes, temp] },
  { name: "Green Tea", description: "Sencha leaves", category: "tea", price: 3.0,
    groups: [sizes, temp] },
  { name: "Croissant", description: "Butter croissant", category: "pastry", price: 3.5,
    allergens: ["gluten", "dairy"] },
  { name: "Chocolate Croissant", description: "Pain au chocolat", category: "pastry", price: 4.0,
    allergens: ["gluten", "dairy"] },
  { name: "Almond Biscotti", description: "Twice-baked almond cookie", category: "pastry", price: 2.5,
    allergens: ["gluten", "nuts"] },
  { name: "GF Banana Bread", description: "Gluten-free, dairy-free", category: "pastry", price: 4.5,
    allergens: [] },
];

async function seed() {
  const db = supabaseServer();
  console.log("Wiping menu...");
  await db.from("menu_items").delete().gt("created_at", "1970-01-01");

  for (const item of items) {
    const { data: inserted, error } = await db
      .from("menu_items")
      .insert({
        name: item.name,
        description: item.description,
        category: item.category,
        base_price_cents: Math.round(item.price * 100),
        allergens: item.allergens ?? [],
      })
      .select("id")
      .single();
    if (error || !inserted) throw error ?? new Error("insert failed");

    for (const [i, group] of (item.groups ?? []).entries()) {
      const { data: g, error: gErr } = await db
        .from("modifier_groups")
        .insert({
          menu_item_id: inserted.id,
          name: group.name,
          required: group.required ?? false,
          min_select: group.min ?? 0,
          max_select: group.max ?? 1,
          display_order: i,
        })
        .select("id")
        .single();
      if (gErr || !g) throw gErr ?? new Error("group insert failed");

      for (const m of group.mods) {
        const { error: mErr } = await db.from("modifiers").insert({
          group_id: g.id,
          name: m.name,
          price_delta_cents: m.price_delta_cents ?? 0,
          allergens: m.allergens ?? [],
        });
        if (mErr) throw mErr;
      }
    }
    console.log(`  ${item.name}`);
  }
  console.log(`Seeded ${items.length} items.`);
}

seed().catch((e) => {
  console.error(e);
  process.exit(1);
});
