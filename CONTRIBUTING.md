# Contributing

Thanks for helping improve Project 365.

1. Check existing issues before opening a duplicate.
2. For substantial changes, open an issue to discuss the approach.
3. Fork the repository and create a focused feature branch.
4. Install dependencies with `bun install` (Bun 1.4+) and configure `.env` only if working on database features.
5. Start the app with `bun run dev`.
6. Run `bun run db:generate` when changing Prisma schema.
7. Run `bun run lint`, `bun run typecheck`, `bun run test`, and `bun run build` before opening a pull request.

## Product principles
- Keep the core experience account-free and local-first.
- Never upload private journal or goal data without clear, explicit opt-in.
- Keep export/import backward-compatible where possible.
- Do not commit secrets, tokens, or personal data.
- Scope every future server-side user query to the authenticated user.
- Include authorization tests for any server-side data access.

Include a clear description, screenshots for UI changes, test commands, and migration notes in pull requests.
