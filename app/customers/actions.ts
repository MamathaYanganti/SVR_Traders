"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type CustomerFormState = { error?: string };

type CustomerInput = {
  name: string;
  phone: string | null;
  address: string | null;
  customer_type: "BUSINESS" | "INDIVIDUAL";
  collection_day: "MONDAY" | "THURSDAY" | "NONE";
  notes: string | null;
};

function value(formData: FormData, field: string) {
  const entry = formData.get(field);
  return typeof entry === "string" ? entry.trim() : "";
}

function customerInput(formData: FormData): CustomerInput | CustomerFormState {
  const name = value(formData, "name");
  const customerType = value(formData, "customer_type");
  if (!name) return { error: "Customer name is required." };
  if (customerType !== "BUSINESS" && customerType !== "INDIVIDUAL") return { error: "Select a customer type." };
  const phone = value(formData, "phone");
  return { name, phone: phone || null, address: value(formData, "address") || null, customer_type: customerType, collection_day: "NONE", notes: value(formData, "notes") || null };
}

function isError(input: CustomerInput | CustomerFormState): input is CustomerFormState {
  return "error" in input;
}

async function phoneExists(phone: string | null, excludingId?: string) {
  if (!phone) return false;
  const supabase = await createClient();
  let query = supabase.from("customers").select("id").eq("phone", phone).limit(1);
  if (excludingId) query = query.neq("id", excludingId);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []).length > 0;
}

export async function createCustomer(_: CustomerFormState, formData: FormData): Promise<CustomerFormState> {
  const input = customerInput(formData);
  if (isError(input)) return input;
  if (await phoneExists(input.phone)) return { error: "A customer with this phone number already exists." };
  const supabase = await createClient();
  const { error } = await supabase.from("customers").insert(input);
  if (error?.code === "23505") return { error: "A customer with this phone number already exists." };
  if (error) return { error: "Unable to add this customer. Please try again." };
  revalidatePath("/customers");
  redirect("/customers?success=created");
}

export async function updateCustomer(id: string, _: CustomerFormState, formData: FormData): Promise<CustomerFormState> {
  const input = customerInput(formData);
  if (isError(input)) return input;
  if (await phoneExists(input.phone, id)) return { error: "A customer with this phone number already exists." };
  const supabase = await createClient();
  const { error } = await supabase.from("customers").update(input).eq("id", id);
  if (error?.code === "23505") return { error: "A customer with this phone number already exists." };
  if (error) return { error: "Unable to update this customer. Please try again." };
  revalidatePath("/customers");
  revalidatePath(`/customers/${id}`);
  redirect(`/customers/${id}?success=updated`);
}
