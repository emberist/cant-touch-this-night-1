# F28 Tests Sprint 1 — 2026-04-14

## Test files written

- `src/lib/colors.test.ts` — verifies the new `src/lib/colors.ts` module exports and runtime behavior
- `src/components/ui/control-label.test.tsx` — verifies the new shared `ControlLabel` component
- `src/lib/colors.imports.f28.test.ts` — source-level checks that all local color/constant duplicates have been removed and shared imports added

## Sprint contract criteria covered

| Criterion | Test file | Test name |
|-----------|-----------|-----------|
| `src/lib/colors.ts` exports `EVENT_BADGE_COLORS` as an object | `src/lib/colors.test.ts` | exports EVENT_BADGE_COLORS as a non-null object |
| `src/lib/colors.ts` exports `CHART_COLORS` as an array | `src/lib/colors.test.ts` | exports CHART_COLORS as an array |
| `src/lib/colors.ts` exports `eventBadgeColor` as a function | `src/lib/colors.test.ts` | exports eventBadgeColor as a function |
| `CHART_COLORS` contains hex color strings (≥5 entries) | `src/lib/colors.test.ts` | contains at least 5 colors; each entry starts with "#" |
| `EVENT_BADGE_COLORS` contains known event type entries | `src/lib/colors.test.ts` | contains an entry for "Page Viewed" / "Button Clicked" / etc. |
| `eventBadgeColor` returns correct string for known events | `src/lib/colors.test.ts` | returns same value as EVENT_BADGE_COLORS lookup for known events |
| `eventBadgeColor` returns a non-empty fallback for unknown events | `src/lib/colors.test.ts` | returns a non-empty fallback string for an unknown event name |
| `src/lib/colors.ts` exports `FUNNEL_STEP_COLORS` (implied by funnel-chart migration) | `src/lib/colors.test.ts` | exports FUNNEL_STEP_COLORS as an array; contains at least 2 entries |
| `src/components/ui/control-label.tsx` exports a default component | `src/components/ui/control-label.test.tsx` | exports a default function component |
| `ControlLabel` renders its children | `src/components/ui/control-label.test.tsx` | renders the children text content |
| `ControlLabel` source uses uppercase + tracking-wide + small font (label hierarchy) | `src/components/ui/control-label.test.tsx` | source applies uppercase; tracking-wide; text-xs; font-semibold or font-bold |
| `src/app/events/page.tsx` imports from `@/lib/colors` | `src/lib/colors.imports.f28.test.ts` | imports from "@/lib/colors" |
| `src/app/events/page.tsx` has no local `EVENT_COLORS` definition | `src/lib/colors.imports.f28.test.ts` | does not define a local EVENT_COLORS constant |
| `src/components/users/user-timeline.tsx` imports from `@/lib/colors` | `src/lib/colors.imports.f28.test.ts` | imports from "@/lib/colors" |
| `src/components/users/user-timeline.tsx` has no local `EVENT_COLORS` definition | `src/lib/colors.imports.f28.test.ts` | does not define a local EVENT_COLORS constant |
| `src/components/insights/trends-chart.tsx` imports `CHART_COLORS` from `@/lib/colors` | `src/lib/colors.imports.f28.test.ts` | imports CHART_COLORS from "@/lib/colors" |
| `src/components/insights/trends-chart.tsx` has no local `CHART_COLORS` definition | `src/lib/colors.imports.f28.test.ts` | does not define CHART_COLORS as a local constant |
| `src/app/insights/page.tsx` imports `ControlLabel` from `@/components/ui/control-label` | `src/lib/colors.imports.f28.test.ts` | imports ControlLabel from "@/components/ui/control-label" |
| `src/app/insights/page.tsx` has no local `ControlLabel` definition | `src/lib/colors.imports.f28.test.ts` | does not define ControlLabel as a local function |
| `src/app/funnels/page.tsx` imports `ControlLabel` from `@/components/ui/control-label` | `src/lib/colors.imports.f28.test.ts` | imports ControlLabel from "@/components/ui/control-label" |
| `src/app/funnels/page.tsx` has no local `ControlLabel` definition | `src/lib/colors.imports.f28.test.ts` | does not define ControlLabel as a local function |
| `src/components/funnels/funnel-chart.tsx` imports from `@/lib/colors` | `src/lib/colors.imports.f28.test.ts` | imports from "@/lib/colors" |
| `src/components/funnels/funnel-chart.tsx` has no local `BAR_COLORS` definition | `src/lib/colors.imports.f28.test.ts` | does not define a local BAR_COLORS constant |

## Integration gaps

Criteria that require HTTP/e2e/integration testing — left to the Evaluator:

- **HTTP check: GET `http://localhost:3000/events` → contains `data-testid="page-events"`** — requires a running Next.js dev server; cannot be verified in a unit test
- **HTTP check: GET `http://localhost:3000/insights` → contains `data-testid="page-insights"`** — same reason
- **HTTP check: GET `http://localhost:3000/funnels` → contains `data-testid="page-funnels"`** — same reason
- **HTTP check: GET `http://localhost:3000/users` → contains `data-testid="page-users"`** — same reason
- **Visual acceptance criteria** (consistent color palette, typography hierarchy, chart readability, spacing consistency, hover/focus states, professional appearance) — these can only be verified by visual inspection in a browser; no automated unit test can assert subjective visual quality
- **`bun run typecheck` exits 0** — TypeScript compilation is a build-time check, not a unit test
- **`bun run lint` exits 0** — Biome lint is a static analysis check, not a unit test
- **`bun run build` exits 0** — Next.js build check, not a unit test

## Notes for the generator

- `FUNNEL_STEP_COLORS` is tested as an array of non-empty strings. The plan notes that funnel bar colors are Tailwind class strings (e.g. `"bg-indigo-500"`) rather than hex values — this is intentional, since they are applied as CSS classes in JSX rather than as Recharts `stroke`/`fill` props.
- The `colors.imports.f28.test.ts` file reads source files via `readFileSync` at describe-collection time. All 16 tests in this file will fail until the generator removes the local duplicates and adds the shared imports.
- `src/lib/colors.test.ts` and `src/components/ui/control-label.test.tsx` fail at module-import time (file not found) until the generator creates these two new files.
