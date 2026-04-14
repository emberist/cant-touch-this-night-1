# F10 Plan

## Acceptance criteria

- [ ] After generation, the database contains ≥10,000 events
- [ ] At least 5 distinct event types exist
- [ ] At least 50 resolved users exist
- [ ] Events span 30 days with non-uniform distribution
- [ ] Data includes anonymous→identified users, multi-device users, and permanently anonymous users
- [ ] Events include both string and numeric properties
- [ ] Identity resolution mappings are created for all appropriate device→user pairings
- [ ] An empty database auto-populates on first application start (or the generator is trivially callable)
- [ ] The generator is idempotent — calling it again resets and regenerates

## Dependencies

Completed features this builds on:
- **F1** (data contracts) — `src/lib/types/domain.ts`, `src/lib/types/api.ts`
- **F2** (shared constants) — `src/lib/constants.ts`
- **F3** (persistent storage) — `src/lib/db.ts` (`getDb`, `closeDb`)
- **F4** (identity resolution) — `src/lib/identity.ts` (`createMapping`)
- **F5** (identity cluster) — `src/lib/identity.ts` (`getIdentityCluster`)
- **F6** (event ingestion API) — `src/app/api/events/route.ts` (POST handler)

All F1–F9 sentinel files exist in `features/`.

## Files to create or modify

- CREATE `src/lib/seed.ts` — Core seed generator logic (deterministic data generation, direct DB writes, identity resolution via `createMapping`)
- CREATE `src/app/api/seed/route.ts` — POST `/api/seed` endpoint to trigger seeding (clears data, calls generator)
- MODIFY `src/lib/db.ts` — Add `clearAllData(db)` helper that truncates events and identity_mappings tables (used by seed reset)

## Implementation order

1. **Add `clearAllData` helper to `src/lib/db.ts`** — A function that deletes all rows from `events` and `identity_mappings` tables within a transaction. Accepts an optional `db` parameter (same pattern as other functions in db.ts). This is needed for idempotent seeding.

2. **Create `src/lib/seed.ts` — seed generator core logic** — Single exported function `seedDatabase(db?)` that:
   - Calls `clearAllData(db)` to reset
   - Defines 6 event types: "Page Viewed", "Button Clicked", "Signup Started", "Signup Completed", "Purchase Completed", "Feature Used"
   - Defines user cohorts:
     - ~35 anonymous→identified users (start with device-only events, then a linking event with both deviceId and userId)
     - ~10 multi-device users (2–3 devices each, all resolve to same userId)
     - ~10 permanently anonymous users (device-only, never identified)
     - ~5 directly identified users (always send userId, never anonymous)
   - Generates ≥10,000 events spanning 30 days with:
     - Pareto distribution for user activity (~20% users generate ~80% events)
     - Non-uniform event type frequency ("Page Viewed" most common, "Purchase Completed" rarest)
     - More events on weekdays, fewer on weekends
     - Varied timestamps throughout each day
   - Properties per event type:
     - "Page Viewed": `{ page: string }` from ["/home", "/pricing", "/docs", "/features", "/blog"]
     - "Button Clicked": `{ label: string }` from ["Sign Up", "Learn More", "Get Started", "Download", "Contact Us"]
     - "Signup Started": `{ plan: string }` from ["free", "pro", "enterprise"]
     - "Signup Completed": `{ plan: string }` from ["free", "pro", "enterprise"]
     - "Purchase Completed": `{ amount: number, plan: string }` — amount 10–500
     - "Feature Used": `{ feature: string, duration: number }` — feature from ["Dashboard", "Reports", "Export", "API", "Integrations"], duration 5–300 seconds
   - Inserts events directly via `db.prepare(...).run(...)` (not via the HTTP API — this is a data generator, not a client)
   - Calls `createMapping(deviceId, userId, db)` from `src/lib/identity.ts` for all device→user links, which handles retroactive attribution automatically
   - Uses a seeded PRNG (simple mulberry32 or similar) for deterministic output given the same seed

3. **Create `src/app/api/seed/route.ts` — POST `/api/seed` endpoint** — Exports a `POST` handler that:
   - Calls `seedDatabase()` (using default db)
   - Returns 200 with `{ success: true, eventCount: number, userCount: number, mappingCount: number }` summary
   - This provides the "trivially callable" mechanism required by acceptance criteria

4. **Add auto-seed on empty database** — Modify `src/app/api/seed/route.ts` or create a check: on application startup (or on first API call), if the events table is empty, automatically call `seedDatabase()`. The simplest approach: in `src/lib/seed.ts`, export a `seedIfEmpty(db?)` function that checks `SELECT COUNT(*) FROM events` and only seeds if 0. Call this from the seed route or integrate into the app initialization path (e.g., called lazily from `getDb` post-init or from layout/middleware).

## Sprint contract

- [ ] Test suite → 0 failures (`pnpm test`)
- [ ] Linter → exit 0 (`pnpm lint`)
- [ ] Type check → exit 0 (`pnpm typecheck`)
- [ ] Build → exit 0 (`pnpm build`)
- [ ] File `src/lib/seed.ts` exists and exports `seedDatabase` and `seedIfEmpty`
- [ ] File `src/app/api/seed/route.ts` exists and exports `POST`
- [ ] File `src/lib/db.ts` exports `clearAllData`
- [ ] After seeding: `SELECT COUNT(*) FROM events` returns ≥10,000
- [ ] After seeding: `SELECT COUNT(DISTINCT event_name) FROM events` returns ≥5
- [ ] After seeding: `SELECT COUNT(DISTINCT user_id) FROM events WHERE user_id IS NOT NULL` returns ≥50
- [ ] After seeding: `SELECT COUNT(*) FROM identity_mappings` returns ≥35
- [ ] After seeding: `SELECT COUNT(DISTINCT date(timestamp)) FROM events` returns ≥25
- [ ] After seeding: events include both string and numeric property values (verified by querying properties column and parsing JSON)
- [ ] HTTP check: POST `http://localhost:3000/api/seed` returns 200 with JSON body containing `success: true`
- [ ] Idempotency: calling POST `/api/seed` twice produces the same counts (second call replaces, not appends)

## Risks and open questions

- **Performance of 10k+ inserts**: Inserting 10,000+ events one-by-one could be slow. The generator should wrap all inserts in a single SQLite transaction for performance (better-sqlite3 transactions are synchronous and batch commits).
- **Auto-seed timing**: The spec says "An empty database auto-populates on first application start (or the generator is trivially callable)." The POST `/api/seed` endpoint satisfies "trivially callable." For auto-population, a lazy check on first request is simplest; however, seeding 10k events synchronously during a request may cause a timeout. A `seedIfEmpty` call in a server-side initialization path (e.g., in layout.tsx or a middleware) is preferred. If this proves complex, the POST endpoint alone satisfies the "or" condition.
- **Deterministic PRNG**: Using `Math.random()` would produce different data each seed. A simple seeded PRNG (mulberry32) ensures the generator is truly idempotent — same data every time. This is important for the idempotency acceptance criterion (clear + regenerate = same result).
