"use client";

import { useActionState } from "react";
import type { ProductFormState } from "@/app/products/actions";

type Product = { name: string; brand_or_mill: string | null; bag_weight: number | string; unit: string; active: boolean };
type Props = { action: (state: ProductFormState, formData: FormData) => Promise<ProductFormState>; product?: Product; includePrice?: boolean };
export function ProductForm({ action, product, includePrice = false }: Props) {
  const [state, formAction, pending] = useActionState(action, {});
  const inputClass = "mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-rice-500";
  return <form action={formAction} className="space-y-5"><div className="grid gap-5 sm:grid-cols-2"><label className="text-sm font-medium">Product name <span className="text-red-600">*</span><input className={inputClass} defaultValue={product?.name} name="name" required /></label><label className="text-sm font-medium">Brand/Mill<input className={inputClass} defaultValue={product?.brand_or_mill ?? ""} name="brand_or_mill" /></label><label className="text-sm font-medium">Bag weight <span className="text-red-600">*</span><input className={inputClass} defaultValue={product?.bag_weight} min="0.001" name="bag_weight" required step="0.001" type="number" /></label><label className="text-sm font-medium">Unit <span className="text-red-600">*</span><select className={inputClass} defaultValue={product?.unit ?? "KG"} name="unit"><option value="KG">KG</option></select></label>{includePrice && <label className="text-sm font-medium sm:col-span-2">Today&apos;s price<input className={inputClass} min="0" name="today_price" step="0.01" type="number" /><span className="mt-1 block text-xs font-normal text-slate-500">Optional. It will be saved as a separate price record for today.</span></label>}</div><label className="flex items-center gap-2 text-sm font-medium"><input defaultChecked={product?.active ?? true} name="active" type="checkbox" />Active product</label>{state.error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}<button className="rounded-lg bg-rice-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60" disabled={pending}>{pending ? "Saving…" : product ? "Save changes" : "Add product"}</button></form>;
}
