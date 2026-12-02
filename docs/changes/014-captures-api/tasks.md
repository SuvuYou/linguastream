# 014 – Tasks

- [x] 1. D-099 (no music check); spec updated.
- [x] 2. Contracts: `lookupCaptureRoute`, `createCaptureRoute`, `youtubeTrackId`.
- [x] 3. Schema: `blocked_videos`.
- [x] 4. `CapturesModule`: version check, blocklist, embeddability, json3, gzip + SHA-256, idempotent create, per-user lookup, 8 MB body limit, 10/min.
- [x] 5. Tests: version parsing, the API with the repository faked, the repository against Postgres (`*.db.test.ts`, `pnpm --filter @linguastream/api test:integration`).
- [x] 6. Docs.
- [x] 7. (2026-11-26) `pnpm db:migrate --name blocked_videos`, `pnpm install`, then `pnpm lint && pnpm typecheck && pnpm test` and the API's `test:integration`.
