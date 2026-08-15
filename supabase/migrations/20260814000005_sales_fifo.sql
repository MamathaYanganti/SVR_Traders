alter table public.sales add column if not exists reference_number text;

create table public.sale_item_cost_allocations (
  id uuid primary key default gen_random_uuid(),
  sale_item_id uuid not null references public.sale_items(id) on delete cascade,
  inventory_batch_id uuid not null references public.inventory_batches(id) on delete restrict,
  quantity_bags integer not null check (quantity_bags > 0),
  cost_per_bag numeric(12,2) not null check (cost_per_bag >= 0),
  created_at timestamptz not null default now()
);
create index sale_item_cost_allocations_item_idx on public.sale_item_cost_allocations (sale_item_id);
alter table public.sale_item_cost_allocations enable row level security;
create policy "Authenticated users can manage sale cost allocations" on public.sale_item_cost_allocations for all to authenticated using (true) with check (true);

create or replace function public.create_sale_with_fifo(
  p_customer_id uuid, p_sale_date date, p_reference_number text, p_notes text,
  p_payment_status public.sale_payment_status, p_paid_amount numeric, p_items jsonb
) returns uuid language plpgsql as $$
declare v_sale_id uuid; v_item jsonb; v_sale_item_id uuid; v_batch record; v_needed integer; v_take integer; v_total numeric(14,2) := 0; v_paid numeric(14,2) := coalesce(p_paid_amount, 0);
begin
  if jsonb_array_length(p_items) = 0 then raise exception 'At least one sale item is required'; end if;
  if p_customer_id is null and p_payment_status <> 'PAID' then raise exception 'Walk-in sales must be paid'; end if;
  for v_item in select * from jsonb_array_elements(p_items) loop
    if (v_item->>'product_id') is null or (v_item->>'quantity_bags')::integer <= 0 or (v_item->>'actual_selling_price_per_bag')::numeric < 0 then raise exception 'Invalid sale item'; end if;
    if coalesce((select sum(remaining_quantity) from public.inventory_batches where product_id = (v_item->>'product_id')::uuid), 0) < (v_item->>'quantity_bags')::integer then raise exception 'Insufficient stock. Only % bags are available.', coalesce((select sum(remaining_quantity) from public.inventory_batches where product_id = (v_item->>'product_id')::uuid), 0); end if;
    v_total := v_total + round((v_item->>'quantity_bags')::numeric * (v_item->>'actual_selling_price_per_bag')::numeric, 2);
  end loop;
  if p_payment_status = 'PAID' then v_paid := v_total; elsif p_payment_status = 'CREDIT' then v_paid := 0; elsif v_paid < 0 or v_paid >= v_total then raise exception 'Partial payment must be less than the total'; end if;
  insert into public.sales (customer_id, sale_date, reference_number, notes, payment_status, total_amount) values (p_customer_id, p_sale_date, nullif(trim(p_reference_number), ''), nullif(trim(p_notes), ''), p_payment_status, v_total) returning id into v_sale_id;
  for v_item in select * from jsonb_array_elements(p_items) loop
    insert into public.sale_items (sale_id, product_id, quantity_bags, actual_selling_price_per_bag, total_amount) values (v_sale_id, (v_item->>'product_id')::uuid, (v_item->>'quantity_bags')::integer, (v_item->>'actual_selling_price_per_bag')::numeric, round((v_item->>'quantity_bags')::numeric * (v_item->>'actual_selling_price_per_bag')::numeric, 2)) returning id into v_sale_item_id;
    v_needed := (v_item->>'quantity_bags')::integer;
    for v_batch in select * from public.inventory_batches where product_id = (v_item->>'product_id')::uuid and remaining_quantity > 0 order by received_at, created_at for update loop
      exit when v_needed = 0; v_take := least(v_needed, v_batch.remaining_quantity::integer);
      update public.inventory_batches set remaining_quantity = remaining_quantity - v_take where id = v_batch.id;
      insert into public.sale_item_cost_allocations (sale_item_id, inventory_batch_id, quantity_bags, cost_per_bag) values (v_sale_item_id, v_batch.id, v_take, v_batch.purchase_price_per_bag);
      v_needed := v_needed - v_take;
    end loop;
    insert into public.stock_movements (product_id, movement_type, quantity, reference_type, reference_id, movement_date, notes) values ((v_item->>'product_id')::uuid, 'SALE', -((v_item->>'quantity_bags')::integer), 'SALE_ITEM', v_sale_item_id, p_sale_date, nullif(trim(p_notes), ''));
  end loop;
  if p_customer_id is not null and v_paid > 0 then insert into public.payments (customer_id, sale_id, payment_date, amount, payment_method, notes) values (p_customer_id, v_sale_id, p_sale_date, v_paid, 'CASH', 'Sale payment'); end if;
  return v_sale_id;
end;
$$;
