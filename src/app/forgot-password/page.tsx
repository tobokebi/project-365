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
    if (!supabase) {
      setError("Supabase is not configured.");
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    const { error: requestError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);
    if (requestError) setError(requestError.message);
    else setMessage("If an account exists for that email, a password reset link has been sent. Check your inbox.");
  }

  return (
    <main className="grid min-h-screen place-items-center bg-canvas px-5 py-10 text-ink">
      <section className="surface animate-modal-pop w-full max-w-md rounded-2xl p-7 sm:p-9">
        <div className="mb-8 flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-xl border border-[var(--accent-line)] bg-[var(--accent-soft)] text-gold">
            <Target size={21} />
          </div>
          <div>
            <p className="text-sm font-semibold tracking-[.18em] text-ink">PROJECT 365</p>
            <p className="mt-0.5 text-[11px] tracking-[.14em] text-muted">Account recovery</p>
          </div>
        </div>
        <p className="text-[11px] font-semibold uppercase tracking-[.18em] text-gold">Back into your workspace</p>
        <h1 className="mt-2 font-serif text-3xl font-medium text-ink">Reset your password</h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          Enter the email address linked to your account and we’ll send you a secure reset link.
        </p>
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
            className="btn-primary flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3.5 text-sm disabled:opacity-60"
          >
            <Mail size={16} />
            {busy ? "Sending…" : "Send reset link"}
          </button>
        </form>
        <Link href="/" className="mt-6 inline-flex items-center gap-2 text-xs text-muted hover:text-gold">
          <ArrowLeft size={14} /> Back to sign in
        </Link>
      </section>
    </main>
  );
}
