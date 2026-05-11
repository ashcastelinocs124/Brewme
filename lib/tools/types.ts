export type Modifier = {
  id: string;
  name: string;
  price_delta_cents: number;
  available: boolean;
  allergens: string[];
};

export type ModifierGroup = {
  id: string;
  name: string;
  required: boolean;
  min_select: number;
  max_select: number;
  modifiers: Modifier[];
};

export type MenuItem = {
  id: string;
  name: string;
  description: string | null;
  category: string;
  base_price_cents: number;
  available: boolean;
  allergens: string[];
  modifier_groups: ModifierGroup[];
};

export type SelectedModifier = {
  group_id: string;
  modifier_id: string;
  name: string;
  price_delta_cents: number;
};

export type CartLine = {
  order_item_id: string;
  menu_item_id: string;
  name: string;
  quantity: number;
  unit_price_cents: number;
  line_total_cents: number;
  selected_modifiers: SelectedModifier[];
  notes: string | null;
};

export type CartSummary = {
  order_id: string;
  status: string;
  lines: CartLine[];
  subtotal_cents: number;
  total_cents: number;
};
