# Contributing

Thanks for helping improve Project 365.

1. Check existing issues before opening a duplicate.
2. For substantial changes, open an issue to discuss the approach.
3. Fork the repository and create a focused feature branch.
4. Install dependencies with npm install and configure .env.
5. Start PostgreSQL with docker compose up -d db.
6. Run npx prisma generate and npm run dev.
7. Run npm run typecheck before opening a pull request.

## Privacy and security
- Never commit secrets, tokens, or personal data.
- Scope every user-owned server query to the authenticated user.
- Public sharing must be explicit and opt-in.
- Journal entries and private goals must never be exposed by public endpoints.
- Include authorization tests when changing data access.

Include a clear description, screenshots for UI changes, test commands, and migration notes in pull requests.
