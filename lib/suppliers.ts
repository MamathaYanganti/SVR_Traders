import { createClient } from "@/lib/supabase/server";
export type Supplier = { id: string; name: string; phone: string | null; address: string | null; notes: string | null; created_at: string; updated_at: string };
export async function getSuppliers(): Promise<Supplier[]> { const supabase = await createClient(); const { data, error } = await supabase.from("suppliers").select("id,name,phone,address,notes,created_at,updated_at").order("name"); if (error) throw new Error(error.message); return (data ?? []) as Supplier[]; }
export async function getSupplier(id: string) { return (await getSuppliers()).find((supplier) => supplier.id === id) ?? null; }
