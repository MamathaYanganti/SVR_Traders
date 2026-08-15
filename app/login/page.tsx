import { SignInForm } from "@/components/sign-in-form";

export default function LoginPage() { return <main className="grid min-h-screen place-items-center bg-rice-50 p-6"><section className="w-full max-w-sm rounded-2xl border border-rice-100 bg-white p-8 shadow-sm"><p className="text-xl font-bold text-rice-900">SVR Traders</p><h1 className="mt-8 text-2xl font-semibold">Sign in</h1><p className="mt-2 text-sm text-slate-600">Use the owner or staff account created in Supabase.</p><SignInForm /></section></main>; }
