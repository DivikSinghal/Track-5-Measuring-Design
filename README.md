# Track 5 — Design Metric Reporting · Project Notes

Working notes and handoff reference for the Track 5 build. Standard version **v1.0**.

---

## 1. Context & objective

Track 5 is the measurement-and-reporting layer of the enterprise AI-assisted UX Workbench. Tracks 1–4 (Research, Ideation, Detailed Design, Design-to-Code) produce their own outputs per JIRA ticket; Track 5 **consumes** those outputs and turns them into comparable, repeatable metrics and reports. It does not generate research, design, or code — it aggregates, scores, and narrates.

Two principles govern everything:
- **Determinism** — every number comes from a fixed engine, never an LLM. Identical inputs always produce identical results, so figures are auditable and reproducible.
- **Human-in-the-loop** — AI drafts and computes; people validate and approve. Only approved tickets count toward published metrics.

---

## 2. The metric standard (the source of truth)

Every metric has a stable ID. Code references the ID, never the display label.

| ID | Metric | Formula | Source | Dir | Target |
|----|--------|---------|--------|-----|--------|
| `M-DSC` | DS Compliance | compliant_elements / total_elements × 100 | T3, T4 | ↑ | ≥ 80 |
| `M-DRF` | Design Drift | drift_elements / total_elements × 100 | T3, T4 | ↓ | ≤ 12 |
| `M-RCV` | Research Coverage | research_complete_tickets / total × 100 | T1 | ↑ | ≥ 70 |
| `M-TCV` | Ticket Coverage | fully_covered_tickets / total × 100 | T1–T4 | ↑ | ≥ 85 |
| `M-REU` | Reuse | reused_components / total_components × 100 | T3, T4 | ↑ | ≥ 65 |
| `M-CORR` | Design–Code Correlation | mean(design_code_correlation) | T4 | ↑ | ≥ 0.85 |
| `M-VEL` | Delivery Velocity | uxcomplete_tickets / sprints | JIRA | ↑* | baseline |
| `M-DBT` | Design Debt | custom + drift + open_ds_gaps | T3, T4 | ↓ | trend ↓ |
| `M-CHN` | Churn | count(churn_events) | T4 | ↓ | trend ↓ |
| `M-MAT` | UX Maturity | weighted composite (below) | derived | ↑ | ≥ 75 |

\* Velocity is read against a suite baseline; high velocity with low coverage is flagged, not rewarded.

**UX Maturity Index:**
```
M-MAT = 0.22·DSC + 0.28·RCV + 0.13·TCV + 0.17·REU + 0.14·(100−DRF) + 0.06·VELnorm
        (VELnorm = min(100, VEL × 11); weights sum to 1.00, v1.0 ratified 2026-06-25)
```

**RAG bands** (Red/Amber/Green): DSC ≥80/65–79/<65 · DRF ≤12/13–25/>25 · RCV ≥70/55–69/<55 · TCV ≥85/70–84/<70 · REU ≥65/50–64/<50 · CORR ≥0.85/0.70–0.84/<0.70 · MAT ≥75/60–74/<60. A metric in Red raises a governance flag.

> **Ratified v1.0 (2026-06-25).** The maturity weights (research-forward: research up-weighted, DS-compliance trimmed, velocity minimized) and the RAG thresholds (kept as listed) were ratified with governance, backed by the Phase-1 sensitivity analysis and an 8-framework industry benchmark (`docs/benchmarking-ux-maturity.md`, `docs/sensitivity-findings.md`). CORR and CHN remain diagnostics, not headline-composite terms.

---

## 3. Data contract

The fixed structure connecting Tracks 1–4 to Track 5. Field names are stable and case-sensitive.

**Input — per-ticket feed** (one record per ticket): `ticket_id`, `uxer_id`, `suite`, `sprint`, `standard_version`, `status`, plus `track1` {context_synthesis, persona, user_goals, competitive}, `track2` {ia_updated, journeys_generated, lowfi_explored}, `track3` {total_elements, compliant_elements, drift_elements, total_components, reused_components, custom_components, ds_gaps_detected}, `track4` {design_code_correlation, feasibility_validated, churn_events, ds_tickets_raised_early, ds_tickets_raised_late}.

Mandatory: `ticket_id`, `uxer_id`, `suite`, `sprint`, `track3`. Constraints: `compliant + drift ≤ total_elements`; `reused + custom ≤ total_components`. Only `status: "approved"` records count.

**Output — computed record** (scope = ticket | uxer | suite | org): `metrics` (all M-* values), `rag`, `flags`, `tickets_counted`, provenance. This is exactly what the dashboard renders.

**Roll-up:** deterministic, bottom-up — ticket → UXer → suite → org. Rate metrics pool from raw counts; **`M-MAT` is computed from those pooled counts at every level (v1.0)**, so org/suite figures reconcile exactly to the underlying tickets — not a mean of child indices.

---

## 4. Agent pipeline architecture

The hard rule is a **determinism boundary**: the metric engine is plain code; LLM agents orchestrate, ingest, narrate, and classify — they never compute or alter a metric.

Stages: **Ingestion agent** (MCP — pulls JIRA + Track 1–4 outputs into the input contract) → **Validation** (deterministic — schema + approved gate, quarantines bad records) → **Metric engine** (deterministic — the trust anchor) → **Report & gap agents** (LLM — narrate over fixed numbers; cluster recurring gaps) → **Governance & approval** (RAG flags, escalation, human-in-the-loop) → **Publish** → **Learning loop** (write-back of DS-enhancement tickets, gaps, training needs to the other tracks, only on approval).

Reference implementation: `track5_pipeline.py` — framework-agnostic (LangGraph / Anthropic Agent SDK / CrewAI). Deterministic core runs offline; LLM and MCP calls are marked `# >>> INTEGRATION`. Narrative uses `claude-sonnet-4-6`; gap classification uses `claude-haiku-4-5`.

---

## 5. The unified workbench (current app)

A single React app running the whole flow: invoke agent → it collects inputs → analyses → produces the interactive dashboard.

**Navigation (5 levels):** Dashboard → View → Summary → Drill-down → Detail/Export, with a breadcrumb to climb back.

**Views & detail pages:**
- **Landing** — track overview, current-period summary, view selector, global filters (period/suite/type/metric category), quick actions (export report, compare periods, view insights, leadership summary).
- **Individual** — six summary cards, metric-selectable trend with vs-previous delta, ticket list with per-ticket breakdown, status and flags.
- **Team** — suite KPIs, member comparison (high/low by metric), maturity trend, repeating gaps/bottlenecks, members list.
- **Organisation** — org KPIs, ROI narrative, leadership reporting (exec summary + governance + compliance), team-by-team comparison, hotspots.
- **Shared Insight Layer** — alerts (live from red bands), recommendations, recurring gaps, training needs, DS weaknesses.
- **Detail pages** — Metric (definition, formula, value, trend, benchmark), Ticket (metrics, evidence/links, AI notes, Track 1–4 readouts, approval history), Member (cumulative, trend, contribution, tickets).

**Agent intake (single):** guided wizard — ticket meta → evidence (research link, Figma link, notes) → Track 1–4 inputs with contract validation → review with computed maturity. Includes **auto-fetch from JIRA** (Atlassian connector via the Anthropic API; fills meta + research signals, leaves design metrics to Figma/manual) and a **simulate** option.

**Bulk add:** paste a JSON array or run a JQL query; each record validated; valid ones added, invalid ones quarantined with reasons; preview before commit.

**Persistence:** added tickets are saved with the artifact storage API and persist across sessions; Reset clears them.

**Determinism boundary in the UI:** the exec summary "Rewrite with AI" narrates over the fixed numbers and never alters a metric.

**Header:** application header carries **Help** (how-to) and **Documentation** (site map + metric dictionary with reasoning + RAG bands); page header carries breadcrumbs and an **Add ▾** dropdown (Add ticket · Bulk add).

---

## 6. Artifacts produced

- **Track 5 Standard v1.0** — the metric/structure standard (definitions, formulas, thresholds, contract, templates, governance, versioning).
- **Project bundle (ZIP generator)** — downloadable package: docs, data samples, JSON schemas, standalone + React dashboard.
- **`track5_pipeline.py`** — agent pipeline reference implementation.
- **Track 5 Reporting Agent** — standalone guided intake → report.
- **Tickets by UXer** — per-UXer ticket list with ticket-level drill-down.
- **Unified Workbench** — the current end-to-end app (agent + dashboard + persistence + bulk + help/docs). *This is the primary deliverable.*
- **This notes file.**

---

## 7. Known limitations / open items

- **Figma not connected.** Track 3/4 design metrics (element/component counts, correlation) genuinely come from Figma, which isn't among the connected MCP servers. The JIRA auto-fetch fills meta + research only; design metrics are simulated or entered manually until a Figma connector is wired.
- **JIRA fetch depends on the live connector.** If Atlassian isn't reachable or the issue ID/JQL returns nothing, the UI falls back with a clear message. The JSON bulk path is fully offline and deterministic.
- **No real file ingestion.** The evidence step captures links and notes, not parsed file contents (PDF/Figma parsing needs connectors in the real pipeline).
- **Sample data is generated** with a seeded function (stable across renders). Replace the seed/`DATA` with live feeds for production.
- **ROI figures are directional**, not audited financials, and are labelled as such.

---

## 8. Suggested next steps

- Ratify maturity weights and RAG thresholds with UX Governance, then lock v1.0.
- Emit machine-readable JSON Schemas into the pipeline for live contract validation.
- Wire the Figma connector so Track 3/4 metrics auto-populate the same way JIRA fills meta.
- Add CSV import (with column mapping) and a contract-valid JSON export for round-tripping between instances.
- Add JQL pagination for large bulk imports (current cap is 20 issues per call).
- Deep-link the Documentation modal from each metric detail page.

---

*Maintained alongside the Standard. Any change to a metric's meaning is a versioned change to the Standard, not an ad-hoc edit.*
