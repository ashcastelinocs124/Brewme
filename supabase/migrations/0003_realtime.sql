-- supabase/migrations/0003_realtime.sql
alter publication supabase_realtime add table orders;
alter publication supabase_realtime add table order_items;
alter publication supabase_realtime add table escalations;
