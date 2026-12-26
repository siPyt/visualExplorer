# DeltaV Control Studio — Visual Explorer

Interactive offline Control Studio trainer and running handbook for mastering **Emerson DeltaV Control Studio** using strictly native DeltaV terminology and plain-English mental models. Every file follows the **`pd` Prime Directive**: native DeltaV only, "Official DeltaV" vs. "AI Mental Model" always labeled, plain English before syntax, exact click paths, full parameter paths, and no arrow-chain shorthand.

## Start with process waste neutralization

The [Study Guide](DeltaV_Study_Guide.html#master-toc) and [414-page PDF](DeltaV_Study_Guide.pdf)
share a question-based index on page 2 of the PDF. Each chapter offers a link to
its printed page. For a first pass through Chapter 11, use the following pages.

| PDF page | What to practice |
| --- | --- |
| [287](DeltaV_Study_Guide.pdf#page=287) | Trace both tanks, pumps and return routes on the process map. |
| [298](DeltaV_Study_Guide.pdf#page=298) | Cover the last column and predict the result at each of nine snapshots. |
| [299](DeltaV_Study_Guide.pdf#page=299) | Try Workshop 11A in Lab Runner and check each action against its observation. |
| [313](DeltaV_Study_Guide.pdf#page=313) | Use the four outlet readings to write a handover, then compare it with the example. |
| [402](DeltaV_Study_Guide.pdf#page=402) | Test yourself in Appendix B. Questions 17, 18 and 24 revisit process waste. The printed key starts on page 404. |

Keep the PDF beside the HTML files. If your PDF reader blocks local links, open
the [HTML guide](DeltaV_Study_Guide.html#ch11) and use **Open lab** beside the
question to launch the matching exercise.

Open the [nine-stage walkthrough](index.html?tour=waste). Read the two tank levels,
predict one change, then compare the original and new readings with the diagram.
Try **7. DISCHARGE** and **8. H4000** together. Both can show a discharge hold.
Explain which test failed in each case and why the valve went back to recirculation.
**Reset stage** repeats a comparison. **Review gaps** revisits unanswered or missed
questions. The walkthrough remembers results in this browser separately from lab checks.

### Build a check and prove it works

Open [Build and test](build.html#waste) from the Chapter 11 tools or process
waste walkthrough. Select **Try a faulty build** first. Compare **Your build**
with **Expected** at the first difference. Both columns may show the same pump
and valve requests even though one calls the stop a finish and the other a hold.

1. Select **Revisit choice** to return to the decision responsible for the first
   difference. Predict the effect of your change, then select **Test my build**.
2. Select a run and use the scan slider to compare the inputs and checks.
   **Show full paths** explains the handoffs. **Read the logic behind my choices**
   shows the expressions or table paths your choices produced.
3. After all the scans match, select **Try a fresh example**. Explain it, then
   choose readings that make a deliberately faulty version disagree with yours.
   **Compare both builds** checks whether your test exposed the fault.

| Exercise | What to prove | Follow it in Visual Explorer |
| --- | --- | --- |
| [Discharge](build.html#waste) | Can a bad reading block the normal finish even at the heel? | [Lab 11A5](index.html?ws=ws12&lab=12a5) |
| [Tank charge](build.html#charge) | When can the close step exit, and when can the phase move on? | [Lab 1A2](index.html?ws=ws1&lab=1a2) |
| [Tank A route](build.html#header) | Can a mode change remove confirmation with all three valves in position? | [Lab 7E](index.html?ws=ws7&lab=7e) |

These AI Mental Model exercises evaluate fixed training records offline. Each
module keeps its build choices and completed challenge in this browser. The
exercises do not compile or download logic, change the simulator or award lab
credit. The printed guide remains usable alongside the exercises.

### Can you explain the result without the walkthrough?

Open [Find the cause](index.html?tour=waste&practice=1) from the walkthrough or
Chapter 11. Each round has three cases. Read the original values, predict which
single change will meet the goal and pick that change. Compare the two columns.
Say why the equipment responded that way before choosing an explanation.
If you get stuck, **Show me where to look** points to the relevant readings.

At the end, try the prompts aloud with the table out of sight. Open **Compare
your explanation** to check your reasoning. **Retry with new readings** revisits
topics you missed or needed help with. Each topic has three versions. Independent
answers schedule review after 1, 3, 7, 14 and 30 days. Early repeats keep the
same due date. Return here to resume the round or start the next review.

The practice diagram uses copies of the simulator inputs. The highlighted lines
show the commanded routes. The snapshots are training examples and cannot
establish actual flow, permissions or restart conditions at a site.

Use the [Chapter 11 map](DeltaV_Study_Guide.html#waste-map) and the
[13 guided labs](DeltaV_Study_Guide.html#lab-12a1) to trace the controls inside the unit.
Open the [Study Guide PDF](DeltaV_Study_Guide.pdf) and expand its bookmarks to jump to a
chapter, workshop or lab. In the HTML guide, press **/** to search text, tag names and
lab questions. **Resume** at the top returns to the last section you were reading.

## Set up Codex on a new PC

1. Open the cloned visualExplorer folder in VS Code. If an assistant is already available, ask it to "Set up Codex for this project and help me resume work."
2. Install [Codex by OpenAI](https://marketplace.visualstudio.com/items?itemName=openai.chatgpt) from the workspace recommendations or run `code --install-extension openai.chatgpt` in a terminal with the VS Code CLI.
3. Open Codex in the VS Code sidebar. Choose **Sign in with ChatGPT** if prompted and finish in your browser. GitHub access and ChatGPT sign-in are separate. Keep credentials on this PC.
4. Start a Codex chat and ask it to read AGENTS.md, check Git status and summarize the latest commit. Compare WHERE_WE_ARE.txt with recent commits before resuming work.

The extension recommendation requires your action. [OpenAI's IDE guide](https://developers.openai.com/codex/ide/) covers installation and sign-in.

To resize Visual Explorer, drag the dividers beside the Lab Runner and Inspector,
or above Parameter View. In the Full Control Studio views, drag the divider
beside the Hierarchy View. Focus any divider and use the arrow keys to resize it.

## Study pharmaceutical automation

Open **Pharma automation** in Math & Coach or [start with the carton count](pharma-study.html?topic=gmp).
Select each record entry to see what it establishes. Answer both checks in each
lesson. Use **Review misses** to revisit the questions that still need work.
The lessons and feedback work offline with the accompanying `src` folder.

| Lesson | Evidence to examine |
| --- | --- |
| [GMP and ALCOA+](pharma-study.html?topic=gmp) | A corrected count and its history |
| [System validation](pharma-study.html?topic=validation) | A requirement, IQ, OQ, PQ and a failed test |
| [21 CFR Part 11](pharma-study.html?topic=part11) | The meaning of a signature on a previous revision |
| [ISA-88 batch control](pharma-study.html?topic=isa88) | The task, assigned unit and recipe for one job |
| [Deviations and CAPA](pharma-study.html?topic=capa) | A proposed cause and an effectiveness check |
| [Pharma utilities](pharma-study.html?topic=utilities) | Sensor locations, timestamps, units and missing readings |
| [Change control](pharma-study.html?topic=change) | A pressure conversion in a shared display and export |

Finish with [Line 3](pharma-study.html?topic=line). Make seven decisions about
the same report, then follow a review link to revisit any topic. Your browser
keeps the latest outcome for each of the 21 checks separately from exam scores.
Use the [printable workbook](Pharma_Automation.pdf) for the seven lessons on
pages 1–7, the case on pages 8–9 and the removable answer key on pages 10–12.

All records, test criteria and site processes are fictional. Each lesson lists
its sources under **Sources and scope**. External reading requires a connection.
The U.S., UK, EU, WHO and ISA references have distinct scopes. For actual work,
use the applicable requirements and approved site procedures.

## Practice a shift handover

Open **Math & Coach** and select the coach tab, or open either exercise directly.
Both work offline with the accompanying `src` folder. They keep their own results
in your browser and leave the simulator, workshop checks and exam scores alone.

**[Pharma batch review](pharma.html)** includes six fictional U.S. packaging records.
Start with [the signature case](pharma.html?case=3). Decide what the equipment
sequence establishes, inspect the signature evidence and give the incoming shift
a limited conclusion. Compare your handover with the example and mark the points
you covered. Only the result is stored. Changing cases clears the draft.

The other cases cover label reconciliation, changes to an electronic record,
recipe revision history, timestamps and the possible extent of a discrepancy.
Each case links to U.S. regulatory reading. A separate
[printable casebook](Pharma_Batch_Review.pdf) has the exercises on pages 1–3
and the worked handovers on pages 4–6. All examples and workflow assumptions
are for training. Use fictional information only.

**[PID shift practice](practice.html)** gives four calculations and a spoken
handover per mixed round. Work from memory first. A hint, uncertain answer or
miss brings the skill back with another example. Independent answers schedule
reviews after 1, 3, 7, 14 and 30 days. The optional timer uses no microphone.
The first [two-page worksheet](PID_Shift_Practice.pdf) includes a separate key.
The print button creates a worksheet for the current round.

## Advanced PID and pH control

[Chapter 11.8](ph-control.html) follows the process waste exercises on pages 317–319
of the study guide. Open **§11.8 Advanced pH** from the neutralization or AIC002
toolbar. The seven A/B experiments cover proportional and integral action, mixing
delay, reset time, windup, setpoint ramps, gain reduction and derivative noise.

Try [Mixing delay](ph-control.html?lesson=2). Choose **B · 13 s delay** and then
**First crossing**. At second 23, compare the tank with the probe and look for
the command that left the controller at second 10. Scrub either plot or use the
time slider and arrow keys. A and B keep the same cursor time. **Save CSV** exports
the selected run with all settings and 181 samples, including second zero.

The model is a fictional batch exercise with a nonlinear tank response, a delayed
command and a lagging probe. Its one-second samples, tuning values and settling
band are for practice only. It has no controller connection or effect on lab scores.

### Chapter 11.9 · From pH chemistry to PID tuning

Open [the engineering exercises](ph-mastery.html) or select **§11.9 PID tuning**
on either process waste toolbar. Follow pages **320–329** in the study guide.

1. [Buffer capacity](ph-mastery.html#balance) compares equal pH readings with different
   buffer concentrations. Check the exact equilibrium against a tangent estimate.
2. [Identify the process](ph-mastery.html#fit) gives you a step record. Estimate the
   gain, delay and time scale, then try the integrating record.
3. [Test the tuning](ph-mastery.html#challenge) compares two controllers on the same
   fictional local process. Choose **Increase gain and delay** followed by **Try λ = 24 s**.
   Compare phase margin, absolute error and commanded output travel.
4. [Diagnose a fault](ph-mastery.html#faults) asks which evidence would distinguish
   competing explanations in five shift reports. Finish with the worked oral exam
   on page 329.

These are separate idealized models. The trim experiment assumes one active branch.
Its output points and time scales are specific to that model. The guide explains
the assumptions and gives the derivations and references.

## Try the Prediction Lab

Open [Same pH, different outcome](predict.html?ch=11&lab=12a5) or select **Prediction Lab**
in Visual Explorer. Predict both outcomes before choosing a reason. After checking, use
**Try it aloud** to test the rule against a third situation. **Review** collects mistakes
and guesses in this browser. A correct, confident retry clears the item. These 19 pairs
cover all 16 chapters and do not change your workshop or exam scores.

For the discharge example, select **Test AI001 status**. Leave the simulated pH at 8.0,
change **AI001 status** to **Bad** and inspect the three conditions in the right pane.
Compare the highlighted HOLD branch with **Lab 11A5**, where pH itself changes. This
exercise models the training example. It cannot establish a site's configuration or limits.

Practice the [shift handover](DeltaV_Study_Guide.html#study-11-predict) on page 313 of
the PDF. Then try the [live split-range plot](index.html?math=split). Compare 0% and
50% at the splitter input, then select **27.6%** to reproduce the Chapter 11 scan.
In the adjacent flow exercise, change the time unit and explain how INT1 can count
120 L when only 2 L passed the meter.

The guide and **Math & Coach** count four milestones per chapter. Mark the chapter read
and solve both clinic questions, complete every workshop check, solve the Forge drills
and pass the exam. Older partial scores may now show as unfinished. The first unfinished
lab opens at step one. Replaying keeps earned credit until you select **Reset Checks**.

Keep the `src` folder with the HTML files. For shared progress across tabs, run
`npm start` and open [Visual Explorer](http://127.0.0.1:5173/). Use the same browser
profile and address for the book, simulator and Forge. Direct file opening also works,
but browsers may isolate storage for each local file.

## Follow a workshop

Open [Lab 0A3](index.html?ws=ws0a&lab=0a3) to practice converting weight to loop current.
You can also open the [Study Guide](DeltaV_Study_Guide.html#lab-0a3) and select **Open lab**.
In the simulator, **Lab Runner** has separate workshop and lab menus. Selecting a lab loads it.

1. Read the question at the top. Use **Do this step** to operate the simulator from
   Lab Runner, or click the outlined control yourself. **Find control** focuses a toolbar
   control. **Zoom to target** centers a diagram item. **Fit** restores the full view.
2. Compare **What to notice** with the diagram or Inspector. In 0A3, set **CM_TANK_WT**
   to **350 kg** and check for **5.12 mA** on WT-101. Then try **600 kg**.
   **Back one step** rebuilds the earlier example so you can compare the two readings.
   **Restore this step** recovers from changing another control.
3. Answer the question out loud. **Review my steps** pairs each action with an observation.
   Read **Why it matters** and open the section link for the underlying calculation.
   Use **Next** for the next lab or **Reload Lab** to repeat this one. **Reset Checks**
   clears the selected workshop.

Run `node --test tests/workshops.test.cjs` to check the guide links and replay the labs
in a temporary Chrome or Edge profile. Set `CHROME_PATH` for a nonstandard browser location.

## Files in This Repository

- **`index.html` ("Visual Explorer")** — Standalone interactive Control Studio trainer (launch with `run`, or open directly in Chrome/Edge). Pick a module in the top-left dropdown (**12 modules, 38 views**):
  - **`EM_TANK_CHARGE`** (Command-Driven EM, 6 tabs): the Pattern 1 SFC (with interactive Chapter 1 *Course 7009* pp. 462–465 `A_ABT_ON_NEW_CMD` default-`FALSE` vs. `TRUE`, `A_CMD_CHANGED`, `A_RESTART_REQ` vs. `A_RESTART`, 3-tier direct-CM write-contention controls, and Chapter 4 Stored Assignment `[S]` vs. `[R]` reset trap / `'S10_CHARGE_OPEN/A2/ACTIVE.CV' := False;` + step-scoped `[P]` `PENDING_CONFIRMS`/`CONFIRM_FAIL` pills) and the Pattern 2–4 FBD sheets (including Chapter 2 `ACT1` `FAIL_REQ := 1` omission `S10 [N]` execution-race toggle + Chapter 4 `ACT1` `IN_D=1` `BadNoComm` `.ST` test on Tab 2, `XFR1/SELECTOR` worse-status `BAD` `.ST` toggle + `XFR1/BAL_TIME = 30 s` ramp short-charge bug toggle on Tab 3, `CND5/DISABLE = True` vs. `PRE_OUT_D = 1` bypass trap on Tab 4, and adjustable `0.5 s / 1.0 s / 2.0 s` EM Scan Rate scaling `#3`-to-`#2` dashed feedback lag), a Full Control Studio view with the 4-Pattern Lens study aid, Tab 6 **Ch. 0 Signal & Baton X-Ray** (`4–20 mA` `0..5000 kg` loop math, 4-box vs. 3-box front-door path decoder, all 4 `.ST` status bands `0 / 80 / 128 / 200`, 3-step `DC1` discrete baton pass, operator `AUTO` faceplate `SP_D`, and `0..3 s` mid-stroke freeze), Hold/Restart/Abort, and live faults (reversed execution order, `CALC` `.ST` omission, re-tare overfill, stuck valve, bad scale).
  - **`EM_XFER_HDR`** (State-Driven EM, 4 tabs): authentic 8-row `Items × States` table, *Course 7017* p. 244 child Control Module 4-piece prep simulator (`Child CM Prep: All 4 OK ✓` vs. unchecked `DC1` `CAS` mode vs. unwired `CAS_SP` dead end), `1.5 s` valve-travel anti-dead-head pump gate (`Stroke: Traveling (1.5s)`, *Course 7016* p. 169), operator `AUTO` mode lockout, dual-clause overpressure / Bad-`.ST` override + `[N]` vs. `[P]` write-contention toggle (`Phase Cmd: [N] Fight!`), and the `8.0 s` alignment alarm (`TIMER` vs. `PRE_OUT_D` / `OUT_D`).
  - **`EM_2STAGE_VLV`** (State-Driven 2-stage valve from Course 7016, 3 tabs): `(not written)` cells vs. `Auto Mode` `= CLOSE` slam-shut bug toggle (`Auto Mode Cells: (not written) ✓`), bumpless operator `Auto Mode` handback + manual faceplate stroke, mechanical stuck-bulk staging fault, and the Subordinate-CM health watchdog `'^/CM_DRIB_XV/PV.ST' <= BAD` vs. hardcoded `'//BL_500...'` class bug toggle (`Bug: '//BL500'!`).
  - **`FIC_101`** (analog PID loop, 4 tabs): `AI1` (`FIELD_VAL` / `PV` / `OUT` checkpoints with `AUTO`/`MAN` `Constant` integral-freeze / `SIMULATE` mode selector, orifice `Indirect Square Root` & `LOW_CUT = 3.5 gpm` zero-drift ghost-flow bench, + Chapter 3 Tier-2 `Write AI1/OUT := 99` `AUTO`-overwrite vs. `MAN`-hold test pill), `PID1` (2-DOF `STRUCTURE` `BETA = 1` vs. `BETA = 0` anti-kick toggle, `IO_IN` override, `Direct_Acting`, `Target to Manual if Bad IN`, Case 10E `TRACK_OPT: Use Last Good Value` vs. `Track if Bad` switchover Bad-wire bench, and Official 4-Tier `OOS > IMan > LO > Target` mode-priority resolution), and `AO1` (`SP_WRK` / `OUT` / `IO_OUT` mA with `IO_OPTS: Increase to Close` + `MAN`-mode trap & Fisher DVC `ConfigErr`), gray dotted `BKCAL` feedback wire with Case 8E broken-wire `Cas/Auto` stall toggle (`BKCAL: BROKEN! (Cas/Auto)`), `IMan`, anti-windup, track interlock, Unwired Boxes X-Ray & Continuous FBD Pull vs. Blind Push + `.CST` remote link-loss bench (Study Guide Sections 2.5, 3.4.3 & 8.2.2), and Tab 4 `ISEL1` `2oo3` `Middle` voting (`MIN_GOOD = 2` quorum-loss bench + `OP_SELECT = 2` manual lock) plus `COMP_PMP_ILOCK` (`Linked` vs. `Embedded` `Convert > To Embedded` + `Drill Down` interactive `BFI1` binary `FIRST_OUT = 2` vs. `OUT_INT = 6` + `ARM_TRAP = 0` pre-start gate + `NOT1` + `RESET_IN`).
  - **`CASCADE_201`** (2 tabs): master-to-slave cascade with `-20%` steam header sag rejection, Slave `SP_HI_LIM = 80 gpm` (`CONTROL_OPTS: Obey SP lim if Cas or RCas`), Case 9D pinched hand-valve (`48 gpm @ 88%` valve) vs. Master `FRSIPID_OPTS: Dynamic Reset Limiting` + Slave `Use PV for BKCAL_OUT` bench, Master `AI_TT` Bad-PV `MAN` shed vs. Master `OOS` Bad-`CAS_IN` Slave `AUTO` shed (*FBR* p. 243), and a two-hop gray dotted `BKCAL` chain, plus Tab 2 `CTLSL1` override (`4` modes `OOS/IMan/Man/Auto` only, `SEL_TYPE = Low` `NotSelected, LimHigh` vs. `High` `NotSelected, LimLow` toggle, `SEL_1..2` vs. `BKCAL_SEL1..2`, `CALC MIN` windup bug toggle, and *FBR* p. 187 Bad-input `Man` shed).
  - **`3WT-0001-NEUT`** (real-plant PCSD EM, 5 tabs): the photographed P&ID with clickable step-by-step SFC X-Ray across all 6 SFCs (`OFF` `23.001 s` sum, 2-step `IDLE`, `TREAT` `S0100R` recovery & 12-branch `HOLD` `H3000R`), all 19 bound devices + `<Ignored>` stubs, 5-way `MONITOR` (`SM_BYPASS` bench) / `OAR` (`CND1/TIME_DURATION`) / `TMR1` drill-downs, `OPR_CMD_MASK = 47` vs. `63` environmental lockout bench, Tab 5 **Full Batch Cycle & Windows** (guided 9-stage wastewater lifecycle walkthrough + live `LI001` EQ / `LI002` Neut + 3-way `XV01`/`XV05` fail-safe / `6.0–10.0 pH` operating window gauges), and 1-click drill-through to `3WT-0001-AIC002`.
  - **`3WT-0001-AIC002`** (split-range pH, 3 tabs): the `SPLTR1` V-curve + `KNL` notch (`SPLTR1/OUT_1..2` vs. `DEV17` wrapper `OUT1..2` disambiguation), 50% safe track vs. 0% acid dump + slope-aware `BKCAL` / `BAL_TIME >= 2xRESET` re-entry bench + `IN_ARRAY` `OOS ConfigErr`, the `AI02AVG` + `AI02RMP` (`10.0 / 9.0 / 8.0 pH` step-through) `RCAS` ecosystem, and 1-click return bridge to `3WT-0001-NEUT`.
  - **`CM_PMP_101`** (DC safety lab, 3 tabs): the 4 safety pins, the `SP Track` × `Reset Required` truth matrix (including the *FBR* p. 421 Row 2 `RESET_D` auto-resume trap), the `DC_STATE` state machine, and Tab 3 `DC1/STATE_MASKS` (4 checkbox symbols & `'11'` dual-switch fault) + `MTR-11_ILOCK` `BFI1` First-Out cascade-trip latch.
  - **`LIVE_SAFETY_12`** (2 tabs): DeltaV Live GEM icon masking + operational GEM badges (`Mode != Normal`, `No Permit`, `Bypassed`, `Interlocked`) + Graphics Studio `Quick Online View` live-write bench, 4-tier `ALARMS[1]` ranking (including Tier 4 newer-timestamp tie-breaker, `ALARMS.F_MACK := 1`, & `ALARMS.F_ENAB = 0` / `-NIU` suppression hazard), 3-mode partial download + Upload `Select None` bench, 2-checkbox cold-restart NVM, and the `<= 3` Dynamic Reference CPU rule.
  - **`CM_AGIT_403 & FIC_506`** (Chapter 13 modern PCSD device & analog override lab, 2 tabs): `DCC1 (#1)` (official `CMD_IN_D` dotted feedback from `EDC1/CMD_D`, zero `IN_1` pins, and `DISABLE_ACT` wired to `BYPASSED`) wired into 3-state `EDC1 (#2)` (`STOP / SLOW / FAST`, `CMD_D = OUT_D + 10` in Passive, `PV_STATE 0..11`, `OPERATION_STATE 0..5`, `FAILURE_STATE 1..18`, `SENTINEL` 3-OR rollup, `Permissive to Any State` stop-lockout trap, `Lock Recovery`, non-passive multistate interlocks, one-shot `F_OUT_D` + `FORCE_SP_VAL` in `CAS`, `INTERLOCK_OPT: Passive if Bad`, and disabled-condition Bypass Alarm), plus Tab 2 `AT1 (#1)` (`FDBK_IN` left pin, zero `IN_1` pins) 16-condition top-down decreasing priority table (`Case 13B` priority-swap bench, `Hold in Manual`, `FIRST_OUT`, Bypass Alarm, and 1-click crosswalk into `3WT-0001-NEUT/MONITOR`).
  - **`EM_FLOW_TOT`** (Chapter 14 batch totalizer, ratio & dynamic feedforward lab, 2 tabs): Emerson's official `TOTALIZER` Command-Driven EM (`EM_TOTAL_100`: `Totalize_fast = 75%`, `Totalize_accurate = 25%`, `Reset = 99`, `Idle = 255`) supervising subordinate `^/FLOW_CONTRO_1` and `^/TOTAL_FLOW_1/INT1` (`OUT_PTRIP` at `180 L`, `5 s` `OUT_TRIP` at `200 L`, interactive 6-stage `200 L` lifecycle stepper, `INTEG_TYPE: 0 to SP` vs. `SP to 0` remaining-to-go toggle, `60x` `TIME_UNIT1 = Seconds` vs. `Minutes` bench, `UNIT_CONV` volume-only rule, mid-batch `RESET_IN := 1` Hold/Restart double-charge bench, and `PCT_INCL` / `RTOTAL` / `STOTAL` audit), plus Tab 2 `RTO1` in-line ratio blending (`IN_1` Bad `MAN` shed vs. secondary `IN` Bad, `IN_1 = 0` division guard, `BAL_TIME`), `BG1` parallel split biasing, and `LL1` (`LEAD_TIME = Tm`, `LAG_TIME = Td`, `GAIN = -(KL / KM)`, `FOLLOW` bypass) + `DT1` into `PID_TEMP/FF_VAL`.
  - **`ARB_SYNC_15`** (Chapter 15 multi-unit batch arbitration, prompts & class governance lab, 2 tabs): 7-stage walkthrough of `UM_COLOR_100/DUMP` and `UM_BLEND_500/CHG_COLOR` sharing `COLOR_HEADER (Equipment ID = 15)` via `4015` Acquire, `5201/5501..5203/5503` Link Group sync, rival `UM_BLEND_600` contention queuing, `4215` Release after valve confirmation, and `5202` vs. `5509` deadlock triage, plus Tab 2 `REQUEST := 3401` Boolean operator prompts, stale `PROMPT_BOOL` missing-`REQUEST = 0` race bench, `LOGEVENT` Event Chronicle `Desc2` records, 1-click PCSD `MONITOR/OAR` crosswalk, Class vs. Library Template inheritance (`Use default value from library object`), `Private / Shared / Variant` Unit Class ownership, `Phase Type = Controller` pre-flight check, and Consolidated Unit Alarms (`UMC_fp` / `UMC_dt`).
  - **Guided Lab Runner (`🎓 Lab Runner`):** 48 workshops, 197 labs, and 536 auto-checked checkpoints, matched click-for-click to the Study Guide workshops (every single chapter `Ch. 0` through `Ch. 15` has 3 themed workshops and 12–14 deep authentic DeltaV labs: Chapter 0 `ws0a`, `ws0b`, `ws0c` = 12 labs; Chapter 1 `ws1`, `ws1b`, `ws1c` = 12 labs; Chapter 2 `ws2`, `ws2b`, `ws2c` = 12 labs; Chapter 3 `ws3`, `ws3b`, `ws3c` = 14 labs; Chapter 4 `ws4`, `ws4b`, `ws4c` = 12 labs; Chapter 5 `ws5`, `ws5b`, `ws5c` = 12 labs; Chapter 6 `ws6`, `ws6b`, `ws6c` = 12 live triage dispatches; Chapter 7 `ws7`, `ws7b`, `ws8` = 14 State-Driven EM labs; Chapter 8 `ws9`, `ws9b`, `ws9c` = 12 Analog Regulatory Control labs; Chapter 9 `ws10`, `ws10b`, `ws10c` = 12 Cascade & `CTLSL` Override labs; Chapter 10 `ws11`, `ws11b`, `ws11c` = 12 Output Tracking, `ISEL` & Composite/`BFI` labs; Chapter 11 `ws12`, `ws12b`, `ws13` = 13 Real-Plant `3WT-0001-NEUT` & `3WT-0001-AIC002` labs; Chapter 12 `ws14`, `ws14b`, `ws14c` = 12 DeltaV Live GEM, `ALARMS[1]`, Online Download & Cold-Restart NVM labs; Chapter 13 `ws15`, `ws15b`, `ws15c` = 12 `EDC`, `DCC` & `AT` Multistate/Priority labs; Chapter 14 `ws16`, `ws16b`, `ws16c` = 12 `TOTALIZER` EM, `INT`, `RTO`, `BG` & `LL` Feedforward labs; and Chapter 15 `ws17`, `ws17b`, `ws17c` = 12 Multi-Unit `40nn`/`52nn`/`34nn`, `LOGEVENT`, Class Inheritance & `UMC_fp` labs!). Each lab has a direct link, a highlighted action, live checks and a short explanation linked to the relevant study section.
- **`ex.html` ("Expression Forge")** — Expression and parameter trainer (launch with `run ex`): 130 self-tested drills (44 Decode Cold, 45 Forge Builder, 41 Fix the Bug) plus the live On-Line Tree evaluator (11 presets & 19 live plant controls) covering Chapter 0 foundation (`.ST >= GOOD` vs. `= GOOD` on `GoodCascade 200`, status-guarded `.CV` cutoffs, and case-sensitive Named-Set `:=` actions), Chapter 1 3-tier `A_COMMAND`/`A_PV` & `A_ABT_ON_NEW_CMD = FALSE` (`A_CMD_CHANGED`) rules, Chapter 2 `ACT1` `FAIL_REQ := 1` execution-race latch, Class Parameter Shortcut `$` (`PID1$GAIN.CV`), & `CND` `=` vs. illegal `:=` rules, Chapter 3 4-Tier `OOS > IMan > LO > Target` mode priority, receiving-node `.CST >= GOOD` cross-controller guards, & non-selectable `LO` / `/* */` comment fixes, core ST, PW Neutralization, Chapter 0.5 parameter paths, Section 3.4.3 Pull/Push/`.CST`/writability, Chapter 4 `CND` `PRE_OUT_D = 1` vs. `DISABLE = True` bypass trap, SFC Stored-Assignment `'S10_CHARGE_OPEN/A2/ACTIVE.CV' := False;` reset, step-scoped `PENDING_CONFIRMS`/`CONFIRM_FAIL`, & `TIME.CV >=` jitter rules, Chapter 5 `FAIL_MONITOR` `BLOCK1` `4..254` root-cause latch, `/+/` Phase-root & `'$phase_restart_types:Continue'`, `'//#ALIAS#/'` & `'/aliasname.IGN'`, and `RESTART_LOGIC` `FAIL_REQ := 0` + `'/FAIL_MONITOR/BFI1/RESET_IN.CV' := 1;` double-latch clear vs. re-tare rules, Chapter 6 `DC1` Cascade hardware-jam, `DC_STATE = Locked` `RESET_D` unlock, hidden `SIMULATE` under default `BAD_MASK` (`ABNORM_ACTIVE` + Yellow `?` `BLOCK_ERR`), and *Course 7017* p. 27 `PID1` `IMan` (output) vs. `MAN` (input) triage checks, Chapter 7 Subordinate `'^/'` contained-CM dual-valve watchdogs, `CND_ALIGN_ALM` `8.0 s` `TIME_DURATION` + `Idle (255)` filter, read-only `A_PV` vs. `A_COMMAND` `[P]` pulse rules, & `CND_HDR_HI` overpressure/Bad-`.ST` overrides, Chapter 8 `AI1 = MAN` `Constant` integral-freeze, `AI1/OUT.CV` (EU) vs. `AO1/OUT.CV` (`%`), 5-step `BKCAL` `Cas/Auto` handshake, 4-clause closed-loop flow readiness, & `OS` option-edit mode gate, Chapter 9 4-block cascade readiness, Bad `CAS_IN` Slave `AUTO` shed vs. Master Bad-PV `MAN` shed, supervisory `RCAS` + `AI02RMP` external ramp, & `CTLSL` `Auto`-only / no-`SELECTED` rules, Chapter 10 `PID1/TRACK_OPT = Track if Bad` switchover survival, `BFI1` binary `FIRST_OUT`/`RESET_IN`, & `ISEL1` `IN_1..4` underscore / `MIN_GOOD = 2` quorum / `OP_SELECT = 0` rules, Chapter 11 `OPR_CMD_MASK = 47` + `SENTINEL_MONITOR` vs. `HOLD_MONITOR` split, `TP006 = 15%` vs. `TP002 = 80%` `TRANSFER` termination, & `SPLTR1` `Cas`-only (no `Man`) / `OUT_1` underscore rules, Chapter 12 4-tier `ALARMS[1]` ranking, GEM icon masking, & `ALARMS.F_MACK := 1;` vs. read-only `CUALM`/`NALM` rules, Chapter 13 `EDC1` `CMD_D (+10)`, `FAILURE_STATE (1–18)`, `SENTINEL`, `FORCE_SP_VAL`, & `AT1` top-down priority / `FDBK_IN` / `Hold in Manual` rules, Chapter 14 `TOTALIZER` EM `0.75 * PID_SP_HI_LIM`, `INT1` (`PCT_INCL`, never `INTG`), `LL1` (never `LDLG`), & `RTO1` `SP` / Bad-`IN_1` `MAN` shed rules, and Chapter 15 two-clause `('^/REQUEST.CV' = 0) AND ('^/PROMPT_BOOL.CV' = 1)`, `4015`/`4215` valve-close-before-release (never `REQUEST.CV := 0`), `52nn`/`55nn`, & `Use default value from library object` rules.
- **`DeltaV_Study_Guide.html`** and **`DeltaV_Study_Guide.pdf`** — Editable source and print-ready textbook (edition `v7.1`): all 16 chapters (`Ch. 0` through `Ch. 15`) feature 3 themed workshops and 12–14 deep authentic DeltaV labs each (48 hands-on workshops / 197 guided labs total, matched click-for-click to Visual Explorer), plus Wrong-vs-Right clinics, 6-case 2:00 AM dispatches, 6-problem Mastery Drills, the Function Block Deep-Dive Field Guide, Master Dictionary, 30-problem Mastery Self-Exam, and Modern DeltaV Field I/O Boundary Reference.
- **`reference.html`** and **`reference.pdf`** — 13-page chapter-by-chapter quick-recall sheet (`Chapters 0–15` + 15-block quick-recall table).
- **`DELTAV_VERIFIED_FACTS.md`** — Every DeltaV fact used, cited by source PDF and page (`pdf reference/` and `additionalPDFs/`).
- **`SESSION_VOCAB.md`** — Quick-reference cheat sheet of DeltaV tiers, function blocks, operating modes, wire endings, and path syntax.
- **`pd`** — The Prime Directive that governs every edit.
- **`WHERE_WE_ARE.txt`** — Progress tracker (current edition `v7.1`): where we've been, where we are now, and the roadmap.
- **`explain_further.txt`** — Passages flagged for deeper explanation, with where each one is now answered.
- **`build-pdf.ps1`** — Regenerates both PDFs with headless Chrome or Edge.

## Rebuilding the PDFs

`build-pdf.ps1` regenerates both `DeltaV_Study_Guide.pdf` and `reference.pdf`:

```powershell
powershell -ExecutionPolicy Bypass -File .\build-pdf.ps1
```

The PDFs use print-safe symbols to avoid rendering errors in older PDF.js viewers.
The on-screen HTML retains its original icons.

## Running Locally

Start the local static development server:

```powershell
npm run dev
```

Then open `http://127.0.0.1:5173`.
