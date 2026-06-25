/* =============================================================================
 * Track 5 — Seeded data + metric-extraction layer (typed, headless)
 * -----------------------------------------------------------------------------
 * A faithful, dependency-free re-expression of the monolith's data generator
 * (`mulberry32`, `PROFILES`, `ARCH`, `genTickets`, `SEED`) and its
 * metric-extraction / roll-up functions (`ticketMetrics`, `aggregate`,
 * `buildRecords`, `sprintTrend`).
 *
 * WHY A SEPARATE PORT?
 *   The dashboard lives in `Track5Unified.tsx`, which imports React + recharts +
 *   lucide and is `@ts-nocheck`. A plain-Node analysis script cannot import it.
 *   This module carries NONE of those deps, is fully typed, and uses the SHARED
 *   composite from `./maturity` (computeMaturity / rollUpMaturity) so the math
 *   is defined in exactly one place. The SEED generator below is a byte-faithful
 *   copy of the monolith's RNG + generation logic; the PARITY self-check in the
 *   analysis tool is what proves the copy is faithful and stays faithful.
 *
 * DETERMINISM: pure; SEED is computed once at module load from a fixed RNG.
 * ===========================================================================*/

import {
  STD,
  type MetricMap,
  type MaturityWeights,
  DEFAULT_WEIGHTS,
  computeMaturity,
  rollUpMaturity,
} from "./maturity.ts";

export { STD };

/* ---------------------------------------------------------------------------
 * RNG + constants (verbatim from the monolith)
 * ------------------------------------------------------------------------- */
export const mulberry32 = (a: number) => () => {
  a |= 0;
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export const SPRINTS = ["2026-S08", "2026-S09", "2026-S10", "2026-S11", "2026-S12"];
export const CUR = SPRINTS[SPRINTS.length - 1];
export const PREV = SPRINTS[SPRINTS.length - 2];
const TYPES = ["Feature", "Enhancement", "Bug", "Design Debt"];

const REQ_T1 = ["context_synthesis", "persona", "user_goals", "competitive"] as const;

/* ---------------------------------------------------------------------------
 * Ticket shape (only the fields the engine reads are typed strictly).
 * ------------------------------------------------------------------------- */
export interface Track1 {
  context_synthesis: boolean;
  persona: boolean;
  user_goals: boolean;
  competitive: boolean;
}
export interface Track2 {
  ia_updated: boolean;
  journeys_generated: number;
  lowfi_explored: boolean;
}
export interface Track3 {
  total_elements: number;
  compliant_elements: number;
  drift_elements: number;
  total_components: number;
  reused_components: number;
  custom_components: number;
  ds_gaps_detected: number;
}
export interface Track4 {
  design_code_correlation: number;
  feasibility_validated: boolean;
  churn_events: number;
  ds_tickets_raised_early: number;
  ds_tickets_raised_late: number;
}
export interface Ticket {
  ticket_id: string;
  uxer_id: string;
  uxer_name: string;
  uxer_role: string;
  suite: string;
  sprint: string;
  type: string;
  standard_version: string;
  status: string;
  approved_by: string;
  approved_at: string;
  track1: Track1;
  track2: Track2;
  track3: Track3;
  track4: Track4;
}

interface Profile {
  id: string;
  name: string;
  role: string;
  suite: string;
  arch: "senior" | "mid" | "junior";
}

export const PROFILES: Profile[] = [
  { id: "u1", name: "Priya Nair", role: "Senior UXer", suite: "Commerce Suite", arch: "senior" },
  { id: "u2", name: "Arjun Mehta", role: "Mid UXer", suite: "Commerce Suite", arch: "mid" },
  { id: "u3", name: "Sara Khan", role: "Junior UXer", suite: "Commerce Suite", arch: "junior" },
  { id: "u4", name: "Ravi Kumar", role: "Senior UXer", suite: "Analytics Suite", arch: "senior" },
  { id: "u5", name: "Neha Patel", role: "Mid UXer", suite: "Analytics Suite", arch: "mid" },
  { id: "u6", name: "Tom Lee", role: "Junior UXer", suite: "Analytics Suite", arch: "junior" },
  { id: "u7", name: "Dev Sharma", role: "Senior UXer", suite: "Platform Suite", arch: "senior" },
  { id: "u8", name: "Maya Singh", role: "Mid UXer", suite: "Platform Suite", arch: "mid" },
  { id: "u9", name: "Aisha Roy", role: "Junior UXer", suite: "Platform Suite", arch: "junior" },
];

interface ArchProfile {
  comp: number; drift: number; reuse: number; corr: number; research: number;
  ia: number; feas: number; journeys: number; churn: number; gaps: number; trend: number;
}
export const ARCH: Record<Profile["arch"], ArchProfile> = {
  senior: { comp: .92, drift: .07, reuse: .80, corr: .90, research: .92, ia: .85, feas: .90, journeys: 3, churn: 1, gaps: 1, trend: .06 },
  mid:    { comp: .80, drift: .18, reuse: .63, corr: .82, research: .68, ia: .60, feas: .72, journeys: 2, churn: 2, gaps: 2, trend: .05 },
  junior: { comp: .63, drift: .35, reuse: .45, corr: .66, research: .42, ia: .35, feas: .42, journeys: 1, churn: 4, gaps: 3, trend: .04 },
};

export const SUITES = [...new Set(PROFILES.map((p) => p.suite))];

/** Verbatim port of the monolith's genTickets(p, ui). */
function genTickets(p: Profile, ui: number): Ticket[] {
  const a = ARCH[p.arch];
  const rng = mulberry32(2000 + ui * 149);
  const out: Ticket[] = [];
  SPRINTS.forEach((sprint, si) => {
    const lift = 1 + a.trend * (si - 2);
    const count = 1 + Math.floor(rng() * 2);
    for (let k = 0; k < count; k++) {
      const j = () => rng() - 0.5;
      const total = Math.round(60 + rng() * 90);
      let comp = Math.round(total * clamp(a.comp * lift + j() * 0.1, 0.2, 0.99));
      let drift = Math.round(total * clamp(a.drift / lift + j() * 0.08, 0, 0.6));
      if (comp + drift > total) drift = Math.max(0, total - comp);
      const tc = Math.round(8 + rng() * 14);
      const reused = Math.round(tc * clamp(a.reuse * lift + j() * 0.12, 0.1, 0.95));
      const custom = Math.max(0, Math.min(tc - reused, Math.round(tc * (1 - a.reuse) * 0.6)));
      out.push({
        ticket_id: "UX-" + (4900 - ui * 40 - si * 4 - k),
        uxer_id: p.id, uxer_name: p.name, uxer_role: p.role, suite: p.suite,
        sprint, type: TYPES[Math.floor(rng() * TYPES.length)], standard_version: STD, status: "approved",
        approved_by: p.role.includes("Senior") ? "self" : "manager",
        approved_at: `${sprint} · day ${2 + Math.floor(rng() * 8)}`,
        track1: {
          context_synthesis: rng() < a.research + 0.08,
          persona: rng() < a.research,
          user_goals: rng() < a.research,
          competitive: rng() < a.research - 0.08,
        },
        track2: {
          ia_updated: rng() < a.ia,
          journeys_generated: Math.round(rng() * a.journeys),
          lowfi_explored: rng() < a.ia + 0.1,
        },
        track3: {
          total_elements: total, compliant_elements: comp, drift_elements: drift,
          total_components: tc, reused_components: reused, custom_components: custom,
          ds_gaps_detected: Math.round(rng() * a.gaps),
        },
        track4: {
          design_code_correlation: +clamp(a.corr * lift + j() * 0.1, 0.3, 0.99).toFixed(2),
          feasibility_validated: rng() < a.feas,
          churn_events: Math.round(rng() * a.churn),
          ds_tickets_raised_early: Math.round(rng() * 2),
          ds_tickets_raised_late: Math.round(rng() * 2),
        },
      });
    }
  });
  return out;
}

/** The canonical seeded dataset — identical to the monolith's SEED. */
export const SEED: Ticket[] = PROFILES.flatMap((p, i) => genTickets(p, i));

/* ---------------------------------------------------------------------------
 * Metric extraction (verbatim logic, but composite via shared engine).
 * ------------------------------------------------------------------------- */
export const researchComplete = (t1: Track1) => REQ_T1.every((k) => t1[k]);
export const fullyCovered = (tk: Ticket) =>
  researchComplete(tk.track1) &&
  (tk.track2.ia_updated || tk.track2.journeys_generated > 0) &&
  !!tk.track4.feasibility_validated;

/**
 * Per-ticket metrics. Identical to the monolith's ticketMetrics(), except
 * M-MAT is computed via the SHARED computeMaturity() under `weights`
 * (DEFAULT_WEIGHTS reproduces the dashboard).
 */
export function ticketMetrics(tk: Ticket, weights: MaturityWeights = DEFAULT_WEIGHTS): MetricMap {
  const t3 = tk.track3, t4 = tk.track4;
  const m: MetricMap = {
    "M-DSC": t3.total_elements ? +((t3.compliant_elements / t3.total_elements) * 100).toFixed(1) : 0,
    "M-DRF": t3.total_elements ? +((t3.drift_elements / t3.total_elements) * 100).toFixed(1) : 0,
    "M-REU": t3.total_components ? +((t3.reused_components / t3.total_components) * 100).toFixed(1) : 0,
    "M-RCV": researchComplete(tk.track1) ? 100 : 0,
    "M-TCV": fullyCovered(tk) ? 100 : 0,
    "M-CORR": t4.design_code_correlation,
    "M-VEL": 1,
    "M-DBT": t3.custom_components + t3.drift_elements + t3.ds_gaps_detected,
    "M-CHN": t4.churn_events,
  };
  m["M-MAT"] = computeMaturity(m, weights);
  return m;
}

/**
 * Aggregate a set of tickets. Identical pooling to the monolith's aggregate():
 * rate metrics from pooled raw counts; M-RCV/M-TCV count-weighted; M-VEL =
 * tickets/sprint; M-MAT via shared computeMaturity().
 */
export function aggregate(tickets: Ticket[], weights: MaturityWeights = DEFAULT_WEIGHTS): (MetricMap & { n: number }) | null {
  if (!tickets.length) return null;
  const s = (f: (t: Ticket) => number) => tickets.reduce((a, t) => a + f(t), 0);
  const totEl = s((t) => t.track3.total_elements);
  const compEl = s((t) => t.track3.compliant_elements);
  const driftEl = s((t) => t.track3.drift_elements);
  const totCo = s((t) => t.track3.total_components);
  const reuCo = s((t) => t.track3.reused_components);
  const n = tickets.length;
  const sprints = new Set(tickets.map((t) => t.sprint)).size || 1;
  const m: MetricMap & { n: number } = {
    "M-DSC": totEl ? +((compEl / totEl) * 100).toFixed(1) : 0,
    "M-DRF": totEl ? +((driftEl / totEl) * 100).toFixed(1) : 0,
    "M-REU": totCo ? +((reuCo / totCo) * 100).toFixed(1) : 0,
    "M-RCV": +((tickets.filter((t) => researchComplete(t.track1)).length / n) * 100).toFixed(1),
    "M-TCV": +((tickets.filter(fullyCovered).length / n) * 100).toFixed(1),
    "M-VEL": +(n / sprints).toFixed(1),
    "M-CORR": +(s((t) => t.track4.design_code_correlation) / n).toFixed(2),
    "M-DBT": s((t) => t.track3.custom_components + t.track3.drift_elements + t.track3.ds_gaps_detected),
    "M-CHN": s((t) => t.track4.churn_events),
    n,
  };
  m["M-MAT"] = computeMaturity(m, weights);
  return m;
}

export interface UxerRecord { id: string; name: string; role: string; suite: string; m: MetricMap & { n: number }; tickets: Ticket[]; }
export interface SuiteRecord { name: string; m: MetricMap & { n: number }; tickets: Ticket[]; }
export interface OrgRecord { m: MetricMap; tickets: Ticket[]; }
export interface Records { uxer: Record<string, UxerRecord>; suite: Record<string, SuiteRecord>; org: OrgRecord; }

/**
 * Bottom-up roll-up. Identical to the monolith's buildRecords():
 *   - UXer.m   = aggregate(uxer tickets)
 *   - Suite.m  = aggregate(suite tickets)   [v1.0: M-MAT from pooled counts]
 *   - Org.m    = aggregate(all tickets)     [v1.0: M-MAT from pooled counts]
 * v1.0 ratified (2026-06-25): every level's M-MAT is computed from pooled raw
 * counts via aggregate(), so org/suite figures reconcile exactly to their tickets
 * (no mean-of-children drift). rollUpMaturity() is retained in the API for callers.
 */
export function buildRecords(tickets: Ticket[], weights: MaturityWeights = DEFAULT_WEIGHTS): Records {
  const byU: Record<string, Ticket[]> = {};
  const byS: Record<string, Ticket[]> = {};
  tickets.forEach((t) => {
    (byU[t.uxer_id] ??= []).push(t);
    (byS[t.suite] ??= []).push(t);
  });

  const uxer: Record<string, UxerRecord> = {};
  Object.keys(byU).forEach((id) => {
    const t0 = byU[id][0];
    uxer[id] = { id, name: t0.uxer_name, role: t0.uxer_role, suite: t0.suite, m: aggregate(byU[id], weights)!, tickets: byU[id] };
  });

  const suite: Record<string, SuiteRecord> = {};
  Object.keys(byS).forEach((s) => {
    const base = aggregate(byS[s], weights)!;
    // v1.0 ratified: pooled-counts roll-up — keep aggregate's pooled M-MAT (reconciles exactly).
    suite[s] = { name: s, m: base, tickets: byS[s] };
  });

  // v1.0 ratified: org M-MAT is pooled-counts (kept from aggregate), not mean-of-children.
  const orgBase = aggregate(tickets, weights) ?? ({} as MetricMap & { n: number });

  return { uxer, suite, org: { m: orgBase, tickets } };
}

export const sprintTrend = (tickets: Ticket[], pick: string, weights: MaturityWeights = DEFAULT_WEIGHTS) =>
  SPRINTS.map((s) => {
    const ts = tickets.filter((t) => t.sprint === s);
    const m = ts.length ? aggregate(ts, weights) : null;
    return { sprint: s.replace("2026-", ""), value: m ? Math.round(m[pick as keyof MetricMap] as number) : null };
  });
