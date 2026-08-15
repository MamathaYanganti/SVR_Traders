import { AppShell } from "@/components/app-shell";
export default function ProductsLoading() { return <AppShell><div className="h-8 w-44 rounded bg-rice-100" /><div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[1, 2, 3, 4].map((item) => <div className="h-24 rounded-xl bg-white" key={item} />)}</div><div className="mt-6 h-64 rounded-xl bg-white" /></AppShell>; }
