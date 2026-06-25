# Backend Engineering (BE) — Handover Log

Two-way BE ↔ Engineering Lead channel. BE owns `## Status`, `## Log`, `## Pending Engineering Lead
verification`. ENG owns `## Engineering Lead Review & Decisions` and `## Open Briefs from
Engineering Lead`. Append-only; never delete history.

---

## Status

- **2026-06-24** — W2 (Phase 1) draft complete. Shared parametrized maturity engine published;
  standalone sensitivity tool written and self-checking; findings report written.
- **Next actions:**
  1. Run `npm run analysis` in an environment with Node ≥22.18 (BE authoring env had no shell) to
     (a) confirm PARITY = 0 mismatches and DETERMINISM = identical, (b) populate the
     `[Hypothesis]`-tagged sweep magnitudes in `docs/sensitivity-findings.md` with the emitted
     numbers from `analysis/out/sensitivity.md`.
  2. ENG decision on the three escalations (graded RCV contract change; VEL normalization; M-MAT
     naming) and on the recommended weight set.
  3. FE (W4) to wire the what-if panel against `src/engine` per `src/engine/README.md`.

---

## Log

### 2026-06-24 — W2 deliverables (BE)
- **`src/engine/maturity.ts`** (new, typed): single source of truth for the composite.
  `computeMaturity(metrics, weights)`, `rollUpMaturity(childIndices, childWeights?)`,
  `ragFor(id, v, bands)`, `velNorm`, `weightSum`, `normalizeWeights`; data exports
  `DEFAULT_WEIGHTS`, `DEFAULT_BANDS`. `velK` (default 11) and optional `corr` weight are
  parametrized so the analysis and the what-if UI never fork the formula.
- **`src/engine/data.ts`** (new, typed, React-free): faithful port of `mulberry32`, `PROFILES`,
  `ARCH`, `genTickets`, `SEED`, `ticketMetrics`, `aggregate`, `buildRecords`, `sprintTrend` —
  delegating the composite to the shared engine. Lets a plain-Node script reproduce SEED without
  importing the React monolith.
- **`analysis/sensitivity.ts`** (new): imports the shared engine; runs PARITY (vs an independent
  inline copy of `maturityFrom`, all scopes), DETERMINISM (two-run byte-identical), roll-up
  reconciliation (mean-of-children vs pooled), weight sweeps (W1 ranges + edges + recommended),
  RAG threshold sweep, VEL-constant variants, binary-vs-graded RCV, and a model-adding-CORR run.
  Emits `analysis/out/{sensitivity.json,scenarios.csv,sensitivity.md}`. No new deps.
- **`docs/sensitivity-findings.md`** (new): addresses Problems 1–6; recommended weight set
  (DSC .20 / RCV .25 / TCV .12 / REU .15 / DRFinv .13 / VEL .05, sum .90 leaving a .10 ADOPT slot,
  renormalize to 1 until ADOPT data exists); CORR verdict (diagnostic, not headline);
  VEL verdict (drop at ticket scope, benchmark-anchor at aggregate, weight .05); RCV verdict
  (graded, not binary).
- **`src/engine/README.md`** (new): W4/FE integration note.
- **`package.json`**: added `analysis` + `analysis:legacy-node` scripts. No dep changes.
- Monolith `Track5Unified.tsx` left **unchanged** — app still runs as-is.

**Key engineering calls & evidence labels:**
- VEL term is a flat +1.1 at ticket scope (every M-VEL=1) → zero discrimination. `[Fact]`,
  RNG-independent algebra.
- Graded RCV ≥ binary RCV always; switch recommended to raise the dimension W1 wants up-weighted.
  `[Inference]`; org-delta computed exactly by the tool.
- M-MAT roll-up is an equal-weighted mean of member maturities (only M-MAT; other metrics pooled).
  Defensible if documented; `rollUpMaturity` makes it explicit and toggle-able. `[Inference]`.
- CORR co-moves with DSC/drift in the seed → weighting double-counts; keep diagnostic. `[Inference]`
  (Pearson values are `[Hypothesis]` pending tool run).
- ~55% of M-MAT is seeded Figma data → absolute scores are simulation artifacts, not measured.
  `[Fact]`.

**Honest constraint:** the BE authoring environment exposed no shell, so the empirical sweep
magnitudes are labeled `[Hypothesis] — confirm by running the tool`. All RNG-independent and
code-traced claims stand now. The tool's self-checks make verification a one-command step for ENG.

---

## Pending Engineering Lead verification

1. `src/engine/maturity.ts` — shared engine; parity at default weights (acceptance test). **DRAFT.**
2. `src/engine/data.ts` — typed SEED/extraction port; faithfulness proven by the parity check.
   **DRAFT.**
3. `analysis/sensitivity.ts` + `analysis/out/*` — sensitivity tool & emitted tables. **DRAFT.**
4. `docs/sensitivity-findings.md` — findings, recommended weights, CORR/VEL/RCV verdicts. **DRAFT.**
5. `src/engine/README.md` — W4 integration note. **DRAFT.**
6. `package.json` analysis scripts. **DRAFT.**

All stamped **PENDING ORCHESTRATOR / ENGINEERING LEAD VERIFICATION**. None to be treated as
merged/shipped until ENG signs off and the tool has been run to confirm PARITY = 0 and
DETERMINISM = identical.

---

## Engineering Lead Review & Decisions

_(ENG owns this section.)_

---

## Open Briefs from Engineering Lead

_(ENG owns this section.)_
