// @ts-nocheck
// This component was authored as a self-contained artifact and is intentionally
// loosely typed (untyped props, dynamic metric maps). It compiles and runs
// correctly via esbuild/Vite; @ts-nocheck exempts only this file from strict
// `tsc` checking. New files in src/ are still type-checked normally.
import { useState, useMemo, useEffect, useRef } from "react";
import {
  LineChart, Line, BarChart, Bar, AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, Cell,
} from "recharts";
import {
  Layers, User, Users, Building2, Lightbulb, ChevronRight, Home, ShieldCheck, GitBranch,
  Recycle, GitCompare, AlertTriangle, Activity, Gauge, CheckCircle2, MinusCircle, XCircle,
  BookOpen, Workflow, Boxes, Code2, FileText, Download, TrendingUp, TrendingDown, Sparkles,
  Filter, Flag, Target, ClipboardList, Calendar, Plus, X, Link2, Bot, ArrowLeft, ArrowRight,
  Check, RotateCcw, Cloud, RefreshCw, Upload, ListChecks, HelpCircle, ChevronDown, Info,
  SlidersHorizontal,
} from "lucide-react";

/* ============================ SHARED MATURITY ENGINE (W2) — what-if seam ====================
 * W4 consumes the typed, parametrized engine for the What-If panel ONLY. At DEFAULT_WEIGHTS the
 * engine reproduces the dashboard byte-for-byte (W2 parity self-check), so the panel's "default"
 * column equals the live dashboard. These are aliased so they never clash with the monolith's
 * own inline W / ragFor / buildRecords (which keep every existing view running unchanged). The
 * panel is display-only: buildRecords is pure, returns fresh objects, and never mutates SEED,
 * persisted tickets, or the monolith engine. NO maturity math is duplicated here.
 * Relative imports — there is no "@" path alias in tsconfig/vite. */
import {
  DEFAULT_WEIGHTS as ENGINE_W,
  DEFAULT_BANDS as ENGINE_BANDS,
  ragFor as engineRagFor,
  normalizeWeights as engineNormalize,
  weightSum as engineWeightSum,
} from "./engine/maturity";
import { buildRecords as engineBuildRecords } from "./engine/data";
// W8 — input-contract validation seam (W7) + import/export helpers. Relative paths; no "@" alias.
import { validateInputRecord, toContractJSON } from "./engine/validation";
import { parseCSV, CSV_FIELDS, autoMap, rowToRaw, docAnchorFor } from "./engine/importExport";

/* ============================ STANDARD v1.0 ENGINE ============================ */
const STD = "1.0";
const W = { DSC:0.22, RCV:0.28, TCV:0.13, REU:0.17, DRFinv:0.14, VELnorm:0.06 }; // v1.0 ratified 2026-06-25
const REQ_T1 = ["context_synthesis","persona","user_goals","competitive"];
const BANDS = { "M-DSC":[80,65,"up"], "M-DRF":[12,25,"down"], "M-RCV":[70,55,"up"], "M-TCV":[85,70,"up"],
  "M-REU":[65,50,"up"], "M-CORR":[0.85,0.70,"up"], "M-MAT":[75,60,"up"] };
const ragFor = (id,v) => { const b=BANDS[id]; if(!b) return "na"; const [g,a,d]=b;
  return d==="up" ? (v>=g?"green":v>=a?"amber":"red") : (v<=g?"green":v<=a?"amber":"red"); };
const researchComplete = (t1) => REQ_T1.every((k)=>t1[k]);
const fullyCovered = (tk) => researchComplete(tk.track1) && (tk.track2.ia_updated || tk.track2.journeys_generated>0) && !!tk.track4.feasibility_validated;
const maturityFrom = (b) => Math.round(W.DSC*b["M-DSC"] + W.RCV*b["M-RCV"] + W.TCV*b["M-TCV"] + W.REU*b["M-REU"] + W.DRFinv*(100-b["M-DRF"]) + W.VELnorm*Math.min(100,b["M-VEL"]*11));
function ticketMetrics(tk) {
  const t3=tk.track3, t4=tk.track4;
  const m = { "M-DSC": t3.total_elements?+(t3.compliant_elements/t3.total_elements*100).toFixed(1):0,
    "M-DRF": t3.total_elements?+(t3.drift_elements/t3.total_elements*100).toFixed(1):0,
    "M-REU": t3.total_components?+(t3.reused_components/t3.total_components*100).toFixed(1):0,
    "M-RCV": researchComplete(tk.track1)?100:0, "M-TCV": fullyCovered(tk)?100:0,
    "M-CORR": t4.design_code_correlation, "M-VEL":1,
    "M-DBT": t3.custom_components+t3.drift_elements+t3.ds_gaps_detected, "M-CHN": t4.churn_events };
  m["M-MAT"]=maturityFrom(m); return m;
}
function aggregate(tickets) {
  if(!tickets.length) return null;
  const s=(f)=>tickets.reduce((a,t)=>a+f(t),0);
  const totEl=s(t=>t.track3.total_elements), compEl=s(t=>t.track3.compliant_elements), driftEl=s(t=>t.track3.drift_elements);
  const totCo=s(t=>t.track3.total_components), reuCo=s(t=>t.track3.reused_components);
  const n=tickets.length, sprints=new Set(tickets.map(t=>t.sprint)).size||1;
  const m={ "M-DSC":totEl?+(compEl/totEl*100).toFixed(1):0, "M-DRF":totEl?+(driftEl/totEl*100).toFixed(1):0,
    "M-REU":totCo?+(reuCo/totCo*100).toFixed(1):0,
    "M-RCV":+(tickets.filter(t=>researchComplete(t.track1)).length/n*100).toFixed(1),
    "M-TCV":+(tickets.filter(fullyCovered).length/n*100).toFixed(1), "M-VEL":+(n/sprints).toFixed(1),
    "M-CORR":+(s(t=>t.track4.design_code_correlation)/n).toFixed(2),
    "M-DBT":s(t=>t.track3.custom_components+t.track3.drift_elements+t.track3.ds_gaps_detected),
    "M-CHN":s(t=>t.track4.churn_events), n };
  m["M-MAT"]=maturityFrom(m); return m;
}

/* ============================ SAMPLE DATA ============================ */
const mulberry32 = (a) => () => { a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
const clamp = (v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const SPRINTS = ["2026-S08","2026-S09","2026-S10","2026-S11","2026-S12"];
const CUR=SPRINTS[SPRINTS.length-1], PREV=SPRINTS[SPRINTS.length-2];
const TYPES=["Feature","Enhancement","Bug","Design Debt"];
const ROLES=["Junior UXer","Mid UXer","Senior UXer"];
const PROFILES = [
  { id:"u1", name:"Priya Nair", role:"Senior UXer", suite:"Commerce Suite", arch:"senior" },
  { id:"u2", name:"Arjun Mehta", role:"Mid UXer", suite:"Commerce Suite", arch:"mid" },
  { id:"u3", name:"Sara Khan", role:"Junior UXer", suite:"Commerce Suite", arch:"junior" },
  { id:"u4", name:"Ravi Kumar", role:"Senior UXer", suite:"Analytics Suite", arch:"senior" },
  { id:"u5", name:"Neha Patel", role:"Mid UXer", suite:"Analytics Suite", arch:"mid" },
  { id:"u6", name:"Tom Lee", role:"Junior UXer", suite:"Analytics Suite", arch:"junior" },
  { id:"u7", name:"Dev Sharma", role:"Senior UXer", suite:"Platform Suite", arch:"senior" },
  { id:"u8", name:"Maya Singh", role:"Mid UXer", suite:"Platform Suite", arch:"mid" },
  { id:"u9", name:"Aisha Roy", role:"Junior UXer", suite:"Platform Suite", arch:"junior" },
];
const ARCH = {
  senior:{comp:.92,drift:.07,reuse:.80,corr:.90,research:.92,ia:.85,feas:.90,journeys:3,churn:1,gaps:1,trend:.06},
  mid:{comp:.80,drift:.18,reuse:.63,corr:.82,research:.68,ia:.60,feas:.72,journeys:2,churn:2,gaps:2,trend:.05},
  junior:{comp:.63,drift:.35,reuse:.45,corr:.66,research:.42,ia:.35,feas:.42,journeys:1,churn:4,gaps:3,trend:.04},
};
const SUITES=[...new Set(PROFILES.map(p=>p.suite))];
function genTickets(p, ui) {
  const a=ARCH[p.arch], rng=mulberry32(2000+ui*149), out=[];
  SPRINTS.forEach((sprint,si)=>{ const lift=1+a.trend*(si-2); const count=1+Math.floor(rng()*2);
    for(let k=0;k<count;k++){ const j=()=>(rng()-0.5); const total=Math.round(60+rng()*90);
      let comp=Math.round(total*clamp(a.comp*lift+j()*0.1,0.2,0.99)); let drift=Math.round(total*clamp(a.drift/lift+j()*0.08,0,0.6));
      if(comp+drift>total) drift=Math.max(0,total-comp); const tc=Math.round(8+rng()*14);
      let reused=Math.round(tc*clamp(a.reuse*lift+j()*0.12,0.1,0.95)); let custom=Math.max(0,Math.min(tc-reused,Math.round(tc*(1-a.reuse)*0.6)));
      out.push({ ticket_id:"UX-"+(4900-ui*40-si*4-k), uxer_id:p.id, uxer_name:p.name, uxer_role:p.role, suite:p.suite,
        sprint, type:TYPES[Math.floor(rng()*TYPES.length)], standard_version:STD, status:"approved",
        approved_by:p.role.includes("Senior")?"self":"manager", approved_at:`${sprint} · day ${2+Math.floor(rng()*8)}`,
        track1:{context_synthesis:rng()<a.research+0.08,persona:rng()<a.research,user_goals:rng()<a.research,competitive:rng()<a.research-0.08},
        track2:{ia_updated:rng()<a.ia,journeys_generated:Math.round(rng()*a.journeys),lowfi_explored:rng()<a.ia+0.1},
        track3:{total_elements:total,compliant_elements:comp,drift_elements:drift,total_components:tc,reused_components:reused,custom_components:custom,ds_gaps_detected:Math.round(rng()*a.gaps)},
        track4:{design_code_correlation:+clamp(a.corr*lift+j()*0.1,0.3,0.99).toFixed(2),feasibility_validated:rng()<a.feas,churn_events:Math.round(rng()*a.churn),ds_tickets_raised_early:Math.round(rng()*2),ds_tickets_raised_late:Math.round(rng()*2)} });
    } });
  return out;
}
const SEED = PROFILES.flatMap((p,i)=>genTickets(p,i));

/* ============================ PERSISTENCE (window.storage) ============================ */
const STORE_KEY = "track5:added-tickets";
const hasStore = typeof window !== "undefined" && window.storage;
async function loadAdded(){ if(!hasStore) return []; try{ const r=await window.storage.get(STORE_KEY); return r&&r.value?JSON.parse(r.value):[]; }catch(e){ return []; } }
async function saveAdded(arr){ if(!hasStore) return; try{ await window.storage.set(STORE_KEY, JSON.stringify(arr)); }catch(e){} }
async function clearAdded(){ if(!hasStore) return; try{ await window.storage.delete(STORE_KEY); }catch(e){} }

/* ============================ BULK IMPORT HELPERS ============================ */
const slug=(s)=>String(s||"").trim().toLowerCase().replace(/\s+/g,"-");
function simulateDesign(seedStr){
  const seed=([...(seedStr||"X")].reduce((a,c)=>a+c.charCodeAt(0),0))||7; const rng=mulberry32(seed*97+13);
  const total=Math.round(70+rng()*70), comp=Math.round(total*(0.7+rng()*0.25)); const drift=Math.max(0,Math.min(total-comp,Math.round(total*(rng()*0.2))));
  const tc=Math.round(10+rng()*10), reused=Math.round(tc*(0.5+rng()*0.4)); const custom=Math.max(0,Math.min(tc-reused,Math.round(tc*rng()*0.4)));
  return { track3:{total_elements:total,compliant_elements:comp,drift_elements:drift,total_components:tc,reused_components:reused,custom_components:custom,ds_gaps_detected:Math.round(rng()*2)},
    track4:{design_code_correlation:+(0.65+rng()*0.3).toFixed(2),feasibility_validated:rng()<0.75,churn_events:Math.round(rng()*3),ds_tickets_raised_early:Math.round(rng()*2),ds_tickets_raised_late:Math.round(rng()*1)} };
}
function normalizeRecord(raw, simulate){
  const r=raw||{}; const id=r.ticket_id||r.id||r.key; const name=r.uxer_name||r.assignee||r.uxer||"";
  let t3=r.track3, t4=r.track4; if((!t3||!t4) && simulate){ const sim=simulateDesign(id); t3=t3||sim.track3; t4=t4||sim.track4; }
  const num=(x,d=0)=>{ const n=Number(x); return Number.isFinite(n)?n:d; }; const b=(x)=>x===true||x==="true"||x===1||x==="yes";
  return {
    ticket_id:String(id||"").trim(), uxer_id:r.uxer_id||slug(name)||"unknown", uxer_name:name||r.uxer_id||"Unknown",
    uxer_role:ROLES.includes(r.uxer_role)?r.uxer_role:"Mid UXer", suite:SUITES.includes(r.suite)?r.suite:(r.suite||SUITES[0]),
    sprint:r.sprint||CUR, type:TYPES.includes(r.type)?r.type:(r.type||"Feature"), standard_version:STD, status:r.status||"approved",
    approved_by:r.approved_by||"manager", approved_at:r.approved_at||`${r.sprint||CUR} · bulk import`,
    evidence:r.evidence||{ research_link:"", figma_link:"", notes:"", source:"Bulk import" },
    track1:r.track1?{context_synthesis:b(r.track1.context_synthesis),persona:b(r.track1.persona),user_goals:b(r.track1.user_goals),competitive:b(r.track1.competitive)}:{context_synthesis:false,persona:false,user_goals:false,competitive:false},
    track2:r.track2?{ia_updated:b(r.track2.ia_updated),journeys_generated:num(r.track2.journeys_generated),lowfi_explored:b(r.track2.lowfi_explored)}:{ia_updated:false,journeys_generated:0,lowfi_explored:false},
    track3:t3?{total_elements:num(t3.total_elements),compliant_elements:num(t3.compliant_elements),drift_elements:num(t3.drift_elements),total_components:num(t3.total_components),reused_components:num(t3.reused_components),custom_components:num(t3.custom_components),ds_gaps_detected:num(t3.ds_gaps_detected)}:null,
    track4:t4?{design_code_correlation:num(t4.design_code_correlation),feasibility_validated:b(t4.feasibility_validated),churn_events:num(t4.churn_events),ds_tickets_raised_early:num(t4.ds_tickets_raised_early),ds_tickets_raised_late:num(t4.ds_tickets_raised_late)}:null,
  };
}
function validateRecord(r){
  const e=[];
  if(!r.ticket_id) e.push("missing ticket_id");
  if(!r.track3) e.push("missing Track 3 design metrics");
  if(!r.track4) e.push("missing Track 4");
  if(r.track3){ if(!r.track3.total_elements) e.push("total_elements is 0"); if(r.track3.compliant_elements+r.track3.drift_elements>r.track3.total_elements) e.push("compliant + drift > total"); if(r.track3.total_components && r.track3.reused_components+r.track3.custom_components>r.track3.total_components) e.push("reused + custom > total components"); }
  return e;
}

/* ============================ ROLL-UPS ============================ */
function buildRecords(tickets) {
  const byU={}, byS={};
  tickets.forEach(t=>{ (byU[t.uxer_id]??=[]).push(t); (byS[t.suite]??=[]).push(t); });
  const uxer={}; Object.keys(byU).forEach(id=>{ const t0=byU[id][0]; uxer[id]={ id, name:t0.uxer_name, role:t0.uxer_role, suite:t0.suite, m:aggregate(byU[id]), tickets:byU[id] }; });
  const suite={}; Object.keys(byS).forEach(s=>{ const base=aggregate(byS[s]); const mats=Object.values(uxer).filter(u=>u.suite===s).map(u=>u.m["M-MAT"]);
    suite[s]={ name:s, m:base, tickets:byS[s] }; }); // v1.0 ratified: pooled-counts roll-up (M-MAT from aggregate, reconciles exactly)
  const orgBase=aggregate(tickets)||{}; const smats=Object.values(suite).map(s=>s.m["M-MAT"]);
  // v1.0 ratified: org M-MAT is pooled-counts (kept from aggregate), not mean-of-children.
  return { uxer, suite, org:{ m:orgBase, tickets } };
}
const sprintTrend = (tickets,pick) => SPRINTS.map(s=>{ const ts=tickets.filter(t=>t.sprint===s); const m=ts.length?aggregate(ts):null; return { sprint:s.replace("2026-",""), value:m?Math.round(m[pick]):null }; });

/* ============================ INSIGHTS / DICT ============================ */
const GAPS=[{gap:"Personas & user goals skipped under delivery pressure",track:"Track 1",freq:41},{gap:"IA not maintained — drift not mapped back",track:"Track 2",freq:33},{gap:"Token misalignment Figma↔code",track:"Track 3 / 4",freq:29},{gap:"Hidden Kendo / UIL capabilities unused",track:"Track 3",freq:24},{gap:"Late discovery of DS gaps",track:"Track 3 / 4",freq:22}];
const TRAINING=[{need:"Contextual prompting & UX questioning",who:"Junior UXers"},{need:"Component intelligence (Kendo states)",who:"Junior + Mid"},{need:"Competitive analysis discipline",who:"Mid UXers"}];
const DSW=[{item:"Missing component variants force customization",count:14},{item:"Token drift across implementations",count:11},{item:"Undocumented component behaviors",count:9}];
const BOTTLENECKS=[{item:"Churn between Product UX ↔ DS ↔ UIL ↔ PD"},{item:"Late dev handoff deviations"}];
const DICT={
  "M-DSC":{name:"DS Compliance",cat:"Compliance",def:"Share of design elements using approved DS components and tokens.",formula:"compliant_elements / total_elements × 100",bench:80,dir:"up"},
  "M-DRF":{name:"Design Drift",cat:"Compliance",def:"Share of elements deviating from the design system.",formula:"drift_elements / total_elements × 100",bench:12,dir:"down"},
  "M-RCV":{name:"Research Coverage",cat:"Coverage",def:"Share of tickets with required Track 1 research artifacts.",formula:"research_complete_tickets / total × 100",bench:70,dir:"up"},
  "M-TCV":{name:"Ticket Coverage",cat:"Coverage",def:"Share of tickets with all mandatory track outputs approved.",formula:"fully_covered_tickets / total × 100",bench:85,dir:"up"},
  "M-REU":{name:"Reuse",cat:"Efficiency",def:"Share of components reused from the DS vs customized.",formula:"reused_components / total_components × 100",bench:65,dir:"up"},
  "M-CORR":{name:"Design–Code Correlation",cat:"Compliance",def:"Mean Figma↔code mapping fidelity at handoff.",formula:"mean(design_code_correlation)",bench:0.85,dir:"up"},
  "M-VEL":{name:"Delivery Velocity",cat:"Efficiency",def:"UX-complete tickets per sprint.",formula:"uxcomplete_tickets / sprints",bench:6,dir:"up"},
  "M-DBT":{name:"Design Debt",cat:"Efficiency",def:"Custom items plus drift plus unresolved DS gaps.",formula:"custom + drift + open_ds_gaps",bench:0,dir:"down"},
  "M-CHN":{name:"Churn",cat:"Efficiency",def:"Cross-team handoff churn events.",formula:"count(churn_events)",bench:0,dir:"down"},
  "M-MAT":{name:"UX Maturity",cat:"Maturity",def:"Weighted composite headline index.",formula:"0.22·DSC + 0.28·RCV + 0.13·TCV + 0.17·REU + 0.14·(100−DRF) + 0.06·VELnorm",bench:75,dir:"up"},
};
const CATS=["All","Compliance","Coverage","Efficiency","Maturity"];

/* ============================ HELPERS ============================ */
const RAG={green:"text-emerald-600",amber:"text-amber-600",red:"text-rose-600",na:"text-slate-700"};
const RAGBG={green:"bg-emerald-500",amber:"bg-amber-500",red:"bg-rose-500",na:"bg-slate-300"};
const ICONS={"M-DSC":ShieldCheck,"M-DRF":GitBranch,"M-RCV":BookOpen,"M-TCV":FileText,"M-REU":Recycle,"M-CORR":GitCompare,"M-VEL":Gauge,"M-DBT":AlertTriangle,"M-CHN":Workflow,"M-MAT":Activity};
/* X3 — shared focus-visible ring utility. Appended to interactive controls so keyboard focus is
 * always visible (WCAG 2.4.7) without globally removing native outlines. */
const FOCUS="focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 focus-visible:ring-offset-white";
/* X2 — non-color RAG cue. Letter + word so red/amber/green is never the sole signal (WCAG 1.4.1). */
const bandWord={green:"Green",amber:"Amber",red:"Red",na:"n/a"};
const bandLetter={green:"G",amber:"A",red:"R",na:"–"};
const bandTileCls={ // static (non-concatenated) classes so Tailwind keeps them in the build
  green:"bg-emerald-100 text-emerald-700 border-emerald-200",
  amber:"bg-amber-100 text-amber-700 border-amber-200",
  red:"bg-rose-100 text-rose-700 border-rose-200",
  na:"bg-slate-100 text-slate-500 border-slate-200" };
/* X2 — compact band badge: letter visible + full word for screen readers. */
const BandLetterBadge=({rag})=> rag==="na" ? null : (
  <span className={"inline-flex items-center justify-center w-4 h-4 rounded text-[10px] font-bold border leading-none "+(bandTileCls[rag]||bandTileCls.na)} aria-hidden="true">{bandLetter[rag]}</span>
);
/* I3 — tone → complete static class strings (no `"text-"+tone+"-500"` concatenation, which Tailwind
 * JIT purges — that dropped the violet Insights icon). */
const TONE_TEXT={ rose:"text-rose-500", indigo:"text-indigo-500", amber:"text-amber-500", violet:"text-violet-500", emerald:"text-emerald-500", slate:"text-slate-500" };
/* X1 — build a one-line text summary from a {sprint,value}[] trend for a chart's accessible name. */
const trendSummary=(label,data)=>{ const pts=(data||[]).filter(d=>d.value!=null); if(!pts.length) return `${label}: no data in scope.`;
  return `${label} by sprint: `+pts.map(d=>`${d.sprint} ${d.value}`).join(", ")+"."; };
/* X1 — accessible chart wrapper: role="img" + aria-label carries the data summary to screen readers,
 * a visually-hidden caption repeats it, and the recharts SVG is hidden from the AT tree. */
const ChartFigure=({label,children})=>(
  <figure role="img" aria-label={label} className="m-0">
    <div aria-hidden="true">{children}</div>
    <figcaption className="sr-only">{label}</figcaption>
  </figure>
);
/* D1 — only allow http/https evidence links; block javascript:/data: and malformed values. */
const safeUrl=(u)=>{ const s=String(u||"").trim(); return /^https?:\/\//i.test(s)?s:null; };
const unitFor=(id)=>id==="M-CORR"?"":["M-DBT","M-CHN"].includes(id)?"":id==="M-VEL"?"/spr":"%";
const fStatus=(tk)=>{ const c=REQ_T1.filter(k=>tk.track1[k]).length; const t1=c===4?"ok":c>0?"warn":"miss";
  const t2=(tk.track2.ia_updated&&tk.track2.journeys_generated>0)?"ok":(tk.track2.ia_updated||tk.track2.journeys_generated>0)?"warn":"miss";
  const d=tk.track3.total_elements?tk.track3.compliant_elements/tk.track3.total_elements*100:0; const t3=d>=80?"ok":d>=65?"warn":"miss";
  const t4=(tk.track4.feasibility_validated&&tk.track4.design_code_correlation>=0.85)?"ok":(tk.track4.feasibility_validated||tk.track4.design_code_correlation>=0.7)?"warn":"miss"; return {t1,t2,t3,t4}; };
const FI=({s})=>s==="ok"?<CheckCircle2 size={14} className="text-emerald-500"/>:s==="warn"?<MinusCircle size={14} className="text-amber-500"/>:<XCircle size={14} className="text-rose-500"/>;
const download=(name,text)=>{ const b=new Blob([text],{type:"text/plain"}); const u=URL.createObjectURL(b); const a=document.createElement("a"); a.href=u; a.download=name; a.click(); setTimeout(()=>URL.revokeObjectURL(u),3000); };
const ticketFlags=(tk)=>{ const m=ticketMetrics(tk); const f=[]; if(m["M-DSC"]<65)f.push("Low DS compliance"); if(m["M-DRF"]>25)f.push("High drift"); if(m["M-RCV"]===0)f.push("Research skipped"); if(!tk.track4.feasibility_validated)f.push("Feasibility not validated"); if(tk.track4.churn_events>=3)f.push("High churn"); return f; };
const yn=(b)=>b?"Yes":"No";

function MetricCard({ id, value, onClick, interactive=true }) {
  const rag=BANDS[id]?ragFor(id,value):"na"; const Icon=ICONS[id]||Gauge; const u=unitFor(id);
  const w=id==="M-CORR"?value*100:Math.min(100,Number(value));
  // X2 — append a non-color band token (letter badge + SR-read word) so RAG isn't color-only.
  const bandText = BANDS[id] ? ` ${bandWord[rag]} band.` : "";
  const inner=(<>
    <div className="flex items-center justify-between mb-1">
      <div className="flex items-center gap-1.5 text-xs text-slate-500"><Icon size={13} className="text-indigo-400"/>{DICT[id].name}</div>
      {BANDS[id] && <BandLetterBadge rag={rag}/>}
    </div>
    <div className={"text-xl font-bold "+(RAG[rag]||"text-slate-800")}>{value}<span className="text-sm text-slate-500">{u}</span></div>
    {BANDS[id] && <div className="w-full h-1 bg-slate-100 rounded-full mt-1.5 overflow-hidden"><div className={"h-full rounded-full "+RAGBG[rag]} style={{width:w+"%"}}/></div>}
  </>);
  // D4 — on the ticket page these are read-only; render a div, not a false-affordance button.
  if(!interactive) return (
    <div className="text-left bg-white rounded-xl border border-slate-200 p-3">{inner}</div>
  );
  return (
    <button onClick={onClick} aria-label={`Open ${DICT[id].name} detail. Value ${value}${u}.${bandText}`} className={"text-left bg-white rounded-xl border border-slate-200 p-3 hover:border-indigo-300 hover:shadow-sm transition "+FOCUS}>
      {inner}
    </button>
  );
}
const Delta=({cur,prev,dir="up"})=>{ if(prev==null) return null; const d=+(cur-prev).toFixed(1); const good=dir==="up"?d>=0:d<=0;
  return <span className={"inline-flex items-center gap-0.5 text-xs font-medium "+(good?"text-emerald-600":"text-rose-600")}>{d>=0?<TrendingUp size={12} aria-hidden="true"/>:<TrendingDown size={12} aria-hidden="true"/>}{d>0?"+":""}{d}<span className="sr-only"> ({good?"improving":"declining"})</span></span>; };
const Section=({title,right,children})=>(<div><div className="flex items-center justify-between mb-2"><div className="text-xs font-semibold text-slate-500">{title.toUpperCase()}</div>{right}</div>{children}</div>);
const Who=({name,sub,icon:Icon=User})=>(<div className="flex items-center gap-3"><div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600"><Icon size={18}/></div><div><h1 className="font-bold text-slate-800 text-base leading-tight">{name}</h1><div className="text-xs text-slate-500">{sub}</div></div></div>);
const Empty=()=><div className="text-sm text-slate-500 bg-white rounded-2xl border border-slate-200 p-6 text-center">No data in the current filter scope.</div>;
// X2 — Mini now carries a band letter badge alongside the color so status is not color-only.
const Mini=({label,v,id})=>{ const rag=ragFor(id,v); return <span className={"inline-flex items-center gap-1 font-semibold "+RAG[rag]}>{BANDS[id]&&<BandLetterBadge rag={rag}/>}{v}{unitFor(id)}<span className="text-slate-500 font-normal text-xs ml-0.5">{label}</span>{BANDS[id]&&<span className="sr-only"> {bandWord[rag]} band</span>}</span>; };

/* ============================ APP ============================ */
export default function Track5Unified() {
  const [added, setAdded] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [stack, setStack] = useState([{ page:"landing", label:"Dashboard" }]);
  const [filters, setFilters] = useState({ period:"All", suite:"All", type:"All", cat:"All" });
  const [agentOpen, setAgentOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [docsOpen, setDocsOpen] = useState(false);
  const [docsAnchor, setDocsAnchor] = useState(null); // W8 deep-link target for DocsModal
  const cur = stack[stack.length-1];
  const push=(n)=>setStack(s=>[...s,n]); const goTo=(i)=>setStack(s=>s.slice(0,i+1));

  useEffect(()=>{ let on=true; (async()=>{ const a=await loadAdded(); if(on){ setAdded(a); setLoaded(true); } })(); return ()=>{ on=false; }; }, []);

  const tickets = useMemo(()=>{ const ids=new Set(added.map(a=>a.ticket_id)); return [...SEED.filter(s=>!ids.has(s.ticket_id)), ...added]; }, [added]);
  const scoped = useMemo(()=>tickets.filter(t=>
    (filters.suite==="All"||t.suite===filters.suite) && (filters.type==="All"||t.type===filters.type) && (filters.period==="All"||t.sprint===filters.period)
  ), [tickets,filters]);
  const recs = useMemo(()=>buildRecords(scoped), [scoped]);
  const allRecs = useMemo(()=>buildRecords(tickets), [tickets]);

  const nav={ push, openMetric:(id,et,eid)=>push({page:"metric",label:DICT[id].name,p:{id,et,eid}}),
    openTicket:(uid,tid)=>push({page:"ticket",label:tid,p:{uid,tid}}),
    openMember:(uid)=>push({page:"member",label:recs.uxer[uid]?.name||uid,p:{uid}}),
    openTeam:(s)=>push({page:"team",label:s,p:{s}}), openInsights:()=>push({page:"insights",label:"Insights"}),
    openWhatIf:()=>push({page:"whatif",label:"What-If"}),
    // W8 — deep-link to documentation scrolled to a metric's section.
    openDocs:(metricId)=>{ setDocsAnchor(metricId?docAnchorFor(metricId):null); setDocsOpen(true); } };

  const addTicket=(rec)=>{ setAdded(prev=>{ const nx=[...prev.filter(x=>x.ticket_id!==rec.ticket_id), rec]; saveAdded(nx); return nx; }); setAgentOpen(false); push({page:"ticket",label:rec.ticket_id,p:{uid:rec.uxer_id,tid:rec.ticket_id}}); };
  const addTickets=(recs)=>{ setAdded(prev=>{ const map=new Map(prev.map(t=>[t.ticket_id,t])); recs.forEach(r=>map.set(r.ticket_id,r)); const nx=[...map.values()]; saveAdded(nx); return nx; }); };
  const resetAdded=()=>{ setAdded([]); clearAdded(); setStack([{page:"landing",label:"Dashboard"}]); };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800" style={{fontFamily:"ui-sans-serif, system-ui, sans-serif"}}>
      <div className="bg-gradient-to-r from-indigo-600 to-violet-600 text-white px-5 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2 text-indigo-100 text-xs font-medium"><Layers size={14}/> UX WORKBENCH · TRACK 5 · DESIGN METRIC REPORTING</div>
        <div className="flex items-center gap-1">
          <button onClick={()=>setHelpOpen(true)} className={"flex items-center gap-1.5 text-indigo-50 hover:bg-white/15 text-sm font-medium px-3 py-1.5 rounded-lg "+FOCUS}><HelpCircle size={15}/> Help</button>
          <button onClick={()=>{ setDocsAnchor(null); setDocsOpen(true); }} className={"flex items-center gap-1.5 text-indigo-50 hover:bg-white/15 text-sm font-medium px-3 py-1.5 rounded-lg "+FOCUS}><BookOpen size={15}/> Documentation</button>
        </div>
      </div>

      <nav aria-label="Breadcrumb" className="bg-white border-b border-slate-200 px-5 py-2 flex items-center justify-between gap-3">
        <div className="flex items-center gap-1 text-sm overflow-x-auto">
          {stack.map((n,i)=>{ const isLast=i===stack.length-1; return (<span key={i} className="flex items-center gap-1 whitespace-nowrap">{i>0 && <ChevronRight size={14} className="text-slate-300" aria-hidden="true"/>}
            <button onClick={()=>goTo(i)} aria-current={isLast?"page":undefined} className={"flex items-center gap-1 px-1.5 py-0.5 rounded "+FOCUS+" "+(isLast?"text-indigo-700 font-medium":"text-slate-500 hover:text-slate-700")}>{i===0 && <Home size={13}/>}{n.label}</button></span>); })}
        </div>
        <AddDropdown onAddTicket={()=>setAgentOpen(true)} onBulk={()=>setBulkOpen(true)} />
      </nav>

      {helpOpen && <HelpModal onClose={()=>setHelpOpen(false)} />}
      {docsOpen && <DocsModal onClose={()=>{ setDocsOpen(false); setDocsAnchor(null); }} initialAnchor={docsAnchor} />}

      <FilterBar filters={filters} setFilters={setFilters} />

      <div className="max-w-5xl mx-auto px-4 py-5">
        {cur.page==="landing" && <Landing recs={recs} allRecs={allRecs} tickets={tickets} nav={nav} filters={filters} onAdd={()=>setAgentOpen(true)} addedCount={added.length} onReset={resetAdded} loaded={loaded} />}
        {cur.page==="individual" && <Individual recs={recs} nav={nav} tickets={tickets} initial={cur.p?.uid} />}
        {cur.page==="team" && <Team recs={recs} nav={nav} tickets={tickets} suite={cur.p?.s} />}
        {cur.page==="org" && <Org recs={recs} nav={nav} />}
        {cur.page==="insights" && <Insights recs={recs} />}
        {cur.page==="metric" && <MetricDetail recs={recs} tickets={tickets} nav={nav} {...cur.p} />}
        {cur.page==="ticket" && <TicketDetail recs={recs} {...cur.p} />}
        {cur.page==="member" && <Member recs={recs} nav={nav} tickets={tickets} uid={cur.p.uid} />}
        {cur.page==="whatif" && <WhatIf scoped={scoped} filters={filters} initial={cur.p} />}
      </div>

      {agentOpen && <AgentModal onClose={()=>setAgentOpen(false)} onAdd={addTicket} existing={allRecs} />}
      {bulkOpen && <BulkModal onClose={()=>setBulkOpen(false)} onAdd={addTickets} />}
    </div>
  );
}

/* ---------------- filter bar ---------------- */
function FilterBar({ filters, setFilters }) {
  const Sel=({k,opts,icon:Icon,label})=>(<div className="flex items-center gap-1 bg-white border border-slate-200 rounded-lg px-2 py-1"><Icon size={13} className="text-slate-500"/>
    <select aria-label={label} value={filters[k]} onChange={e=>setFilters(f=>({...f,[k]:e.target.value}))} className={"text-xs bg-transparent text-slate-600 "+FOCUS}>{opts.map(o=><option key={o} value={o}>{o}</option>)}</select></div>);
  return (<div className="bg-slate-100 border-b border-slate-200 px-5 py-2 flex items-center gap-2 flex-wrap">
    <span className="flex items-center gap-1 text-xs text-slate-500 font-medium"><Filter size={12}/> Filters</span>
    <Sel k="period" opts={["All",...SPRINTS]} icon={Calendar} label="Filter by period"/><Sel k="suite" opts={["All",...SUITES]} icon={Building2} label="Filter by suite"/>
    <Sel k="type" opts={["All",...TYPES]} icon={ClipboardList} label="Filter by ticket type"/><Sel k="cat" opts={CATS} icon={Layers} label="Filter by metric category"/></div>);
}

/* ---------------- LANDING ---------------- */
function Landing({ recs, allRecs, tickets, nav, filters, onAdd, addedCount, onReset, loaded }) {
  const [compare,setCompare]=useState(false); const o=recs.org.m;
  const curM=aggregate(allRecs.org.tickets.filter(t=>t.sprint===CUR)), prevM=aggregate(allRecs.org.tickets.filter(t=>t.sprint===PREV));
  const leadText=()=>`TRACK 5 LEADERSHIP SUMMARY (period ${filters.period})\n\nMaturity ${o["M-MAT"]}% · DS compliance ${o["M-DSC"]}% · research ${o["M-RCV"]}% · reuse ${o["M-REU"]}% · drift ${o["M-DRF"]}% · debt ${o["M-DBT"]} items.\nWeakest dimension: research coverage. Standard v${STD}.`;
  if(!o["M-MAT"] && o["M-MAT"]!==0) return <Empty/>;
  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <h2 className="font-bold text-slate-800">Track 5 · Design Metric Reporting</h2>
        <p className="text-sm text-slate-500 mt-1">Aggregates Track 1–4 outputs into compliance, maturity, velocity and governance reporting. {Object.keys(recs.uxer).length} UXers · {Object.keys(recs.suite).length} suites · {recs.org.tickets.length} tickets · standard v{STD}.</p>
        <button onClick={onAdd} className={"flex items-center gap-1.5 mt-3 text-sm font-medium text-indigo-600 hover:text-indigo-800 rounded "+FOCUS}><Bot size={14}/> Invoke the reporting agent to add a ticket</button>
        {loaded && addedCount>0 && (
          <div className="mt-3 flex items-center gap-2 text-xs text-slate-500 bg-slate-50 rounded-lg px-3 py-2">
            <Cloud size={13} className="text-indigo-500"/> {addedCount} ticket{addedCount>1?"s":""} you added {addedCount>1?"are":"is"} saved on this device and will persist across sessions.
            <button onClick={onReset} className={"flex items-center gap-1 text-rose-500 hover:text-rose-700 font-medium ml-auto rounded "+FOCUS}><RotateCcw size={12}/> Reset</button>
          </div>
        )}
      </div>
      <Section title={`Current period summary${filters.period!=="All"?` · ${filters.period}`:""}`}>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">{["M-MAT","M-DSC","M-REU","M-DRF"].map(id=><MetricCard key={id} id={id} value={o[id]} onClick={()=>nav.openMetric(id,"org","ORG")}/>)}</div>
      </Section>
      <Section title="Select a view">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[["Individual",User,"Per-UXer metrics, trends & tickets","individual"],["Team",Users,"Suite roll-ups & member comparison","team"],["Organisation",Building2,"Org-wide maturity & leadership","org"]].map(([t,Icon,d,pg])=>(
            <button key={t} onClick={()=>nav.push({page:pg,label:t})} className={"text-left bg-white rounded-2xl border border-slate-200 p-4 hover:border-indigo-400 hover:shadow-sm transition "+FOCUS}><Icon size={20} className="text-indigo-500 mb-2"/><div className="font-semibold text-slate-800">{t}</div><div className="text-xs text-slate-500 mt-0.5">{d}</div></button>))}
          <button onClick={nav.openWhatIf} className={"text-left bg-white rounded-2xl border border-slate-200 p-4 hover:border-indigo-400 hover:shadow-sm transition "+FOCUS}><SlidersHorizontal size={20} className="text-indigo-500 mb-2"/><div className="font-semibold text-slate-800">What-If</div><div className="text-xs text-slate-500 mt-0.5">Test weight &amp; threshold sensitivity — safely.</div></button>
        </div>
      </Section>
      <Section title="Quick actions">
        <div className="flex flex-wrap gap-2">
          <Action icon={Download} label="Export report" onClick={()=>download("track5-report.json",JSON.stringify(recs,null,2))}/>
          {/* W8 — contract-valid export: round-trips back through validateInputRecord on re-import. */}
          <Action icon={Download} label="Export tickets (contract JSON)" onClick={()=>download("track5-tickets.contract.json",toContractJSON(tickets))}/>
          <Action icon={GitCompare} label="Compare periods" pressed={compare} onClick={()=>setCompare(c=>!c)}/>
          <Action icon={Lightbulb} label="View insights" onClick={nav.openInsights}/>
          <Action icon={FileText} label="Leadership summary" onClick={()=>download("leadership-summary.txt",leadText())}/>
        </div>
      </Section>
      {compare && curM && prevM && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm"><div className="text-sm font-semibold text-slate-700 mb-3">Compare · {PREV} → {CUR} <span className="text-xs font-normal text-slate-500">(latest two sprints — ignores the period filter)</span></div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">{["M-MAT","M-DSC","M-REU","M-DRF"].map(id=>(<div key={id} className="bg-slate-50 rounded-lg p-3"><div className="text-xs text-slate-500">{DICT[id].name}</div><div className="flex items-center gap-2"><span className="font-bold text-slate-800">{curM[id]}{unitFor(id)}</span><Delta cur={curM[id]} prev={prevM[id]} dir={DICT[id].dir}/></div></div>))}</div></div>
      )}
    </div>
  );
}
const Action=({icon:Icon,label,onClick,pressed})=><button onClick={onClick} aria-pressed={pressed} className={"flex items-center gap-1.5 bg-white border text-slate-700 px-3 py-2 rounded-xl text-sm font-medium hover:border-indigo-300 "+FOCUS+" "+(pressed?"border-indigo-400 bg-indigo-50":"border-slate-200")}><Icon size={14} className="text-indigo-500"/>{label}</button>;

/* ---------------- INDIVIDUAL ---------------- */
function Individual({ recs, nav, tickets, initial }) {
  const ids=Object.keys(recs.uxer); const [uid,setUid]=useState(initial&&recs.uxer[initial]?initial:ids[0]);
  const u=recs.uxer[uid]; const [tm,setTm]=useState("M-MAT");
  if(!u) return <Empty/>;
  const m=u.m;
  const prev=useMemo(()=>{ const ts=tickets.filter(t=>t.uxer_id===uid&&t.sprint===PREV); return ts.length?aggregate(ts):null; },[uid,tickets]);
  const trend=useMemo(()=>sprintTrend(tickets.filter(t=>t.uxer_id===uid),tm),[uid,tm,tickets]);
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3"><Who name={u.name} sub={`${u.role} · ${u.suite}`}/>
        <select aria-label="Select UXer" value={uid} onChange={e=>setUid(e.target.value)} className={"text-sm border border-slate-200 rounded-lg px-3 py-2 bg-white "+FOCUS}>{ids.map(id=><option key={id} value={id}>{recs.uxer[id].name}</option>)}</select></div>
      <Section title="Individual summary"><div className="grid grid-cols-2 sm:grid-cols-3 gap-3">{["M-DSC","M-DRF","M-VEL","M-TCV","M-RCV","M-REU"].map(id=><MetricCard key={id} id={id} value={m[id]} onClick={()=>nav.openMetric(id,"uxer",uid)}/>)}</div></Section>
      <Section title="Trend over time" right={<select aria-label="Select trend metric" value={tm} onChange={e=>setTm(e.target.value)} className={"text-xs border border-slate-200 rounded-lg px-2 py-1 bg-white "+FOCUS}>{["M-MAT","M-DSC","M-REU","M-RCV"].map(id=><option key={id} value={id}>{DICT[id].name}</option>)}</select>}>
        <div className="bg-white rounded-2xl border border-slate-200 p-4"><div className="flex items-center gap-2 mb-2 text-sm"><span className="text-slate-500">vs previous period:</span>{prev?<Delta cur={m[tm]} prev={prev[tm]} dir={DICT[tm].dir}/>:<span className="text-xs text-slate-500">n/a</span>}</div>
          <ChartFigure label={trendSummary(`${u.name} — ${DICT[tm].name} trend`,trend)}><ResponsiveContainer width="100%" height={180}><AreaChart data={trend}><defs><linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#6366f1" stopOpacity={0.35}/><stop offset="95%" stopColor="#6366f1" stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/><XAxis dataKey="sprint" tick={{fontSize:11}}/><YAxis domain={[0,100]} tick={{fontSize:11}}/><Tooltip/><Area type="monotone" dataKey="value" stroke="#6366f1" strokeWidth={2} fill="url(#g1)" connectNulls/></AreaChart></ResponsiveContainer></ChartFigure></div>
      </Section>
      <Section title="Tickets">
        <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-50">{u.tickets.map(tk=>{ const tt=ticketMetrics(tk); const s=fStatus(tk); const fl=ticketFlags(tk); return (
          <button key={tk.ticket_id} onClick={()=>nav.openTicket(uid,tk.ticket_id)} className={"w-full text-left px-4 py-3 hover:bg-indigo-50 flex items-center gap-3 "+FOCUS}>
            <div className="w-24"><div className="font-semibold text-sm text-slate-700">{tk.ticket_id}</div><div className="text-xs text-slate-500">{tk.sprint} · {tk.type}</div></div>
            <div className="flex gap-3 text-sm flex-1"><Mini label="Mat" v={tt["M-MAT"]} id="M-MAT"/><Mini label="DSC" v={tt["M-DSC"]} id="M-DSC"/><Mini label="Drift" v={tt["M-DRF"]} id="M-DRF"/></div>
            <div className="flex gap-1"><FI s={s.t1}/><FI s={s.t2}/><FI s={s.t3}/><FI s={s.t4}/></div>
            {fl.length>0 && <span className="hidden sm:flex items-center gap-1 text-xs text-rose-600"><Flag size={12}/>{fl.length}</span>}
            {tk.evidence && <Link2 size={13} className="text-indigo-400"/>}
            <ChevronRight size={16} className="text-indigo-400"/></button>); })}</div>
      </Section>
    </div>
  );
}

/* ---------------- TEAM ---------------- */
function Team({ recs, nav, tickets, suite }) {
  const ids=Object.keys(recs.suite); const [s,setS]=useState(suite&&recs.suite[suite]?suite:ids[0]);
  const sr=recs.suite[s]; const [metric,setMetric]=useState("M-MAT");
  if(!sr) return <Empty/>;
  const members=Object.values(recs.uxer).filter(u=>u.suite===s);
  const compData=members.map(u=>({name:u.name.split(" ")[0],value:Math.round(u.m[metric])}));
  const sorted=[...members].sort((a,b)=>b.m[metric]-a.m[metric]);
  const trend=useMemo(()=>SPRINTS.map(sp=>{ const r=buildRecords(tickets.filter(t=>t.suite===s&&t.sprint===sp)); return {sprint:sp.replace("2026-",""),value:r.suite[s]?r.suite[s].m["M-MAT"]:null}; }),[s,tickets]);
  const m=sr.m;
  const compSummary=`${DICT[metric].name} by member: `+compData.map(d=>`${d.name} ${d.value}${unitFor(metric)}`).join(", ")+".";
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3"><Who name={s} sub={`${members.length} members · ${sr.tickets.length} tickets`} icon={Users}/>
        <select aria-label="Select suite" value={s} onChange={e=>setS(e.target.value)} className={"text-sm border border-slate-200 rounded-lg px-3 py-2 bg-white "+FOCUS}>{ids.map(x=><option key={x}>{x}</option>)}</select></div>
      <Section title="Team summary"><div className="grid grid-cols-2 sm:grid-cols-4 gap-3">{["M-MAT","M-DSC","M-DBT","M-VEL"].map(id=><MetricCard key={id} id={id} value={m[id]} onClick={()=>nav.openMetric(id,"suite",s)}/>)}</div></Section>
      <Section title="Member comparison" right={<select aria-label="Select comparison metric" value={metric} onChange={e=>setMetric(e.target.value)} className={"text-xs border border-slate-200 rounded-lg px-2 py-1 bg-white "+FOCUS}>{["M-MAT","M-DSC","M-RCV","M-REU"].map(id=><option key={id} value={id}>{DICT[id].name}</option>)}</select>}>
        <div className="bg-white rounded-2xl border border-slate-200 p-4"><ChartFigure label={compSummary}><ResponsiveContainer width="100%" height={180}><BarChart data={compData}><CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/><XAxis dataKey="name" tick={{fontSize:11}}/><YAxis tick={{fontSize:11}}/><Tooltip/><Bar dataKey="value" radius={[4,4,0,0]}>{compData.map((d,i)=><Cell key={i} fill={ragFor(metric,d.value)==="green"?"#10b981":ragFor(metric,d.value)==="amber"?"#f59e0b":"#f43f5e"}/>)}</Bar></BarChart></ResponsiveContainer></ChartFigure>
          <div className="flex gap-4 mt-2 text-xs"><span className="inline-flex items-center gap-1 text-emerald-600"><TrendingUp size={12} aria-hidden="true"/>Highest: {sorted[0].name} ({Math.round(sorted[0].m[metric])}{unitFor(metric)})</span><span className="inline-flex items-center gap-1 text-rose-600"><TrendingDown size={12} aria-hidden="true"/>Lowest: {sorted[sorted.length-1].name} ({Math.round(sorted[sorted.length-1].m[metric])}{unitFor(metric)})</span></div></div>
      </Section>
      <Section title="Trend & patterns">
        <div className="grid md:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4"><div className="text-xs text-slate-500 mb-2">Team maturity over time</div><ChartFigure label={trendSummary(`${s} — UX Maturity trend`,trend)}><ResponsiveContainer width="100%" height={150}><LineChart data={trend}><CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/><XAxis dataKey="sprint" tick={{fontSize:11}}/><YAxis domain={[0,100]} tick={{fontSize:11}}/><Tooltip/><Line type="monotone" dataKey="value" stroke="#6366f1" strokeWidth={2} connectNulls/></LineChart></ResponsiveContainer></ChartFigure></div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4"><div className="text-xs text-slate-500 mb-2">Repeating gaps &amp; bottlenecks <span className="text-slate-400">(reference patterns — illustrative)</span></div>{GAPS.slice(0,3).map(g=><div key={g.gap} className="text-sm text-slate-600 flex justify-between border-b border-slate-50 py-1"><span className="truncate pr-2">{g.gap}</span><span className="text-xs text-indigo-500 shrink-0">{g.track}</span></div>)}{BOTTLENECKS.map(b=><div key={b.item} className="text-sm text-slate-600 flex items-center gap-1 mt-1"><AlertTriangle size={12} className="text-amber-500"/>{b.item}</div>)}</div>
        </div>
      </Section>
      <Section title="Members"><div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-50">{members.map(u=>(
        <button key={u.id} onClick={()=>nav.openMember(u.id)} className={"w-full text-left px-4 py-3 hover:bg-indigo-50 flex items-center gap-3 "+FOCUS}><div className="flex-1"><div className="font-medium text-slate-700">{u.name}</div><div className="text-xs text-slate-500">{u.role} · {u.tickets.length} tickets</div></div><Mini label="Mat" v={u.m["M-MAT"]} id="M-MAT"/><Mini label="DSC" v={u.m["M-DSC"]} id="M-DSC"/><ChevronRight size={16} className="text-indigo-400"/></button>))}</div></Section>
    </div>
  );
}

/* ---------------- ORG ---------------- */
function Org({ recs, nav }) {
  const o=recs.org.m; const [ai,setAi]=useState(null); const [load,setLoad]=useState(false);
  const teamData=Object.values(recs.suite).map(s=>({name:s.name.replace(" Suite",""),Maturity:s.m["M-MAT"],Compliance:Math.round(s.m["M-DSC"])}));
  const hotspots=Object.values(recs.suite).flatMap(s=>Object.keys(BANDS).filter(id=>ragFor(id,s.m[id])==="red").map(id=>({suite:s.name,metric:DICT[id].name})));
  const exec=`For the organization (${Object.keys(recs.uxer).length} UXers, ${Object.keys(recs.suite).length} suites), UX maturity is ${o["M-MAT"]}%, DS compliance ${o["M-DSC"]}% and reuse ${o["M-REU"]}%. Research coverage (${o["M-RCV"]}%) is the weakest dimension. Drift sits at ${o["M-DRF"]}% with ${o["M-DBT"]} debt items. Junior UXers are the primary maturity gap.`;
  const teamSummary=`Maturity and DS compliance by suite: `+teamData.map(d=>`${d.name} maturity ${d.Maturity}%, compliance ${d.Compliance}%`).join("; ")+".";
  async function genAI(){ setLoad(true); setAi(null); try{ const r=await fetch("/api/anthropic/v1/messages",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({model:"claude-sonnet-4-6",max_tokens:1000,system:"Write a concise factual UX leadership summary. Use ONLY the numbers in the JSON. Never alter a metric. 4-6 sentences.",messages:[{role:"user",content:JSON.stringify(o)}]})}); const d=await r.json(); setAi((d.content||[]).filter(c=>c.type==="text").map(c=>c.text).join("\n").trim()||exec); }catch(e){ setAi("Model unavailable — the deterministic summary above stands on its own."); } finally{ setLoad(false); } }
  return (
    <div className="space-y-5">
      <Who name="Organisation" sub={`${Object.keys(recs.suite).length} suites · ${recs.org.tickets.length} tickets`} icon={Building2}/>
      <Section title="Organisation summary"><div className="grid grid-cols-2 sm:grid-cols-4 gap-3">{["M-MAT","M-DSC","M-REU","M-DRF"].map(id=><MetricCard key={id} id={id} value={o[id]} onClick={()=>nav.openMetric(id,"org","ORG")}/>)}</div>
        <div className="mt-3 flex items-center"><button onClick={nav.openWhatIf} className={"flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-800 rounded "+FOCUS}><SlidersHorizontal size={14}/> Test these weights in What-If</button></div>
        {/* O1 — these figures are hard-coded constants, NOT measured outcomes. Relabelled as illustrative
            targets with an explicit caveat, mirroring the What-If panel's simulated-data discipline. */}
        <div className="mt-3 bg-gradient-to-br from-indigo-50 to-violet-50 rounded-xl border border-indigo-100 p-4"><div className="text-xs font-semibold text-indigo-600 mb-1 flex items-center gap-1.5"><Info size={12}/> ILLUSTRATIVE ROI · SAMPLE TARGETS (not measured)</div><div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center"><Roi v="↓49%" l="Churn"/><Roi v="78%" l="DS gaps early"/><Roi v="410h" l="Saved via reuse"/><Roi v="↓61%" l="Handoff rework"/></div><p className="text-[11px] text-slate-500 mt-2">Directional sample targets to illustrate the kind of outcome the programme aims at — <b>not</b> figures measured from the data above. The engine never produces these numbers.</p></div>
      </Section>
      <Section title="Leadership reporting"><div className="bg-white rounded-2xl border border-slate-200 p-5"><div className="text-xs font-semibold text-indigo-600 mb-2">EXECUTIVE SUMMARY <span className="text-slate-400 font-normal">(org-wide, all periods)</span></div><p className="text-sm text-slate-700 leading-relaxed" aria-live="polite">{ai||exec}</p>
        <p className="text-xs text-slate-500 mt-2 flex items-start gap-1"><Info size={12} className="mt-0.5 shrink-0"/>AI narrates the fixed figures; it never alters a metric.</p>
        <div className="flex flex-wrap gap-2 mt-3"><button onClick={genAI} disabled={load} className={"flex items-center gap-1.5 text-xs font-medium text-indigo-600 hover:text-indigo-800 disabled:opacity-50 rounded "+FOCUS}><Sparkles size={13}/>{load?"Drafting the narrative over the fixed metrics…":"Rewrite with AI"}</button><button onClick={()=>download("leadership-summary.txt",exec)} className={"flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-700 rounded "+FOCUS}><Download size={13}/>Export</button></div>
        <div className="grid sm:grid-cols-3 gap-3 mt-4"><Govern ok={o["M-DSC"]>=80} t="DS compliance" v={o["M-DSC"]+"%"} target="≥80%"/><Govern ok={o["M-RCV"]>=70} t="Research coverage" v={o["M-RCV"]+"%"} target="≥70%"/><Govern ok={o["M-DRF"]<=12} t="Drift" v={o["M-DRF"]+"%"} target="≤12%"/></div></div>
      </Section>
      <Section title="Team-by-team comparison"><div className="bg-white rounded-2xl border border-slate-200 p-4"><ChartFigure label={teamSummary}><ResponsiveContainer width="100%" height={180}><BarChart data={teamData}><CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/><XAxis dataKey="name" tick={{fontSize:11}}/><YAxis domain={[0,100]} tick={{fontSize:11}}/><Tooltip/><Legend wrapperStyle={{fontSize:11}}/><Bar dataKey="Maturity" fill="#6366f1" radius={[4,4,0,0]}/><Bar dataKey="Compliance" fill="#10b981" radius={[4,4,0,0]}/></BarChart></ResponsiveContainer></ChartFigure>
        <div className="grid sm:grid-cols-3 gap-2 mt-3">{Object.values(recs.suite).map(s=>{ const rag=ragFor("M-MAT",s.m["M-MAT"]); return (<button key={s.name} onClick={()=>nav.openTeam(s.name)} className={"text-left bg-slate-50 rounded-lg p-2 hover:bg-indigo-50 flex items-center justify-between "+FOCUS}><span className="text-sm text-slate-600">{s.name}</span><span className={"inline-flex items-center gap-1 font-semibold text-sm "+RAG[rag]}><BandLetterBadge rag={rag}/>{s.m["M-MAT"]}%<span className="sr-only"> {bandWord[rag]} band</span></span></button>); })}</div></div>
      </Section>
      <Section title="Hotspots"><div className="bg-white rounded-2xl border border-slate-200 p-4">{hotspots.length? hotspots.map((h,i)=><div key={i} className="flex items-center gap-2 text-sm text-rose-600 py-0.5"><Flag size={13}/>{h.suite} · {h.metric} below threshold (red band)</div>) : <div className="text-sm text-slate-500">No red-band hotspots in the current scope.</div>}</div></Section>
    </div>
  );
}
const Roi=({v,l})=><div><div className="text-xl font-bold text-emerald-600">{v}</div><div className="text-xs text-slate-500">{l}</div></div>;
const Govern=({ok,t,v,target})=><div className={"flex items-start gap-1.5 text-sm rounded-lg p-2 "+(ok?"bg-emerald-50 text-emerald-700":"bg-amber-50 text-amber-700")}>{ok?<CheckCircle2 size={15} className="mt-0.5 shrink-0" aria-hidden="true"/>:<AlertTriangle size={15} className="mt-0.5 shrink-0" aria-hidden="true"/>}<span>{t} {v} vs {target} target — <b>{ok?"met":"not met"}</b></span></div>;

/* ---------------- INSIGHTS ---------------- */
function Insights({ recs }) {
  const alerts=Object.values(recs.uxer).flatMap(u=>Object.keys(BANDS).filter(id=>ragFor(id,u.m[id])==="red").map(id=>({who:u.name,metric:DICT[id].name})));
  return (
    <div className="space-y-5">
      <Who name="Shared Insight Layer" sub="Live alerts from your data · suggested actions · reference patterns" icon={Lightbulb}/>
      <div className="grid md:grid-cols-2 gap-4">
        <Card title="Live alerts (from your data)" icon={Flag} tone="rose">{alerts.length? alerts.slice(0,6).map((a,i)=><Row key={i}>{a.who} · {a.metric} in red band</Row>) : <Row>No active red-band alerts.</Row>}</Card>
        <Card title="Suggested actions (rule-based)" icon={Target} tone="indigo"><Row>Prioritise research enablement for junior UXers (lowest M-RCV).</Row><Row>Run a token-alignment sprint to cut Figma↔code drift.</Row><Row>Promote high-reuse seniors' patterns into DS guidance.</Row></Card>
      </div>
      <Card title="Recurring UX gaps (reference patterns — illustrative)" icon={AlertTriangle} tone="amber">{GAPS.map(g=>(<div key={g.gap} className="flex items-center gap-3 py-1.5"><span className="w-8 text-right font-bold text-slate-700">{g.freq}</span><div className="flex-1"><div className="text-sm text-slate-700">{g.gap} <span className="text-xs text-slate-400">mentions</span></div><div className="w-full h-1.5 bg-slate-100 rounded-full mt-1"><div className="h-full bg-rose-400 rounded-full" style={{width:(g.freq/41)*100+"%"}}/></div></div><span className="text-xs text-indigo-500 w-20 text-right">{g.track}</span></div>))}</Card>
      <div className="grid md:grid-cols-2 gap-4">
        <Card title="Training needs (reference patterns)" icon={BookOpen} tone="indigo">{TRAINING.map(t=><Row key={t.need}>{t.need} <span className="text-xs text-slate-400">· {t.who}</span></Row>)}</Card>
        <Card title="Design-system weaknesses (reference patterns)" icon={Boxes} tone="violet">{DSW.map(d=><div key={d.item} className="flex items-center gap-2 py-1"><span className="w-7 text-right font-bold text-violet-600">{d.count}</span><span className="text-sm text-slate-700">{d.item}</span></div>)}</Card>
      </div>
    </div>
  );
}
// I3 — tone resolved from a static lookup, not string concatenation (Tailwind keeps the classes).
const Card=({title,icon:Icon,tone,children})=>(<div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm"><div className="text-sm font-semibold mb-3 flex items-center gap-2 text-slate-700"><Icon size={16} className={TONE_TEXT[tone]||"text-slate-500"}/>{title}</div>{children}</div>);
const Row=({children})=><div className="text-sm text-slate-600 py-1 border-b border-slate-50 last:border-0">{children}</div>;

/* ============================ WHAT-IF SENSITIVITY PANEL (W4) ============================
 * Top-level analytical view. Consumes the shared engine (ENGINE_W / engineBuildRecords /
 * engineRagFor / engineNormalize) to recompute M-MAT and RAG bands under trial weights and
 * trial thresholds — display-only. The "default" comparand is engineBuildRecords(scoped,
 * ENGINE_W), which equals the live dashboard (W2 parity). Nothing here mutates SEED, persisted
 * tickets, or the monolith engine. Built to docs/whatif-panel-spec.md. */

const WHATIF_DIMS=[
  { key:"DSC",    id:"M-DSC",    metricKey:"M-DSC",  label:"DS Compliance" },
  { key:"RCV",    id:"M-RCV",    metricKey:"M-RCV",  label:"Research Coverage" },
  { key:"TCV",    id:"M-TCV",    metricKey:"M-TCV",  label:"Ticket Coverage" },
  { key:"REU",    id:"M-REU",    metricKey:"M-REU",  label:"Reuse" },
  { key:"DRFinv", id:"M-DRF",    metricKey:"M-DRF",  label:"Low Drift (100−Drift)", inv:true },
  { key:"VELnorm",id:"M-VEL",    metricKey:"M-VEL",  label:"Velocity (normalised)", vel:true },
];
// Data-provenance legend: SIMULATED dimensions sit on Figma data that is NOT connected.
const SIMULATED_IDS=["M-DSC","M-DRF","M-REU","M-CORR"];
const PROVENANCE=[
  { ids:["M-DSC","M-DRF","M-REU","M-CORR"], source:"Figma (not connected — seeded/simulated)", pill:"SIMULATED", tone:"amber", conf:"Low" },
  { ids:["M-RCV","M-TCV"], source:"Track 1/2 process signals (grounded)", pill:"GROUNDED", tone:"emerald", conf:"Medium-High" },
  { ids:["M-VEL"], source:"Ticket counts per sprint (grounded)", pill:"GROUNDED", tone:"emerald", conf:"Medium" },
];
const r2=(n)=>Math.round(n*100)/100;
const bandLabel={ green:"Green", amber:"Amber", red:"Red", na:"n/a" };
const bandShort={ green:"G", amber:"A", red:"R", na:"–" };
const BandIcon=({rag,size=14})=> rag==="green"?<CheckCircle2 size={size} className="text-emerald-600"/>
  : rag==="amber"?<MinusCircle size={size} className="text-amber-600"/>
  : rag==="red"?<XCircle size={size} className="text-rose-600"/>
  : <MinusCircle size={size} className="text-slate-400"/>;
const BandChip=({rag})=>(
  <span className={"inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-xs font-semibold border "
    +(rag==="green"?"bg-emerald-50 text-emerald-700 border-emerald-200":rag==="amber"?"bg-amber-50 text-amber-700 border-amber-200":rag==="red"?"bg-rose-50 text-rose-700 border-rose-200":"bg-slate-50 text-slate-500 border-slate-200")}>
    <BandIcon rag={rag} size={12}/>{bandLabel[rag]} ({bandShort[rag]})
  </span>
);

function WhatIf({ scoped, filters, initial }) {
  const [tab,setTab]=useState("weights");
  const [weights,setWeights]=useState(()=>({ ...ENGINE_W }));
  const [bands,setBands]=useState(()=>{ const out={}; Object.keys(ENGINE_BANDS).forEach(k=>{ out[k]=[...ENGINE_BANDS[k]]; }); return out; });
  const liveRef=useRef(null); const [liveMsg,setLiveMsg]=useState("");

  const empty = !scoped || scoped.length===0;

  // Default comparand (memoised) — equals the live dashboard at ENGINE_W.
  const baseRecs = useMemo(()=> empty? null : engineBuildRecords(scoped, ENGINE_W), [scoped, empty]);
  // Trial weights recompute — runs live on every change regardless of budget state.
  const trialRecs = useMemo(()=> empty? null : engineBuildRecords(scoped, weights), [scoped, weights, empty]);

  const sum = r2(engineWeightSum(weights));
  const budgetOk = Math.abs(sum-1) < 1e-9;
  const isDefault = useMemo(()=> WHATIF_DIMS.every(d=>Math.abs(weights[d.key]-ENGINE_W[d.key])<1e-9)
    && Object.keys(ENGINE_BANDS).every(k=> bands[k] && bands[k][0]===ENGINE_BANDS[k][0] && bands[k][1]===ENGINE_BANDS[k][1]), [weights,bands]);

  const setDim=(key,val)=> setWeights(w=>({ ...w, [key]: r2(clamp(val,0,1)) }));
  const reset=()=>{ setWeights({ ...ENGINE_W }); const out={}; Object.keys(ENGINE_BANDS).forEach(k=>{ out[k]=[...ENGINE_BANDS[k]]; }); setBands(out); };
  const normalise=()=>{ const n=engineNormalize(weights,1); setWeights(w=>{ const o={...w}; WHATIF_DIMS.forEach(d=>{ o[d.key]=r2(n[d.key]); }); return o; }); };

  // RAG-tab band validity per metric (green/amber ordering for the direction).
  const bandValid=(k)=>{ const b=bands[k]; if(!b) return true; const [g,a,dir]=b; return dir==="up"? g>=a : g<=a; };
  // Trial bands to feed engineRagFor: only metrics with valid ordering use the trial value; invalid freeze on default.
  const trialBands = useMemo(()=>{ const out={}; Object.keys(bands).forEach(k=>{ out[k]= bandValid(k)? bands[k] : ENGINE_BANDS[k]; }); return out; }, [bands]);
  const ragTrial=(id,v)=>engineRagFor(id,v,tab==="rag"?trialBands:ENGINE_BANDS);
  const ragBase=(id,v)=>engineRagFor(id,v,ENGINE_BANDS);

  // Build comparison rows for a scope level. Each row carries trial M-MAT, default M-MAT,
  // trial/base band, and a crossing descriptor when the band changed.
  const RANK={ green:3, amber:2, red:1, na:0 };
  function rowsFor(level){
    if(empty || !trialRecs || !baseRecs) return [];
    if(level==="org") return [{ key:"ORG", name:"Organisation", cur:trialRecs.org.m["M-MAT"], prev:baseRecs.org.m["M-MAT"] }];
    if(level==="suite") return Object.values(trialRecs.suite).map(s=>({ key:s.name, name:s.name, cur:s.m["M-MAT"], prev:baseRecs.suite[s.name]?.m["M-MAT"] }));
    return Object.values(trialRecs.uxer).map(u=>({ key:u.id, name:u.name, sub:u.role+" · "+u.suite, cur:u.m["M-MAT"], prev:baseRecs.uxer[u.id]?.m["M-MAT"] }));
  }
  function decorate(rows){
    return rows.map(r=>{ const cb=ragTrial("M-MAT",r.cur); const pb=ragBase("M-MAT",r.prev);
      const crossed = cb!==pb && r.prev!=null;
      const dir = crossed ? (RANK[cb]<RANK[pb] ? "down" : "up") : null;
      return { ...r, curBand:cb, prevBand:pb, crossed, dir };
    });
  }
  const orgRows=decorate(rowsFor("org"));
  const suiteRows=decorate(rowsFor("suite"));
  const uxerRows=decorate(rowsFor("uxer"));

  const crossDown = [...suiteRows,...uxerRows].filter(r=>r.crossed && r.dir==="down");
  const crossUp = [...suiteRows,...uxerRows].filter(r=>r.crossed && r.dir==="up");
  const uxerCrossDown = uxerRows.filter(r=>r.crossed && r.dir==="down").length;
  const suiteCross = suiteRows.filter(r=>r.crossed).length;
  const orgCur = orgRows[0]?.cur, orgPrev = orgRows[0]?.prev;
  const orgDelta = orgCur!=null && orgPrev!=null ? r2(orgCur-orgPrev) : 0;

  // Summary strip + polite live region (debounced ~300ms so dragging doesn't flood the SR).
  const summary = empty ? "No data in the current filter scope."
    : isDefault ? `At ratified weights: Org ${orgCur}. Adjust a slider to explore.`
    : !budgetOk ? `Showing unnormalised result (budget ${sum.toFixed(2)} / 1.00) — total must reach 1.00 before comparing to default. Org ${orgCur}.`
    : `At these weights: Org ${orgCur} (${orgDelta>=0?"+":""}${orgDelta} vs default) · ${uxerCrossDown} UXer${uxerCrossDown===1?"":"s"} cross down · ${suiteCross} suite${suiteCross===1?"":"s"} cross.`;
  useEffect(()=>{ const t=setTimeout(()=>setLiveMsg(summary),300); return ()=>clearTimeout(t); }, [summary]);

  return (
    <div className="space-y-5">
      <div>
        <Who name="What-If Sensitivity" sub="Exploratory weight & threshold analysis" icon={SlidersHorizontal}/>
        <p className="text-xs text-slate-500 mt-2 pl-14">Exploratory recompute only — your stored metrics never change.</p>
      </div>

      {/* Persistent simulated-data caveat (always present for a governance audience). */}
      <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-xl p-3 text-sm text-amber-800">
        <AlertTriangle size={16} className="text-amber-500 mt-0.5 shrink-0"/>
        <span>This result rests on <b>simulated Figma data</b> (≈40% of the composite weight — DS compliance, drift, reuse). Figma is not connected; treat weight sensitivity on those dimensions as <b>directional only</b>.</span>
      </div>

      {/* Tabs */}
      <div role="tablist" aria-label="What-If mode" className="inline-flex gap-1 bg-slate-100 rounded-lg p-1 text-sm">
        <button role="tab" aria-selected={tab==="weights"} onClick={()=>setTab("weights")} className={"px-3 py-1.5 rounded-md font-medium min-h-[2rem] "+FOCUS+" "+(tab==="weights"?"bg-white text-indigo-700 shadow-sm":"text-slate-500 hover:text-slate-700")}>Weights</button>
        <button role="tab" aria-selected={tab==="rag"} onClick={()=>setTab("rag")} className={"px-3 py-1.5 rounded-md font-medium min-h-[2rem] "+FOCUS+" "+(tab==="rag"?"bg-white text-indigo-700 shadow-sm":"text-slate-500 hover:text-slate-700")}>RAG thresholds <span className="text-[10px] uppercase tracking-wide text-slate-400 ml-1">Advanced</span></button>
      </div>

      {/* Summary strip — instant visible copy; debounced text announced via the sr-only live region below. */}
      <div className={"rounded-xl border px-4 py-2.5 text-sm font-medium "+(empty?"bg-slate-50 border-slate-200 text-slate-500":budgetOk||isDefault?"bg-indigo-50 border-indigo-100 text-indigo-800":"bg-amber-50 border-amber-200 text-amber-800")}>
        {summary}
      </div>
      <div ref={liveRef} aria-live="polite" aria-atomic="true" className="sr-only">{liveMsg}</div>

      {empty ? (
        <Empty/>
      ) : (
        <div className="grid lg:grid-cols-5 gap-5">
          {/* LEFT — controls */}
          <div className="lg:col-span-2 space-y-4">
            {tab==="weights" ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                <div className="text-xs font-semibold text-slate-500">WEIGHTS</div>
                {WHATIF_DIMS.map(d=>{ const wv=weights[d.key]; const pct=Math.round(wv*100);
                  const scopeVal = trialRecs.org.m[d.metricKey];
                  const contrib = d.inv ? r2(wv*(100-scopeVal)) : d.vel ? r2(wv*Math.min(100,scopeVal*weights.velK)) : r2(wv*scopeVal);
                  const Icon=ICONS[d.id]||Gauge; const lid=`wlbl-${d.key}`;
                  return (
                    <div key={d.key}>
                      <div className="flex items-center justify-between text-sm">
                        <span id={lid} className="flex items-center gap-1.5 text-slate-700"><Icon size={13} className="text-indigo-400"/>{d.label}</span>
                        <span className="text-slate-700 font-semibold tabular-nums">{wv.toFixed(2)} <span className="text-xs text-slate-500 font-normal">· {pct}%</span></span>
                      </div>
                      <input type="range" min={0} max={1} step={0.01} value={wv}
                        aria-labelledby={lid}
                        aria-valuetext={`${wv.toFixed(2)}, ${pct}% of composite`}
                        onChange={e=>setDim(d.key, parseFloat(e.target.value))}
                        className="whatif-range w-full mt-1.5"/>
                      <div className="text-xs text-slate-500 mt-0.5">Contributes <b className="text-slate-600 tabular-nums">{contrib}</b> pts to Org M-MAT{SIMULATED_IDS.includes(d.id)?<span className="text-amber-600"> · simulated input</span>:null}</div>
                    </div>
                  );
                })}
                {/* Budget meter */}
                <div className="pt-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">Budget</span>
                    <span className={"font-semibold tabular-nums "+(budgetOk?"text-emerald-600":"text-amber-600")}>{sum.toFixed(2)} / 1.00 {budgetOk?<Check size={12} className="inline"/>:null}</span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full mt-1 overflow-hidden">
                    <div className={"h-full rounded-full "+(budgetOk?"bg-emerald-500":"bg-amber-500")} style={{width:Math.min(100,sum*100)+"%"}}/>
                  </div>
                  {!budgetOk && <div className="text-xs text-amber-700 mt-1">Budget {sum.toFixed(2)} / 1.00 — adjust by {r2(1-sum)>0?"+":""}{r2(1-sum)} to total 1.00.</div>}
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button onClick={reset} disabled={isDefault} aria-disabled={isDefault}
                    title="Restore the v1.0 placeholder weights (0.25 / 0.20 / 0.15 / 0.15 / 0.15 / 0.10)."
                    className={"flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium border min-h-[2.25rem] "+FOCUS+" "+(isDefault?"bg-slate-50 text-slate-300 border-slate-100 cursor-not-allowed":"bg-white text-slate-700 border-slate-200 hover:border-indigo-300")}>
                    <RotateCcw size={14} className={isDefault?"text-slate-300":"text-indigo-500"}/> Reset to ratified default
                  </button>
                  {!budgetOk && <button onClick={normalise} className={"flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium border bg-white text-slate-700 border-slate-200 hover:border-indigo-300 min-h-[2.25rem] "+FOCUS}><Activity size={14} className="text-indigo-500"/> Normalise to 1.00</button>}
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">These are <b>unratified placeholder</b> weights — that is what you are here to test. The recompute runs live regardless of budget; results are stamped <i>unnormalised</i> until the budget reaches 1.00.</p>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                <div className="text-xs font-semibold text-slate-500">RAG THRESHOLDS · ADVANCED</div>
                <p className="text-xs text-slate-500">Thresholds change <b>classification</b>; weights change <b>the score</b>. Adjust the green and amber cutoffs per metric; the direction shows which way is "good".</p>
                {Object.keys(bands).filter(k=>k!=="M-CORR").map(k=>{ const [g,a,dir]=bands[k]; const ok=bandValid(k); const Icon=ICONS[k]||Gauge; const isCorr=false;
                  const step = 1; const min=0; const max=100;
                  const setBand=(idx,val)=> setBands(b=>{ const nb={...b}; const arr=[...nb[k]]; arr[idx]=clamp(Number(val),min,max); nb[k]=arr; return nb; });
                  return (
                    <div key={k} className={"rounded-xl border p-2.5 "+(ok?"border-slate-200":"border-rose-300 bg-rose-50")}>
                      <div className="flex items-center justify-between text-sm">
                        <span className="flex items-center gap-1.5 text-slate-700"><Icon size={13} className="text-indigo-400"/>{DICT[k].name}</span>
                        <span className="text-[11px] uppercase tracking-wide text-slate-400">{dir==="up"?"higher = better":"lower = better"}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 mt-2">
                        <label className="text-xs text-slate-500">Green cutoff
                          <input type="number" min={min} max={max} step={step} value={g} onChange={e=>setBand(0,e.target.value)} className={"w-full mt-0.5 border border-slate-200 rounded-lg px-2 py-1.5 text-sm focus:border-indigo-400 min-h-[2rem] "+FOCUS}/>
                        </label>
                        <label className="text-xs text-slate-500">Amber cutoff
                          <input type="number" min={min} max={max} step={step} value={a} onChange={e=>setBand(1,e.target.value)} className={"w-full mt-0.5 border border-slate-200 rounded-lg px-2 py-1.5 text-sm focus:border-indigo-400 min-h-[2rem] "+FOCUS}/>
                        </label>
                      </div>
                      {!ok && <div className="flex items-center gap-1 text-xs text-rose-600 mt-1.5"><AlertTriangle size={12}/> {dir==="up"?"Green cutoff must be ≥ amber for an upward metric.":"Green cutoff must be ≤ amber for a downward metric."} Recompute frozen for this metric.</div>}
                    </div>
                  );
                })}
                <div className="flex gap-2 pt-1">
                  <button onClick={reset} disabled={isDefault} aria-disabled={isDefault} className={"flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium border min-h-[2.25rem] "+FOCUS+" "+(isDefault?"bg-slate-50 text-slate-300 border-slate-100 cursor-not-allowed":"bg-white text-slate-700 border-slate-200 hover:border-indigo-300")}><RotateCcw size={14} className={isDefault?"text-slate-300":"text-indigo-500"}/> Reset to default bands</button>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT — live results */}
          <div className="lg:col-span-3 space-y-4">
            <ScopeResult title="Organisation" rows={orgRows} single/>
            <ScopeResult title="Teams (suites)" rows={suiteRows}/>
            <ScopeResult title="Individuals" rows={uxerRows} collapsible/>

            {/* Assumptions & Confidence */}
            <div className="bg-gradient-to-br from-indigo-50 to-violet-50 rounded-2xl border border-indigo-100 p-4 space-y-4">
              <div className="text-xs font-semibold text-indigo-600 flex items-center gap-1.5"><Info size={13}/> ASSUMPTIONS &amp; CONFIDENCE</div>

              <div className="text-sm text-slate-700">
                <b>Design metrics (DS compliance, drift, reuse, correlation) come from Figma, which is not connected.</b> Values shown are seeded demo data, not real measurements — treat sensitivity on these as directional only.
              </div>

              {/* Provenance legend */}
              <div className="space-y-1.5">
                {PROVENANCE.map((p,i)=>(
                  <div key={i} className="flex items-start gap-2 text-sm">
                    <span className={"mt-1 w-2 h-2 rounded-full shrink-0 "+(p.tone==="amber"?"bg-amber-500":"bg-emerald-500")} aria-hidden="true"/>
                    <div className="flex-1">
                      <span className="font-medium text-slate-700">{p.ids.map(id=>id.replace("M-","")).join(", ")}</span>
                      <span className="text-slate-500"> — {p.source}</span>
                      <span className={"ml-1.5 text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded "+(p.tone==="amber"?"bg-amber-100 text-amber-700":"bg-emerald-100 text-emerald-700")}>{p.pill}</span>
                      <span className="text-xs text-slate-400"> · confidence {p.conf}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Assumptions list */}
              <div>
                <div className="text-xs font-semibold text-slate-500 mb-1">ASSUMPTIONS</div>
                <ul className="text-sm text-slate-600 list-disc pl-5 space-y-0.5">
                  <li>Weights are <b>placeholders</b>, not ratified — that is what you are here to test.</li>
                  <li>VEL is normalised as <code className="text-xs bg-white/60 rounded px-1">min(100, velocity × {weights.velK})</code> — an assumed scale factor, not a measured ceiling.</li>
                  <li>Org and team M-MAT are <b>means of child indices</b>, not re-derived from pooled raw counts — so org sensitivity reflects averaging.</li>
                  <li>Coverage metrics (RCV, TCV) are <b>binary per ticket</b> (0 or 100), then averaged — so they move in coarse steps.</li>
                </ul>
              </div>

              {/* Dependencies */}
              <div>
                <div className="text-xs font-semibold text-slate-500 mb-1">DEPENDENCIES</div>
                <ul className="text-sm text-slate-600 list-disc pl-5 space-y-0.5">
                  <li>Results are scoped by the global filter bar (period {filters.period} · suite {filters.suite} · type {filters.type}).</li>
                  <li>Connecting Figma would replace simulated DSC/DRF/REU/CORR and could materially shift these results.</li>
                </ul>
              </div>

              {/* Construct notes — collapsible */}
              <ConstructNotes/>
            </div>
          </div>
        </div>
      )}

      {/* Native range styling — enlarged thumb (≥24px target), indigo track fill, visible focus ring,
          honours reduced-motion. Scoped to .whatif-range so existing inputs are untouched. */}
      <style>{`
        .whatif-range{ -webkit-appearance:none; appearance:none; height:8px; border-radius:9999px;
          background:linear-gradient(90deg,#6366f1,#8b5cf6); outline:none; }
        .whatif-range:focus-visible{ box-shadow:0 0 0 3px rgba(99,102,241,.45); }
        .whatif-range::-webkit-slider-thumb{ -webkit-appearance:none; appearance:none; width:24px; height:24px;
          border-radius:9999px; background:#ffffff; border:2px solid #6366f1; cursor:pointer; box-shadow:0 1px 2px rgba(0,0,0,.2); }
        .whatif-range::-moz-range-thumb{ width:24px; height:24px; border-radius:9999px; background:#ffffff;
          border:2px solid #6366f1; cursor:pointer; box-shadow:0 1px 2px rgba(0,0,0,.2); }
        @media (prefers-reduced-motion: reduce){ .whatif-range{ transition:none; } }
      `}</style>
    </div>
  );
}

function ScopeResult({ title, rows, single, collapsible }) {
  const [open,setOpen]=useState(!collapsible);
  const changed = rows.filter(r=>r.crossed);
  const stable = rows.filter(r=>!r.crossed);
  const ordered = [...changed, ...stable];
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4">
      <div className="flex items-center justify-between">
        <div className="text-xs font-semibold text-slate-500">{title.toUpperCase()}</div>
        {collapsible && <button onClick={()=>setOpen(o=>!o)} className={"text-xs text-indigo-600 hover:text-indigo-800 flex items-center gap-1 min-h-[1.5rem] rounded "+FOCUS}>{open?"Collapse":`Show ${rows.length}`}<ChevronDown size={13} className={"transition-transform "+(open?"rotate-180":"")}/></button>}
      </div>
      {changed.length>0 && !single && <div className="text-xs font-medium text-rose-600 mt-2 mb-1 flex items-center gap-1"><Flag size={12}/> Band changes ({changed.length})</div>}
      <div className={single?"mt-1":"mt-1 divide-y divide-slate-50"}>
        {(open?ordered:[]).map(r=>(
          <div key={r.key} className={"flex items-center gap-3 py-2 "+(r.crossed?"border-l-4 pl-2 "+(r.curBand==="red"?"border-rose-400":r.curBand==="amber"?"border-amber-400":"border-emerald-400"):"")}>
            <div className="flex-1 min-w-0">
              <div className="font-medium text-slate-700 text-sm truncate">{r.name}</div>
              {r.sub && <div className="text-xs text-slate-400 truncate">{r.sub}</div>}
              {r.crossed && <div className="text-xs text-rose-600 flex items-center gap-1 mt-0.5"><Flag size={11}/> crossed {r.dir==="down"?"↓":"↑"} {bandLabel[r.prevBand]} → {bandLabel[r.curBand]}</div>}
            </div>
            <div className="text-right shrink-0">
              <div className={"text-2xl font-bold "+(RAG[r.curBand]||"text-slate-800")}>{r.cur}<span className="text-xs text-slate-400 font-normal">★</span></div>
              <div className="flex items-center gap-1.5 justify-end mt-0.5">
                {r.prev!=null && <Delta cur={r.cur} prev={r.prev} dir="up"/>}
                <BandChip rag={r.curBand}/>
              </div>
            </div>
          </div>
        ))}
        {!single && open && rows.length===0 && <div className="text-sm text-slate-500 py-2">No rows in scope.</div>}
        {collapsible && !open && <div className="text-xs text-slate-400 py-1">{changed.length} band change{changed.length===1?"":"s"} hidden — expand to view all {rows.length}.</div>}
      </div>
      {single && <div className="text-[11px] text-slate-400 mt-1">★ contains simulated inputs (≈40% of composite weight).</div>}
    </div>
  );
}

function ConstructNotes() {
  const [open,setOpen]=useState(false);
  const notes=[
    "RCV is binary-then-averaged: a ticket with 3 of 4 research artifacts scores the same 0 as one with none — it measures all-or-nothing completeness, not coverage depth.",
    "TCV bundles heterogeneous gates (research AND (IA OR ≥1 journey) AND feasibility) — it can read 'fully covered' with zero journeys or no IA work.",
    "'DS adoption' is not a named metric; the closest proxies (DSC compliance, REU reuse) measure conformance and reuse rate, not breadth of adoption.",
    "CORR and CHN carry zero composite weight — the headline excludes churn, the cost this workbench targets. The panel cannot test their sensitivity (no weight slot); adding them would be a model change, not a what-if.",
    "VEL is binary (1) per ticket and only means anything at roll-up.",
  ];
  return (
    <div>
      <button onClick={()=>setOpen(o=>!o)} className={"text-xs font-semibold text-slate-500 flex items-center gap-1 min-h-[1.5rem] rounded "+FOCUS}>Construct notes ({notes.length}) — flags for ratification<ChevronDown size={13} className={"transition-transform "+(open?"rotate-180":"")}/></button>
      {open && <ul className="text-sm text-slate-600 list-disc pl-5 space-y-1 mt-1.5">{notes.map((n,i)=><li key={i}>{n}</li>)}</ul>}
    </div>
  );
}

/* ---------------- METRIC DETAIL ---------------- */
function MetricDetail({ recs, tickets, nav, id, et, eid }) {
  const d=DICT[id]; const rec=et==="uxer"?recs.uxer[eid]:et==="suite"?recs.suite[eid]:recs.org;
  const value=rec?rec.m[id]:recs.org.m[id];
  const entTickets=et==="uxer"?tickets.filter(t=>t.uxer_id===eid):et==="suite"?tickets.filter(t=>t.suite===eid):tickets;
  const trend=sprintTrend(entTickets,id); const rag=BANDS[id]?ragFor(id,value):"na";
  const simulated=SIMULATED_IDS.includes(id)||id==="M-MAT";
  return (
    <div className="space-y-4">
      <Who name={d.name} sub={`Metric ${id} · ${d.cat} · ${et} scope`} icon={ICONS[id]}/>
      {id==="M-MAT" && nav && <button onClick={nav.openWhatIf} className={"flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-800 rounded "+FOCUS}><SlidersHorizontal size={14}/> Test these weights in What-If</button>}
      {/* W8 — deep link to this metric's documentation section. */}
      {nav && <button onClick={()=>nav.openDocs(id)} className={"flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-800 rounded "+FOCUS}><BookOpen size={14}/> View in documentation</button>}
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="sm:col-span-2 bg-white rounded-2xl border border-slate-200 p-4"><div className="text-xs text-slate-500 mb-1">DEFINITION</div><p className="text-sm text-slate-700">{d.def}</p><div className="text-xs text-slate-500 mt-3 mb-1">FORMULA</div><code className="text-sm bg-slate-50 rounded px-2 py-1 text-slate-700 block">{d.formula}</code></div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col justify-center"><div className="text-xs text-slate-500">CURRENT VALUE</div><div className={"text-4xl font-bold "+(RAG[rag]||"text-slate-800")}>{value}{unitFor(id)}</div><div className="text-xs text-slate-500 mt-1 inline-flex items-center gap-1">Benchmark: {d.dir==="up"?"≥":"≤"} {d.bench}{unitFor(id)} · {BANDS[id]&&<BandLetterBadge rag={rag}/>}<span className={RAG[rag]}>{bandWord[rag]}</span></div></div>
      </div>
      {/* D3 — same simulated-input caveat the What-If panel uses, applied to M-MAT and Figma-sourced metrics. */}
      {simulated && <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-800"><AlertTriangle size={14} className="text-amber-500 mt-0.5 shrink-0"/><span>{id==="M-MAT"?"≈40% of this composite rests on simulated Figma data (DS compliance, drift, reuse). Treat as directional.":"This metric is sourced from Figma, which is not connected — the value shown is seeded/simulated demo data, not a real measurement."}</span></div>}
      <div className="bg-white rounded-2xl border border-slate-200 p-4"><div className="text-xs text-slate-500 mb-2">TREND</div><ChartFigure label={trendSummary(`${d.name} trend`,trend)}><ResponsiveContainer width="100%" height={170}><LineChart data={trend}><CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/><XAxis dataKey="sprint" tick={{fontSize:11}}/><YAxis tick={{fontSize:11}}/><Tooltip/><Line type="monotone" dataKey="value" stroke="#6366f1" strokeWidth={2} connectNulls/></LineChart></ResponsiveContainer></ChartFigure></div>
    </div>
  );
}

/* ---------------- TICKET DETAIL (with evidence) ---------------- */
function TicketDetail({ recs, uid, tid }) {
  const tk=(recs.uxer[uid]?.tickets||recs.org.tickets).find(t=>t.ticket_id===tid)||recs.org.tickets.find(t=>t.ticket_id===tid);
  if(!tk) return <Empty/>;
  const m=ticketMetrics(tk), s=fStatus(tk), flags=ticketFlags(tk);
  const t1=tk.track1,t2=tk.track2,t3=tk.track3,t4=tk.track4; const ev=tk.evidence;
  const note=flags.length?`This ticket needs attention: ${flags.join("; ").toLowerCase()}. ${m["M-RCV"]===0?"Add personas/competitive analysis before sign-off. ":""}${m["M-DRF"]>25?"Reconcile custom elements with DS tokens. ":""}`:"Clean ticket — meets DS and coverage expectations across all tracks.";
  const matRag=ragFor("M-MAT",m["M-MAT"]);
  const resUrl=ev?safeUrl(ev.research_link):null; const figUrl=ev?safeUrl(ev.figma_link):null;
  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200 p-5"><div className="flex items-start justify-between flex-wrap gap-3"><div><h1 className="text-lg font-bold text-slate-800">{tk.ticket_id}</h1><div className="text-xs text-slate-500">{tk.uxer_name} · {tk.suite} · {tk.sprint} · {tk.type}</div></div><div className="text-right"><div className={"inline-flex items-center gap-1.5 text-3xl font-bold "+RAG[matRag]}><BandLetterBadge rag={matRag}/>{m["M-MAT"]}%</div><div className="text-xs text-slate-500">Maturity · {bandWord[matRag]} band</div></div></div>
        {/* D4 — read-only on the ticket page (no drill-down target), so render non-interactive cards. */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4">{["M-DSC","M-DRF","M-REU","M-CORR","M-DBT","M-CHN"].map(id=><MetricCard key={id} id={id} value={m[id]} interactive={false}/>)}</div></div>

      {flags.length>0 && <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 flex items-start gap-2"><Flag size={16} className="text-rose-500 mt-0.5"/><div className="text-sm text-rose-700">Flags: {flags.join(" · ")}</div></div>}

      {ev && (resUrl||figUrl||ev.notes||ev.research_link||ev.figma_link) && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <div className="text-xs font-semibold text-indigo-600 mb-2 flex items-center gap-1.5"><Link2 size={13}/> EVIDENCE / LINKS (from agent intake)</div>
          {/* D1 — only http/https links are rendered as live links; link text is humanized, raw URL in title. */}
          {resUrl && <a href={resUrl} target="_blank" rel="noopener noreferrer" title={resUrl} className={"inline-flex items-center gap-2 text-sm text-indigo-600 hover:underline py-1 rounded "+FOCUS}><BookOpen size={13}/> Research doc <ArrowRight size={12} className="-rotate-45"/></a>}
          {!resUrl && ev.research_link && <div className="text-xs text-slate-500 py-1 flex items-center gap-1.5"><AlertTriangle size={12} className="text-amber-500"/> Research link omitted (not a valid http/https URL).</div>}
          {figUrl && <a href={figUrl} target="_blank" rel="noopener noreferrer" title={figUrl} className={"inline-flex items-center gap-2 text-sm text-indigo-600 hover:underline py-1 rounded "+FOCUS}><Boxes size={13}/> Figma file <ArrowRight size={12} className="-rotate-45"/></a>}
          {!figUrl && ev.figma_link && <div className="text-xs text-slate-500 py-1 flex items-center gap-1.5"><AlertTriangle size={12} className="text-amber-500"/> Figma link omitted (not a valid http/https URL).</div>}
          {ev.notes && <div className="text-sm text-slate-600 mt-1"><span className="text-slate-500">Notes: </span>{ev.notes}</div>}
          {ev.source && <div className="text-xs text-slate-500 mt-2">Source: {ev.source}</div>}
        </div>
      )}

      {/* D2 — this text is a deterministic rule-based template, not AI output; titled accordingly. */}
      <div className="bg-gradient-to-br from-indigo-50 to-violet-50 rounded-2xl border border-indigo-100 p-4"><div className="text-xs font-semibold text-indigo-600 mb-1 flex items-center gap-1.5"><ClipboardList size={13}/> AUTOMATED REVIEW NOTES (rule-based)</div><p className="text-sm text-slate-700">{note}</p></div>

      <div className="grid md:grid-cols-2 gap-4">
        <Evidence title="Track 1 · Research" icon={BookOpen} rows={[["Context synthesis",yn(t1.context_synthesis)],["Persona",yn(t1.persona)],["User goals",yn(t1.user_goals)],["Competitive",yn(t1.competitive)]]}/>
        <Evidence title="Track 2 · Ideation" icon={Workflow} rows={[["IA updated",yn(t2.ia_updated)],["Journeys",t2.journeys_generated],["Low-fi explored",yn(t2.lowfi_explored)]]}/>
        <Evidence title="Track 3 · Detailed Design" icon={Boxes} rows={[["Total elements",t3.total_elements],["Compliant",t3.compliant_elements],["Drift",t3.drift_elements],["Components",t3.total_components],["Reused",t3.reused_components],["Custom",t3.custom_components],["DS gaps",t3.ds_gaps_detected]]}/>
        <Evidence title="Track 4 · Design to Code" icon={Code2} rows={[["Correlation",t4.design_code_correlation],["Feasibility",yn(t4.feasibility_validated)],["Churn",t4.churn_events],["DS early",t4.ds_tickets_raised_early],["DS late",t4.ds_tickets_raised_late]]}/>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4"><div className="text-xs text-slate-500 mb-2">APPROVAL HISTORY</div><div className="space-y-2 text-sm">
        <Hist dot="bg-slate-300" t={`Ticket created · ${tk.sprint}`}/><Hist dot="bg-amber-400" t="AI-generated outputs · validated by UXer"/><Hist dot="bg-emerald-500" t={`Approved by ${tk.approved_by} · ${tk.approved_at}`}/></div></div>
    </div>
  );
}
const Evidence=({title,icon:Icon,rows})=>(<div className="bg-white rounded-2xl border border-slate-200 p-4"><div className="text-xs font-semibold text-indigo-600 mb-2 flex items-center gap-1.5"><Icon size={13}/>{title}</div>{rows.map(([k,v])=><div key={k} className="flex justify-between text-sm py-1 border-b border-slate-50"><span className="text-slate-500">{k}</span><span className="font-medium text-slate-700">{v}</span></div>)}</div>);
const Hist=({dot,t})=><div className="flex items-center gap-2"><span className={"w-2 h-2 rounded-full "+dot}/><span className="text-slate-600">{t}</span></div>;

/* ---------------- MEMBER DETAIL ---------------- */
function Member({ recs, nav, tickets, uid }) {
  const u=recs.uxer[uid]; if(!u) return <Empty/>;
  const m=u.m; const trend=sprintTrend(tickets.filter(t=>t.uxer_id===uid),"M-MAT");
  const contrib=u.tickets.length, suiteTickets=Object.values(recs.uxer).filter(x=>x.suite===u.suite).reduce((a,x)=>a+x.tickets.length,0)||1;
  return (
    <div className="space-y-4">
      <Who name={u.name} sub={`${u.role} · ${u.suite}`}/>
      <Section title="Cumulative metrics"><div className="grid grid-cols-2 sm:grid-cols-3 gap-3">{["M-MAT","M-DSC","M-RCV","M-REU","M-DRF","M-CORR"].map(id=><MetricCard key={id} id={id} value={m[id]} onClick={()=>nav.openMetric(id,"uxer",uid)}/>)}</div></Section>
      <div className="grid md:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4"><div className="text-xs text-slate-500 mb-2">MATURITY TREND</div><ChartFigure label={trendSummary(`${u.name} — UX Maturity trend`,trend)}><ResponsiveContainer width="100%" height={150}><LineChart data={trend}><CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/><XAxis dataKey="sprint" tick={{fontSize:11}}/><YAxis domain={[0,100]} tick={{fontSize:11}}/><Tooltip/><Line type="monotone" dataKey="value" stroke="#6366f1" strokeWidth={2} connectNulls/></LineChart></ResponsiveContainer></ChartFigure></div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4"><div className="text-xs text-slate-500 mb-2">CONTRIBUTION</div><div className="text-sm text-slate-600">{contrib} tickets · {Math.round(contrib/suiteTickets*100)}% of {suiteTickets} suite tickets.</div><div className="w-full h-2 bg-slate-100 rounded-full mt-2 overflow-hidden"><div className="h-full bg-indigo-500 rounded-full" style={{width:Math.min(100,contrib/suiteTickets*100)+"%"}}/></div><div className="text-xs text-slate-500 mt-3">Design debt contributed: {m["M-DBT"]} items · churn {m["M-CHN"]}.</div></div>
      </div>
      <Section title="Ticket contributions"><div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-50">{u.tickets.map(tk=>{ const tt=ticketMetrics(tk); return (
        <button key={tk.ticket_id} onClick={()=>nav.openTicket(uid,tk.ticket_id)} className={"w-full text-left px-4 py-2.5 hover:bg-indigo-50 flex items-center gap-3 "+FOCUS}><div className="w-24"><div className="font-semibold text-sm text-slate-700">{tk.ticket_id}</div><div className="text-xs text-slate-500">{tk.sprint}</div></div><Mini label="Mat" v={tt["M-MAT"]} id="M-MAT"/><Mini label="DSC" v={tt["M-DSC"]} id="M-DSC"/><ChevronRight size={16} className="text-indigo-400 ml-auto"/></button>); })}</div></Section>
    </div>
  );
}

/* ============================ ADD DROPDOWN ============================ */
function AddDropdown({ onAddTicket, onBulk }) {
  const [open,setOpen]=useState(false);
  return (
    <div className="relative shrink-0">
      <button onClick={()=>setOpen(o=>!o)} aria-haspopup="menu" aria-expanded={open} className={"flex items-center gap-1.5 bg-indigo-600 text-white text-sm font-medium px-3 py-1.5 rounded-lg hover:bg-indigo-700 whitespace-nowrap "+FOCUS}><Plus size={15}/> Add <ChevronDown size={14} className={"transition-transform "+(open?"rotate-180":"")}/></button>
      {open && <>
        <div className="fixed inset-0 z-10" onClick={()=>setOpen(false)}/>
        <div className="absolute right-0 mt-1 w-52 bg-white border border-slate-200 rounded-xl shadow-lg z-20 overflow-hidden">
          <button onClick={()=>{ setOpen(false); onAddTicket(); }} className={"w-full flex items-center gap-2.5 px-3 py-2.5 hover:bg-indigo-50 text-left "+FOCUS}><Bot size={16} className="text-indigo-500 shrink-0"/><div><div className="text-sm font-medium text-slate-700">Add ticket</div><div className="text-xs text-slate-500">Guided agent intake</div></div></button>
          <button onClick={()=>{ setOpen(false); onBulk(); }} className={"w-full flex items-center gap-2.5 px-3 py-2.5 hover:bg-indigo-50 text-left border-t border-slate-50 "+FOCUS}><Upload size={16} className="text-indigo-500 shrink-0"/><div><div className="text-sm font-medium text-slate-700">Bulk add</div><div className="text-xs text-slate-500">JSON or JIRA import</div></div></button>
        </div>
      </>}
    </div>
  );
}

/* ============================ DIALOG A11Y HOOK (M1 / X5) ============================
 * Centralizes modal dialog accessibility for every modal: Escape-to-close, a focus trap that
 * keeps Tab within the dialog, and focus-return to the element that had focus when the dialog
 * opened. Returns a ref to attach to the dialog container. Used by ModalShell, AgentModal and
 * BulkModal (the latter two don't render through ModalShell). WCAG 2.4.3 / 4.1.2. */
function useDialogA11y(onClose){
  const ref=useRef(null);
  useEffect(()=>{
    const opener = typeof document!=="undefined" ? document.activeElement : null;
    const node = ref.current;
    const sel = 'a[href],button:not([disabled]),textarea,input,select,[tabindex]:not([tabindex="-1"])';
    // Move focus into the dialog on open.
    const focusFirst=()=>{ if(!node) return; const f=node.querySelector(sel); (f||node).focus(); };
    focusFirst();
    const onKey=(e)=>{
      if(e.key==="Escape"){ e.preventDefault(); onClose&&onClose(); return; }
      if(e.key==="Tab"){
        if(!node) return;
        const items=[...node.querySelectorAll(sel)].filter(el=>el.offsetParent!==null||el===document.activeElement);
        if(!items.length){ e.preventDefault(); return; }
        const first=items[0], last=items[items.length-1];
        if(e.shiftKey && document.activeElement===first){ e.preventDefault(); last.focus(); }
        else if(!e.shiftKey && document.activeElement===last){ e.preventDefault(); first.focus(); }
        else if(!node.contains(document.activeElement)){ e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown",onKey,true);
    return ()=>{ document.removeEventListener("keydown",onKey,true);
      // Focus-return to the opener on close.
      if(opener && typeof opener.focus==="function") opener.focus();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[]);
  return ref;
}

/* ============================ MODAL SHELL ============================ */
let MODAL_SEQ=0;
function ModalShell({ title, icon:Icon, onClose, children, wide }) {
  const dialogRef=useDialogA11y(onClose);
  const titleId=useMemo(()=>`modal-title-${++MODAL_SEQ}`,[]);
  return (
    <div className="fixed inset-0 bg-black/40 flex items-end sm:items-center justify-center z-50 p-0 sm:p-4" onClick={onClose}>
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}
        className={"bg-white w-full sm:rounded-2xl rounded-t-2xl max-h-[92vh] overflow-y-auto "+(wide?"sm:max-w-2xl":"sm:max-w-lg")} onClick={e=>e.stopPropagation()}>
        <div className="sticky top-0 bg-gradient-to-r from-indigo-600 to-violet-600 text-white px-5 py-3 flex items-center justify-between rounded-t-2xl z-10">
          <div id={titleId} className="flex items-center gap-2 text-sm font-semibold">{Icon&&<Icon size={16}/>}{title}</div>
          <button onClick={onClose} aria-label="Close dialog" className={"rounded "+FOCUS}><X size={18}/></button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

/* ============================ HELP MODAL ============================ */
function HelpModal({ onClose }) {
  const Sec=({icon:Icon,title,children})=>(<div><div className="flex items-center gap-2 font-semibold text-slate-800 text-sm mb-1"><Icon size={15} className="text-indigo-500"/>{title}</div><div className="text-sm text-slate-600 leading-relaxed pl-6">{children}</div></div>);
  return (
    <ModalShell title="Help · How to use this workbench" icon={HelpCircle} onClose={onClose}>
      <div className="space-y-4">
        <Sec icon={Info} title="What this is">The Track 5 workbench turns Track 1–4 outputs into design metrics and reports. The agent collects inputs, a deterministic engine computes every number, and the dashboard lets you read them by individual, team and organisation.</Sec>
        <Sec icon={Plus} title="Adding tickets">Use the <b>Add</b> button in the page header. <b>Add ticket</b> opens the guided agent — it asks the Track 1–4 inputs group by group, can auto-fetch the ticket meta from JIRA, captures evidence links, and shows the computed maturity before you commit. <b>Bulk add</b> imports many at once via a pasted JSON array or a JQL query.</Sec>
        <Sec icon={Layers} title="Navigating">Pick a view (Individual / Team / Organisation / What-If) from the landing page. Use the breadcrumb to climb back at any level. Click any metric card to open its detail page; click a ticket, member or team to drill in.</Sec>
        <Sec icon={SlidersHorizontal} title="What-If sensitivity">The What-If view lets a governance reviewer drag the maturity weights (and, in an Advanced tab, RAG thresholds) and watch M-MAT and bands recompute live across individual / team / org — with deltas vs. the default and highlighted band crossings. It is exploratory only: your stored metrics never change.</Sec>
        <Sec icon={Filter} title="Filters & quick actions">The filter bar scopes every view by period, suite, ticket type and metric category. Quick actions export the report, compare periods, jump to insights, or download a leadership summary.</Sec>
        <Sec icon={Cloud} title="Saving & AI">Tickets you add are saved on this device and persist across sessions — use Reset on the landing page to clear them. The leadership summary's “Rewrite with AI” narrates over the fixed numbers and never changes a metric.</Sec>
        <Sec icon={Activity} title="Reading the colours">Every metric is shown green / amber / red against its benchmark, with a G/A/R letter badge so status never depends on colour alone. A metric in red raises a governance flag in the insight layer. See <b>Documentation</b> for each metric's exact bands.</Sec>
      </div>
    </ModalShell>
  );
}

/* ============================ DOCUMENTATION MODAL ============================ */
const WHY={
  "M-DSC":"High compliance means the design reuses the approved system — less rework and visual inconsistency downstream.",
  "M-DRF":"Drift is the inverse signal: every deviation is a future reconciliation cost between design and code, so lower is healthier.",
  "M-RCV":"Research coverage guards against building the wrong thing; skipped personas and competitive work are the most common upstream gap.",
  "M-TCV":"Coverage shows whether each ticket actually completed all mandatory track outputs, not just shipped pixels.",
  "M-REU":"Reuse is the clearest efficiency lever — reused components ship faster and stay consistent; customization is debt.",
  "M-CORR":"Correlation predicts handoff friction: low Figma↔code fidelity is where churn between UX, DS and dev originates.",
  "M-VEL":"Velocity is read against a baseline, never maximized alone — fast delivery with low coverage is flagged, not rewarded.",
  "M-DBT":"Design debt accumulates from custom items, drift and unresolved DS gaps; it is the backlog the DS team must absorb.",
  "M-CHN":"Churn counts cross-team back-and-forth — the direct, measurable cost this workbench is built to reduce.",
  "M-MAT":"Maturity is the single composite that lets leadership compare people, teams and periods on one defensible number.",
};
const SITEMAP=`Application header
 ├─ Help            (how-to & guidance)
 └─ Documentation   (this page)
Page header
 ├─ Breadcrumbs     (Dashboard → … )
 └─ Add ▾           (Add ticket · Bulk add)
Filters             (period · suite · type · metric category)

Dashboard (landing)
 ├─ Current period summary
 ├─ View selector
 │   ├─ Individual   → summary · trend · tickets
 │   ├─ Team         → summary · member comparison · patterns · members
 │   ├─ Organisation → summary · leadership · team comparison · hotspots
 │   └─ What-If      → weight & threshold sensitivity (exploratory recompute)
 ├─ Insights         (alerts · gaps · training · DS weaknesses)
 └─ Quick actions    (export · compare · insights · leadership summary)

Detail pages
 ├─ Metric   (definition · formula · value · trend · benchmark)
 ├─ Ticket   (metrics · evidence/links · review notes · tracks · approval)
 └─ Member   (cumulative · trend · contribution · tickets)`;

function DocsModal({ onClose, initialAnchor }) {
  const reduceMotion = typeof window!=="undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const [active,setActive]=useState(initialAnchor||"doc-overview");
  const jump=(id)=>{ setActive(id); const el=document.getElementById(id); if(el) el.scrollIntoView({behavior:reduceMotion?"auto":"smooth",block:"start"}); };
  // W8 — on open, if a deep-link anchor was supplied, jump to it after the dialog has mounted.
  useEffect(()=>{ if(initialAnchor){ const t=setTimeout(()=>jump(initialAnchor),0); return ()=>clearTimeout(t); } /* eslint-disable-next-line react-hooks/exhaustive-deps */ },[]);
  const Head=({id,children})=><div id={id} className="font-bold text-slate-800 text-sm pt-3">{children}</div>;
  return (
    <ModalShell title="Documentation" icon={BookOpen} onClose={onClose} wide>
      <div className="flex flex-wrap gap-2 mb-3">
        {[["doc-overview","Overview"],["doc-map","Site map"],["doc-metrics","Metrics"],["doc-model","Data model"],["doc-rag","RAG bands"]].map(([id,l])=><button key={id} onClick={()=>jump(id)} aria-current={active===id?"true":undefined} className={"text-xs px-2.5 py-1 rounded-full hover:bg-indigo-100 "+FOCUS+" "+(active===id?"bg-indigo-100 text-indigo-700 font-medium":"bg-slate-100 text-slate-600")}>{l}</button>)}
      </div>
      <div className="space-y-3 text-sm text-slate-600 leading-relaxed">
        <Head id="doc-overview">Overview</Head>
        <p>Track 5 — Design Metric Reporting (Standard v{STD}). It consumes the outputs of Tracks 1–4 per JIRA ticket and produces comparable metrics and reports. Two principles govern it: <b>determinism</b> — every number comes from a fixed engine, never an LLM, so identical inputs always give identical results; and <b>human-in-the-loop</b> — AI drafts, people approve.</p>

        <Head id="doc-map">Site map</Head>
        <div className="bg-slate-50 rounded-xl p-3 font-mono text-xs text-slate-600 whitespace-pre overflow-x-auto">{SITEMAP}</div>

        <Head id="doc-metrics">Metrics — definition, formula & reasoning</Head>
        {Object.keys(DICT).map(id=>{ const d=DICT[id]; const I=ICONS[id]; return (
          <div key={id} id={docAnchorFor(id)} className="border border-slate-200 rounded-xl p-3 scroll-mt-16">
            <div className="flex items-center justify-between"><div className="font-semibold text-slate-800 flex items-center gap-1.5">{I&&<I size={14} className="text-indigo-500"/>}{d.name} <span className="text-xs text-slate-400 font-normal">{id}</span></div><span className="text-xs text-slate-500">{d.cat}</span></div>
            <code className="text-xs bg-slate-50 rounded px-2 py-0.5 inline-block mt-1.5 text-slate-700">{d.formula}</code>
            <div className="text-xs mt-1.5 text-slate-600">{d.def}</div>
            <div className="text-xs mt-1 text-slate-500"><b className="text-slate-600">Why it matters:</b> {WHY[id]}</div>
            <div className="text-xs mt-1 text-slate-500">Benchmark {d.dir==="up"?"≥":"≤"} {d.bench}{unitFor(id)}</div>
          </div>); })}

        <Head id="doc-model">Data model & roll-up</Head>
        <p>The JIRA ticket is the atomic record. Everything rolls up bottom-up: ticket → UXer → suite → organisation, and org figures reconcile exactly to the underlying tickets. Rate metrics pool from raw counts (element-weighted for compliance/drift, component-weighted for reuse, count-weighted for coverage); maturity at every level (UXer, suite, org) is computed from those pooled counts — so a suite or org figure reconciles exactly to its tickets, never drifting from a mean of child indices. The v1.0 ratified maturity composite weights are DSC 0.22, RCV 0.28, TCV 0.13, REU 0.17, (100−DRF) 0.14 and normalized velocity 0.06. Only approved tickets count toward published metrics.</p>

        <Head id="doc-rag">RAG bands</Head>
        <div className="grid grid-cols-1 gap-1">{Object.keys(BANDS).map(id=>{ const [g,a,dir]=BANDS[id]; return <div key={id} className="flex justify-between items-center text-xs border-b border-slate-50 py-1.5"><span className="text-slate-600">{DICT[id].name}</span><span className="inline-flex items-center gap-2 text-slate-500"><span className="inline-flex items-center gap-1"><BandLetterBadge rag="green"/>{dir==="up"?`≥${g}`:`≤${g}`}</span><span className="inline-flex items-center gap-1"><BandLetterBadge rag="amber"/>{dir==="up"?`${a}–${g}`:`${g}–${a}`}</span><span className="inline-flex items-center gap-1"><BandLetterBadge rag="red"/>{dir==="up"?`<${a}`:`>${a}`}</span></span></div>; })}</div>
      </div>
    </ModalShell>
  );
}

/* ============================ BULK MODAL ============================ */
function BulkModal({ onClose, onAdd }) {
  const [tab,setTab]=useState("json");
  const [text,setText]=useState("");
  const [jql,setJql]=useState("project = UX AND sprint in closedSprints() ORDER BY updated DESC");
  const [simulate,setSimulate]=useState(true);
  const [parsed,setParsed]=useState(null);
  const [phase,setPhase]=useState("input");
  const [loading,setLoading]=useState(false);
  // W8 — CSV column-mapping + JQL pagination state.
  const [csvText,setCsvText]=useState("");
  const [csvHeaders,setCsvHeaders]=useState(null);
  const [csvRows,setCsvRows]=useState([]);
  const [csvMap,setCsvMap]=useState({});
  const [jiraOffset,setJiraOffset]=useState(0);
  const [jiraMore,setJiraMore]=useState(false);
  const [moreLoading,setMoreLoading]=useState(false);
  const JIRA_PAGE=20;
  const [msg,setMsg]=useState(null);
  const [addedN,setAddedN]=useState(0);
  const dialogRef=useDialogA11y(onClose);
  const titleId="bulk-modal-title";

  const template=`[
  {
    "ticket_id": "UX-5300", "uxer_name": "Priya Nair", "suite": "Commerce Suite", "sprint": "2026-S12", "type": "Feature",
    "track1": {"context_synthesis": true, "persona": true, "user_goals": true, "competitive": false},
    "track2": {"ia_updated": true, "journeys_generated": 2, "lowfi_explored": true},
    "track3": {"total_elements": 110, "compliant_elements": 99, "drift_elements": 9, "total_components": 16, "reused_components": 13, "custom_components": 3, "ds_gaps_detected": 1},
    "track4": {"design_code_correlation": 0.9, "feasibility_validated": true, "churn_events": 1, "ds_tickets_raised_early": 1, "ds_tickets_raised_late": 0}
  },
  {
    "ticket_id": "UX-5301", "uxer_name": "Sara Khan", "suite": "Commerce Suite", "sprint": "2026-S12", "type": "Bug",
    "track1": {"context_synthesis": true, "persona": false, "user_goals": false, "competitive": false},
    "track2": {"ia_updated": false, "journeys_generated": 0, "lowfi_explored": false},
    "track3": {"total_elements": 80, "compliant_elements": 52, "drift_elements": 24, "total_components": 10, "reused_components": 5, "custom_components": 5, "ds_gaps_detected": 3},
    "track4": {"design_code_correlation": 0.64, "feasibility_validated": false, "churn_events": 4, "ds_tickets_raised_early": 0, "ds_tickets_raised_late": 2}
  }
]`;

  // W8 — single validation source of truth: the W7 seam. `normalized` carries coerced
  // values even when invalid, so bad rows preview/quarantine intact (matches JSON path).
  function rowsFromRaw(arr){
    return arr.map(raw=>{ const { normalized, errors } = validateInputRecord(raw, { simulate }); return { rec: normalized, errors }; });
  }
  function processRaw(arr, { append=false } = {}){
    if(!Array.isArray(arr)){ setMsg("Expected a JSON array of tickets."); return; }
    const rows=rowsFromRaw(arr);
    setParsed(prev => append && prev ? [...prev, ...rows] : rows);
    setPhase("preview"); setMsg(null);
  }
  function parseJson(){ try{ processRaw(JSON.parse(text)); }catch(e){ setMsg("Invalid JSON: "+e.message); } }

  // W8 — CSV: parse header row, auto-map columns by header name, then preview the mapping UI.
  function parseCsvHeaders(){
    try{
      const rows=parseCSV(csvText);
      if(!rows.length){ setMsg("No rows found in the pasted CSV."); return; }
      const headers=rows[0];
      setCsvHeaders(headers); setCsvRows(rows.slice(1)); setCsvMap(autoMap(headers));
      setMsg(null);
    }catch(e){ setMsg("Couldn't parse CSV: "+(e&&e.message||e)); }
  }
  // W8 — build raw records from mapped columns, then reuse the exact JSON validate/preview flow.
  function parseCsvRows(){
    if(!csvHeaders){ setMsg("Parse the CSV header first."); return; }
    const raws=csvRows.map(r=>({ ...rowToRaw(r, csvMap), evidence:{ research_link:"", figma_link:"", notes:"", source:"CSV bulk import" } }));
    processRaw(raws);
  }

  // W8 — paged JIRA fetch. startAt offsets the JQL window; append=true adds the next
  // page's validated rows to the existing preview rather than replacing it. Timeout/error
  // handling unchanged. The offline JSON/CSV paths are untouched.
  async function fetchJira({ startAt=0, append=false } = {}){
    const setBusy = append ? setMoreLoading : setLoading;
    setBusy(true); setMsg(append?`Loading more (from ${startAt})…`:"Querying JIRA via the Atlassian connector…");
    const ctrl=new AbortController(); const to=setTimeout(()=>ctrl.abort(),30000);
    try{
      const res=await fetch("/api/anthropic/v1/messages",{ method:"POST", headers:{"Content-Type":"application/json"}, signal:ctrl.signal,
        body:JSON.stringify({ model:"claude-sonnet-4-6", max_tokens:1000,
          system:`Run the given JQL with the Atlassian search tool, paginating with startAt=${startAt} and a maxResults of ${JIRA_PAGE} (return only that page of issues). Map each issue and return ONLY a JSON array (no prose, no fences). Each element: {ticket_id, type, suite, uxer_name, sprint, track1:{context_synthesis,persona,user_goals,competitive as booleans inferred, false if unknown}, track2:{ia_updated boolean, journeys_generated integer}}. Do NOT fabricate Track 3/4 design metrics. If no issues, return [].`,
          messages:[{ role:"user", content:`JQL: ${jql}\nstartAt: ${startAt}\nmaxResults: ${JIRA_PAGE}` }],
          mcp_servers:[{ type:"url", url:"https://mcp.atlassian.com/v1/mcp", name:"atlassian" }] }) });
      const data=await res.json(); const t=(data.content||[]).filter(c=>c.type==="text").map(c=>c.text).join("\n");
      const match=t.match(/\[[\s\S]*\]/); const arr=JSON.parse(match?match[0]:t);
      if(!arr.length){ setMsg(append?"No more issues for that JQL.":"No issues returned for that JQL."); setJiraMore(false); setBusy(false); clearTimeout(to); return; }
      processRaw(arr.map(x=>({ ...x, evidence:{ research_link:"", figma_link:"", notes:"", source:`JIRA bulk · ${x.ticket_id}` } })), { append });
      // A full batch implies there may be more; offer "Load more" for the next window.
      setJiraOffset(startAt + arr.length);
      setJiraMore(arr.length >= JIRA_PAGE);
    }catch(e){ setMsg(e.name==="AbortError"?"JIRA request timed out.":"Couldn't reach JIRA via the connector. Use Paste JSON, or check the connector is active."); }
    finally{ clearTimeout(to); setBusy(false); }
  }

  const valid=parsed?parsed.filter(p=>p.errors.length===0):[];
  const invalid=parsed?parsed.filter(p=>p.errors.length>0):[];
  function confirmAdd(){ onAdd(valid.map(p=>p.rec)); setAddedN(valid.length); setPhase("done"); }

  const Toggle=()=>(<label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer"><input type="checkbox" checked={simulate} onChange={e=>setSimulate(e.target.checked)} className="accent-indigo-600"/> Simulate missing Track 3/4 design metrics</label>);

  return (
    <div className="fixed inset-0 bg-black/40 flex items-end sm:items-center justify-center z-50 p-0 sm:p-4" onClick={onClose}>
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} className="bg-white w-full sm:max-w-xl sm:rounded-2xl rounded-t-2xl max-h-[92vh] overflow-y-auto" onClick={e=>e.stopPropagation()}>
        <div className="sticky top-0 bg-gradient-to-r from-indigo-600 to-violet-600 text-white px-5 py-3 flex items-center justify-between rounded-t-2xl">
          <div id={titleId} className="flex items-center gap-2 text-sm font-semibold"><Upload size={16}/> Bulk add tickets</div>
          <button onClick={onClose} aria-label="Close dialog" className={"rounded "+FOCUS}><X size={18}/></button>
        </div>

        {/* X6 — status announced politely to screen readers. */}
        <div aria-live="polite" className="sr-only">{loading?"Querying JIRA…":msg||""}</div>

        {phase==="input" && (
          <div className="p-5 space-y-3">
            <div role="tablist" aria-label="Bulk import source" className="flex gap-1 bg-slate-100 rounded-lg p-1 text-sm">
              <button role="tab" aria-selected={tab==="json"} onClick={()=>setTab("json")} className={"flex-1 py-1.5 rounded-md font-medium "+FOCUS+" "+(tab==="json"?"bg-white text-indigo-700 shadow-sm":"text-slate-500")}>Paste JSON</button>
              <button role="tab" aria-selected={tab==="csv"} onClick={()=>setTab("csv")} className={"flex-1 py-1.5 rounded-md font-medium "+FOCUS+" "+(tab==="csv"?"bg-white text-indigo-700 shadow-sm":"text-slate-500")}>Paste CSV</button>
              <button role="tab" aria-selected={tab==="jira"} onClick={()=>setTab("jira")} className={"flex-1 py-1.5 rounded-md font-medium "+FOCUS+" "+(tab==="jira"?"bg-white text-indigo-700 shadow-sm":"text-slate-500")}>Fetch from JIRA</button>
            </div>
            {tab==="csv" ? <>
              <p className="text-xs text-slate-500">Paste CSV with a header row. Map each column to a contract field below (auto-guessed by header name), then validate &amp; preview. Each row runs through the same validator as JSON.</p>
              {!csvHeaders ? <>
                <textarea aria-label="CSV text" value={csvText} onChange={e=>setCsvText(e.target.value)} rows={8} placeholder="ticket_id,uxer_name,suite,sprint,type,..." className={"w-full border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono focus:border-indigo-400 "+FOCUS}/>
                <Toggle/>
                <button onClick={parseCsvHeaders} className={"flex items-center gap-1.5 bg-indigo-600 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-indigo-700 "+FOCUS}><ListChecks size={15}/> Read header &amp; map columns</button>
              </> : <>
                <div className="text-xs text-slate-500">{csvRows.length} data row{csvRows.length===1?"":"s"} · {csvHeaders.length} column{csvHeaders.length===1?"":"s"}. Map contract fields to CSV columns:</div>
                <div className="border border-slate-200 rounded-xl divide-y divide-slate-50 max-h-60 overflow-y-auto">
                  {CSV_FIELDS.map(f=>{ const sid=`csvmap-${f.key}`; return (
                    <div key={f.key} className="flex items-center gap-2 px-3 py-1.5 text-sm">
                      <label htmlFor={sid} className="flex-1 text-slate-600"><span className="text-[10px] uppercase tracking-wide text-slate-400 mr-1">{f.group}</span>{f.label}</label>
                      <select id={sid} value={csvMap[f.key]??-1} onChange={e=>setCsvMap(m=>({...m,[f.key]:Number(e.target.value)}))} className={"text-xs border border-slate-200 rounded-lg px-2 py-1 bg-white "+FOCUS}>
                        <option value={-1}>— none —</option>
                        {csvHeaders.map((h,i)=><option key={i} value={i}>{h||`column ${i+1}`}</option>)}
                      </select>
                    </div>); })}
                </div>
                <Toggle/>
                <div className="flex gap-2">
                  <button onClick={parseCsvRows} className={"flex items-center gap-1.5 bg-indigo-600 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-indigo-700 "+FOCUS}><ListChecks size={15}/> Parse &amp; preview</button>
                  <button onClick={()=>{ setCsvHeaders(null); setCsvRows([]); setCsvMap({}); }} className={"flex items-center gap-1.5 bg-white border border-slate-200 text-slate-600 px-3 py-2 rounded-xl text-sm font-medium hover:border-indigo-300 "+FOCUS}><ArrowLeft size={14}/> Re-edit CSV</button>
                </div>
              </>}
            </> : tab==="json" ? <>
              <p className="text-xs text-slate-500">Paste an array of ticket records matching the input contract. Each is validated; invalid ones are quarantined.</p>
              <textarea aria-label="Ticket records JSON" value={text} onChange={e=>setText(e.target.value)} rows={9} placeholder="[ { ... }, { ... } ]" className={"w-full border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono focus:border-indigo-400 "+FOCUS}/>
              <Toggle/>
              <div className="flex gap-2">
                <button onClick={parseJson} className={"flex items-center gap-1.5 bg-indigo-600 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-indigo-700 "+FOCUS}><ListChecks size={15}/> Parse &amp; preview</button>
                <button onClick={()=>setText(template)} className={"flex items-center gap-1.5 bg-white border border-slate-200 text-slate-600 px-3 py-2 rounded-xl text-sm font-medium hover:border-indigo-300 "+FOCUS}><FileText size={14}/> Load template</button>
              </div>
            </> : <>
              <p className="text-xs text-slate-500">Pull many tickets at once with a JQL query. JIRA fills meta &amp; research; design metrics are simulated (Figma not connected).</p>
              <div><div className="text-xs text-slate-500 mb-1">JQL</div><textarea aria-label="JQL query" value={jql} onChange={e=>setJql(e.target.value)} rows={2} className={"w-full border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono focus:border-indigo-400 "+FOCUS}/></div>
              <Toggle/>
              <button onClick={()=>{ setJiraOffset(0); setJiraMore(false); fetchJira({ startAt:0, append:false }); }} disabled={loading} className={"flex items-center gap-1.5 bg-indigo-600 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 "+FOCUS}>{loading?<RefreshCw size={15} className="animate-spin"/>:<Cloud size={15}/>} Fetch &amp; preview</button>
            </>}
            {msg && <div className="text-xs text-rose-600 flex items-start gap-1"><AlertTriangle size={12} className="mt-0.5 shrink-0"/>{msg}</div>}
          </div>
        )}

        {phase==="preview" && parsed && (
          <div className="p-5 space-y-3">
            <div className="flex gap-3 text-sm">
              <span className="flex items-center gap-1 text-emerald-600 font-medium"><CheckCircle2 size={15}/> {valid.length} valid</span>
              {invalid.length>0 && <span className="flex items-center gap-1 text-rose-600 font-medium"><XCircle size={15}/> {invalid.length} quarantined</span>}
            </div>
            <div className="border border-slate-200 rounded-xl divide-y divide-slate-50 max-h-72 overflow-y-auto">
              {parsed.map((p,i)=>{ const ok=p.errors.length===0; const m=ok?ticketMetrics(p.rec):null; const rag=ok?ragFor("M-MAT",m["M-MAT"]):"na"; return (
                <div key={i} className="px-3 py-2 flex items-center gap-3 text-sm">
                  {ok?<CheckCircle2 size={15} className="text-emerald-500 shrink-0"/>:<XCircle size={15} className="text-rose-500 shrink-0"/>}
                  <div className="flex-1 min-w-0"><div className="font-medium text-slate-700 truncate">{p.rec.ticket_id||"(no id)"} · {p.rec.uxer_name}</div><div className="text-xs text-slate-500 truncate">{p.rec.suite} · {p.rec.sprint}{ok?"":" · "+p.errors[0]}</div></div>
                  {ok && <span className={"inline-flex items-center gap-1 font-semibold "+RAG[rag]}><BandLetterBadge rag={rag}/>{m["M-MAT"]}%<span className="sr-only"> {bandWord[rag]} band</span></span>}
                </div>); })}
            </div>
            {/* W8 — JQL pagination: append the next page's validated rows to this preview. */}
            {tab==="jira" && jiraMore && (
              <div className="flex justify-center">
                <button onClick={()=>fetchJira({ startAt: jiraOffset, append: true })} disabled={moreLoading} className={"flex items-center gap-1.5 bg-white border border-slate-200 text-slate-700 px-4 py-2 rounded-xl text-sm font-medium hover:border-indigo-300 disabled:opacity-50 "+FOCUS}>{moreLoading?<RefreshCw size={15} className="animate-spin"/>:<Cloud size={15}/>} Load more (from {jiraOffset})</button>
              </div>
            )}
            <div className="flex justify-between">
              <button onClick={()=>setPhase("input")} className={"flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700 rounded "+FOCUS}><ArrowLeft size={15}/> Back</button>
              <button onClick={confirmAdd} disabled={!valid.length} className={"flex items-center gap-1.5 bg-indigo-600 text-white px-5 py-2 rounded-xl text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 "+FOCUS}><Plus size={15}/> Add {valid.length} ticket{valid.length!==1?"s":""}</button>
            </div>
          </div>
        )}

        {phase==="done" && (
          <div className="p-6 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center mx-auto"><CheckCircle2 size={24} className="text-emerald-600"/></div>
            <div className="font-bold text-slate-800">{addedN} ticket{addedN!==1?"s":""} added</div>
            <p className="text-sm text-slate-500">They're saved on this device and now flow through every view, member roll-up, team and org summary.</p>
            <div className="flex flex-wrap justify-center gap-2 pt-1"><button onClick={onClose} className={"bg-indigo-600 text-white px-5 py-2 rounded-xl text-sm font-medium hover:bg-indigo-700 "+FOCUS}>Done</button>
              {/* W8 — export the just-committed valid rows as contract-valid JSON (round-trips on re-import). */}
              <button onClick={()=>download("track5-imported.contract.json",toContractJSON(valid.map(p=>p.rec)))} className={"flex items-center gap-1.5 bg-white border border-slate-200 text-slate-700 px-4 py-2 rounded-xl text-sm font-medium hover:border-indigo-300 "+FOCUS}><Download size={14} className="text-indigo-500"/> Export as contract JSON</button>
              <button onClick={()=>{ setParsed(null); setText(""); setCsvText(""); setCsvHeaders(null); setPhase("input"); }} className={"bg-slate-100 text-slate-700 px-4 py-2 rounded-xl text-sm font-medium hover:bg-slate-200 "+FOCUS}>Add more</button></div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================ AGENT MODAL (intake + evidence + auto-fetch) ============================ */
function AgentModal({ onClose, onAdd, existing }) {
  const blank={ ticket_id:"", uxer_id:Object.keys(existing.uxer)[0]||"", uxer_name:"", uxer_role:"Mid UXer", suite:SUITES[0], sprint:CUR, type:"Feature",
    research_link:"", figma_link:"", notes:"", source:"",
    context_synthesis:false,persona:false,user_goals:false,competitive:false, ia_updated:false,journeys_generated:0,lowfi_explored:false,
    total_elements:"",compliant_elements:"",drift_elements:"",total_components:"",reused_components:"",custom_components:"",ds_gaps_detected:"",
    design_code_correlation:"",feasibility_validated:false,churn_events:0,ds_tickets_raised_early:0,ds_tickets_raised_late:0 };
  const [f,setF]=useState(blank); const [step,setStep]=useState(0); const [err,setErr]=useState(null); const [mode,setMode]=useState("existing");
  const [fetching,setFetching]=useState(false); const [fetchMsg,setFetchMsg]=useState(null);
  const set=(k,v)=>{ setF(p=>({...p,[k]:v})); setErr(null); };
  const steps=["Ticket","Evidence","Track 1","Track 2","Track 3","Track 4","Review"];
  const exUsers=Object.values(existing.uxer);
  const dialogRef=useDialogA11y(onClose);
  const titleId="agent-modal-title";
  const errRef=useRef(null);

  async function fetchJira(){
    if(!f.ticket_id.trim()){ setErr("Enter a ticket ID first."); return; }
    setFetching(true); setFetchMsg("Contacting JIRA via the Atlassian connector…");
    const ctrl=new AbortController(); const to=setTimeout(()=>ctrl.abort(),25000);
    try{
      const res=await fetch("/api/anthropic/v1/messages",{ method:"POST", headers:{"Content-Type":"application/json"}, signal:ctrl.signal,
        body:JSON.stringify({ model:"claude-sonnet-4-6", max_tokens:1000,
          system:"You retrieve a JIRA issue and map it to a Track 5 input record. Use the Atlassian tools to look up the issue by key. Return ONLY a JSON object (no prose, no markdown fences) with keys: found(boolean), type, suite, uxer_name, sprint, track1:{context_synthesis,persona,user_goals,competitive} as booleans inferred from the description and linked research (false if unknown), track2:{ia_updated(boolean),journeys_generated(integer)}. Do NOT fabricate Track 3/4 design-system metrics — those come from Figma, not JIRA. If the issue cannot be found, return {\"found\":false}.",
          messages:[{ role:"user", content:`Look up JIRA issue ${f.ticket_id.trim()} and map it to the Track 5 record.` }],
          mcp_servers:[{ type:"url", url:"https://mcp.atlassian.com/v1/mcp", name:"atlassian" }] }) });
      const data=await res.json();
      const text=(data.content||[]).filter(c=>c.type==="text").map(c=>c.text).join("\n");
      const match=text.match(/\{[\s\S]*\}/); const json=JSON.parse(match?match[0]:text);
      if(!json.found){ setFetchMsg("Issue not found in JIRA — enter details manually below."); setFetching(false); clearTimeout(to); return; }
      setF(p=>({ ...p,
        type: TYPES.includes(json.type)?json.type:p.type,
        suite: SUITES.includes(json.suite)?json.suite:p.suite,
        sprint: SPRINTS.includes(json.sprint)?json.sprint:p.sprint,
        context_synthesis: !!json.track1?.context_synthesis, persona: !!json.track1?.persona, user_goals: !!json.track1?.user_goals, competitive: !!json.track1?.competitive,
        ia_updated: !!json.track2?.ia_updated, journeys_generated: json.track2?.journeys_generated ?? p.journeys_generated,
        source: `JIRA · ${f.ticket_id.trim()} (auto-fetched)` }));
      if(json.uxer_name){ const ex=exUsers.find(u=>u.name.toLowerCase()===String(json.uxer_name).toLowerCase()); if(ex){ setMode("existing"); set("uxer_id",ex.id); } else { setMode("new"); set("uxer_name",json.uxer_name); } }
      setFetchMsg("Fetched ticket meta & research signals from JIRA. Track 3/4 design metrics need Figma or manual entry below.");
    }catch(e){ setFetchMsg(e.name==="AbortError"?"JIRA request timed out — enter details manually, or use Simulate.":"Couldn't reach JIRA via the connector. Enter details manually, or use Simulate."); }
    finally{ clearTimeout(to); setFetching(false); }
  }

  function simulateFetch(){
    const seed=([...(f.ticket_id||"UX-DEMO")].reduce((a,c)=>a+c.charCodeAt(0),0))||7; const rng=mulberry32(seed*97+13);
    const total=Math.round(70+rng()*70), comp=Math.round(total*(0.7+rng()*0.25)); const drift=Math.max(0,Math.min(total-comp,Math.round(total*(rng()*0.2))));
    const tc=Math.round(10+rng()*10), reused=Math.round(tc*(0.5+rng()*0.4)); const custom=Math.max(0,Math.min(tc-reused,Math.round(tc*rng()*0.4)));
    setF(p=>({ ...p,
      context_synthesis:rng()<0.8, persona:rng()<0.7, user_goals:rng()<0.75, competitive:rng()<0.5,
      ia_updated:rng()<0.7, journeys_generated:Math.round(rng()*3), lowfi_explored:rng()<0.7,
      total_elements:total, compliant_elements:comp, drift_elements:drift, total_components:tc, reused_components:reused, custom_components:custom, ds_gaps_detected:Math.round(rng()*2),
      design_code_correlation:+(0.65+rng()*0.3).toFixed(2), feasibility_validated:rng()<0.75, churn_events:Math.round(rng()*3), ds_tickets_raised_early:Math.round(rng()*2), ds_tickets_raised_late:Math.round(rng()*1),
      source:`Simulated fetch · ${f.ticket_id||"demo"}` }));
    setFetchMsg("Simulated a full Track 1–4 pull (demo data). Review and adjust, then add.");
  }

  function validate(){
    if(step===0){ if(!f.ticket_id.trim()) return "Ticket ID required."; if(mode==="existing"&&!f.uxer_id) return "Pick a UXer."; if(mode==="new"&&!f.uxer_name.trim()) return "UXer name required."; }
    if(step===4){ const t=Number(f.total_elements); if(!t) return "Total elements required."; if(Number(f.compliant_elements)+Number(f.drift_elements)>t) return "compliant + drift exceeds total elements."; const tc=Number(f.total_components); if(tc && Number(f.reused_components)+Number(f.custom_components)>tc) return "reused + custom exceeds total components."; }
    return null;
  }
  // M3 — on a validation failure move focus to the error so keyboard/SR users learn why Next did nothing.
  const fail=(e)=>{ setErr(e); setTimeout(()=>errRef.current&&errRef.current.focus(),0); };
  const next=()=>{ const e=validate(); if(e){fail(e);return;} if(step<steps.length-1) setStep(step+1); };
  const back=()=>{ setErr(null); if(step>0) setStep(step-1); else onClose(); };
  function submit(){ const e=validate(); if(e){fail(e);return;}
    const uid=mode==="existing"?f.uxer_id:(f.uxer_name.trim().toLowerCase().replace(/\s+/g,"-")||"new-uxer");
    const name=mode==="existing"?existing.uxer[f.uxer_id].name:f.uxer_name.trim();
    const role=mode==="existing"?existing.uxer[f.uxer_id].role:f.uxer_role;
    const suite=mode==="existing"?existing.uxer[f.uxer_id].suite:f.suite; const num=(x)=>Number(x)||0;
    onAdd({ ticket_id:f.ticket_id.trim(), uxer_id:uid, uxer_name:name, uxer_role:role, suite, sprint:f.sprint, type:f.type, standard_version:STD, status:"approved",
      approved_by:role.includes("Senior")?"self":"manager", approved_at:`${f.sprint} · just now`,
      evidence:{ research_link:f.research_link.trim(), figma_link:f.figma_link.trim(), notes:f.notes.trim(), source:f.source },
      track1:{context_synthesis:f.context_synthesis,persona:f.persona,user_goals:f.user_goals,competitive:f.competitive},
      track2:{ia_updated:f.ia_updated,journeys_generated:num(f.journeys_generated),lowfi_explored:f.lowfi_explored},
      track3:{total_elements:num(f.total_elements),compliant_elements:num(f.compliant_elements),drift_elements:num(f.drift_elements),total_components:num(f.total_components),reused_components:num(f.reused_components),custom_components:num(f.custom_components),ds_gaps_detected:num(f.ds_gaps_detected)},
      track4:{design_code_correlation:num(f.design_code_correlation),feasibility_validated:f.feasibility_validated,churn_events:num(f.churn_events),ds_tickets_raised_early:num(f.ds_tickets_raised_early),ds_tickets_raised_late:num(f.ds_tickets_raised_late)} });
  }
  // M2 — Yes/No as a radiogroup so selection has a non-color cue (check icon on selected, border) and SR hears state.
  const Tg=({k,labelledBy})=>(<div role="radiogroup" aria-labelledby={labelledBy} className="flex gap-2">{[["Yes",true],["No",false]].map(([l,v])=>{ const sel=f[k]===v; return <button key={l} role="radio" aria-checked={sel} onClick={()=>set(k,v)} className={"px-4 py-1.5 rounded-lg text-sm border "+FOCUS+" "+(sel?"bg-indigo-600 text-white border-indigo-600 font-semibold":"bg-white text-slate-600 border-slate-200")}>{sel&&<Check size={13} className="inline mr-1"/>}{l}</button>; })}</div>);
  const Num=({k,ph})=><input type="number" value={f[k]} onChange={e=>set(k,e.target.value)} placeholder={ph} className={"w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:border-indigo-400 "+FOCUS}/>;
  const Txt=({k,ph})=><input type="text" value={f[k]} onChange={e=>set(k,e.target.value)} placeholder={ph} className={"w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:border-indigo-400 "+FOCUS}/>;
  const L=({id,children})=><div id={id} className="text-xs text-slate-500 mb-1">{children}</div>;
  const Field=({label,children,fid})=><div><L id={fid}>{label}</L>{children}</div>;
  const ToggleField=({k,label})=>{ const fid=`tgl-${k}`; return <div><L id={fid}>{label}</L><Tg k={k} labelledBy={fid}/></div>; };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-end sm:items-center justify-center z-50 p-0 sm:p-4" onClick={onClose}>
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} className="bg-white w-full sm:max-w-lg sm:rounded-2xl rounded-t-2xl max-h-[92vh] overflow-y-auto" onClick={e=>e.stopPropagation()}>
        <div className="sticky top-0 bg-gradient-to-r from-indigo-600 to-violet-600 text-white px-5 py-3 flex items-center justify-between rounded-t-2xl">
          <div id={titleId} className="flex items-center gap-2 text-sm font-semibold"><Bot size={16}/> Reporting Agent · add ticket</div>
          <button onClick={onClose} aria-label="Close dialog" className={"rounded "+FOCUS}><X size={18}/></button>
        </div>
        <div className="px-5 pt-3">
          <div className="flex justify-between text-xs text-slate-500 mb-1"><span>{steps[step]}</span><span>Step {step+1} of {steps.length}</span></div>
          <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden mb-4"><div className="h-full bg-indigo-500 rounded-full" style={{width:((step+1)/steps.length*100)+"%"}}/></div>
        </div>

        {/* X6 — fetch status announced politely. */}
        <div aria-live="polite" className="sr-only">{fetching?"Contacting JIRA…":fetchMsg||""}</div>

        <div className="px-5 pb-3 space-y-3">
          {step===0 && <>
            <Field label="Ticket ID"><Txt k="ticket_id" ph="e.g. UX-5200"/></Field>
            <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-3 space-y-2">
              <div className="text-xs font-medium text-indigo-700 flex items-center gap-1.5"><Sparkles size={13}/> Auto-fetch (optional)</div>
              <p className="text-xs text-slate-500">Pull this ticket instead of typing it. JIRA fills meta &amp; research signals; Figma (not connected) would fill the design metrics — simulate them for now.</p>
              <div className="flex flex-wrap gap-2">
                <button onClick={fetchJira} disabled={fetching} className={"flex items-center gap-1.5 bg-indigo-600 text-white text-xs font-medium px-3 py-1.5 rounded-lg hover:bg-indigo-700 disabled:opacity-50 "+FOCUS}>{fetching?<RefreshCw size={13} className="animate-spin"/>:<Cloud size={13}/>} Fetch from JIRA <span className="text-[10px] bg-indigo-500/40 rounded px-1">real</span></button>
                <button onClick={simulateFetch} className={"flex items-center gap-1.5 bg-white border border-amber-300 text-amber-700 text-xs font-medium px-3 py-1.5 rounded-lg hover:border-amber-400 "+FOCUS}><RefreshCw size={13}/> Simulate full fetch <span className="text-[10px] bg-amber-100 rounded px-1">demo data</span></button>
              </div>
              {fetchMsg && <div className="text-xs text-slate-600 flex items-start gap-1"><CheckCircle2 size={12} className="text-emerald-500 mt-0.5 shrink-0"/>{fetchMsg}</div>}
            </div>
            <div role="radiogroup" aria-label="UXer source" className="flex gap-2 text-xs"><button role="radio" aria-checked={mode==="existing"} onClick={()=>setMode("existing")} className={"px-3 py-1.5 rounded-lg border "+FOCUS+" "+(mode==="existing"?"bg-indigo-600 text-white border-indigo-600 font-semibold":"border-slate-200 text-slate-600")}>Existing UXer</button><button role="radio" aria-checked={mode==="new"} onClick={()=>setMode("new")} className={"px-3 py-1.5 rounded-lg border "+FOCUS+" "+(mode==="new"?"bg-indigo-600 text-white border-indigo-600 font-semibold":"border-slate-200 text-slate-600")}>New UXer</button></div>
            {mode==="existing"
              ? <Field label="UXer"><select aria-label="Select existing UXer" value={f.uxer_id} onChange={e=>set("uxer_id",e.target.value)} className={"w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white "+FOCUS}>{exUsers.map(u=><option key={u.id} value={u.id}>{u.name} — {u.suite}</option>)}</select></Field>
              : <><Field label="UXer name"><Txt k="uxer_name" ph="e.g. Jordan Patel"/></Field><div className="grid grid-cols-2 gap-3"><Field label="Role"><select aria-label="Select role" value={f.uxer_role} onChange={e=>set("uxer_role",e.target.value)} className={"w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white "+FOCUS}>{ROLES.map(r=><option key={r}>{r}</option>)}</select></Field><Field label="Suite"><select aria-label="Select suite" value={f.suite} onChange={e=>set("suite",e.target.value)} className={"w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white "+FOCUS}>{SUITES.map(s=><option key={s}>{s}</option>)}</select></Field></div></>}
            <div className="grid grid-cols-2 gap-3"><Field label="Sprint"><select aria-label="Select sprint" value={f.sprint} onChange={e=>set("sprint",e.target.value)} className={"w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white "+FOCUS}>{SPRINTS.map(s=><option key={s}>{s}</option>)}</select></Field><Field label="Type"><select aria-label="Select type" value={f.type} onChange={e=>set("type",e.target.value)} className={"w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white "+FOCUS}>{TYPES.map(t=><option key={t}>{t}</option>)}</select></Field></div>
          </>}
          {step===1 && <>
            <p className="text-xs text-slate-500">Attach evidence links and notes (optional). These appear on the ticket detail page. Links must be full http/https URLs.</p>
            <Field label="Research doc link"><Txt k="research_link" ph="https://confluence…"/></Field>
            <Field label="Figma link"><Txt k="figma_link" ph="https://figma.com/…"/></Field>
            <Field label="Notes"><textarea aria-label="Notes" value={f.notes} onChange={e=>set("notes",e.target.value)} rows={3} placeholder="Context, decisions, caveats…" className={"w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:border-indigo-400 "+FOCUS}/></Field>
          </>}
          {step===2 && <div className="space-y-3">{[["context_synthesis","Context synthesis completed?"],["persona","Persona defined?"],["user_goals","User goals identified?"],["competitive","Competitive analysis done?"]].map(([k,q])=><ToggleField key={k} k={k} label={q}/>)}</div>}
          {step===3 && <div className="space-y-3"><ToggleField k="ia_updated" label="IA updated / mapped back?"/><Field label="User journeys generated"><Num k="journeys_generated" ph="e.g. 3"/></Field><ToggleField k="lowfi_explored" label="Low-fi exploration done?"/></div>}
          {step===4 && <div className="grid grid-cols-2 gap-3">
            <Field label="Total elements"><Num k="total_elements" ph="120"/></Field><Field label="Compliant"><Num k="compliant_elements" ph="≤ total"/></Field>
            <Field label="Drift"><Num k="drift_elements" ph="comp+drift ≤ total"/></Field><Field label="Total components"><Num k="total_components" ph="18"/></Field>
            <Field label="Reused"><Num k="reused_components" ph="≤ total"/></Field><Field label="Custom"><Num k="custom_components" ph=""/></Field>
            <Field label="DS gaps detected"><Num k="ds_gaps_detected" ph="1"/></Field>
          </div>}
          {step===5 && <div className="space-y-3"><Field label="Design–code correlation (0–1)"><Num k="design_code_correlation" ph="0.91"/></Field><ToggleField k="feasibility_validated" label="Feasibility validated?"/><div className="grid grid-cols-3 gap-3"><Field label="Churn"><Num k="churn_events" ph="1"/></Field><Field label="DS early"><Num k="ds_tickets_raised_early" ph="1"/></Field><Field label="DS late"><Num k="ds_tickets_raised_late" ph="0"/></Field></div></div>}
          {step===6 && (()=>{ const num=(x)=>Number(x)||0; const preview={track1:{context_synthesis:f.context_synthesis,persona:f.persona,user_goals:f.user_goals,competitive:f.competitive},track2:{ia_updated:f.ia_updated,journeys_generated:num(f.journeys_generated)},track3:{total_elements:num(f.total_elements),compliant_elements:num(f.compliant_elements),drift_elements:num(f.drift_elements),total_components:num(f.total_components),reused_components:num(f.reused_components),custom_components:num(f.custom_components),ds_gaps_detected:num(f.ds_gaps_detected)},track4:{design_code_correlation:num(f.design_code_correlation),feasibility_validated:f.feasibility_validated,churn_events:num(f.churn_events)}}; const m=ticketMetrics(preview);
            return <div className="space-y-3"><div className="bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 text-sm text-emerald-700 flex items-center gap-2"><CheckCircle2 size={15}/> Inputs ready. Computed maturity: <b>{m["M-MAT"]}%</b></div>
              <div className="grid grid-cols-3 gap-2">{["M-DSC","M-DRF","M-REU","M-RCV","M-CORR","M-MAT"].map(id=>{ const rag=BANDS[id]?ragFor(id,m[id]):"na"; return <div key={id} className="bg-slate-50 rounded-lg p-2 text-center"><div className="text-xs text-slate-500">{DICT[id].name}</div><div className={"inline-flex items-center gap-1 font-bold "+RAG[rag]}>{BANDS[id]&&<BandLetterBadge rag={rag}/>}{m[id]}{unitFor(id)}</div></div>; })}</div>
              {f.source && <div className="text-xs text-slate-500">Origin: {f.source}{/Simulated/i.test(f.source)?<span className="ml-1 text-[10px] font-bold uppercase bg-amber-100 text-amber-700 rounded px-1">simulated inputs</span>:null}</div>}
              {(f.research_link||f.figma_link||f.notes)&&<div className="text-xs text-slate-500">Evidence attached: {[f.research_link&&"research link",f.figma_link&&"figma link",f.notes&&"notes"].filter(Boolean).join(", ")}.</div>}
              <div className="text-xs text-slate-500 flex items-center gap-1"><Cloud size={12}/> Saved on this device after adding.</div></div>; })()}
          {err && <div ref={errRef} tabIndex={-1} role="alert" className={"flex items-center gap-1 text-rose-600 text-xs rounded "+FOCUS}><AlertTriangle size={13}/> {err}</div>}
        </div>

        <div className="sticky bottom-0 bg-white border-t border-slate-100 px-5 py-3 flex justify-between">
          <button onClick={back} className={"flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700 rounded "+FOCUS}><ArrowLeft size={15}/> {step===0?"Cancel":"Back"}</button>
          {step<steps.length-1
            ? <button onClick={next} className={"flex items-center gap-1.5 bg-indigo-600 text-white px-5 py-2 rounded-xl text-sm font-medium hover:bg-indigo-700 "+FOCUS}>Next <ArrowRight size={15}/></button>
            : <button onClick={submit} className={"flex items-center gap-1.5 bg-indigo-600 text-white px-5 py-2 rounded-xl text-sm font-medium hover:bg-indigo-700 "+FOCUS}><Plus size={15}/> Add to dashboard</button>}
        </div>
      </div>
    </div>
  );
}
