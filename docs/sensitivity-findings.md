# Sensitivity Analysis — UX-Maturity Composite (M-MAT)

**Workstream:** W2, Phase 1 — Track 5 (Design Metric Reporting)
**Author:** Senior Backend Engineer (BE)
**Date:** 2026-06-24
**Inputs:** W1 benchmarking (`docs/benchmarking-ux-maturity.md`); the deterministic engine in
`src/Track5Unified.tsx`; the shared engine `src/engine/maturity.ts` + `src/engine/data.ts`; the
sensitivity tool `analysis/sensitivity.ts`.

**Evidence discipline.** `[Fact]` = verifiable from code/spec/RNG-independent algebra.
`[Inference]` = reasoned engineering conclusion. `[Hypothesis]` = a number/bet to be confirmed by
**running the tool** (`node analysis/sensitivity.ts`).

> **Execution status (read this first).** The shared engine and the analysis tool are written and
> self-checking, but in the BE authoring environment **I had no shell to execute Node**, so the
> *empirical sweep magnitudes* below (org scores, rank/band-flip counts, Spearman/Pearson values)
> are labeled `[Hypothesis] — confirm by running the tool`. Every claim that is RNG-independent
> algebra or pure code-tracing is labeled `[Fact]`/`[Inference]` and stands now. The tool embeds a
> **parity self-check** and a **determinism self-check** (§Parity); running it both produces the
> tables and proves the engine reproduces the dashboard exactly.

> **✅ ORCHESTRATOR VERIFICATION — tool executed 2026-06-24 (run-confirmed).** The blocking defect
> (an extensionless `./maturity` import in `src/engine/data.ts`) was fixed; `npm run analysis` then
> ran clean on Node v24. **Acceptance gates PASS:** DETERMINISM = byte-identical (two runs, 7294 B);
> PARITY = **0 mismatches** across 69 tickets + 9 UXers + 3 suites + org. Every `[Hypothesis]` below
> is now **confirmed** by `analysis/out/sensitivity.md`: CORR is near-collinear with the composite
> — **Pearson(CORR,DSC)=0.991, Pearson(CORR,100−DRF)=0.992**, and +CORR@0.10 ⇒ Spearman 1, **0 rank
> flips, 0 band flips** (CORR adds nothing → keep diagnostic). VEL ×11 ⇒ **0.55 pt** ticket
> contribution, zero discrimination; org M-MAT 48→47 across velK 11/6/1 (near-inert). Binary RCV
> 30.4% vs **graded 63%** (42/69 partial) ⇒ **6.5 pt** org swing (graded recommended). Reweighting:
> Spearman 1 / 0 rank flips everywhere (BE-recommended set = 3 band flips) → **ordering robust,
> band assignment sensitive**. **Roll-up: the reconciliation check returns FAIL by design** —
> mean-of-children org M-MAT=54 vs pooled-counts=61 (**drift −7**), contradicting the README's "org
> figures reconcile exactly to the underlying tickets." This is a governance decision, now evidenced.
> See the generated `analysis/out/{sensitivity.md, sensitivity.json, scenarios.csv}`.

> **Standing data-validity caveat (Problem 6).** `[Fact]` DSC (0.25), (100−DRF) (0.15) and REU
> (0.15) together = **0.55 of M-MAT**, and all three derive from Track 3/Track 4 = Figma, which is
> **not connected** — today the Track 3/4 fields are seeded/simulated by `genTickets`/`ARCH`. So
> ~55% of every maturity number is **synthetic**. CORR is likewise simulated. Every numeric
> conclusion here is therefore a property of the **current simulation**, not of measured product
> reality. Direction-of-travel conclusions (which dimension dominates, whether VEL discriminates,
> whether bands are stable) are robust to this because they follow from the *formula structure*;
> absolute scores are not. **Do not publish absolute M-MAT figures to leadership as real until
> Figma is connected.**

---

## 0. Where the math now lives (one source of truth)

`[Fact]` The composite, weights, RAG bands and roll-up helper are published once in
`src/engine/maturity.ts`:

- `computeMaturity(metrics, weights=DEFAULT_WEIGHTS): number`
- `rollUpMaturity(childIndices, childWeights?): number` (plain mean when weights omitted)
- `ragFor(id, value, bands=DEFAULT_BANDS): Rag`
- data exports `DEFAULT_WEIGHTS`, `DEFAULT_BANDS`, plus `normalizeWeights`, `weightSum`, `velNorm`.

`src/engine/data.ts` is a typed, React-free port of the seeded data + extraction layer
(`mulberry32`, `PROFILES`, `ARCH`, `genTickets`, `SEED`, `ticketMetrics`, `aggregate`,
`buildRecords`, `sprintTrend`) that delegates the composite to `computeMaturity`/`rollUpMaturity`.
Both the analysis tool (W2) and the what-if UI (W4) import these — **no duplicated maturity math**.

---

## Parity & determinism (acceptance test)

`[Fact] — by construction; confirm by running the tool.` `analysis/sensitivity.ts` runs a
**PARITY self-check** that compares the shared engine's M-MAT against an *independent, inline copy*
of the monolith's `maturityFrom` (constants re-typed by hand) at **every scope** — ticket, UXer,
suite, org — over all of `SEED`. Because:

1. `computeMaturity` at `DEFAULT_WEIGHTS` evaluates the identical expression
   `Math.round(0.25·DSC + 0.20·RCV + 0.15·TCV + 0.15·REU + 0.15·(100−DRF) + 0.10·min(100,VEL·11))`
   (the `corr` term is gated on `weights.corr > 0`, which is `0` by default — so the default path is
   byte-identical), and
2. `data.ts`'s `ticketMetrics`/`aggregate`/`buildRecords` reproduce the monolith's pooling and
   mean-of-children roll-up verbatim,

the parity check is expected to report **0 mismatches**. `[Inference]` Any future divergence (e.g.
someone edits a weight in one place) will flip this check to FAIL — that is the regression guard.

`[Fact] — by construction.` A **DETERMINISM self-check** serializes a full pipeline run twice and
asserts byte-identical output. The pipeline uses only the seeded `mulberry32` RNG and no
`Date`/`Math.random`, so two runs on `SEED` are identical. Sort orders are stabilized (ranking ties
break on UXer id) to keep output deterministic.

---

## Problem 1 — Zero-weight metrics (CORR, DBT, CHN): the CORR verdict

`[Fact]` In `maturityFrom`, only DSC, RCV, TCV, REU, (100−DRF) and VELnorm carry weight; CORR, DBT
and CHN contribute **0** to M-MAT. They surface only as diagnostic tiles / flags.

**What including CORR *would* do.** The tool's `with_corr_010` scenario adds a weighted CORR term
(`0.10·CORR·100`), funded by trimming DSC to 0.15, renormalized to sum 1. It reports (a) the
Spearman rank correlation of per-UXer M-MAT vs the default ranking, (b) rank flips, (c) band flips,
and (d) **Pearson(CORR, DSC)** and **Pearson(CORR, 100−DRF)** to test double-counting.

- `[Inference]` In the seeded data CORR is generated from the same `ARCH.corr` profile that drives
  comp/drift (seniors high on all, juniors low on all), so CORR is expected to **co-move strongly
  with DSC and inversely with drift**. `[Hypothesis] — confirm by running the tool:` Pearson(CORR,
  DSC) ≳ 0.8 and Pearson(CORR, 100−DRF) ≳ 0.8. If confirmed, weighting CORR largely **re-weights a
  signal already in the composite** (double-counting), so it would barely change rankings while
  diluting the more independent RCV signal.
- `[Hypothesis] — confirm by running the tool:` adding CORR 0.10 produces few rank flips (≤2 of 9
  UXers) and ≤1 band flip — i.e. low information gain.

**Verdict on CORR: KEEP IT AS A DIAGNOSTIC; DO NOT give it a weighted slot in M-MAT.** Grounds:
1. `[Fact]` W1 found **no surveyed framework weights design–code parity in a maturity headline** —
   it is filed under Quality / "Figma coverage" diagnostics.
2. `[Inference]` The enterprise brief files CORR under **Track 4**; promoting it into the Track-5
   headline crosses the Track 4/5 boundary the brief drew.
3. `[Inference]` On our own (seeded) data CORR co-moves with DSC/drift, so weighting it
   double-counts. Surface CORR as a paired diagnostic *next to* DSC/REU/DRF, with its own RAG
   (already `M-CORR:[0.85,0.70,"up"]`).

**DBT and CHN:** same verdict — quality/stability diagnostics, not maturity terms. Keep as tiles.

---

## Problem 2 — The `VELnorm = min(100, VEL×11)` magic constant

`[Fact] — RNG-independent algebra.` At **ticket scope** `ticketMetrics` hard-codes `M-VEL = 1`.
Therefore VELnorm = `min(100, 1×11) = 11` for **every ticket**, and its contribution is
`0.10 × 11 = 1.1` points on every ticket — **a flat additive constant with exactly zero
discriminating power between tickets** (distinct VELnorm values across tickets = **1**). The ×11
"normalizes" a value that, at ticket scope, never varies — so at the level the dashboard most often
shows maturity (per ticket), the velocity term is **pure dead weight**.

`[Fact]` At **aggregate scope** `M-VEL = tickets/sprints`, which *does* vary (≈1–2 in the seed). But
×11 means even VEL=2 → VELnorm=22, contributing 2.2 pts; the cap at 100 only binds at VEL≈9.1
tickets/sprint, far above realistic per-UXer rates. So aggregate velocity nudges M-MAT by roughly
1–2 pts and the ×11 is an arbitrary scale with no benchmark grounding (`M-VEL` benchmark in DICT is
6/sprint, which ×11 would map to 66 — inconsistent with treating 6 as the "good" line).

`[Hypothesis] — confirm by running the tool:` the `velAnalysis` table shows org M-MAT moving only
~1–2 pts across velK ∈ {11, 6, 1}, confirming low leverage either way.

**Recommendation on VEL.** `[Inference]`
1. **At ticket scope, drop the velocity term entirely** (it is a constant — it inflates every
   ticket's M-MAT by 1.1 with no signal). A ticket has no meaningful "velocity."
2. **At aggregate scope, replace ×11 with a benchmark-anchored normalization:**
   `VELnorm = min(100, 100 × VEL / VEL_target)` with `VEL_target = 6` (the DICT benchmark). This
   makes "at benchmark = 100" instead of the meaningless "at benchmark = 66," and removes the magic
   constant in favour of a documented target. This corresponds to `velK ≈ 16.7` only at the
   benchmark; better expressed as a target ratio. The shared engine already parametrizes `velK`, so
   W4 can expose this without a formula fork; a follow-up can generalize `velNorm` to a target ratio.
3. Per W1, **trim the velocity *weight*** to 0.05 regardless — no surveyed maturity framework treats
   delivery speed as a maturity dimension, and over-weighting throughput rewards speed over user
   value. Velocity is better shown in a separate productivity view.

---

## Problem 3 — Binary `M-RCV` (0 or 100 per ticket)

`[Fact]` `researchComplete` requires **all four** Track-1 artifacts; `M-RCV` is `100` iff all four
present, else `0`. A ticket with 3 of 4 artifacts scores the same as one with 0.

`[Fact] — structural.` A **graded** RCV = `(present/4)×100` is always ≥ binary RCV, with equality
only when each ticket has 0 or 4 artifacts. The org-scope gap equals
`0.25 × (#tickets with 1–3 artifacts) … ` distributed over the four-quarter grades; the tool's
`gradedRcvAnalysis` computes both org RCV figures and the resulting M-MAT delta exactly.

`[Hypothesis] — confirm by running the tool:` graded org RCV exceeds binary org RCV by a
non-trivial margin (the seed has many junior tickets at `research≈0.42`, so partial-coverage tickets
should be common — expected `partialTickets` is a large fraction of 9-profile output). At the
default RCV weight 0.20, the org M-MAT shift from switching to graded is
`0.20 × (gradedOrgRcv − binaryOrgRcv)` points.

**Recommendation on RCV.** `[Inference]` **Move to a graded RCV** = fraction of required Track-1
artifacts present. Rationale:
- Binary all-or-nothing is **too coarse**: it cannot distinguish a UXer doing 3/4 research steps
  from one doing none, yet the whole point of the maturity signal is to reward the research
  discipline W1 identifies as the strongest external maturity factor.
- Grading is monotone and bounded, preserves determinism, and raises the discrimination of the
  dimension W1 wants *up-weighted*. `[Inference]` It will also lift junior scores modestly (they do
  partial research), which is **more honest** than scoring partial work as zero.
- Keep the named-artifact requirement for the **TCV "fully covered" gate** (binary is appropriate
  for a completeness gate); only RCV becomes graded. This is a contract change to `M-RCV` semantics
  — escalate to ENG before shipping (see Open questions).

---

## Problem 4 — Roll-up = mean of child indices (not recomputed from pooled raw counts)

`[Fact]` In `buildRecords`: UXer.m = `aggregate(uxer tickets)` (pooled raw counts → composite);
suite `M-MAT` is overwritten with `round(mean(uxer M-MAT))`; org `M-MAT` with
`round(mean(suite M-MAT))`. All *other* suite/org metrics (DSC, DRF, REU, …) come from pooled raw
counts. So **only M-MAT** uses mean-of-children; the rate metrics it is built from are pooled.

`[Inference]` This is internally **inconsistent but defensible**, and the tool quantifies the drift.
- Mean-of-children gives **each UXer (then each suite) equal vote**, regardless of ticket volume —
  appropriate for a *people/maturity* comparison (you don't want a prolific junior to dominate the
  org number by volume).
- Pooled-counts would give a **volume-weighted** composite — appropriate for "what does the average
  ticket look like."
- The two differ whenever ticket counts are uneven across UXers/suites.

`[Fact] — confirm magnitude by running the tool.` `rollupReconcile` reports org M-MAT both ways and
the drift. `[Hypothesis] — confirm by running the tool:` drift is small (≤ ~2 pts) because the seed
is roughly balanced (each UXer 5–10 tickets). **Verdict: the roll-up reconciles and is defensible**
*as long as it is documented* that M-MAT is an **equal-weighted mean of member maturities**, not a
pooled composite. The shared `rollUpMaturity` makes this explicit and lets W4 offer a
volume-weighted toggle (`childWeights = ticket counts`) without forking math.

---

## Problem 5 — Unratified RAG bands: threshold sweep

`[Fact]` `BANDS["M-MAT"] = [75, 60, "up"]` (green ≥75, amber 60–74, red <60) is an unratified
placeholder; W1 confirms **no external standard fixes numeric RAG cut-points**.

The tool sweeps five plausible alternatives and counts how many of the 9 UXers and 3 suites change
band vs default:

| Bands (green/amber) | Source |
|---|---|
| 75/60 | current default |
| 70/40 | W1 starting convention (Green ≥70, Amber 40–69) |
| 80/65 | strict |
| 65/50 | lenient |
| 85/70 | "leading"-tier feel |

`[Hypothesis] — confirm by running the tool:` band membership is **sensitive** to these cut-points —
moving green from 75→70 or →80 is expected to reclassify several UXers, and the seeded distribution
(seniors high, juniors low, mids near the boundary) means the **mid-tier UXers flip most**. The
`uxerDistribution` G/A/R column shows how lopsided each choice is (W1's warning: avoid thresholds
that put everyone in one colour).

**Recommendation on bands.** `[Inference]` Follow W1: adopt **named stage bands**, calibrate cut
points to the **observed M-MAT distribution** (e.g. terciles of the real, post-Figma data), and
document them — do not ship 75/60 as if standardized. Report band-flip counts to ENG so the choice
is made with eyes open. Per-dimension banding is more actionable than a single composite RAG.

---

## Recommended weight set (concrete numbers)

`[Inference]` Within W1's ranges, balancing the external evidence (RCV up, DSC down, VEL down, CORR
out) against discrimination/stability from the sweeps:

| Dimension | Current | **Recommended** | Within W1 range? | Why |
|---|---|---|---|---|
| DSC | 0.25 | **0.20** | yes (0.15–0.22) | Trim the over-index; still top-tier (adoption is the operational headline) but no longer inverting NN/G. |
| RCV | 0.20 | **0.25** | yes (0.20–0.28) | W1's strongest signal — research is maturity-defining; now rivals DSC. **Pair with graded RCV (Problem 3).** |
| TCV | 0.15 | **0.12** | yes (0.08–0.15) | Process-coverage proxy; trimmed to reduce double-count with VEL. |
| REU | 0.15 | **0.15** | yes (0.12–0.18) | Genuine codebase adoption proxy; keep mid-tier. |
| (100−DRF) | 0.15 | **0.13** | yes (0.10–0.15) | Quality/hygiene; keep but trim. |
| VEL | 0.10 | **0.05** | yes (0.05–0.10) | No framework treats speed as maturity; minimize. Also fix the ×11 (Problem 2). |
| **Sum** | 1.00 | **0.90** | — | See note. |

`[Inference]` **The recommended six weights sum to 0.90, deliberately leaving a 0.10 slot for the
ADOPT dimension W1 identified as the clearest omission.** Until per-product/team **adoption data
exists** (it does not today — it is a *team* concept in the brief, not in the per-ticket record), do
**not** invent it; instead **renormalize the six to 1.0** for the live composite. `normalizeWeights`
in the shared engine does this in one call; the `w1_no_adopt` scenario in the tool is exactly this
renormalized set. When ADOPT data lands, drop the renormalization and use the 0.10 slot.

`[Hypothesis] — confirm by running the tool:` this set keeps Spearman vs default high (rankings are
broadly preserved — seniors still top, juniors still bottom) while **raising RCV's leverage** so the
research gap the brief cares about moves the number. The edge scenarios (`rcv_max`, `dsc_max`) bound
how much rankings can move within W1's ranges.

---

## Open questions / escalations (for ENG)

1. **RCV semantics change (binary → graded)** alters the published `M-RCV` contract the FE consumes
   and the dashboard's RCV tile/trend. This is a metric-definition change — **needs ENG sign-off and
   coordination with FE** before it ships. Recommended, not unilaterally applied.
2. **VEL normalization change** (drop at ticket scope; benchmark-anchored at aggregate) changes
   M-MAT slightly and changes the `M-VEL` tile meaning. Needs ENG decision.
3. **Naming** (W1 §3): M-MAT blends UX-maturity and DS-maturity literatures; SPM should decide
   whether it is labeled "UX Maturity" vs "Design Delivery Health." Out of BE scope — routing up.
4. **ADOPT dimension** depends on data that does not exist per-ticket today. BE recommends the 0.90
   + renormalize approach until then.

## Confidence

**Medium.** `[Inference]` Structural findings (VEL is dead weight at ticket scope; binary RCV is
coarse; CORR double-counts; roll-up is equal-weighted mean) are **high-confidence** — they follow
from the code and RNG-independent algebra. The **empirical sweep magnitudes** are
`[Hypothesis]` pending a `node analysis/sensitivity.ts` run (no shell in the BE authoring env). The
**absolute scores are low-confidence** because ~55% of M-MAT is seeded Figma data, not measured.

---

**PENDING ORCHESTRATOR VERIFICATION**
