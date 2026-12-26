// Each experiment starts from the corresponding Chapter 11 snapshot. The comparison
// uses the same derived values as the P&ID, including on a retry or after free exploration.
(() => {
  "use strict";
  const panel = document.getElementById("wasteTour");
  const query = new URLSearchParams(location.search);
  if (query.get("tour") !== "waste") return;

  const cases = [
    {
      title: "OFF · Find the flow path",
      target: "PW_P01_XV01",
      intro: "Waste collects in the equalization tank on the left. P01 transfers it to the treatment tank. P02 circulates that tank or sends its liquid to the drain through XV05.",
      watch: "Both pumps are stopped. XV01 and XV05 point back to recirculation.",
      ask: "If the source level rises to 65% while the unit stays OFF, what happens?",
      choices: ["P01 starts filling the other tank", "Both pumps stay stopped"],
      key: 1, change: { pwEqLvl: 65 },
      why: "Level alone cannot start this transfer. OFF has no pump request. With P01 stopped, no flow is expected and its flow alarm is disabled.",
      lab: "12a1",
    },
    {
      title: "IDLE · Ready to fill?",
      target: "PW_TRT_TANK",
      intro: "Read both levels. The source needs at least 50% and the receiving tank needs to be below 80%. The saved example begins with 48% in the source and 20% in treatment.",
      watch: "Compare readiness with the actual P01 command.",
      ask: "The source reaches exactly 50%. What changes while the command stays IDLE?",
      choices: ["Ready to transfer, P01 still stopped", "P01 runs immediately"],
      key: 0, change: { pwEqLvl: 50 },
      why: "The start condition passes at equality. IDLE can finish. The separate TRANSFER command runs the pump. A true transition and a running motor are different observations.",
      lab: "12b2",
    },
    {
      title: "TRANSFER · Protect the source",
      target: "PW_P01_XV01",
      intro: "P01 moves waste through XV01. Follow LI001 on the source and LI002 on the receiving tank. The flow switch FAL001 matters while the pump runs.",
      watch: "The source starts at 62%. The receiving level is 54%.",
      ask: "What if the source drops to 15% before the other tank reaches 80%?",
      choices: ["Keep filling to 80%", "Stop P01 and remove the flow alarm enable"],
      key: 1, change: { pwEqLvl: 15 },
      why: "Either limit ends transfer. CND1 sees the source at its low stop. XV01 returns to recirculation and P01 stops. Compare 15% for stopping with 50% for starting.",
      lab: "12a2",
    },
    {
      title: "TREAT · Follow the pH loop",
      target: "PW_AIC002",
      intro: "P02 recirculates. AI02AVG supplies the measurement, AI02RMP supplies the changing target and AIC002 requests correction. At 10.4 pH the example calls for acid.",
      watch: "Look at both chemical demands. Near the target of 8, the middle of the splitter curve closes both sides.",
      ask: "If the measured pH falls to 7.0, which side gets the demand?",
      choices: ["Base", "Acid"],
      key: 0, change: { pwPh: 7 },
      why: "7 is below the target. Base raises pH. The 49–51% neutral band refers to controller output, a different scale from the pH reading. The treatment and discharge checks also use different limits.",
      lab: "13c1",
    },
    {
      title: "HOLD · Trace a timeout",
      target: "PW_SFC_ACTIVE",
      intro: "The 90-minute treatment timer has expired. HOLD_MONITOR sees the timeout. The interrupted initial treatment step S0100 selects H3000. P02 stops and tracking parks dosing.",
      watch: "The timer is the cause. The step that was running determines the branch.",
      ask: "If the same timeout interrupts treatment recovery S0100R, which branch is selected?",
      choices: ["H4000", "H3000", "H3000R"],
      key: 2, change: { pwTreatRecovery: true },
      why: "Recovery has its own paired branch, H3000R. H4000 belongs to interrupted discharge. A branch locates the interruption. Check the monitor to establish its cause.",
      lab: "12a3",
    },
    {
      title: "Recovery · Check the measurement",
      target: "PW_TRT_TANK",
      intro: "This later snapshot resumes treatment after the timeout case. The tank is at 8.0 pH. In this exercise the treatment band is 7.3 to 8.7. A completed target ramp alone cannot prove that the tank followed.",
      watch: "The simulator tests the band with the target ramp assumed complete.",
      ask: "At 8.8 pH, is this treatment band still satisfied?",
      choices: ["Yes, it is below 10", "No, it exceeds 8.7"],
      key: 1, change: { pwPh: 8.8 },
      why: "8.8 lies outside the treatment band even though it would pass the numerical discharge window. The timer retains time through a hold. This snapshot is a separate exercise, not a procedure for restarting equipment.",
      lab: "13c4",
    },
    {
      title: "DISCHARGE · Check signal quality",
      target: "PW_CND_BOX",
      intro: "P02 now pumps through XV05 to the drain. The discharge probe AI001 reads 7.9. CND3 checks the number and signal quality. The manual menu mask is separate from this automatic sequence.",
      watch: "Leave the displayed pH and both tank levels alone.",
      ask: "If only AI001 quality changes to Bad, what does the guard do?",
      choices: ["Trip to H4000 and recirculate", "Keep draining at 7.9"],
      key: 0, change: { pwProbeBad: true },
      why: "A plausible number can survive a signal failure. Bad quality alone makes the guard true. P02 stops and XV05 returns to recirculation. Read the status test in the Inspector.",
      lab: "12a4",
    },
    {
      title: "H4000 · Separate cause from response",
      target: "PW_CND_BOX",
      intro: "This time the probe is Good but reads 10.8. The high reading trips CND3. Compare the stopped pump and XV05 with the Bad-quality case.",
      watch: "Both incidents reach H4000. Compare the three tests in the discharge guard.",
      ask: "In a fresh discharge snapshot with Good quality and exactly 10.0 pH, is the guard true?",
      choices: ["Yes, 10.0 trips it", "No, the high test requires more than 10.0"],
      key: 1, change: { pwPh: 10 },
      why: "The numerical tests are below 6.0 or above 10.0. Equality passes here. This comparison evaluates two simulated snapshots. It does not establish permission to discharge or restart at a site.",
      lab: "12a5",
    },
    {
      title: "Finish · Account for the heel",
      target: "PW_P02_XV05",
      intro: "After correction and a later drain, 20% remains in treatment. This retained liquid is the heel. OFF records completion and releases equipment. The sequence does not aim for an empty vessel.",
      watch: "Check the level and discharge guard together. Test the last discharge evaluation before OFF.",
      ask: "With a good reading of 7.9 at exactly 20% level, what does P02 do in DISCHARGE?",
      choices: ["Stop at the heel", "Run until the level reaches zero"],
      key: 0, change: { pwCmd: "DISCHARGE" },
      why: "At 20% the low endpoint is reached and CND3 is clear. P02 stops. Explain how you would distinguish this normal stop from a timeout and a discharge fault using level, branch and probe quality.",
      lab: "12b4",
    },
  ];
  const key = "ve_waste_tour_v1";
  let results = StudyProgress.read(key);
  let localOnly = false;
  let index = Math.max(0, cases.findIndex((_, i) => results[i] !== "clear"));
  let answer;
  let before;
  const url = lab => StudyProgress.labList(11).find(row => row.id === lab).href;
  const label = id => document.getElementById("tour-" + id);

  panel.innerHTML = `
    <div class="tour-bar">
      <strong>Process waste</strong><span id="tour-count"></span>
      <button id="tour-close" aria-label="Close walkthrough">✕</button>
    </div>
    <select id="tour-stage" aria-label="Waste treatment stage"></select>
    <button id="tour-practice" aria-haspopup="dialog">Find the cause · 3 practice cases</button>
    <div id="tour-content"></div>
    <div class="tour-nav">
      <button id="tour-prev">Previous</button>
      <button id="tour-again">Reset stage</button>
      <button id="tour-next"></button>
    </div>
    <p id="tour-storage" role="status"></p>
    <details id="tour-more">
      <summary>All 13 waste labs and further practice</summary>
      <button id="tour-challenge" aria-haspopup="dialog">Find the cause with fresh readings</button>
      <div id="tour-labs"></div>
      <a href="predict.html?ch=11">Predict changes to this batch</a>
      <a href="ph-control.html?lesson=2">Compare mixing delays</a>
      <a href="ph-mastery.html">Work through pH and PID tuning</a>
      <a href="DeltaV_Study_Guide.html#study-11-predict">Explain the shift handover</a>
    </details>
    <a href="build.html#waste" target="_blank" rel="noopener">Build and test the discharge check</a>
    <a href="DeltaV_Study_Guide.html#study-11.4.2" target="_blank">Study Guide · Batch trace §11.4.2</a>
    <small>AI Mental Model · Offline training snapshots. Use your site’s approved procedures for real equipment.</small>`;

  for (const lab of StudyProgress.labList(11)) {
    const link = document.createElement("a");
    link.href = lab.href;
    link.textContent = lab.id.replace(/^1[23]/, "11").toUpperCase()
      + " · " + labLessons[lab.id][0];
    label("labs").append(link);
  }

  function progress() {
    const passed = cases.filter((_, i) => results[i] === "clear").length;
    label("count").textContent = passed + " of 9 correct";
    label("stage").replaceChildren(...cases.map((item, i) => {
      const mark = results[i] === "clear" ? "✓ " : results[i] === "review" ? "Retry · " : "";
      return new Option(mark + (i + 1) + ". " + item.title, i, false, i === index);
    }));
    label("prev").disabled = !index;
    label("next").textContent = index < cases.length - 1 ? "Next stage" :
      passed === cases.length ? "Practice labs" : "Review gaps";
  }

  function readings(pw) {
    const pump = running => running ? "Run" : "Stop";
    const values = {
      "Sequence": pw.pill,
      "Source · LI001": state.pwEqLvl + "%",
      "Treatment · LI002": state.pwTrtLvl + "%",
      "P01 · XV01": pump(pw.p01Run) + " · " + pw.xv01Pos,
      "P02 · XV05": pump(pw.p02Run) + " · " + pw.xv05Pos,
    };
    if (index === 1) values["Ready to transfer"] = pw.t9900Ok ? "Yes" : "No";
    if (index <= 2) values["FAL001 enabled"] = pw.fal001Enab ? "Yes" : "No";
    if (index >= 3 && index <= 5) {
      values["Tank pH"] = String(state.pwPh);
      values["Acid · Base"] = pw.acidDose + "% · " + pw.baseDose + "%";
      values["Treatment band"] = pw.cnd2Stable ? "Inside" : "Outside";
      values["TMR1"] = state.pwTmr1Trip ? "Expired" : "No timeout";
    }
    if (index >= 6) {
      values["Discharge pH"] = state.pwPh + (state.pwProbeBad ? " · Bad" : " · Good");
      values["Guard · CND3"] = pw.cnd3PhOut ? "Trip" : "Clear";
      values["Discharge exit"] = pw.activeCmd !== "DISCHARGE" ? "Inactive" :
        pw.t9900Ok ? "Ready" : "Waiting";
    }
    return values;
  }

  function refresh(pw) {
    if (panel.hidden) return;
    const values = readings(pw);
    label("values").innerHTML = Object.entries(values).map(([name, value]) => {
      const changed = before[name] !== value;
      return `<div class="${changed ? "changed" : ""}"><dt>${name}</dt>
        <dd>${changed ? "<s>" + before[name] + "</s> " : ""}${value}</dd></div>`;
    }).join("");
    const stage = PW_CYCLE_STAGES[index];
    const expected = {
      pwCmd: stage.cmd, pwPh: stage.ph, pwEqLvl: stage.eq, pwTrtLvl: stage.trt,
      pwTmr1Trip: stage.tmr, pwTreatRecovery: stage.rec, pwProbeBad: false,
      pwSentinelTrip: false, ...(answer === undefined ? {} : cases[index].change),
    };
    const changed = state.module !== "pwneut" ||
      Object.entries(expected).some(([name, value]) => state[name] !== value);
    label("changed").hidden = !changed;
    label("quiz").hidden = changed;
  }

  function display() {
    const item = cases[index];
    const done = answer !== undefined;
    const correct = answer === item.key;
    progress();
    label("content").innerHTML = `
      <p>${item.intro}</p>
      <dl id="tour-values"></dl>
      <section id="tour-changed" hidden>
        <p>You changed the example. Reset this stage to compare the original readings.</p>
      </section>
      <section id="tour-quiz">
        <p class="watch">${item.watch}</p>
        <h2>${item.ask}</h2>
        ${item.choices.map((choice, i) =>
          `<button data-answer="${i}" class="${!done ? "" : i === item.key ? "right" :
            i === answer ? "miss" : ""}" ${done ? "disabled" : ""}>${
            done && i === item.key ? "✓ " : done && i === answer ? "Your choice · " : ""}${choice}</button>`
        ).join("")}
        ${done ? `<div id="tour-feedback" tabindex="-1" role="status">
          <strong>${correct ? "Correct" : "Review this change"}</strong>
          <p>${item.why}</p>
          <a href="${url(item.lab)}" target="_blank">Practice this in Lab Runner</a>
          </div>` : ""}
      </section>`;
    refresh(computePwNeutDerived());
  }

  function load(stage, selected) {
    const item = cases[stage];
    index = stage;
    answer = selected;
    state.module = "pwneut";
    state.tab = "pw1";
    state.showLabRunner = false;
    state.showParamView = false;
    state.online = true;
    state.pwMask63Hazard = false;
    state.pwSelStep = "";
    state.pwExprSel = "cnd3";
    applyPwCycleStage(stage);
    before = readings(computePwNeutDerived());
    if (answer !== undefined) Object.assign(state, item.change);
    state.selectedId = item.target;
    state.notice = "";
    display();
    rebuildTabs();
    render();
    fitToView();
    document.getElementById("inspector").scrollTop = 0;
    if (answer === undefined) panel.scrollTop = 0;
    else label("feedback").focus();
  }

  label("stage").onchange = event => load(Number(event.target.value));
  label("challenge").onclick = () => label("practice").click();
  label("again").onclick = () => load(index);
  label("prev").onclick = () => load(index - 1);
  label("next").onclick = () => {
    if (index < cases.length - 1) return load(index + 1);
    const gap = cases.findIndex((_, i) => results[i] !== "clear");
    if (gap >= 0) return load(gap);
    label("more").open = true;
    label("more").scrollIntoView({ block: "nearest" });
  };
  panel.addEventListener("click", event => {
    const pick = event.target.closest("[data-answer]");
    if (!pick || answer !== undefined) return;
    const selected = Number(pick.dataset.answer);
    if (!localOnly) results = StudyProgress.read(key);
    results[index] = selected === cases[index].key ? "clear" : "review";
    try { localStorage.setItem(key, JSON.stringify(results)); }
    catch {
      localOnly = true;
      label("storage").textContent = "Results are available only in this tab.";
    }
    load(index, selected);
  });
  label("close").onclick = () => {
    panel.hidden = true;
    fitToView();
  };
  window.refreshWasteTour = refresh;
  panel.hidden = false;
  load(index);
})();
