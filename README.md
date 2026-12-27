# Project 365

**365 days. Your direction.**

An open-source personal growth workspace for annual resolutions, habits, journaling, periodic reviews, and progress analytics.

> Status: Supabase-backed MVP. Accounts use Supabase Auth. Every user's workspace is stored in Supabase Postgres and protected by Row Level Security.

## Principles

- **Your account, your workspace:** sign in with email/password or passwordless Google OAuth.
- **Private by default:** database policies restrict every workspace row to its owner.
- **Cloud persistence:** changes to resolutions, milestones, habits, journal entries, and reviews are saved to Supabase.
- **Portable data:** export and restore a full JSON workspace backup at any time.
- **Self-hostable:** use your own Supabase project and deploy the app wherever you choose.
- **Open source:** transparent development and community contributions.

## Stack

Next.js App Router, TypeScript, React, Tailwind CSS, Supabase Auth, Supabase Postgres, and the Supabase JavaScript client. The Prisma schema remains as a separate scaffold and is not used for application workspace persistence.

## Supabase setup

1. Create a project at [Supabase](https://supabase.com/dashboard).
2. In the Supabase SQL Editor, run both migrations in order: `supabase/migrations/20261227000000_create_workspaces.sql`, then `supabase/migrations/20261228000000_account_security.sql`. They create the private `workspaces` table and the authenticated self-service account deletion function. The latter is required for the Delete account control in Profile & settings.
3. In **Project Settings → API**, copy the Project URL and the publishable key (or legacy anon key).
4. Copy `.env.example` to `.env.local` and fill in:
   ```env
   NEXT_PUBLIC_SUPABASE_URL="https://YOUR_PROJECT_REF.supabase.co"
   NEXT_PUBLIC_SUPABASE_ANON_KEY="YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY"
   ```
5. In **Authentication → URL Configuration**, set the Site URL to your deployed app URL (for local development, `http://localhost:3000`). Add your deployed app wildcard (for example, `https://your-app.example.com/**`) and `http://localhost:3000/**` to the allowed redirect URLs. The password recovery flow returns to `/reset-password`.
6. In **Authentication → Providers → Email**, enable email/password sign-in and keep **Confirm email** enabled.
7. In **Authentication → Email Templates → Confirm sign up**, use `{{ .Token }}` in your HTML template (not `{{ .ConfirmationURL }}`) to display the six-digit code. Set the subject to something like `Your Project 365 verification code`. The app accepts this code during registration and verifies it with Supabase Auth. The Resend SMTP settings are used automatically.
8. Add the app URL to **Authentication → URL Configuration**. The sign-up OTP flow does not need a confirmation redirect.
9. In **Authentication → Providers → Google**, enable Google and add the Google OAuth Client ID and Client Secret from your Google Cloud OAuth credentials.
10. In Google Cloud Console, add the Supabase callback URL shown in the Google provider settings (usually `https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback`) as an **Authorized redirect URI** for the Google OAuth client.
11. In Supabase **Authentication → URL Configuration**, add every app origin that should receive the OAuth return, including your production URL and `http://localhost:3000` for local development. The app starts Google OAuth with the current origin as its redirect destination.

The browser uses only the Supabase publishable/anon key. **Never put a Supabase service-role key in a `NEXT_PUBLIC_*` variable or browser code.** The database's RLS policies are the security boundary for user data.

For the account-deletion endpoint, also set `SUPABASE_SERVICE_ROLE_KEY` in the server environment (for example, your deployment provider's encrypted environment variables). This key is used only by the server route at `/api/account` after it validates the signed-in user's access token. Never expose it to the browser or commit a real key.

## Quick start

Requirements: Bun (recommended) or Node.js 20.9+.

```bash
git clone https://github.com/tobokebi/project-365.git
cd project-365
cp .env.example .env.local
# Add your Supabase project URL and publishable/anon key to .env.local
bun install
bun run dev
```

Open http://localhost:3000, create an account, and start using your workspace.

## Features

- Responsive dark dashboard and eight life-area categories.
- Create, edit, complete, and delete resolutions.
- Optional descriptions, target dates, priorities, milestone/subtask progress, milestone deadlines, and archived resolutions.
- Search and filter resolutions by life area and status.
- Live completion statistics, a six-month activity heatmap, weekly/monthly activity trends, habit consistency, streaks, and category breakdowns.
- Profile and account settings for display name, email, password, connected sign-in providers, session sign-out, and account deletion.
- Password recovery by email and secure password reset.
- Habit rename, scheduled-day streaks, and an editable seven-day check-in history.
- Journal search, date filtering, entry editing, and mood tags.
- Supabase email/password authentication with six-digit email verification OTP, plus passwordless Google sign-in/sign-up.
- Per-account cloud persistence for resolutions and milestones.
- Daily/weekly habit schedules, check-ins, and streaks.
- Private journal entries with mood tags.
- Weekly, monthly, quarterly, and yearly reflections.
- Full-workspace JSON export and restore.

## Data and security

The app stores one JSONB workspace row per authenticated user in `public.workspaces`. The row contains the user's resolutions, habits, journal entries, and reviews. The primary key references `auth.users(id)`, so deleting an Auth account cascades to its workspace row.

Row Level Security is enabled. Select, insert, and update policies all require `auth.uid() = user_id`; anonymous users have no table access. The app never uses a service-role key. Workspace writes are debounced briefly to avoid sending a database request for every keystroke.

JSON backup/export remains available as a portability option. Importing a full workspace replaces the signed-in user's current workspace after confirmation.

## Development checks

```bash
bun run lint
bun run typecheck
bun run test
bun run build
```

CI runs dependency installation, Prisma client generation for the existing schema scaffold, lint, typecheck, unit tests, production build, and Docker image build.

## Roadmap

- [x] Responsive dashboard and eight life areas
- [x] Resolutions, milestones, habits, journal, and reviews
- [x] Supabase email/password authentication with sign-up OTP verification
- [x] Google OAuth sign-in and sign-up
- [x] Per-user cloud persistence
- [x] Row Level Security policies
- [x] Full-workspace JSON backup and restore
- [x] Password reset and account recovery UI
- [x] Profile, connected-provider status, session management, and account deletion
- [x] Activity heatmap and deeper weekly/monthly analytics
- [x] Resolution subtask progress, milestone deadlines, priority sorting, and archive
- [x] Habit check-in history and journal search/date filtering
- [x] Interactive calendar and yearly timeline
- [x] Deeper analytics and habit consistency trends
- [x] Resolution subtasks, deadlines, sorting, progress, and archive
- [x] Session controls, connected provider status, and account deletion
- [ ] Optional public sharing with explicit opt-in
- [ ] Production deployment guide

See [CONTRIBUTING.md](CONTRIBUTING.md) for development guidelines. Licensed under MIT; see [LICENSE](LICENSE).
