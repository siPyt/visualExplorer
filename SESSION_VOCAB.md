# DeltaV Control Studio Vocabulary & Verified Rules — `EM_TANK_CHARGE`, `EM_XFER_HDR` & `EM_2STAGE_VLV`

Strictly native Emerson DeltaV Control Studio vocabulary, architecture rules, and verified behaviors (cross-checked against `DELTAV_VERIFIED_FACTS.md` and `pdf reference/`).

---

## 1. The Three Equipment Levels (Who Talks to Whom)

| Term | Full Name & Source | Plain-English Job |
| :--- | :--- | :--- |
| **Unit Phase ("EPH")** | Phase Class / Unit Phase (*7016* p. 70) | **The Recipe Boss.** ISA-88 calls this an `EPH`; DeltaV Explorer calls it a Phase Class / Unit Phase containing `RUN_LOGIC`, `HOLD_LOGIC`, `RESTART_LOGIC`, `STOP_LOGIC`, `ABORT_LOGIC`, and `FAIL_MONITOR`. |
| **EM** | Equipment Module (*7009* p. 436) | **The Team Coordinator** (`EM_TANK_CHARGE`, `EM_XFER_HDR`). Coordinates multiple CMs via `A_COMMAND` (`255 = Idle`), `A_TARGET`, and `A_PV`. DeltaV offers 7 EM algorithm types. |
| **CM** | Control Module (*7016* pp. 37–40) | **Single-Device Controller** (`CM_FEED_XV`, `CM_TANK_WT`, `CM_AGIT_MTR`). Standard discrete CM wiring connects module `CAS_SP` → `DC1/CAS_IN_D` and `DC1/PV_D` → `PV`. |
| **Scan & `#1..#N`** | Module Scan Cycle (*PDS* p. 3) | **One Heartbeat** (e.g., 500 ms or 1 s). Reads inputs, solves FBD blocks strictly in bottom-right `#1 → #2 → #3` order, and updates outputs. |

---

## 2. Core Function Blocks & Pin Reality

| Block | Full Name & Source | Verified Pins & Controller Behavior |
| :--- | :--- | :--- |
| **SFC** | Sequential Function Chart (*7009-8*) | Double-bordered Initial Step (`S0_IDLE`), Steps (green border + elapsed seconds under **every** step On-Line), Transitions (`┼`), and Termination (`═╧═`). `[P]` = first scan only; `[N]` = every active scan and **retains written `:=` value after step ends**. |
| **CND** | Condition Block (*FBR* pp. 413–416) | **`OUT_D` output pin ONLY (zero input pins — `:=` is illegal!).** Reads operands inside its expression; sets `OUT_D = True` after staying True for `TIME_DURATION` seconds. |
| **ACT** | Action Block (*FBR* pp. 400–402) | **`IN_D` input pin ONLY (zero output pins!).** Evaluates its `:=` assignment expression **every scan while `IN_D = True`**; target retains last value when `IN_D` goes False. |
| **CALC** | Calculation/Logic Block (*FBR* p. 179, *CONFIG* p. 81) | Pins `IN1..IN16` and `OUT1..OUT16` (no underscore). **Status gotcha:** `OUT` status defaults to `GOOD (128)` unless you write `'OUT1.ST' := 'IN2.ST'`! |
| **XFR** | Transfer Block (*FBR* pp. 453–455) | Real DeltaV 2-input switch (there is **no `"BSEL"` block** in DeltaV!): `SELECTOR = False` selects `IN_1`; `SELECTOR = True` selects `IN_2` (ramps over `BAL_TIME`). |
| **DC** | Device Control Block (*FBR* pp. 417–436) | Discrete valve/motor block. **Supports ONLY `AUTO` and `CAS` target modes (no `MAN` mode!).** `CAS` copies `CAS_IN_D`; `AUTO` gives operator faceplate control; interlocks force `LO`. Built-in `CFM_ACT1_TIME` / `CFM_PASS_TIME` set `FAIL_ACTIVE`. |
| **AI** | Analog Input Block | Sensor reader inside `CM_TANK_WT` / `CM_HDR_PT` outputting engineering units (`OUT.CV`) plus signal quality (`OUT.ST`). |
| **EDC & DCC** | Enhanced Device Control & Discrete Control Condition (*7017* pp. 251–294) | `EDC` drives up to 6 states (`1` Passive + `5` Active, `4` DOs, `4` DIs) on controllers and `EIOC`s (`CMD_D = OUT_D + 10` in Passive; `SENTINEL = FAIL_ACTIVE OR ILK_SHUTD_ACTIVE OR WRITE_ERR_ACTIVE`). `DCC` has **zero `IN_1` pins** (`CMD_IN_D` left pin fed by dotted feedback from `EDC1/CMD_D`; `DISABLE_ACT` right pin wired to `BYPASSED`) and evaluates 16 Interlocks, 8 Permissives, and 8 one-shot Force Setpoints (`F_OUT_D` + `F_OUT` into `FORCE_SP_D` + `FORCE_SP_VAL`). |
| **AT** | Analog Tracking Block (*7017* pp. 301–309) | **Zero `IN_1` pins** (`FDBK_IN` sole default left pin; `OUT_D` & `OUT` right pins); evaluates up to 16 internal expressions in strictly decreasing priority from **Condition 1 downward** (place `0%` safety shutdowns at Row 1!), with per-row `Hold in Manual` and automatic Bypass Alarm. |
| **INT, RTO, BG & LL** | Integrator, Ratio, Bias/Gain & Lead/Lag (*FBR* pp. 213, 277, 331; *7017* pp. 95, 150) | Official mnemonics are **`INT`** (never `INTG`) and **`LL`** (never `LDLG`). Match `INT/TIME_UNIT1` to meter denominator (`UNIT_CONV` scales volume/mass only); `PCT_INCL` governs `OUT.ST` (`STOTAL` = pre-reset, `RTOTAL` = rejected). `RTO` auto-sheds to `Man` when primary `IN_1.ST = Bad`. `LL` sets `LEAD_TIME = Tm`, `LAG_TIME = Td`, `GAIN = -(KL / KM)` into `PID/FF_VAL`. |
| **REQUEST & LOGEVENT** | Batch Executive Phase Handshakes (*Batch Tutorial* pp. 98–111, 147–152) | `40nn` Acquire EqID `nn`, `42nn` Release EqID `nn`, `52nn` Send Sync `nn`, `55nn` Wait Sync `nn`, `32nn..35nn` Operator Prompts (`PROMPT_INT/FLOAT/BOOL/STRING`). Only Batch Exec clears `REQUEST.CV` to `0`; always test `('^/REQUEST.CV' = 0) AND ('^/PROMPT_BOOL.CV' = 1)`. `'DRAIN_WASTE.CV' := LOGEVENT(...)` stamps Event Chronicle `Desc2`. |

---

## 3. Operating Modes, Status & Expression Rules

- **Mode Constants in Expressions (*CONFIG* p. 82):** `OS` (**not** `OOS`!), `MAN` (on `PID`/`AO`/`DO`), `AUTO`, `CAS`, `RCAS`, `LO`, `IMAN`. Always write to `MODE.TARGET` and test `MODE.ACTUAL`.
- **Status Constants (*CONFIG* p. 81):** `BAD (<= 63)` shows Red `✕`, `UNC (64..127)` shows Blue `?`, `GOOD (128..191)` = `GoodNonCascade` only, `192..255` = `GoodCascade`. Always test **`>= GOOD`** so `GoodCascade` is included!
- **Named-Set Constants (*7016* pp. 37–39):** Single-quoted `'SetName:Value'`, e.g., `'//CM_FEED_XV/CAS_SP.CV' := 'vlvnc-sp:OPEN'` and `'//CM_FEED_XV/PV.CV' = 'vlvnc-pv:CLOSED'`.
- **On-Line Wire Rules (*CONFIG* p. 368):** **Bold wire** = non-zero value; **Dashed wire** = **feedback wire** (source `#N` > destination `#N`, arrives next scan). Solid vs. dashed does **not** mean analog vs. discrete!

---

## 4. Command-Driven vs. State-Driven Equipment Modules

- **Command-Driven (`EM_TANK_CHARGE` — *7009* p. 440):** Hierarchy contains `COMMAND_00001`, `COMMAND_00002`, … (each an SFC). Driven by `A_COMMAND` (`255 = Idle`); SFC Termination sets `A_PV` to the command name. Usually uses **all 4 patterns** (drops to 3 on pure on/off sequences without `XFR`/`CALC` analog math).
- **State-Driven (`EM_XFER_HDR` & `EM_2STAGE_VLV` — *7016* pp. 140, 166):** Configured in Control Studio as an **`Items × States` table (ZERO graphical SFC steps or transitions!)**. Each item maps a module-level **Write parameter path** and **Readback parameter path**; unchecked cells are **`(not written)`** (e.g., `Auto Mode` writes `= Auto/` to `MODE.TARGET` while leaving `CAS_SP` untouched). Usually uses **2–3 patterns**: the State Table bundles Patterns 1, 3, and 4 into one grid, leaving Pattern 2 (every-Scan health watchdogs & safe-close interlocks) on the FBD sheet.
