# Benchmarking: How Industry Measures UX / Design / Design-System Maturity

**Workstream:** W1, Phase 1 — Track 5 (Design Metric Reporting)
**Author:** Competitive Intelligence Analyst (CIA)
**Date:** 2026-06-24
**Purpose:** Ground the redesign of the deterministic **M-MAT** "UX Maturity" composite by
benchmarking recognized, real-world frameworks. Input to the weight recommendation in the
sensitivity analysis.

**Evidence discipline:** every non-trivial claim is labeled `[Fact]` (with source + access
date), `[Inference]` (reasoning stated), or `[Hypothesis]` (validation path stated). Where
evidence is thin, it is flagged. All sources accessed **2026-06-24**.

---

## 0. The composite under review

```
M-MAT = 0.25·DSC + 0.20·RCV + 0.15·TCV + 0.15·REU + 0.15·(100−DRF) + 0.10·VELnorm
```
DSC = design-system compliance %; RCV = research coverage %; TCV = ticket coverage %;
REU = component reuse %; DRF = design drift % (entered as 100−DRF); VEL = velocity (normalized).
**CORR** (design–code correlation) and **CHN** (churn) currently carry **zero weight**.
Weights are unratified placeholders.

---

## 1. Frameworks surveyed

| # | Framework | Type | What it scores | Banding |
|---|-----------|------|----------------|---------|
| 1 | NN/G UX Maturity Model | Organizational UX maturity | 4 factors → 6 stages | 6 stages, point-scored |
| 2 | NN/G Four Factors | Dimension definition for #1 | Strategy, Culture, Process, Outcomes | — |
| 3 | Sparkbox Design Systems Survey | Industry survey (practice norms) | Adoption, support, governance, metrics tracked | — |
| 4 | Zeroheight Design Systems Report | Industry survey (practice norms) | Tokens, adoption, teams, measurement | — |
| 5 | Knapsack adoption insights | Industry survey (practice norms) | Adoption measurement methods | — |
| 6 | designsystems.one Maturity Model | DS maturity ladder | 5 stages across dimensions | 5 bands |
| 7 | USWDS Maturity Model | Gov DS adoption ladder | 3 progressive levels | 3 levels, no scoring |
| 8 | Practitioner metric collections (thedesignsystem.guide, Netguru) | DS metric taxonomies | 5–7 metric categories | mostly none |

---

## 2. Findings per source

### 2.1 NN/G UX Maturity Model — the dominant organizational reference

- `[Fact]` NN/G defines **six stages**: Absent → Limited → Emergent → Structured → Integrated →
  User-Driven. (nngroup.com/articles/ux-maturity-model/, accessed 2026-06-24)
- `[Fact]` Maturity is assessed across **four factors: Strategy, Culture, Process, Outcomes** —
  *not* design-system compliance or design-code parity, neither of which is mentioned as a
  maturity criterion. (nngroup.com/articles/factors-ux-maturity/ and /ux-maturity-model/,
  accessed 2026-06-24)
- `[Fact]` The four factors "reinforce and enable each other"; no single factor is formally
  weighted, but NN/G states **"certain factors may carry more weight than others"** depending on
  org type (Strategy in hierarchical firms, Process in startups).
  (nngroup.com/articles/factors-ux-maturity/, accessed 2026-06-24)
- `[Fact]` **Research/discovery is foundational, not supplementary.** Within Process, higher
  maturity uses "a variety of design and research methods" with "discovery research a
  prerequisite for most projects"; Strategy holds that "good research" should "drive projects."
  (nngroup.com/articles/factors-ux-maturity/, accessed 2026-06-24)
- `[Fact]` NN/G operationalizes this as a **13-question quiz, point-totaled into stage bands**;
  e.g. **Stage 3 = score 20–32**. From 5,371 responses, ~half landed in Stage 3 and 28% in
  Stage 4. (nngroup.com/articles/state-ux-maturity-quiz/, accessed 2026-06-24)
- `[Inference]` NN/G is the closest analogue to a "maturity headline." It treats maturity as
  **organizational capability (strategy/culture/process/outcomes)**, where research is a
  first-class input and DS compliance is *absent* as a dimension. This is a strong signal that a
  maturity headline weighted 25% on DS compliance is **inverting** the canonical model — DS
  compliance is a *delivery-hygiene* signal, not a maturity factor in the dominant reference.

### 2.2 Design-system maturity ladders (designsystems.one, USWDS)

- `[Fact]` designsystems.one uses **five sequential bands** (Ad hoc → Managed → Defined →
  Optimized → Adaptive) with capability thresholds quoted at **30 / 47 / 64 / 81 / 98%**, and
  explicitly notes "Most real systems live at different stages per dimension (tokens at Defined,
  components at Managed)." (designsystems.one/foundations/maturity-model, accessed 2026-06-24)
- `[Fact]` It states **"Adoption matters more than installation"** — adoption is *a* signal, not
  the sole driver; design-code parity is woven *through* stages ("Token round-trip Figma ↔ code
  automated" at Optimized), i.e. parity is a **capability milestone**, not a separate score.
  (same source, accessed 2026-06-24)
- `[Fact]` USWDS uses **three progressive levels** — (1) integrate design principles, (2) follow
  UX guidance, (3) use USWDS code — with **no point/percentage/RAG scoring**, and explicitly
  positions **principles before code**: "using the design system is about integrating the …
  Design Principles." (designsystem.digital.gov/maturity-model/, accessed 2026-06-24)
- `[Inference]` Both DS-specific maturity models put **code/compliance last in the progression
  and principles/governance first**. This reinforces 2.1: even within *design-system* maturity,
  compliance % is a late-stage capability indicator, not the heaviest dimension.

### 2.3 Industry surveys — what teams actually track (Sparkbox, Zeroheight, Knapsack)

- `[Fact]` Sparkbox: **adoption is the #1 challenge/priority** (36% top challenge, 34% top
  priority), yet **only ~16% of teams track metrics at all**; among trackers the top areas are
  **usage, adoption, accessibility**. (designsystemssurvey.sparkbox.com/2022/, accessed
  2026-06-24)
- `[Fact]` Zeroheight 2025: **design tokens jumped 56% → 84% (2024→2025)**; dedicated DS teams
  72% → 79%; measurement and feedback loops increasingly drive "trusted" systems; **leadership
  mandate** correlates with well-adopted systems. (zeroheight.com/blog/design-systems-report-2025-an-overview/
  and search summary, accessed 2026-06-24)
- `[Fact]` Knapsack: adoption is measured chiefly via **code analysis (34.7%)**, user surveys
  (28.6%), design-tool tracking (26.5%); ~6% don't measure at all. Ethos: *"I'd rather have
  everyone using the same imperfect button than a perfect button no one uses"* — **adoption is
  the dominant operational metric**. (knapsack.cloud/blog/design-system-adoption-insights,
  accessed 2026-06-24)
- `[Inference]` The surveys agree on the *operational* level: **adoption/usage is the headline DS
  metric teams care about**, measured primarily from the **codebase**. Note the distinction —
  this is **adoption** (are products using the system?), which is broader than **compliance**
  (are the components used correctly?) and broader than **reuse %**. Our composite has REU and
  DSC but **no explicit org-level adoption** dimension. (See §5.3.)

### 2.4 Practitioner metric taxonomies (thedesignsystem.guide, Netguru)

- `[Fact]` thedesignsystem.guide organizes metrics into **7 categories**: Business, Product,
  Development, Efficiency, Quality, Adoption, Collaboration. **Adoption ("% of products using the
  DS") is treated as primary**; design-to-code alignment is **embedded in Quality/Product**, i.e.
  a QA mechanism, not an independent maturity dimension; **no thresholds/banding** given.
  (thedesignsystem.guide/design-system-metrics, accessed 2026-06-24)
- `[Fact]` Netguru names **5 core metrics**: component reuse rate, accessibility pass rate,
  **design–code alignment** ("% of Figma components with a coded equivalent"), dependency
  freshness, adoption rate — treated as **interconnected, equal**, not hierarchical. It positions
  **design–code parity as a separate diagnostic** ("Figma coverage"), distinct from adoption, and
  gives one explicit threshold: **<5% adoption in 6 months → deprecation candidate**.
  (netguru.com/blog/design-system-metrics, accessed 2026-06-24)
- `[Inference]` Across practitioner taxonomies, **design–code correlation is consistently filed
  as a quality/handoff diagnostic, not as a maturity-composite input.** Where it appears in a
  maturity ladder (designsystems.one) it is an automation *milestone*, not a weighted score.

---

## 3. Cross-cutting patterns (synthesis)

| Question | What the evidence shows |
|---|---|
| **Is DS compliance/adoption the dominant maturity dimension?** | At the *operational DS* level, **adoption is the headline** (`[Fact]` Sparkbox, Knapsack, both taxonomies). At the *organizational UX maturity* level, **DS compliance is not even a listed dimension** (`[Fact]` NN/G). The two literatures answer differently — see §5. |
| **How is research/discovery valued?** | **Highly, as a foundational input** in the dominant maturity model — "discovery research a prerequisite," research should "drive projects" (`[Fact]` NN/G). DS-specific models barely address research (it sits outside their scope). |
| **Is design–code correlation a maturity input or a diagnostic?** | **Diagnostic / handoff-quality**, near-universally. Filed under Quality (taxonomies), called a separate "Figma coverage" diagnostic (Netguru), or appears only as an automation milestone in one ladder (designsystems.one). **No surveyed framework gives it a weighted slot in a maturity headline.** (`[Fact]` / `[Inference]`) |
| **RAG / threshold / banding conventions** | **Banding by named stages is the norm; numeric RAG thresholds are rare and inconsistent.** NN/G uses **point-totaled stage bands** (Stage 3 = 20–32). designsystems.one quotes **30/47/64/81/98%** stage thresholds. USWDS uses **levels with no scoring**. Netguru gives **<5%/6mo** as a deprecation trigger. **No source standardizes a 3-color RAG with fixed cut-points** — `[Inference]` teams pick local thresholds. |

`[Inference]` The single most important structural finding: **"UX maturity" and "design-system
maturity" are different constructs in the literature.** NN/G maturity = organizational capability
(strategy/culture/process/outcomes, research-led). DS maturity = governance → adoption → code, with
compliance/parity as late-stage capability. **M-MAT currently blends both** (DSC/REU/drift are DS
signals; RCV/TCV/VEL are delivery signals) under a single "UX Maturity" label. That blend is
defensible as a *composite delivery-health index*, but it should not be sold as "UX maturity" in
the NN/G sense — flag for SPM naming decision (§6).

---

## 4. Recommendation 1 — Weight rationale (ranges, not false precision)

Grounded in the sources, with explicit reasoning. Ranges given because **no external framework
prescribes exact weights** (`[Fact]` NN/G declines fixed weights; surveys/taxonomies treat
metrics as interconnected). These are recommended *bands* for the sensitivity analysis to test,
not ratified weights.

| Dimension | Current | Recommended range | Rationale (evidence) |
|---|---|---|---|
| **DSC** (DS compliance) | 0.25 | **0.15 – 0.22** | `[Inference]` Adoption/compliance *is* the headline at the DS-operational level (Sparkbox/Knapsack/taxonomies), so it deserves a top-tier weight — but **0.25 over-indexes**: the dominant *maturity* model (NN/G) doesn't list it at all, and DS ladders place code/compliance *last*. Trim to leave room for an explicit adoption dimension (§5.3). |
| **RCV** (research coverage) | 0.20 | **0.20 – 0.28** | `[Inference]` The strongest external signal in the whole brief: NN/G treats research as **foundational and maturity-defining** ("prerequisite," "drives projects"). Of all six dimensions, RCV is the one most defensibly *raised*, and arguably should rival or exceed DSC for a true "maturity" framing. |
| **TCV** (ticket coverage) | 0.15 | **0.08 – 0.15** | `[Inference]` Coverage of *process* is a real signal (it proxies how systematically UX touches work — Process factor), but it is partly a **completeness/denominator metric** rather than a maturity outcome. Defensible mid-low weight; risk of double-counting with VEL. |
| **REU** (component reuse) | 0.15 | **0.12 – 0.18** | `[Fact]`/`[Inference]` Component reuse rate is an explicit DS metric in every taxonomy (Netguru, thedesignsystem.guide). It is a genuine *adoption proxy from the codebase* (Knapsack's preferred method). Keep mid-tier; note overlap with DSC and any new adoption dimension. |
| **(100−DRF)** (low drift) | 0.15 | **0.10 – 0.15** | `[Inference]` Drift/decay is a recognized DS risk ("components drift via duplication, inconsistent tokens"). Worth keeping, but it is a **quality/hygiene** signal more than maturity — mid-low weight. |
| **VELnorm** (velocity) | 0.10 | **0.05 – 0.10** | `[Inference]` No surveyed maturity framework treats delivery velocity as a maturity dimension; NN/G's "Outcomes" is about *measuring UX results*, not speed. Velocity risks rewarding throughput over user value. Keep small or move to a separate productivity index. `[Hypothesis]` Velocity may belong in a "team productivity" view, not the maturity headline — validate against the enterprise brief's team-metric list (which already lists productivity separately). |

**Direction of travel (`[Inference]`):** rebalance **away from DSC and VEL, toward RCV**, and
**create headroom for an explicit DS-adoption dimension**. A plausible illustrative set to test in
sensitivity (NOT ratified): DSC 0.18 / RCV 0.24 / REU 0.15 / (100−DRF) 0.12 / TCV 0.12 /
VEL 0.07 / + new ADOPT 0.12 (renormalized). The sensitivity analysis should test the **ranges**,
not this single point.

---

## 5. Recommendation 2 — Does CORR belong in the maturity headline?

**Recommendation: KEEP CORR AS A DIAGNOSTIC; DO NOT give it a weighted slot in the M-MAT
maturity headline.**

- `[Fact]` **No surveyed framework treats design–code correlation/parity as a weighted maturity
  input.** It is filed under Quality (thedesignsystem.guide), called a separate "Figma coverage"
  diagnostic distinct from adoption (Netguru), or appears only as an automation *milestone* in one
  ladder (designsystems.one). (accessed 2026-06-24)
- `[Inference]` This matches the enterprise brief, which already files CORR under **Track 4 —
  Design to Code**. Promoting CORR into a Track-5 maturity headline would (a) contradict the
  external consensus that parity is a handoff/quality diagnostic, and (b) cross the Track 4/5
  boundary the brief drew.
- `[Inference]` CORR is most valuable **as a paired diagnostic next to DSC/REU**: it explains
  *why* compliance is high or low (good Figma↔code parity enables compliance; poor parity causes
  drift). Surface it on the scorecard as a contextual/diagnostic tile with its own RAG, not as a
  composite term.
- `[Hypothesis]` If a future Track-5 + Track-4 unified "system health" index is built, CORR could
  earn a small weight *there* (~0.05–0.10). Validate by checking whether CORR is statistically
  independent of DRF/DSC in our own data — if CORR largely co-moves with drift, weighting it would
  double-count.

**Churn (CHN), same logic (`[Inference]`):** also a quality/stability diagnostic, not a maturity
factor in any surveyed model. Keep as a diagnostic tile, not a composite term.

---

## 6. Recommendation 3 — Dimensions the industry weights that M-MAT omits

1. **Explicit DS *adoption* (org penetration), distinct from compliance/reuse.**
   `[Fact]` Adoption — "% of products/teams using the DS" — is the single most consistently named
   headline metric across Sparkbox, Zeroheight, Knapsack, and both taxonomies; measured primarily
   from the codebase. `[Inference]` M-MAT has DSC (correctness of use) and REU (component-level
   reuse) but **no product/team-level adoption-breadth metric**. This is the clearest gap.
   **Recommend adding an ADOPT dimension** (% of products/teams defaulting to the DS), weighted
   ~0.10–0.15, partly funded by trimming DSC. The enterprise brief already lists "DS adoption" as
   a *team* metric — so the data concept is in scope; it is simply missing from the *individual*
   composite.

2. **Accessibility / WCAG pass rate.**
   `[Fact]` Accessibility is a top-3 tracked metric in Sparkbox and an explicit core metric in
   Netguru/thedesignsystem.guide. `[Inference]` M-MAT omits it entirely. `[Hypothesis]` If
   accessibility data is captured per-ticket, it is a defensible candidate dimension (~0.05–0.10);
   validate availability with the Track-5 data owners before adding.

3. **Governance / contribution maturity & leadership mandate.**
   `[Fact]` Sparkbox links *support/onboarding/governance* to success (successful systems had
   support 76% of the time); Zeroheight links *leadership mandate* and *dedicated team* to
   adoption. `[Inference]` These are **organizational** maturity factors (the NN/G Strategy/Culture
   factors) that a *deterministic per-ticket* composite cannot capture. Recommend they live in a
   **qualitative/team-level maturity overlay**, not the per-ticket M-MAT — but the headline should
   acknowledge them so M-MAT isn't mistaken for full "UX maturity" (the §3 naming flag).

---

## 7. RAG / banding recommendation for the scorecard

- `[Inference]` Adopt **named stage banding** (the cross-framework norm) over arbitrary color
  cut-points. NN/G's point→stage model and designsystems.one's 5-band ladder both support a
  **5-band scheme**; map M-MAT 0–100 to bands and label them rather than only coloring them.
- `[Inference]` If RAG colors are required for executive readability, **derive thresholds locally
  and document them** — no external standard exists (`[Fact]` no surveyed source standardizes RAG
  cut-points). A defensible starting convention to validate: Red <40, Amber 40–69, Green 70–84,
  Strong/Leading 85+, calibrated against our own baseline distribution (cf. NN/G finding that most
  orgs cluster mid-band — avoid thresholds that put everyone in one color).
- `[Hypothesis]` Per-dimension banding (drift, adoption, etc.) is more actionable than a single
  composite RAG (designsystems.one: "most systems live at different stages per dimension").
  Validate with stakeholders whether they want a single headline RAG, a per-dimension RAG, or both.

---

## 8. Executive block

**Executive summary.** Across eight credible frameworks, the literature splits cleanly:
*organizational UX maturity* (NN/G) is research- and capability-led and **does not weight DS
compliance at all**, while *design-system maturity/metrics* (Sparkbox, Zeroheight, Knapsack,
taxonomies, DS ladders) make **adoption the headline** and treat **design–code parity as a
quality diagnostic, never a weighted maturity term**. M-MAT blends both literatures under one
"UX Maturity" label; its 0.25 weight on DSC over-indexes relative to both, and its strongest
under-weighted asset is research (RCV).

**Key findings.** (1) Research is the most defensibly *raised* dimension. (2) DSC should be
*trimmed*. (3) An explicit **org-level adoption** dimension is the clearest omission. (4) CORR
and CHN are diagnostics, not maturity terms — consistent with the Track 4/5 split. (5) Named
stage-banding is the convention; numeric RAG cut-points are not standardized.

**Major risks.** (a) Mislabeling a delivery-health composite as "UX maturity" invites executive
misinterpretation. (b) Over-weighting DSC/VEL rewards compliance and throughput over user value.
(c) Adding CORR/REU/ADOPT without checking inter-correlation risks double-counting.

**Competitive threats.** N/A (internal metric design); reputational risk if our maturity claims
diverge from NN/G's recognized model in front of clients familiar with it.

**Strategic opportunities.** A scorecard that (i) leads with research and adoption and (ii)
cleanly separates maturity from diagnostics would be **more defensible against the recognized
external frameworks** than current placeholders.

**Recommended actions.** (1) Rebalance weights toward RCV, trim DSC/VEL (§4). (2) Keep CORR/CHN
as diagnostic tiles, not composite terms (§5). (3) Add an explicit ADOPT dimension; evaluate
accessibility (§6). (4) Adopt 5-band naming; locally calibrate any RAG (§7). (5) SPM decision:
rename/scope M-MAT vs. NN/G "UX maturity" (§3).

**Priority matrix (Impact × Effort).**

| Action | Impact | Effort | Priority |
|---|---|---|---|
| Trim DSC, raise RCV | High | Low | **Do first** |
| Keep CORR/CHN as diagnostics | High | Low | **Do first** |
| Add explicit ADOPT dimension | High | Med | **Plan** |
| 5-band + local RAG calibration | Med | Med | **Plan** |
| Evaluate accessibility dimension | Med | Med (data dep.) | **Investigate** |
| Naming/scope of "maturity" | Med | Low (decision) | **Escalate to SPM** |

**Confidence level: Medium-High.** Strong, cross-validated evidence on *direction* (DSC down,
RCV up, CORR diagnostic, adoption gap). **Bounding assumptions/gaps:** (a) no external framework
prescribes exact weights, so the *magnitudes* are reasoned ranges, not facts; (b) Zeroheight
report detail came from blog/search summaries, not the full PDF (size-limited) — figures like the
token 56→84% jump are single-source-of-summary and should be re-verified against the PDF before
publication; (c) whether velocity/accessibility data exists per-ticket is unconfirmed and gates
those recommendations.

---

## 9. Source list

- NN/G — The 6 Levels of UX Maturity: https://www.nngroup.com/articles/ux-maturity-model/
- NN/G — Four Factors in UX Maturity: https://www.nngroup.com/articles/factors-ux-maturity/
- NN/G — State of UX Maturity (quiz data/banding): https://www.nngroup.com/articles/state-ux-maturity-quiz/
- Sparkbox — 2022 Design Systems Survey: https://designsystemssurvey.sparkbox.com/2022/
- Sparkbox — Design System Maturity Model: https://sparkbox.com/foundry/design_system_maturity_model
- Zeroheight — Design Systems Report 2025 overview: https://zeroheight.com/blog/design-systems-report-2025-an-overview/
- Knapsack — Design System Adoption Insights: https://www.knapsack.cloud/blog/design-system-adoption-insights
- designsystems.one — Maturity Model: https://www.designsystems.one/foundations/maturity-model
- USWDS — Maturity Model: https://designsystem.digital.gov/maturity-model/
- thedesignsystem.guide — Design System Metrics: https://thedesignsystem.guide/design-system-metrics
- Netguru — Design System Metrics: https://www.netguru.com/blog/design-system-metrics

*All accessed 2026-06-24.*

---

**PENDING ORCHESTRATOR VERIFICATION**
