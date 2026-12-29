"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BookOpen,
  CalendarDays,
  ChevronRight,
  ClipboardCheck,
  LayoutDashboard,
  LogOut,
  MoreHorizontal,
  Moon,
  Search,
  Settings,
  Sun,
  Target,
  TrendingUp,
  X,
} from "lucide-react";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";

const NAV_ITEMS = [
  { label: "Today", href: "/dashboard", icon: LayoutDashboard },
  { label: "Resolutions", href: "/resolutions", icon: Target },
  { label: "Habits", href: "/habits", icon: Activity },
  { label: "Journal", href: "/journal", icon: BookOpen },
  { label: "Calendar", href: "/calendar", icon: CalendarDays },
  { label: "Analytics", href: "/analytics", icon: TrendingUp },
  { label: "Reviews", href: "/reviews", icon: ClipboardCheck },
] as const;

const MOBILE_TABS = [
  { label: "Today", href: "/dashboard", icon: LayoutDashboard },
  { label: "Goals", href: "/resolutions", icon: Target },
  { label: "Habits", href: "/habits", icon: Activity },
  { label: "Journal", href: "/journal", icon: BookOpen },
] as const;

const MOBILE_MORE_ITEMS = [
  { label: "Calendar", description: "Timeline & deadlines", href: "/calendar", icon: CalendarDays },
  { label: "Analytics", description: "Trends & consistency", href: "/analytics", icon: TrendingUp },
  { label: "Reviews", description: "Weekly & monthly recaps", href: "/reviews", icon: ClipboardCheck },
] as const;

const PAGE_TITLES: Record<string, string> = {
  "/resolutions": "Resolutions",
  "/habits": "Habits",
  "/journal": "Journal",
  "/calendar": "Calendar & timeline",
  "/analytics": "Analytics",
  "/reviews": "Reviews",
};

const PAGE_SUBTITLES: Record<string, string> = {
  "/dashboard": "Your year, one steady day at a time.",
  "/resolutions": "Turn broad intentions into gentle, doable steps.",
  "/habits": "Quiet consistency compounds faster than intensity.",
  "/journal": "A private room to think clearly on paper.",
  "/calendar": "See your commitments and check-ins in context.",
  "/analytics": "Gentle patterns from what you've recorded.",
  "/reviews": "Pause, notice what worked, and adjust with kindness.",
};

export default function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const page = pathname === "/" ? "/dashboard" : pathname;
  const [moreOpen, setMoreOpen] = useState(false);
  const { user, saveState, theme, toggleTheme, openConflictResolver, openCommandPalette, signOut } = useWorkspace();

  useEffect(() => {
    if (!moreOpen) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMoreOpen(false);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [moreOpen]);

  // Close the sheet whenever the route changes.
  useEffect(() => {
    setMoreOpen(false);
  }, [pathname]);

  const displayName = String(user.user_metadata?.full_name ?? user.user_metadata?.name ?? "").trim();
  const initials = (displayName || user.email || "P3").slice(0, 2).toUpperCase();
  const onMoreRoute = MOBILE_MORE_ITEMS.some((item) => item.href === page);

  const statusMeta =
    saveState === "conflict"
      ? { label: "Resolve conflict", dot: "bg-amber-400", text: "text-gold underline underline-offset-2" }
      : saveState === "error"
        ? { label: "Sync paused", dot: "bg-rose-400", text: "text-rose-400" }
        : saveState === "saving"
          ? { label: "Saving…", dot: "bg-gold animate-pulse", text: "text-muted" }
          : saveState === "offline"
            ? { label: "Offline · saved locally", dot: "bg-amber-400", text: "text-muted" }
            : { label: "Synced", dot: "bg-emerald-500", text: "text-muted" };

  return (
    <main id="main-content" tabIndex={-1} className="min-h-screen bg-canvas text-ink">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <div className="mx-auto flex min-h-screen max-w-[1440px]">
        {/* Desktop sidebar only — mobile uses bottom tab bar + bottom sheet */}
        <aside className="hidden w-64 shrink-0 flex-col overflow-y-auto border-r border-line bg-sidebar p-5 lg:sticky lg:top-0 lg:flex lg:h-screen">
          <div className="flex items-center gap-3 px-2 py-2">
            <div className="grid h-10 w-10 place-items-center rounded-xl border border-[var(--accent-line)] bg-[var(--accent-soft)] text-gold">
              <Target size={20} />
            </div>
            <div>
              <p className="text-xs font-semibold tracking-[.2em] text-ink">PROJECT 365</p>
              <p className="mt-0.5 text-[11px] tracking-[.14em] text-muted">Your direction</p>
            </div>
          </div>

          <div className="mt-9">
            <p className="px-3 text-[11px] font-medium uppercase tracking-[.14em] text-muted">
              Your space
            </p>
            <nav className="mt-2.5 space-y-1">
              {NAV_ITEMS.map(({ label, href, icon: Icon }) => {
                const active = page === href;
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm ${
                      active
                        ? "border border-[var(--accent-line)] bg-[var(--accent-soft)] font-medium text-gold"
                        : "border border-transparent text-ink-soft hover:bg-[var(--subtle-fill-hover)] hover:text-ink"
                    }`}
                  >
                    <Icon size={17} />
                    {label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="mt-auto space-y-3 pt-6">
            <div className="surface-soft rounded-xl p-4">
              <p className="font-serif text-base italic leading-snug text-ink">
                Progress has its own pace.
              </p>
              <p className="mt-1.5 text-xs leading-5 text-muted">
                Make room for the small wins.
              </p>
            </div>

            <div className="border-t border-line pt-3">
              <div className="flex items-center gap-3 px-1">
                <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[var(--accent-line)] bg-[var(--accent-soft)] text-xs font-semibold text-gold">
                  {initials}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-ink">
                    {displayName || "Personal workspace"}
                  </p>
                  <p className="truncate text-[11px] text-muted">{user.email}</p>
                </div>
              </div>

              <div className="mt-3 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={theme === "dark" ? "Switch to Paper light mode" : "Switch to Dark mode"}
                  title={theme === "dark" ? "Paper light mode" : "Dark mode"}
                  className="btn-quiet inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs"
                >
                  {theme === "dark" ? <Sun size={14} /> : <Moon size={14} />}
                  <span>{theme === "dark" ? "Paper" : "Dark"}</span>
                </button>
                <Link
                  href="/profile"
                  aria-label="Profile and settings"
                  title="Profile & settings"
                  className="btn-quiet inline-flex items-center justify-center rounded-lg p-2"
                >
                  <Settings size={14} />
                </Link>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  aria-label="Sign out"
                  title="Sign out"
                  className="btn-quiet inline-flex items-center justify-center rounded-lg p-2 hover:text-rose-400"
                >
                  <LogOut size={14} />
                </button>
              </div>
            </div>
          </div>
        </aside>

        <section
          id="overview"
          className="min-w-0 flex-1 px-4 pb-24 pt-5 sm:px-7 lg:h-screen lg:overflow-y-auto lg:px-10 lg:pb-10 lg:pt-7"
        >
          {/* Single calm top bar */}
          <header className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="grid h-7 w-7 place-items-center rounded-lg border border-[var(--accent-line)] bg-[var(--accent-soft)] text-gold lg:hidden">
                <Target size={14} />
              </div>
              <p className="text-xs font-medium uppercase tracking-[.14em] text-gold">
                {new Date().toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}
              </p>
              <span className="hidden text-muted/50 sm:inline" aria-hidden>·</span>
              <p className="hidden text-xs text-muted sm:inline">Private workspace</p>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={openCommandPalette}
                aria-label="Open quick actions"
                className="btn-quiet hidden items-center gap-2 rounded-xl px-3 py-1.5 text-xs text-muted lg:inline-flex"
              >
                <Search size={13} />
                <span>Quick actions</span>
                <kbd className="rounded border border-line bg-[var(--subtle-fill)] px-1.5 py-0.5 text-[10px]">
                  ⌘K
                </kbd>
              </button>
              {saveState === "conflict" ? (
                <button
                  type="button"
                  onClick={() => void openConflictResolver()}
                  className={`inline-flex items-center gap-2 rounded-full border border-[var(--accent-line)] bg-[var(--accent-soft)] px-3 py-1.5 text-xs ${statusMeta.text}`}
                >
                  <span className={`h-2 w-2 rounded-full ${statusMeta.dot}`} />
                  {statusMeta.label}
                </button>
              ) : (
                <span className={`inline-flex items-center gap-1.5 text-xs ${statusMeta.text}`}>
                  <span className={`h-2 w-2 rounded-full ${statusMeta.dot}`} />
                  {statusMeta.label}
                </span>
              )}
            </div>
          </header>

          {page !== "/dashboard" && (
            <div className="mb-7 mt-8 border-b border-line pb-5">
              <h1 className="font-serif text-4xl font-medium tracking-tight text-ink">
                {PAGE_TITLES[page] ?? "Workspace"}
              </h1>
              <p className="mt-1.5 text-sm text-muted">
                {PAGE_SUBTITLES[page] ?? PAGE_SUBTITLES["/dashboard"]}
              </p>
            </div>
          )}

          {children}

          <footer className="mt-10 flex flex-wrap justify-between gap-2 border-t border-line pt-6 text-xs text-muted">
            <span>Project 365 · Private by default</span>
            <span>365 days. Your direction.</span>
          </footer>
        </section>
      </div>

      {/* Mobile bottom sheet for secondary navigation & account controls */}
      {moreOpen && (
        <div
          className="animate-fade-in fixed inset-0 z-50 flex flex-col justify-end bg-black/55 backdrop-blur-[2px] lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="More navigation and settings"
          onClick={(event) => {
            if (event.target === event.currentTarget) setMoreOpen(false);
          }}
        >
          <div className="animate-sheet-up max-h-[85vh] overflow-y-auto rounded-t-3xl border-t border-line bg-panel px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3 shadow-2xl">
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line-strong" aria-hidden />

            <div className="mb-3 flex items-center justify-between px-1">
              <p className="font-serif text-lg font-medium text-ink">More</p>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Close menu"
                className="rounded-lg p-1.5 text-muted hover:text-ink"
              >
                <X size={18} />
              </button>
            </div>

            <nav className="space-y-1.5">
              {MOBILE_MORE_ITEMS.map(({ label, description, href, icon: Icon }) => {
                const active = page === href;
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setMoreOpen(false)}
                    className={`flex items-center gap-3.5 rounded-2xl border p-3.5 ${
                      active
                        ? "border-[var(--accent-line)] bg-[var(--accent-soft)] text-gold"
                        : "border-line bg-[var(--subtle-fill)] text-ink hover:bg-[var(--subtle-fill-hover)]"
                    }`}
                  >
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-panel text-gold">
                      <Icon size={18} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium">{label}</span>
                      <span className="block text-xs text-muted">{description}</span>
                    </span>
                    <ChevronRight size={16} className="text-muted" />
                  </Link>
                );
              })}
            </nav>

            <div className="mt-4 rounded-2xl border border-line bg-[var(--subtle-fill)] p-3.5">
              <div className="flex items-center gap-3">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[var(--accent-line)] bg-[var(--accent-soft)] text-xs font-semibold text-gold">
                  {initials}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-ink">
                    {displayName || "Personal workspace"}
                  </p>
                  <p className="truncate text-xs text-muted">{user.email}</p>
                </div>
              </div>

              <div className="mt-3.5 grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="btn-quiet inline-flex items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-xs font-medium"
                >
                  {theme === "dark" ? <Sun size={14} /> : <Moon size={14} />}
                  <span>{theme === "dark" ? "Paper" : "Dark"}</span>
                </button>
                <Link
                  href="/profile"
                  onClick={() => setMoreOpen(false)}
                  className="btn-quiet inline-flex items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-xs font-medium"
                >
                  <Settings size={14} />
                  <span>Settings</span>
                </Link>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="btn-quiet inline-flex items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-xs font-medium hover:text-rose-400"
                >
                  <LogOut size={14} />
                  <span>Sign out</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bottom mobile tab bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-line bg-sidebar/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur-md lg:hidden"
      >
        {MOBILE_TABS.map(({ label, href, icon: Icon }) => {
          const active = page === href;
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex min-w-[3.75rem] flex-col items-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-medium ${
                active ? "text-gold" : "text-muted hover:text-ink"
              }`}
            >
              <Icon size={18} />
              <span>{label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMoreOpen((open) => !open)}
          aria-expanded={moreOpen}
          aria-label="Open more options"
          className={`flex min-w-[3.75rem] flex-col items-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-medium ${
            moreOpen || onMoreRoute ? "text-gold" : "text-muted hover:text-ink"
          }`}
        >
          <MoreHorizontal size={18} />
          <span>More</span>
        </button>
      </nav>
    </main>
  );
}
