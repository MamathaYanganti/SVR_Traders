import { createClient } from "@/lib/supabase/server";

export type Product = { id: string; name: string; brand_or_mill: string | null; bag_weight: number | string; unit: string; active: boolean; created_at: string; updated_at: string };
export type DailyPrice = { id: string; product_id: string; price: number | string; effective_date: string; created_at: string };
export type ProductWithPrice = Product & { today_price: number | null };

export function businessDate() {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const part = (type: string) => parts.find((item) => item.type === type)?.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export async function getProducts(): Promise<ProductWithPrice[]> {
  const supabase = await createClient();
  const today = businessDate();
  const [{ data: productData, error: productError }, { data: priceData, error: priceError }] = await Promise.all([
    supabase.from("products").select("id,name,brand_or_mill,bag_weight,unit,active,created_at,updated_at").order("name"),
    supabase.from("daily_prices").select("id,product_id,price,effective_date,created_at").eq("effective_date", today).order("created_at", { ascending: false }),
  ]);
  if (productError) throw new Error(productError.message);
  if (priceError) throw new Error(priceError.message);
  const currentPrices = new Map<string, number>();
  for (const price of (priceData ?? []) as DailyPrice[]) if (!currentPrices.has(price.product_id)) currentPrices.set(price.product_id, Number(price.price));
  return ((productData ?? []) as Product[]).map((product) => ({ ...product, today_price: currentPrices.get(product.id) ?? null }));
}

export async function getProduct(id: string) {
  return (await getProducts()).find((product) => product.id === id) ?? null;
}

export async function getPriceHistory(productId: string): Promise<DailyPrice[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("daily_prices").select("id,product_id,price,effective_date,created_at").eq("product_id", productId).order("effective_date", { ascending: false }).order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as DailyPrice[];
}

export function formatAmount(amount: number) { return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(amount); }
