"use client";

import { useActionState, useState } from "react";
import type { CustomerFormState } from "@/app/customers/actions";

type Customer = { name: string; phone: string | null; address: string | null; customer_type: "BUSINESS" | "INDIVIDUAL"; collection_day: "MONDAY" | "THURSDAY" | "NONE"; notes: string | null };
type Props = { action: (state: CustomerFormState, formData: FormData) => Promise<CustomerFormState>; customer?: Customer };
const initialState: CustomerFormState = {};

export function CustomerForm({ action, customer }: Props) {
  const [state, formAction, pending] = useActionState(action, initialState);
  const [customerType, setCustomerType] = useState<Customer["customer_type"]>(customer?.customer_type ?? "BUSINESS");
  const inputClass = "mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-rice-500";
  return <form action={formAction} className="space-y-5">
    <div className="grid gap-5 sm:grid-cols-2">
      <label className="text-sm font-medium">Name <span className="text-red-600">*</span><input className={inputClass} name="name" required defaultValue={customer?.name} /></label>
      <label className="text-sm font-medium">Phone<input className={inputClass} name="phone" type="tel" defaultValue={customer?.phone ?? ""} /></label>
    </div>
    <fieldset><legend className="text-sm font-medium">Customer type <span className="text-red-600">*</span></legend><div className="mt-2 flex gap-3"><label className="rounded-lg border px-4 py-2 text-sm"><input className="mr-2" checked={customerType === "BUSINESS"} name="customer_type" onChange={() => setCustomerType("BUSINESS")} type="radio" value="BUSINESS" />Business</label><label className="rounded-lg border px-4 py-2 text-sm"><input className="mr-2" checked={customerType === "INDIVIDUAL"} name="customer_type" onChange={() => setCustomerType("INDIVIDUAL")} type="radio" value="INDIVIDUAL" />Individual</label></div></fieldset>
    <label className="block text-sm font-medium">Address<textarea className={inputClass} defaultValue={customer?.address ?? ""} name="address" rows={3} /></label>
    <label className="block text-sm font-medium">Notes<textarea className={inputClass} defaultValue={customer?.notes ?? ""} name="notes" rows={3} /></label>
    {state.error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}
    <button className="rounded-lg bg-rice-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rice-900 disabled:opacity-60" disabled={pending}>{pending ? "Saving…" : customer ? "Save changes" : "Add customer"}</button>
  </form>;
}
