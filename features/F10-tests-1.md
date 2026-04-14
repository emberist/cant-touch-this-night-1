# F10 Tests Sprint 1 — 2026-04-14

## Test files written

- `src/lib/seed.test.ts` — covers clearAllData (db.ts), seedDatabase, and seedIfEmpty (seed.ts)

## Sprint contract criteria covered

| Criterion | Test file | Test name |
|-----------|-----------|-----------|
| `src/lib/db.ts` exports `clearAllData` | `src/lib/seed.test.ts` | clearAllData → "removes all rows from the events table" |
| clearAllData removes events | `src/lib/seed.test.ts` | clearAllData → "removes all rows from the events table" |
| clearAllData removes identity_mappings | `src/lib/seed.test.ts` | clearAllData → "removes all rows from the identity_mappings table" |
| clearAllData clears both tables atomically | `src/lib/seed.test.ts` | clearAllData → "clears both tables in the same operation" |
| clearAllData is safe on empty tables | `src/lib/seed.test.ts` | clearAllData → "does not throw when tables are already empty" |
| `SELECT COUNT(*) FROM events` returns ≥10,000 | `src/lib/seed.test.ts` | data volume → "inserts at least 10,000 events" |
| `SELECT COUNT(DISTINCT event_name) FROM events` returns ≥5 | `src/lib/seed.test.ts` | data volume → "creates at least 5 distinct event types" |
| `SELECT COUNT(DISTINCT user_id) … WHERE user_id IS NOT NULL` returns ≥50 | `src/lib/seed.test.ts` | data volume → "creates at least 50 resolved users" |
| `SELECT COUNT(*) FROM identity_mappings` returns ≥35 | `src/lib/seed.test.ts` | data volume → "creates at least 35 identity mappings" |
| `SELECT COUNT(DISTINCT date(timestamp)) FROM events` returns ≥25 | `src/lib/seed.test.ts` | data volume → "spans at least 25 distinct dates" |
| Events include string property values | `src/lib/seed.test.ts` | data volume → "includes events with string property values" |
| Events include numeric property values | `src/lib/seed.test.ts` | data volume → "includes events with numeric property values" |
| All 6 documented event types generated | `src/lib/seed.test.ts` | data volume → "generates all 6 documented event types" |
| Retroactive attribution applied (no unattributed events for mapped devices) | `src/lib/seed.test.ts` | data volume → "leaves no unattributed events for devices that have a mapping" |
| Permanently anonymous users present | `src/lib/seed.test.ts` | data volume → "includes permanently anonymous events" |
| Multi-device users present | `src/lib/seed.test.ts` | data volume → "includes at least one multi-device user" |
| Idempotency: calling twice gives same count, not double | `src/lib/seed.test.ts` | idempotency → "calling seedDatabase twice produces the same event count" |
| Clears existing events before regenerating | `src/lib/seed.test.ts` | idempotency → "removes existing data before regenerating (sentinel event)" |
| Clears existing mappings before regenerating | `src/lib/seed.test.ts` | idempotency → "removes existing mappings before regenerating (sentinel mapping)" |
| `seedIfEmpty` seeds when DB is empty | `src/lib/seed.test.ts` | seedIfEmpty → "seeds the database when the events table is empty" |
| `seedIfEmpty` skips when DB already populated (does not clear) | `src/lib/seed.test.ts` | seedIfEmpty → "does not clear existing data when the events table already has rows" |
| `seedIfEmpty` leaves count unchanged when populated | `src/lib/seed.test.ts` | seedIfEmpty → "leaves the event count unchanged when the database is already populated" |

## Integration gaps

Criteria that require HTTP/e2e/integration testing — left to the Evaluator:

- **`File src/app/api/seed/route.ts` exists and exports `POST`** — file existence is a structural check, not unit-testable. The behaviour can be verified with a real HTTP request.
- **HTTP check: POST `http://localhost:3000/api/seed` returns 200 with `{ success: true }`** — requires a running Next.js server; not unit-testable without standing up the full app.
- **Idempotency via HTTP: calling POST `/api/seed` twice produces the same counts** — the unit-level idempotency is covered by the `seedDatabase` tests above. The HTTP-layer variant (two POST requests to the running server) requires integration testing.
- **`pnpm test` / `pnpm lint` / `pnpm typecheck` / `pnpm build` exit 0** — CI/pipeline checks, not unit tests.
