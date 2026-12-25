// Synthetic shift reports for §11.9. Each case deliberately withholds a signal.
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const reports = [
    {
      symptom: "TREAT is active. The working setpoint is 8.00. The tank reading remains high even though the controller requests more acid.",
      rows: [["Time","Probe pH","PID out","Acid request"],["0 s","9.20","35%","28.6%"],["20 s","9.21","26%","46.9%"],["40 s","9.22","16%","67.3%"]],
      ask: ["Compare the two setpoint limits.", "Compare requested opening, stem feedback and independent flow.", "Read the discharge command mask."],
      pick: 1,
      why: "A falling PID output already produces rising acid demand in this splitter. Trace the request through the final element.",
      evidence: "Reported travel follows the request at 29%, 47% and 67%. A separate, validated flow measurement remains near zero. Both demand paths are available.",
      options: ["A delivery problem after the command is supported. The exact cause remains open.", "The stem never moved.", "The controller action sign must be wrong."],
      key: 0,
      reasoning: "Movement alone cannot establish delivery. The flow evidence separates command response from reagent transport. It cannot isolate the supply, restriction or mechanical cause.",
      counter: "If the position stayed flat too, which part of the signal path would you examine next?",
      answer: "Compare the selected output, actuator command and actual travel before looking farther downstream."
    },
    {
      symptom: "An operator expects pH 8.00, but the treatment probe follows a much slower trajectory. The displayed PID target mode is RCAS.",
      rows: [["Time","Request","Probe pH","PID out"],["0 s","8.00","9.60","50%"],["30 s","8.00","8.93","47%"],["60 s","8.00","8.12","46%"]],
      ask: ["Check which HOLD branch ran yesterday.", "Calculate average acid demand.", "Compare actual mode, RCAS input and PID working setpoint."],
      pick: 2,
      why: "The controller responds to its working setpoint. A remote destination alone cannot establish the error seen by PID1.",
      evidence: "Actual mode remains RCAS. AI02RMP and the working SP both read 9.60, 8.80 and 8.00 at the three samples.",
      options: ["The measurement is frozen.", "The ramp explains the gap between destination and working SP.", "PID stayed in LO throughout."],
      key: 1,
      reasoning: "At 30 s the tracking error is 8.80 − 8.93 = −0.13 pH. Using the final request would invent an error of −0.93. A slow trend alone cannot establish weak gain.",
      counter: "If RCAS is requested but actual mode is LO, what could explain 50%?",
      answer: "Inspect the tracking request and tracked value. In the Chapter 11 example, a tracked 50% lands in the neutral band."
    },
    {
      symptom: "The pH reading jumps while the output moves in the opposite direction. An engineer proposes faster reset. First decide which signal is trustworthy.",
      rows: [["Time","Probe pH","SP","PID out"],["0 s","8.01","8.00","50%"],["5 s","8.48","8.00","42%"],["10 s","8.03","8.00","49%"]],
      ask: ["Compare independent, time-aligned readings of the same sample and their status.", "Check the value of the gain alone.", "Count the available commands."],
      pick: 0,
      why: "A single trace cannot separate an actual excursion from a measurement disagreement. Compare like locations and timestamps.",
      evidence: "Two independent same-sample checks stay between 8.00 and 8.03. The first input alone spikes to 8.48. All three report Good quality.",
      options: ["Good status proves that 8.48 was the true pH.", "The process gain doubled.", "There is measurement disagreement. Investigate the outlying channel."],
      key: 2,
      reasoning: "Status and numerical agreement are different evidence. Agreement of independent checks points toward the outlier. It does not identify the specific instrument failure.",
      counter: "Why would a discharge-line AI001 reading be a poor substitute for a same-sample check?",
      answer: "Location and transport time can change the material being compared. In this case the question concerns the treatment measurement."
    },
    {
      symptom: "Acid demand is still positive even after the measured pH falls below the working setpoint. The loop is automatic. Is the sign reversed?",
      rows: [["Time","Probe pH","SP","PID out"],["23 s","8.19","8.00","31.3%"],["24 s","7.98","8.00","36.6%"],["26 s","7.57","8.00","47.5%"]],
      ask: ["Inspect the current setpoint limit only.", "Inspect P, stored I and the command history over the mixing delay.", "Compare alarm priorities."],
      pick: 1,
      why: "The sign of the instantaneous error determines only part of a PI command. Look for past error and delayed delivery.",
      evidence: "At 24 s the simulator shows P = +0.44, I = −13.88, D = 0 and bias = 50.00. The correction now arriving came from 11 s.",
      options: ["P is reversed because acid demand remains positive.", "Stored I dominates P, and earlier requests are still arriving.", "Both valves must be open."],
      key: 1,
      reasoning: "The sum is 36.56%. This is below 49%, so the splitter still calls for acid. P has already changed sign. The 13-second delay explains the older correction in transit.",
      counter: "Does negative stored I by itself prove integral windup?",
      answer: "No. Check whether integration continued in a direction the actuator could no longer deliver. Normal integral memory can also persist after the error changes sign."
    },
    {
      symptom: "During TREAT the controller target still reads AUTO, but output remains fixed at 50%. A proposed retune assumes the PID lacks gain.",
      rows: [["Time","Probe pH","SP","PID out"],["0 s","9.40","8.00","50%"],["15 s","9.62","8.00","50%"],["30 s","9.80","8.00","50%"]],
      ask: ["Check the chemical buffer capacity alone.", "Compare the pH readings with a historical average.", "Trace MODE.ACTUAL, tracking and the cascading return path through SPLTR1."],
      pick: 2,
      why: "Check control authority. A requested mode alone cannot prove that the feedback algorithm currently owns the command.",
      evidence: "PID1 actual mode is IMan. TRK_IN_D is false. Both downstream AOs are in MAN. The splitter reports loss of downstream availability in the training diagram.",
      options: ["The controller lacks downstream authority in this example.", "LO is actively tracking 50%.", "The neutral band proves the pH is already at target."],
      key: 0,
      reasoning: "The downstream mode evidence and IMan explain the stationary command. A 50% splitter input describes demand in this exercise. It does not establish actual manual valve positions.",
      counter: "What observation would support a tracking explanation instead?",
      answer: "Look for LO with active tracking and a matching TRK_VAL. Confirm the actual mode and the source of the command together."
    }
  ];

  const completed = new Set();
  const select = $("fault-list");
  let index = 0, stage = 0, clean = true;
  const current = () => reports[index];
  reports.forEach((item, i) => select.add(new Option("Shift report " + (i+1), i)));
  function progress() {
    $("fault-progress").textContent = completed.size + " of " + reports.length +
      " reports solved on both decisions in this session. A clean retry counts.";
  }
  function present() {
    const r = current();
    $("decision").textContent = stage ? "2 · Which claim can you defend?" : "1 · Which check would distinguish the causes?";
    $("options").replaceChildren();
    $("explain").textContent = "";
    $("continue").hidden = true;
    const list = stage ? r.options : r.ask;
    const correct = stage ? r.key : r.pick;
    list.forEach((description, i) => {
      const button = document.createElement("button");
      button.textContent = description;
      button.onclick = () => {
        const match = i === correct;
        clean = clean && match;
        for (const btn of $("options").children) btn.disabled = true;
        button.dataset.result = match ? "pass" : "miss";
        $("options").children[correct].dataset.result = "pass";
        $("explain").textContent = (match ? "Supported. " : "Reconsider. " + list[correct] + " ") + (stage ? r.reasoning : r.why);
        $("continue").textContent = stage ? "Next report" : "Review evidence";
        $("continue").hidden = false;
        if (stage) {
          if (clean) completed.add(index);
          $("handover").hidden = false;
          $("handover").innerHTML = "<h3>Explain this at handover</h3><p>" + r.counter +
            "</p><details><summary>Check your answer</summary><p>" + r.answer + "</p></details>";
          progress();
        }
        $("continue").focus({preventScroll:true});
      };
      $("options").append(button);
    });
  }
  function load(i) {
    index = i;
    select.selectedIndex = i;
    stage = 0;
    clean = true;
    const r = current();
    $("report").textContent = "Shift report " + (i + 1) + " / " + reports.length;
    $("symptom").textContent = r.symptom;
    $("log").innerHTML = "<table>" + r.rows.map((row,n) => {
      const tag = n ? "td" : "th";
      return "<tr>" + row.map(s => "<"+tag+">"+s+"</"+tag+">").join("") + "</tr>";
    }).join("") + "</table>";
    $("evidence").hidden = $("handover").hidden = true;
    $("evidence").textContent = "";
    $("handover").replaceChildren();
    progress();
    present();
  }
  $("continue").onclick = () => {
    if (!stage) {
      stage = 1;
      $("evidence").textContent = current().evidence;
      $("evidence").hidden = false;
      present();
      $("evidence").scrollIntoView({ block: "nearest" });
    } else {
      load((index + 1) % reports.length);
      $("report").scrollIntoView({block:"nearest"});
    }
  };
  select.onchange = () => load(select.selectedIndex);
  $("retry").onclick = () => load(index);
  load(0);
})();
