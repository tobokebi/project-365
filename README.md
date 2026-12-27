# Project 365

**365 days. Your direction.**

An open-source, self-hostable personal growth workspace for annual resolutions, habits, journaling, reviews, and progress analytics.

> Status: early MVP development. The resolution manager now supports browser-local persistence, editing, completion tracking, filtering, and JSON backup/restore. Habit tracking, journaling, reviews, cloud sync, and public sharing are not implemented yet.

## Principles

- **No mandatory account:** start planning immediately, without registration.
- **Private by default:** resolution data stays in the browser that created it.
- **Local-first:** the current resolution MVP works without a hosted backend or database.
- **Portable data:** export and import a JSON backup whenever you need to move browsers or devices.
- **Self-hostable:** run the app on infrastructure you control.
- **Open source:** transparent development and community contributions.

## Stack

Next.js App Router, TypeScript, React, Tailwind CSS, PostgreSQL, and Prisma ORM. PostgreSQL/Prisma are scaffolded for future optional server-side capabilities; the current resolution workflow does not require them.

## Quick start

Requirements: Bun (recommended) or Node.js 20.9+.

1. Clone this repository.
2. Install dependencies:
   ```bash
   bun install
   ```
   Use Bun consistently and commit `bun.lock`.
3. Start the development server:
   ```bash
   bun run dev
   ```

4. Open http://localhost:3000.

### Optional database development

Docker Compose and PostgreSQL are included for upcoming server-side features. They are not required for the current local-first resolution manager.

1. Copy `.env.example` to `.env` and configure the database values.
2. Start PostgreSQL with `docker compose up -d db`.
3. Generate Prisma Client with `bun run db:generate`.
4. Create a development migration with `bun run db:migrate`.

## Current MVP features

- Responsive dark dashboard and eight life areas.
- Create, edit, complete, and delete resolutions.
- Optional descriptions, target dates, and priorities.
- Search and filter resolutions by life area and status.
- Live completion statistics.
- Browser-local persistence without registration.
- Daily/weekly habit creation, check-ins, and current streaks.\n- Private journal entries with mood tags.\n- Weekly, monthly, quarterly, and yearly reflections.\n- Full-workspace JSON export and restore across all local features.

## Storage and privacy notes

Resolution data is stored in the browser's local storage on the current device/browser profile. It is not uploaded to a server or synced between devices. Clearing browser site data can erase the workspace, so export backups regularly. Import replaces the current browser's resolution list after confirmation.

Do not use a shared or public computer for private journal or personal information. Future cloud features must be optional and must clearly explain where data is stored.

## Roadmap

- [x] Repository foundation and product documentation
- [x] Dark responsive dashboard foundation
- [x] Eight life-area categories
- [x] Local resolution create/edit/complete/delete
- [x] Search and category/status filters
- [x] Browser persistence for resolutions
- [x] JSON backup and restore
- [x] Resolution milestones and individual step tracking
- [x] PostgreSQL/Prisma schema draft
- [ ] Habit schedules and check-ins
- [ ] Private journal and periodic reviews
- [ ] Data portability improvements and automated tests
- [ ] Optional, self-hosted sync with explicit setup
- [ ] Explicit opt-in public sharing
- [ ] Production Docker deployment and CI verification

See [CONTRIBUTING.md](CONTRIBUTING.md) for development guidelines. Licensed under MIT; see [LICENSE](LICENSE).
