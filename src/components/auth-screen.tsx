"use client";

import { FormEvent, useState } from "react";
import { ArrowRight, LockKeyhole, Target } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase";

export default function AuthScreen() {
  const supabase = getSupabaseBrowserClient();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setMessage("");
    setError("");
    try {
      if (mode === "signup") {
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (authError) throw authError;
        if (!data.session) {
          setMessage("Account created. Check your email for the confirmation link, then come back to sign in.");
        } else {
          setMessage("Account created. Opening your workspace…");
        }
      } else {
        const { error: authError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (authError) throw authError;
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Authentication failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[radial-gradient(ellipse_at_80%_0%,rgba(146,111,53,.16),transparent_36%),#090a0b] px-5 py-10 text-[#f4f1e9]">
      <section className="surface w-full max-w-md rounded-3xl p-7 sm:p-9">
        <div className="mb-8 flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-xl border border-[#d8b56b]/30 bg-[#d8b56b]/10 text-[#d8b56b]"><Target size={21} /></div>
          <div><p className="text-sm font-semibold tracking-[.18em]">PROJECT 365</p><p className="mt-1 text-[10px] tracking-[.2em] text-[#969b9c]">YOUR DIRECTION</p></div>
        </div>
        <p className="text-[10px] font-semibold uppercase tracking-[.2em] text-[#d8b56b]">Your year, your space</p>
        <h1 className="mt-2 text-2xl font-semibold">{mode === "signin" ? "Welcome back" : "Create your account"}</h1>
        <p className="mt-2 text-sm leading-6 text-[#969b9c]">Sign in to access your private resolutions, habits, journal and reviews from any device.</p>

        {!supabase ? (
          <div className="mt-6 rounded-xl border border-amber-300/20 bg-amber-300/[.06] p-4 text-xs leading-6 text-amber-100">
            Supabase is not configured yet. Add <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to your environment, then restart the app.
          </div>
        ) : (
          <form onSubmit={submit} className="mt-7 space-y-4">
            <label className="block text-xs text-[#c9c5bc]">Email address
              <input required type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="you@example.com" className="mt-2 w-full rounded-xl border border-white/10 bg-black/25 px-4 py-3 text-sm text-white outline-none transition focus:border-[#d8b56b]/60" />
            </label>
            <label className="block text-xs text-[#c9c5bc]">Password
              <input required minLength={8} type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} value={password} onChange={event => setPassword(event.target.value)} placeholder="At least 8 characters" className="mt-2 w-full rounded-xl border border-white/10 bg-black/25 px-4 py-3 text-sm text-white outline-none transition focus:border-[#d8b56b]/60" />
            </label>
            {error && <p role="alert" className="rounded-lg border border-rose-300/20 bg-rose-300/[.06] p-3 text-xs text-rose-200">{error}</p>}
            {message && <p role="status" className="rounded-lg border border-emerald-300/20 bg-emerald-300/[.06] p-3 text-xs leading-5 text-emerald-200">{message}</p>}
            <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#d8b56b] px-4 py-3.5 text-sm font-semibold text-[#17130b] transition hover:bg-[#e6c783] disabled:cursor-wait disabled:opacity-60">
              {busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"} {!busy && <ArrowRight size={16} />}
            </button>
          </form>
        )}
        {supabase && <button onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setError(""); setMessage(""); }} className="mt-6 w-full text-center text-xs text-[#969b9c] hover:text-[#e8cc91]">
          {mode === "signin" ? "New to Project 365? Create an account" : "Already have an account? Sign in"}
        </button>}
        <p className="mt-8 flex items-center justify-center gap-2 text-[10px] text-[#777d7d]"><LockKeyhole size={12} /> Private workspace · Secured by Supabase Auth</p>
      </section>
    </main>
  );
}
