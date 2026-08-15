-- Timestamp fields for the future individual-customer follow-up workflow.
-- Existing date-only values are preserved; no customer data is generated.
alter table public.customers
  add column if not exists last_contacted_at timestamptz,
  add column if not exists next_follow_up_at timestamptz;

create index if not exists customers_follow_up_at_idx
  on public.customers (next_follow_up_at)
  where customer_type = 'INDIVIDUAL' and next_follow_up_at is not null;
