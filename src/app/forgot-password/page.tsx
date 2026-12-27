"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Mail, Target } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase";

export default function ForgotPasswordPage() {
  const supabase = getSupabaseBrowserClient();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) { setError("Supabase is not configured."); return; }
    setBusy(true); setError(""); setMessage("");
    const { error: requestError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);
    if (requestError) setError(requestError.message);
    else setMessage("If an account exists for that email, a password reset link has been sent. Check your inbox.");
  }

  return <main className="grid min-h-screen place-items-center bg-[radial-gradient(ellipse_at_80%_0%,rgba(146,111,53,.16),transparent_36%),#090a0b] px-5 py-10 text-[#f4f1e9]">
    <section className="surface w-full max-w-md rounded-3xl p-7 sm:p-9">
      <div className="mb-8 flex items-center gap-3"><div className="grid h-11 w-11 place-items-center rounded-xl border border-[#d8b56b]/30 bg-[#d8b56b]/10 text-[#d8b56b]"><Target size={21}/></div><div><p className="text-sm font-semibold tracking-[.18em]">PROJECT 365</p><p className="mt-1 text-[10px] tracking-[.2em] text-[#969b9c]">ACCOUNT RECOVERY</p></div></div>
      <p className="text-[10px] font-semibold uppercase tracking-[.2em] text-[#d8b56b]">Back into your workspace</p><h1 className="mt-2 text-2xl font-semibold">Reset your password</h1><p className="mt-2 text-sm leading-6 text-[#969b9c]">Enter the email address linked to your account and we’ll send you a secure reset link.</p>
      <form onSubmit={submit} className="mt-7 space-y-4"><label className="block text-xs text-[#c9c5bc]">Email address<input required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" className="mt-2 w-full rounded-xl border border-white/10 bg-black/25 px-4 py-3 text-sm text-white outline-none focus:border-[#d8b56b]/60"/></label>
      {error&&<p role="alert" className="rounded-lg border border-rose-300/20 bg-rose-300/[.06] p-3 text-xs text-rose-200">{error}</p>}
      {message&&<p role="status" className="rounded-lg border border-emerald-300/20 bg-emerald-300/[.06] p-3 text-xs leading-5 text-emerald-200">{message}</p>}
      <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#d8b56b] px-4 py-3.5 text-sm font-semibold text-[#17130b] disabled:opacity-60"><Mail size={16}/>{busy?"Sending…":"Send reset link"}</button></form>
      <Link href="/" className="mt-6 inline-flex items-center gap-2 text-xs text-[#969b9c] hover:text-[#e8cc91]"><ArrowLeft size={14}/> Back to sign in</Link>
    </section>
  </main>;
}