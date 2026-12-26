// Each alternative changes exactly one input in a fresh copy of the same scan.
// The equipment model decides whether the goal was reached. The explanation
// question checks whether the learner can identify the deciding condition.
const WasteCases = (() => {
  "use strict";

  const input = {
    pwEqLvl: n => "Source LI001 at " + n + "%",
    pwTrtLvl: n => "Treatment LI002 at " + n + "%",
    pwPh: n => "pH reading of " + n.toFixed(1),
    pwProbeBad: bad => "AI001 quality " + (bad ? "Bad" : "Good"),
    pwTreatRecovery: recovery => recovery ? "Recovery step S0100R" : "Initial step S0100",
    pwTmr1Trip: expired => expired ? "TMR1 expired" : "TMR1 still timing",
    pwSentinelTrip: fault => fault ? "Device fault present" : "No device fault",
  };
  const source = pwEqLvl => ({ pwEqLvl });
  const tank = pwTrtLvl => ({ pwTrtLvl });
  const ph = pwPh => ({ pwPh });
  const quality = pwProbeBad => ({ pwProbeBad });
  const step = pwTreatRecovery => ({ pwTreatRecovery });
  const timer = pwTmr1Trip => ({ pwTmr1Trip });
  const device = pwSentinelTrip => ({ pwSentinelTrip });

  // A reason is followed by the evidence for or against it. The first reason
  // is correct here. Both sets of choices are reordered for each exercise.
  const topics = {
    idle(v) {
      const low = v !== 1;
      return {
        title: "Waiting for a fill", lab: "12b2", cmd: "IDLE",
        start: { ...source([48, 62, 36][v]), ...tank([20, 80, 74][v]) },
        goal: "Which change makes IDLE ready to finish?",
        choices: low ? [source(v ? 51 : 50), source(49), tank(25)] :
          [source(75), tank(79), tank(81)],
        reached: p => p.t9900Ok,
        hint: "Check both tank levels. The source needs at least 50% and the receiver needs room below 80%.",
        miss: low ? "The source is still below the start level. Having room in treatment solves only half the test." :
          "LI002 still leaves too little room. At 80% the receiver already meets the fill limit.",
        ask: "Why is P01 still stopped even though the unit is ready?",
        reasons: [
          ["The command is still IDLE.", "The two levels allow IDLE to finish. The separate TRANSFER command starts P01."],
          ["The source needs to fall to 15%.", "15% is the low stop during transfer. The start test needs at least 50%."],
          ["Treatment has to reach 80% first.", "80% ends filling. A new transfer needs room below that level."],
        ],
        recall: "Explain what has permission to change and what has actually changed.",
        example: "The source has reached at least 50% and the receiver is below 80%. IDLE can finish. P01 stays stopped until the command changes to TRANSFER.",
      };
    },

    transfer(v) {
      const full = v === 1;
      return {
        title: "Transfer in progress", lab: "12a2", cmd: "TRANSFER",
        start: { ...source([46, 32, 18][v]), ...tank([54, 78, 63][v]) },
        goal: "Which change stops P01 and disables its no-flow alarm?",
        choices: full ? [source(16), tank(80), tank(79)] :
          [tank(79), source(v ? 17 : 49), source(v ? 14 : 15)],
        reached: p => !p.p01Run && !p.fal001Enab,
        hint: "The 50% threshold is for entering transfer. Once filling, look for a low source or a full receiver.",
        miss: "P01 still runs. The source remains above 15% and the receiver is below 80%. Expect flow.",
        ask: "What explains the change in FAL001?",
        reasons: [
          ["P01 stopped, so flow is no longer expected.", "The alarm enable follows the pump command. Zero flow alone tells you little without that command."],
          ["FAL001 stopped the transfer.", "Here a tank level ended transfer. The alarm enable changed as a consequence."],
          ["The source crossed the 50% start threshold.", "TRANSFER can run below 50%. Look at the 15% and 80% endpoints."],
        ],
        recall: "Name both ways transfer can finish and explain why a quiet flow alarm makes sense.",
        example: "At 15% or less in the source, or 80% or more in treatment, P01 stops. XV01 returns to RECIRC. FAL001 is disabled because we no longer expect flow.",
      };
    },

    demand(v) {
      const side = ["base", "acid", "neither"][v];
      return {
        title: "Following the pH loop", lab: "13c1", cmd: "TREAT",
        start: ph([10.4, 6.9, 9.1][v]),
        goal: v === 2 ? "Which reading leaves both chemical demands at zero while P02 runs?" :
          "Which reading makes AIC002 request " + side + " only?",
        choices: [ph([7.1, 7.4, 7.0][v]), ph(8), ph([9.2, 9.6, 8.9][v])],
        reached: p => v === 2 ? p.p02Run && !p.acidDose && !p.baseDose :
          (v === 0 ? p.baseDose > 0 : p.acidDose > 0),
        hint: "Compare the tank with the target of 8.0. Acid lowers pH. Base raises it.",
        miss: "Read both demand values. At target neither is needed. Below target base is needed, and above it acid is needed in these examples.",
        ask: "What explains the two demands you just saw?",
        reasons: [
          ["The controller compares measured pH with its target.", "The target here is 8.0. AIC002 asks for correction in the direction that closes the gap. The splitter selects the chemical side."],
          ["A running P02 always calls for acid.", "P02 circulates for mixing. Its run command alone cannot tell you the direction of correction."],
          ["The outlet probe controls treatment.", "Treatment uses the tank average AI02AVG. AI001 checks the separate discharge stream."],
        ],
        recall: "Describe what happens on both sides of the target. Can the tank still circulate at target?",
        example: "AI02AVG gives AIC002 the tank measurement. Well above 8.0 the loop requests acid. Well below 8.0 it requests base. At 8.0 both demands are zero and P02 still circulates.",
      };
    },

    timeout(v) {
      const recovery = v !== 1;
      const goal = recovery ? "H3000" : "H3000R";
      return {
        title: "Treatment interrupted", lab: "12a3", cmd: "TREAT",
        start: { ...timer(true), ...step(recovery), ...ph([9.4, 7.1, 8.6][v]) },
        goal: "Which snapshot shows the same timeout but selects " + goal + "?",
        choices: [timer(false), step(!recovery), ph(8)],
        reached: p => p.activeCmd === "HOLD" && p.holdBranch === goal,
        hint: "Read the interrupted step and the timer separately. Look for the R on the recovery step.",
        miss: "The step that was interrupted still has the same name. Changing pH cannot select the other branch. A timer still counting gives no timeout here.",
        ask: "Why did the branch change while P02 stayed stopped?",
        reasons: [
          ["A different treatment step was interrupted.", "S0100 pairs with H3000. Recovery S0100R pairs with H3000R. TMR1 caused both holds."],
          ["The timer ran for a different duration.", "The same 90-minute timeout is present in both snapshots."],
          ["The R identifies a failed pH reading.", "R identifies recovery here. No probe failure is needed to produce this timeout."],
        ],
        recall: "Name the cause, the interrupted step and the resulting branch separately.",
        example: "TMR1 expired after 90 minutes. The interrupted step was " +
          (recovery ? "recovery S0100R, so the original branch was H3000R." : "initial S0100, so the original branch was H3000.") +
          " The same timeout during the other step gives " + goal + ".",
      };
    },

    band(v) {
      const high = v !== 1;
      return {
        title: "Ready to leave treatment?", lab: "13c4", cmd: "TREAT",
        start: { ...step(true), ...ph([9.6, 6.4, 9.0][v]) },
        goal: "The ramp is complete. Which reading passes the treatment check?",
        choices: high ? [ph(8.8), ph(9.9), ph(v ? 8.5 : 8.7)] :
          [ph(7.2), ph(7.3), ph(6.0)],
        reached: p => p.t9900Ok,
        hint: "CND2 uses the tank measurement. Its example band is 0.7 pH on either side of 8.0.",
        miss: "The reading would pass the numerical discharge test, but it still falls outside the narrower treatment band.",
        ask: "Why can you see chemical demand even when this check passes?",
        reasons: [
          ["Being inside the band can still leave a gap to target.", "At 7.3 through 8.7 the band passes. The simplified demand calculation can still request correction toward 8.0."],
          ["The ramp must still be moving.", "Ramp completion is given. Compare measured pH with the final target."],
          ["AI001 started requesting a dose.", "AI001 is the outlet check. The treatment loop uses AI02AVG."],
        ],
        recall: "Explain why the ramp, the measured band and zero chemical demand are three different observations.",
        example: "AI02RMP reaching 8.0 tells me the target arrived. CND2 also needs the measured value between 7.3 and 8.7. At 8.7 the band passes and acid demand can still be positive.",
      };
    },

    probe(v) {
      const bad = v === 0;
      return {
        title: "Discharge interrupted", lab: "12a5", cmd: "DISCHARGE",
        start: { ...ph([7.9, 10.8, 5.8][v]), ...quality(bad), ...tank([46, 36, 52][v]) },
        goal: "Which other discharge snapshot has CND3 clear and P02 running?",
        choices: bad ? [ph(8), quality(false), tank(54)] :
          [quality(true), ph(v === 1 ? 10 : 6), ph(v === 1 ? 10.1 : 5.9)],
        reached: p => p.p02Run && !p.cnd3PhOut,
        hint: "Check all three tests. Look for pH below 6, above 10, or Bad quality.",
        miss: bad ? "The status is still Bad. A number in range cannot compensate for an unreliable reading." :
          "The pH is still outside 6.0 through 10.0. Bad quality would add another reason to trip.",
        ask: "Which evidence explains the original H4000?",
        reasons: [
          bad ? ["AI001 had Bad quality with pH in range.", "7.9 passes the numerical test. The status alone trips CND3."] :
            ["A Good reading was outside the discharge window.", "AI001 had Good quality. The number alone tripped the guard. Exactly 6.0 and 10.0 pass the numerical test."],
          ["H4000 proves the probe failed.", "H4000 identifies interrupted discharge. Read status and value to find the cause."],
          ["The level reached the heel.", "LI002 stayed above 20% throughout this comparison."],
        ],
        recall: "Give two ways AI001 can cause H4000. What would you check besides the number?",
        example: "A Good 10.8 fails the high test. A Bad 7.9 fails the status test. Either trips CND3 during discharge. H4000 alone cannot tell me which test failed.",
      };
    },

    heel(v) {
      return {
        title: "At the end of a drain", lab: "12a5", cmd: "DISCHARGE",
        start: { ...tank([23, 31, 21][v]), ...ph([8.2, 7.5, 9.1][v]) },
        goal: "Which change stops P02 as a normal finish with no HOLD?",
        choices: [quality(true), tank([20, 19, 20][v]), ph(v === 1 ? 5.9 : 10.1)],
        reached: p => !p.p02Run && p.activeCmd === "DISCHARGE" && p.t9900Ok,
        hint: "A stopped pump and a valve on RECIRC also appear in a fault. Check LI002 and CND3 together.",
        miss: "The pump stopped, but H4000 appeared. CND3 tripped and the treatment tank is still above the normal endpoint.",
        ask: "Which pair of readings distinguishes this finish from a discharge trip?",
        reasons: [
          ["LI002 at or below 20% with CND3 clear.", "The remaining liquid is the heel. The level condition is met and the outlet check is clear in this example."],
          ["P02 stopped with XV05 on RECIRC.", "A discharge hold gives the same pump and valve indications."],
          ["AI001 has Good quality.", "Good quality alone says nothing about the level or the numerical pH limit."],
        ],
        recall: "Explain how a normal stop and a trip can look identical at the pump and valve.",
        example: "P02 stops and XV05 returns to RECIRC in both cases. A normal finish has LI002 at or below 20%, CND3 clear and no other fault. A discharge hold shows H4000.",
      };
    },

    monitor(v) {
      const treat = v !== 1;
      return {
        title: "Which monitor spoke?", lab: "12b3", cmd: treat ? "TREAT" : "DISCHARGE",
        start: { ...device(true), ...step(v === 2), ...ph([9.5, 7.7, 7.1][v]) },
        goal: "Which comparison removes the only HOLD cause in this snapshot?",
        choices: [ph(8), device(false), treat ? timer(true) : quality(true)],
        reached: p => !p.anyFailure,
        hint: "Check both monitors. One watches devices and the other watches process conditions.",
        miss: "The original device indication is still active. Changing pH cannot clear that indication. A second fault can coexist with the first.",
        ask: "What can you conclude about the original interruption?",
        reasons: [
          ["SENTINEL_MONITOR saw a device fault.", "The device indication was the only active fault. You still need individual equipment feedback to identify the device."],
          ["The pump is definitely broken.", "The combined indication cannot distinguish P02 from XV05. A stopped pump may be a response to the hold."],
          ["HOLD_MONITOR detected a timeout.", "TMR1 did not expire. The device and process monitors report different inputs."],
        ],
        recall: "State what the monitor establishes and what equipment information you still lack.",
        example: "SENTINEL_MONITOR reports a device problem. HOLD_MONITOR is clear in the original snapshot. I need the individual P02 and XV05 indications to tell which device is involved.",
      };
    },

    combined(v) {
      const high = v !== 1;
      return {
        title: "Two reasons for one hold", lab: "12a3", cmd: "DISCHARGE",
        start: { ...quality(true), ...ph([10.4, 5.6, 11.1][v]) },
        goal: "Which change leaves Bad quality as the only reason CND3 still trips?",
        choices: [quality(false), ph(high ? 10.1 : 5.9), ph([8.1, 6, 10][v])],
        reached: (p, s) => p.cnd3PhOut && p.phInRange && s.pwProbeBad,
        hint: "A trip can have two true inputs. Keep the status Bad and look for a number inside the window.",
        miss: "The numerical test still fails. Check whether the number itself lies between 6 and 10 inclusive.",
        ask: "Why did neither the pump nor the branch change?",
        reasons: [
          ["One true input is enough to keep CND3 tripped.", "The numerical test cleared, but the Bad status remains. The combined result hides that one input changed."],
          ["Only pH matters to CND3.", "The new number passes. The guard also tests the status."],
          ["Both tests must fail at once.", "If both failures were required, changing just the number would have cleared the trip."],
        ],
        recall: "Name both original failures. Explain why correcting either one alone leaves the hold in this comparison.",
        example: "AI001 was " + (high ? "above 10" : "below 6") +
          " and its quality was Bad. CND3 uses OR. Changing the number leaves a status trip. Changing the status alone leaves a numerical trip.",
      };
    },
  };

  function build(id, attempt, evaluate) {
    const item = topics[id](attempt % 3);
    const start = {
      pwCmd: item.cmd, pwEqLvl: 40, pwTrtLvl: item.cmd === "DISCHARGE" ? 45 : 80,
      pwPh: 8, pwProbeBad: false, pwTmr1Trip: false, pwTreatRecovery: false,
      pwSentinelTrip: false, ...item.start,
    };
    function scan(change) {
      const inputs = { ...start, ...change };
      return { inputs, result: evaluate(inputs) };
    }
    const offset = Object.keys(topics).indexOf(id) + attempt;
    const rotate = (choices, n) => choices.map((_, i) => choices[(i + n) % choices.length]);
    const choices = item.choices.map(change => {
      const [name] = Object.keys(change);
      const { inputs, result } = scan(change);
      return { inputs, result, label: input[name](change[name]), correct: item.reached(result, inputs) };
    });
    const reasons = item.reasons.map(([label, feedback], i) => ({ label, feedback, correct: i === 0 }));
    return { ...item, original: scan({}), choices: rotate(choices, offset), reasons: rotate(reasons, 2 * offset + 1) };
  }
  const ids = Object.keys(topics);
  const intervals = [1, 3, 7, 14, 30];
  const day = (date = new Date()) =>
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;

  // Only persist the case identifiers and choices. All readings, text and
  // correctness are rebuilt from the model on resume.
  function restore(saved) {
    const log = {};
    for (const id of ids) {
      const record = saved.log?.[id];
      if (Number.isSafeInteger(record?.attempt) && record.attempt > 0 &&
          Number.isInteger(record.level) && record.level >= 0 && record.level <= intervals.length &&
          Number.isSafeInteger(record.due) && Math.abs(record.due) < 1e8) {
        log[id] = { attempt: record.attempt, level: record.level, due: record.due };
      }
    }
    const round = saved.round;
    if (!Array.isArray(round) || !round.length || round.length > 3 ||
        new Set(round.map(c => c?.id)).size !== round.length ||
        !round.every(c => ids.includes(c?.id) && Number.isSafeInteger(c.attempt) && c.attempt >= 0 &&
          [c.pick, c.why].every(n => [-1, 0, 1, 2].includes(n)) &&
          (c.why === -1 || c.pick !== -1) && typeof c.hint === "boolean" && typeof c.miss === "boolean")) {
      return { log, round: [] };
    }
    return { log, round };
  }

  function plan(log, today, retry) {
    // Overdue and missed topics first. New topics come before early repeats.
    const rank = id => !log[id] ? 1 : log[id].due <= today ? 0 : 2;
    const order = retry || ids.slice().sort((a, b) =>
      rank(a) - rank(b) || (log[a]?.due || 0) - (log[b]?.due || 0) ||
      (log[a]?.attempt || 0) - (log[b]?.attempt || 0));
    return order.slice(0, 3).map(id => ({
      id, attempt: log[id]?.attempt || 0, pick: -1, why: -1, hint: false, miss: false,
    }));
  }

  function finish(log, card, today) {
    const old = log[card.id];
    const independent = !card.hint && !card.miss;
    if (independent && old?.due > today) {
      old.attempt++;
      return;
    }
    const level = independent ? Math.min((old?.level || 0) + 1, intervals.length) : 0;
    log[card.id] = { attempt: card.attempt + 1, level, due: today + (intervals[level - 1] || 0) };
  }

  return { ids, build, day, restore, plan, finish };
})();
