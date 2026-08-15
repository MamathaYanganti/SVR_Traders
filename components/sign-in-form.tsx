"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function SignInForm() {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [isLoading, setIsLoading] = useState(false);

  async function signIn(formData: FormData) {
    setIsLoading(true);
    setError(undefined);
    const { error: signInError } = await createClient().auth.signInWithPassword({
      email: String(formData.get("email")), password: String(formData.get("password")),
    });
    setIsLoading(false);
    if (signInError) return setError(signInError.message);
    router.replace("/");
    router.refresh();
  }

  return <form action={signIn} className="mt-8 space-y-4">
    <label className="block text-sm font-medium">Email<input required name="email" type="email" className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 outline-none focus:border-rice-500" /></label>
    <label className="block text-sm font-medium">Password<input required name="password" type="password" className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 outline-none focus:border-rice-500" /></label>
    {error && <p className="text-sm text-red-600">{error}</p>}
    <button disabled={isLoading} className="w-full rounded-lg bg-rice-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rice-900 disabled:opacity-60">{isLoading ? "Signing in…" : "Sign in"}</button>
  </form>;
}
