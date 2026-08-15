-- SVR Traders foundation. This migration intentionally contains no seed or financial data.
create extension if not exists "pgcrypto";

create type public.customer_type as enum ('BUSINESS', 'INDIVIDUAL');
create type public.collection_day as enum ('MONDAY', 'THURSDAY', 'NONE');
create type public.sale_payment_status as enum ('PAID', 'CREDIT', 'PARTIAL_PAYMENT');
create type public.purchase_payment_status as enum ('PAID', 'CREDIT', 'PARTIAL_PAYMENT');
create type public.stock_movement_type as enum ('PURCHASE', 'SALE', 'RETURN', 'DAMAGE', 'ADJUSTMENT');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  phone text unique,
  address text,
  customer_type public.customer_type not null,
  collection_day public.collection_day not null default 'NONE',
  notes text,
  last_contacted_date date,
  next_follow_up_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint customers_collection_day_matches_type check (
    (customer_type = 'BUSINESS' and collection_day in ('MONDAY', 'THURSDAY'))
    or (customer_type = 'INDIVIDUAL' and collection_day = 'NONE')
  )
);

create table public.suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  phone text,
  address text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  brand_or_mill text,
  bag_weight numeric(10,3) not null check (bag_weight > 0),
  unit text not null default 'kg' check (length(trim(unit)) > 0),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.daily_prices (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete restrict,
  price numeric(12,2) not null check (price >= 0),
  effective_date date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, effective_date)
);

create table public.purchases (
  id uuid primary key default gen_random_uuid(),
  supplier_id uuid not null references public.suppliers(id) on delete restrict,
  purchase_date date not null default current_date,
  total_amount numeric(14,2) not null check (total_amount >= 0),
  payment_status public.purchase_payment_status not null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.purchase_items (
  id uuid primary key default gen_random_uuid(),
  purchase_id uuid not null references public.purchases(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  quantity_bags numeric(12,3) not null check (quantity_bags > 0),
  purchase_price_per_bag numeric(12,2) not null check (purchase_price_per_bag >= 0),
  total_amount numeric(14,2) not null check (total_amount >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint purchase_item_total_matches check (total_amount = round(quantity_bags * purchase_price_per_bag, 2))
);

create table public.sales (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references public.customers(id) on delete restrict,
  sale_date date not null default current_date,
  total_amount numeric(14,2) not null check (total_amount >= 0),
  payment_status public.sale_payment_status not null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint credit_sale_requires_customer check (payment_status = 'PAID' or customer_id is not null)
);

create table public.sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  quantity_bags numeric(12,3) not null check (quantity_bags > 0),
  actual_selling_price_per_bag numeric(12,2) not null check (actual_selling_price_per_bag >= 0),
  total_amount numeric(14,2) not null check (total_amount >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sale_item_total_matches check (total_amount = round(quantity_bags * actual_selling_price_per_bag, 2))
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete restrict,
  sale_id uuid references public.sales(id) on delete set null,
  payment_date date not null default current_date,
  amount numeric(14,2) not null check (amount > 0),
  payment_method text not null check (length(trim(payment_method)) > 0),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete restrict,
  movement_type public.stock_movement_type not null,
  quantity numeric(12,3) not null check (quantity <> 0),
  reference_type text,
  reference_id uuid,
  movement_date date not null default current_date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint stock_movement_sign_matches_type check (
    (movement_type in ('PURCHASE', 'RETURN') and quantity > 0)
    or (movement_type in ('SALE', 'DAMAGE') and quantity < 0)
    or movement_type = 'ADJUSTMENT'
  )
);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  expense_date date not null default current_date,
  category text not null check (length(trim(category)) > 0),
  description text,
  amount numeric(14,2) not null check (amount > 0),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index customers_name_idx on public.customers using gin (to_tsvector('simple', name));
create index customers_phone_idx on public.customers (phone) where phone is not null;
create index customers_follow_up_idx on public.customers (next_follow_up_date) where customer_type = 'INDIVIDUAL';
create index daily_prices_product_date_idx on public.daily_prices (product_id, effective_date desc);
create index purchases_supplier_date_idx on public.purchases (supplier_id, purchase_date desc);
create index purchases_purchase_date_idx on public.purchases (purchase_date desc);
create index purchase_items_product_idx on public.purchase_items (product_id);
create index sales_customer_date_idx on public.sales (customer_id, sale_date desc) where customer_id is not null;
create index sales_sale_date_idx on public.sales (sale_date desc);
create index sale_items_product_idx on public.sale_items (product_id);
create index payments_customer_date_idx on public.payments (customer_id, payment_date desc);
create index payments_sale_idx on public.payments (sale_id) where sale_id is not null;
create index stock_movements_product_date_idx on public.stock_movements (product_id, movement_date desc);

create or replace function public.set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;
create trigger profiles_updated_at before update on public.profiles for each row execute function public.set_updated_at();
create trigger customers_updated_at before update on public.customers for each row execute function public.set_updated_at();
create trigger suppliers_updated_at before update on public.suppliers for each row execute function public.set_updated_at();
create trigger products_updated_at before update on public.products for each row execute function public.set_updated_at();
create trigger daily_prices_updated_at before update on public.daily_prices for each row execute function public.set_updated_at();
create trigger purchases_updated_at before update on public.purchases for each row execute function public.set_updated_at();
create trigger purchase_items_updated_at before update on public.purchase_items for each row execute function public.set_updated_at();
create trigger sales_updated_at before update on public.sales for each row execute function public.set_updated_at();
create trigger sale_items_updated_at before update on public.sale_items for each row execute function public.set_updated_at();
create trigger payments_updated_at before update on public.payments for each row execute function public.set_updated_at();
create trigger stock_movements_updated_at before update on public.stock_movements for each row execute function public.set_updated_at();
create trigger expenses_updated_at before update on public.expenses for each row execute function public.set_updated_at();

-- The app reads balances from transactions; no editable balance column exists.
create view public.customer_outstanding with (security_invoker = true) as
select c.id as customer_id,
  coalesce(sum(s.total_amount) filter (where s.payment_status in ('CREDIT', 'PARTIAL_PAYMENT')), 0)
  - coalesce((select sum(p.amount) from public.payments p where p.customer_id = c.id), 0) as outstanding_amount
from public.customers c left join public.sales s on s.customer_id = c.id group by c.id;

create view public.product_stock with (security_invoker = true) as
select product_id, coalesce(sum(quantity), 0) as quantity_bags
from public.stock_movements group by product_id;

-- Create a matching profile for every Supabase Auth account.
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin insert into public.profiles (id, full_name) values (new.id, new.raw_user_meta_data ->> 'full_name'); return new; end;
$$;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.customers enable row level security;
alter table public.suppliers enable row level security;
alter table public.products enable row level security;
alter table public.daily_prices enable row level security;
alter table public.purchases enable row level security;
alter table public.purchase_items enable row level security;
alter table public.sales enable row level security;
alter table public.sale_items enable row level security;
alter table public.payments enable row level security;
alter table public.stock_movements enable row level security;
alter table public.expenses enable row level security;

-- Initial shop-wide access: Authenticated owner/staff accounts share one workspace.
create policy "Authenticated users can manage profiles" on public.profiles for all to authenticated using (true) with check (true);
create policy "Authenticated users can manage customers" on public.customers for all to authenticated using (true) with check (true);
create policy "Authenticated users can manage suppliers" on public.suppliers for all to authenticated using (true) with check (true);
create policy "Authenticated users can manage products" on public.products for all to authenticated using (true) with check (true);
create policy "Authenticated users can manage daily prices" on public.daily_prices for all to authenticated using (true) with check (true);
create policy "Authenticated users can manage purchases" on public.purchases for all to authenticated using (true) with check (true);
create policy "Authenticated users can manage purchase items" on public.purchase_items for all to authenticated using (true) with check (true);
create policy "Authenticated users can manage sales" on public.sales for all to authenticated using (true) with check (true);
create policy "Authenticated users can manage sale items" on public.sale_items for all to authenticated using (true) with check (true);
create policy "Authenticated users can manage payments" on public.payments for all to authenticated using (true) with check (true);
create policy "Authenticated users can manage stock movements" on public.stock_movements for all to authenticated using (true) with check (true);
create policy "Authenticated users can manage expenses" on public.expenses for all to authenticated using (true) with check (true);
