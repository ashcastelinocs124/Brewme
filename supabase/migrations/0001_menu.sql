-- supabase/migrations/0001_menu.sql
create extension if not exists "pgcrypto";

create table menu_items (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  description   text,
  category      text not null,
  base_price_cents int not null check (base_price_cents >= 0),
  available     boolean not null default true,
  allergens     text[] not null default '{}',
  image_url     text,
  created_at    timestamptz not null default now()
);

create table modifier_groups (
  id            uuid primary key default gen_random_uuid(),
  menu_item_id  uuid not null references menu_items(id) on delete cascade,
  name          text not null,
  required      boolean not null default false,
  min_select    int not null default 0,
  max_select    int not null default 1,
  display_order int not null default 0
);

create table modifiers (
  id                uuid primary key default gen_random_uuid(),
  group_id          uuid not null references modifier_groups(id) on delete cascade,
  name              text not null,
  price_delta_cents int not null default 0,
  available         boolean not null default true,
  allergens         text[] not null default '{}'
);

create index on modifier_groups (menu_item_id);
create index on modifiers (group_id);
