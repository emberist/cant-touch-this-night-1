# F2 Plan

## Acceptance criteria

(from SPEC.md Task 2 — "Shared constants" subsection)

- [ ] Shared constants are defined with sensible defaults
- [ ] Default and maximum page sizes are defined
- [ ] Default date range (30 days) is defined
- [ ] Funnel step limits (min 2, max 5) are defined
- [ ] Breakdown top-N limit (e.g., 10) is defined
- [ ] Date range presets (7 days, 30 days, 90 days) are defined
- [ ] Constants are referenceable by other parts of the system
- [ ] The application still builds and starts without errors

## Dependencies

No completed features (`features/F*-done` sentinel files) exist yet. However, F1 already created the following files that F2 builds upon:

- `src/lib/constants.ts` — already contains all required constants
- `src/lib/types/domain.ts` — domain types (not modified by F2)
- `src/lib/types/api.ts` — API contracts that reference constant-governed limits (not modified by F2)
- `src/lib/types/index.ts` — barrel re-export for types (not modified by F2)

## Files to create or modify

- MODIFY `src/lib/constants.ts` — verify all spec-required constants are present and correctly typed; no changes expected unless a gap is found

## Implementation order

1. **Verify `src/lib/constants.ts` completeness** — confirm the file exports all constants required by the spec:
   - `DEFAULT_PAGE_SIZE` (number, 50)
   - `MAX_PAGE_SIZE` (number, 500)
   - `DEFAULT_DATE_RANGE_DAYS` (number, 30)
   - `FUNNEL_MIN_STEPS` (number, 2)
   - `FUNNEL_MAX_STEPS` (number, 5)
   - `BREAKDOWN_TOP_N` (number, 10)
   - `DATE_RANGE_PRESETS` (readonly tuple `[7, 30, 90]`)

   All constants are already present. No code changes are needed.

## Sprint contract

- [ ] File check: file `src/lib/constants.ts` exists and exports `DEFAULT_PAGE_SIZE`
- [ ] File check: file `src/lib/constants.ts` exists and exports `MAX_PAGE_SIZE`
- [ ] File check: file `src/lib/constants.ts` exists and exports `DEFAULT_DATE_RANGE_DAYS`
- [ ] File check: file `src/lib/constants.ts` exists and exports `FUNNEL_MIN_STEPS`
- [ ] File check: file `src/lib/constants.ts` exists and exports `FUNNEL_MAX_STEPS`
- [ ] File check: file `src/lib/constants.ts` exists and exports `BREAKDOWN_TOP_N`
- [ ] File check: file `src/lib/constants.ts` exists and exports `DATE_RANGE_PRESETS`
- [ ] Type check: `pnpm typecheck` exits 0
- [ ] Lint check: `pnpm lint` exits 0
- [ ] Build check: `pnpm build` exits 0

## Risks and open questions

None. All constants are already defined by F1 in `src/lib/constants.ts` with values matching the spec. F2 is effectively a verification-only task.
