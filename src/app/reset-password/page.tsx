"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, LockKeyhole, Target } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase";

export default function ResetPasswordPage() {
  const supabase = getSupabaseBrowserClient();
  const [password,setPassword]=useState("");
  const [confirm,setConfirm]=useState("");
  const [ready,setReady]=useState(false);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [error,setError]=useState("");
  useEffect(()=>{ if(!supabase)return; supabase.auth.getSession().then(({data})=>setReady(!!data.session)); const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,session)=>setReady(!!session)); return()=>subscription.unsubscribe(); },[supabase]);
  async function submit(event:FormEvent<HTMLFormElement>){event.preventDefault();if(!supabase)return;if(password!==confirm){setError("The passwords do not match.");return;}setBusy(true);setError("");setMessage("");const {error:updateError}=await supabase.auth.updateUser({password});setBusy(false);if(updateError)setError(updateError.message);else{setMessage("Your password has been updated. You can now sign in with it.");setPassword("");setConfirm("");}}
  return <main className="grid min-h-screen place-items-center bg-[radial-gradient(ellipse_at_80%_0%,rgba(146,111,53,.16),transparent_36%),#090a0b] px-5 py-10 text-[#f4f1e9]"><section className="surface w-full max-w-md rounded-3xl p-7 sm:p-9"><div className="mb-8 flex items-center gap-3"><div className="grid h-11 w-11 place-items-center rounded-xl border border-[#d8b56b]/30 bg-[#d8b56b]/10 text-[#d8b56b]"><Target size={21}/></div><div><p className="text-sm font-semibold tracking-[.18em]">PROJECT 365</p><p className="mt-1 text-[10px] tracking-[.2em] text-[#969b9c]">SECURE YOUR ACCOUNT</p></div></div><h1 className="text-2xl font-semibold">Choose a new password</h1><p className="mt-2 text-sm leading-6 text-[#969b9c]">Use at least 8 characters, including a lowercase letter, uppercase letter, number and symbol.</p>
  {!ready?<p className="mt-6 rounded-xl border border-amber-300/20 bg-amber-300/[.06] p-4 text-xs leading-5 text-amber-100">Open this page using the password reset link sent to your email. If the link expired, request a new one.</p>:<form onSubmit={submit} className="mt-7 space-y-4"><label className="block text-xs text-[#c9c5bc]">New password<input required minLength={8} type="password" autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-black/25 px-4 py-3 text-sm text-white outline-none focus:border-[#d8b56b]/60"/></label><label className="block text-xs text-[#c9c5bc]">Confirm new password<input required minLength={8} type="password" autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-black/25 px-4 py-3 text-sm text-white outline-none focus:border-[#d8b56b]/60"/></label><button disabled={busy} className="w-full rounded-xl bg-[#d8b56b] px-4 py-3.5 text-sm font-semibold text-[#17130b] disabled:opacity-60">{busy?"Updating…":"Update password"}</button></form>}
  {error&&<p role="alert" className="mt-4 rounded-lg border border-rose-300/20 bg-rose-300/[.06] p-3 text-xs text-rose-200">{error}</p>}{message&&<p role="status" className="mt-4 rounded-lg border border-emerald-300/20 bg-emerald-300/[.06] p-3 text-xs text-emerald-200">{message}</p>}<Link href="/" className="mt-6 inline-flex items-center gap-2 text-xs text-[#969b9c] hover:text-[#e8cc91]"><ArrowLeft size={14}/> Back to sign in</Link><LockKeyhole size={13} className="mt-7 text-[#777d7d]"/></section></main>;
}