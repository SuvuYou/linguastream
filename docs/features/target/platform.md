# Platform (target)

| Feature | Type | Where | Status | Notes |
|---|---|---|---|---|
| App shell for signed-in pages: top bar with Library, Decks, Study and an account menu | UI | All signed-in pages | ✅ | Change 026, D-104. Vocabulary and Review links join with B5/B6 |
| API and worker wait for Postgres and Redis at start-up, with a clear log | Infra | Server | ✅ | Change 028, D-108 |
| Unit and component tests (Vitest) | Infra | Repository | ✅ | DB mocked |
| Integration tests against real Postgres | Infra | CI | ⬜ | |
| CI: lint, typecheck, coverage on PRs | Infra | CI | ✅ | |
| CI builds and deploys | Infra | CI | ⬜ | GitHub Actions builds images; the server pulls and restarts (D-051) |
| Docker Compose deployment on a VPS | Infra | Server | ⬜ | D-006; Postgres self-hosted (D-049) |
| Monorepo: Next.js and NestJS share the Prisma schema | Infra | Repository | ⬜ | D-049; pnpm + Turborepo (D-054) |
| Nightly `pg_dump` off the server + server snapshots; one practised restore | Infra | Server | ⬜ | D-051 |
| Sentry (scrubbed), structured logs, health check, backups | Infra | Server | ⬜ | `architecture-target/observability.md` |
| NestJS API with one auth guard (session cookie + extension ID token) | Backend | Server | 🟡 | D-049, D-053, D-080. Guard done (change 008, `apps/api/src/auth/`); no route uses it until the web app calls the API (Core card [0c]) |
| Rate limits on routes that call paid or free-tier APIs | Backend | Server | 🟡 | In the API (change 009): 300/min per user per route by default, `@RateLimit()` (20/min) for paid or free-tier API routes; in memory until Redis (B2). No such route in the API yet; `/definition` gets it in Core card [0c]. Quotas: `target/processing.md` |
| Indexes on `SubtitleLine`, `Card`, `MediaContent` | Data | Server | ⬜ | With before/after `EXPLAIN ANALYZE` |
| Playwright E2E, accessibility checks | Infra | CI | ⬜ | |
| Design tokens and base components from the Theme Studio | UI | Repository | ⬜ | D-089; CSS variables in `globals.css`, shadcn theme |
