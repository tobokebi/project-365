"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { ArrowRight, LockKeyhole, Target } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase";

export default function AuthScreen() {
  const supabase = getSupabaseBrowserClient();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [awaitingOtp, setAwaitingOtp] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function signInWithGoogle() {
    if (!supabase) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: window.location.origin,
        },
      });
      if (oauthError) throw oauthError;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not continue with Google. Please try again.");
      setBusy(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setMessage("");
    setError("");
    if (mode === "signup") {
      const passwordChecks = [
        [password.length >= 8, "at least 8 characters"],
        [/[a-z]/.test(password), "a lowercase letter"],
        [/[A-Z]/.test(password), "an uppercase letter"],
        [/[0-9]/.test(password), "a number"],
        [/[^A-Za-z0-9]/.test(password), "a symbol"],
      ] as const;
      const missing = passwordChecks.filter(([valid]) => !valid).map(([, label]) => label);
      if (missing.length) {
        setError(`Your password needs ${missing.join(", ")}.`);
        return;
      }
    }
    setBusy(true);
    try {
      if (mode === "signup") {
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (authError) throw authError;
        if (!data.session) {
          setAwaitingOtp(true);
          setMessage("We sent a 6-digit verification code to your email. Enter it below to activate your account.");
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
      const rawMessage = cause instanceof Error ? cause.message : "";
      setError(/password.*(contain|character|weak|length)/i.test(rawMessage)
        ? "Your password must have at least 8 characters, including a lowercase letter, uppercase letter, number and symbol."
        : rawMessage || "Authentication failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }


  async function verifySignupOtp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const { error: verifyError } = await supabase.auth.verifyOtp({ email: email.trim(), token: otp.trim(), type: "signup" });
      if (verifyError) throw verifyError;
      setMessage("Email verified. Opening your workspace…");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "That code could not be verified. Try again.");
    } finally { setBusy(false); }
  }

  async function resendSignupOtp() {
    if (!supabase) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const { error: resendError } = await supabase.auth.resend({ type: "signup", email: email.trim() });
      if (resendError) throw resendError;
      setMessage("A fresh verification code has been sent. Check your inbox.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not resend the code. Please try again.");
    } finally { setBusy(false); }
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
        ) : awaitingOtp ? (
          <form onSubmit={verifySignupOtp} className="mt-7 space-y-4">
            <label className="block text-xs text-[#c9c5bc]">6-digit email verification code
              <input required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" minLength={6} maxLength={6} value={otp} onChange={event => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="000000" className="mt-2 w-full rounded-xl border border-white/10 bg-black/25 px-4 py-4 text-center text-2xl tracking-[.5em] text-white outline-none transition focus:border-[#d8b56b]/60" />
            </label>
            {error && <p role="alert" className="rounded-lg border border-rose-300/20 bg-rose-300/[.06] p-3 text-xs text-rose-200">{error}</p>}
            {message && <p role="status" className="rounded-lg border border-emerald-300/20 bg-emerald-300/[.06] p-3 text-xs leading-5 text-emerald-200">{message}</p>}
            <button disabled={busy || otp.length !== 6} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#d8b56b] px-4 py-3.5 text-sm font-semibold text-[#17130b] transition hover:bg-[#e6c783] disabled:cursor-wait disabled:opacity-60">{busy ? "Verifying…" : "Verify email"} {!busy && <ArrowRight size={16} />}</button>
            <button type="button" disabled={busy} onClick={resendSignupOtp} className="w-full text-center text-xs text-[#d8b56b] hover:text-[#e8cc91] disabled:opacity-50">Resend verification code</button>
          </form>
        ) : (
          <form onSubmit={submit} className="mt-7 space-y-4">
            <label className="block text-xs text-[#c9c5bc]">Email address
              <input required type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="you@example.com" className="mt-2 w-full rounded-xl border border-white/10 bg-black/25 px-4 py-3 text-sm text-white outline-none transition focus:border-[#d8b56b]/60" />
            </label>
            <label className="block text-xs text-[#c9c5bc]">Password
              <input required minLength={8} type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} value={password} onChange={event => setPassword(event.target.value)} placeholder="At least 8 characters" className="mt-2 w-full rounded-xl border border-white/10 bg-black/25 px-4 py-3 text-sm text-white outline-none transition focus:border-[#d8b56b]/60" />
            </label>
            {mode === "signin" && <div className="-mt-2 text-right"><Link href="/forgot-password" className="text-[11px] text-[#d8b56b] hover:text-[#e8cc91]">Forgot password?</Link></div>}
            {mode === "signup" && <p className="-mt-2 text-[11px] leading-5 text-[#969b9c]">Use at least 8 characters, including a lowercase letter, uppercase letter, number and symbol.</p>}
            {error && <p role="alert" className="rounded-lg border border-rose-300/20 bg-rose-300/[.06] p-3 text-xs text-rose-200">{error}</p>}
            {message && <p role="status" className="rounded-lg border border-emerald-300/20 bg-emerald-300/[.06] p-3 text-xs leading-5 text-emerald-200">{message}</p>}
            <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#d8b56b] px-4 py-3.5 text-sm font-semibold text-[#17130b] transition hover:bg-[#e6c783] disabled:cursor-wait disabled:opacity-60">{busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"} {!busy && <ArrowRight size={16} />}</button>
          </form>
        )}
        {supabase && !awaitingOtp && (
          <div className="mt-7">
            <div className="relative mb-5 flex items-center">
              <div className="h-px flex-1 bg-white/10" />
              <span className="px-3 text-[10px] uppercase tracking-[.16em] text-[#777d7d]">Or continue with</span>
              <div className="h-px flex-1 bg-white/10" />
            </div>
            <button type="button" onClick={signInWithGoogle} disabled={busy} className="flex w-full items-center justify-center gap-3 rounded-xl border border-white/10 bg-white/[.04] px-4 py-3.5 text-sm font-medium text-[#e8e5de] transition hover:border-white/20 hover:bg-white/[.07] disabled:cursor-wait disabled:opacity-60">
              <span aria-hidden="true" className="grid h-5 w-5 place-items-center rounded-full bg-white text-sm font-bold text-[#4285f4]">G</span>
              {busy ? "Connecting…" : "Continue with Google"}
            </button>
          </div>
        )}
        {supabase && !awaitingOtp && <button onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setError(""); setMessage(""); }} className="mt-6 w-full text-center text-xs text-[#969b9c] hover:text-[#e8cc91]">
          {mode === "signin" ? "New to Project 365? Create an account" : "Already have an account? Sign in"}
        </button>}
        <p className="mt-8 flex items-center justify-center gap-2 text-[10px] text-[#777d7d]"><LockKeyhole size={12} /> Private workspace · Secured by Supabase Auth</p>
      </section>
    </main>
  );
}
