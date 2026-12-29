"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Database,
  Download,
  Globe,
  KeyRound,
  LogOut,
  Monitor,
  Moon,
  Save,
  ShieldCheck,
  Sun,
  Trash2,
  Upload,
  UserRound,
} from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import AuthScreen from "@/components/auth-screen";
import ConfirmModal from "@/components/workspace/ConfirmModal";
import {
  OfflineWorkspaceConflictError,
  readOfflineWorkspace,
  replaceOfflineWorkspaceFromCloud,
  syncOfflineWorkspace,
  writeOfflineWorkspace,
} from "@/lib/offline-workspace";
import { localDateKey } from "@/lib/habits";
import { buildWorkspaceBackup, parseWorkspaceBackup, recoverWorkspace } from "@/lib/workspace-schema";
import type { Goal, WorkspaceData } from "@/lib/workspace-types";

type UserWithPendingEmail = User & { new_email?: string };

type PendingImport =
  | { kind: "legacy-goals"; resolutions: Goal[] }
  | { kind: "full"; data: WorkspaceData };

export default function ProfilePage() {
  const supabase = getSupabaseBrowserClient();
  const importRef = useRef<HTMLInputElement>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState<"dark" | "paper">("dark");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [securityBusy, setSecurityBusy] = useState(false);
  const [dataBusy, setDataBusy] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [pendingImport, setPendingImport] = useState<PendingImport | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const current = document.documentElement.getAttribute("data-theme");
    if (current === "paper" || current === "dark") setTheme(current);
  }, []);

  function toggleTheme() {
    setTheme((current) => {
      const next = current === "dark" ? "paper" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      try {
        window.localStorage.setItem("project-365:theme", next);
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    let active = true;
    void supabase.auth.getUser().then(({ data, error: userError }) => {
      if (!active) return;
      if (userError) setError(userError.message);
      setUser(data.user);
      setName(String(data.user?.user_metadata?.full_name ?? data.user?.user_metadata?.name ?? ""));
      setEmail(data.user?.email ?? "");
      setLoading(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      if (event === "SIGNED_IN" || event === "USER_UPDATED" || event === "SIGNED_OUT") {
        setName(String(nextUser?.user_metadata?.full_name ?? nextUser?.user_metadata?.name ?? ""));
        setEmail(nextUser?.email ?? "");
      }
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [supabase]);

  const providers = Array.isArray(user?.app_metadata?.providers)
    ? (user.app_metadata.providers as string[])
    : user?.identities?.map((identity) => identity.provider) ?? [];
  const pendingEmail = (user as UserWithPendingEmail | null)?.new_email;
  const initials = (name || email).trim().slice(0, 2).toUpperCase();

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !user) return;
    setBusy(true);
    setError("");
    setNotice("");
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
    setNotice(
      updates.email
        ? "Email change requested. Follow the confirmation instructions sent by Supabase. Your current email stays active until confirmation."
        : "Profile and account settings saved.",
    );
  }

  async function loadCurrentWorkspace(): Promise<WorkspaceData> {
    if (!user || !supabase) return { resolutions: [], habits: [], journal: [], reviews: [] };
    try {
      const local = await readOfflineWorkspace<WorkspaceData>(user.id);
      if (local) return recoverWorkspace(local.data).data;
    } catch {
      // Fall back to cloud fetch
    }
    const { data, error: fetchError } = await supabase
      .from("workspaces")
      .select("data")
      .eq("user_id", user.id)
      .maybeSingle();
    if (fetchError) throw fetchError;
    return recoverWorkspace(data?.data ?? null).data;
  }

  async function exportBackup() {
    if (!user || !supabase) return;
    setDataBusy(true);
    setError("");
    setNotice("");
    try {
      const workspace = await loadCurrentWorkspace();
      const payload = buildWorkspaceBackup(workspace);
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `project-365-backup-${localDateKey()}.json`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNotice("Full workspace backup exported.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not export your backup.");
    } finally {
      setDataBusy(false);
    }
  }

  async function handleSelectImportFile(file: File) {
    setError("");
    setNotice("");
    try {
      const result = parseWorkspaceBackup(await file.text());
      if (!result.ok) {
        setError(`Import failed: ${result.error}`);
        return;
      }
      setPendingImport(
        result.kind === "legacy-goals"
          ? { kind: "legacy-goals", resolutions: result.resolutions }
          : { kind: "full", data: result.data },
      );
    } catch {
      setError("Could not read the selected backup file.");
    }
  }

  async function confirmImport() {
    if (!pendingImport || !user || !supabase) return;
    setDataBusy(true);
    setError("");
    setNotice("");
    try {
      const existing = await loadCurrentWorkspace();
      const nextWorkspace: WorkspaceData =
        pendingImport.kind === "legacy-goals"
          ? { ...existing, resolutions: pendingImport.resolutions }
          : pendingImport.data;

      await writeOfflineWorkspace(user.id, nextWorkspace);
      if (navigator.onLine) {
        try {
          await syncOfflineWorkspace(user.id, supabase);
        } catch (cause) {
          if (cause instanceof OfflineWorkspaceConflictError) {
            const { data } = await supabase
              .from("workspaces")
              .update({ data: nextWorkspace, updated_at: new Date().toISOString() })
              .eq("user_id", user.id)
              .select("updated_at")
              .single();
            if (data) {
              await replaceOfflineWorkspaceFromCloud(user.id, nextWorkspace, data.updated_at as string);
            }
          } else {
            throw cause;
          }
        }
      }
      setPendingImport(null);
      setNotice("Workspace backup restored. Open your workspace to view your imported data.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Restore failed.");
      setPendingImport(null);
    } finally {
      setDataBusy(false);
    }
  }

  async function signOutOtherSessions() {
    if (!supabase) return;
    setSecurityBusy(true);
    setError("");
    setNotice("");
    const { error: signOutError } = await supabase.auth.signOut({ scope: "others" });
    setSecurityBusy(false);
    if (signOutError) setError(signOutError.message);
    else setNotice("Other active sessions have been signed out. This device remains signed in.");
  }

  async function signOutEverywhere() {
    if (!supabase) return;
    setSecurityBusy(true);
    const { error: signOutError } = await supabase.auth.signOut({ scope: "global" });
    if (signOutError) {
      setError(signOutError.message);
      setSecurityBusy(false);
    } else window.location.assign("/");
  }

  async function confirmDeleteAccount() {
    if (!supabase || !user) return;
    setSecurityBusy(true);
    setError("");
    setNotice("");
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error("Your session expired. Sign in again.");
      const response = await fetch("/api/account", {
        method: "DELETE",
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error ?? "Account deletion failed.");
      await supabase.auth.signOut({ scope: "local" });
      window.location.assign("/");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Account deletion failed.");
      setSecurityBusy(false);
      setDeleteDialogOpen(false);
    }
  }

  if (loading) {
    return (
      <main className="grid min-h-screen place-items-center bg-canvas text-sm text-ink-soft">
        Loading your profile…
      </main>
    );
  }
  if (!user) return <AuthScreen />;

  const importDescription = pendingImport
    ? pendingImport.kind === "legacy-goals"
      ? `Import ${pendingImport.resolutions.length} resolutions? Existing habits, journal entries, and reviews will be kept.`
      : `Restore ${pendingImport.data.resolutions.length} resolutions, ${pendingImport.data.habits.length} habits, ${pendingImport.data.journal.length} journal entries, and ${pendingImport.data.reviews.length} reviews? This replaces all current workspace data in your account.`
    : "";

  return (
    <main className="min-h-screen bg-canvas px-4 py-8 text-ink">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center justify-between gap-3">
          <Link href="/dashboard" className="inline-flex items-center gap-2 text-xs text-muted hover:text-gold">
            <ArrowLeft size={14} /> Back to workspace
          </Link>
          <button
            type="button"
            onClick={toggleTheme}
            className="btn-quiet inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium"
          >
            {theme === "dark" ? <Sun size={14} /> : <Moon size={14} />}
            <span>{theme === "dark" ? "Paper" : "Dark"}</span>
          </button>
        </div>

        <header className="mt-8">
          <p className="text-xs font-medium uppercase tracking-[.16em] text-gold">Your account</p>
          <h1 className="mt-2 font-serif text-4xl font-medium text-ink">Profile &amp; settings</h1>
          <p className="mt-2 text-sm text-muted">Manage your personal details, backups, and account security.</p>
        </header>

        <section className="surface mt-7 rounded-2xl p-6">
          <div className="flex items-center gap-4">
            <div className="grid h-16 w-16 place-items-center rounded-2xl border border-[var(--accent-line)] bg-[var(--accent-soft)] font-serif text-2xl font-medium text-gold">
              {initials}
            </div>
            <div>
              <p className="text-base font-medium text-ink">{name || "Your profile"}</p>
              <p className="mt-0.5 text-xs text-muted">{user.email}</p>
              <p className="mt-2 inline-flex items-center gap-1 text-xs text-emerald-500">
                <ShieldCheck size={13} /> Authenticated account
              </p>
            </div>
          </div>
        </section>

        <form onSubmit={save} className="surface mt-5 rounded-2xl p-6">
          <div className="flex items-center gap-2">
            <UserRound size={17} className="text-gold" />
            <h2 className="font-serif text-xl font-medium text-ink">Personal information</h2>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="text-xs text-muted">
              Display name
              <input
                maxLength={80}
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Your name"
                className="field mt-2 w-full rounded-xl px-4 py-3 text-sm"
              />
            </label>
            <label className="text-xs text-muted">
              Email address
              <input
                required
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="field mt-2 w-full rounded-xl px-4 py-3 text-sm"
              />
            </label>
          </div>
          <div className="mt-7 flex items-center gap-2">
            <KeyRound size={17} className="text-gold" />
            <h2 className="font-serif text-xl font-medium text-ink">Change password</h2>
          </div>
          <label className="mt-4 block text-xs text-muted">
            New password <span className="opacity-70">(leave blank to keep current)</span>
            <input
              minLength={8}
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="At least 8 characters"
              className="field mt-2 w-full rounded-xl px-4 py-3 text-sm"
            />
          </label>
          {pendingEmail && (
            <p role="status" className="surface-soft mt-4 rounded-xl border-[var(--accent-line)] p-3 text-xs text-gold">
              Email change pending: confirm the link sent to {pendingEmail}. Your current email remains active until confirmation.
            </p>
          )}
          {error && (
            <p role="alert" className="mt-4 rounded-xl border border-rose-500/25 bg-rose-500/10 p-3 text-xs text-rose-500">
              {error}
            </p>
          )}
          {notice && (
            <p role="status" className="mt-4 rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3 text-xs text-emerald-500">
              {notice}
            </p>
          )}
          <button
            disabled={busy}
            className="btn-primary mt-6 inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm disabled:opacity-60"
          >
            <Save size={15} />
            {busy ? "Saving…" : "Save changes"}
          </button>
        </form>

        {/* Dedicated Data & privacy backup controls */}
        <section className="surface mt-5 rounded-2xl p-6">
          <div className="flex items-center gap-2">
            <Database size={17} className="text-gold" />
            <h2 className="font-serif text-xl font-medium text-ink">Data &amp; privacy</h2>
          </div>
          <p className="mt-2 max-w-[65ch] text-xs leading-6 text-muted">
            Your workspace stays private to your account with zero analytics or public profiles. Export a full JSON backup anytime—or restore one safely with a preview confirmation.
          </p>
          <div className="mt-4 flex flex-wrap gap-2.5">
            <button
              type="button"
              disabled={dataBusy}
              onClick={() => void exportBackup()}
              className="btn-quiet inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-medium disabled:opacity-50"
            >
              <Download size={14} /> {dataBusy ? "Working…" : "Export full backup (JSON)"}
            </button>
            <button
              type="button"
              disabled={dataBusy}
              onClick={() => importRef.current?.click()}
              className="btn-quiet inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-medium disabled:opacity-50"
            >
              <Upload size={14} /> Import &amp; restore backup
            </button>
            <input
              ref={importRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void handleSelectImportFile(file);
                event.target.value = "";
              }}
            />
          </div>
        </section>

        <section className="surface mt-5 rounded-2xl p-6">
          <div className="flex items-center gap-2">
            <Monitor size={17} className="text-gold" />
            <h2 className="font-serif text-xl font-medium text-ink">Sessions &amp; connected accounts</h2>
          </div>
          <p className="mt-2 text-xs leading-6 text-muted">
            Supabase manages active sessions. You can revoke other sessions or sign out everywhere.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              disabled={securityBusy}
              onClick={() => void signOutOtherSessions()}
              className="btn-quiet rounded-xl px-4 py-2.5 text-xs disabled:opacity-50"
            >
              Sign out other sessions
            </button>
            <button
              disabled={securityBusy}
              onClick={() => void signOutEverywhere()}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-500/25 px-4 py-2.5 text-xs text-rose-500 hover:bg-rose-500/10 disabled:opacity-50"
            >
              <LogOut size={14} /> Sign out everywhere
            </button>
          </div>
          <div className="mt-5 border-t border-line pt-4">
            <div className="flex items-center gap-2">
              <Globe size={15} className="text-gold" />
              <p className="text-xs font-medium text-ink">Connected sign-in providers</p>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {providers.length ? (
                providers.map((provider) => (
                  <span
                    key={provider}
                    className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-1.5 text-xs text-emerald-500"
                  >
                    {provider === "google" ? "Google" : provider}
                  </span>
                ))
              ) : (
                <span className="text-xs text-muted">No provider details available.</span>
              )}
            </div>
          </div>
        </section>

        <section className="mt-5 rounded-2xl border border-rose-500/25 bg-rose-500/[.05] p-6">
          <div className="flex items-center gap-2 text-rose-500">
            <Trash2 size={17} />
            <h2 className="font-serif text-xl font-medium">Delete account</h2>
          </div>
          <p className="mt-2 max-w-[65ch] text-xs leading-6 text-ink-soft">
            Permanently deletes your Supabase account and its cloud workspace. This cannot be undone. Export a backup first if you want to keep your data.
          </p>
          <button
            disabled={securityBusy}
            onClick={() => setDeleteDialogOpen(true)}
            className="mt-4 rounded-xl bg-rose-500/15 px-4 py-2.5 text-xs font-semibold text-rose-500 hover:bg-rose-500/25 disabled:opacity-50"
          >
            {securityBusy ? "Working…" : "Permanently delete account"}
          </button>
        </section>

        <p className="mt-6 text-center text-xs text-muted">Project 365 · Private account settings</p>
      </div>

      <ConfirmModal
        open={pendingImport !== null}
        title={pendingImport?.kind === "legacy-goals" ? "Import resolutions?" : "Restore workspace backup?"}
        description={importDescription}
        confirmLabel={pendingImport?.kind === "legacy-goals" ? "Import resolutions" : "Replace & restore"}
        destructive={pendingImport?.kind === "full"}
        busy={dataBusy}
        onConfirm={() => void confirmImport()}
        onCancel={() => setPendingImport(null)}
      />

      <ConfirmModal
        open={deleteDialogOpen}
        title="Permanently delete account?"
        description="This permanently deletes your account and cloud workspace. Export a backup first if you want to keep your data."
        confirmLabel="Delete account"
        destructive
        requireText="DELETE"
        busy={securityBusy}
        onConfirm={() => void confirmDeleteAccount()}
        onCancel={() => setDeleteDialogOpen(false)}
      />
    </main>
  );
}
