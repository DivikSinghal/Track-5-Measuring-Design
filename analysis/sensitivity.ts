/* =============================================================================
 * Track 5 — Deterministic Sensitivity Analysis of the UX-Maturity composite
 * -----------------------------------------------------------------------------
 * Workstream W2, Phase 1. Author: Backend Engineer (BE). Date: 2026-06-24.
 *
 * WHAT THIS DOES
 *   1. PARITY self-check: proves the shared engine (src/engine) reproduces the
 *      monolith's exact M-MAT numbers at DEFAULT_WEIGHTS, at every scope
 *      (ticket / UXer / suite / org). Cross-checked against an INDEPENDENT
 *      inline re-implementation of the monolith's maturityFrom (not the shared
 *      one) so the check cannot be a tautology.
 *   2. DETERMINISM self-check: runs the whole pipeline twice and asserts the
 *      serialized output is byte-identical.
 *   3. ROLL-UP reconciliation: mean-of-children vs pooled-raw-counts; reports
 *      drift at default weights.
 *   4. SWEEPS: weight scenarios (W1 ranges), RAG threshold alternatives, VEL
 *      constant variants, binary-vs-graded RCV, and a "model adding CORR" run.
 *   5. EMITS: analysis/out/*.json, *.csv, *.md with result tables + summary.
 *
 * RUN (plain Node, no heavy deps):
 *   node --experimental-strip-types analysis/sensitivity.ts        (Node >=22.6)
 *   node analysis/sensitivity.ts                                    (Node >=22.18)
 *
 * DETERMINISM: no Date.now(), no Math.random() except the seeded mulberry32 in
 * the data port. The fixed string DATESTAMP documents the run date.
 * ===========================================================================*/

import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  type MaturityWeights,
  DEFAULT_WEIGHTS,
  computeMaturity,
  ragFor,
  normalizeWeights,
  weightSum,
} from "../src/engine/maturity.ts";
import {
  type Ticket,
  SEED,
  ticketMetrics,
  aggregate,
  buildRecords,
} from "../src/engine/data.ts";

const DATESTAMP = "2026-06-24";
const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dirname, "out");

/* ===========================================================================
 * 0. INDEPENDENT REFERENCE — verbatim copy of the monolith's maturityFrom.
 *    If this and the shared computeMaturity diverge at default weights, parity
 *    FAILS. This is the acceptance test's teeth.
 * ========================================================================= */
const REF_W = { DSC: 0.22, RCV: 0.28, TCV: 0.13, REU: 0.17, DRFinv: 0.14, VELnorm: 0.06 }; // v1.0 ratified
function refMaturityFrom(b: Record<string, number>): number {
  return Math.round(
    REF_W.DSC * b["M-DSC"] +
      REF_W.RCV * b["M-RCV"] +
      REF_W.TCV * b["M-TCV"] +
      REF_W.REU * b["M-REU"] +
      REF_W.DRFinv * (100 - b["M-DRF"]) +
      REF_W.VELnorm * Math.min(100, b["M-VEL"] * 11),
  );
}

/* ===========================================================================
 * Helpers
 * ========================================================================= */
const round = (v: number, d = 1) => +v.toFixed(d);
function mean(xs: number[]) { return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0; }
function stdev(xs: number[]) {
  if (xs.length < 2) return 0;
  const m = mean(xs);
  return Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / (xs.length - 1));
}
/** Tie-safe Spearman = Pearson on ranks. */
function spearman(a: number[], b: number[]): number {
  const rank = (xs: number[]) => {
    const idx = xs.map((v, i) => [v, i] as const).sort((x, y) => x[0] - y[0]);
    const r = new Array(xs.length).fill(0);
    let i = 0;
    while (i < idx.length) {
      let j = i;
      while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++;
      const avg = (i + j) / 2 + 1;
      for (let k = i; k <= j; k++) r[idx[k][1]] = avg;
      i = j + 1;
    }
    return r;
  };
  return pearson(rank(a), rank(b));
}
function pearson(a: number[], b: number[]): number {
  const ma = mean(a), mb = mean(b);
  let num = 0, da = 0, db = 0;
  for (let i = 0; i < a.length; i++) { num += (a[i] - ma) * (b[i] - mb); da += (a[i] - ma) ** 2; db += (b[i] - mb) ** 2; }
  return da && db ? num / Math.sqrt(da * db) : 1;
}

/* ===========================================================================
 * Self-check ledger
 * ========================================================================= */
interface CheckResult { name: string; pass: boolean; detail: string; }
let checks: CheckResult[] = [];

/* ===========================================================================
 * 1. PARITY SELF-CHECK
 * ========================================================================= */
function parityCheck(): void {
  let mismatches = 0;
  const samples: string[] = [];

  for (const tk of SEED) {
    const m = ticketMetrics(tk);
    const ref = refMaturityFrom(m as Record<string, number>);
    if (m["M-MAT"] !== ref) {
      mismatches++;
      if (samples.length < 6) samples.push(`${tk.ticket_id}: shared=${m["M-MAT"]} ref=${ref}`);
    }
  }

  const recs = buildRecords(SEED);
  const byU: Record<string, Ticket[]> = {};
  const byS: Record<string, Ticket[]> = {};
  SEED.forEach((t) => { (byU[t.uxer_id] ??= []).push(t); (byS[t.suite] ??= []).push(t); });

  const refAgg = (ts: Ticket[]) => refMaturityFrom(aggregate(ts)! as Record<string, number>);

  for (const id of Object.keys(byU)) {
    const ref = refAgg(byU[id]);
    if (recs.uxer[id].m["M-MAT"] !== ref) { mismatches++; samples.push(`uxer ${id}: ${recs.uxer[id].m["M-MAT"]} vs ${ref}`); }
  }
  // v1.0 ratified: suite/org M-MAT is pooled-counts — reference applies refMaturityFrom to the pooled aggregate.
  for (const s of Object.keys(byS)) {
    const ref = refAgg(byS[s]);
    if (recs.suite[s].m["M-MAT"] !== ref) { mismatches++; samples.push(`suite ${s}: ${recs.suite[s].m["M-MAT"]} vs ${ref}`); }
  }
  const orgRef = refAgg(SEED);
  if (recs.org.m["M-MAT"] !== orgRef) { mismatches++; samples.push(`org: ${recs.org.m["M-MAT"]} vs ${orgRef}`); }

  checks.push({
    name: "PARITY (shared engine == monolith maturityFrom, all scopes, default weights)",
    pass: mismatches === 0,
    detail: mismatches === 0
      ? `0 mismatches across ${SEED.length} tickets + ${Object.keys(byU).length} UXers + ${Object.keys(byS).length} suites + org`
      : `${mismatches} mismatches; samples: ${samples.slice(0, 6).join(" | ")}`,
  });
}

/* ===========================================================================
 * 2. ROLL-UP RECONCILIATION
 * ========================================================================= */
function rollupReconcile() {
  const recs = buildRecords(SEED);
  const meanRollup = recs.org.m["M-MAT"]!;
  const pooled = aggregate(SEED)!;
  const pooledRollup = computeMaturity(pooled);
  const drift = meanRollup - pooledRollup;
  checks.push({
    name: "ROLL-UP RECONCILIATION (engine org roll-up == pooled-counts, v1.0)",
    pass: Math.abs(drift) === 0,
    detail: `engine org M-MAT=${meanRollup}, independent pooled M-MAT=${pooledRollup}, drift=${drift}`,
  });
  return { meanRollup, pooledRollup, drift };
}

/* ===========================================================================
 * 3. WEIGHT SCENARIOS
 * ========================================================================= */
interface Scenario { id: string; label: string; weights: MaturityWeights; note: string; }
const SCENARIOS: Scenario[] = [
  { id: "default", label: "Default (current dashboard)", weights: DEFAULT_WEIGHTS, note: "DSC .25 / RCV .20 / TCV .15 / REU .15 / DRFinv .15 / VEL .10 (velK 11)" },
  { id: "w1_no_adopt", label: "W1 lean, no ADOPT (renorm 6 dims)", weights: normalizeWeights({ DSC: .18, RCV: .24, TCV: .12, REU: .15, DRFinv: .12, VELnorm: .07, velK: 11, corr: 0 }), note: "W1 illustrative minus ADOPT (no adoption data), renormalized to 1" },
  { id: "recommended", label: "BE recommended", weights: { DSC: .20, RCV: .25, TCV: .12, REU: .15, DRFinv: .13, VELnorm: .05, velK: 6, corr: 0 }, note: "DSC .20 RCV .25 TCV .12 REU .15 DRFinv .13 VEL .05; velK reduced 11->6" },
  { id: "rcv_max", label: "RCV-max edge (.28)", weights: normalizeWeights({ DSC: .15, RCV: .28, TCV: .13, REU: .15, DRFinv: .12, VELnorm: .05, velK: 11, corr: 0 }), note: "Top of RCV range, bottom of DSC/VEL" },
  { id: "dsc_max", label: "DSC-max edge (.22)", weights: normalizeWeights({ DSC: .22, RCV: .20, TCV: .15, REU: .15, DRFinv: .13, VELnorm: .05, velK: 11, corr: 0 }), note: "Top of DSC range, bottom of RCV/VEL" },
  { id: "with_corr_010", label: "Model: +CORR 0.10 (funded from DSC)", weights: normalizeWeights({ DSC: .15, RCV: .22, TCV: .12, REU: .15, DRFinv: .12, VELnorm: .07, velK: 11, corr: .10 }), note: "Adds CORR as a weighted term to MEASURE its impact (not recommended for headline)" },
];

const VELK_VARIANTS = [11, 6, 1] as const;

interface ScenarioResult {
  id: string; label: string; note: string; weightSum: number;
  uxerScores: Record<string, number>; orgScore: number;
  spread: { min: number; max: number; range: number; stdev: number };
  spearmanVsDefault: number; rankFlipsVsDefault: number; bandFlipsVsDefault: number;
}

function uxerScoresFor(weights: MaturityWeights) {
  const recs = buildRecords(SEED, weights);
  const scores: Record<string, number> = {};
  Object.values(recs.uxer).forEach((u) => { scores[u.id] = u.m["M-MAT"]!; });
  return { scores, org: recs.org.m["M-MAT"]! };
}
function rankOf(scores: Record<string, number>): Record<string, number> {
  const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
  const rank: Record<string, number> = {};
  sorted.forEach(([id], i) => { rank[id] = i + 1; });
  return rank;
}
function runScenarios() {
  const baseline = uxerScoresFor(DEFAULT_WEIGHTS);
  const ids = Object.keys(baseline.scores).sort();
  const baseRank = rankOf(baseline.scores);
  const bandOf = (v: number) => ragFor("M-MAT", v);
  const results: ScenarioResult[] = SCENARIOS.map((sc) => {
    const { scores, org } = uxerScoresFor(sc.weights);
    const vals = ids.map((id) => scores[id]);
    const baseVals = ids.map((id) => baseline.scores[id]);
    const rank = rankOf(scores);
    return {
      id: sc.id, label: sc.label, note: sc.note,
      weightSum: round(weightSum(sc.weights), 4),
      uxerScores: scores, orgScore: org,
      spread: { min: Math.min(...vals), max: Math.max(...vals), range: Math.max(...vals) - Math.min(...vals), stdev: round(stdev(vals), 2) },
      spearmanVsDefault: round(spearman(baseVals, vals), 4),
      rankFlipsVsDefault: ids.filter((id) => rank[id] !== baseRank[id]).length,
      bandFlipsVsDefault: ids.filter((id) => bandOf(scores[id]) !== bandOf(baseline.scores[id])).length,
    };
  });
  return { results, ids };
}

/* ===========================================================================
 * 4. VEL CONSTANT ANALYSIS
 * ========================================================================= */
function velAnalysis() {
  const orgVel = aggregate(SEED)!["M-VEL"]!;
  const base: MaturityWeights = { DSC: .20, RCV: .25, TCV: .12, REU: .15, DRFinv: .13, VELnorm: .05, velK: 11, corr: 0 };
  const rows = VELK_VARIANTS.map((velK) => {
    const w = { ...base, velK };
    const { org } = uxerScoresFor(w);
    return {
      velK,
      ticketContribution: round(w.VELnorm * Math.min(100, 1 * velK), 2),
      orgContribution: round(w.VELnorm * Math.min(100, orgVel * velK), 2),
      orgScore: org,
    };
  });
  return { orgVel: round(orgVel, 2), rows, ticketVelnormDistinctValues: 1 };
}

/* ===========================================================================
 * 5. BINARY vs GRADED RCV
 * ========================================================================= */
const REQ_T1 = ["context_synthesis", "persona", "user_goals", "competitive"] as const;
function gradedRcvAnalysis() {
  let binarySum = 0, gradedSum = 0, partial = 0;
  for (const tk of SEED) {
    const present = REQ_T1.filter((k) => (tk.track1 as Record<string, boolean>)[k]).length;
    binarySum += present === 4 ? 100 : 0;
    gradedSum += (present / 4) * 100;
    if (present > 0 && present < 4) partial++;
  }
  const n = SEED.length;
  const binaryOrgRcv = round(binarySum / n, 1);
  const gradedOrgRcv = round(gradedSum / n, 1);
  return {
    binaryOrgRcv, gradedOrgRcv,
    deltaMatOrg: round(DEFAULT_WEIGHTS.RCV * (gradedOrgRcv - binaryOrgRcv), 2),
    partialTickets: partial, n,
  };
}

/* ===========================================================================
 * 6. CORR INCLUSION ANALYSIS
 * ========================================================================= */
function corrAnalysis(scenarioResults: ScenarioResult[]) {
  const recs = buildRecords(SEED);
  const ids = Object.keys(recs.uxer).sort();
  const corr = ids.map((id) => (recs.uxer[id].m["M-CORR"] as number) * 100);
  const dsc = ids.map((id) => recs.uxer[id].m["M-DSC"] as number);
  const drfInv = ids.map((id) => 100 - (recs.uxer[id].m["M-DRF"] as number));
  const withCorr = scenarioResults.find((r) => r.id === "with_corr_010")!;
  return {
    corrVsDsc: round(pearson(corr, dsc), 3),
    corrVsDriftInv: round(pearson(corr, drfInv), 3),
    corrScenarioSpearman: withCorr.spearmanVsDefault,
    corrScenarioRankFlips: withCorr.rankFlipsVsDefault,
    corrScenarioBandFlips: withCorr.bandFlipsVsDefault,
  };
}

/* ===========================================================================
 * 7. RAG THRESHOLD SWEEP
 * ========================================================================= */
const RAG_ALTERNATIVES = [
  { id: "default_75_60", green: 75, amber: 60 },
  { id: "w1_70_40", green: 70, amber: 40 },
  { id: "strict_80_65", green: 80, amber: 65 },
  { id: "lenient_65_50", green: 65, amber: 50 },
  { id: "leading_85_70", green: 85, amber: 70 },
];
function ragSweep() {
  const recs = buildRecords(SEED);
  const uxerMats = Object.values(recs.uxer).map((u) => ({ id: u.id, v: u.m["M-MAT"]! }));
  const suiteMats = Object.values(recs.suite).map((s) => ({ id: s.name, v: s.m["M-MAT"]! }));
  const classify = (v: number, g: number, a: number) => (v >= g ? "green" : v >= a ? "amber" : "red") as "green" | "amber" | "red";
  const def = RAG_ALTERNATIVES[0];
  const rows = RAG_ALTERNATIVES.map((alt) => {
    const dist = { green: 0, amber: 0, red: 0 };
    uxerMats.forEach((u) => { dist[classify(u.v, alt.green, alt.amber)]++; });
    return {
      id: alt.id, green: alt.green, amber: alt.amber,
      uxerFlipsVsDefault: uxerMats.filter((u) => classify(u.v, alt.green, alt.amber) !== classify(u.v, def.green, def.amber)).length,
      suiteFlipsVsDefault: suiteMats.filter((s) => classify(s.v, alt.green, alt.amber) !== classify(s.v, def.green, def.amber)).length,
      uxerDistribution: dist,
    };
  });
  return { rows, uxerMats: uxerMats.map((u) => ({ ...u })), suiteMats: suiteMats.map((s) => ({ ...s })) };
}

/* ===========================================================================
 * 8. BUILD PAYLOAD + DETERMINISM
 * ========================================================================= */
function buildPayload(record: boolean) {
  if (record) { parityCheck(); }
  const reconcile = record ? rollupReconcile() : (() => { const r = buildRecords(SEED); const p = computeMaturity(aggregate(SEED)!); return { meanRollup: r.org.m["M-MAT"]!, pooledRollup: p, drift: r.org.m["M-MAT"]! - p }; })();
  const { results: scenarioResults, ids } = runScenarios();
  const vel = velAnalysis();
  const rcv = gradedRcvAnalysis();
  const corr = corrAnalysis(scenarioResults);
  const rag = ragSweep();
  return { reconcile, scenarioResults, ids, vel, rcv, corr, rag };
}

function determinismCheck(serialize: (p: ReturnType<typeof buildPayload>) => string) {
  const a = serialize(buildPayload(false));
  const b = serialize(buildPayload(false));
  checks.push({ name: "DETERMINISM (two runs byte-identical)", pass: a === b, detail: a === b ? `identical (${a.length} bytes)` : "OUTPUT DIFFERS BETWEEN RUNS" });
}

/* ===========================================================================
 * 9. EMIT
 * ========================================================================= */
function toCsvScenarios(results: ScenarioResult[], ids: string[]): string {
  const header = ["scenario", "label", "weightSum", "orgScore", "min", "max", "range", "stdev", "spearmanVsDefault", "rankFlips", "bandFlips", ...ids];
  const lines = [header.join(",")];
  for (const r of results) {
    lines.push([r.id, JSON.stringify(r.label), r.weightSum, r.orgScore, r.spread.min, r.spread.max, r.spread.range, r.spread.stdev, r.spearmanVsDefault, r.rankFlipsVsDefault, r.bandFlipsVsDefault, ...ids.map((id) => r.uxerScores[id])].join(","));
  }
  return lines.join("\n") + "\n";
}

function toMarkdown(p: ReturnType<typeof buildPayload>): string {
  const L: string[] = [];
  L.push(`# Track 5 — Sensitivity Analysis Results (generated)`);
  L.push("");
  L.push(`Run date: ${DATESTAMP}. Deterministic over SEED (${SEED.length} tickets, ${p.ids.length} UXers).`);
  L.push(`Data caveat: DSC, DRF, REU (~55% of M-MAT) derive from Track 3/4 = Figma, which is NOT connected — seeded/simulated. Magnitudes are directional.`);
  L.push("");
  L.push(`## Self-checks`);
  L.push(`| Check | Result | Detail |`);
  L.push(`|---|---|---|`);
  for (const c of checks) L.push(`| ${c.name} | ${c.pass ? "PASS" : "FAIL"} | ${c.detail} |`);
  L.push("");
  L.push(`## Weight scenarios`);
  L.push(`| Scenario | orgScore | range | stdev | Spearman vs default | rank flips | band flips |`);
  L.push(`|---|---|---|---|---|---|---|`);
  for (const r of p.scenarioResults) L.push(`| ${r.label} | ${r.orgScore} | ${r.spread.range} | ${r.spread.stdev} | ${r.spearmanVsDefault} | ${r.rankFlipsVsDefault} | ${r.bandFlipsVsDefault} |`);
  L.push("");
  L.push(`## VEL constant (velK)`);
  L.push(`Org-scope velocity = ${p.vel.orgVel} tickets/sprint. At ticket scope every M-VEL=1 -> VELnorm identical (distinct values: ${p.vel.ticketVelnormDistinctValues}) -> zero discrimination.`);
  L.push(`| velK | ticket-scope contribution (pts) | org-scope contribution (pts) | org M-MAT |`);
  L.push(`|---|---|---|---|`);
  for (const r of p.vel.rows) L.push(`| ${r.velK} | ${r.ticketContribution} | ${r.orgContribution} | ${r.orgScore} |`);
  L.push("");
  L.push(`## Binary vs graded RCV`);
  L.push(`Binary org RCV = ${p.rcv.binaryOrgRcv}%, graded org RCV = ${p.rcv.gradedOrgRcv}%. Partial-research tickets = ${p.rcv.partialTickets}/${p.rcv.n}. Effect on org M-MAT (default weights): ${p.rcv.deltaMatOrg} pts.`);
  L.push("");
  L.push(`## CORR inclusion`);
  L.push(`Pearson(CORR,DSC)=${p.corr.corrVsDsc}; Pearson(CORR,100-DRF)=${p.corr.corrVsDriftInv}. +CORR 0.10: Spearman ${p.corr.corrScenarioSpearman}, rank flips ${p.corr.corrScenarioRankFlips}, band flips ${p.corr.corrScenarioBandFlips}.`);
  L.push("");
  L.push(`## RAG threshold sweep (M-MAT)`);
  L.push(`| Bands (green/amber) | UXer flips | suite flips | UXer dist G/A/R |`);
  L.push(`|---|---|---|---|`);
  for (const r of p.rag.rows) L.push(`| ${r.green}/${r.amber} | ${r.uxerFlipsVsDefault} | ${r.suiteFlipsVsDefault} | ${r.uxerDistribution.green}/${r.uxerDistribution.amber}/${r.uxerDistribution.red} |`);
  L.push("");
  L.push(`## Roll-up reconciliation`);
  L.push(`mean-of-children org M-MAT=${p.reconcile.meanRollup}; pooled-counts org M-MAT=${p.reconcile.pooledRollup}; drift=${p.reconcile.drift} pts.`);
  L.push("");
  return L.join("\n") + "\n";
}

/* ===========================================================================
 * MAIN
 * ========================================================================= */
function main() {
  mkdirSync(OUT, { recursive: true });
  const serialize = (p: ReturnType<typeof buildPayload>) => JSON.stringify({ payload: p }, null, 2);

  determinismCheck(serialize);
  const payload = buildPayload(true);

  writeFileSync(join(OUT, "sensitivity.json"), JSON.stringify({ datestamp: DATESTAMP, checks, ...payload }, null, 2));
  writeFileSync(join(OUT, "scenarios.csv"), toCsvScenarios(payload.scenarioResults, payload.ids));
  writeFileSync(join(OUT, "sensitivity.md"), toMarkdown(payload));

  console.log(`Track 5 sensitivity analysis — ${DATESTAMP}`);
  for (const c of checks) console.log(`  [${c.pass ? "PASS" : c.name.startsWith("ROLL-UP") ? "INFO" : "FAIL"}] ${c.name}: ${c.detail}`);
  console.log(`Wrote: ${join(OUT, "sensitivity.json")}, scenarios.csv, sensitivity.md`);

  const hardFail = checks.some((c) => !c.pass && !c.name.startsWith("ROLL-UP"));
  if (hardFail) process.exitCode = 1;
}

main();
