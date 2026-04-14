# F8 Tests Sprint 1 — 2026-04-14

## Test files written

- `tests/unit/f8-navigation.test.ts` — verifies NAV_ITEMS exported shape/content and isActiveRoute pure-function logic from `src/components/sidebar.tsx`

## Sprint contract criteria covered

| Criterion | Test file | Test name |
|-----------|-----------|-----------|
| sidebar.tsx exports NAV_ITEMS as an array | tests/unit/f8-navigation.test.ts | `NAV_ITEMS > is exported as an array` |
| NAV_ITEMS has exactly 4 items | tests/unit/f8-navigation.test.ts | `NAV_ITEMS > has exactly 4 navigation items` |
| Every item has a string label property | tests/unit/f8-navigation.test.ts | `NAV_ITEMS > every item has a string label property` |
| Every item has a string href property | tests/unit/f8-navigation.test.ts | `NAV_ITEMS > every item has a string href property` |
| Includes /events route | tests/unit/f8-navigation.test.ts | `NAV_ITEMS > includes an item with href /events` |
| Includes /insights route | tests/unit/f8-navigation.test.ts | `NAV_ITEMS > includes an item with href /insights` |
| Includes /funnels route | tests/unit/f8-navigation.test.ts | `NAV_ITEMS > includes an item with href /funnels` |
| Includes /users route | tests/unit/f8-navigation.test.ts | `NAV_ITEMS > includes an item with href /users` |
| /events label is "Event Explorer" | tests/unit/f8-navigation.test.ts | `NAV_ITEMS > /events item label matches "Event Explorer"` |
| /insights label is "Insights" | tests/unit/f8-navigation.test.ts | `NAV_ITEMS > /insights item label matches "Insights"` |
| /funnels label is "Funnels" | tests/unit/f8-navigation.test.ts | `NAV_ITEMS > /funnels item label matches "Funnels"` |
| /users label is "Users" | tests/unit/f8-navigation.test.ts | `NAV_ITEMS > /users item label matches "Users"` |
| All hrefs are distinct | tests/unit/f8-navigation.test.ts | `NAV_ITEMS > all hrefs are distinct (no duplicates)` |
| isActiveRoute exact match → true | tests/unit/f8-navigation.test.ts | `isActiveRoute > returns true for an exact pathname match` |
| isActiveRoute nested path → true (startsWith) | tests/unit/f8-navigation.test.ts | `isActiveRoute > returns true when pathname is a nested path under href` |
| isActiveRoute exact /insights match | tests/unit/f8-navigation.test.ts | `isActiveRoute > returns true for exact /insights match` |
| isActiveRoute exact /funnels match | tests/unit/f8-navigation.test.ts | `isActiveRoute > returns true for exact /funnels match` |
| isActiveRoute exact /users match | tests/unit/f8-navigation.test.ts | `isActiveRoute > returns true for exact /users match` |
| isActiveRoute different path → false | tests/unit/f8-navigation.test.ts | `isActiveRoute > returns false when pathname is a completely different route` |
| isActiveRoute cross-route → false | tests/unit/f8-navigation.test.ts | `isActiveRoute > returns false when pathname is /funnels and href is /users` |
| isActiveRoute root "/" → false for /events | tests/unit/f8-navigation.test.ts | `isActiveRoute > returns false when pathname is root '/' and href is /events` |
| isActiveRoute root "/" → false for /insights | tests/unit/f8-navigation.test.ts | `isActiveRoute > returns false when pathname is root '/' and href is /insights` |
| isActiveRoute does not throw on any input | tests/unit/f8-navigation.test.ts | `isActiveRoute > returns a boolean (does not throw for any input)` |

## Required exports from src/components/sidebar.tsx

The generator MUST export these named symbols:

```typescript
// Array of nav items — must have at least { label: string; href: string }
export const NAV_ITEMS: Array<{ label: string; href: string; [key: string]: unknown }>;

// Pure active-route helper — used by the sidebar to highlight the current section
export function isActiveRoute(pathname: string, href: string): boolean;
```

The `isActiveRoute` implementation must use `pathname.startsWith(href)` as described in F8-plan.md. The function must handle an empty `pathname` string without throwing (return `false`).

## Integration gaps

Criteria that require HTTP/e2e/integration testing — left to the Evaluator:

- **`pnpm typecheck` exits 0** — TypeScript compile check, not a unit test
- **`pnpm lint` exits 0** — Biome lint check, not a unit test
- **`pnpm build` exits 0** — Next.js build, not a unit test
- **`pnpm test` exits 0 (no regressions in existing 80 tests)** — verified manually: 80 tests pass; the F8 suite fails with module-not-found as expected until implementation
- **File check: `src/components/sidebar.tsx` exists and contains `'use client'` and `usePathname`** — file existence/content check, not a unit test
- **File check: `src/app/events/page.tsx` exists and contains `Event Explorer`** — file existence/content check
- **File check: `src/app/insights/page.tsx` exists and contains `Insights`** — file existence/content check
- **File check: `src/app/funnels/page.tsx` exists and contains `Funnels`** — file existence/content check
- **File check: `src/app/users/page.tsx` exists and contains `Users`** — file existence/content check
- **File check: `src/app/page.tsx` contains `redirect`** — file content check; note that calling the root page component in a unit test would require mocking `next/navigation.redirect` and also handling Next.js page prop types — the risk of false positive is higher than the value gained, so this is left to the HTTP check below
- **File check: `src/app/layout.tsx` contains `MiniPanel`** — file content check
- **HTTP check: GET /events contains `Event Explorer`** — requires running dev server
- **HTTP check: GET /insights contains `Insights`** — requires running dev server
- **HTTP check: GET /funnels contains `Funnels`** — requires running dev server
- **HTTP check: GET /users contains `Users`** — requires running dev server
- **HTTP check: GET / returns 307/308 redirect to /events** — requires running dev server; also verifies `src/app/page.tsx` root redirect behaviour
- **HTTP check: every page response contains `MiniPanel`** — requires running dev server; verifies the shared layout renders sidebar branding
