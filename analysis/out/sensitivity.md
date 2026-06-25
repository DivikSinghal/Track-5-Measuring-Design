# Track 5 — Sensitivity Analysis Results (generated)

Run date: 2026-06-24. Deterministic over SEED (69 tickets, 9 UXers).
Data caveat: DSC, DRF, REU (~55% of M-MAT) derive from Track 3/4 = Figma, which is NOT connected — seeded/simulated. Magnitudes are directional.

## Self-checks
| Check | Result | Detail |
|---|---|---|
| DETERMINISM (two runs byte-identical) | PASS | identical (7293 bytes) |
| PARITY (shared engine == monolith maturityFrom, all scopes, default weights) | PASS | 0 mismatches across 69 tickets + 9 UXers + 3 suites + org |
| ROLL-UP RECONCILIATION (engine org roll-up == pooled-counts, v1.0) | PASS | engine org M-MAT=57, independent pooled M-MAT=57, drift=0 |

## Weight scenarios
| Scenario | orgScore | range | stdev | Spearman vs default | rank flips | band flips |
|---|---|---|---|---|---|---|
| Default (current dashboard) | 57 | 49 | 20.92 | 1 | 0 | 0 |
| W1 lean, no ADOPT (renorm 6 dims) | 57 | 49 | 21.05 | 1 | 0 | 0 |
| BE recommended | 50 | 45 | 19.28 | 1 | 0 | 3 |
| RCV-max edge (.28) | 54 | 53 | 22.57 | 1 | 0 | 0 |
| DSC-max edge (.22) | 58 | 48 | 20.62 | 1 | 0 | 0 |
| Model: +CORR 0.10 (funded from DSC) | 60 | 46 | 19.67 | 1 | 0 | 0 |

## VEL constant (velK)
Org-scope velocity = 13.8 tickets/sprint. At ticket scope every M-VEL=1 -> VELnorm identical (distinct values: 1) -> zero discrimination.
| velK | ticket-scope contribution (pts) | org-scope contribution (pts) | org M-MAT |
|---|---|---|---|
| 11 | 0.55 | 5 | 51 |
| 6 | 0.3 | 4.14 | 50 |
| 1 | 0.05 | 0.69 | 47 |

## Binary vs graded RCV
Binary org RCV = 30.4%, graded org RCV = 63%. Partial-research tickets = 42/69. Effect on org M-MAT (default weights): 9.13 pts.

## CORR inclusion
Pearson(CORR,DSC)=0.991; Pearson(CORR,100-DRF)=0.992. +CORR 0.10: Spearman 1, rank flips 0, band flips 0.

## RAG threshold sweep (M-MAT)
| Bands (green/amber) | UXer flips | suite flips | UXer dist G/A/R |
|---|---|---|---|
| 75/60 | 0 | 0 | 3/0/6 |
| 70/40 | 3 | 3 | 3/3/3 |
| 80/65 | 2 | 0 | 1/2/6 |
| 65/50 | 1 | 3 | 3/1/5 |
| 85/70 | 3 | 0 | 0/3/6 |

## Roll-up reconciliation
mean-of-children org M-MAT=57; pooled-counts org M-MAT=57; drift=0 pts.

