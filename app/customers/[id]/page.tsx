import Link from "next/link";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { formatAmount, getCustomer } from "@/lib/customers";

export default async function CustomerDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ success?: string }> }) {
  const { id } = await params;
  const { success } = await searchParams;
  const customer = await getCustomer(id);
  if (!customer) notFound();
  const details = [["Phone", customer.phone ?? "—"], ["Customer type", customer.customer_type === "BUSINESS" ? "Business" : "Individual"], ["Address", customer.address ?? "—"], ["Outstanding amount", formatAmount(customer.outstanding_amount)], ["Notes", customer.notes ?? "—"]];
  return <AppShell><div className="flex flex-wrap items-start justify-between gap-4"><div><Link className="text-sm font-medium text-rice-600 hover:underline" href="/customers">← Customers</Link><h1 className="mt-4 text-3xl font-bold tracking-tight">{customer.name}</h1></div><Link className="rounded-lg border border-rice-200 px-4 py-2.5 text-sm font-semibold text-rice-900" href={`/customers/${id}/edit`}>Edit customer</Link></div>{success && <p className="mt-5 rounded-lg bg-green-50 p-3 text-sm text-green-700">Customer updated successfully.</p>}<section className="mt-6 max-w-3xl rounded-xl border border-rice-100 bg-white p-5 md:p-6"><dl className="grid gap-5 sm:grid-cols-2">{details.map(([label, value]) => <div key={label}><dt className="text-sm text-slate-500">{label}</dt><dd className="mt-1 font-medium">{value}</dd></div>)}</dl></section><section className="mt-6 max-w-3xl rounded-xl border border-rice-100 bg-white p-5 md:p-6"><h2 className="text-lg font-semibold">Ledger</h2><p className="mt-2 text-sm text-slate-500">Transaction history will be available after sales and payments are built.</p></section></AppShell>;
}
