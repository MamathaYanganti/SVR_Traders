import { createClient } from "@/lib/supabase/server";

export type Customer = {
  id: string; name: string; phone: string | null; address: string | null; customer_type: "BUSINESS" | "INDIVIDUAL";
  collection_day: "MONDAY" | "THURSDAY" | "NONE"; notes: string | null; last_contacted_at: string | null; next_follow_up_at: string | null;
  created_at: string; updated_at: string;
};
type OutstandingRow = { customer_id: string; outstanding_amount: number | string };
export type CustomerWithOutstanding = Customer & { outstanding_amount: number };

export async function getCustomers(): Promise<CustomerWithOutstanding[]> {
  const supabase = await createClient();
  const [{ data: customerData, error: customerError }, { data: outstandingData, error: outstandingError }] = await Promise.all([
    supabase.from("customers").select("id,name,phone,address,customer_type,collection_day,notes,last_contacted_at,next_follow_up_at,created_at,updated_at").order("name"),
    supabase.from("customer_outstanding").select("customer_id,outstanding_amount"),
  ]);
  if (customerError) throw new Error(customerError.message);
  if (outstandingError) throw new Error(outstandingError.message);
  const outstandingByCustomer = new Map(((outstandingData ?? []) as OutstandingRow[]).map((row) => [row.customer_id, Number(row.outstanding_amount)]));
  return ((customerData ?? []) as Customer[]).map((customer) => ({ ...customer, outstanding_amount: outstandingByCustomer.get(customer.id) ?? 0 }));
}

export async function getCustomer(id: string) {
  return (await getCustomers()).find((customer) => customer.id === id) ?? null;
}

export function formatAmount(amount: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(amount);
}
