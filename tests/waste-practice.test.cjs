const { test } = require("node:test");
const browserTest = require("./browser.cjs");

test("all 27 comparisons change one input, with one successful outcome and one supported reason", () => {
  browserTest("index.html", check => {
    // Explicit keys catch threshold changes independently of the lesson predicates.
    const expected = {
      idle: [["pwEqLvl", 50], ["pwTrtLvl", 79], ["pwEqLvl", 51]],
      transfer: [["pwEqLvl", 15], ["pwTrtLvl", 80], ["pwEqLvl", 14]],
      demand: [["pwPh", 7.1], ["pwPh", 9.6], ["pwPh", 8]],
      timeout: [["pwTreatRecovery", false], ["pwTreatRecovery", true], ["pwTreatRecovery", false]],
      band: [["pwPh", 8.7], ["pwPh", 7.3], ["pwPh", 8.5]],
      probe: [["pwProbeBad", false], ["pwPh", 10], ["pwPh", 6]],
      heel: [["pwTrtLvl", 20], ["pwTrtLvl", 19], ["pwTrtLvl", 20]],
      monitor: Array(3).fill(["pwSentinelTrip", false]),
      combined: [["pwPh", 8.1], ["pwPh", 6], ["pwPh", 10]],
    };
    check(WasteCases.ids.length === 9, "Topic count");
    for (const id of WasteCases.ids) {
      for (let v = 0; v < 3; v++) {
        const item = WasteCases.build(id, v, evaluatePwNeut);
        const { inputs, result } = item.original;
        check(!item.reached(result, inputs), id + " already meets goal");
        check(StudyProgress.labList(11).some(lab => lab.id === item.lab), id + " practice link");
        check(item.reasons.length === 3 && item.reasons.filter(r => r.correct).length === 1 &&
          item.example && item.recall, id + " reasons and worked example");
        const solutions = item.choices.filter(c => c.correct);
        const [field, value] = expected[id][v];
        check(solutions.length === 1 && solutions[0].inputs[field] === value, id + " variant " + v);
        for (const change of item.choices) {
          const changed = Object.keys(inputs).filter(k => inputs[k] !== change.inputs[k]);
          check(changed.length === 1, id + " single change");
          Object.assign(state, change.inputs);
          check(JSON.stringify(computePwNeutDerived()) === JSON.stringify(change.result),
            id + " equipment mismatch");
        }
      }
    }
  }, 1280, "?tour=waste");
});

test("review dates prioritize gaps, change readings on retry and give no extra credit for early repeats", () => {
  browserTest("index.html", check => {
    const { plan, day, restore, finish } = WasteCases;
    const today = day(new Date(2026, 11, 31, 23, 59));
    check(day(new Date(2027, 0, 1)) === today + 1, "Calendar rollover");
    const { log, round } = restore({ log: { idle: { due: null } }, round: [{}] });
    check(!log.idle && !round.length, "Invalid storage");
    const first = plan(log, today);
    first[1].hint = true;
    first[2].miss = true;
    for (const card of first) finish(log, card, today);
    check(log.idle.due === today + 1 && log.transfer.due === today && log.demand.level === 0, "First dates");
    const next = plan(log, today);
    check(next.map(c => c.id).join() === "transfer,demand,timeout" && next[0].attempt === 1, "Priorities");
    const repeat = () => plan(log, today, ["idle"])[0];
    finish(log, repeat(), today);
    check(log.idle.due === today + 1 && log.idle.level === 1, "Early repeat");
    finish(log, repeat(), today + 1);
    check(log.idle.due === today + 4 && log.idle.level === 2, "Spaced recall");
    finish(log, { ...repeat(), miss: true }, today + 2);
    check(log.idle.due === today + 2 && log.idle.level === 0, "Missed review");
  });
});

for (const width of [390, 1366]) {
  test("find the cause, explain, resume, retry and keep simulator credit separate at " + width, () => {
    browserTest("index.html", check => {
      const get = sel => document.querySelector(sel);
      const dialog = get("#waste-practice");
      const key = "ve_waste_cases_v1";
      const saved = () => StudyProgress.read(key);
      const click = (attr, value) => {
        const node = dialog.querySelector("[data-" + attr + "='" + value + "']");
        check(node, attr + " " + value + " missing");
        node.click();
      };
      const action = id => click("action", id);
      const reopen = () => {
        action("close");
        check(!dialog.open, "Close");
        get("#tour-practice").click();
      };
      const fits = () => {
        check(dialog.scrollWidth <= dialog.clientWidth && dialog.getBoundingClientRect().right <= innerWidth,
          "Dialog overflow at " + dialog.querySelector("h2").innerText);
      };
      const initial = JSON.stringify(state);
      check(dialog.open && get(".wp-map"), "Direct entry");
      action("hint");
      reopen();
      check(get(".wp-tip") && saved().round[0].hint, "Resume hint");
      click("pick", 1);
      check(get("[data-action=retry]") && get(".wp-change"), "Miss feedback");
      action("retry");
      click("pick", 0);
      reopen();
      check(get("[data-why]") && dialog.innerText.includes("50%"), "Resume comparison");
      click("why", 0);
      check(get(".wp-miss"), "Reason feedback");
      reopen();
      check(get(".wp-miss") && saved().log.idle.attempt === 1, "Resume feedback once");
      action("next");
      function solve() {
        const { round, position } = saved();
        const card = round[position];
        const item = WasteCases.build(card.id, card.attempt, evaluatePwNeut);
        fits();
        click("pick", item.choices.findIndex(c => c.correct));
        check(get(".wp-change") && get("[data-why]"), item.title + " compare");
        fits();
        click("why", item.reasons.findIndex(c => c.correct));
        check(!get(".wp-miss") && dialog.innerText.includes(item.recall), "Recall");
        check(get(".wp-task a").href.includes("lab=" + item.lab), "Remediation lab");
        fits();
        action("next");
      }
      solve();
      solve();
      check(dialog.innerText.includes("2 of 3") && get("[data-action=gaps]"), "Results");
      check(dialog.innerText.includes("3 of 9 topics practiced") && !get(".wp-review details").open,
        "Coverage and concealed explanation");
      get(".wp-review summary").click();
      check(dialog.innerText.includes("receiver is below 80%"), "Worked oral answer");
      action("gaps");
      check(saved().round.length === 1 && get(".wp-board").innerText.includes("62%"), "New readings");
      solve();
      check(!get("[data-action=gaps]"), "Successful retry");
      for (let i = 0; i < 2; i++) {
        action("new");
        solve();
        solve();
        solve();
      }
      check(Object.keys(saved().log).length === 9, "All topics");
      const tomorrow = saved();
      tomorrow.log.transfer.due = WasteCases.day();
      localStorage.setItem(key, JSON.stringify(tomorrow));
      reopen();
      check(saved().round[0].id === "transfer" && get("[data-pick]"), "Start due work on return");
      action("close");
      check(JSON.stringify(state) === initial && !Object.keys(earnedChecks()).length, "Simulator unchanged");
      check(!Object.keys(StudyProgress.read("ve_waste_tour_v1")).length, "Walkthrough scores unchanged");
    }, width, "?tour=waste&practice=1");
  });
}

test("Chapter 11 opens the cases and blocked storage preserves the current round in memory", () => {
  browserTest("DeltaV_Study_Guide.html", check => {
    check(document.querySelector("#ch11 + nav a[href='index.html?tour=waste&practice=1']"), "Chapter link");
  });
  browserTest("index.html", check => {
    Storage.prototype.setItem = () => { throw Error("No storage"); };
    const open = document.getElementById("tour-practice");
    open.click();
    const dialog = document.getElementById("waste-practice");
    dialog.querySelector("[data-action=hint]").click();
    dialog.close();
    open.click();
    check(dialog.innerText.includes("only available in this tab") && dialog.querySelector(".wp-tip"), "In memory");
  }, 390, "?tour=waste");
});
