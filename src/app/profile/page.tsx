"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, KeyRound, LogOut, Save, ShieldCheck, UserRound, Trash2, Monitor, Globe } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import AuthScreen from "@/components/auth-screen";

type UserWithPendingEmail = User & { new_email?: string };

export default function ProfilePage() {
  const supabase = getSupabaseBrowserClient();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [securityBusy, setSecurityBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    let active = true;
    void supabase.auth.getUser().then(({ data, error: userError }) => {
      if (!active) return;
      if (userError) setError(userError.message);
      setUser(data.user);
      setName(String(data.user?.user_metadata?.full_name ?? data.user?.user_metadata?.name ?? ""));
      setEmail(data.user?.email ?? "");
      setLoading(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => { active = false; subscription.unsubscribe(); };
  }, [supabase]);

  const providers = Array.isArray(user?.app_metadata?.providers)
    ? user.app_metadata.providers as string[]
    : user?.identities?.map(identity => identity.provider) ?? [];
  const pendingEmail = (user as UserWithPendingEmail | null)?.new_email;
  const initials = (name || email).trim().slice(0, 2).toUpperCase();

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !user) return;
    setBusy(true); setError(""); setNotice("");
    const updates: { data: { full_name: string }; email?: string; password?: string } = {
      data: { full_name: name.trim() },
    };
    if (email.trim() !== user.email) updates.email = email.trim();
    if (password) updates.password = password;
    const { data, error: updateError } = await supabase.auth.updateUser(updates);
    setBusy(false);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    setUser(data.user);
    setPassword("");
    setNotice(updates.email
      ? "Email change requested. Follow the confirmation instructions sent by Supabase. Your current email stays active until confirmation."
      : "Profile and account settings saved.");
  }

  async function signOutOtherSessions() {
    if (!supabase) return;
    setSecurityBusy(true); setError(""); setNotice("");
    const { error: signOutError } = await supabase.auth.signOut({ scope: "others" });
    setSecurityBusy(false);
    if (signOutError) setError(signOutError.message);
    else setNotice("Other active sessions have been signed out. This device remains signed in.");
  }

  async function signOutEverywhere() {
    if (!supabase) return;
    setSecurityBusy(true);
    const { error: signOutError } = await supabase.auth.signOut({ scope: "global" });
    if (signOutError) { setError(signOutError.message); setSecurityBusy(false); }
    else window.location.assign("/");
  }

  async function deleteAccount() {
    if (!supabase || !user) return;
    const confirmation = window.prompt("This permanently deletes your account and cloud workspace. Type DELETE to confirm.");
    if (confirmation !== "DELETE") return;
    setSecurityBusy(true); setError(""); setNotice("");
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error("Your session expired. Sign in again.");
      const response = await fetch("/api/account", {
        method: "DELETE",
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      const payload = await response.json() as { error?: string };
      if (!response.ok) throw new Error(payload.error ?? "Account deletion failed.");
      await supabase.auth.signOut({ scope: "local" });
      window.location.assign("/");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Account deletion failed.");
      setSecurityBusy(false);
    }
  }

  if (loading) return <main className="grid min-h-screen place-items-center bg-[#090a0b] text-sm text-[#c9c5bc]">Loading your profile…</main>;
  if (!user) return <AuthScreen />;

  return (
    <main className="min-h-screen bg-[radial-gradient(ellipse_at_80%_0%,rgba(146,111,53,.13),transparent_34%),#090a0b] px-4 py-8 text-[#f4f1e9]">
      <div className="mx-auto max-w-3xl">
        <Link href="/" className="inline-flex items-center gap-2 text-xs text-[#969b9c] hover:text-[#e8cc91]"><ArrowLeft size={14}/> Back to workspace</Link>
        <header className="mt-8"><p className="text-[10px] font-semibold uppercase tracking-[.25em] text-[#d8b56b]">Your account</p><h1 className="mt-2 text-3xl font-semibold">Profile & settings</h1><p className="mt-2 text-sm text-[#969b9c]">Manage your personal details and account security.</p></header>
        <section className="surface mt-7 rounded-2xl p-6">
          <div className="flex items-center gap-4"><div className="grid h-16 w-16 place-items-center rounded-2xl border border-[#d8b56b]/25 bg-[#d8b56b]/10 text-xl font-semibold text-[#e8cc91]">{initials}</div><div><p className="font-medium">{name || "Your profile"}</p><p className="mt-1 text-xs text-[#969b9c]">{user.email}</p><p className="mt-2 inline-flex items-center gap-1 text-[10px] text-emerald-300"><ShieldCheck size={12}/> Authenticated account</p></div></div>
        </section>
        <form onSubmit={save} className="surface mt-5 rounded-2xl p-6">
          <div className="flex items-center gap-2"><UserRound size={17} className="text-[#d8b56b]"/><h2 className="font-semibold">Personal information</h2></div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="text-xs text-[#969b9c]">Display name<input maxLength={80} value={name} onChange={event=>setName(event.target.value)} placeholder="Your name" className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white outline-none focus:border-[#d8b56b]/60"/></label>
            <label className="text-xs text-[#969b9c]">Email address<input required type="email" value={email} onChange={event=>setEmail(event.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white outline-none focus:border-[#d8b56b]/60"/></label>
          </div>
          <div className="mt-7 flex items-center gap-2"><KeyRound size={17} className="text-[#d8b56b]"/><h2 className="font-semibold">Change password</h2></div>
          <label className="mt-4 block text-xs text-[#969b9c]">New password <span className="text-[#777d7d]">(leave blank to keep current)</span><input minLength={8} type="password" autoComplete="new-password" value={password} onChange={event=>setPassword(event.target.value)} placeholder="At least 8 characters" className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white outline-none focus:border-[#d8b56b]/60"/></label>
          {pendingEmail && <p role="status" className="mt-4 rounded-lg border border-amber-300/20 bg-amber-300/[.06] p-3 text-xs text-amber-200">Email change pending: confirm the link sent to {pendingEmail}. Your current email remains active until confirmation.</p>}
          {error && <p role="alert" className="mt-4 rounded-lg border border-rose-300/20 bg-rose-300/[.06] p-3 text-xs text-rose-200">{error}</p>}
          {notice && <p role="status" className="mt-4 rounded-lg border border-emerald-300/20 bg-emerald-300/[.06] p-3 text-xs text-emerald-200">{notice}</p>}
          <button disabled={busy} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#d8b56b] px-5 py-3 text-sm font-semibold text-[#17130b] disabled:opacity-60"><Save size={15}/>{busy ? "Saving…" : "Save changes"}</button>
        </form>
        <section className="surface mt-5 rounded-2xl p-6">
          <div className="flex items-center gap-2"><Monitor size={17} className="text-[#d8b56b]"/><h2 className="font-semibold">Sessions & connected accounts</h2></div>
          <p className="mt-2 text-xs leading-5 text-[#969b9c]">Supabase manages active sessions. You can revoke other sessions or sign out everywhere.</p>
          <div className="mt-4 flex flex-wrap gap-2"><button disabled={securityBusy} onClick={()=>void signOutOtherSessions()} className="rounded-xl border border-white/10 px-4 py-2.5 text-xs text-[#d5d1c8] disabled:opacity-50">Sign out other sessions</button><button disabled={securityBusy} onClick={()=>void signOutEverywhere()} className="inline-flex items-center gap-2 rounded-xl border border-rose-300/20 px-4 py-2.5 text-xs text-rose-200 disabled:opacity-50"><LogOut size={14}/> Sign out everywhere</button></div>
          <div className="mt-5 border-t border-white/[.07] pt-4"><div className="flex items-center gap-2"><Globe size={15} className="text-[#d8b56b]"/><p className="text-xs font-medium">Connected sign-in providers</p></div><div className="mt-2 flex flex-wrap gap-2">{providers.length ? providers.map(provider=><span key={provider} className="rounded-lg border border-emerald-300/20 bg-emerald-300/[.05] px-3 py-2 text-xs text-emerald-200">{provider === "google" ? "Google" : provider}</span>) : <span className="text-xs text-[#969b9c]">No provider details available.</span>}</div></div>
        </section>
        <section className="mt-5 rounded-2xl border border-rose-300/20 bg-rose-300/[.035] p-6"><div className="flex items-center gap-2 text-rose-200"><Trash2 size={17}/><h2 className="font-semibold">Delete account</h2></div><p className="mt-2 text-xs leading-5 text-[#b6a1a1]">Permanently deletes your Supabase account and its cloud workspace. This cannot be undone. Export a backup first if you want to keep your data.</p><button disabled={securityBusy} onClick={()=>void deleteAccount()} className="mt-4 rounded-xl bg-rose-400/15 px-4 py-2.5 text-xs font-semibold text-rose-200 hover:bg-rose-400/25 disabled:opacity-50">{securityBusy ? "Working…" : "Permanently delete account"}</button></section>
        <p className="mt-6 text-center text-[10px] text-[#777d7d]">Project 365 · Private account settings</p>
      </div>
    </main>
  );
}
