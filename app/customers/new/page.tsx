import Link from "next/link";
import { createCustomer } from "@/app/customers/actions";
import { AppShell } from "@/components/app-shell";
import { CustomerForm } from "@/components/customer-form";

export default function NewCustomerPage() { return <AppShell><Link className="text-sm font-medium text-rice-600 hover:underline" href="/customers">← Customers</Link><h1 className="mt-4 text-3xl font-bold tracking-tight">Add customer</h1><section className="mt-6 max-w-2xl rounded-xl border border-rice-100 bg-white p-5 md:p-6"><CustomerForm action={createCustomer} /></section></AppShell>; }
