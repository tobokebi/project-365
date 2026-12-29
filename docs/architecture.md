# Architecture

## Overview

Project 365 is a **Supabase-backed, offline-capable Progressive Web App (PWA)** built with Next.js 15 App Router, React 19, TypeScript, and Tailwind CSS.

## Runtime & Data Layer

- **Web App:** Next.js App Router (`output: "standalone"`), runtime Supabase public config injected safely in `src/app/layout.tsx` so Docker images stay environment-agnostic.
- **Auth:** Supabase Auth (email/password with 6-digit OTP verification, password recovery, and Google OAuth).
- **Cloud Database:** Supabase Postgres storing one private `jsonb` row per authenticated user in `public.workspaces`, protected by owner-only Row Level Security (`auth.uid() = user_id`). Anonymous users have no table access.
- **Offline Storage:** Account-scoped IndexedDB database (`project-365-offline`) via `src/lib/offline-workspace.ts` reusing a single cached connection, with revision tracking and optimistic-concurrency conflict checks against `updated_at`.
- **Conflict Resolution:** When another device updates the cloud workspace while local changes are pending, `OfflineWorkspaceConflictError` triggers the interactive `ConflictModal` (export backup, keep local via `forceSyncLocalOverCloud`, or load cloud).
- **Validation & Recovery:** `src/lib/workspace-schema.ts` uses Zod to validate both loaded workspaces and JSON backups per item, dropping only malformed records without wiping valid user data.
- **Service Worker:** `public/sw.js` caches immutable `/_next/static/` assets, PWA assets, and account-neutral HTML shells for workspace routes, while explicitly bypassing `/api/` and `/auth/` requests.

## Route Structure

- `src/app/(workspace)/` — Shared persistent `WorkspaceProvider` and `WorkspaceShell` (desktop sidebar, mobile bottom tab bar + bottom sheet, `⌘K` command palette, floating Undo toast) wrapping:
  - `/` & `/dashboard` — Daily overview, greeting, one-tap habits, life areas, heatmap, analytics
  - `/resolutions` — Resolution CRUD, milestones with reordering, filters, archive, backup export/import
  - `/habits` — Daily, fixed-weekday, and flexible weekly (`X×/week`) habits with optional resolution links
  - `/journal` — Private entries grouped by date with mood tags and reflection prompts
  - `/calendar` — Monthly calendar & yearly timeline
  - `/analytics` — 6-month activity heatmap, 12-week/12-month trends, habit consistency, category breakdown
  - `/reviews` — Weekly, monthly, quarterly, and yearly reflections with live period recaps
- `/profile` — Display name, email, password, Paper/Dark theme, **Data & privacy** full-workspace backup/restore, session controls, connected providers, and account deletion (requiring typed `DELETE`)
- `/forgot-password` & `/reset-password` — Account recovery flows
- `/api/account` — Server-only account deletion route validating the caller's access token before using `SUPABASE_SERVICE_ROLE_KEY`

## Security Boundaries

- Never expose `SUPABASE_SERVICE_ROLE_KEY` to browser code or `NEXT_PUBLIC_*` variables.
- All personal workspace access goes through Supabase Auth + Postgres RLS.
- HTTP security headers (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Content-Security-Policy`) are configured in `next.config.ts`.
- Migrations in `supabase/migrations/` include a server-side `BEFORE UPDATE` trigger so `updated_at` does not rely on client clocks.
- Legacy `prisma/schema.prisma` remains only as an unused reference scaffold and is not part of the active application runtime or build.
