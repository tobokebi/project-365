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
      setError(
        /password.*(contain|character|weak|length)/i.test(rawMessage)
          ? "Your password must have at least 8 characters, including a lowercase letter, uppercase letter, number and symbol."
          : rawMessage || "Authentication failed. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function verifySignupOtp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const { error: verifyError } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: otp.trim(),
        type: "signup",
      });
      if (verifyError) throw verifyError;
      setMessage("Email verified. Opening your workspace…");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "That code could not be verified. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function resendSignupOtp() {
    if (!supabase) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const { error: resendError } = await supabase.auth.resend({
        type: "signup",
        email: email.trim(),
      });
      if (resendError) throw resendError;
      setMessage("A fresh verification code has been sent. Check your inbox.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not resend the code. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-canvas px-5 py-10 text-ink">
      <section className="surface animate-modal-pop w-full max-w-md rounded-2xl p-7 sm:p-9">
        <div className="mb-9 flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-xl border border-[var(--accent-line)] bg-[var(--accent-soft)] text-gold">
            <Target size={21} />
          </div>
          <div>
            <p className="text-sm font-semibold tracking-[.18em] text-ink">PROJECT 365</p>
            <p className="mt-0.5 text-[11px] tracking-[.14em] text-muted">Your direction</p>
          </div>
        </div>

        <p className="text-[11px] font-semibold uppercase tracking-[.18em] text-gold">Your year, your space</p>
        <h1 className="mt-2 font-serif text-3xl font-medium text-ink">
          {mode === "signin" ? "Welcome back" : "Create your account"}
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          Sign in to access your private resolutions, habits, journal and reviews from any device.
        </p>

        {!supabase ? (
          <div className="surface-soft mt-6 rounded-xl border-[var(--accent-line)] p-4 text-xs leading-6 text-ink-soft">
            Supabase is not configured yet. Add <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
            <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to your environment, then restart the app.
          </div>
        ) : awaitingOtp ? (
          <form onSubmit={verifySignupOtp} className="mt-7 space-y-4">
            <label className="block text-xs text-ink-soft">
              6-digit email verification code
              <input
                required
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                minLength={6}
                maxLength={6}
                value={otp}
                onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="000000"
                className="field mt-2 w-full rounded-xl px-4 py-4 text-center text-2xl tracking-[.5em]"
              />
            </label>
            {error && (
              <p role="alert" className="rounded-lg border border-rose-500/25 bg-rose-500/10 p-3 text-xs text-rose-500">
                {error}
              </p>
            )}
            {message && (
              <p role="status" className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 p-3 text-xs leading-5 text-emerald-500">
                {message}
              </p>
            )}
            <button
              disabled={busy || otp.length !== 6}
              className="btn-primary flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3.5 text-sm disabled:cursor-wait disabled:opacity-60"
            >
              {busy ? "Verifying…" : "Verify email"} {!busy && <ArrowRight size={16} />}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={resendSignupOtp}
              className="w-full text-center text-xs text-gold hover:underline disabled:opacity-50"
            >
              Resend verification code
            </button>
          </form>
        ) : (
          <form onSubmit={submit} className="mt-7 space-y-4">
            <label className="block text-xs text-ink-soft">
              Email address
              <input
                required
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                className="field mt-2 w-full rounded-xl px-4 py-3 text-sm"
              />
            </label>
            <label className="block text-xs text-ink-soft">
              Password
              <input
                required
                minLength={8}
                type="password"
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="At least 8 characters"
                className="field mt-2 w-full rounded-xl px-4 py-3 text-sm"
              />
            </label>
            {mode === "signin" && (
              <div className="-mt-1 text-right">
                <Link href="/forgot-password" className="text-xs text-gold hover:underline">
                  Forgot password?
                </Link>
              </div>
            )}
            {mode === "signup" && (
              <p className="-mt-1 text-xs leading-5 text-muted">
                Use at least 8 characters, including a lowercase letter, uppercase letter, number and symbol.
              </p>
            )}
            {error && (
              <p role="alert" className="rounded-lg border border-rose-500/25 bg-rose-500/10 p-3 text-xs text-rose-500">
                {error}
              </p>
            )}
            {message && (
              <p role="status" className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 p-3 text-xs leading-5 text-emerald-500">
                {message}
              </p>
            )}
            <button
              disabled={busy}
              className="btn-primary flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3.5 text-sm disabled:cursor-wait disabled:opacity-60"
            >
              {busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}{" "}
              {!busy && <ArrowRight size={16} />}
            </button>
          </form>
        )}

        {supabase && !awaitingOtp && (
          <div className="mt-7">
            <div className="relative mb-5 flex items-center">
              <div className="h-px flex-1 bg-line" />
              <span className="px-3 text-[11px] uppercase tracking-[.14em] text-muted">Or continue with</span>
              <div className="h-px flex-1 bg-line" />
            </div>
            <button
              type="button"
              onClick={signInWithGoogle}
              disabled={busy}
              className="btn-quiet flex w-full items-center justify-center gap-3 rounded-xl bg-[var(--subtle-fill)] px-4 py-3.5 text-sm font-medium text-ink disabled:cursor-wait disabled:opacity-60"
            >
              <span aria-hidden="true" className="grid h-5 w-5 place-items-center rounded-full bg-white text-sm font-bold text-[#4285f4] shadow-sm">
                G
              </span>
              {busy ? "Connecting…" : "Continue with Google"}
            </button>
          </div>
        )}

        {supabase && !awaitingOtp && (
          <button
            onClick={() => {
              setMode(mode === "signin" ? "signup" : "signin");
              setError("");
              setMessage("");
            }}
            className="mt-6 w-full text-center text-xs text-muted hover:text-gold"
          >
            {mode === "signin" ? "New to Project 365? Create an account" : "Already have an account? Sign in"}
          </button>
        )}

        <p className="mt-8 flex items-center justify-center gap-2 text-[11px] text-muted">
          <LockKeyhole size={12} /> Private workspace · Secured by Supabase Auth
        </p>
      </section>
    </main>
  );
}
