// The choices generate text and evaluate a fixed set of training records.
// No expression is interpreted or sent to a controller.
const EmBuilds = (() => {
  "use strict";
  const bit = value => value ? "TRUE" : "FALSE";
  const match = value => value ? "Match" : "Mismatch";
  const field = (name, options, key, why) => ({ name, options, key, why });
  const run = (name, scans) => ({ name, scans });
  const sample = (caption, inputs, note) => ({ caption, inputs, note });

  const ph = "'//3WT-0001-AI001/AI1/OUT.CV'";
  const bad = "'//3WT-0001-AI001/AI1/OUT.ST' <= BAD";
  const heel = "'//3WT-0001-LI002/AI1/OUT.CV' <= '^/TP004_VALUE.CV'";
  const clear = "'^/CND3/OUT_D.CV' = FALSE";
  function outlet(ph, bad, level, note) {
    return sample(ph.toFixed(1) + " pH · " + (bad ? "Bad" : "Good") + " · " + level + "% left",
      { ph, bad, level }, note);
  }
  const waste = {
    title: "Discharge", tag: "3WT-0001-NEUT", style: "PCSD command sequence", ch: 11,
    titleLine: "Should discharge continue, finish or hold?",
    goal: "During discharge, 6.0 through 10.0 pH are inside this example’s window. A bad outlet reading alone must interrupt discharge. Finish at 20% or less only with a clear guard.",
    basis: "Chapter 11, §11.4.1 and §11.4.2. These samples use the inner input block. The handover exercise uses its module-level reading. Here the only qualities are Good and Bad. No other fault is present.",
    map: [
      ["Measure the outlet", "The outlet probe supplies a number and its quality. A separate instrument reports the treatment tank level.",
        "'//3WT-0001-AI001/AI1/OUT.CV'\n'//3WT-0001-AI001/AI1/OUT.ST'\n'//3WT-0001-LI002/AI1/OUT.CV'"],
      ["Test each scan", "The condition reads outlet fields by path, without an input wire. The hold monitor uses the trip during discharge.",
        "'//3WT-0001-NEUT/CND3/OUT_D.CV'"],
      ["Decide while active", "The discharge sequence checks its exit while the work step is active. An interruption selects the discharge branch of HOLD. The heel is the retained liquid.",
        "COMMAND_00004 · S0100 · T9900\nCOMMAND_00000 · H4000"],
      ["Check the request", "During discharge the valve receives a drain request. On HOLD the model requests recirculation and stops pump P02. A request alone cannot prove travel or flow.",
        "'//3WT-0001-XV05/_REQ_SP.CV' := 'vlv3w-sp:DRAIN';"],
    ],
    guide: "study-11.4.1", lab: "12a5", labName: "11A5",
    navigate: "Open Lab 11A5. In Lab Runner choose Do this step three times. On the batch diagram, find 10.8 pH and H4000. Advance once more and compare the level and final command. For the quality fault, open the walkthrough, select 7. DISCHARGE and answer the prediction.",
    reading: "The condition reads the number in .CV and quality in .ST. Each // path names a module. In the transition, ^/ points back to the equipment module. Its low-level setting is 20%. FALSE means the guard is clear.",
    fields: [
      field("Which numbers trip the guard?", ["6.0 or lower, 10.0 or higher", "Below 6.0 or above 10.0", "Above 10.0 only"], 1,
        "Keep both ends of the window. At either endpoint equality still passes. Ignoring the low side misses a 5.9 reading."),
      field("How does Bad quality enter the guard?", ["It can trip by itself", "Ignore quality", "Require a number fault as well"], 0,
        "The number can stay at 7.9 while its quality changes. Requiring both problems also misses a high reading with Good quality."),
      field("When does the finish test pass?", ["Level at the heel or lower", "Low enough or guard clear", "Low enough and guard clear"], 2,
        "A low level and a trip can occur together. The finish test must stay false during the trip. Using OR also finishes early at a high level with a clear guard."),
    ],
    expressions([range, quality, finish]) {
      const numeric = ["(" + ph + " <= 6.0) OR (" + ph + " >= 10.0)",
        "(" + ph + " < 6.0) OR (" + ph + " > 10.0)", "(" + ph + " > 10.0)"][range];
      const trip = [numeric + " OR (" + bad + ")", numeric, "(" + numeric + ") AND (" + bad + ")"][quality];
      const exit = [heel, "(" + heel + ") OR (" + clear + ")", "(" + heel + ") AND (" + clear + ")"][finish];
      return [["Condition expression · CND3", trip], ["Discharge transition · T9900", exit]];
    },
    columns: ["Number outside", "Guard · CND3", "Finish · T9900", "Decision", "P02 / XV05 requests"],
    evaluate([range, quality, finish], { ph, bad, level }) {
      const outside = [ph <= 6 || ph >= 10, ph < 6 || ph > 10, ph > 10][range];
      const trip = [outside || bad, outside, outside && bad][quality];
      const low = level <= 20;
      const end = [low, low || !trip, low && !trip][finish];
      const result = trip ? (end ? "Conflicting tests" : "HOLD · H4000") : end ? "Finish" : "Continue";
      return [bit(outside), bit(trip), bit(end), result,
        trip && end ? "Unresolved" : trip || end ? "STOP / RECIRC" : "RUN / DRAIN"];
    },
    runs: [
      run("Normal finish", [
        outlet(7.9, false, 24, "The guard is clear. There is still more than the heel in the tank."),
        outlet(10, false, 22, "Exactly 10.0 is inside this example’s window. The high comparison stays false."),
        outlet(6, false, 20, "Exactly 6.0 is also inside. This time the level allows a normal finish."),
      ]),
      run("Lost quality", [
        outlet(7.9, false, 47, "Start with a trustworthy number above the heel."),
        outlet(7.9, true, 46, "The number did not move. Quality alone explains the interruption."),
      ]),
      run("High outlet", [
        outlet(8, false, 37, "The first sample has a clear guard."),
        outlet(10.8, false, 36, "The high comparison alone trips. The same hold branch can have different causes."),
      ]),
      run("Low at the heel", [
        outlet(6, false, 21, "At exactly 6.0 the low comparison stays false."),
        outlet(5.9, false, 20, "The level has reached the heel, but the guard trips. A finish indication here would conflict with HOLD."),
      ]),
    ],
    experiment: {
      task: "A different build ignores probe quality. Choose readings that make it continue when the correct build holds.",
      inputs: [["Outlet pH", [10.8, 10, 7.9, 6, 5.9]], ["Quality", ["Good", "Bad"]], ["Tank level (%)", [20, 46]]],
      sample: ([ph, status, level]) => ({ ph, bad: status === "Bad", level }),
      change: [1, 1], output: 3, expected: "Continue",
      hint: "A number fault trips both versions. At the heel, the faulty build can finish instead of continuing. Isolate the quality test above the heel.",
      lesson: "Only quality differs from a normal drain. A test with an out-of-range number would have hidden the missing quality check.",
    },
    transfer: {
      question: "At 19% left, the outlet shows 8.0 pH with Bad quality. What separates this stop from a normal finish?",
      options: ["The level is below 20%, so it finished.", "The guard trips on quality and blocks the finish test.", "The stopped pump proves a fault."],
      key: 1, why: ["The level test passes in isolation. Check the other half of the exit.", "Even with 19% left, Bad status makes the guard true. The exit needs a clear guard.", "The pump also stops at a normal finish. Read the guard and level together."],
    },
  };

  const valve = "'//CM_FEED_XV/PV.CV' = 'vlvnc-pv:CLOSED'";
  const quality = "'//CM_FEED_XV/PV.ST' >= GOOD";
  const shut = "'^/VALVE_SHUT_OK.CV' = TRUE";
  const time = "'S20_TRIM_CLOSE/TIME.CV' >= 5";
  function closure(seconds, closed, good, note) {
    return sample("S20 · " + seconds + " s · " + (closed ? "CLOSED" : "OPEN") + " · " + (good ? "Good" : "Bad"),
      { seconds, closed, good, done: false }, note);
  }
  const charge = {
    title: "Tank charge", tag: "EM_TANK_CHARGE", style: "Command-Driven", ch: 1,
    titleLine: "Can the phase call the charge finished?",
    goal: "A close request starts the wait. Require a trustworthy closed indication and five seconds in the close step before agitation. The phase must wait for the entire job to finish.",
    basis: "Chapters 0, 1 and 4. The CLOSE request and charge command stay present. After agitation the target returns to Idle, the completion result reads CHARGE and the close transition is inactive. The Bad feedback sample exercises the written quality test separately from the valve stroke lab.",
    map: [
      ["Request the job", "The equipment phase requests a charge in an action. Its transition waits for the equipment module to report completion.",
        "'//EM_TANK_CHARGE/A_COMMAND.CV' := 'em_charge:CHARGE';"],
      ["Ask for closure", "S20_TRIM_CLOSE requests closure early to allow for liquid still arriving. This valve only opens or closes. The child control module drives it and reads the position switches.",
        "'//CM_FEED_XV/CAS_SP.CV' := 'vlvnc-sp:CLOSE';"],
      ["Prove closure", "The condition reads the valve position and quality each scan. A diagram wire carries the condition output to the module’s closure flag.",
        "'//CM_FEED_XV/PV.CV'\n'//CM_FEED_XV/PV.ST'\n'//EM_TANK_CHARGE/CND4/OUT_D.CV'\n'//EM_TANK_CHARGE/VALVE_SHUT_OK.CV'"],
      ["Report the result", "The sequence still has to agitate. The active target identifies the job in progress. Only the completion parameter answers the phase’s question.",
        "'//EM_TANK_CHARGE/A_TARGET.CV'\n'//EM_TANK_CHARGE/A_PV.CV'"],
    ],
    guide: "ch1", lab: "1a2", labName: "1A2",
    navigate: "Open Lab 1A2. In Lab Runner use Do this step to reach S20. Compare the request and position. Advance until the agitator confirms. In Parameter View compare the target and completed command. Lab 0A4 isolates the valve stroke.",
    reading: "The condition compares the reported value with a named state. The diagram wire carries its result to VALVE_SHUT_OK. The close transition reads that flag and elapsed step time. The separate phase transition checks the job result. An equals sign compares values. The action on the map uses := to write.",
    fields: [
      field("What establishes closure?", ["A CLOSE request", "A CLOSED indication alone", "CLOSED with Good quality"], 2,
        "The write can succeed before the valve moves. A CLOSED value with Bad quality also fails the proof. Compare the two return fields."),
      field("What lets the close step end?", ["Closure proof and 5 seconds", "Closure proof alone", "5 seconds alone"], 0,
        "If the valve closes early, the settling time still matters. If it jams, an expired wait cannot supply the missing position."),
      field("Which phase test releases the next job?", ["The charge was requested", "The charge completed", "The target is charge"], 1,
        "The request and target can both say CHARGE during closure. Waiting on either would let the phase move on before agitation finishes."),
    ],
    expressions([proof, exit, phase]) {
      const check = ["'//CM_FEED_XV/CAS_SP.CV' = 'vlvnc-sp:CLOSE'", valve, "(" + valve + ") AND (" + quality + ")"][proof];
      const gate = ["(" + shut + ") AND (" + time + ")", shut, time][exit];
      const result = ["A_COMMAND", "A_PV", "A_TARGET"][phase];
      return [["Condition expression · CND4", check], ["Close step transition · T30_SHUT_OK", gate],
        ["Phase transition · wait for charge", "'//EM_TANK_CHARGE/" + result + ".CV' = 'em_charge:CHARGE'"]];
    },
    columns: ["Closure · CND4", "Close step exit", "Phase can advance"],
    evaluate([proof, exit, phase], { seconds, closed, good, done }) {
      const ok = [true, closed, closed && good][proof];
      const gate = [ok && seconds >= 5, ok, seconds >= 5][exit];
      return [bit(ok), done ? "Inactive" : bit(gate), bit([true, done, !done][phase])];
    },
    runs: [
      run("Normal closure", [
        closure(0, false, true, "The close request is present and the switch still reports OPEN. The phase is waiting."),
        closure(2, true, true, "The switch now confirms CLOSED. Three seconds of the settling wait remain."),
        closure(5, true, true, "Both transition tests pass. Agitation still lies between this step and job completion."),
        sample("After agitation · CLOSED · Good", { seconds: 0, closed: true, good: true, done: true },
          "The charge finished. Only now can the phase use the completed result."),
      ]),
      run("Jammed open", [
        closure(2, false, true, "The valve has a CLOSE request. It still reports OPEN."),
        closure(5, false, true, "Time is satisfied. The position blocks the transition and the charge remains incomplete."),
      ]),
      run("Lost feedback", [
        closure(4, true, true, "The valve reads CLOSED with Good quality just before the wait expires."),
        closure(5, true, false, "The last number still looks right. Losing quality removes the closure proof."),
      ]),
    ],
    experiment: {
      task: "A different close transition omits the settling time. Choose a scan where it would release too soon.",
      inputs: [["Seconds in S20", [5, 2, 6]], ["Position", ["OPEN", "CLOSED"]], ["Quality", ["Good", "Bad"]]],
      sample: ([seconds, valve, quality]) => ({ seconds, closed: valve === "CLOSED", good: quality === "Good", done: false }),
      change: [1, 1], output: 1, expected: "TRUE",
      hint: "The valve proof must already pass. Compare the two versions before five seconds have elapsed.",
      lesson: "Both versions see a reliable closed indication. Only the correct exit waits for the remaining settling time.",
    },
    transfer: {
      question: "Six seconds into S20, the valve reports CLOSED with Good quality. The agitator has no run confirmation yet. What can you claim?",
      options: ["The equipment phase can move on.", "The close step must wait for the agitator.", "The close step can exit. The phase still waits."],
      key: 2, why: ["The phase needs the completed job. Agitation is still outstanding.", "The next step handles agitation. The close transition checks position, quality and time.", "The closure test and wait both pass. The phase still needs the module’s completed charge indication."],
    },
  };

  function route(a, b, mode, note) {
    return sample("XV101 " + a + " · XV102 " + b + " · " + mode, { a, b, mode }, note);
  }
  const header = {
    title: "Tank A route", tag: "EM_XFER_HDR", style: "State-Driven", ch: 7,
    titleLine: "Is the route still confirmed?",
    goal: "Tank A needs its valve open and Tank B isolated. The second valve must still be under cascade control. Choose which return paths prove those three requirements on every scan.",
    basis: "Chapter 7, ROUTE_TANK_A column. XV103 stays closed. Other modes match. The pump follows the separate position check with immediate pump feedback. Only three of the eight table rows are editable.",
    map: [
      ["Choose a route", "A phase requests the Tank A route. The equipment module selects a column of the state table.",
        "'//EM_XFER_HDR/A_COMMAND.CV' := 'em_hdr:ROUTE_TANK_A';"],
      ["Write the cells", "The table writes requests to the child modules. These are bare paths and cell values in Items × States. Each readback must describe the same piece of equipment.",
        "CM_HDR_XV101/CAS_SP.CV    = OPEN\nCM_HDR_XV102/MODE.TARGET  = Cascade/\nCM_HDR_XV102/CAS_SP.CV    = CLOSE"],
      ["Prove the path", "Each scan, a condition checks the three valve positions. Its output enables a separate pump action. This action writes a request, while the pump returns its own state.",
        "'//EM_XFER_HDR/CND_PATH_OK/OUT_D.CV'\n'//CM_XFER_PMP/CAS_SP.CV' := 'mtr2-sp:START';"],
      ["Check again", "A phase waiting on the route sees confirmation only while all required rows agree. The position check alone cannot verify the mode.",
        "'//EM_XFER_HDR/A_PV.CV' = 'em_hdr:ROUTE_TANK_A'"],
    ],
    guide: "ch7", lab: "7e", labName: "7E",
    navigate: "Open Lab 7E. In Lab Runner use Do this step to inspect CND_PATH_OK, then ACT_PMP_GATE. Compare their jobs. Advance to the state table and read across a row from the write path to its readback. Lab 1C2 shows a mode change.",
    reading: "Read across each Items × States row. The write path receives the cell request. The readback path supplies the value to compare. This column takes the bare path without quotes, a // prefix or an assignment. Watch how a bad readback can agree with a request before the valve moves.",
    fields: [
      field("XV101_SP · Prove Tank A is open", ["CM_HDR_XV101/PV.CV", "CM_HDR_XV101/CAS_SP.CV", "CM_HDR_XV102/PV.CV"], 0,
        "A command can say OPEN during travel. Read the return from the Tank A valve itself. The B valve should be closed."),
      field("XV102_MODE · Prove B follows cascade", ["CM_HDR_XV102/MODE.TARGET", "CM_HDR_XV101/MODE.ACTUAL", "CM_HDR_XV102/MODE.ACTUAL"], 2,
        "Tank B can stay closed while its actual mode changes to AUTO. The target and Tank A’s mode can both remain Cascade."),
      field("XV102_SP · Prove Tank B is closed", ["CM_HDR_XV103/PV.CV", "CM_HDR_XV102/PV.CV", "CM_HDR_XV102/CAS_SP.CV"], 1,
        "The flush valve stays closed in this record. Its position and the close request both hide a stuck-open Tank B valve."),
    ],
    expressions(keys) {
      const rows = ["XV101_SP", "XV102_MODE", "XV102_SP"];
      return keys.map((key, i) => ["Items × States · " + rows[i] + " · Readback Path", this.fields[i].options[key]]);
    },
    columns: ["A position row", "B mode row", "B position row", "Pump request", "Route · A_PV"],
    evaluate([aRow, modeRow, bRow], { a, b, mode }) {
      const aMatch = [a === "OPEN", true, b === "OPEN"][aRow];
      const modeMatch = [true, true, mode === "CAS"][modeRow];
      const bMatch = [true, b === "CLOSED", true][bRow];
      const pump = a === "OPEN" && b === "CLOSED";
      return [match(aMatch), match(modeMatch), match(bMatch), pump ? "START" : "STOP",
        aMatch && modeMatch && bMatch && pump ? "ROUTE_TANK_A" : "Idle"];
    },
    runs: [
      run("Normal travel", [
        route("CLOSED", "CLOSED", "CAS", "The Tank A request already says OPEN. The position has not caught up, so the pump waits."),
        route("OPEN", "CLOSED", "CAS", "All rows agree, including pump feedback. The route now confirms."),
      ]),
      run("B opens", [
        route("OPEN", "CLOSED", "CAS", "The route begins aligned."),
        route("OPEN", "OPEN", "CAS", "The B valve reports OPEN despite the close request. The separate path check stops the pump. A wrong row can hide the valve mismatch even when the pump row still blocks confirmation."),
      ]),
      run("Mode changes", [
        route("OPEN", "CLOSED", "CAS", "The B valve is closed and accepts the cascade request."),
        route("OPEN", "CLOSED", "AUTO", "Only the mode changed. The position check still passes here, but the failed mode row removes route confirmation."),
      ]),
    ],
    experiment: {
      task: "A different table checks the requested mode on B. Expose a false Tank A confirmation while the other rows match.",
      inputs: [["Tank A valve", ["CLOSED", "OPEN"]], ["Tank B valve", ["CLOSED", "OPEN"]], ["B actual mode", ["CAS", "AUTO"]]],
      sample: ([a, b, mode]) => ({ a, b, mode }),
      change: [1, 0], output: 4, expected: "ROUTE_TANK_A",
      hint: "Get the route positions right first. Make the B valve’s actual mode disagree with the Cascade target.",
      lesson: "Matching positions let the pump request pass. The wrong table misses the mode change and claims the route still matches.",
    },
    transfer: {
      question: "The three valve positions still match. The pump request stays START. Tank B’s valve reports AUTO while its target remains Cascade. What should you see?",
      options: ["The mode row disagrees and the route loses confirmation.", "The completed route remains recorded forever.", "The position check must be false."],
      key: 0, why: ["A state table checks the mode row again. The independent position check can still pass.", "A route is checked continuously. Look at the mode row again.", "The position check reads the valves. Their positions did not change."],
    },
  };

  function replay(lesson, choices) {
    const solution = lesson.fields.map(field => field.key);
    return lesson.runs.map(test => test.scans.map(scan => {
      const expected = lesson.evaluate(solution, scan.inputs);
      const built = lesson.evaluate(choices, scan.inputs);
      return { ...scan, expected, built, fault: built.findIndex((value, i) => value !== expected[i]) };
    }));
  }
  return { lessons: { waste, charge, header }, replay };
})();
