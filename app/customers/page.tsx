import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { formatAmount, getCustomers } from "@/lib/customers";

type SearchParams = Promise<{ q?: string; filter?: string; success?: string }>;
export default async function CustomersPage({ searchParams }: { searchParams: SearchParams }) {
  const { q = "", filter = "all", success } = await searchParams;
  const customers = await getCustomers();
  const query = q.toLocaleLowerCase();
  const filtered = customers.filter((customer) => {
    const matchesSearch = !query || customer.name.toLocaleLowerCase().includes(query) || customer.phone?.toLocaleLowerCase().includes(query);
    const matchesFilter = filter === "business" ? customer.customer_type === "BUSINESS" : filter === "individual" ? customer.customer_type === "INDIVIDUAL" : filter === "outstanding" ? customer.outstanding_amount > 0 : true;
    return matchesSearch && matchesFilter;
  });
  const counts = { total: customers.length, business: customers.filter((c) => c.customer_type === "BUSINESS").length, individual: customers.filter((c) => c.customer_type === "INDIVIDUAL").length, outstanding: customers.filter((c) => c.outstanding_amount > 0).length };
  return <AppShell><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-sm font-semibold uppercase tracking-wider text-rice-600">Customer master</p><h1 className="mt-1 text-3xl font-bold tracking-tight">Customers</h1></div><Link className="rounded-lg bg-rice-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rice-900" href="/customers/new">Add customer</Link></div>
    {success && <p className="mt-5 rounded-lg bg-green-50 p-3 text-sm text-green-700">Customer {success === "created" ? "added" : "updated"} successfully.</p>}
    <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[["Total Customers", counts.total], ["Business Customers", counts.business], ["Individual Customers", counts.individual], ["With Outstanding Balance", counts.outstanding]].map(([label, count]) => <div className="rounded-xl border border-rice-100 bg-white p-4" key={label as string}><p className="text-sm text-slate-500">{label}</p><p className="mt-2 text-2xl font-bold">{count}</p></div>)}</div>
    <form className="mt-6 flex flex-col gap-3 sm:flex-row"><input className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-rice-500" defaultValue={q} name="q" placeholder="Search by customer name or phone" /><select className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm" defaultValue={filter} name="filter"><option value="all">All</option><option value="business">Business</option><option value="individual">Individual</option><option value="outstanding">Outstanding</option></select><button className="rounded-lg border border-rice-200 px-4 py-2.5 text-sm font-medium text-rice-900">Apply</button></form>
    <section className="mt-5 overflow-hidden rounded-xl border border-rice-100 bg-white">{filtered.length === 0 ? <div className="p-10 text-center"><p className="font-medium">No customers found</p><p className="mt-1 text-sm text-slate-500">Add a customer or adjust your search and filters.</p></div> : <div className="overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-rice-50 text-slate-500"><tr>{["Customer Name", "Phone", "Type", "Outstanding", "Actions"].map((heading) => <th className="px-5 py-3 font-medium" key={heading}>{heading}</th>)}</tr></thead><tbody>{filtered.map((customer) => <tr className="border-t border-rice-100" key={customer.id}><td className="px-5 py-4 font-medium">{customer.name}</td><td className="px-5 py-4 text-slate-600">{customer.phone ?? "—"}</td><td className="px-5 py-4">{customer.customer_type === "BUSINESS" ? "Business" : "Individual"}</td><td className="px-5 py-4 font-medium">{formatAmount(customer.outstanding_amount)}</td><td className="whitespace-nowrap px-5 py-4"><Link className="mr-3 text-rice-600 hover:underline" href={`/customers/${customer.id}`}>View</Link><Link className="text-rice-600 hover:underline" href={`/customers/${customer.id}/edit`}>Edit</Link></td></tr>)}</tbody></table></div>}</section>
  </AppShell>;
}
