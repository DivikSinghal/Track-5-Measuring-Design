# What-If Sensitivity Panel — UX / IA Specification

**Workstream:** Track 5 · Phase 1 · W3
**Owner:** UXD (Senior UX / Product Designer)
**Target reader:** Frontend engineer building into `src/Track5Unified.tsx`
**Date:** 2026-06-24
**Status:** DRAFT — **PENDING ORCHESTRATOR VERIFICATION**

---

## 0. Problem statement & guiding constraints

The composite `M-MAT = 0.25·DSC + 0.20·RCV + 0.15·TCV + 0.15·REU + 0.15·(100−DRF) + 0.10·VELnorm` uses
**unratified placeholder weights**. Governance reviewers need to interrogate how sensitive the headline
score (and the people/teams it ranks) is to those weights — *before* anyone ratifies them.

Three hard constraints shape every decision below:

1. **Determinism boundary must hold.** The stored engine (`maturityFrom`, `aggregate`, `buildRecords`)
   and persisted tickets are **never mutated**. The panel runs a *parallel, in-memory recompute* with
   user-supplied weights and discards it on exit. `[Fact]` — the app's stated determinism principle:
   "identical inputs always give identical results" (`DocsModal`, line 612).
2. **Explainability is a brief requirement** — surface confidence, assumptions, dependencies. Today the
   app explains *why/formula* (DICT, WHY) but not *assumptions/confidence*. This panel is the natural
   home for that surface.
3. **Reuse the existing visual system.** No new design language: indigo→violet gradient headers,
   `rounded-2xl` white cards, slate text, the `RAG`/`RAGBG` color tokens, `MetricCard`, `Section`,
   `Delta`, `Who`, `ModalShell`, lucide icons, Tailwind.

---

## 1. Information architecture & placement

### Recommendation: **new top-level view** in the landing view-selector, labelled "What-If".

**Where it lives.** Add a fourth card to the landing "Select a view" grid (`Landing`, line 307–312),
alongside Individual / Team / Organisation. Route it as `cur.page === "whatif"` in the page switch
(line 258–267), rendered by a new `<WhatIf recs={recs} allRecs={allRecs} nav={nav} />` component.

```
Dashboard (landing)
 ├─ Current period summary
 ├─ View selector
 │   ├─ Individual
 │   ├─ Team
 │   ├─ Organisation
 │   └─ What-If  ← NEW (icon: SlidersHorizontal or Gauge)
 ├─ Insights
 └─ Quick actions
```

**Entry point.** Primary: the landing view card. Secondary: a "Test these weights" text-button on the
**Org leadership** section and on the **Metric detail** page for `M-MAT` (deep-link that pre-opens the
panel). Reuse the `Action`/text-button affordance already on those pages.

**Breadcrumb behaviour.** Pushes `{page:"whatif", label:"What-If"}` onto `stack`, so the crumb reads
`Dashboard › What-If`. Standard `goTo` climb-back applies — no special casing. The panel respects the
global `FilterBar` scope (period/suite/type) like every other view, so a reviewer can sandbox a single
suite or sprint.

### Why this placement (and why not the alternatives)

- **Not a Docs-modal tab.** `[Inference]` Docs is read-only reference (definitions, site map, RAG bands).
  A what-if tool is an *interactive analytical workspace* the reviewer returns to and compares across
  scopes — it needs full canvas width, the filter bar, and breadcrumb persistence a modal can't give.
- **Not a section inside Org.** `[Inference]` The deliverable explicitly spans **individual / team / org
  scopes simultaneously** (you want to see who crosses a band when weights shift). Burying it under Org
  fights that cross-scope job. A top-level view signals "this is a distinct mode of analysis."
- **Top-level view** matches the user's mental model (Hick's Law / recognition over recall — Nielsen
  heuristic #6, *Recognition rather than recall*) `[Fact]`
  (https://www.nngroup.com/articles/ten-usability-heuristics/, accessed 2026-06-24): the reviewer
  already learned "pick a view to analyse"; what-if is just another lens.

**Discoverability of the constraint.** A persistent caption under the view title must read:
*"Exploratory recompute only — your stored metrics never change."* This pre-empts the #1 trust question
a governance reviewer will have. `[Inference]` (maps to Nielsen #1 *Visibility of system status*).

---

## 2. Interaction specification

### 2.1 Layout (component breakdown)

A two-column responsive layout inside the standard `max-w-5xl` container.

```
┌─ Who("What-If Sensitivity", sub="Exploratory weight & threshold analysis", icon=SlidersHorizontal) ─┐
│  caption: "Exploratory recompute only — stored metrics never change."                               │
├─────────────────────────────── Tabs: [ Weights ] [ RAG thresholds ] ───────────────────────────────┤
│                                                                                                      │
│  LEFT (controls, ~40%)                          RIGHT (live results, ~60%)                           │
│  ┌────────────────────────────┐                 ┌──────────────────────────────────────────────┐   │
│  │ WeightSlider × 6           │                 │ ScopeResult: Org   M-MAT 72 (▲+3 vs default)  │   │
│  │ [DSC] ====●====  0.25      │                 │ ScopeResult: Team rows (3) with band chips    │   │
│  │ [RCV] ===●=====  0.20      │                 │ ScopeResult: Individual rows (9) collapsible  │   │
│  │ [TCV] ==●======  0.15      │                 │   → highlighted band-crossings surfaced first │   │
│  │ [REU] ==●======  0.15      │                 └──────────────────────────────────────────────┘   │
│  │ [DRFinv]==●===== 0.15      │                 ┌──────────────────────────────────────────────┐   │
│  │ [VEL] =●=======  0.10      │                 │ Assumptions & Confidence panel (§3)           │   │
│  │ ─────────────────────────  │                 └──────────────────────────────────────────────┘   │
│  │ Budget: 1.00 / 1.00 ✓      │                                                                       │
│  │ [↺ Reset to ratified def.] │                                                                       │
│  └────────────────────────────┘                                                                       │
└──────────────────────────────────────────────────────────────────────────────────────────────────┘
```

State lives entirely in `WhatIf` local React state — `const [weights, setWeights] = useState(W)` and
`const [bands, setBands] = useState(BANDS)`. **Nothing is persisted; nothing calls `saveAdded` or the
engine's stored `W`/`BANDS`.** A pure local helper recomputes:

```
maturityWith(b, weights) = round( w.DSC·DSC + w.RCV·RCV + w.TCV·TCV + w.REU·REU
                                  + w.DRFinv·(100−DRF) + w.VEL·min(100, VEL·11) )
```
i.e. a parameterised copy of `maturityFrom` (line 29). Roll-up mirrors `buildRecords`' mean-of-children
logic for `M-MAT` so individual/team/org stay internally consistent with how the rest of the app aggregates.

### 2.2 Weight sliders (six dimensions)

One `WeightSlider` per dimension: `DSC, RCV, TCV, REU, DRFinv, VEL`. Each row:

- Native `<input type="range" min=0 max=1 step=0.01>` — **use the native element, do not hand-roll**
  `role="slider"`. `[Fact]` APG: "it is strongly recommended that the HTML range input element be used
  instead of implementing a slider based on the APG slider pattern"
  (https://www.w3.org/WAI/ARIA/apg/patterns/slider/, accessed 2026-06-24).
- Left: dimension icon (`ICONS` map) + `DICT[id].name`. Right: live numeric value `0.00–1.00` and the
  **% of composite** it represents (since weights sum to 1, the value *is* the share). Track fill uses
  the indigo gradient to match `MetricCard` bars.
- Each slider shows a small "contribution" readout: `weight × scopeValue` for the currently-selected
  scope, so the reviewer sees *points contributed*, not just the weight.

### 2.3 Keeping weights summing to 1.0 — recommendation: **"remaining budget" indicator, NOT live re-normalisation**

A visible **Budget meter** below the sliders: `Budget: 0.95 / 1.00` with a thin bar (green when ==1.00,
amber otherwise) and copy `Add 0.05 to reach 1.00`.

**Why budget over auto-renormalise:**
- `[Inference]` Live re-normalisation (silently rescaling the other five every time one moves) violates
  Nielsen #3 *User control and freedom* and #1 *Visibility of system status* — the reviewer drags DSC and
  watches five untouched sliders jump, which feels like the system fighting them and destroys the mental
  model of "what did *I* change."
- `[Inference]` A budget indicator keeps every slider a direct manipulation of exactly the value shown
  (Fitts/predictability), and makes the "weights must sum to 1" rule *legible* rather than hidden.
- **Trade-off named:** budget requires the reviewer to do the balancing (more effort); auto-renormalise
  is lower-effort but lower-trust. For a *governance* audience interrogating a model, legibility and
  control beat convenience. `[Hypothesis]` — validate with a 5-user think-aloud: does the budget meter
  read as "a task I must complete" (good) or "an error I caused" (bad)? If the latter, add an optional
  one-click **"Normalise to 1.00"** button (proportional rescale) as an *explicit, undoable* action —
  never automatic.

The recompute **runs live on every change regardless of budget state** so the reviewer sees directional
effect immediately; results are clearly stamped *unnormalised* until budget = 1.00 (see §6 state).

### 2.4 Reset control

`[↺ Reset to ratified default]` button (reuse `RotateCcw` icon, as the landing Reset does, line 300).
Restores `weights = W` and `bands = BANDS`. Disabled (greyed, `aria-disabled`) when already at default.
Copy on hover/title: *"Restore the v1.0 placeholder weights (0.25/0.20/0.15/0.15/0.15/0.10)."*
Label says "ratified default" per the brief, but tooltip is honest that these are **placeholders** — do
not let the button imply the weights are blessed.

### 2.5 What recomputes and where it's shown

Right column = **three stacked `ScopeResult` blocks**: Org, Team (per suite), Individual (per UXer).
For each row:

- **Live M-MAT** in the RAG color of its *current* band, large, reusing `MetricCard` typography.
- **Delta vs. default** using the existing `<Delta cur prev dir="up" />` component (line 197) — green/rose
  arrow + signed number, where `prev` = M-MAT under the ratified `W`.
- **Band chip** (G/A/R) using `RAGBG`. When a UXer or suite **crosses a band** vs. default
  (e.g. Amber→Red), the row gets:
  - a left border-accent in the destination band color,
  - a `Flag` icon + text chip: *"crossed Amber → Red"* (with an up/down arrow glyph, not color alone),
  - and these crossed rows **sort to the top** of their block under a sub-heading
    *"Band changes (N)"*, because the band-crossing *is* the headline finding. `[Inference]`
    (Nielsen #1 visibility; surfaces the signal the reviewer came for without hunting).

A compact **summary strip** at the top of the right column: *"At these weights: Org 72 (▲+3) · 2 UXers
cross down · 0 suites cross."* — the one-line answer to "did my change matter?"

### 2.6 Second tab — RAG-threshold what-ifs (include, lower priority)

Tab `[ RAG thresholds ]`. For each banded metric in `BANDS` (line 23), two numeric steppers: **green
cutoff** and **amber cutoff**, with the direction (`up`/`down`) shown so the reviewer knows which way is
"good". A live re-band of all scopes using a parameterised `ragFor(id, v, customBands)`. Same
band-crossing highlighting as §2.5. Guardrail: validate `green` and `amber` are ordered correctly for
the direction (for `up`, green ≥ amber; for `down`, green ≤ amber) — show an inline `AlertTriangle`
error and freeze recompute for that metric if violated. `[Inference]` (Nielsen #5 *Error prevention*).

Mark this tab **"Advanced"** with a one-line caption: thresholds change *classification*, weights change
*the score* — keep the two mental models separate so the reviewer doesn't conflate them.

---

## 3. Explainability surface — "Assumptions & Confidence" panel

A persistent card (gradient `from-indigo-50 to-violet-50`, matching the existing AI-notes card style,
line 482) below the results. This is the brief's explainability requirement made concrete. Three blocks:

### 3.1 Data-provenance legend (foremost: the Figma caveat)

A legend mapping each metric to a **source + confidence**, rendered as rows with an icon marker:

| Metric | Source | Marker | Confidence |
|---|---|---|---|
| DSC, DRF, REU, CORR | Figma (**not connected** — seeded/simulated) | ⚠ amber dot + "SIMULATED" pill | **Low** |
| RCV, TCV | Track 1/2 process signals (grounded) | ● emerald dot + "GROUNDED" pill | Medium-High |
| VEL | Ticket counts per sprint (grounded) | ● emerald dot | Medium |

Lead copy, prominent: **"Design metrics (DSC, Drift, Reuse, Correlation) derive from Figma, which is not
connected. Current values are seeded/simulated demo data — not real measurements. Treat weight-sensitivity
on these dimensions as directional only."** `[Fact]` — corroborated by the app's own intake copy: "Figma
(not connected) would fill the design metrics — simulate them for now" (`AgentModal`, line 858) and the
bulk-import note "design metrics are simulated (Figma not connected)" (line 719).

**Cross-marker on every result.** Each `ScopeResult` M-MAT carries a small "★ contains simulated inputs"
footnote because **0.40 of the composite weight (DSC 0.25 + REU 0.15) sits on simulated data** — and the
DRFinv term too. This is non-negotiable for a governance audience: do not let a reviewer ratify weights
believing the underlying numbers are real. `[Inference]`

### 3.2 Assumptions list

Bulleted, plain-language:
- "Weights are **placeholders**, not ratified — that is what you are here to test."
- "VEL is normalised as `min(100, velocity × 11)` — an assumed scale factor, not a measured ceiling."
- "Org and team M-MAT are **means of child indices**, not re-derived from pooled raw counts" (matches
  `buildRecords`, lines 145–148) — so org sensitivity reflects averaging, not a single big recompute.
- "Coverage metrics (RCV, TCV) are **binary per ticket** (0 or 100), then averaged — so they move in
  coarse steps." (see §4).

### 3.3 Dependencies

- "Results are scoped by the global filter bar (period/suite/type)."
- "Connecting Figma would replace simulated DSC/DRF/REU/CORR and could materially shift these results."

---

## 4. Construct-validity review (flag, do not redesign)

A short reviewer-facing note, also surfaced as a collapsible "Construct notes" disclosure in §3. Each
flag = *does the metric measure what it claims?*

1. **RCV is binary-then-averaged, coarse.** `researchComplete` (line 27) requires **all four** Track-1
   artifacts; a ticket with 3 of 4 scores the same 0 as a ticket with none (`M-RCV` per ticket is `100`
   or `0`, line 35). `[Fact]` (code). **Construct risk:** RCV measures *all-or-nothing completeness*, not
   *coverage depth* — it under-credits substantial-but-incomplete research and is insensitive at the
   margin. Flag for ratification: consider a graded 0–100 (fraction of required artifacts).

2. **`fullyCovered` (TCV) bundles heterogeneous gates.** `fullyCovered` (line 28) = research-complete
   **AND** (IA updated **OR** ≥1 journey) **AND** feasibility validated. `[Fact]` (code). **Construct
   risk:** an `OR` inside an `AND` means TCV can read "fully covered" with zero journeys *or* no IA work —
   the label "all mandatory track outputs" (DICT line 162) overstates what's enforced. Flag: confirm
   whether IA and journeys are both mandatory or genuinely interchangeable.

3. **"DS adoption" is not an explicit named metric.** The brief/governance vocabulary references DS
   adoption, but the closest proxies are DSC (compliance) and REU (reuse) — neither is named "adoption,"
   and they measure *conformance* and *reuse rate*, not breadth of teams/components adopting the system.
   `[Inference]`. **Construct risk:** a leadership claim about "adoption" would be silently backed by
   compliance — a construct substitution. Flag: either name the metric explicitly or stop using
   "adoption" language in reporting.

4. **CORR and CHN carry zero composite weight.** `M-CORR` (design–code correlation) and `M-CHN` (churn)
   appear in `DICT`/`BANDS`/cards but **are absent from `maturityFrom`** (line 29). `[Fact]` (code).
   **Construct risk:** the headline "UX Maturity" excludes the two metrics most tied to the workbench's
   stated purpose — reducing handoff churn (WHY M-CHN: "the direct, measurable cost this workbench is
   built to reduce," line 577). A composite that ignores churn may not be measuring *maturity* as the org
   defines value. Flag prominently — and note that the what-if panel **cannot test CORR/CHN sensitivity
   because they have no weight slot**; adding them would be a model change, not a what-if. `[Inference]`

5. **Binary VEL in per-ticket context.** `ticketMetrics` sets `M-VEL:1` per ticket (line 36), so velocity
   only means anything at roll-up. `[Fact]` (code). Minor; note that single-ticket maturity previews
   (AgentModal) effectively assume VEL=1.

> These are **flags for the SPM/governance ratification process**, not redesign proposals. The what-if
> panel's job is to make their consequences visible, not to fix the model.

---

## 5. Accessibility

All claims map to WCAG 2.2. Sources accessed 2026-06-24.

- **Native range inputs** give keyboard operation and the slider role for free. `[Fact]`
  (https://www.w3.org/WAI/ARIA/apg/patterns/slider/). Expected keys: Left/Down = −1 step (0.01),
  Right/Up = +1 step, Home = 0, End = 1, PageUp/PageDown = ±0.05. Maps to **SC 2.1.1 Keyboard (A)**.
- **Labels & values.** Each slider: `aria-labelledby` pointing at its visible "DSC — DS Compliance" label;
  `aria-valuemin=0`, `aria-valuemax=1`, `aria-valuenow=<weight>`, and **`aria-valuetext` = "0.25, 25% of
  composite"** because the bare decimal is not self-explanatory. `[Fact]` APG: set `aria-valuetext` when
  `aria-valuenow` "is not user-friendly" (same source). Maps to **SC 4.1.2 Name, Role, Value (A)**.
- **Focus order** follows DOM: six sliders top-to-bottom, then Budget meter (informational, not focusable),
  then Reset, then results. Tabs are a proper `role="tablist"` with arrow-key navigation. **SC 2.4.3 (A)**.
- **Non-color RAG cues (critical).** RAG must never be color-only. Each band chip carries a **text label
  (G/A/R or "Green/Amber/Red") and a shape/icon** (e.g. `CheckCircle2`/`MinusCircle`/`XCircle`, already in
  the codebase, line 181). Band-crossings use an **arrow glyph + words** ("crossed ↓ Amber→Red"), not red
  text alone. `[Fact]` **SC 1.4.1 Use of Color (A)** — info must not be conveyed by color alone
  (https://www.w3.org/TR/WCAG22/).
- **Non-text contrast.** Slider track, thumb, focus ring, and band chips need ≥ **3:1** against their
  background. `[Fact]` **SC 1.4.11 Non-text Contrast (AA)**
  (https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html). Note the existing `amber-500`/white
  and `slate-400` captions should be re-checked; small slate-400 text on white can fail **SC 1.4.3
  Contrast Minimum (AA)** at 4.5:1 (https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum) —
  flag for the engineer to verify with a contrast checker.
- **Target size.** Slider thumbs, stepper +/− buttons, tabs, and Reset must be **≥ 24×24 px** (or meet the
  spacing exception). `[Fact]` **SC 2.5.8 Target Size (Minimum) (AA)**
  (https://www.w3.org/TR/WCAG22/). Native range thumbs are often <24px — enlarge via CSS.
- **Live region.** The top summary strip ("Org 72 ▲+3 · 2 UXers cross down") is an
  `aria-live="polite"` region so screen-reader users hear the recompute outcome after they adjust a
  slider, without focus moving. `[Inference]` (supports SC 4.1.3 Status Messages, AA). Debounce
  announcements (~300ms) so dragging doesn't flood the SR.
- **Reduced motion.** Band-crossing accent should not rely on animation; honor `prefers-reduced-motion`.
  `[Inference]`.

---

## 6. States

| State | Trigger | Presentation & copy |
|---|---|---|
| **Default** | Panel opened, weights = `W` | Sliders at ratified defaults; Budget `1.00 / 1.00 ✓` (emerald); every Delta = `0`; Reset disabled. Summary: *"At ratified weights: Org {M-MAT}. Adjust a slider to explore."* |
| **Mid-adjustment** | A slider is being dragged, budget = 1.00 | Live recompute; Deltas and band chips update; touched slider thumb shows focus ring; band-crossings surface to top. Live region announces (debounced). |
| **Weights ≠ 1.00** | Sum drifts off 1.0 | Budget bar turns **amber** with text *"Budget {sum} / 1.00 — add/remove {Δ} to total 1.00."* Results still recompute and display, but each M-MAT carries an amber **"unnormalised"** pill and the summary reads *"Showing unnormalised result — totals must reach 1.00 before comparing to default."* Optional explicit `[Normalise to 1.00]` button appears. **Never auto-correct.** `[Inference]` (Nielsen #5 error prevention + #1 visibility; #3 keeps the user in control). |
| **Invalid threshold** (RAG tab) | green/amber ordered wrong for direction | Inline `AlertTriangle` on that metric: *"Green cutoff must be ≥ amber for an upward metric."* That metric's recompute freezes; others continue. |
| **Empty scope** | Filter bar yields no tickets (mirror `Empty`, line 201) | Reuse `<Empty/>`: *"No data in the current filter scope."* Sliders remain visible but disabled with caption *"Adjust filters to load tickets to analyse."* `[Inference]` (no dead-end; recovery path stated — Nielsen #1/#9). |
| **All-simulated warning** | Always, when DSC/REU/DRF in scope | Persistent amber strip atop results: *"This result rests on simulated Figma data (≈40% of composite weight). Directional only."* |

---

## 7. Copy deck (verbatim, ready to paste)

- View card title / subtitle: **"What-If"** / *"Test weight & threshold sensitivity — safely."*
- Panel caption: *"Exploratory recompute only — your stored metrics never change."*
- Budget OK: *"Budget 1.00 / 1.00 — ready to compare."*
- Budget off: *"Budget {sum} / 1.00 — adjust by {Δ} to total 1.00."*
- Reset tooltip: *"Restore the v1.0 placeholder weights (0.25 / 0.20 / 0.15 / 0.15 / 0.15 / 0.10)."*
- Figma caveat (lead): *"Design metrics (DS compliance, drift, reuse, correlation) come from Figma, which
  is not connected. Values shown are seeded demo data, not real measurements — treat sensitivity on these
  as directional only."*
- Band-crossing chip: *"crossed ↓ Amber → Red"* / *"crossed ↑ Red → Amber"*
- Summary strip: *"At these weights: Org {M-MAT} ({±Δ} vs default) · {n} UXers cross down · {m} suites cross."*

---

## 8. Open questions / validation plan

1. `[Hypothesis]` Does the **budget meter** read as a task or as an error? → 5-user moderated think-aloud
   with governance reviewers. Switch to optional one-click normalise if it reads as blame.
2. `[Hypothesis]` Is the **band-crossing "sort to top"** the right default, or do reviewers want a stable
   roster order? → A/B in the same test.
3. **SPM/governance decision (escalation):** Should the RAG-threshold tab ship in Phase 1, or is weight
   sensitivity sufficient and thresholds a Phase 2 add? Threshold what-ifs widen scope and testing.
4. **SPM/governance decision (escalation):** The construct-validity flags (§4) — especially **CORR/CHN
   carrying zero weight** and **"DS adoption" not being a named metric** — are product/model judgments
   above UX's authority. Recommend a ratification working session; UX has flagged, not resolved.
5. Confirm there is no requirement to *persist or share* a what-if scenario. If sharing is wanted later,
   a URL-encoded weight set (no data) would preserve the determinism boundary. `[Inference]`

---

## 9. Confidence

**Confidence: Medium-High** on IA, interaction model, and accessibility (grounded in the existing
codebase and cited WCAG 2.2 / APG / NN-Group standards). **Medium** on the budget-vs-renormalise default
and band-crossing sort order — both are reasoned bets flagged for usability validation (§8). **High** that
the determinism boundary is honored by the parallel-recompute design. The largest external dependency is
the **simulated Figma data**, which caps the analytical value of any weight-sensitivity finding until
Figma is connected — this is surfaced, not hidden.

Key assumptions: the engine functions referenced (`maturityFrom`, `aggregate`, `buildRecords`, `ragFor`)
remain stable; the global filter bar is the intended scoping mechanism; "ratified default" in the brief
means the v1.0 placeholder `W`, which the panel must label honestly as unratified.

---

**Sources**
- Nielsen, 10 Usability Heuristics — https://www.nngroup.com/articles/ten-usability-heuristics/ (accessed 2026-06-24)
- W3C ARIA APG, Slider Pattern — https://www.w3.org/WAI/ARIA/apg/patterns/slider/ (accessed 2026-06-24)
- WCAG 2.2 — https://www.w3.org/TR/WCAG22/ (accessed 2026-06-24)
- Understanding SC 1.4.11 Non-text Contrast — https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html (accessed 2026-06-24)
- Understanding SC 1.4.3 Contrast (Minimum) — https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum (accessed 2026-06-24)

**PENDING ORCHESTRATOR VERIFICATION**
