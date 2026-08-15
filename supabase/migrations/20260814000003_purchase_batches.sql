alter type public.purchase_payment_status add value if not exists 'PENDING';
alter type public.purchase_payment_status add value if not exists 'PARTIAL';
alter table public.purchases add column if not exists reference_number text;

create table public.inventory_batches (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete restrict,
  purchase_item_id uuid not null unique references public.purchase_items(id) on delete restrict,
  received_quantity numeric(12,3) not null check (received_quantity > 0),
  remaining_quantity numeric(12,3) not null check (remaining_quantity >= 0 and remaining_quantity <= received_quantity),
  purchase_price_per_bag numeric(12,2) not null check (purchase_price_per_bag >= 0),
  received_at date not null,
  created_at timestamptz not null default now()
);
create index inventory_batches_product_fifo_idx on public.inventory_batches (product_id, received_at, created_at) where remaining_quantity > 0;

create or replace function public.create_purchase_with_batches(
  p_supplier_id uuid, p_purchase_date date, p_reference_number text, p_notes text,
  p_payment_status public.purchase_payment_status, p_items jsonb
) returns uuid language plpgsql as $$
declare v_purchase_id uuid; v_item jsonb; v_item_id uuid; v_total numeric(14,2) := 0;
begin
  if p_supplier_id is null or p_purchase_date is null or jsonb_array_length(p_items) = 0 then raise exception 'Supplier, date and at least one item are required'; end if;
  for v_item in select * from jsonb_array_elements(p_items) loop
    if (v_item->>'product_id') is null or (v_item->>'quantity_bags')::numeric <= 0 or (v_item->>'purchase_price_per_bag')::numeric < 0 then raise exception 'Each purchase item needs a product, positive quantity and valid price'; end if;
    v_total := v_total + round((v_item->>'quantity_bags')::numeric * (v_item->>'purchase_price_per_bag')::numeric, 2);
  end loop;
  insert into public.purchases (supplier_id, purchase_date, reference_number, notes, payment_status, total_amount)
  values (p_supplier_id, p_purchase_date, nullif(trim(p_reference_number), ''), nullif(trim(p_notes), ''), p_payment_status, v_total) returning id into v_purchase_id;
  for v_item in select * from jsonb_array_elements(p_items) loop
    insert into public.purchase_items (purchase_id, product_id, quantity_bags, purchase_price_per_bag, total_amount)
    values (v_purchase_id, (v_item->>'product_id')::uuid, (v_item->>'quantity_bags')::numeric, (v_item->>'purchase_price_per_bag')::numeric, round((v_item->>'quantity_bags')::numeric * (v_item->>'purchase_price_per_bag')::numeric, 2)) returning id into v_item_id;
    insert into public.stock_movements (product_id, movement_type, quantity, reference_type, reference_id, movement_date, notes)
    values ((v_item->>'product_id')::uuid, 'PURCHASE', (v_item->>'quantity_bags')::numeric, 'PURCHASE_ITEM', v_item_id, p_purchase_date, nullif(trim(p_notes), ''));
    insert into public.inventory_batches (product_id, purchase_item_id, received_quantity, remaining_quantity, purchase_price_per_bag, received_at)
    values ((v_item->>'product_id')::uuid, v_item_id, (v_item->>'quantity_bags')::numeric, (v_item->>'quantity_bags')::numeric, (v_item->>'purchase_price_per_bag')::numeric, p_purchase_date);
  end loop;
  return v_purchase_id;
end;
$$;

alter table public.inventory_batches enable row level security;
create policy "Authenticated users can manage inventory batches" on public.inventory_batches for all to authenticated using (true) with check (true);
