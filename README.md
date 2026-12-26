# Project 365

**365 days. Your direction.**

An open-source, self-hostable personal growth workspace for annual resolutions, habits, journaling, reviews, and progress analytics.

> Status: early development. The current dashboard is a UI foundation with in-browser demo state. Authentication, persistent storage, sharing controls, and production deployment are not implemented yet.

## Principles
- Private by default: goals and journal entries are private unless explicitly shared.
- Self-hostable: run it on infrastructure you control.
- Portable data: PostgreSQL is the reference database; no hosted Supabase dependency.
- Personal-first: a complete private workspace without requiring a social network.
- Open source: transparent development and community contributions.

## Stack
Next.js App Router, TypeScript, React, Tailwind CSS, PostgreSQL, Prisma ORM, and Docker Compose.

## Quick start
Requirements: Node.js 20.9+, npm, and Docker.

1. Clone this repository.
2. Copy .env.example to .env and update the database credentials.
3. Run docker compose up -d db.
4. Run npm install.
5. Run npx prisma generate.
6. Run npx prisma migrate dev --name init.
7. Run npm run dev and open http://localhost:3000.

The initial dashboard is a frontend foundation. Sample goals are held in browser memory and are not persisted to PostgreSQL yet.

## Roadmap
- [x] Repository foundation and product documentation
- [x] Dark responsive dashboard foundation
- [x] PostgreSQL/Prisma data model draft
- [ ] Authentication and per-user authorization
- [ ] Persistent resolutions and milestones
- [ ] Habit schedules and check-ins
- [ ] Private journal and reviews
- [ ] Explicit opt-in public sharing
- [ ] Import/export and backup/restore
- [ ] Production Docker deployment and CI

See CONTRIBUTING.md for development guidelines. Licensed under MIT; see LICENSE.
