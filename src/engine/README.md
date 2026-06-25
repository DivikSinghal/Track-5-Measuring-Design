# Track 5 Shared Maturity Engine — integration note (for W4 / FE)

**Owner:** Backend Engineer (BE). **Status:** PENDING ORCHESTRATOR VERIFICATION.
**Files:** `src/engine/maturity.ts` (composite + weights + bands), `src/engine/data.ts` (typed,
React-free port of SEED + extraction/roll-up). **Consumers:** `analysis/sensitivity.ts` (W2) and the
what-if panel (W4).

## The seam (API contract)

```ts
import {
  computeMaturity,        // (metrics, weights=DEFAULT_WEIGHTS) => number  (rounded M-MAT)
  rollUpMaturity,         // (childIndices, childWeights?) => number  (rounded; plain mean if no weights)
  ragFor,                 // (id, value, bands=DEFAULT_BANDS) => "green"|"amber"|"red"|"na"
  DEFAULT_WEIGHTS,        // MaturityWeights — reproduces the dashboard exactly
  DEFAULT_BANDS,          // Record<string, RagBand>
  normalizeWeights,       // (w, target=1) => MaturityWeights  (keeps velK; renormalizes the 6+corr)
  weightSum, velNorm,
  type MaturityWeights, type MetricMap, type RagBand, type Rag,
} from "@/engine/maturity";
```

`MaturityWeights` = `{ DSC, RCV, TCV, REU, DRFinv, VELnorm, velK, corr? }`. `velK` is the velocity
normalization constant (default **11**, the monolith's magic number — keep 11 for parity). `corr` is
an optional diagnostic weight (default **0**); when `> 0`, `computeMaturity` adds
`corr × (CORR×100)`. **At `DEFAULT_WEIGHTS` the output is identical to `Track5Unified.tsx`.**

## What-if panel wiring (recommended)

1. Hold a `weights: MaturityWeights` in panel state, seeded from `DEFAULT_WEIGHTS`.
2. On slider change, keep a valid simplex with `normalizeWeights(weights)` (it preserves `velK`).
3. Recompute scores **without touching the monolith**: import `buildRecords` from
   `src/engine/data.ts` and call `buildRecords(SEED, weights)` — every UXer/suite/org M-MAT updates
   under the trial weights. Show the diff vs `buildRecords(SEED, DEFAULT_WEIGHTS)`.
4. RAG: pass a trial bands object to `ragFor(id, value, trialBands)` to preview threshold changes.

This keeps W4 read-only against the engine and **never duplicates the formula**.

## Optionally refactoring the monolith (NOT required; keep the app running)

`Track5Unified.tsx` is `@ts-nocheck` and currently inlines `W`, `maturityFrom`, `BANDS`, `ragFor`.
If/when ENG wants to dedupe, the *only* change needed is to delete those inline definitions and
import them from `@/engine/maturity` + `@/engine/data`. Because the engine reproduces the numbers
exactly (the W2 parity self-check is the proof), this is a no-visual-change refactor. **Do not do
this as part of W4** unless ENG asks — the contract is "the UI keeps running unchanged."

## Determinism contract

Pure functions, no `Date`/`Math.random`. `SEED` is generated once from the fixed `mulberry32` RNG.
`buildRecords(SEED, w)` is referentially stable for a given `w`. Do not introduce time/random into
any engine call path.

## Run the analysis

`npm run analysis` (Node ≥ 22.18) or `npm run analysis:legacy-node` (Node 22.6–22.17). It writes
`analysis/out/{sensitivity.json,scenarios.csv,sensitivity.md}` and prints PARITY + DETERMINISM
self-check results. **Parity must read `0 mismatches` and determinism `identical` — that is the
acceptance test.**

---

# Input-contract validation seam (W7) — integration note for W8 / FE

**Owner:** Backend Engineer (BE). **Status:** PENDING ORCHESTRATOR VERIFICATION.
**Files:** `src/engine/validation.ts` (normalize + validate + contract-valid export),
`schemas/track5.input.schema.json` + `schemas/track5.output.schema.json` (the documented contract).
The validator is the runtime enforcement; the JSON Schemas are the documented contract — they are
kept in lock-step. The validator is React-free, fully typed, dependency-free (no ajv), and
deterministic (no `Date`/random in the validate path).

## The seam (API contract)

```ts
// NOTE: relative path — there is NO "@" alias in tsconfig/vite.
// From src/Track5Unified.tsx the path is "./engine/validation".
import {
  validateInputRecord,   // (raw, opts?) => { ok, errors, normalized }
  toContractJSON,        // (tickets) => string  (contract-valid JSON array, round-trips)
  toContractRecord,      // (ticket)  => plain record (one element of the above)
  type NormalizedTicket, type ValidationResult, type ValidateOptions,
} from "./engine/validation";
```

`validateInputRecord(raw, opts?)` returns
`{ ok: boolean; errors: string[]; normalized: NormalizedTicket | null }`. `normalized` carries the
coerced Ticket (+ `evidence`) even when `ok` is false, so a bad row can be previewed/quarantined
with its values intact (`normalized` is `null` only when `raw` is not an object). `opts`:
`{ simulate?: boolean; requireApproved?: boolean }` — `simulate` fills missing `track3`/`track4`
from a deterministic id-seeded simulator (mirrors the old `simulate` flag); `requireApproved`
(default **true**) enforces the contract's approved-gate.

## Replacing the monolith's ad-hoc validation (JSON bulk path)

The current bulk path (`Track5Unified.tsx` ~L1126-1131) does:

```js
arr.map(raw => { const rec = normalizeRecord(raw, simulate); return { rec, errors: validateRecord(rec) }; })
```

Swap it for the seam (one call does both, same accepts/rejects, same legacy error strings):

```js
arr.map(raw => { const { normalized, errors } = validateInputRecord(raw, { simulate }); return { rec: normalized, errors }; })
```

No-regression guarantee: `validateInputRecord` reproduces every legacy `validateRecord` string
(`"missing ticket_id"`, `"missing Track 3 design metrics"`, `"missing Track 4"`,
`"total_elements is 0"`, `"compliant + drift > total"`, `"reused + custom > total components"`) and
the bulk-import template's two records still validate clean. It adds clearer messages for the
previously-silent cases (missing meta, negative counts, CORR out of 0..1) and the approved-gate.

## CSV import path

Map each CSV row to a raw object whose keys/nesting match the contract (`track1{…}`, `track3{…}`,
etc. — column mapping is the FE's job), then run each mapped row through `validateInputRecord(raw)`.
The normalizer already coerces string cells (`"true"`, `"1"`, numeric strings) via the same
loose-typing rules as the JSON path, so CSV and JSON share one validation source of truth.

## Contract-valid export (the download button)

Wire the export to `toContractJSON(tickets)` (the `tickets` you hold in app state — `SEED` + added,
shaped as `NormalizedTicket`). It emits a pretty-printed JSON array where **every element
round-trips back through `validateInputRecord` with `ok: true`**, so an exported file can be
re-imported into another instance with no data loss. For a single record use `toContractRecord`.

## Determinism contract

Pure functions; no `Date`/`Math.random` on the validate path. The only randomness is the **opt-in**
`simulate` simulator, which is seeded purely from `ticket_id` (mulberry32) and is therefore
referentially stable. The `sprint` default is a fixed string constant (`DEFAULT_SPRINT`), not the
wall clock.
