alter table public.customers drop constraint if exists customers_collection_day_matches_type;

-- Collections are a shop schedule (Monday and Thursday), not a customer attribute.
-- Existing customer records are retained; obsolete per-customer day values become NONE.
update public.customers set collection_day = 'NONE' where collection_day <> 'NONE';

alter table public.customers add constraint customers_collection_day_not_applicable
  check (collection_day = 'NONE');
