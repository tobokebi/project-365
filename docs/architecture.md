# Architecture

## Current foundation

The repository is a Next.js App Router application. The first dashboard is intentionally a client-side UI prototype; sample resolutions live in component state and disappear on refresh.

## Target runtime

- Web: Next.js application.
- Database: PostgreSQL.
- Data access: Prisma.
- Deployment: Docker Compose for a single-instance self-hosted installation.

## Trust boundaries

Every request that reads or changes personal data must be authenticated and scoped to the active user on the server. Never rely on a user ID supplied by the browser as authorization.

Public sharing must use a separate, explicit publication path. Only records individually marked public may appear on a public profile. Journal entries remain private and are never included in public profile queries.

## Planned layers

1. UI components and route handlers/server actions.
2. Authentication and authorization helpers.
3. Domain services for resolutions, habits, journals, and reviews.
4. Prisma repository/data layer.
5. PostgreSQL.

Keep domain logic independent from hosting providers so self-hosters can operate the complete application on their own infrastructure.
