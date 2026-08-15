-- Keep every submitted price, including multiple revisions on one business day.
alter table public.daily_prices
  drop constraint if exists daily_prices_product_id_effective_date_key;

create index if not exists daily_prices_current_lookup_idx
  on public.daily_prices (product_id, effective_date desc, created_at desc);
