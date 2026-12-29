"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, LockKeyhole, Target } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase";

export default function ResetPasswordPage() {
  const supabase = getSupabaseBrowserClient();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setReady(Boolean(data.session)));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setReady(Boolean(session));
    });
    return () => subscription.unsubscribe();
  }, [supabase]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    if (password !== confirm) {
      setError("The passwords do not match.");
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (updateError) setError(updateError.message);
    else {
      setMessage("Your password has been updated. You can now sign in with it.");
      setPassword("");
      setConfirm("");
    }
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
            <p className="mt-0.5 text-[11px] tracking-[.14em] text-muted">Secure your account</p>
          </div>
        </div>
        <h1 className="font-serif text-3xl font-medium text-ink">Choose a new password</h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          Use at least 8 characters, including a lowercase letter, uppercase letter, number and symbol.
        </p>

        {!ready ? (
          <p className="surface-soft mt-6 rounded-xl border-[var(--accent-line)] p-4 text-xs leading-5 text-ink-soft">
            Open this page using the password reset link sent to your email. If the link expired, request a new one.
          </p>
        ) : (
          <form onSubmit={submit} className="mt-7 space-y-4">
            <label className="block text-xs text-ink-soft">
              New password
              <input
                required
                minLength={8}
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="field mt-2 w-full rounded-xl px-4 py-3 text-sm"
              />
            </label>
            <label className="block text-xs text-ink-soft">
              Confirm new password
              <input
                required
                minLength={8}
                type="password"
                autoComplete="new-password"
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
                className="field mt-2 w-full rounded-xl px-4 py-3 text-sm"
              />
            </label>
            <button disabled={busy} className="btn-primary w-full rounded-xl px-4 py-3.5 text-sm disabled:opacity-60">
              {busy ? "Updating…" : "Update password"}
            </button>
          </form>
        )}

        {error && (
          <p role="alert" className="mt-4 rounded-lg border border-rose-500/25 bg-rose-500/10 p-3 text-xs text-rose-500">
            {error}
          </p>
        )}
        {message && (
          <p role="status" className="mt-4 rounded-lg border border-emerald-500/25 bg-emerald-500/10 p-3 text-xs text-emerald-500">
            {message}
          </p>
        )}
        <div className="mt-6 flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2 text-xs text-muted hover:text-gold">
            <ArrowLeft size={14} /> Back to sign in
          </Link>
          <LockKeyhole size={13} className="text-muted" />
        </div>
      </section>
    </main>
  );
}
