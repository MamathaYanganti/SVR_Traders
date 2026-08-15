# SVR Traders

Foundation for a Next.js and Supabase rice-business management app. No business records are seeded.

## Local setup

1. Install Node.js 20.9 or later.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and fill in your Supabase project URL and anon key.
4. In Supabase, open the SQL Editor and run `supabase/migrations/20260814000000_initial_schema.sql` once. Alternatively, install the Supabase CLI and run `supabase link` followed by `supabase db push`.
5. In Supabase Auth, enable your chosen email sign-in provider and create the first owner/staff account. The database trigger creates its `profiles` row automatically.
6. Run `npm run dev`, then open `http://localhost:3000`.

Run `npm run build` before deployment.

## Data model notes

- Current prices live in `daily_prices`; sale items preserve their actual transaction price.
- `customer_outstanding` is a derived view, based on credit/partial sales less recorded payments. Enter any initial partial payment as a `payments` record.
- `product_stock` is derived solely from signed `stock_movements` rows.
- RLS permits all authenticated staff access for this first, single-shop version. Advanced roles are intentionally not included.
