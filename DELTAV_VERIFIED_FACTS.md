# DeltaV Control Studio — Verified Facts (from `pdf reference/`)

Every line below was read directly in the Emerson PDFs in `pdf reference/` and `additionalPDFs/`. Page numbers are **PDF page numbers**.
Doc keys (`pdf reference/`): **FBR** = Function Block Reference · **CONFIG** = DeltaV Configuration · **7009** = Implementation I (v15.LTS) ·
**7009-8** = 7009 SFC chapter · **7017** = Implementation II · **7016** = Batch · **PDS** = Control Studio On-line data sheet.
Doc keys (`additionalPDFs/`): **LIVE** = Hatch/Lakeside DeltaV Live Training (`837038695`) · **GS22** = Getting Started with Your DeltaV Software Feb 2022 (`684095348`) · **TIPS** = Users Exchange Tips & Tricks (`256307806`) · **PID4** = DeltaV PID Function Block (`406981499`) · **PLAN** = Planning & Designing DeltaV 2015 (`409873456`) · **COURSE** = DeltaV DCS Course (`782854867`) · **VIM** = Virtual I/O Module (`235392189`).

Anything NOT in this file is either our own training design (labeled as such in Visual Explorer) or unverified.

---

## 1. Control Studio On-Line — what you actually see

| What | Meaning | Source |
|---|---|---|
| **Bold connection line** | Wire is carrying a **non-zero value** | CONFIG p368 |
| **Dashed connection line** | **Feedback wire**: source block executes *after* the destination block, so the value arrives **next scan** | CONFIG p368 |
| Red **X** | Status of that parameter is **Bad** | CONFIG p368, PDS p3 |
| Blue **?** | Status of that parameter is **Uncertain** | CONFIG p368, PDS p3 |
| Yellow highlighted **?** | Block's **BLOCK_ERR** is non-zero | CONFIG p368 |
| White value box beside pin | Live value of that pin | PDS p3 |
| `#1 #2 #3 #4` bottom-right of block | Execution order | PDS p3 |
| Active SFC step | Bright **green border**; elapsed seconds shown under **every** step | PDS p5 |
| Transition | Cross symbol, name, and `True` / `False` underneath | PDS p5 |
| Transition drill-down | Expression tree: green ✓ = evaluated OK, red X = not satisfied, ? = parameter error | CONFIG p371 |
| Disabled step | Red X through the step | CONFIG p372 |
| Stopped FBD | Yellow arrow on next block to execute | CONFIG p369 |

> Solid vs. dashed in DeltaV does **NOT** mean analog vs. discrete. Dashed = feedback wire (execution order). (CONFIG p368)

## 2. Function blocks used in our modules

**Condition (CND)** — FBR p413–416
- Evaluates an expression; **no input pins** by default (operands are references written inside the expression; `TIME_DURATION` can be exposed as a wireable input pin as in PCSD `OAR/CND1`). Output **OUT_D**.
- `OUT_D` and `PRE_OUT_D` both set only after the expression is continuously True for **TIME_DURATION** seconds (a single-scan False resets `TIMER` to 0). **`PRE_OUT_D` ignores `DISABLE`**, whereas **`DISABLE = True` prevents `OUT_D` from setting** regardless of expression evaluation (FBR pp414–415).
- Assignment `:=` is **not** allowed in a CND (CONFIG p62).
- Statuses normally GoodNonCascade; unresolved reference → `Bad: Configuration Error` and never evaluates True (FBR p414). On runtime read errors, `ALGO_OPTS = AbortOnReadErrors` holds previous `PRE_OUT_D`/`OUT_D` + GoodNonCascade; otherwise `PRE_OUT_D` takes `ERROR_OPT` (`False` default, `True`, or `Last Value`) with `BadNoComm` (FBR pp414–415).

**Action (ACT)** — FBR p400–402
- Input **IN_D** only. **No outputs.** Evaluates its expression **whenever IN_D is True (1)**; result goes to an external/internal reference.
- **`IN_D` status (`IN_D.ST`) does NOT impact expression evaluation** (FBR p401). System parameters are only `IN_D`, `ALGO_OPTS`, and `BLOCK_ERR` (no `DISABLE` parameter, modes, or alarms).
- Requires the assignment operator `:=` (CONFIG p62).

**Calculation/Logic (CALC)** — FBR p179–181
- `IN1`…`IN16`, `OUT1`…`OUT16` (default 2 in / 2 out, extensible via right-click `Extensible Parameters`; bare `INn`/`OUTn` refer to `.CV`). Temporary `VAR` variables allowed (CONFIG p65).
- `OUTn.ST` defaults to GoodNonCascade (128) every scan unless explicitly assigned (CONFIG p81) or unless divide-by-zero / float out-of-range (`> 3.40282e+38`) sets `OUTn.ST = Bad` and `BLOCK_ERR = Configuration Error` (FBR p180).

**Transfer (XFR)** — FBR p453–455
- `IN_1`, `IN_2`, `SELECTOR`, `OUT`. `SELECTOR` False → `IN_1`; True → `IN_2`; ramps linearly over `BAL_TIME` (0 = instant step).
- **Status propagation (FBR p454):** `OUT.ST` is set automatically to the **worse status of the selected input and `SELECTOR`**.
- There is **no "BSEL" block** in the Function Block Reference. Selector blocks that do exist: Transfer, Signal Selector, Input Selector, Control Selector, Multiplexer (FBR contents p6–13).

**Splitter (SPLTR)** — FBR pp. 302–313 (printed pp. 286–297)
- Official block short name is **`SPLTR`** (e.g. `SPLTR1`). Takes one input (`CAS_IN`) and drives two outputs (`OUT_1`, `OUT_2`) with full back-calculation (`BKCAL_IN_1`, `BKCAL_IN_2` → `BKCAL_OUT`).
- **Modes (FBR pp. 303, 306):** `OOS`, `IMan`, `Auto`, `Cas` ONLY — **`Man` is NOT a permitted mode!** Normal mode is `Cas`; `Auto` isolates the splitter for testing (`SP_RATE_UP`/`SP_RATE_DN` apply only in `Auto`).
- **Characterization (FBR pp. 304, 309, 311):** `IN_ARRAY[1..4][1]` (`X11, X12, X21, X22`) and `OUT_ARRAY[1..4][1]` (`Y11, Y12, Y21, Y22`), with `LOCKVAL` (`Hold` or `OUT_ARRAY[1][1]`) and `HYSTVAL` (default 5% of `X11..X12`). Constraints: `X12 > X11`, `X22 > X21`, `X21 >= X11` (violating locks block in `OOS` with `Configuration Error`). Standard split-range deadband example (FBR p. 311): `IN_ARRAY = [0, 49, 51, 100]`, `OUT_ARRAY = [100, 0, 0, 100]`, `LOCKVAL = Hold` (2% deadband around 50%).
- **Back-Calculation & Limit Handling (FBR pp. 306–307):** If only ONE downstream block leaves `Cas` or goes `Bad`, `SPLTR` tracks that output (`OUT_x = BKCAL_IN_x`) while letting the upstream `PID` continue controlling the healthy region—combining slope sign + limit status (`LimHigh`/`LimLow` on `BKCAL_OUT`) so the `PID` cannot wind into the unavailable output! When both downstream blocks leave `Cas`, `SPLTR` drops to `IMan` and forces upstream `PID` to `IMan`. When the second output returns to `Cas`, `SPLTR` ramps out the difference over **`BAL_TIME`** (recommended `>= 2× PID RESET`).

**Device Control (DC)** — FBR p417–436
- Pins: `CAS_IN_D`, `SHUTDOWN_D`, `PERMISSIVE_D`, `INTERLOCK_D`, `TRK_IN_D`, `SIMULATE_IN_D` → `OUT_D`.
- Key params: `SP_D` (requested state), `FV_D` (field feedback), `PV_D` (normally = FV_D), `DC_STATE`, `FAIL`, `FAIL_ACTIVE`,
  `CFM_PASS_TIME`, `CFM_ACT1_TIME`, `CFM_ACT2_TIME`, `TRAVEL_TIMER`, `CRACK_TIME`, `TRIP_TIME`, `DEVICE_OPTS`.
- **Modes: Auto and Cas only** (actual mode goes to **LO** on track/shutdown/interlock/no-permit). FBR p427.
  - **Cas:** `SP_D` is copied from `CAS_IN_D`. **Auto:** `SP_D` stays where the operator left it (FBR p419).
  - **No OOS on a standard DC block:** FBR p427 lists only Auto and Cas. The FBR p32 supported-modes table stars `OOS`
    (and `LO`, `RCas`) for Device Control, and the p34 footnote says starred modes are "only visible when the function
    block is extended to a fieldbus device." Teach OOS examples on AI / PID / AO / DO blocks (FBR pp31–33) instead.
  - **LO causes need their device option (FBR p427):** `INTERLOCK_D` False forces LO only when the Interlock device option
    is enabled; `PERMISSIVE_D` False forces LO only when the Permissive device option is enabled AND the device state is
    Confirmed Passive, Going to Passive, or Failed Passive. `TRK_IN_D` True and `SHUTDOWN_D` True always force LO.
    "When DC_STATE is Locked the mode is kept in Local Override."
- The block itself raises `FAIL_ACTIVE` when DC_STATE doesn't match the setpoint within the confirm time (FBR p422).

**Modes in general** — FBR p30–35: OOS, IMan, LO, Man, Auto, Cas, RCas, ROut. TARGET = what it's trying to reach,
ACTUAL = current mode, PERMITTED, NORMAL. IMan and LO are never selectable targets. OOS is always permitted
(FBR p35, on every block whose supported-modes list includes it).
- **What OOS does to outputs:** AI block: "In Out of Service mode, the OUT status is set to BAD" (FBR p96). CTLSL
  block: "The statuses of all output parameters are set to Bad: Out of Service" (FBR p188). So a status check such as
  `'//CM_TANK_WT/AI1/OUT.ST' >= GOOD` already goes False when that AI block is OOS.

**Control Studio On-Line & Debug diagnostics (CONFIG PDF pp360, 368–373 / book pp352, 360–365; PDS pp2–5; 7017 pp20–36):**
- Select a block in Diagram View and Parameter View lists its full parameter list; double-click a parameter for Parameter Properties (`F3` = Find, `F6` = switch panes, `Alt+Enter` / `Alt+double-click` = Properties, `Backspace` = parent folder, `Keypad *` = expand all in Hierarchy View, CONFIG book p352).
- **Five On-Line visual indicators (CONFIG book p360):** **Bold connection line** = non-zero value; **Dashed connection line** = feedback wire (source block executes after destination block in execution order, arriving next scan); **Yellow highlighted `?`** = non-zero `BLOCK_ERR`; **Red `X`** = parameter status is `Bad` (`0..63`); **Blue `?`** = parameter status is `Uncertain` (`64..127`). Double-clicking an On-Line SFC transition opens its graphical Expression dialog (`✓` = True, red `X` = False, `?` = parameter error, CONFIG book p363).
- **Debug hazards & rules (CONFIG book pp361–365):** `On-line/Debug | Stop` halts live module execution (displaying a **yellow arrow** on the next block to execute); **red circle** = Breakpoint (breakpoints inside an embedded composite inside an SFC are not reached). `On-line/Debug | Force Input` can force **block inputs only — never block outputs**. A **disabled SFC step** shows a large red `X` through the step (and skips any `[P]` Pulse action if disabled before step entry!); a step with **disabled individual actions** shows a small red `X` in the lower-right corner (timers keep incrementing, and re-enabling the step does not re-enable individually disabled actions).
- **PID `MAN` vs. `IMan` rule & `BLOCK_ERR` mask rollup (7017 pp27–36):** On `PID1`, **`MODE.TARGET = Auto` + `MODE.ACTUAL = Manual` means the problem is on the INPUT** (`AI1` status / `STATUS_OPTS`); **`MODE.TARGET = Auto` + `MODE.ACTUAL = Initializing Manual (IMan)` means the problem is on the OUTPUT** (downstream `AO1`/Slave `PID` via `BKCAL_IN`, 7017 p27). Block `BLOCK_ERR` routes to `ABNORM_ACTIVE` when `BAD_MASK` is unchecked (default — including `Simulate Active`!) or to `BAD_ACTIVE` when checked; module `MERROR_MASK` elevates `FB Bad Active` to `MERROR` (`OINTEG`), while `MSTATUS` (`MSTATUS_MASK`) tracks `Breakpoint`, `Debug`, and `FB Abnormal Act`.

## 3. Expression syntax — CONFIG p61–83

| Rule | Example |
|---|---|
| External reference (another module) | `'//LIC-549/PID1/PV.CV'` |
| Module-relative | `'/SYRUP'` |
| Block-relative (up one level) | `'^/PARAM1'` |
| Phase-relative | `'/+/WDOG_STATE.CV'` |
| Named-set constant | `'mtr2-sp:START'` (quoted `SetName:value`) — 7016 p37–39, 7017 p245 |
| Assignment / test | `:=` assigns, `=` tests |
| Not equal | `!=` or `<>` or `~=` (all valid, CONFIG p76) |
| Comments | `(* ... *)` or `REM ` |
| IF | `IF ... THEN ... ELSE ... END_IF;` (ENDIF also accepted) |
| Mode constants | `OS`, `MAN`, `AUTO`, `CAS`, `RCAS`, `LO`, `IMAN` — compare to `.ACTUAL`, assign to `.TARGET` (CONFIG p82) |
| Status constants | `GOOD` (=128…191 GoodNonCascade only!), `>= GOOD` for all Good incl. GoodCascade, `BAD` (<=63), `UNC` (64–127) (CONFIG p81) |

Note: the OOS mode constant in expressions is **`OS`**, not `OOS` (CONFIG p82).

## 4. Equipment Modules — 7009 p436–465, 7017 p229–248, 321, 7016 p124–169, 180, CONFIG p487

- **Seven** algorithm types: FBD, SFC, Command-Driven, State-Driven, Phase Algorithm, Phase with command-driven run logic,
  Phase with state-driven run logic (7016 pp124–125; 7017 pp229–230; 7009 pp437–438).
- **Both** Command-Driven and State-Driven EMs are driven by **`A_COMMAND`** (named-set type). The named set needs a
  mandatory **255** entry (undefined/idle, 7016 p124; 7017 p234).
- Standard EM parameters: **`A_COMMAND`**, **`A_TARGET`** (command currently executing), **`A_PV`** (command/state
  completed without error; anything other than the 255 word), **`A_ERROR`** (CONFIG p487), **`A_ABT_ON_NEW_CMD`** (**default `FALSE`**: changing `A_COMMAND` sets `A_CMD_CHANGED = TRUE` and finishes the active command before starting the new one unless user logic terminates on `A_CMD_CHANGED = TRUE`; when `TRUE`, aborts the active command immediately and starts the new one), **`A_RESTART`** (faceplate *Restart Current Command* button sets `TRUE`; aborts and reruns from start **regardless** of `A_ABT_ON_NEW_CMD`), and **`A_RESTART_REQ`** (aborts immediately only if `A_ABT_ON_NEW_CMD = TRUE`) (7009 pp462–465; 7016 p159).
- **HMI Datalinks for Command/State-Driven EMs (CONFIG book p487 / PDF p495; 7017 p248):** When creating DeltaV Operate datalinks to read-only `A_*` parameters (`A_PV`, `A_ERROR`, etc.), use Data Link Stamper with **`Data Entry Type = None`** (never use Data Entry Expert on `A_PV`/`A_ERROR`); operator command entry binds to `A_COMMAND.A_CV` (`Multiple Item Select`) or uses the EM faceplate `RUN` button (7009 p465).
- **Command-Driven:** hierarchy shows `COMMAND_00001`, `COMMAND_00002`, … each an **SFC** (7009 p440; 7016 pp130–132 `BLENDER_COLOR`). EM-TANK201 also lists
  `MONITOR` (contents not described in the generic docs; verified on live PCSD `3WT-0001-NEUT` in Section 13 below). Faceplate shows State (e.g. Complete), Time, Error (7009 p469).
- **State-Driven (`BLENDER_OUTLET`, 7016 pp134–140, 164–169):** zero graphical SFC steps/transitions in Control Studio — configured via an **Items × States table** (`Right-click in Items area > Add`) alongside `Diagram View` (`FBD` sheet). Each item pairs a **Write parameter path** and a **Readback parameter path** (**module-level parameters only**, e.g. Write `PRODUCT_VLV/CAS_SP.CV` with Readback `PRODUCT_VLV/PV.CV`, and Write `PRODUCT_VLV/MODE.TARGET` with Readback `PRODUCT_VLV/MODE.ACTUAL`, 7016 p140). Checked cells write and verify readback (`= CLOSE`, `= OPEN`, `= Cascade/`, `= Auto/`); unchecked **`(not written)`** cells skip both write and readback (used in `Auto Mode` so valves hand back to operator `AUTO` without slamming shut while `A_PV` confirms `Auto Mode`, and in `255 = Idle`, 7016 pp140, 166). Because a bare State Table writes all checked rows simultaneously, pumps paired with block valves require an FBD alignment gate or motor CM interlocks/permissives (`MTR-505` / `MTR-605`, 7016 p169).
- **Subordinate (Contained) CMs, Child CM Front-Door Setup & Unit Class Ownership (7016 pp137–143; 7017 pp236–237, 242–244, 321):**
  - Dragging a Control Module (or CM Class) onto an Equipment Module (or EM Class) makes it a Subordinate contained module referenced inside the EM's FBD/SFC expressions via container-relative **`'^/MTR_403/SP.CV' := 'mtr2-sp:STOP'`** or **`'^/PRODUCT_VLV/...'`** (7017 p237, p245); `Download > Unit Module and contained modules` downloads the hierarchy together (7017 p321).
  - Mandatory child CM setup for EM control (7017 p244 Steps 13–17): (1) CM-level input `MODE` as an unwired `Internal Reference` to `DC1/MODE`, (2) CM-level `CAS_SP`/`SP` wired to `DC1/CAS_IN_D`, (3) `DC1/PV_D` wired to CM-level `PV`, and (4) `CAS` enabled in `DC1` Permitted Modes.
  - Adding Module Classes to a Unit Class (7016 pp142–143): **`Ownership = Private`** converts the module block to a dedicated module on instantiation; **`Ownership = Shared`** creates an unbound module block placeholder that must be bound to a shared module instance; **`Allow variant module to be substituted on module instances`** allows substituting another module with identical interface parameter names and types.

**How logic commands a valve/motor CM (7016 p37–40):**
```
'//XV-101/CAS_SP.CV'       := 'vlvnc-sp:OPEN'     (* module-level CAS_SP, wired into DC1/CAS_IN_D *)
'//XV-101/MODE.TARGET'     := CAS
'//XV-101/PV.CV'            = 'vlvnc-pv:OPEN'      (* readback *)
'//MTR-505/DC1/PV_D.CV'     = 'mtr2-pv:RUNNING'
```
"When the DC1 block is in the CAS mode the block will use the module level CAS_SP parameter. Return the block to AUTO …
to return control of the module to the operator." (7016 p40)

## 5. SFC — 7009-8 p4–24, CONFIG p84–90

- Step, Transition, Termination (`+_` / `═╧═` — **carries its own boolean Termination Condition expression**, 7009-8 p15; 7016-8 pp178, 224). Initial step = double border (7009 p440).
- Qualifiers — Non-stored: **N, L, D, P**; Stored: **S, SD, DS, SL**; plus **R** (reset).
- **Three Step Action types (7009-8 p5, CONFIG PDF pp86–87 / book pp78–79):**
  - **Assignment (`:=`):** evaluates the expression while active and writes the destination; *"No special action is taken when the transition to inactive occurs... When the step goes inactive, the assignment destination retains the assigned value"* (CONFIG p86–87). Same retention rule applies to an **ACT** block when `IN_D` drops to `False` (FBR p400–401) and to a one-sided `IF...THEN` (no `ELSE`) inside a **CALC** block: a latched write such as `'^/FAIL_REQ.CV' := 1;` stays `1` until something explicitly writes `'^/FAIL_REQ.CV' := 0;`.
  - **Boolean:** references a module-level Boolean parameter; written `TRUE` on each active scan and **automatically returns to `False` when the step goes inactive** (CONFIG p87).
  - **Non-Boolean:** references a function block in the module hierarchy, executing it while the action is active (CONFIG p86–87).
  - **DST write restriction (CONFIG PDF p86 / book p78):** You cannot write directly to a Device Signal Tag (`DST`) value in an SFC action even though the action parser allows configuring it.
- **N assignment:** evaluated every scan while step active; destination **keeps** the value after the step ends.
- **P assignment:** evaluated on the **first scan** only (or once after configured Pulse delay/expression).
- **L time-limited boundary (CONFIG PDF p87 / book p79):** Actions execute initially at `step time = 0 s`; a 10 s `[L]` action runs from `t = 0` to `t = 9` and does not execute at `t = 10`.
- **Step timer `>=` rule & Delay rule (CONFIG PDF p87 / book p79):** Always test `'STEP/TIME.CV' >= N` (never `= N`, which misses if load/download jitter jumps from `9.9` to `10.1`). Action **Delay (`[D]`)** does not hold the step. Actions in a step execute effectively in parallel (Action View order implies zero execution order).
- **Resetting Stored Actions (CONFIG PDF pp87, 92–93 / book pp79, 84–85):** `[R]` resets stored `Boolean` or `Non-Boolean` actions only; **the only way to reset a stored `Assignment` action** is setting its `ACTIVE` parameter False (e.g., `[P] 'S1/A2/ACTIVE' := False`, placed in all branches of any parallel divergence). Concurrent active actions writing the same destination yield unpredictable results (CONFIG PDF p86).
- **Step-scoped Pulse Confirms (CONFIG PDF pp93–94 / book pp85–86; 7016-8 pp178–179):** Only `[P]` supports Confirm (`Timeout = 0` means infinite wait). `PENDING_CONFIRMS`, `FAILED_CONFIRMS`, and `CONFIRM_FAIL` are **parameters on the Step** (not at `^/`): safe transition checks `'S2/PENDING_CONFIRMS.CV' = 0 AND 'S2/CONFIRM_FAIL.CV' = False`.
- SFC states: IDLE, ACTIVE, STOPPED, COMPLETED, BLOCKED. Commands: Start / Stop / Reset Sequence.
- **Control Studio Find / References (CONFIG p360, p362):** `F3` (or `Edit > Find`) activates Find inside Control Studio; in DeltaV Explorer, right-clicking an item and choosing `References` lists static references (Slide 47 note: Batch Aliases `#...#` and Dynamic References do not appear in `References`).

## 6. Phases — 7016, FILL, FBR (`INT` & `RET`)

- Phase logic = one SFC per composite state: `RUN_LOGIC`, `HOLD_LOGIC`, `RESTART_LOGIC`, `STOP_LOGIC`, `ABORT_LOGIC`, plus
  continuous FBD `FAIL_MONITOR` / `FAILURE_MONITOR` (7016 p70, p108–113, p202–220).
- **Inside `FAIL_MONITOR` (7016 pp202–222; FBR p393; CONFIG p64):** Step-enabled `CND` blocks (configured with `DISABLE = 1` default offline and selectively enabled `DISABLE := 0` per `RUN_LOGIC` step via module-relative `'/FAIL_MONITOR/.../DISABLE.CV'`, then disabled `DISABLE := 1` in `HOLD_LOGIC`, 7016 pp209, 212–216) feed **`BFI1`** (`OUT_D` = live logical OR; `FIRST_OUT` = latched binary-weighted first fault `1, 2, 4, 8, 16...`), which a `CALC` (`MESSAGE`) converts to an integer in **`4..254`** written by `BLOCK1` (when `FAIL_INDEX = 0`) to the Phase's **`FAIL_INDEX`** parameter (`0 = Ok`, `1 = Watchdog`, `2 = Write Req.`, `3 = Switchover`; indexes **`0–3` and `255` are reserved** in the **`phase_failures`** Named Set, 7016 pp204–206, 210). Editing `phase_failures` requires **`Download > Setup Data`** to both Workstation & Controller (7016 pp211, 229). Whenever **`FAIL_INDEX != 0`**, the phase immediately transitions to **Holding** (7016 p202, p204). `FAIL_MONITOR` is not active while the Phase is `IDLE` (7016 p211). On recovery, operator clicks **`Clear Failures`** on the Phase Command faceplate (7016 p222), and `RESTART_LOGIC` clears any latched EM failure flag and pulses `[P] '/FAIL_MONITOR/BFI1/RESET_IN.CV' := 1;` (`BFI1` clears `FIRST_OUT` and automatically sets `RESET_IN` back to `0` at the end of each scan, FBR p393) before re-enabling phase conditions (7016 p220).
- **`STEP_INDEX`, `INIT_LEVEL` & `RESTART_TYPE` (`$phase_restart_types`, 7016 pp186–190, 196–197, 216–221, 245–246):** `RUN_LOGIC` updates Phase Algorithm integer `STEP_INDEX` (`1..5`, reset to `0` on completion) and snapshots initial vessel level/heel once (`INIT_LEVEL` in `CAPT_INIT_LVL`, branching `R_CLR_AMNT > 30` Bulk+Dribble vs. `<= 30` Dribble-only, 7016 pp245–246). Setting `RESTART_TYPE` via system Named Set **`$phase_restart_types`** to **`'Continue'`** resumes `RUN_LOGIC` where interrupted, whereas **`'From_Start'`** restarts at the top of `RUN_LOGIC`.
- **Batch Input/Report Parameters, Unit Phase Properties, Aliases & `.IGN` Exception (7016 pp64, 67, 74, 239–247; FILL pp6, 10):** Batch input parameters = green; report parameters = yellow (accessed at Phase root via `'/+/PARAM.CV'`, CONFIG p69). Unit Phase instance properties (`FILL` p10): **`Phase Type = Controller`** (downloads with Unit Module vs. `Disabled` or `External Phase`) and **`Always in memory`** (prevents controller memory over-commitment blocking phase startup). Unit Class Aliases are external references enclosed in `#` (`'//#TANK_LEVEL#'`, 7016 p74) — **the ONLY exception** is reading/writing the Ignore field of an alias from Phase Logic, which uses **`'/aliasname.IGN'`** (single `/` and **no `#`**, 7016 p74). Shared equipment arbitration writes **`40nn`** (Acquire Equipment ID `nn`) or **`42nn`** (Release Equipment ID `nn`, 7016 pp239, 247; partner phase sync messages use `52nn` send / `55nn` wait) to `REQUEST` and waits for `REQUEST = 0`.
- **Flow Totalizer `Integrator (INT)` & `Retentive Timer (RET)` Hold/Restart Behavior (FBR pp316–320, 341–344):** The official mnemonic for the Integrator block is **`INT`** (not `INTG`): integrates `IN_1`/`IN_2` (`TIME_UNIT1`/`2`) into `OUT` (`TOTAL` or `SP - TOTAL`) with `OUT_PTRIP` and `OUT_TRIP` (5 s or 1 scan pulse); setting **`RESET_IN`** to `1` interrupts integration and resets `OUT` to `0` (so pulsing `RESET_IN := 1` on Restart erases pre-Hold delivered mass). **`RET`** holds `ELAPSED_TIMER` when `IN_D` drops False while `RESET_IN` remains False, and zeroes `ELAPSED_TIMER` and `OUT_D` only when `RESET_IN` transitions True.
- The abbreviation **"EPH" does not appear** in these docs; they say phase class, unit phase, phase logic.
- **Hold / Restart / Abort are phase states**, not EM states.

## 7. Known items we could NOT verify (do not teach as fact)

- Exact On-Line watch text for MODE values (e.g. `CAS` vs `Cascade`) — the state table shows `= Cascade/` (7016 p140).
- Whether the calculator icon beside a transition means "currently evaluating" (seen only next to the active transition, PDS p5).
- Version/theme differences beyond the screenshots in these PDFs.

---

## 8. DeltaV Live (Standard HMI — v14.3+) — LIVE, GS22

- **Suite applications (GS22 p91):** **DeltaV Live Administration** (workstations, health, SQL databases), **Graphics Studio** (editor, replaces Operate Configure; runs side-by-side with DeltaV Live), **DeltaV Live** (operator runtime, replaces Operate Run). Supported on ProfessionalPLUS & Operator Stations (and Remote Client sessions) — NOT Application Stations (GS22 p98).
- **Nomenclature vs. legacy Operate (LIVE p4, GS22 pp93–97):** `GEM` (Graphical Element, class-based Linked vs. Unlinked) = Dynamo; `Contextual Displays` = Faceplates/Detail/Popups; `Library Functions` (`F_...`) = Lookup/Animation Tables; `Standards` (`S_...`) = Global Variables; `Publishing` = Download; `TypeScript` = VBA scripting (LIVE p75).
- **Data source path notation (LIVE pp16, 51, 63; GS22 p111):**
  - Static: `DLSYS["MTR-102/DC1/SP_D.CV"]`
  - Inside a GEM: `DLSYS[Gem.ModName + "/DC1/SP_D.CV"]`
  - Inside a Contextual Display / Faceplate: `DLSYS[Dsp.Tag + "/PID1/SP.CV"]`
- **High-Performance GEM Status Icons & Masking Priority (LIVE p46):**
  - **Mode:** PID `MODE.ACTUAL ≠ MODE.NORMAL` or `MODE.TARGET`; DC `MODE.TARGET` or `MODE.ACTUAL ≠ MODE.NORMAL` **or Permissive is active**.
  - **Not Running:** `MSTATUS` is `Out of Service`, `Breakpoint Set`, or `Not Running`.
  - **Bad IO:** `BLOCK_ERR` has `Out of Service`, `Readback Failed`, `Output Failure`, `Input Failure`, or `Other Error` (**hidden** when Not Running is visible).
  - **Simulate Active:** Block is simulated (**hidden** when Not Running or Bad IO is visible).
  - **No Permit:** Permissive condition is active.
  - **Interlock Bypassed:** `BYPASSED` parameter is active.
  - **Interlocked:** `DC_STATE` is `Shutdown/Interlocked`.
- **Three critical DeltaV Live operational rules:**
  1. **Quick Online View is LIVE, NOT simulated** — parameter writes hit the real controller (LIVE p22)!
  2. **Manual Refresh Rule:** Already-open displays do NOT change automatically on Publish; the operator must click **Refresh Configuration** (GS22 p127).
  3. **Backup/Restore vs. Export/Import:** SQL Backup/Restore is disaster recovery **only on the exact same DeltaV version + hotfix bundle**; moving across versions/systems MUST use **XML Export/Import** (GS22 p93).

## 9. Alarms (`ALARMS[1-5]`), Priorities & Consolidation — COURSE pp277–293, GS22 pp47–48

- **Priorities:** Up to 12 alarm levels (`4` lowest … `15` highest) + `LOG (3)` log-only. Defaults: **CRITICAL = 15**, **WARNING = 11**, **ADVISORY = 7**, **LOG = 3**. Time-stamped in the controller (COURSE pp277–278).
- **Exact 4-tier Ranking Tie-Breaker (COURSE p279):** (1) Unacknowledged > Acknowledged → (2) Active > Inactive → (3) Higher numeric priority → (4) Newer timestamp.
- **Alarm Fields (COURSE pp285–290):** `CUALM` (current alarm), `LAALM` (latched alarm, same as `CV`), `NALM` (new unack), `PRI`, `ENAB`, `INV`, `OPSUP` (suppression), `SUPTMO` / `SUPTMR` (timeout/timer). **`ALARMS[1]`** holds the highest-priority active alarm on the module; **`ALARMS.F_MACK`** (=1) acknowledges all alarms in the module (auto-resets to 0); **`ALARMS.F_ENAB`** (=0) disables all module alarms; **`ALARMS.F_PRIAD`** adjusts priority (0–12).
- **Workstation Alarm Consolidation (COURSE p291):** An alarm appears on a workstation's banner only for the **intersection** of (Plant Areas configured on the workstation's Alarms & Events subsystem) **AND** (Plant Areas where `THISUSER` has any attribute security write keys).
- **`AREA_A` System Area (GS22 pp47–48):** Default system area cannot be deleted (may be renamed); must be assigned to Alarms & Events on workstations/remote sessions so system-wide events (logins, downloads) record properly.

## 10. Download / Upload / Cold Restart & Class Traps — COURSE pp272–273, 317–319; TIPS pp4, 21–24, 40

- **Partial Download Behavior (COURSE p273):** Three module-property choices govern what happens to online `Mode` (critical block param) and `SP` (user-defined param) during a partial download:
  - *Preserve critical block values* → keeps online `Mode`, **overwrites** user-defined `SP` with config DB default!
  - *Preserve user-defined and critical block values* → keeps **both** online `Mode` and online `SP`.
  - *Use configured values* → **overwrites both** with config DB defaults!
- **Upload-Before-Download "Select None" Trap (COURSE pp318–319):** Clicking **OK** on the Download Upload prompt uploads **zero parameters by default** (`Select None`) — you must explicitly select parameters if you want online tuning/setpoint changes saved back to the config database!
- **Cold Restart NVM Persistence (COURSE p272):** To keep the current operating value across a controller **Cold Restart** (stored in NVM instead of resetting to Default), you must check **BOTH** the parameter-level *Restore parameter value after restart* **AND** the module-level *Restore parameter values after restart*.
- **Class Module Parameter Rename Trap (TIPS pp21–24):** Renaming a parameter inside a Module Class leaves the old **Parameter Shortcut** name visible in DeltaV Explorer until you open the module Configuration → **Parameters** tab at the **class level**, select the parameter, and click **`Default Name`**.
- **Dynamic Reference CPU-Killer Rule (TIPS p40):** Do **not** build more than **3 simultaneous Dynamic References** in a single action (can drop controller Free Time to ~0%); stagger in groups of 3. Also beware cross-controller dynamic references if a remote controller drops comms.
- **Control Studio Max Sessions (TIPS p4):** Default limit is **4** concurrent Control Studio sessions; changeable via registry key `MaxMdeApp`.
- **Promoted Parameters (GS22 pp60, 63):** Dragging an Output parameter from the `Special Items` palette promotes a block output to the module level (e.g., `LI-101/PV` instead of `LI-101/AI1/OUT`).

## 11. PID Internals, `AI`/`AO` Checkpoints, `BKCAL` Handshake, `DC` `STATE_MASKS` & `BFI` — FBR PDF pp91–114, 229–249, 264–267; PID4 pp2–3; COURSE pp300, 304; GS22 p62; TIPS pp17, 50–52

- **PID Equation, Anti-Kick, `IO_IN` Precedence & `STATUS_OPTS` (FBR PDF pp229–249; PID4 pp2–3):** Supports **Standard** and **Series** forms, external reset `L(s)` (`BKCAL_IN` or `OUT`), feedforward `F(s)`, and `Direct_Acting` in `CONTROL_OPTS` (`+` reverse / `-` direct; `CONTROL_OPTS`, `STATUS_OPTS`, and `PID` `IO_OPTS` are editable in **`OOS` only**). **`STRUCTURE`** + **`BETA`** / **`GAMMA`** (`0..1`) weight proportional & derivative action on SP changes (`PI Action on Error, D Action on PV` = `1/0`; `I Action on Error, PD Action on PV` = `0/0`; `Two Degrees of Freedom` = custom). **`GAINa`** is normalized from `PV` scale to `OUT` scale; **`IDEADBAND`** pauses integral inside deadband while P+D continue; **`ARW_HI_LIM`/`ARW_LO_LIM`** speed return integration by **16×** (`FBR` PDF pp242, 246). **`Use_Nonlinear_Gain_Modification`** in `FRSIPID_OPTS` forces Standard form and applies nonlinear gain `KNL` (`NL_GAP`, `NL_HYST`, `NL_TBAND`, `NL_MINMOD`) to **P + I only, NOT D** (`FBR` PDF pp231, 245). If both **`IO_IN`** and wired **`IN`** are configured on `PID`, **`IO_IN` takes precedence and wired `IN` is ignored** (`FBR` PDF p232). Bad `PV` sheds `PID` actual mode to `Man`; checking **`STATUS_OPTS: Target to Manual if Bad IN`** also sets `MODE.TARGET := Man` so recovery stays in `Man` (`FBR` PDF pp240–241). **A `PID` block does not integrate while the limit status of `PV` is `CONSTANT`** (`FBR` PDF p248).
- **AI/AO Scaling, HART 6-Second Poll, `Increase to Close` & Field Traps (FBR PDF pp93–114; GS22 p62; TIPS pp17, 50–52):** `AI` `L_TYPE` choices are `Indirect` (linear `XD_SCALE -> OUT_SCALE`, required for custom EU on `FIELD_VAL_PCT`, GS22 p62), `Indirect Square Root` (orifice DP flow, paired with `IO_OPTS: Low Cutoff` + `LOW_CUT` so values below `LOW_CUT` clamp to `PV = 0.0`), `Direct`, and `Direct Independent` (RTD/TC). When all 8 channels of a HART AI card access digital `HART_PV`, each channel updates every **6 seconds** (`0.5 s` for 1 channel), so fast closed-loop control should use the 4–20 mA signal (`FIELD_VAL_PCT` or `HART_FIELD_VAL`, `FBR` PDF p102). In `AI` `Man` mode, `OUT.ST` is Good with limit **`Constant`** (unless `STATUS_OPTS: Uncertain if Man mode` is checked), whereas `SIMULATE` replaces the signal *before* `FIELD_VAL` (`FBR` PDF pp94–98). On a separate **`AO`** block (`IO_OPTS` editable in `Man` or `OOS`), **`Increase to Close`** inverts `SP_WRK` into `AO/OUT` in `Auto`/`Cas`, **except in `Man` where `OUT` is set manually without inversion** (`FBR` PDF p108); by contrast, on a 1-block **`PID` with `IO_OUT` assigned**, `PID/OUT` stays implied valve position and `Increase to Close` inverts channel mA in **both `Auto` and `Man`** (`FBR` PDF pp233–234). 4–20 mA/HART `AO` card comms loss uses channel `FAIL_ACTION_MODE` / `FAIL_ACTION_VAL` / `INIT_VAL`; `FSTATE_TIME` and `FSTATE_VAL` appear **only when `AO` is assigned to a Fieldbus device** (`FBR` PDF pp108–109, 114). Replacing a **Fisher DVC** whose input range defaults to `4–20 mA` instead of `%` locks `AO` in **`Bad: Configuration Error`** (`OOS`, TIPS pp50–52; `XD_SCALE` edits on active DVC4000/5000 require `OOS`, `FBR` PDF p108).
- **Official 5-Step `BKCAL` Cascade Initialization Handshake (FBR PDF pp37, 229, 264–267):** When `AO/CAS_IN` receives `GoodNonCascade` (e.g. wired directly from `AI/OUT`), `AO` enters `Cas` immediately without handshake (`FBR` PDF pp37, 265). When `AO/CAS_IN` receives `GoodCascade` (from `PID/OUT`), setting `AO/MODE.TARGET := Cas` temporarily puts `AO/MODE.ACTUAL` into **`Auto`**, sends **`Initialization Request`** upstream via `AO/BKCAL_OUT -> PID/BKCAL_IN`, waits for `PID` to align bumplessly and send **`Initialization Acknowledged`** forward on `PID/OUT`, then closes `AO/MODE.ACTUAL = Cas` and releases `PID` from `IMan` to `Auto` (`FBR` PDF pp265–267). Without the `BKCAL` wire (or if `PID` cannot initialize due to `LO` tracking or `Bad` input), `AO` remains stuck in `Target = Cas / Actual = Auto` (`FBR` PDF pp229, 266).
- **Master-to-Slave Cascade Options, `RCas`/`ROut` `SHED_OPT` & `Control Selector (CTLSL)` (FBR PDF pp34–37, 185–191, 238–239, 243–245, 248–249):**
  - **Master/Slave `PID` Cascade Anti-Windup & Limits:** Selecting **`Dynamic Reset Limiting`** (called `Dynamic Reset Limit` on pp238–239) in Master `PID/FRSIPID_OPTS` feeds downstream `BKCAL_OUT` into Master's positive-feedback external reset calculation; checking **`Use PV for BKCAL_OUT`** in Slave `PID/CONTROL_OPTS` makes Slave pass back live `PV` rather than `SP_WRK` (`FBR` PDF pp238–239, 244–245). Checking **`Obey SP lim if Cas or RCas`** in Slave `PID/CONTROL_OPTS` enforces `SP_HI_LIM`/`SP_LO_LIM` in `Cas` and `RCas` (`FBR` PDF p244). For `PID` control blocks, `SP_RATE_UP`/`SP_RATE_DN` apply **only in `Auto`**; for `AO` output blocks, rate limiting applies in `Auto`, `Cas`, and `RCas` (`FBR` PDF p249). If `CAS_IN.ST` goes `Bad` while `PID` target mode is `CAS`, `PID` actual mode sheds to the higher of `MAN` and the next permitted mode (usually `AUTO`, `FBR` PDF p243).
  - **`RCas` / `ROut` & `SHED_OPT` (`FBR` PDF pp34–36, 248):** `RCAS_IN` pairs with `RCAS_OUT` (`EU of PV_SCALE`); `ROUT_IN` pairs with `ROUT_OUT` (`EU of OUT_SCALE`). If updates stop longer than **`SHED_TIME`** seconds, **`SHED_OPT`** governs mode shedding (*Shed With Return* keeps remote target; *Shed With No Return* changes target to `Normal`, `Auto`, or `Man`; *Retained Target* is unsupported in DeltaV and sheds to `Auto`, `FBR` PDF pp35–36).
  - **`Control Selector (CTLSL)` (`FBR` PDF pp185–191 / book pp169–175):** Inputs **`SEL_1`**, **`SEL_2`**, **`SEL_3`** (underscores) and **`BKCAL_IN`**; outputs **`OUT`**, **`BKCAL_SEL1`**, **`BKCAL_SEL2`**, **`BKCAL_SEL3`** (no underscore before digit). **No `SELECTED` or `OP_SELECT` parameter** (`FBR` PDF pp188–190). Supported modes are **`OOS`, `IMan`, `Man`, `Auto` ONLY** (no `Cas` mode, `FBR` PDF p187). `SEL_TYPE` = `High`, `Low`, or `Middle`. In `Auto`, non-selected `BKCAL_SELx` receive the winning value with sub-status **`Not Selected`** plus limit **`High Limited`** (`Low`-select), **`Low Limited`** (`High`-select), or **`Low Limited` / `High Limited`** (`Middle`-select, `FBR` PDF p188). In `Auto`, **if ANY connected `SEL_1`, `SEL_2`, or `SEL_3` input has `Bad` status, `CTLSL` transitions its actual mode to `Man`** (setting `OUT` to `Good: Cascade, Constant` and `BKCAL_SEL1..3` to `Good: Cascade, Not Invited`, and resuming `Auto` when `Good` returns, `FBR` PDF p187). Velocity-equation `FLC` blocks connected to `CTLSL` require a `Filter (FLTR)` (`TIMECONST = 3 s` at `1 s` scan) on `BKCAL` to prevent output runaway (`FBR` PDF p191).
- **`DC` `STATE_MASKS` Decoder (COURSE p300):** Empty box = `0` on I/O channel; Check mark = `1`; Light-gray stippled check = *don't care*; Dark-gray stippled check = *not available*. (`Passive = 0`, `Active1 = 1` in named set.)
- **`MTR-11_ILOCK` Motor Template & `BFI` (Boolean Fan Input) First-Out Trap (COURSE pp298–304; FBR PDF pp407–409 / book pp391–393):** `MTR-11_ILOCK` lives in `Library -> Module Templates -> Motors-2State` (1 s scan vs. `MTR-21_ILOCK` 500 ms; `11` = 1 DO output `IO_OUT_1` + 1 DI input `IO_IN_1`). On its FBD sheet, fault `CND` blocks (`1 = Fault`) wire into **`BFI1`** (`#9`, extensible `IN_D1..IN_D16`, default 2 via `Right-Click -> Extensible Parameters`). `BFI1` computes binary-weighted `OUT_INT` (`IN_D1=1, IN_D2=2, IN_D3=4, IN_D4=8...`) and logical-OR `OUT_D`, snapshotting `OUT_INT` into **`FIRST_OUT`** when `OUT_INT` transitions from `0` to non-zero while `ARM_TRAP` (fed by dashed feedback wire from `DC1/PV_D`) is non-zero. **`NOT1`** (`#10`) inverts `BFI1/OUT_D` (`1 -> 0`) into Fail-Safe-Low `DC1/INTERLOCK_D` (`#12`), while each `CND/DISABLE` pin wires into **`OR1`** to drive `BYPASSED`. Writing `RESET_IN := 1` clears `FIRST_OUT` to `0`, and `BFI1` automatically resets `RESET_IN` back to `0` at the end of each scan (FBR p393).
- **Pulse Action Confirmation (AGITATE 7016 pp9–12):** Only the **`P` (Pulse)** SFC qualifier supports the **Confirm** option (`CONFIRM_FAIL`, `FAILED_CONFIRMS`, `PENDING_CONFIRMS`).
- **`PID` Output Tracking, `TRACK_OPT`, `Input Selector (ISEL)`, `Signal Selector (SGSL)` & Composites (`FBR` PDF pp200–208, 243–244, 250, 300–302; `CONFIG` PDF pp374–384):**
  - **`PID` External Tracking (`FBR` PDF pp243–244, 250 / book pp227–228, 234):** `CONTROL_OPTS` (editable in **`OOS` mode only** on `PID`): **`Track Enable`** enables `TRK_IN_D` forcing `MODE.ACTUAL = LO` and `OUT := TRK_VAL` (scaled by `TRK_SCALE`); **`Track in Manual`** maintains tracking when `MODE.TARGET = MAN` (if unchecked, switching target to `MAN` stops active external tracking); **`SP-PV Track in LO or IMan`** makes `SP` follow `PV` in `LO`/`IMan` (`SP Track Retained Target` takes precedence; `SP-PV Track in Man` must also be checked if target is `MAN`). **`TRACK_OPT`** governs behavior when `TRK_IN_D.ST` is `Bad`: *Use Last Good Value* (default — **not preserved on controller switchover!**), *Always Use Value*, or *Track if Bad* (treats `Bad` status as `True` even if `.CV = False`).
  - **`Input Selector (ISEL)` vs. `Signal Selector (SGSL)` (`FBR` PDF pp200–208, 300–302):** `ISEL` supports 3 modes (`OOS`, `Man`, `Auto`), 4 inputs **`IN_1..IN_4`** (with underscore; Fieldbus `FFISELX` extends to `IN_1..IN_8` + `OUT_D`), `DISABLE_1..DISABLE_4`, **`OP_SELECT`** (`0` = `SELECT_TYPE`; `1..4` = direct selection — if a disabled input is selected via `OP_SELECT`, `OUT`/`SELECTED` take its status), **`MIN_GOOD`** (usable `Good`/`Uncertain` inputs `< MIN_GOOD` sets `OUT.ST` and `SELECTED.ST` to `Bad`), **`SELECTED`**, `STATUS_OPTS` (`Uncertain if Man mode`, `Use Uncertain as Good`), and 6 **`SELECT_TYPE`** algorithms: `First Good` (`FIRST_GOOD`), `Minimum` (`MIN`), `Maximum` (`MAX`), `Middle` (`MID` — odd count propagates substatus as-is; even count averages middle two with `NonSpecific` substatus and `NotLimited`), `Average` (`AVG`), and `Hot Backup` (`HOT_BACKUP`). By contrast, **`SGSL`** has **no modes**, no `DISABLE_n`, no `OP_SELECT`, extensible **`IN1..IN16`** (default 2, **no underscore**, via `Right-Click -> Extensible Parameters`), **`SEL_TYPE` = `max`, `min`, or `avg` only**, ignores `Bad` inputs (unless all `Bad`), and sets `OUT.ST` to the **worst** input status.
  - **Composite Blocks (`CONFIG` PDF pp374–384 / book pp366–376):** Nestable up to **6 levels deep**; can mix FBDs and SFCs. **Embedded Composite** stores both structural and parameter info inside the single module. **Linked Composite** stores structural info in the DeltaV Library (modifying updates all referencing modules) and parameter info per module instance (Library default parameter edits update only unmodified instance parameters after a **partial download**). `Right-Click -> Convert` offers **`To Embedded`** (breaks library link for safe single-instance customization), **`To Existing`**, and **`To New`** (converting Embedded to Linked deletes the standalone embedded composite; same-named pin wires are maintained). `Special Items` Input/Output Parameters inside an FBD Composite become outer `□` pins (in an SFC, Linked Composites appear in `Hierarchy View` and run via non-boolean step action).

## 12. Modern Plant I/O (`CHARMs`, `EIOC`, `VIM`) & DST Licensing — PLAN pp30–33, 61–67; VIM pp1–15; COURSE p309

- **DST Licensing Hierarchy (PLAN pp30–33, COURSE p309):** Signal-bearing I/O parameters consume one DST license per channel/dataset regardless of how many modules reference it. Cost hierarchy (highest → lowest): **`AO > AI > DO > DI`** (higher-tier DSTs substitute downward).
- **CHARMs / CIOC (PLAN pp61–64):** Electronic marshalling for S-series controllers (`SD Plus`/`SX`+). Up to **8 baseplates × 12 CHARMs = 96 CHARMs per CIOC**; default update rate **50 ms** (300 ms terminal-to-terminal at 100 ms module scan). One CHARM belongs to one controller, but one CIOC can split CHARMs across up to **4 controllers**; max 16 remote I/O nodes per controller.
- **EIOC — Ethernet I/O Card (PLAN pp65–67):** Network node for **Modbus TCP/IP**, **EtherNet/IP**, and **IEC 61850 MMS**. Runs control modules directly on the EIOC (max **26 PIDs**, **4 State Transition**, **4 Step Sequence**, **256 `DCC`**, **256 `EDC`**; does **NOT** support the standard `DC` block!).
- **VIM / VIMNet (VIM pp1–15, 22):** Virtual I/O Module interfaces S-series controllers to Modbus TCP/IP or EtherNet/IP PLCs/MCCs/scales. Each VIM simulates **4 serial cards** (slots `57–60` / `61–64`, max 128 datasets × 100 16-bit registers; floats/32-bit ints take 2 registers → max 50 values/dataset). **Addressing trap:** DeltaV serial registers are **1-based** (`R1..R100`) while PLC registers are **0-based**; **Special Data 1 (`0..3`)** controls 32-bit float byte/word swapping.


## 13. Verbatim Plant Reference: `PW_Neutralization` (`3WT-0001-NEUT` & `3WT-0001-AIC002`, All 41 Photos `IMG_1111`–`IMG_1154`)

- **System & Controller (`IMG_1111`, `IMG_1123`, `IMG_1154`):** Workstation `3N1-ENG-1087 on SIGN-CL1-H1`; path `N1EAST/BUFFER_PREP/PW_NEUT/3WT-0001-NEUT [On-Line Mode ] Running(Read-Only)`; controller `3N1-CTR-03`; PCSD Module Class `_EM_CMD32_140` (`VERSION = 2`, `VERSION_CLASS = 2`). DeltaV Live display (`IMG_1154`): `Process Waste Neutralization` (`N1.CHEROKEE.DELTAV.SIGMA.LOCAL\VIEW_ONLY`, `23-Nov-26 10:48 AM`).
- **Command State Table (`IMG_1111`, `IMG_1113`):** 11 total slots (`Maximum Time = 0` on all):
  - **6 Enabled (`Enabled = True`):** `COMMAND_00000 = HOLD`, `COMMAND_00001 = IDLE`, `COMMAND_00002 = TRANSFER`, `COMMAND_00003 = TREAT`, `COMMAND_00004 = DISCHARGE`, `COMMAND_00005 = OFF` (`✓ Active Block State = Complete`).
  - **5 Disabled (`Enabled = False`):** `COMMAND_00006..00010 = CMD6..CMD10` (empty shells with `S0100→S0200→S0300→S0400`, `AUTO_ADVANCE = True`, `CFM_MAX_RETRY = 0`, `IMG_1134–1138`).
- **Categorized Operating Parameters & Shortcuts (`IMG_1114–1115`):**
  - `A_ABT_ON_FAIL = True`, `A_CMD_CHNG = False`, `A_COMMAND = Undefined` (Default `OFF`), `A_ERROR = False`, `A_INITIALIZING = False`, `A_MAX_TIME_ERR = False`, `A_PV = OFF` (Default `Undefined`), `A_RESTART = False`, `A_RESTART_ERR = False`, `A_STATE = Complete` (Default `Idle`), `A_TARGET = OFF` (Default `Undefined`), `A_TIME = 23.001` (Default `0`), `COMMAND = Start Sequence...`, `CONFIRM_TO = False`, `ERROR = False`, `HOLD_REQ = True` (Default `True`, `Internal read only`), `MSTATE = In Service`, `OPR_HOLD = False`, `OWNER_ID = Operator` (`Internal read only`), `PREV_OWNER = (None)`, `PROMPT_ALARM = False`, `PROMPT_DEFAULT = -999`, `PROMPT_INPUT = -999`, `PROMPT_STRING = <NULL>`, `RERROR = False`, `STATE = Sequence Active`, `TIME = 1.61997e+06`, `TRANS = 255`, plus bottom `Parameter Shortcut` rows (`A_COMMAND`, `ACQ_REL`, `HOLD_REQ`, `MONITOR`).
- **Arbitration, `ACQ_REL (#1)`, Higher-Level & Timed `CND1–3` (`IMG_1117`, `IMG_1124`):**
  - `OWNER_ID = Operator`, `OWNED = True`, `OPER_OWNED = True`, `HOLD_REQ = True` (*removes mode lock from subordinate devices; non-shared CMs test `'//3WT-0001-NEUT/HOLD_REQ.CV' = False` in `MODELOCK/CND/T_EXPRESSION`*), `MY_TAG = 3WT-0001-NEUT`, `OVR_ENAB = False`, `PREV_OWNER = (None)`, `RESTART_CMD_ENAB = False`, `OPER_REL_ENAB = False`, `HM_MAX = 32`, `SM_MAX = 32`.
  - **`OPR_CMD_MASK = 47` (`00101111` binary = `1 + 2 + 4 + 8 + 32`):** Allows operator faceplate selection of `HOLD (bit 0 = 1)`, `IDLE (bit 1 = 2)`, `TRANSFER (bit 2 = 4)`, `TREAT (bit 3 = 8)`, and `OFF (bit 5 = 32)`, while **masking off bit 4 (`16 = DISCHARGE`)** so an operator cannot manually dump untreated waste straight to the drain!
  - Higher-level outputs: `FAILED = "3WT-0001-NEUT FAILURE :"`, `FAILURE = False`, `PROMPTING = 0`, `HORN = 0`. Plus `FAIL_ENAB` and `NOT_OWNED_HOLD` (`IMG_1124` Items 12–13).
  - Timed Conditions on Main FBD: `CND1 (#42)` = *TRANSFER EQ Tank Low Level Condition* (`OUT_D = 0`), `CND2 (#43)` = *Stabilization Conditions* (`OUT_D = 0`), `CND3 (#44)` = *Discharge pH Out of Range Condition* (`OUT_D = 0`).
- **All 19 Bound Shared Devices (`DEV1–DEV19`, `#2–#20`) + `DEV20–DEV32` Stubs (`#21–#33`) (`IMG_1118–1121`, `IMG_1154`):**
  1. `DEV1 (#2)` `DISCH_PH` (`3WT-0001-AI001`): `PV = 7.7808` (`7.8 pH` HMI), `_HH_ALM_ENAB=1, _H=0, _L=0, _LL=1`, `FAILURE=False`, `SM_01=True`.
  2. `DEV2 (#3)` `EQ_TNK_LVL` (`3WT-0001-LI001`): `PV = 35.5998` (`35.6%` HMI), `_HH/_H/_L/_LL_ALM_ENAB=1`, `FAILURE=False`, `SM_02=True`.
  3. `DEV3 (#4)` `TRT_TNK_LVL` (`3WT-0001-LI002`): `PV = 85.3227` (`85.3%` HMI), `_HH/_H/_L/_LL_ALM_ENAB=1`, `FAILURE=False`, `SM_03=True`.
  4. `DEV4 (#5)` `DISCH_TMP` (`3WT-0001-TI001`): `PV = 63.545` (`63.5 °F` HMI), `_HH_ALM_ENAB=1, _H=0`, `FAILURE=False`, `SM_04=True`.
  5. `DEV5 (#6)` `EQ_TNK_HIHI_LVL` (`3WT-0001-LAHH001`): `_DISC_ENAB=1`, `PV_D=0` (`Normal`), `SM_05=True`.
  6. `DEV6 (#7)` `TRT_TNK_HIHI_LVL` (`3WT-0001-LAHH002`): `_DISC_ENAB=1`, `PV_D=0` (`Normal`), `SM_06=True`.
  7. `DEV7 (#8)` `EQ_FLOW_SW` (`3WT-0001-FAL001`): **`_DISC_ENAB=0`** (alarm suppressed while `P01` stopped!), **`PV_D=1` (`No Flow`)**, `SM_07=True`.
  8. `DEV8 (#9)` `BASE_TNK_LO_LVL` (`3WT-0001-LAL001`): `_DISC_ENAB=1`, `PV_D=0` (`Normal`), `SM_08=True`.
  9. `DEV9 (#10)` `ACID_TNK_LO_LVL` (`3WT-0001-LAL002`): `_DISC_ENAB=1`, `PV_D=0` (`Normal`), `SM_09=True`.
  10. `DEV10 (#11)` `TRT_FLOW_SW` (`3WT-0001-FAL002`): **`_DISC_ENAB=0`** (alarm suppressed while `P02` stopped!), **`PV_D=1` (`No Flow`)**, `SM_10=True`.
  11. `DEV11 (#12)` `EQ_XFR_PMP` (`3WT-0001-P01`): `_REQ_MODE=Cascade/`, `_REQ_SP=STOP`, `PV_D=STOPPED`, `PV_STATE=Confirmed Stopped`, `SM_11=True`.
  12. `DEV12 (#13)` `TRT_PMP` (`3WT-0001-P02`): `_REQ_MODE=Cascade/`, `_REQ_SP=STOP`, `PV_D=STOPPED`, `PV_STATE=Confirmed Stopped`, `SM_12=True`.
  13. `DEV13 (#14)` `DISCH_VLV` (`3WT-0001-XV05`, 3-way): `_REQ_MODE=Cascade/`, `_REQ_SP=RECIRC`, `PV_D=RECIRC`, `PV_STATE=Confirmed Closed` (Passive = `RECIRC`!), `SM_13=True`.
  14. `DEV14 (#15)` `EQ_XFR_VLV` (`3WT-0001-XV01`, 3-way): `_REQ_MODE=Cascade/`, `_REQ_SP=RECIRC`, `PV_D=RECIRC`, `PV_STATE=Confirmed Closed` (purple `LO` box on HMI `IMG_1154` when `P01` stopped), `SM_14=True`.
  15. `DEV15 (#16)` `N3026_WST_VLV` (`3WT-0001-XV010`, N3026 PW inlet): `_REQ_MODE=Cascade/`, `_REQ_SP=CLOSE`, `PV_D=CLOSED`, `PV_STATE=Confirmed Closed`, `SM_15=True`.
  16. `DEV16 (#17)` `CIP_3200_VLV` (`3CIP-3200-XV025`, cross-unit CIP waste inlet): `_REQ_MODE=Cascade/`, `_REQ_SP=CLOSE`, `PV_D=CLOSED`, `PV_STATE=Confirmed Closed`, `SM_16=True`.
  17. `DEV17 (#18)` `TRT_TNK_PH` (`3WT-0001-AIC002`, split-range pH PID): `_REQ_MODE=Remote cascade/`, `_SP_HI_LIM=10`, `_SP_LO_LIM=6`, **`_TRK_VAL=50`**, `_REQ_SP=8`, **`_REQ_OUTP=50`**, `_HH/_H/_L/_LL_ALM_ENAB=1`, `BKCAL_OUT=10` (clamped at `_SP_HI_LIM=10` while HMI shows purple `LO`, `PV=11.1 pH`, `SP=10.0`, `OUT=50.0%`), **`OUT1=0` (Base)**, **`OUT2=0` (Acid)**, `SM_17=True`.
  18. `DEV18 (#19)` `TRT_TNK_PH_AVG` (`3WT-0001-AI02AVG`, 2-probe pH averager): `_ENABLE_AVG=0` (disabled in `OFF`), `_SCAN_RATE=2`, `DATA_INPS=2`, `PV=7.8429` (`7.8 pH` HMI), **`SM_18=False`** (software helper masked off!).
  19. `DEV19 (#20)` `TRT_PH_RAMP` (`3WT-0001-AI02RMP`, `Ramp Mod: 3WT-0001-AI02RMP` under `AIC002` on HMI): `_LOCK_OVR=False`, `RAMP_COMPLETE=1`, **`SM_19=False`** (software helper masked off!).
  - `DEV20–DEV32 (#21–#33)`: `<Ignored>`, `DEVxx_ID = Not Used`, `3.40282E+38`, `_HOLD_REQ=True`, `_MODELOCK_OVR=True`, `_REQ_MODE=???`, `FAILURE=True`, `SM_20..32=False`.
- **All 8 Active Tuning Parameters (`TP001–TP008`, `TP_PERMIT=True`, `OP_PERMIT=True`, `IMG_1122–1123`):**
  - `TP001 = 50` (`0..100`, *"Equalization Tank Transfer Minimum Level (%)"*), `TP002 = 80` (`0..100`, *"Treatment Tank Transfer Target Transfer Level (%)"*), `TP003 = 8` (`0..14`, *"pH Control Setpoint"*), `TP004 = 20` (`0..100`, *"Treatment Tank Minimum Discharge Level (%)"*), `TP005 = 0.7` (`0..1`, *"Stable Rate of Change of pH"*), `TP006 = 15` (`0..100`, *"Equalization Tank Transfer Minimum Level (%)"* — duplicate plant string for Low Stop!), `TP007 = 0.5` (`0..1`, *"Lockout Rate of Change of pH"*), `TP008 = 2` (**`MIN=0, MAX=0`**, *"Dosing Pumps Not Running Deadband (%)"*).
- **All 6 Enabled Command SFC Geometries (`IMG_1124`, `IMG_1128–1133`):**
  - **Boilerplate Step Actions (`IMG_1124` Item 4):** Run SFCs execute `S0020/A010` (Sentinel setup + confirm) + `S0020/A020` (Shared device Acquire + confirm) and `S9900/A010` (Release + confirm), with left bypass rails `T0020A` and `T9900A`. `HOLD` executes `H0010/A010` (Sentinel), `H0010/A020` (confirm), `H0010/A030` (Acquire + confirm), and `H9900/A010` (Release + confirm).
  - `HOLD` (`COMMAND_00000`, `IMG_1128`): `H0010` → 12 selection branches (`T_H9900A` direct bypass + `H1000` [`IDLE`], `H2000` [`TRANSFER`], `H3000` [`TREAT` `S0100`], **`H3000R` [`TREAT` `S0100R`]** via `T_H3000R`/`T_H9900DR`, `H4000` [`DISCHARGE`], `H5000` [`OFF`], and unused `H6000..H10000`) → `H9900` → `HOLD_END`.
  - `IDLE` (`COMMAND_00001`, `IMG_1129`): **2 work steps** `S0100 → T0200 → S0200` (with `T0200A` bypass around `S0100`).
  - `TRANSFER` (`COMMAND_00002`, `IMG_1130`) & `DISCHARGE` (`COMMAND_00004`, `IMG_1132`): 1 work step `S0100` (showing `??? ✕` in Read-Only mode).
  - `TREAT` (`COMMAND_00003`, `IMG_1131`): **2 parallel selection branches** `T0100 → S0100 → T9900` (Initial Treat) vs. `T0100R → S0100R → T9900R` (Re-Treat / Recovery).
  - `OFF` (`COMMAND_00005`, `IMG_1133`): Active `Complete` post-mortem step times: `S0000=1.005s` + `S0010=1.996s` + `S0020=5.999s` + `S0100=1s` + `S9900=13.001s` = **`23.001 s` (`A_TIME`)**!
- **Complete `MONITOR` (`#1–#9`) & `TMR1` Sub-Composite Internals (`IMG_1139–1153`):**
  - `#1 SM_AT1` (`16 zeros`) + `#2 SM_AT2` (`3 zeros`, `D4..16=???`) → `#3 SENTINEL_MONITOR` (`C_SNTL_32MON_V01`: `CALC SM_1_32 #1`, `SM_BYPASS`, `SM_FAILURE`).
  - `#4 HM_AT1` (`D1..2=0`, `D3..16=???`; `HM_01=True, HM_02=False`) + `#5 HM_AT2` (`all ???`) → `#6 HOLD_MONITOR` (`C_H_32MON_V01`: `CALC HM1 #1`, `HM_BYPASS=False`, `HM_FAILURE`) + `FAILURE` / `FAILURE_SAVE`.
  - `#7 FAIL_EXPRESSION` (`CALC`): `ACTION_TIMER` (`^ACTION_TIMER=0.01665`) → `IN1`, `HH_MM_SS_ENAB=False` → `IN2`, `OUT1=22.002` (`0.02 min` `Wait Time` on HMI `IMG_1154`!).
  - `#8 CANCEL_WAIT` (`C_CNL_WT_EM_V01`: `CALC CANCEL_WAIT #1`).
  - `#9 OAR` (`C_OAR_ENG_EM_V01`, `IMG_1152`): **`CND1 (#1)` with `TIME (0)` wired into exposed `TIME_DURATION` left input pin** (`OUT_D=0` Horn timer) + **`CALC1 (#2)`** (`IN1..IN7` ← `TYPE=None`, `ACTION=Ask Again`, `DATA_IN=-999`, `DEFAULT=-999`, `HI_LIMIT=0`, `LO_LIMIT=0`, `VERIFY=None`; `OUT1..OUT4` → `INPUT=1`, `ALARM=False`, `HORN=False`, `TIMED_OUT=False`; unwired `S_DATA_IN=<NULL>`, `OAR_STATUS=NONE`, `S_INPUT=<NULL>`).
  - `TMR1` (`Excessive Treatment Timer`, `IMG_1142`, Rev `1.0.1` `26-Oct-2021` `DD:HH:MM:SS`): `TM_HOLD=Hold (0)` & `TM_RESET=False (0)` → `TIMER (RET #1)` → `ELAPSED_TIMER` → `TM_CALC (#2) IN1` + `TM_SP=90 (IN2)` + `TM_EU=Minutes (2, IN3)` + `HH_MM_SS_ENAB=True (1, IN4)` → `TM_COMPLETE=False`, `TM_PV=0`, `TM_REMAIN=90`, `HH_MM_SS_DWN = 00:01:30:00` (`OUT9=30, OUT10=1, OUT13=30, OUT14=1`), `TM_TYPE=Continuous`, `HOLD_ON_RESET=True`.


## 14. Enhanced Device Control (`EDC`), Discrete Control Condition (`DCC`) & Analog Tracking (`AT`) — 7017 pp251–310; PLAN pp65–67

- **`Enhanced Device Control (EDC)` (`7017` pp252–281; `PLAN` pp65–67):**
  - Supports multistate discrete devices with up to **6 states** (`State 0..State 5`; `States 2..5` optional in `STATE_MASKS`, one state designated **`PASSIVE_STATE`**) across up to **4 discrete output channels** (`IO_OUT_1..4` / wireable `F_OUT_D1..F_OUT_D4`) and **4 discrete input channels** (`IO_IN_1..4` / wireable `F_IN_D1..F_IN_D4`). Supported directly on an **`EIOC`** (unlike standard `DC`, `PLAN` pp65–67).
  - **Modes & State Parameters (`7017` pp255–258, 269–273):** Selectable target modes **`Auto`** and **`Cas`** (`MODE.ACTUAL` drops to **`LO`** on shutdown, interlock, tracking, or `Locked`). **`CMD_D`** = `OUT_D` when not Passive, and **`OUT_D + 10`** when Passive (`7017` p255). **`PV_STATE`** (`7017` p256): `0..5` = *Confirmed State 0..5* (steady, e.g. `Confirmed Stopped` / `Confirmed Closed` on PCSD CMs), `6` = *Going to State 0*, `7..11` = *Expecting State 1..5*. **`OPERATION_STATE`** (`7017` p257): `0 = Normal`, `1 = Interlocked`, `2 = Tripped`, `3 = Shutdown`, `4 = Locked`, `5 = Tracking`. **`FAILURE_STATE`** (`7017` p258): `0 = Clear`, `1..6 = State n crack time exceeded`, `7..12 = State n travel time exceeded`, `13..18 = State n confirm lost` (exceeding `TRIP_TIME`).
  - **`SENTINEL` Rollup (`7017` p260):** `SENTINEL` becomes `True` whenever **`FAIL_ACTIVE = True` OR `ILK_SHUTD_ACTIVE = True` OR `WRITE_ERR_ACTIVE = True`** (monitored upward by EM / PCSD `SENTINEL_MONITOR` or Phase Logic).
  - **Multistate Interlocks, `INTERLOCK_OPT` & `DEVICE_OPTS` (`7017` pp265–273):**
    - **`INTERLOCK_STATE`** allows interlocking `EDC` to a non-Passive state (e.g., interlocking a 3-state agitator `STOP/SLOW/FAST` from `FAST` down to `SLOW`, defaulting to `PASSIVE_STATE` when unset), while `SHUTDOWN_D = True` always forces `PASSIVE_STATE`.
    - **`INTERLOCK_OPT`** (`7017` p268) governs `Bad` status on `INTERLOCK_D`, `PERMISSIVE_D`, or `SHUTDOWN_D`: *Always Use Value* (default), *Use Last Good Value*, or *Passive if Bad* (treats Bad status as `0` for `INTERLOCK_D`/`PERMISSIVE_D` and `1` for `SHUTDOWN_D`).
    - **`Permissive to Any State` trap (`7017` p271):** Requires `PERMISSIVE_D = True` for *any* state change — when active and `PERMISSIVE_D = False`, **even a setpoint command to the Passive (`STOP`/`CLOSE`) state is blocked** unless `SHUTDOWN_D` or a Passive-state `INTERLOCK_D` fires!
    - **`Force Setpoint in CAS` / `Force Setpoint in AUTO` & `Lock Recovery` (`7017` pp270–273):** Rising edge (`False -> True`) on **`FORCE_SP_D`** copies **`FORCE_SP_VAL`** into `CAS_IN_D` (in `Cas`) or `SP_D` (in `Auto`) even when wired externally, provided no shutdown/interlock is active and permissives pass. Checking **`Lock Recovery`** allows external logic in `CAS` to clear `OPERATION_STATE = Locked` simply by writing a new `CAS_IN_D` setpoint once conditions clear (`7017` pp270–271).
- **`Discrete Control Condition (DCC)` (`7017` pp282–300; `PLAN` pp65–67):**
  - Mode-less condition engine (configured by double-clicking `DCC` -> `Interlock`, `Permissive`, and `Force Setpoint` tabs) evaluating up to **16 interlock conditions**, **8 permissive conditions**, and **8 force setpoint conditions** with per-condition `Delay On`, `Delay Off`, and `Disable` (raises a **bypass alarm** whenever any condition is disabled).
  - **Outputs (`7017` pp283–285):** Interlocks: **`I_OUT_D`** (-> `EDC1/INTERLOCK_D` or `DC1/INTERLOCK_D`), **`I_OUT`** (-> `EDC1/INTERLOCK_STATE`, ignored by 2-state `DC`), **`I_OUT_INT`** (binary-weighted active sum), **`I_FIRST_OUT`** (latched binary first-out). Permissives: **`P_OUT_D`** (-> `PERMISSIVE_D`), **`P_OUT_INT`**. Forced Setpoints: **`F_OUT_D`** (one-shot pulse -> `EDC1/FORCE_SP_D`), **`F_OUT`** (-> `EDC1/FORCE_SP_VAL`), **`F_OUT_INT`**.
- **`Analog Tracking (AT)` (`7017` pp301–309):**
  - Mode-less 16-condition analog override engine (evaluated in **decreasing priority from top Condition 1 down to Condition 16**; raises a **bypass alarm** if any condition is disabled). Each condition configures `Name`, `Description`, `Expression`, `Track Value`, `Disable`, `Managed by a higher level`, `Reset required`, `Delay On`, `Delay Off`, and **`Hold in Manual`** (sets target analog block mode to `Manual`).
  - **Outputs (`7017` p302):** **`OUT_D`** (-> `PID1/TRK_IN_D`), **`OUT`** (-> `PID1/TRK_VAL`), **`OUT_INT`** (binary-weighted active sum `1, 2, 4, 8...`), and **`FIRST_OUT`** (latched first-out copy of `OUT_INT`), plus optional individual condition pins `T_OUT_D1..16` (used inside PCSD `3WT-0001-NEUT/MONITOR` `SM_AT1/2` and `HM_AT1/2`).

## 15. `TOTALIZER` EM Class, `Integrator (INT)`, `Ratio (RTO)`, `Bias/Gain (BG)` & `Lead/Lag (LL)` Feedforward — BT PDF pp38–43; FBR PDF pp213–219, 234, 245, 254, 277–286, 331–340; 7017 pp94–102, 145–158

- **Official `TOTALIZER` Command-Driven EM Class (`BT` PDF pp38–43 / book pp32–37):**
  - Driven by Named Set `totalizer`: `1 = Totalize_fast` (`COMMAND_00001`), `2 = Totalize_accurate` (`COMMAND_00002`), `99 = Reset` (`COMMAND_00099`), `255 = Idle` (`COMMAND_00255`, required). Contains Subordinate CMs `FLOW_CONTRO_1` (`PID` flow loop) and `TOTAL_FLOW_1` (`INT` totalizer).
  - `COMMAND_00001` (`Totalize_fast` S1): `'^/TOTAL_FLOW_1/RESET.CV' := FALSE`, `'^/FLOW_CONTRO_1/PID_MODE.TARGET' := CAS`, `'^/FLOW_CONTRO_1/PID_CAS_IN.CV' := 0.75 * '^/FLOW_CONTRO_1/PID_SP_HI_LIM.CV'` (fast charge up to `90%`). `COMMAND_00002` (`Totalize_accurate` S1): reduces factor from `0.75` to `0.25` for final `10%` dribble accuracy. `COMMAND_00099` (`Reset` S1): writes `PID_CAS_IN.CV := 0`, `PID_MODE.TARGET := MAN`, and `'^/TOTAL_FLOW_1/RESET.CV' := TRUE`.
- **`Integrator (INT)` Function Block (`FBR` PDF pp331–340 / book pp315–324):**
  - Official mnemonic is **`INT`** (never `INTG`); modes **`OOS`, `Man`, `Auto`** (initializes with `OUT` on `Man -> Auto`). Inputs: **`IN_1`**, **`IN_2`** (enabled via `ENABLE_IN_2`), **`REV_FLOW1`**, **`REV_FLOW2`**, **`RESET_IN`** (plus operator command **`OP_CMD_INT`**); outputs: **`OUT`**, **`OUT_PTRIP`**, **`OUT_TRIP`**, **`N_RESET`**.
  - **Time Base & `UNIT_CONV` Rule (`FBR` PDF pp334, 340):** `TIME_UNIT1` and `TIME_UNIT2` each select `Seconds` (`1 s`), `Minutes` (`60 s`), `Hours` (`3600 s`), or `Days` (`86400 s`). Leaving `TIME_UNIT1 = Seconds` on a `L/min` or `gpm` flowmeter integrates **60× too fast**! `UNIT_CONV` scales `IN_2` volume/mass units to `IN_1` and **must NOT include a time factor** (e.g., `IN_1` in `L/hr` and `IN_2` in `gal/min` -> `UNIT_CONV = 3.785`).
  - **7 `INTEG_TYPE` Modes, `PRE_TRIP` & `OUT_TRIP` (`FBR` PDF pp332, 335–336, 339):** `0 to SP - auto reset at SP`, `0 to SP - demand reset`, `SP to 0 - auto reset at SP` (`OUT = SP - TOTAL`), `SP to 0 - demand reset`, `0 to ? - periodic reset` (`CLOCK_PER`), `0 to ? - demand reset`, `0 to ? - periodic and demand reset` (plus `INTEG_OPTS: Flow Forward, Flow Reverse, Carry` with `>= 5 s` between auto-resets). **`OUT_PTRIP`** sets at `SP - PRE_TRIP` (or `0 + PRE_TRIP`; never sets if `PRE_TRIP = 0`); **`OUT_TRIP`** pulses `True` for **5 seconds or 1 scan** (whichever is greater) at target. Pre-reset totals snapshot into **`STOTAL`**, **`SRTOTAL`**, **`SABSTOTAL`**, **`SSP`**.
  - **Accumulated Status Math (`PCT_INCL`, `FBR` PDF pp336–337, 339–340):** Non-Good inputs integrate using the last Good value while accumulating into rejected total **`RTOTAL`** (`Uncertain` counts as `Bad` for quality). **`PCT_INCL`** = `%` of integrated `ABSTOTAL` with `Good` status (`GOOD_LIM = 75%`, `UNCERT_LIM = 25%` default): `< 25%` -> `OUT.ST = Bad`; `25%..75%` -> `Uncertain`; `> 75%` -> `Good`.
- **`Ratio (RTO)`, `Bias/Gain (BG)` & Dynamic Feedforward (`LL` + `DT` -> `PID/FF_VAL`) (`FBR` PDF pp213–219, 234, 245, 254, 277–286; `7017` pp94–102, 145–158):**
  - **`Ratio (RTO)`:** Modes `OOS`, `IMan`, `LO`, `Man`, `Auto`, `Cas`, `RCas`. Primary/wild stream enters **`IN_1`** (filtered by `RA_FTIME`); secondary stream enters **`IN`** (`PV_FTIME`; actual ratio `PV = IN / IN_1`, falling back to `BKCAL_IN / IN_1` if `IN` unwired). Computes **`OUT = IN_1 * SP * GAIN`** (-> secondary `PID/CAS_IN`) with `BKCAL_IN`/`BKCAL_OUT` and `BAL_TIME` (essential when `IN_1 = 0`). If **`IN_1.ST` is `Bad`**, `RTO` **automatically sheds to `Man`** (`OUT.ST = GoodCascade, Constant`); `IN.ST = Bad` affects `PV` only unless **`STATUS_OPTS: Target to Manual if Bad IN`** is checked (editable in `Man` or `OOS`).
  - **`Bias/Gain (BG)` (`7017` pp150–151):** Computes **`OUT = (SP + IN_1) * GAIN`** where `SP` is operator-entered bias (often paired after a Master Flow `PID` + `SPLTR` `0..100` profile to bias parallel feed lines while maintaining total flow).
  - **`Lead/Lag (LL)` + `Deadtime (DT)` -> `PID/FF_VAL` (`FBR` PDF pp213–219, 234, 245, 254; `7017` pp95–98):** Official Lead/Lag mnemonic is **`LL`** (modes `OOS`, `Man`, `Auto`; pins `IN`, `FOLLOW` -> `OUT`; `BAL_TIME` ramps `Man/OOS -> Auto`). For dynamic disturbance compensation: set `LL1/LEAD_TIME = Tm` (manipulated lag), `LL1/LAG_TIME = Td` (disturbance lag), `LL1/GAIN = -(KL / KM)` (`FOLLOW = True` bypasses dynamics to `IN * GAIN`), and `DT1/DEAD_TIME = DT2 - DT1`, wiring into **`PID1/FF_VAL`** with **`FF_ENABLE = True`**, **`FF_SCALE`**, and **`FF_GAIN`**.

## 16. Multi-Unit Equipment Arbitration (`40nn`/`42nn`), Partner-Phase Sync (`52nn`/`55nn`), Prompts (`30nn`–`35nn`), `LOGEVENT` & Class/Unit Alarms — BT PDF pp22, 48–58, 104–117, 130–132, 153–158; 7017 pp312–326

- **Equipment Arbitration Setup & `40nn`/`42nn` (`BT` PDF pp104–108, 113–114):**
  - Open CM/EM `Properties -> Arbitration` tab and check **`Participate in equipment arbitration`** (`Maximum Owners = 1`); DeltaV assigns a unique **`Equipment ID`** (`nn`, e.g. `15` on `COLOR_HEADER`, `23` on `BASE_HEADER`). Adding shared valves (`XV_COLOR_500`, `XV_COLOR_600`) to `COLOR_HEADER`'s **`Equipment Needed`** list locks both valves to whichever unit phase acquires `COLOR_HEADER`.
  - Phase writes **`'^/REQUEST.CV' := 40nn;`** (e.g. `4015`) to acquire resource `nn` and waits on transition **`'^/REQUEST.CV' = 0`** (cleared to `0` by Batch Executive once acquired; queued if owned by another unit). When finished, phase writes **`'^/REQUEST.CV' := 42nn;`** (`4215`) and waits for **`'^/REQUEST.CV' = 0`** to release ownership.
- **Partner-Phase Coordination (`52nn` Send / `55nn` Wait & Recipe `Link Groups`, `BT` PDF pp107–114, 130–132):**
  - Across two unit phases linked in a Recipe **`Link Group`** (e.g., `DUMP` on `UM_COLOR_100` transferring into `CHG_COLOR` on `UM_BLEND_500`), **`52nn`** (*Send message `nn`*) pairs with **`55nn`** (*Wait for message `nn`*). The Batch Executive holds `REQUEST` non-zero until **both** the `52nn` sender and `55nn` waiter arrive at matching ID `nn`, then clears **both** `REQUEST` parameters to `0` simultaneously (`5201 <-> 5501` ready -> open `XV_OUT_100` -> `5202 <-> 5502` -> open `XV_COLOR_500` -> fill 15 gal -> `5203 <-> 5503` -> close both valves -> `4215` release).
- **Phase Operator Messages, Prompts (`30nn`–`35nn`) & `LOGEVENT` (`BT` PDF pp153–158 / book pp147–152):**
  - Phase messages (`ID = 1, 2...`) are defined on the Phase Class in DeltaV Explorer (`Right-click Phase Class -> New | Phase Message`) and triggered via `REQUEST`: **`30nn`** = send message (no response), **`3100`** = clear message (`REQDATA1 = ID`), **`32nn`** = Integer prompt (-> **`PROMPT_INT`**), **`33nn`** = Floating-Point prompt (-> **`PROMPT_FLOAT`**), **`34nn`** = Boolean `YES/NO` prompt (-> **`PROMPT_BOOL`**, `1 = YES / 0 = NO`), **`35nn`** = String prompt (-> **`PROMPT_STRING`**).
  - **Mandatory Two-Clause Prompt Transition Rule (`BT` PDF p156):** `PROMPT_*` parameters retain their previous temporary value until overwritten, so transitions **must test BOTH** `'REQUEST.CV' = 0` **AND** the response (e.g., `'^/REQUEST.CV' = 0 AND '^/PROMPT_BOOL.CV' = 1`), saving values to local algorithm variables if multiple sequential prompts run!
  - **`LOGEVENT` (`BT` PDF p157):** Assigns to a Phase Algorithm `STRING` parameter (e.g., `'DRAIN_WASTE.CV' := LOGEVENT("Sending " + 'INIT_LEVEL.CV' + " gallons to waste");`) to write a custom batch event record directly into the `Desc2` column of Process History View / Event Chronicle.
- **Class vs. Template Inheritance & Consolidated Unit Alarms (`BT` PDF p22; `7017` pp312–326):**
  - Modules created from a *Library Template* keep **zero link** to the template; modules created from a *Module Class* inherit class edits automatically. Configurable instance parameters check **`Use default value from library object`** by default (unchecking breaks value inheritance for local customization; re-checking restores library propagation).
  - **Unit Alarms (`7017` pp313–326):** Creating a Unit Module under a Plant Area (`Properties -> UMC_fp` faceplate, `UMC_dt` detail display showing up to 16 modules, downloaded with `Unit Module and contained modules`) and setting an alarm priority's **`Alarm Banner shows:`** option to **`Unit Name`** (typically for `Warning` / `Advisory` while keeping `Critical` set to `Module Name`) consolidates subordinate module alarms into a single Unit entry on the operator Alarm Banner.
