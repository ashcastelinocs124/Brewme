-- supabase/migrations/0002_orders.sql
create table orders (
  id              uuid primary key default gen_random_uuid(),
  status          text not null default 'cart'
                  check (status in ('cart','placed','in_progress','ready','completed','escalated')),
  started_at      timestamptz not null default now(),
  ended_at        timestamptz,
  total_cents     int not null default 0,
  payment_status  text not null default 'pending'
                  check (payment_status in ('pending','paid','failed')),
  created_at      timestamptz not null default now()
);

create table order_items (
  id                uuid primary key default gen_random_uuid(),
  order_id          uuid not null references orders(id) on delete cascade,
  menu_item_id      uuid not null references menu_items(id),
  quantity          int not null check (quantity > 0),
  unit_price_cents  int not null check (unit_price_cents >= 0),
  notes             text,
  selected_modifiers jsonb not null default '[]'::jsonb,
  created_at        timestamptz not null default now()
);

create table escalations (
  id                  uuid primary key default gen_random_uuid(),
  order_id            uuid references orders(id) on delete cascade,
  reason              text not null
                      check (reason in ('allergy','low_confidence','customer_request','payment_fail','out_of_stock')),
  transcript_snippet  text,
  resolved            boolean not null default false,
  created_at          timestamptz not null default now()
);

create index on order_items (order_id);
create index on orders (created_at);
create index on orders (status);
create index on escalations (resolved);
