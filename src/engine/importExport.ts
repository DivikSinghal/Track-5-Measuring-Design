/* =============================================================================
 * Track 5 — W8 import/export helpers (CSV parsing + column mapping + deep-link map)
 * -----------------------------------------------------------------------------
 * Pure, dependency-free helpers consumed by Track5Unified.tsx (W8 Phase-3).
 * NONE of this touches the metric MODEL (weights/bands/formulas/roll-up). It only
 * shapes raw rows so they can be fed to the W7 seam `validateInputRecord`, and it
 * provides the metric -> documentation anchor map for deep-linking.
 *
 * This module is type-checked (the monolith is @ts-nocheck). No new dependencies:
 * the CSV parser is hand-rolled and handles quoted fields, escaped quotes ("")
 * and embedded commas/newlines.
 * ===========================================================================*/

/* ---------------------------------------------------------------------------
 * CSV parser. RFC-4180-ish: comma-separated, double-quote quoting, "" escapes a
 * literal quote inside a quoted field, fields may contain commas/newlines when
 * quoted. Returns a list of rows (each a string[]). Blank trailing lines are
 * dropped. Pure — no Date/random/I-O.
 * ------------------------------------------------------------------------- */
export function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  let field = "";
  let row: string[] = [];
  let inQuotes = false;
  const src = String(text ?? "").replace(/\r\n?/g, "\n"); // normalize line endings
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (inQuotes) {
      if (c === '"') {
        if (src[i + 1] === '"') { field += '"'; i++; } // escaped quote
        else inQuotes = false;
      } else {
        field += c;
      }
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === ",") {
      row.push(field); field = "";
    } else if (c === "\n") {
      row.push(field); field = "";
      rows.push(row); row = [];
    } else {
      field += c;
    }
  }
  // flush the last field/row (unless the input ended on a clean newline)
  if (field.length > 0 || row.length > 0) { row.push(field); rows.push(row); }
  // drop fully-empty rows (e.g. a trailing blank line)
  return rows.filter(r => !(r.length === 1 && r[0].trim() === ""));
}

/* ---------------------------------------------------------------------------
 * Contract fields the column-mapping UI exposes. Meta + the four track blocks
 * expressed as dotted paths so a flat CSV column can target a nested key.
 * ------------------------------------------------------------------------- */
export interface MapField { key: string; label: string; group: string; }
export const CSV_FIELDS: MapField[] = [
  { key: "ticket_id", label: "ticket_id", group: "Meta" },
  { key: "uxer_name", label: "uxer_name", group: "Meta" },
  { key: "uxer_id", label: "uxer_id", group: "Meta" },
  { key: "uxer_role", label: "uxer_role", group: "Meta" },
  { key: "suite", label: "suite", group: "Meta" },
  { key: "sprint", label: "sprint", group: "Meta" },
  { key: "type", label: "type", group: "Meta" },
  { key: "status", label: "status", group: "Meta" },

  { key: "track1.context_synthesis", label: "track1.context_synthesis", group: "Track 1" },
  { key: "track1.persona", label: "track1.persona", group: "Track 1" },
  { key: "track1.user_goals", label: "track1.user_goals", group: "Track 1" },
  { key: "track1.competitive", label: "track1.competitive", group: "Track 1" },

  { key: "track2.ia_updated", label: "track2.ia_updated", group: "Track 2" },
  { key: "track2.journeys_generated", label: "track2.journeys_generated", group: "Track 2" },
  { key: "track2.lowfi_explored", label: "track2.lowfi_explored", group: "Track 2" },

  { key: "track3.total_elements", label: "track3.total_elements", group: "Track 3" },
  { key: "track3.compliant_elements", label: "track3.compliant_elements", group: "Track 3" },
  { key: "track3.drift_elements", label: "track3.drift_elements", group: "Track 3" },
  { key: "track3.total_components", label: "track3.total_components", group: "Track 3" },
  { key: "track3.reused_components", label: "track3.reused_components", group: "Track 3" },
  { key: "track3.custom_components", label: "track3.custom_components", group: "Track 3" },
  { key: "track3.ds_gaps_detected", label: "track3.ds_gaps_detected", group: "Track 3" },

  { key: "track4.design_code_correlation", label: "track4.design_code_correlation", group: "Track 4" },
  { key: "track4.feasibility_validated", label: "track4.feasibility_validated", group: "Track 4" },
  { key: "track4.churn_events", label: "track4.churn_events", group: "Track 4" },
  { key: "track4.ds_tickets_raised_early", label: "track4.ds_tickets_raised_early", group: "Track 4" },
  { key: "track4.ds_tickets_raised_late", label: "track4.ds_tickets_raised_late", group: "Track 4" },
];

/** Normalize a header cell for fuzzy matching: lowercase, strip non-alphanumerics. */
const normHeader = (h: string): string => String(h ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");

/**
 * Best-guess auto-mapping: for each contract field, find the header index whose
 * normalized text matches the field's leaf name (or the full dotted path). Returns
 * a map fieldKey -> headerIndex (or -1 when no confident match). Deterministic.
 */
export function autoMap(headers: string[]): Record<string, number> {
  const normed = headers.map(normHeader);
  const out: Record<string, number> = {};
  for (const f of CSV_FIELDS) {
    const leaf = f.key.includes(".") ? f.key.split(".")[1] : f.key;
    const dotted = normHeader(f.key);
    const leafN = normHeader(leaf);
    let idx = normed.findIndex(h => h === dotted);          // exact dotted (e.g. "track3totalelements")
    if (idx < 0) idx = normed.findIndex(h => h === leafN);  // exact leaf (e.g. "totalelements")
    if (idx < 0) idx = normed.findIndex(h => h.includes(leafN) && leafN.length >= 4); // contains
    out[f.key] = idx;
  }
  return out;
}

/**
 * Build a raw nested record from one CSV data row using the column mapping. Only
 * mapped (index >= 0) and non-empty cells are written, so a CSV lacking Track 3/4
 * columns yields a record with no track3/track4 — letting the simulate toggle (via
 * validateInputRecord opts) fill them, exactly like the JSON/JIRA paths. Values are
 * left as raw strings; the W7 normalizer coerces them ("true"/"1"/numeric strings).
 */
export function rowToRaw(
  row: string[],
  mapping: Record<string, number>,
): Record<string, any> {
  const raw: Record<string, any> = {};
  for (const f of CSV_FIELDS) {
    const idx = mapping[f.key];
    if (idx == null || idx < 0) continue;
    const cell = row[idx];
    if (cell == null || String(cell).trim() === "") continue;
    const val = String(cell).trim();
    if (f.key.includes(".")) {
      const [blk, leaf] = f.key.split(".");
      (raw[blk] ??= {})[leaf] = val;
    } else {
      raw[f.key] = val;
    }
  }
  return raw;
}

/* ---------------------------------------------------------------------------
 * Deep-link map: metric id -> documentation anchor id. The Docs metrics list
 * renders one block per metric with id="doc-metric-<ID>"; MetricDetail links to it.
 * ------------------------------------------------------------------------- */
export const docAnchorFor = (metricId: string): string => `doc-metric-${metricId}`;
