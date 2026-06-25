/* =============================================================================
 * Track 5 — Shared Parametrized Maturity Engine  (Standard v1.0)
 * -----------------------------------------------------------------------------
 * Single source of truth for the UX-Maturity composite (M-MAT) and its roll-ups.
 *
 * WHY THIS FILE EXISTS
 *   The dashboard monolith (`src/Track5Unified.tsx`) hard-codes the weight set
 *   `W`, the `maturityFrom()` formula, and the RAG `BANDS` inline. The Phase-1
 *   sensitivity analysis (W2) and the upcoming what-if UI (W4) both need to
 *   recompute M-MAT under *alternative* weights. Rather than duplicate the math
 *   (and risk drift between the analysis, the UI, and the dashboard), this module
 *   publishes ONE parametrized implementation that everyone imports.
 *
 * PARITY CONTRACT (acceptance test, see analysis/sensitivity.ts)
 *   At DEFAULT_WEIGHTS this module MUST reproduce the dashboard's numbers
 *   exactly — every ticket/UXer/suite/org M-MAT, byte-for-byte after rounding.
 *   The monolith's `maturityFrom`, `ticketMetrics`, `aggregate`, `buildRecords`
 *   are the reference implementation; this is a faithful, typed re-expression.
 *
 * DETERMINISM
 *   Pure functions only. No Date, no Math.random, no I/O. Same input -> same
 *   output, always. This preserves the product's core invariant.
 *
 * TYPING NOTE
 *   The monolith is `@ts-nocheck`; new files under `src/` ARE type-checked, so
 *   this module is fully typed. It carries no React/DOM dependency and is safe
 *   to import from a browser bundle (W4) and from a plain Node script (W2).
 * ===========================================================================*/

export const STD = "1.0";

/* ---------------------------------------------------------------------------
 * Metric identifiers and the metric map a ticket/aggregate carries.
 * These mirror the keys produced by the monolith's ticketMetrics()/aggregate().
 * ------------------------------------------------------------------------- */
export type MetricId =
  | "M-DSC" | "M-DRF" | "M-RCV" | "M-TCV" | "M-REU"
  | "M-CORR" | "M-VEL" | "M-DBT" | "M-CHN" | "M-MAT";

/** A metric bundle for a ticket or an aggregate. Values are numbers; M-MAT is
 *  derived. Extra bookkeeping keys (e.g. `n`) are allowed. */
export type MetricMap = Partial<Record<MetricId, number>> & { n?: number };

/* ---------------------------------------------------------------------------
 * WEIGHTS
 *   The composite is a weighted sum of *transformed* dimension values:
 *     contribution(DSC)  = w.DSC      * DSC
 *     contribution(RCV)  = w.RCV      * RCV
 *     contribution(TCV)  = w.TCV      * TCV
 *     contribution(REU)  = w.REU      * REU
 *     contribution(DRF)  = w.DRFinv   * (100 - DRF)      <- low-drift is good
 *     contribution(VEL)  = w.VELnorm  * velNorm(VEL)     <- normalized velocity
 *
 *   `velK` is the velocity normalization constant (the monolith's magic ×11,
 *   capped at 100). It is parametrized here so the sensitivity tool and the
 *   what-if UI can test alternatives WITHOUT forking the formula. At default
 *   weights velK MUST be 11 for dashboard parity.
 *
 *   `corr` is an OPTIONAL diagnostic weight. It is 0 in the default set (CORR is
 *   a diagnostic, not a headline term — see W1 benchmarking + enterprise brief).
 *   When > 0 the engine adds `w.corr * (CORR*100)` so the CORR (0..1) scale is
 *   comparable to the 0..100 dimensions. This lets the analysis MODEL adding
 *   CORR without changing the default behaviour.
 * ------------------------------------------------------------------------- */
export interface MaturityWeights {
  DSC: number;
  RCV: number;
  TCV: number;
  REU: number;
  DRFinv: number;
  VELnorm: number;
  /** Velocity normalization multiplier (monolith hard-codes 11). */
  velK: number;
  /** Optional diagnostic weight on design-code correlation (default 0). */
  corr?: number;
}

/** v1.0 RATIFIED weights (2026-06-25, research-forward). Sum = 1.00.
 *  Trims DSC, raises research (strongest external maturity signal), minimizes velocity —
 *  per the Phase-1 sensitivity analysis + 8-framework benchmark. CORR/CHN stay diagnostics. */
export const DEFAULT_WEIGHTS: MaturityWeights = {
  DSC: 0.22,
  RCV: 0.28,
  TCV: 0.13,
  REU: 0.17,
  DRFinv: 0.14,
  VELnorm: 0.06,
  velK: 11,
  corr: 0,
};

/* ---------------------------------------------------------------------------
 * RAG BANDS — [green-threshold, amber-threshold, direction]
 *   direction "up":   v >= green -> green ; v >= amber -> amber ; else red
 *   direction "down": v <= green -> green ; v <= amber -> amber ; else red
 *   Mirrors the monolith's BANDS table exactly (default set).
 * ------------------------------------------------------------------------- */
export type RagDirection = "up" | "down";
export type RagBand = readonly [green: number, amber: number, dir: RagDirection];
export type Rag = "green" | "amber" | "red" | "na";

export const DEFAULT_BANDS: Record<string, RagBand> = {
  "M-DSC": [80, 65, "up"],
  "M-DRF": [12, 25, "down"],
  "M-RCV": [70, 55, "up"],
  "M-TCV": [85, 70, "up"],
  "M-REU": [65, 50, "up"],
  "M-CORR": [0.85, 0.70, "up"],
  "M-MAT": [75, 60, "up"],
};

/** Classify a value against a band table. Unknown metric -> "na". */
export function ragFor(
  id: string,
  v: number,
  bands: Record<string, RagBand> = DEFAULT_BANDS,
): Rag {
  const b = bands[id];
  if (!b) return "na";
  const [g, a, d] = b;
  return d === "up"
    ? v >= g ? "green" : v >= a ? "amber" : "red"
    : v <= g ? "green" : v <= a ? "amber" : "red";
}

/* ---------------------------------------------------------------------------
 * COMPOSITE
 * ------------------------------------------------------------------------- */

/** Velocity normalization: min(100, VEL * velK). Mirrors min(100, VEL*11). */
export function velNorm(vel: number, velK: number = DEFAULT_WEIGHTS.velK): number {
  return Math.min(100, vel * velK);
}

/**
 * Compute M-MAT from a metric bundle under a given weight set.
 *
 * Reference parity: with DEFAULT_WEIGHTS this is exactly the monolith's
 *   Math.round( W.DSC*DSC + W.RCV*RCV + W.TCV*TCV + W.REU*REU
 *               + W.DRFinv*(100-DRF) + W.VELnorm*min(100, VEL*11) ).
 *
 * The optional CORR term (w.corr * CORR*100) is appended only when corr > 0,
 * so the default path is identical to the dashboard.
 *
 * Missing dimensions are treated as 0 (matches the monolith, which always
 * supplies every key before calling maturityFrom).
 */
export function computeMaturity(
  m: MetricMap,
  weights: MaturityWeights = DEFAULT_WEIGHTS,
): number {
  const dsc = m["M-DSC"] ?? 0;
  const rcv = m["M-RCV"] ?? 0;
  const tcv = m["M-TCV"] ?? 0;
  const reu = m["M-REU"] ?? 0;
  const drf = m["M-DRF"] ?? 0;
  const vel = m["M-VEL"] ?? 0;
  const corr = m["M-CORR"] ?? 0;

  let sum =
    weights.DSC * dsc +
    weights.RCV * rcv +
    weights.TCV * tcv +
    weights.REU * reu +
    weights.DRFinv * (100 - drf) +
    weights.VELnorm * velNorm(vel, weights.velK);

  if (weights.corr && weights.corr > 0) {
    sum += weights.corr * (corr * 100);
  }

  return Math.round(sum);
}

/**
 * Compute the *raw* (unrounded) composite — useful for the analysis tool when
 * measuring score spread without rounding noise. Not used by the dashboard.
 */
export function computeMaturityRaw(
  m: MetricMap,
  weights: MaturityWeights = DEFAULT_WEIGHTS,
): number {
  const dsc = m["M-DSC"] ?? 0;
  const rcv = m["M-RCV"] ?? 0;
  const tcv = m["M-TCV"] ?? 0;
  const reu = m["M-REU"] ?? 0;
  const drf = m["M-DRF"] ?? 0;
  const vel = m["M-VEL"] ?? 0;
  const corr = m["M-CORR"] ?? 0;
  let sum =
    weights.DSC * dsc + weights.RCV * rcv + weights.TCV * tcv +
    weights.REU * reu + weights.DRFinv * (100 - drf) +
    weights.VELnorm * velNorm(vel, weights.velK);
  if (weights.corr && weights.corr > 0) sum += weights.corr * (corr * 100);
  return sum;
}

/* ---------------------------------------------------------------------------
 * WEIGHTED ROLL-UP HELPER
 *   The dashboard rolls maturity up as the *unweighted mean of child indices*,
 *   then Math.round()s (suite = mean of UXer M-MAT; org = mean of suite M-MAT).
 *   This helper generalizes that: optionally weight children (e.g. by ticket
 *   count) — pass equal weights to reproduce the dashboard's plain mean.
 *
 *   Returns the rounded roll-up to match the monolith (which Math.round()s).
 * ------------------------------------------------------------------------- */
export function rollUpMaturity(
  childIndices: number[],
  childWeights?: number[],
): number {
  if (!childIndices.length) return 0;
  if (!childWeights) {
    const mean = childIndices.reduce((a, b) => a + b, 0) / childIndices.length;
    return Math.round(mean);
  }
  if (childWeights.length !== childIndices.length) {
    throw new Error("rollUpMaturity: childWeights length must match childIndices");
  }
  const wsum = childWeights.reduce((a, b) => a + b, 0);
  if (wsum === 0) return 0;
  const num = childIndices.reduce((a, v, i) => a + v * childWeights[i], 0);
  return Math.round(num / wsum);
}

/* ---------------------------------------------------------------------------
 * Weight-set utilities for the sensitivity tool and the what-if UI.
 * ------------------------------------------------------------------------- */

/** Sum of the six headline weights + optional corr (excludes velK, which is a
 *  scaling constant, not a weight). Useful to display "weights sum to X". */
export function weightSum(w: MaturityWeights): number {
  return (
    w.DSC + w.RCV + w.TCV + w.REU + w.DRFinv + w.VELnorm + (w.corr ?? 0)
  );
}

/**
 * Renormalize the headline weights so they sum to `target` (default 1),
 * preserving velK. Lets the what-if UI keep a valid simplex as the user drags
 * sliders, and lets the analysis express "add CORR, fund it by trimming" sets.
 */
export function normalizeWeights(
  w: MaturityWeights,
  target = 1,
): MaturityWeights {
  const s = weightSum(w);
  if (s === 0) return { ...w };
  const k = target / s;
  return {
    DSC: w.DSC * k,
    RCV: w.RCV * k,
    TCV: w.TCV * k,
    REU: w.REU * k,
    DRFinv: w.DRFinv * k,
    VELnorm: w.VELnorm * k,
    corr: (w.corr ?? 0) * k,
    velK: w.velK,
  };
}
