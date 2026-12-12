# DeltaV Control Studio — Visual Explorer

Interactive offline Control Studio trainer and running handbook for mastering **Emerson DeltaV Control Studio** using strictly native DeltaV terminology and plain-English mental models. Every file follows the **`pd` Prime Directive**: native DeltaV only, "Official DeltaV" vs. "AI Mental Model" always labeled, plain English before syntax, exact click paths, full parameter paths, and no arrow-chain shorthand.

## Files in This Repository

- **`index.html` ("Visual Explorer")** — Standalone interactive Control Studio trainer (launch with `run`, or open directly in Chrome/Edge). Pick a module in the top-left dropdown (**9 modules, 30 views**):
  - **`EM_TANK_CHARGE`** (Command-Driven EM, 5 tabs): the Pattern 1 SFC and the Pattern 2–4 FBD sheets, a Full Control Studio view with the 4-Pattern Lens study aid, Hold/Restart/Abort, and live faults (reversed execution order, `CALC` `.ST` omission, re-tare overfill, stuck valve, bad scale).
  - **`EM_XFER_HDR`** (State-Driven EM, 4 tabs): authentic 8-row `Items × States` table, `1.5 s` valve-travel anti-dead-head pump gate (`Stroke: Traveling (1.5s)`, *Course 7016* p. 169), operator `AUTO` mode lockout, dual-clause overpressure / Bad-`.ST` override + `[N]` vs. `[P]` write-contention toggle (`Phase Cmd: [N] Fight!`), and the `8.0 s` alignment alarm (`TIMER` vs. `PRE_OUT_D` / `OUT_D`).
  - **`EM_2STAGE_VLV`** (State-Driven 2-stage valve from Course 7016, 3 tabs): `(not written)` cells, bumpless operator `Auto Mode` handback + manual faceplate stroke, mechanical stuck-bulk staging fault, and the Subordinate-CM health watchdog `'^/CM_DRIB_XV/PV.ST' <= BAD` vs. hardcoded `'//BL_500...'` class bug toggle (`Bug: '//BL500'!`).
  - **`FIC_101`** (analog PID loop, 4 tabs): `AI1` (`FIELD_VAL` / `PV` / `OUT` checkpoints with `AUTO`/`MAN` `Constant` integral-freeze / `SIMULATE` mode selector), `PID1` (`IO_IN` override, `Direct_Acting`, `Target to Manual if Bad IN`), and `AO1` (`SP_WRK` / `OUT` / `IO_OUT` mA with `IO_OPTS: Increase to Close` + `MAN`-mode trap & Fisher DVC `ConfigErr`), gray dotted `BKCAL` feedback wire with Case 8E broken-wire `Cas/Auto` stall toggle (`BKCAL: BROKEN! (Cas/Auto)`), `IMan`, anti-windup, track interlock, Unwired Boxes X-Ray & Continuous FBD Pull vs. Push rules (Study Guide Sections 2.5, 3.4.3 & 8.2.2), and `ISEL` voting plus composites.
  - **`CASCADE_201`** (2 tabs): master-to-slave cascade with a double `BKCAL` chain, plus the `CTLSL` low-select override.
  - **`3WT-0001-NEUT`** (real-plant PCSD EM, 4 tabs): the photographed P&ID, all 6 SFCs, all 19 bound devices, the `MONITOR` / `OAR` / `TMR1` drill-downs, and `OPR_CMD_MASK = 47`.
  - **`3WT-0001-AIC002`** (split-range pH, 3 tabs): the `SPLTR1` V-curve, 50% safe track vs. 0% acid dump, and the `AI02AVG` + `AI02RMP` `RCAS` ecosystem.
  - **`CM_PMP_101`** (DC safety lab, 3 tabs): the 4 safety pins, the `SP Track` × `Reset Required` truth matrix (including the *FBR* p. 421 Row 2 `RESET_D` auto-resume trap), the `DC_STATE` state machine, and Tab 3 `DC1/STATE_MASKS` (4 checkbox symbols & `'11'` dual-switch fault) + `MTR-11_ILOCK` `BFI1` First-Out cascade-trip latch.
  - **`LIVE_SAFETY_12`** (2 tabs): DeltaV Live GEM icon masking, `ALARMS[1]` ranking, partial download, cold-restart NVM, and the Dynamic Reference CPU rule.
  - **Guided Lab Runner (`🎓 Lab Runner`):** 15 workshops, 64 labs, and 135 auto-checked checkpoints, matched click-for-click to the Study Guide workshops. Each workshop's `🚀 Launch in Visual Explorer` link opens it directly (`index.html?ws=ws1` through `ws14`, plus `ws3b`). Click `⚡ Load Lab` before each lab: checkpoints only count for the loaded lab, and inspection checkpoints require clicking the named block. `↺ Reset Checks` clears saved progress.
- **`ex.html` ("Expression Forge")** — Expression and parameter trainer (launch with `run ex`): 54 self-tested drills (18 Decode Cold, 20 Forge Builder, 16 Fix the Bug) plus the live On-Line Tree evaluator covering core ST, PW Neutralization, Chapter 0.5 parameter paths, Section 3.4.3 Pull/Push/`.CST`/writability, Chapter 4 SFC Stored-Assignment reset / step-scoped `PENDING_CONFIRMS` / `TIME.CV >=` jitter rules, Chapter 5 `/+/` Phase-root / `'//#ALIAS#/'` & `'/aliasname.IGN'` / `RESTART_LOGIC` latch-clear vs. re-tare rules, Chapter 6 `DC1` Cascade hardware-jam vs. `PID1` `IMan` triage checks, Chapter 7 Subordinate `'^/'` contained-CM watchdogs & `CND_HDR_HI` overpressure/Bad-`.ST` overrides, and Chapter 8 `AI1`/`AO1` checkpoints, 5-step `BKCAL` `Cas/Auto` handshake, 3-block closed-loop readiness, & `OS` option-edit mode gate.
- **`DeltaV_Study_Guide.html`** and **`DeltaV_Study_Guide.pdf`** — Editable source and print-ready textbook (edition `v6.5+`, 182 pages): Chapter 0 starter kit, Chapters 1–12, Field Guide, mastery drills and exam, and 15 hands-on workshops that use the exact Visual Explorer button labels.
- **`reference.html`** and **`reference.pdf`** — 10-page chapter-by-chapter quick-recall sheet.
- **`DELTAV_VERIFIED_FACTS.md`** — Every DeltaV fact used, cited by source PDF and page (`pdf reference/` and `additionalPDFs/`).
- **`SESSION_VOCAB.md`** — Quick-reference cheat sheet of DeltaV tiers, function blocks, operating modes, wire endings, and path syntax.
- **`pd`** — The Prime Directive that governs every edit.
- **`WHERE_WE_ARE.txt`** — Progress tracker (current edition `v6.5`): where we've been, where we are now, and the roadmap.
- **`explain_further.txt`** — Passages flagged for deeper explanation, with where each one is now answered.
- **`build-pdf.ps1`** — Regenerates both PDFs with headless Chrome or Edge.

## Rebuilding the PDFs

`build-pdf.ps1` regenerates both `DeltaV_Study_Guide.pdf` and `reference.pdf`:

```powershell
powershell -ExecutionPolicy Bypass -File .\build-pdf.ps1
```
