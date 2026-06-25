# Phase 2 — Stakeholder / Governance Demo Polish Audit

**Workstream:** Track 5 · Phase 2 · W5 ("polish the demo")
**Owner:** UXD (Senior UX / Product Designer)
**Target reader:** Frontend engineer implementing the punch-list, into `src/Track5Unified.tsx`
**Audience the app must impress:** UX leadership + UX-governance reviewers
**Date:** 2026-06-24
**Status:** DRAFT — **PENDING ORCHESTRATOR VERIFICATION**

---

## How to read this

- **Scope is presentation, flow, accessibility, labeling, copy only.** The metric model (weights,
  RAG bands, formulas, roll-up) is FROZEN; no finding below changes a metric value, threshold, or
  formula. Where a number is *misleading as presented*, the fix is labeling/copy, never the math.
- **Priority:** **P0** = blocks a credible demo or is an outright a11y (WCAG 2.2 AA) violation ·
  **P1** = notable, fix before the demo if time allows · **P2** = nice-to-have / post-demo.
- **Evidence labels:** `[Fact]` (code line or cited standard), `[Inference]` (reasoned), `[Hypothesis]`
  (needs runtime/usability confirmation).
- The **What-If** view was accessibility-reviewed in `docs/whatif-panel-spec.md`; only *new /
  integration* issues are raised here, not a re-audit.
- Line numbers reference `src/Track5Unified.tsx` as read 2026-06-24.

**Standards cited (all accessed 2026-06-24):**
Nielsen 10 Usability Heuristics — https://www.nngroup.com/articles/ten-usability-heuristics/ ·
WCAG 2.2 — https://www.w3.org/TR/WCAG22/ ·
1.4.3 Contrast (Minimum) — https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html ·
1.4.11 Non-text Contrast — https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html ·
2.4.3 Focus Order — https://www.w3.org/WAI/WCAG22/Understanding/focus-order.html ·
2.4.7 Focus Visible — https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html ·
2.4.11 Focus Not Obscured — https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum ·
4.1.2 Name, Role, Value — https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html ·
4.1.3 Status Messages — https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html ·
1.1.1 Non-text Content — https://www.w3.org/WAI/WCAG22/Understanding/non-text-content.html ·
3.3.2 Labels or Instructions — https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions.html

---

## CROSS-CUTTING (affects most/all surfaces)

| # | Priority | Location | Issue | Heuristic / WCAG SC | Recommended fix |
|---|---|---|---|---|---|
| X1 | **P0** | All chart instances (recharts): Individual L366, Team L398/403, Org L431, Metric L807, Member L863 | The recharts SVGs render with **no accessible name and no text alternative**. A screen-reader user gets nothing; a keyboard user cannot reach any data point. The whole "trend / comparison" story is invisible non-visually. | **1.1.1 Non-text Content (A)**; **4.1.2 (A)** | Wrap each `ResponsiveContainer` in a `<figure role="img" aria-label="…">` with a one-line summary (e.g. "Maturity trend S08–S12: 61, 64, 66, 70, 72"), OR render a visually-hidden data table adjacent. Add `<title>`/`<desc>` to the SVG. The data already exists in `trend`/`compData` — build the label string from it. |
| X2 | **P0** | RAG color is the **sole** signal in many surfaces: `MetricCard` value+bar (L210-211), `Mini` (L220), Org team list % (L432), bulk preview % (L1095), `Delta` arrows rely on tint, Team bar `Cell` fills (L398). | Status is conveyed by red/amber/green **alone** in most KPI displays. The `MetricCard` number and progress bar carry no band word/icon; `Mini` is color-only. Governance reviewers print/screenshot these and colorblind reviewers (≈8% of men) cannot read band state. | **1.4.1 Use of Color (A)** | Add a non-color band cue everywhere a value is RAG-tinted: reuse the existing `BandChip` / `BandIcon` pattern (already built, L487-496) on `MetricCard` and `Mini`, or append a "(Green/Amber/Red)" text token. Charts: the `Cell` colors need an in-chart label or legend keyed by band, not hue only. |
| X3 | **P0** | Visible focus indicator across all custom controls — `MetricCard` button (L208), `Action` (L349), view-selector cards (L330-331), ticket rows (L370), modal close `X` (L896), `AddDropdown` (L877). | Most interactive elements set hover styles but **no `focus-visible` style**; several use `focus:outline-none` on inputs (FilterBar L298, all modal inputs) without a replacement ring. Keyboard reviewers lose track of focus. `[Hypothesis] — confirm at runtime` whether the browser default ring survives (Tailwind preflight often removes it). | **2.4.7 Focus Visible (AA)** | Add a global `focus-visible:ring-2 ring-indigo-500 ring-offset-1` to interactive classes; never `focus:outline-none` without a visible substitute. |
| X4 | **P1** | `text-slate-400` micro-copy used pervasively on white/`slate-50`: card sublabels (L218, L315), `unitFor` spans (L210), Section titles `text-slate-400` (L217), filter labels (L300), step labels (L1205). | `slate-400` (#94a3b8) on white is ~**2.6:1** — **below 4.5:1** for normal text. Section headers, units, and many captions fail. `[Fact]` contrast math; `[Hypothesis] — confirm at runtime` exact pairs. | **1.4.3 Contrast Minimum (AA)** | Darken body/caption text to `slate-500` (#64748b ≈ 4.6:1) or `slate-600` for anything < 18px. Keep `slate-400` only for true decoration. |
| X5 | **P1** | Modals: `AgentModal` (L1197), `BulkModal` (L1053), `ModalShell` for Help/Docs (L890). | No **focus trap**, no **focus-return** to the trigger on close, no **Escape-to-close** wired (only backdrop click + the `X`). Keyboard/SR users can tab out of the modal to the page behind it; on close, focus is lost to `<body>`. | **2.4.3 Focus Order (A)**; Nielsen #3 User control & freedom | Add `role="dialog" aria-modal="true" aria-labelledby` to each modal; trap Tab within; bind `Escape`; restore focus to the opener on close. (The What-If spec already prescribes the tablist pattern; apply the same rigor to these dialogs.) |
| X6 | **P1** | Async status messages: AI rewrite (Org L419/L428), JIRA fetch (Agent L1131-1156, Bulk L1029-1044). | Loading/success/error text changes are **visual only** — no `aria-live`. SR users don't hear "Writing…", "timed out", or "fetched". The What-If panel correctly uses a polite live region (L584); these older flows do not. | **4.1.3 Status Messages (AA)** | Wrap each transient status (`fetchMsg`, `msg`, the AI button's "Writing over the numbers…") in an `aria-live="polite"` region. |
| X7 | **P2** | Breadcrumb bar (L264-270) | Not marked as a navigation landmark; the trail is a row of buttons with no `aria-label="Breadcrumb"` and no `aria-current="page"` on the active crumb. | **4.1.2 (A)**; Nielsen #1 Visibility | Wrap in `<nav aria-label="Breadcrumb">`; set `aria-current="page"` on the last crumb. |

---

## LANDING

| # | Priority | Location | Issue | Heuristic / WCAG SC | Recommended fix |
|---|---|---|---|---|---|
| L1 | **P1** | "Compare periods" quick action (L337, L342) | Clicking toggles a panel that appears **below the fold, far down the page, with no scroll or status cue**. The button doesn't indicate pressed state. A reviewer clicks and appears to get no response. | Nielsen #1 Visibility of system status | Make it a toggle with `aria-pressed`; on open, scroll the compare panel into view or move it directly under the quick-actions row. |
| L2 | **P1** | Compare panel hard-codes `PREV → CUR` (L343) regardless of the period filter | When the period filter is set to a single sprint, "Compare periods" still shows the global S11→S12, contradicting the active filter. Confusing for a governance reviewer who set a scope. | Nielsen #2 Match between system & real world; #4 Consistency | Either disable Compare when a single period is filtered, or label it explicitly "Latest two sprints (ignores period filter)" so the scope is honest. |
| L3 | **P1** | "Export report" → `download("track5-report.json", …recs)` (L336) | Exports raw nested JSON of the internal `recs` object — not a leadership-readable artifact, and it silently dumps the *scoped* records with no indication of scope or that design metrics are simulated. A governance reviewer opening it sees unlabeled internals. | Nielsen #2; trust/narrative | Label the download as a data export (vs. the human-readable "Leadership summary"), and stamp the scope + simulated-data caveat into the file header. `[Inference]` |
| L4 | **P2** | View-selector cards (L330) and metric cards (L325) are `<button>`s with icon + text — good — but the four metric cards open "metric detail" with no hint they're clickable beyond hover. | Affordance is hover-only; on touch/keyboard the clickability of a KPI tile isn't signalled. | Nielsen #6 Recognition rather than recall | Add a subtle persistent affordance (chevron or "View" on focus) or `aria-label="Open {metric} detail"`. |
| L5 | **P2** | Saved-tickets / Reset strip (L317-321) | "Reset" permanently clears all user-added tickets with **no confirmation**. Destructive and irreversible (calls `clearAdded`). In a live demo an accidental click wipes the reviewer's added data. | Nielsen #5 Error prevention; #3 | Add a confirm step ("Remove N added tickets? This can't be undone.") or an undo toast. |

---

## INDIVIDUAL / TEAM / ORGANISATION

| # | Priority | Location | Issue | Heuristic / WCAG SC | Recommended fix |
|---|---|---|---|---|---|
| O1 | **P0** | Org "ROI NARRATIVE (directional)" (L425, `Roi` L438) | Four bold figures — **↓49% churn, 78% DS gaps early, 410h saved, ↓61% handoff rework** — are presented as headline outcomes but are **hard-coded constants unconnected to any data or formula**. To a governance audience this reads as a measured result. The only caveat is the parenthetical word "(directional)", which is far too weak for fabricated numbers in a leadership view. **This is the single biggest trust risk in the demo.** | Nielsen #1 Visibility (honesty of status); UX-writing/narrative integrity | Keep the model frozen, but **relabel as illustrative/target figures, not measured**: e.g. section heading "ILLUSTRATIVE ROI (not yet measured — sample targets)" plus a one-line caveat matching the What-If panel's simulated-data honesty. Do not present unsourced numbers to governance without a provenance label. **Owner decision needed — see escalation.** |
| O2 | **P0** | "Rewrite with AI" button label = **"Writing over the numbers…"** while loading (L428); the static narrative sits in the EXECUTIVE SUMMARY card. | The loading copy literally says the AI is *writing over the numbers* — the exact opposite of the determinism story this workbench sells to governance ("AI drafts, people approve; numbers come from a fixed engine"). It undermines trust at the worst moment. `[Fact]` L428; contradicts Docs determinism principle L968. | Nielsen #2 Match real world; narrative integrity | Change loading copy to "Drafting summary (numbers unchanged)…" and add a persistent caption under the summary: "AI narrates the fixed figures; it never alters a metric." The system prompt already enforces this (L419) — surface it. |
| O3 | **P1** | Org exec summary + Insights both assert **"research coverage is the weakest dimension"** / **"Junior UXers are the primary maturity gap"** (L309, L418, L449) as fixed strings | These narrative claims are **hard-coded**, not derived from the scoped data. Under a filter (e.g. a single senior-heavy suite) the prose can directly contradict the visible metric cards. Governance will notice the mismatch. | Nielsen #2; #4 Consistency | Either derive the "weakest dimension" sentence from the scoped `recs` (presentation logic, not model change), or scope the prose to "(org-wide, all periods)" so it can't contradict a filtered view. `[Inference]` |
| O4 | **P1** | Governance flags `Govern` (L429, L439) | Pass/fail chips use emerald/amber + a check/triangle icon (good, non-color cue present), but the **amber "not met" state uses a warning triangle that reads identically to a true error**, and there's no statement of the actual value vs. threshold. | Nielsen #1; #9 Help recognize/diagnose | Show the measured value beside the target ("DS compliance 71% vs ≥80% target — not met"). Confirms the flag and pre-empts "says fail but why?". |
| O5 | **P1** | Team "High / Low" callout (L399) uses leading glyphs `▲`/`▼` plus emerald/rose text | The ▲/▼ characters are decorative text that screen readers may announce as "black up-pointing triangle"; combined with color-only emphasis. | 1.4.1 Use of Color (A); 1.1.1 | Replace with words "Highest:" / "Lowest:" and keep the icon `aria-hidden`. |
| O6 | **P1** | Individual & Team member/UXer selector `<select>` (L362, L395) vs. the breadcrumb | Switching the UXer/suite via the in-page `<select>` does **not** update the breadcrumb label (still shows the entry value or generic "Individual"). Drill-state and crumb diverge — the reviewer loses "where am I". | Nielsen #1 Visibility; IA/flow | On select change, update the crumb label (or push a new crumb). At minimum show the current entity name as a page H1 so it's never ambiguous. `[Inference]` |
| O7 | **P2** | Org/Team `<select>` (L395) options render `{x}` with no `value` attr and no visible label association | Native selects are labeled only by adjacent `Who` text, not programmatically. | 4.1.2 (A); 3.3.2 Labels or Instructions (A) | Add `aria-label="Select suite"` / `"Select UXer"`. |
| O8 | **P2** | Hotspots list (L434) and Insights alerts (L443) | "X · metric in red" is the only phrasing; relies on the reader knowing "red = bad". For an exec skim it's terse. | Nielsen #2 | Expand to "{metric} below threshold (red band)" — keeps the band word, adds meaning. |

---

## INSIGHTS

| # | Priority | Location | Issue | Heuristic / WCAG SC | Recommended fix |
|---|---|---|---|---|---|
| I1 | **P1** | Header "AI-generated insights, alerts & recommendations" (L446) | The recommendations, recurring gaps, training needs and DS-weaknesses are **static hard-coded lists** (`GAPS`, `TRAINING`, `DSW`, L172-174) labelled "AI-generated". Alerts *are* data-derived (L443) but sit beside fabricated content under one "AI-generated" banner. For a governance audience this conflates real signal with canned copy. | Nielsen #1 honesty; narrative integrity | Separate "Live alerts (from your data)" from "Reference patterns (illustrative)". Drop "AI-generated" where the content is a static dictionary. **Owner/governance decision — see escalation.** |
| I2 | **P2** | Recurring-gaps bars (L451) width = `freq/41*100%` | Bar length encodes frequency but there's no axis or "out of N" anchor; `41` is a magic max. The numeric is shown (good), but the bar alone is ambiguous. | Nielsen #2 | Add a unit/anchor ("mentions") and ensure the number, not just the bar, carries the value (it does — keep it). |
| I3 | **P2** | `Card` tone classes built by string concat `"text-"+tone+"-500"` (L459) | Tailwind JIT may purge dynamically-built class names; the tone color could silently drop at build. `[Hypothesis] — confirm at runtime` that icons render colored. | Consistency / build robustness | Map tone → full static class strings instead of concatenation. |

---

## DETAIL PAGES (Metric / Ticket / Member)

| # | Priority | Location | Issue | Heuristic / WCAG SC | Recommended fix |
|---|---|---|---|---|---|
| D1 | **P0** | Ticket evidence links (L829-830): `href={ev.research_link}` with `target="_blank"` | User-supplied URLs from agent/bulk intake are rendered as live links with **no scheme validation**; a `javascript:` or malformed value is a demo/security hazard, and `break-all` raw URLs are unreadable. Also `target="_blank"` without context note. | Nielsen #5 Error prevention; 2.4.4 (link purpose) | Validate/normalize URL scheme on intake (http/https only); render link text as "Research doc ↗" / "Figma file ↗" with the raw URL in a `title`, not as the visible label. |
| D2 | **P1** | Ticket "AI NOTES / RECOMMENDATIONS" (L836, note built L818) | Card titled "AI" but the text is a **deterministic template** from flags. Same conflation as O2/I1 — labels rule-based output as AI to a governance audience. | Narrative integrity; Nielsen #2 | Retitle "Automated review notes (rule-based)" or similar. The honesty matters more here than the "AI" framing. |
| D3 | **P1** | Metric detail benchmark line (L805): "Benchmark: ≥ 75% · GREEN" | The band word is present (good) but RAG color on the value (L805) + the `.toUpperCase()` band word is the only state cue; for M-MAT especially, no caveat that ~40% of the composite is simulated Figma data — unlike the What-If panel which is scrupulous about this. | 1.4.1 (A); narrative integrity | For M-MAT and the simulated metrics (DSC/DRF/REU/CORR), add the same "contains simulated inputs" footnote used in What-If (`SIMULATED_IDS`, L478). Consistency of the caveat across views is a governance must. |
| D4 | **P1** | Ticket `MetricCard`s (L822) have `onClick={()=>{}}` | KPI tiles look identical to the clickable ones elsewhere but are dead no-ops here. A reviewer clicks expecting drill-down; nothing happens. | Nielsen #1; #4 Consistency | Render these as non-interactive `<div>`s (not `<button>`) on the ticket page so they don't signal false affordance. |
| D5 | **P2** | Member "% of suite volume" bar (L864) | Contribution % can exceed expectations / shows a bar with no label of what 100% means; fine but `Math.round(contrib/suiteTickets*100)` with no guard if a single member = whole suite. Minor clarity. | Nielsen #2 | Add "of N suite tickets" inline (partly present); low priority. |
| D6 | **P2** | Metric/Member/Ticket pages have no page-level H1 / heading hierarchy | `Who` renders a styled `<div>`, not a heading; pages have no `<h1>`. SR users can't navigate by heading. | 1.3.1 Info & Relationships (A); 2.4.6 Headings | Promote the per-page title (`Who` name) to a real heading element. |

---

## MODALS (Agent intake / Bulk add / Help / Documentation)

| # | Priority | Location | Issue | Heuristic / WCAG SC | Recommended fix |
|---|---|---|---|---|---|
| M1 | **P0** | All four modals (see X5) | No `aria-modal`, no focus trap, no Escape, no focus-return. (Cross-cutting X5; restated as P0 because the **Agent intake wizard is the demo's centerpiece** — a governance reviewer will be walked through it live.) | 2.4.3 (A); Nielsen #3 | As X5. Prioritize the AgentModal. |
| M2 | **P1** | Agent wizard `Tg` Yes/No toggles (L1191), step toggles | Implemented as two `<button>`s with selected state shown by **color fill only** (+ a check icon on the selected one). The unselected/selected distinction for "No" relies on indigo vs white. Also not grouped as a radiogroup, so SR users don't hear "1 of 2". | 1.4.1 (A); 4.1.2 (A); 3.3.2 | Use `role="radiogroup"` + `aria-checked`, or native radios styled as buttons; ensure selected state has a non-color cue on both options. |
| M3 | **P1** | Agent wizard step indicator (L1205-1206) | "Step 3 of 7" + a progress bar is good (Nielsen #1), but there's **no way to jump back to a specific step** except sequential Back, and validation errors (L1248) appear only at the bottom with no focus move — a reviewer may not see why "Next" did nothing. | Nielsen #1; 3.3.1 Error Identification (A) | Move focus to the error on validation fail and/or announce via `aria-live`; consider clickable completed steps. |
| M4 | **P1** | Agent "Auto-fetch" + "Simulate full fetch" (L1216-1217) | The two buttons sit together; "Simulate full fetch" fabricates Track 1–4 data and is **visually equal weight** to the real JIRA fetch. In a governance demo, simulated data must be unmistakable. The success message does say "(demo data)" (L1168) but the resulting metrics then flow into real roll-ups with no persistent "simulated" marker on the ticket. | Narrative integrity; Nielsen #1 | Tag tickets created via Simulate with a persistent "simulated inputs" badge on the ticket detail and in lists, mirroring What-If's `SIMULATED` provenance pills. |
| M5 | **P1** | Bulk JIRA fetch (L1029) and Agent fetch (L1131) error/loading | Status text updates but (a) not announced (X6), and (b) the "Querying JIRA…" message can persist with no spinner association; the 30s/25s timeouts are long with only text feedback. | 4.1.3 (AA); Nielsen #1 | `aria-live` on the status; associate the spinner; consider a shorter perceived-wait affordance. |
| M6 | **P2** | Bulk modal tabs (L1062-1064) and Agent mode buttons (L1221) | Tab-like controls built from plain buttons without `role="tab"`/`tablist` (unlike What-If which does it correctly, L575). Inconsistent a11y pattern across the app. | 4.1.2 (A); #4 Consistency | Apply the same `role="tablist"` pattern used in What-If. |
| M7 | **P2** | Documentation modal jump-links (L959, L964) | `scrollIntoView` within an overflow modal; pill "tabs" are buttons with no current-state indication, and smooth-scroll ignores `prefers-reduced-motion`. | 2.4.3; 2.3.3 Animation from Interactions (AAA, optional) | Indicate active section; gate smooth behavior on reduced-motion. |
| M8 | **P2** | Documentation RAG bands use emoji 🟢🟡🔴 (L987) | Emoji as the band indicator: SR announcement varies by platform, and emoji can fail contrast/rendering in a projected demo. | 1.4.1 (A) — partial (text is present); robustness | Pair with the band word ("Green ≥80") which is already there; consider replacing emoji with the `BandIcon` component for consistency. |

---

## WHAT-IF (integration / new issues only — not a re-audit)

| # | Priority | Location | Issue | Heuristic / WCAG SC | Recommended fix |
|---|---|---|---|---|---|
| W1 | **P1** | WhatIf reads `weights.velK` (L597, L701) but `velK` is **never initialized** in the weights state (`{...ENGINE_W}`, L500) | If `ENGINE_W` does not carry `velK`, the VEL contribution readout and the assumption-list factor render `undefined`/`NaN` in a governance-facing panel. `[Hypothesis] — confirm at runtime` whether `ENGINE_W.velK` exists. | Nielsen #1; correctness of display | Confirm `velK` is in `ENGINE_W`; if not, source it from the engine's normalization constant and display it, never `undefined`. (Display fix only — not a model change.) |
| W2 | **P1** | What-If is reachable from landing card (L331), Org (L424), Metric M-MAT (L802) — good — **but the global FilterBar still shows the `cat` (category) filter** (L302) which has no effect in What-If | The category filter is inert on What-If (and on several views), yet stays visibly enabled — a reviewer may set it expecting a change. Filter-scope clarity. | Nielsen #1; #4 Consistency | Either make `cat` visibly disabled/hidden on views it doesn't affect, or show "filters in effect" chips per view so scope is unambiguous. |
| W3 | **P2** | What-If summary strip (L581) is visible text; the polite live region (L584) duplicates it — correct — but the strip itself isn't a heading/landmark, so SR users meet the same text twice with no structure | Minor; potential double-announcement. | 4.1.3 (AA) | Mark the visible strip `aria-hidden="true"` since the live region carries it to SRs, or vice-versa. |
| W4 | **P2** | Native range `2.5.7 Dragging Movements` | Sliders are native `<input type=range>`, which are keyboard-operable and clickable on the track, so they satisfy the single-pointer alternative. `[Fact]` native range. Noting only to confirm no custom drag handler was added. | 2.5.7 Dragging Movements (AA) — **likely PASS** | No action beyond confirming no custom pointer-drag wrapper exists. |

---

## Top 8 fixes for the demo (do these first)

1. **O1 — Relabel the ROI narrative figures as illustrative/target, not measured** (P0). Fabricated
   "↓49% churn / 410h saved" presented to governance as results is the biggest credibility risk.
   *(Needs an owner decision — see escalation.)*
2. **O2 — Fix the "Writing over the numbers…" AI loading copy** (P0). It directly contradicts the
   determinism story the workbench is built to sell.
3. **X1 — Give every chart an accessible name / text summary** (P0). All trend & comparison charts
   are currently invisible to screen readers — a hard WCAG 1.1.1 fail.
4. **X2 — Add a non-color band cue (chip/word/icon) everywhere RAG color is the only signal** (P0).
   Reuse the existing `BandChip`/`BandIcon`. WCAG 1.4.1 fail across most KPI surfaces.
5. **M1/X5 — Make the AgentModal a proper dialog: focus trap, Escape, focus-return, `aria-modal`**
   (P0). It's the live-demo centerpiece and currently leaks keyboard focus.
6. **X3 — Add visible focus indicators to all custom buttons/cards/inputs** (P0). Keyboard reviewers
   currently can't see where they are.
7. **D1 — Validate/normalize user-supplied evidence URLs and humanize link text** (P0). Live
   `target="_blank"` on unvalidated URLs is a demo hazard.
8. **O3/I1 — Scope or relabel the hard-coded narrative claims** ("research is weakest dimension",
   "AI-generated insights") so filtered views can't contradict the prose, and canned content isn't
   sold as live AI (P1, but cheap and high-trust-impact).

---

## Items that need an OWNER / GOVERNANCE decision (not a pure engineering fix)

- **O1 (ROI figures)** and **I1 ("AI-generated" static insights)**: deciding *how* to label fabricated
  vs. measured vs. illustrative content is a product/narrative-integrity call for the SPM/governance,
  not something UX should silently reword. UX recommends an honest provenance label on all
  non-measured figures (consistent with the What-If panel's existing simulated-data discipline); the
  exact wording and what is shown to leadership is the owner's call.
- **M4 (simulated-ticket badging)**: whether simulated-intake tickets should be visually quarantined
  from real ones in roll-ups is a governance/data-trust decision.

---

## Confidence

**Medium-High** on the a11y findings (grounded in the JSX and cited WCAG 2.2 AA criteria) and on the
narrative-integrity findings (the hard-coded constants and contradictory copy are visible in source).
**Medium** on the exact contrast failures (X4) and the `velK`/Tailwind-purge items (W1, I3), which are
flagged `[Hypothesis] — confirm at runtime`. The model-frozen constraint was respected throughout: no
finding alters a weight, band, formula, or roll-up — only how results are presented, labeled, and made
operable.

**PENDING ORCHESTRATOR VERIFICATION**
