import Link from "next/link";
import { notFound } from "next/navigation";
import { updateCustomer } from "@/app/customers/actions";
import { AppShell } from "@/components/app-shell";
import { CustomerForm } from "@/components/customer-form";
import { getCustomer } from "@/lib/customers";

export default async function EditCustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const customer = await getCustomer(id);
  if (!customer) notFound();
  const action = updateCustomer.bind(null, id);
  return <AppShell><Link className="text-sm font-medium text-rice-600 hover:underline" href={`/customers/${id}`}>← {customer.name}</Link><h1 className="mt-4 text-3xl font-bold tracking-tight">Edit customer</h1><section className="mt-6 max-w-2xl rounded-xl border border-rice-100 bg-white p-5 md:p-6"><CustomerForm action={action} customer={customer} /></section></AppShell>;
}
