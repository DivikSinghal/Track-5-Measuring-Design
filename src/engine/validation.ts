/* =============================================================================
 * Track 5 — Shared input-contract validation seam (Standard v1.0)
 * -----------------------------------------------------------------------------
 * The ONE deterministic place the app's import paths normalize + validate a
 * raw per-ticket record against the data contract (README §3). It replaces the
 * monolith's ad-hoc `normalizeRecord` + `validateRecord` (Track5Unified.tsx
 * ~L133-156) WITHOUT regressing them: it accepts everything they accept and
 * rejects the same invalids, reproducing their error strings (and adding a few
 * clearer ones + the approved-gate rule from the contract).
 *
 * RELATIONSHIP TO THE JSON SCHEMA
 *   `schemas/track5.input.schema.json` is the *documented* contract; this module
 *   is the *runtime* enforcement. They are kept in lock-step. The cross-field
 *   arithmetic rules and the approved-gate, which Draft 2020-12 cannot express
 *   declaratively, are documented as $comment in the schema and enforced here.
 *
 * DETERMINISM
 *   Pure. No Date, no Math.random, no I/O. Same input -> same output, always.
 *   (The monolith's normalizer defaults `sprint` to a module constant `CUR`;
 *   that constant is a fixed string, so determinism holds. We mirror it.)
 *
 * TYPING
 *   Fully typed (this file is type-checked; only the monolith is @ts-nocheck).
 *   No React/DOM. No new dependencies — hand-rolled, matching the minimalist
 *   engine style. Do NOT add ajv.
 *
 * THE MODEL IS FROZEN. This file touches contract/validation only — never
 * weights/bands/formulas/roll-up.
 * ===========================================================================*/

import { STD, type Ticket, type Track1, type Track2, type Track3, type Track4 } from "./data.ts";

/* ---------------------------------------------------------------------------
 * Constants mirrored from the monolith's normalizeRecord context. These are the
 * default/whitelist values it uses; kept here so the seam is self-contained.
 * `CUR` mirrors the monolith's "current sprint" default — a fixed string so the
 * validate path stays deterministic (no Date).
 * ------------------------------------------------------------------------- */
const ROLES = ["Junior UXer", "Mid UXer", "Senior UXer"] as const;
const TYPES = ["Feature", "Enhancement", "Bug", "Design Debt"] as const;
const SUITES = ["Commerce Suite", "Analytics Suite", "Platform Suite"] as const;
/** Default sprint when raw input omits one. Mirrors the monolith's CUR (last
 *  element of its fixed SPRINTS array). Fixed string -> deterministic. */
export const DEFAULT_SPRINT = "2026-S12";
/** Default suite when raw input omits one AND supplies nothing usable. */
const DEFAULT_SUITE = SUITES[0];

/** Evidence sub-record captured by the intake/import paths (links + notes). */
export interface Evidence {
  research_link: string;
  figma_link: string;
  notes: string;
  source: string;
}

/** A normalized record is a contract Ticket plus the optional evidence block the
 *  app carries. Engine math only reads the typed Ticket fields. */
export type NormalizedTicket = Ticket & { evidence?: Evidence };

export interface ValidationResult {
  ok: boolean;
  errors: string[];
  normalized: NormalizedTicket | null;
}

export interface NormalizeOptions {
  /** When true and track3/track4 are absent, fill them from a deterministic
   *  simulator (mirrors the monolith's `simulate` flag). Default false.
   *  The simulator is seeded ONLY from ticket_id, so it stays deterministic. */
  simulate?: boolean;
}

export interface ValidateOptions extends NormalizeOptions {
  /** Enforce the contract's approved-gate: a record whose status !== "approved"
   *  is rejected (it must not count toward published metrics). Default true.
   *  Note: the normalizer defaults absent status to "approved", so records that
   *  the legacy validator accepted (which never set status explicitly to a
   *  non-approved value) continue to pass — no regression. */
  requireApproved?: boolean;
}

/* ---------------------------------------------------------------------------
 * Coercion primitives — byte-faithful to the monolith's `num` and `b` helpers.
 *   num(x, d=0): Number(x) if finite, else default d.
 *   b(x): true iff x is true | "true" | 1 | "yes".
 * ------------------------------------------------------------------------- */
const num = (x: unknown, d = 0): number => {
  const n = Number(x);
  return Number.isFinite(n) ? n : d;
};
const bool = (x: unknown): boolean => x === true || x === "true" || x === 1 || x === "yes";
const slug = (s: unknown): string =>
  String(s ?? "").trim().toLowerCase().replace(/\s+/g, "-");

/* ---------------------------------------------------------------------------
 * Deterministic design simulator (mirrors the monolith's simulateDesign). Used
 * only when opts.simulate is set and a track block is missing. Seeded purely
 * from the ticket id string, so it is referentially stable (no Date/random
 * other than the seeded mulberry32, which is deterministic for a fixed seed).
 * ------------------------------------------------------------------------- */
const mulberry32 = (a: number) => () => {
  a |= 0;
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
function simulateDesign(seedStr: string): { track3: Track3; track4: Track4 } {
  const seed = ([...(seedStr || "X")].reduce((a, c) => a + c.charCodeAt(0), 0)) || 7;
  const rng = mulberry32(seed * 97 + 13);
  const total = Math.round(70 + rng() * 70);
  const comp = Math.round(total * (0.7 + rng() * 0.25));
  const drift = Math.max(0, Math.min(total - comp, Math.round(total * (rng() * 0.2))));
  const tc = Math.round(10 + rng() * 10);
  const reused = Math.round(tc * (0.5 + rng() * 0.4));
  const custom = Math.max(0, Math.min(tc - reused, Math.round(tc * rng() * 0.4)));
  return {
    track3: {
      total_elements: total, compliant_elements: comp, drift_elements: drift,
      total_components: tc, reused_components: reused, custom_components: custom,
      ds_gaps_detected: Math.round(rng() * 2),
    },
    track4: {
      design_code_correlation: +(0.65 + rng() * 0.3).toFixed(2),
      feasibility_validated: rng() < 0.75,
      churn_events: Math.round(rng() * 3),
      ds_tickets_raised_early: Math.round(rng() * 2),
      ds_tickets_raised_late: Math.round(rng() * 1),
    },
  };
}

/* ---------------------------------------------------------------------------
 * normalizeRaw — loose -> typed coercion. Faithful re-expression of the
 * monolith's normalizeRecord(raw, simulate). track1/track2 are always supplied
 * (with false/0 defaults); track3/track4 are coerced when present (or simulated
 * when opts.simulate), and otherwise left null so the validator can flag them —
 * exactly as the legacy code does.
 * ------------------------------------------------------------------------- */
function normalizeRaw(raw: unknown, opts: NormalizeOptions): NormalizedTicket {
  const r = (raw ?? {}) as Record<string, any>;
  const id = r.ticket_id ?? r.id ?? r.key;
  const name: string = r.uxer_name ?? r.assignee ?? r.uxer ?? "";

  let t3: any = r.track3;
  let t4: any = r.track4;
  if ((!t3 || !t4) && opts.simulate) {
    const sim = simulateDesign(String(id ?? ""));
    t3 = t3 || sim.track3;
    t4 = t4 || sim.track4;
  }

  const track1: Track1 = r.track1
    ? {
        context_synthesis: bool(r.track1.context_synthesis),
        persona: bool(r.track1.persona),
        user_goals: bool(r.track1.user_goals),
        competitive: bool(r.track1.competitive),
      }
    : { context_synthesis: false, persona: false, user_goals: false, competitive: false };

  const track2: Track2 = r.track2
    ? {
        ia_updated: bool(r.track2.ia_updated),
        journeys_generated: num(r.track2.journeys_generated),
        lowfi_explored: bool(r.track2.lowfi_explored),
      }
    : { ia_updated: false, journeys_generated: 0, lowfi_explored: false };

  const track3: Track3 | null = t3
    ? {
        total_elements: num(t3.total_elements),
        compliant_elements: num(t3.compliant_elements),
        drift_elements: num(t3.drift_elements),
        total_components: num(t3.total_components),
        reused_components: num(t3.reused_components),
        custom_components: num(t3.custom_components),
        ds_gaps_detected: num(t3.ds_gaps_detected),
      }
    : null;

  const track4: Track4 | null = t4
    ? {
        design_code_correlation: num(t4.design_code_correlation),
        feasibility_validated: bool(t4.feasibility_validated),
        churn_events: num(t4.churn_events),
        ds_tickets_raised_early: num(t4.ds_tickets_raised_early),
        ds_tickets_raised_late: num(t4.ds_tickets_raised_late),
      }
    : null;

  const sprint: string = r.sprint || DEFAULT_SPRINT;

  // NOTE: track3/track4 may be null here (matching the legacy normalizer). We
  // cast through `as` so the typed Ticket shape holds for the happy path; the
  // validator below is what guarantees they are non-null before downstream use.
  return {
    ticket_id: String(id ?? "").trim(),
    uxer_id: r.uxer_id || slug(name) || "unknown",
    uxer_name: name || r.uxer_id || "Unknown",
    uxer_role: (ROLES as readonly string[]).includes(r.uxer_role) ? r.uxer_role : "Mid UXer",
    suite: (SUITES as readonly string[]).includes(r.suite) ? r.suite : (r.suite || DEFAULT_SUITE),
    sprint,
    type: (TYPES as readonly string[]).includes(r.type) ? r.type : (r.type || "Feature"),
    standard_version: STD,
    status: r.status || "approved",
    approved_by: r.approved_by || "manager",
    approved_at: r.approved_at || `${sprint} · bulk import`,
    evidence: r.evidence || { research_link: "", figma_link: "", notes: "", source: "Bulk import" },
    track1,
    track2,
    track3: track3 as Track3,
    track4: track4 as Track4,
  };
}

/* ---------------------------------------------------------------------------
 * Contract enforcement. Reproduces the legacy validateRecord error strings
 * exactly, and layers the additional contract rules (mandatory ticket meta,
 * non-negative counts, CORR range, approved-gate) with clear messages.
 *
 * Returned errors for the LEGACY-covered cases use the SAME strings, so any
 * UI/test asserting on them keeps working:
 *   - "missing ticket_id"
 *   - "missing Track 3 design metrics"
 *   - "missing Track 4"
 *   - "total_elements is 0"
 *   - "compliant + drift > total"
 *   - "reused + custom > total components"
 * ------------------------------------------------------------------------- */
function contractErrors(r: NormalizedTicket, opts: ValidateOptions): string[] {
  const e: string[] = [];

  // --- mandatory meta (contract: ticket_id, uxer_id, suite, sprint required) -
  if (!r.ticket_id) e.push("missing ticket_id");          // legacy string (preserved)
  if (!r.uxer_id || r.uxer_id === "unknown") e.push("missing uxer_id");
  if (!r.suite) e.push("missing suite");
  if (!r.sprint) e.push("missing sprint");

  // --- mandatory track blocks (legacy strings preserved) ---------------------
  if (!r.track3) e.push("missing Track 3 design metrics");
  if (!r.track4) e.push("missing Track 4");

  // --- track3 numeric + cross-field constraints ------------------------------
  if (r.track3) {
    const t3 = r.track3;
    // legacy: `if(!t3.total_elements)` -> true for 0, NaN, undefined.
    if (!t3.total_elements) e.push("total_elements is 0");
    // non-negativity (contract: counts are >= 0). New, clearer messages.
    for (const k of [
      "total_elements", "compliant_elements", "drift_elements",
      "total_components", "reused_components", "custom_components", "ds_gaps_detected",
    ] as const) {
      const v = (t3 as unknown as Record<string, number>)[k];
      if (!Number.isFinite(v) || v < 0) e.push(`track3.${k} must be a non-negative number`);
    }
    // cross-field (legacy strings preserved):
    if (t3.compliant_elements + t3.drift_elements > t3.total_elements) {
      e.push("compliant + drift > total");
    }
    if (t3.total_components && t3.reused_components + t3.custom_components > t3.total_components) {
      e.push("reused + custom > total components");
    }
  }

  // --- track4 numeric ranges --------------------------------------------------
  if (r.track4) {
    const t4 = r.track4;
    if (!Number.isFinite(t4.design_code_correlation) ||
        t4.design_code_correlation < 0 || t4.design_code_correlation > 1) {
      e.push("track4.design_code_correlation must be between 0 and 1");
    }
    for (const k of ["churn_events", "ds_tickets_raised_early", "ds_tickets_raised_late"] as const) {
      const v = (t4 as unknown as Record<string, number>)[k];
      if (!Number.isFinite(v) || v < 0) e.push(`track4.${k} must be a non-negative number`);
    }
  }

  // --- standard version pin ---------------------------------------------------
  if (r.standard_version !== STD) {
    e.push(`standard_version must be "${STD}"`);
  }

  // --- approved-gate (contract rule; on by default, see ValidateOptions) ------
  if ((opts.requireApproved ?? true) && r.status !== "approved") {
    e.push(`status must be "approved" to count (got "${r.status}")`);
  }

  return e;
}

/* ---------------------------------------------------------------------------
 * Public seam.
 * ------------------------------------------------------------------------- */

/**
 * Normalize a loosely-typed raw record, then enforce the full input contract.
 *
 * @returns { ok, errors, normalized }
 *   - `normalized` is the coerced Ticket (with evidence) regardless of validity,
 *     so callers can preview/quarantine bad rows with their values intact —
 *     EXCEPT it is `null` only if `raw` is not an object-like value at all.
 *   - `errors` is empty iff `ok` is true.
 *
 * Deterministic and pure. Mirrors monolith parity:
 *   normalizeRecord(raw, simulate) + validateRecord(rec) === this, with the
 *   same accepts/rejects and the same legacy error strings.
 */
export function validateInputRecord(raw: unknown, opts: ValidateOptions = {}): ValidationResult {
  if (raw === null || typeof raw !== "object") {
    return { ok: false, errors: ["record is not an object"], normalized: null };
  }
  const normalized = normalizeRaw(raw, opts);
  const errors = contractErrors(normalized, opts);
  return { ok: errors.length === 0, errors, normalized };
}

/* ---------------------------------------------------------------------------
 * Contract-valid EXPORT shape (round-trips back through validateInputRecord).
 * The FE (W8) wires the download button to toContractJSON(tickets).
 * ------------------------------------------------------------------------- */

/**
 * Emit a single ticket as a contract-valid plain record. Strips engine-internal
 * decoration but keeps every contract field, so the result re-validates cleanly
 * through `validateInputRecord`. Pure — no Date.
 */
export function toContractRecord(t: NormalizedTicket): Record<string, unknown> {
  return {
    ticket_id: t.ticket_id,
    uxer_id: t.uxer_id,
    uxer_name: t.uxer_name,
    uxer_role: t.uxer_role,
    suite: t.suite,
    sprint: t.sprint,
    type: t.type,
    standard_version: t.standard_version,
    status: t.status,
    approved_by: t.approved_by,
    approved_at: t.approved_at,
    evidence: t.evidence ?? { research_link: "", figma_link: "", notes: "", source: "Export" },
    track1: { ...t.track1 },
    track2: { ...t.track2 },
    track3: { ...t.track3 },
    track4: { ...t.track4 },
  };
}

/**
 * Serialize a list of tickets to a contract-valid JSON array string. Feeding the
 * parsed output back through `validateInputRecord` yields `ok: true` for every
 * element (given valid inputs). Pretty-printed to match the bulk-import template.
 */
export function toContractJSON(tickets: NormalizedTicket[]): string {
  return JSON.stringify(tickets.map(toContractRecord), null, 2);
}
