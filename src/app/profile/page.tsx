"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, KeyRound, LogOut, Save, ShieldCheck, UserRound } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import AuthScreen from "@/components/auth-screen";

export default function ProfilePage(){
 const supabase=getSupabaseBrowserClient();
 const [user,setUser]=useState<User|null>(null);
 const [loading,setLoading]=useState(true);
 const [name,setName]=useState("");
 const [email,setEmail]=useState("");
 const [password,setPassword]=useState("");
 const [busy,setBusy]=useState(false);
 const [notice,setNotice]=useState("");
 const [error,setError]=useState("");
 useEffect(()=>{if(!supabase){setLoading(false);return;}supabase.auth.getUser().then(({data})=>{setUser(data.user);setName(String(data.user?.user_metadata?.full_name??data.user?.user_metadata?.name??""));setEmail(data.user?.email??"");setLoading(false);});const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,session)=>{setUser(session?.user??null);});return()=>subscription.unsubscribe();},[supabase]);
 async function save(event:FormEvent<HTMLFormElement>){event.preventDefault();if(!supabase)return;setBusy(true);setError("");setNotice("");const updates:{data:{full_name:string};email?:string;password?:string}={data:{full_name:name.trim()}};if(email.trim()!==user?.email)updates.email=email.trim();if(password)updates.password=password;const {data,error:updateError}=await supabase.auth.updateUser(updates);setBusy(false);if(updateError)setError(updateError.message);else{setUser(data.user);setPassword("");setNotice(updates.email?"Profile saved. Check your new email address to confirm the change.":"Profile and account settings saved.");}}
 if(loading)return <main className="grid min-h-screen place-items-center bg-[#090a0b] text-sm text-[#c9c5bc]">Loading your profile…</main>;
 if(!user)return <AuthScreen/>;
 const initials=(name||email).trim().slice(0,2).toUpperCase();
 return <main className="min-h-screen bg-[radial-gradient(ellipse_at_80%_0%,rgba(146,111,53,.13),transparent_34%),#090a0b] px-4 py-8 text-[#f4f1e9]"><div className="mx-auto max-w-3xl"><Link href="/" className="inline-flex items-center gap-2 text-xs text-[#969b9c] hover:text-[#e8cc91]"><ArrowLeft size={14}/> Back to workspace</Link><header className="mt-8"><p className="text-[10px] font-semibold uppercase tracking-[.25em] text-[#d8b56b]">Your account</p><h1 className="mt-2 text-3xl font-semibold">Profile & settings</h1><p className="mt-2 text-sm text-[#969b9c]">Manage your personal details and account security.</p></header>
 <section className="surface mt-7 rounded-2xl p-6"><div className="flex items-center gap-4"><div className="grid h-16 w-16 place-items-center rounded-2xl border border-[#d8b56b]/25 bg-[#d8b56b]/10 text-xl font-semibold text-[#e8cc91]">{initials}</div><div><p className="font-medium">{name||"Your profile"}</p><p className="mt-1 text-xs text-[#969b9c]">{user.email}</p><p className="mt-2 inline-flex items-center gap-1 text-[10px] text-emerald-300"><ShieldCheck size={12}/> Authenticated account</p></div></div></section>
 <form onSubmit={save} className="surface mt-5 rounded-2xl p-6"><div className="flex items-center gap-2"><UserRound size={17} className="text-[#d8b56b]"/><h2 className="font-semibold">Personal information</h2></div><div className="mt-5 grid gap-4 sm:grid-cols-2"><label className="text-xs text-[#969b9c]">Display name<input maxLength={80} value={name} onChange={e=>setName(e.target.value)} placeholder="Your name" className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white outline-none focus:border-[#d8b56b]/60"/></label><label className="text-xs text-[#969b9c]">Email address<input required type="email" value={email} onChange={e=>setEmail(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white outline-none focus:border-[#d8b56b]/60"/></label></div><div className="mt-7 flex items-center gap-2"><KeyRound size={17} className="text-[#d8b56b]"/><h2 className="font-semibold">Change password</h2></div><label className="mt-4 block text-xs text-[#969b9c]">New password <span className="text-[#777d7d]">(leave blank to keep current)</span><input minLength={8} type="password" autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 8 characters" className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white outline-none focus:border-[#d8b56b]/60"/></label>
 {error&&<p role="alert" className="mt-4 rounded-lg border border-rose-300/20 bg-rose-300/[.06] p-3 text-xs text-rose-200">{error}</p>}{notice&&<p role="status" className="mt-4 rounded-lg border border-emerald-300/20 bg-emerald-300/[.06] p-3 text-xs text-emerald-200">{notice}</p>}<button disabled={busy} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#d8b56b] px-5 py-3 text-sm font-semibold text-[#17130b] disabled:opacity-60"><Save size={15}/>{busy?"Saving…":"Save changes"}</button></form>
 <section className="surface mt-5 rounded-2xl p-6"><h2 className="font-semibold">Session</h2><p className="mt-2 text-xs leading-5 text-[#969b9c]">Sign out of this device. Your saved workspace remains attached to your account.</p><button onClick={()=>void supabase?.auth.signOut()} className="mt-4 inline-flex items-center gap-2 rounded-xl border border-rose-300/20 px-4 py-2.5 text-xs text-rose-200 hover:bg-rose-300/[.06]"><LogOut size={14}/> Sign out</button></section>
 <p className="mt-6 text-center text-[10px] text-[#777d7d]">Project 365 · Private account settings</p></div></main>;
}