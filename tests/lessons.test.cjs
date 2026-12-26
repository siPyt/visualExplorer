const { test } = require("node:test");
const browserTest = require("./browser.cjs");

for (const width of [390, 1366]) {
  test("the guide pairs every instruction with a learning point at " + width, () => {
    browserTest("DeltaV_Study_Guide.html", check => {
      const get = id => document.getElementById(id);
      check(document.documentElement.scrollWidth <= innerWidth, "Page overflow");
      const labs = document.querySelectorAll("li[id^=lab-]");
      check(labs.length === 197 && document.querySelectorAll(".lab-learn").length === 830,
        "Lab count");
      for (const lab of labs) {
        const [question, ...notes] = labLessons[lab.id.slice(4)];
        check(lab.querySelector(".lab-question").textContent.includes(question), lab.id);
        const steps = [...lab.querySelectorAll(".lab-learn")];
        check(steps.length === notes.length &&
          steps.every((node, i) => node.textContent === notes[i]), lab.id + " steps");
      }
      const answer = document.querySelector(".answer-toggle");
      const body = get(answer.getAttribute("aria-controls"));
      check(!body.offsetHeight, "Concealed answer");
      answer.click();
      check(body.offsetHeight, "Worked answer");
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "/" }));
      const search = get("sgNavSearch");
      const find = term => {
        search.value = term;
        search.dispatchEvent(new Event("input"));
        return get("sgMatches").querySelector("a");
      };
      check(find("lab 11a2").hash === "#lab-12a2", "Display ID");
      check(find("no-flow transfer pump").hash === "#lab-12a2", "Goal text");
      check(find("H3000R"), "Branch search");
      check(!find("<img src=x>") && !get("sgMatches").querySelector("img"), "Literal search");
      find("");
      check(!get("sgRailList").hidden, "Clear search");
    }, width);
  });

  test("the waste walkthrough compares nine real simulator states at " + width, () => {
    browserTest("index.html", check => {
      const get = id => document.getElementById("tour-" + id);
      const pick = n => document.querySelector('[data-answer="' + n + '"]').click();
      check(!document.getElementById("wasteTour").hidden, "Walkthrough visible");
      check(document.documentElement.scrollWidth <= innerWidth, "Page overflow");
      check(get("labs").children.length === 13, "Practice links");
      const correct = [1, 0, 1, 0, 2, 1, 0, 1, 0];
      const verify = [
        pw => !pw.p01Run && !pw.p02Run && state.pwEqLvl === 65,
        pw => pw.t9900Ok && !pw.p01Run && state.pwEqLvl === 50,
        pw => !pw.p01Run && !pw.fal001Enab && pw.cnd1EqLow,
        pw => pw.baseDose > 0 && pw.acidDose === 0,
        pw => pw.holdBranch === "H3000R" && pw.activeCmd === "HOLD",
        pw => !pw.cnd2Stable && pw.phInRange,
        pw => state.pwProbeBad && pw.holdBranch === "H4000" && !pw.p02Run,
        pw => state.pwPh === 10 && !pw.cnd3PhOut && pw.p02Run,
        pw => state.pwTrtLvl === 20 && !pw.p02Run && pw.t9900Ok,
      ];
      for (const [stage, answer] of correct.entries()) {
        check(state.pwCycleStage === stage && !get("quiz").hidden, "Stage " + stage);
        pick((answer + 1) % 2);
        check(document.querySelector(".miss") && get("feedback"), "Wrong answer " + stage);
        get("again").click();
        pick(answer);
        check(!get("quiz").hidden && get("feedback").innerText.includes("Correct") &&
          verify[stage](computePwNeutDerived()), "Response " + stage);
        get("next").click();
      }
      check(get("more").open && get("count").textContent === "9 of 9 correct", "Results");
      check(!Object.keys(earnedChecks()).length, "Tour must not award workshop credit");
      document.getElementById("btnPwReset").click();
      check(get("quiz").hidden, "Manual change");
      get("again").click();
      check(!get("quiz").hidden, "Reset");
      get("close").click();
      check(document.getElementById("wasteTour").hidden, "Return to simulator");
    }, width, "?tour=waste");
  });
}

test("the shortcut exercises the real controls and rewinds one step in every lab", () => {
  browserTest("index.html", check => {
    const panel = document.getElementById("labRunnerBody");
    const run = () => panel.querySelector('[data-loadlab="run"]').click();
    check(Object.keys(labLessons).length === 197, "Missing lab questions");
    let actions = 0;
    for (let ch = 0; ch < 16; ch++) {
      for (const { id, ws } of StudyProgress.labList(ch)) {
        activateWorkshop(ws, id);
        const lesson = labLessons[id];
        check(panel.querySelector(".lr-question").textContent === lesson[0], id + " question");
        check(lesson.length === labRun.actions.length + 1, id + " lesson count");
        for (let i = 1; i < lesson.length; i++) {
          check(labRun.target && panel.querySelector('[data-loadlab="run"]'), id + " target " + i);
          run();
          check(!labRun.diverged, id + " unexpected deviation " + i);
          check(labRun.index === i && panel.querySelector(".lr-observation")
            .textContent.includes(lesson[i]), id + " action " + i);
          actions++;
        }
        check(!panel.querySelector(".lr-check.todo"), id + " checks");
        check(panel.querySelector(".lr-meaning").open, id + " explanation");
        panel.querySelector('[data-loadlab="back"]').click();
        check(labRun.index === lesson.length - 2, id + " rewind");
        run();
        check(!panel.querySelector(".lr-check.todo"), id + " repeat");
      }
    }
    check(actions === 830 && Object.keys(earnedChecks()).length === 536, "Credit mismatch");
    activateWorkshop("ws0a", "0a1");
    run();
    document.getElementById("btnStuck").click();
    check(labRun.diverged && state.valveStuck, "Extra control changed");
    panel.querySelector('[data-loadlab="restore"]').click();
    check(!labRun.diverged && !state.valveStuck && labRun.index === 1 && !state.online,
      "Restore the previous scenario");
  }, 1280, "", 180000);
});
