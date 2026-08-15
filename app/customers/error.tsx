"use client";

import { AppShell } from "@/components/app-shell";

export default function CustomersError({ reset }: { error: Error & { digest?: string }; reset: () => void }) { return <AppShell><section className="rounded-xl border border-red-100 bg-white p-6"><h1 className="text-xl font-semibold">Could not load customers</h1><p className="mt-2 text-sm text-slate-600">Please check your Supabase connection and try again.</p><button className="mt-5 rounded-lg bg-rice-600 px-4 py-2.5 text-sm font-semibold text-white" onClick={reset}>Try again</button></section></AppShell>; }
