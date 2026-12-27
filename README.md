# Project 365

**365 days. Your direction.**

An open-source, self-hostable personal growth workspace for annual resolutions, habits, journaling, reviews, and progress analytics.

> Status: local-first MVP. Resolutions, milestones, scheduled habits, journaling, periodic reviews, and full-workspace JSON backup/restore are implemented. Cloud sync and public sharing are intentionally outside the current MVP.

## Principles

- **No mandatory account:** start planning immediately, without registration.
- **Private by default:** workspace data stays in the browser that created it.
- **Local-first:** the current workspace works without a hosted backend or database.
- **Portable data:** export and restore a full JSON workspace backup whenever you need to move browsers or devices.
- **Self-hostable:** run the app on infrastructure you control.
- **Open source:** transparent development and community contributions.

## Stack

Next.js App Router, TypeScript, React, Tailwind CSS, PostgreSQL, and Prisma ORM. PostgreSQL/Prisma are scaffolded for future optional server-side capabilities; the current workspace does not require them.

## Quick start

Requirements: Bun (recommended) or Node.js 20.9+.

1. Clone this repository.
2. Install dependencies:
   ```bash
   bun install
   ```
   Use Bun consistently. The CI pipeline installs dependencies, generates Prisma Client, runs ESLint, typechecks, runs unit tests, builds the production app, and verifies the Docker image.
3. Start the development server:
   ```bash
   bun run dev
   ```

4. Open http://localhost:3000.

### Optional database development

Docker Compose and PostgreSQL are included for upcoming server-side features. They are not required for the current local-first workspace.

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
- Daily/weekly habit creation, check-ins, and current streaks.
- Private journal entries with mood tags.
- Weekly, monthly, quarterly, and yearly reflections.
- Full-workspace JSON export and restore across all local features.

## Storage and privacy notes

Resolutions, habits, journal entries, and reviews are stored in browser local storage on the current device/browser profile. They are not uploaded to a server or synced between devices. Clearing browser site data can erase the workspace, so export backups regularly. A full-workspace import replaces all four data collections after confirmation. Legacy resolution-only JSON exports remain importable without overwriting the other collections.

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
- [x] Habit schedules and check-ins
- [x] Private journal and periodic reviews
- [x] Full-workspace backup and restore
- [x] Automated tests for habit scheduling and streak calculations
- [x] CI validation for dependency install, Prisma generation, typecheck, tests, and production build
- [ ] Optional, self-hosted sync with explicit setup
- [ ] Explicit opt-in public sharing
- [ ] Production Docker deployment and deployment documentation

See [CONTRIBUTING.md](CONTRIBUTING.md) for development guidelines. Licensed under MIT; see [LICENSE](LICENSE).
