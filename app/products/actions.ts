"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { businessDate } from "@/lib/products";
import { createClient } from "@/lib/supabase/server";

export type ProductFormState = { error?: string };
type ProductInput = { name: string; brand_or_mill: string | null; bag_weight: number; unit: string; active: boolean };
const field = (formData: FormData, name: string) => { const value = formData.get(name); return typeof value === "string" ? value.trim() : ""; };

function input(formData: FormData): ProductInput | ProductFormState {
  const name = field(formData, "name");
  const bagWeight = Number(field(formData, "bag_weight"));
  const unit = field(formData, "unit");
  if (!name) return { error: "Product name is required." };
  if (!Number.isFinite(bagWeight) || bagWeight <= 0) return { error: "Bag weight must be greater than zero." };
  if (!unit) return { error: "Unit is required." };
  return { name, brand_or_mill: field(formData, "brand_or_mill") || null, bag_weight: bagWeight, unit, active: formData.get("active") === "on" };
}
function isError(value: ProductInput | ProductFormState): value is ProductFormState { return "error" in value; }
function priceValue(formData: FormData): number | null | ProductFormState {
  const raw = field(formData, "today_price");
  if (!raw) return null;
  const price = Number(raw);
  return Number.isFinite(price) && price >= 0 ? price : { error: "Today's price must be zero or greater." };
}
async function addTodayPrice(productId: string, price: number) {
  const supabase = await createClient();
  return supabase.from("daily_prices").insert({ product_id: productId, price, effective_date: businessDate() });
}

export async function createProduct(_: ProductFormState, formData: FormData): Promise<ProductFormState> {
  const product = input(formData); const price = priceValue(formData);
  if (isError(product)) return product; if (price !== null && typeof price !== "number") return price;
  const supabase = await createClient();
  const { data, error } = await supabase.from("products").insert(product).select("id").single();
  if (error || !data) return { error: "Unable to add this product. Please try again." };
  if (price !== null) { const { error: priceError } = await addTodayPrice(data.id, price); if (priceError) return { error: "Product was added, but today's price could not be saved." }; }
  revalidatePath("/products"); redirect("/products?success=created");
}
export async function updateProduct(id: string, _: ProductFormState, formData: FormData): Promise<ProductFormState> {
  const product = input(formData); if (isError(product)) return product;
  const supabase = await createClient(); const { error } = await supabase.from("products").update(product).eq("id", id);
  if (error) return { error: "Unable to update this product. Please try again." };
  revalidatePath("/products"); revalidatePath(`/products/${id}`); redirect(`/products/${id}?success=updated`);
}
export async function setTodayPrice(id: string, _: ProductFormState, formData: FormData): Promise<ProductFormState> {
  const price = priceValue(formData); if (price === null) return { error: "Enter today's price." }; if (typeof price !== "number") return price;
  const { error } = await addTodayPrice(id, price); if (error) return { error: "Unable to save today's price. Please try again." };
  revalidatePath("/products"); revalidatePath(`/products/${id}`); redirect(`/products/${id}?success=price`);
}
export async function setProductActive(id: string, active: boolean) {
  const supabase = await createClient(); await supabase.from("products").update({ active }).eq("id", id);
  revalidatePath("/products"); revalidatePath(`/products/${id}`); redirect(`/products/${id}?success=status`);
}
