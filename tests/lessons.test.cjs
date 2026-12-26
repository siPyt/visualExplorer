const { test } = require("node:test");
const browserTest = require("./browser.cjs");

test("the nine printed examples match both tank levels in the walkthrough", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const assert = require("node:assert/strict");
  const read = name => fs.readFileSync(path.join(__dirname, "..", name), "utf8");
  const source = read("index.html").split("const PW_CYCLE_STAGES = [")[1].split("];")[0];
  const stages = [...source.matchAll(/eq: ([\d.]+), trt: ([\d.]+),/g)];
  const table = read("DeltaV_Study_Guide.html").split('<section class="batch-trace">')[1].split("</table>")[0];
  const rows = [...table.matchAll(/<td>([\d.]+)% \/ ([\d.]+)%<\/td>/g)];
  assert.equal(stages.length, 9);
  const values = matches => matches.map(match => match.slice(1, 3).map(Number));
  assert.deepEqual(values(rows), values(stages));
});

for (const width of [390, 1366]) {
  test("the guide pairs every instruction with a learning point at " + width, () => {
    browserTest("DeltaV_Study_Guide.html", check => {
      const get = id => document.getElementById(id);
      check(document.documentElement.scrollWidth <= innerWidth, "Page overflow");
      const links = [...document.querySelectorAll("a[href^='#']")];
      check(links.filter(link => link.hash && !get(link.hash.slice(1))).length === 0, "Guide links");
      const routes = [...get("master-toc").querySelectorAll("[data-running]")];
      check(routes.length === 22 && get("sgRailList").querySelector("[href='#app-d']"), "Complete index");
      const questions = get("study-0.2").nextElementSibling;
      check(questions.children.length === 6 && questions.contains(get("block-examples")),
        "The six questions include the function block examples");
      const examples = [...get("block-examples").tBodies[0].rows];
      const types = examples.map(row => row.cells[1].querySelector("code").textContent);
      const outputs = get("block-outputs").nextElementSibling.nextElementSibling;
      const outputTypes = [...outputs.tBodies[0].rows].map(row =>
        row.cells[0].querySelector("code").textContent);
      check(types.includes("AO") && types.join() === outputTypes.join(),
        "Introduce the same block types in the same order as the output comparison");
      check(examples.every((row, i) => row.cells[2].textContent === types[i] + "1"),
        "Pair each block type with its example name");
      for (const [chapter, row] of routes.slice(0, 16).entries()) {
        const goal = get("ch" + chapter).nextElementSibling.querySelector(".chapter-goal");
        const build = { 1: "charge", 4: "charge", 7: "header", 11: "waste" }[chapter];
        if (build) check(goal.parentNode.querySelector('a[href="build.html#' + build + '"]'), "Build link " + chapter);
        const page = row.querySelector("[data-page]").dataset.page;
        check(Number(page) > 0 && goal.textContent.includes(row.cells[1].textContent) &&
          goal.querySelector("a[href$='#page=" + page + "']"), "Chapter question and PDF " + chapter);
      }
      const answers = document.querySelectorAll(".self-test details");
      check(answers.length === 30, "Appendix B");
      for (const [i, answer] of answers.entries()) {
        const key = get("key-" + (i + 1));
        check(!answer.open && !key.offsetHeight, "Hide solution " + i);
        answer.querySelector("summary").click();
        check(answer.open && answer.lastElementChild.offsetHeight &&
          answer.lastElementChild.textContent.trim() === key.textContent.replace(/^\d+\.\s*/, ""), "Answer " + i);
        answer.open = false;
      }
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
      check(find("11.4.2 follow the nine").hash === "#study-11.4.2", "Batch search");
      check(find("Question 24").hash === "#check-24", "Question search");
      check(find("composite block").hash === "#composite-block",
        "Find the plain-language definition before the advanced composite examples");
      check(find("trim close").hash === "#trim-close" &&
        find("S20_TRIM_CLOSE").hash === "#trim-close",
        "Find the early closure example by job or step name");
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
      check(document.querySelector('#wasteTour a[href="build.html#waste"]'), "Build from the tour");
      const correct = [1, 0, 1, 0, 2, 1, 0, 1, 0];
      const verify = [
        pw => !pw.p01Run && !pw.p02Run && state.pwEqLvl === 65,
        pw => pw.t9900Ok && !pw.p01Run && state.pwEqLvl === 50,
        pw => !pw.p01Run && !pw.fal001Enab && pw.cnd1EqLow,
        pw => pw.baseDose > 0 && pw.acidDose === 0,
        pw => pw.holdBranch === "H3000R" && pw.activeCmd === "HOLD",
        pw => !pw.cnd2Stable && pw.phInRange,
        pw => state.pwProbeBad && pw.holdBranch === "H4000" && !pw.p02Run && !pw.t9900Ok,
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

test("the Inspector connects the seven examples and live cutoff to Chapter 0", () => {
  browserTest("index.html", check => {
    const get = id => document.getElementById(id);
    const select = id => get("viewport").querySelector('[data-id="' + id + '"]')
      .dispatchEvent(new MouseEvent("click", { bubbles: true }));
    const reading = hash => !get("inspGuide").hidden &&
      get("inspGuide").href.endsWith("DeltaV_Study_Guide.html#" + hash);
    get("btnSheetTeacher").click();
    get("sheetTeacherDock").querySelector('[data-ststop="3"]').click();
    check(state.selectedId === "S20_TRIM_CLOSE" && reading("trim-close") &&
      get("inspRole").textContent.includes("5 seconds"), "Explain the wait at S20");
    get("btnSheetTeacher").click();
    select("T20_PRECLOSE");
    check(reading("trim-close") && get("inspRole").textContent.includes("585.0 kg"), "Recipe cutoff");
    get("btnSource").click();
    select("T20_PRECLOSE");
    check(get("inspRole").textContent.includes("335.0 kg"), "Local target changes the cutoff");
    state.precloseLead = 10;
    render();
    check(get("inspRole").textContent.includes("340.0 kg"), "Allowance changes the cutoff");
    select("T30_SHUT_OK");
    check(reading("trim-close"), "Verify closure at T30");
    select("S0_IDLE");
    check(get("inspGuide").hidden, "Hide the previous reading on an unrelated step");
    for (const [tab, id] of [["p2", "CND1"], ["p2", "ACT1"], ["p3", "CALC1"], ["p4", "DC1_CUTAWAY"]]) {
      state.tab = tab;
      render();
      select(id);
      check(reading("block-examples"), id + " block type and name");
    }
    state.tab = "p3";
    render();
    get("btnExecBug").click();
    const nextScanRate = () => get("viewport").querySelector('[data-ch1act="scanrate"]')
      .dispatchEvent(new MouseEvent("click", { bubbles: true }));
    nextScanRate();
    check(reading("trim-close") && get("inspRole").textContent.includes("370.0 kg"),
      "The delay adds 20 kg to the local target and starting weight");
    nextScanRate();
    check(get("inspRole").textContent.includes("355.0 kg"), "A half-second delay adds 5 kg");
    activateWorkshop("ws0b", "0b2");
    for (const id of ["PID_AI1_BLK", "PID1_BLK", "PID_AO1_BLK"]) {
      get("labRunnerBody").querySelector('[data-loadlab="run"]').click();
      check(state.selectedId === id && reading("block-outputs"), id + " output comparison");
    }
  }, 1366, "?mod=charge&tab=p1");
});

test("opening the pump composite keeps the recorded cause separate from active faults", () => {
  browserTest("index.html", check => {
    const get = id => document.getElementById(id);
    const action = key => document.querySelector('[data-compaction="' + key + '"]')
      .dispatchEvent(new MouseEvent("click", { bubbles: true }));
    const verifyTrip = first => {
      check(get("viewport").textContent.includes("FIRST_OUT = " + first), "Diagram cause " + first);
      check(get("inspExpr").textContent.includes("FIRST_OUT = " + first + " | ILOCK_OK = 0") &&
        get("inspLive").textContent.includes("FIRST_OUT=" + first + " | OUT_INT=6"),
        "Inspector tracks both switches and the recorded cause " + first);
      check(get("inspGuide").hash === "#composite-block", "Composite definition");
    };
    verifyTrip(2);
    action("bfireset");
    action("bfiarm");
    action("bfitrip");
    verifyTrip(0);
    action("drill");
    verifyTrip(0);
    check(get("inspPipeTag").textContent.includes("COMPOSITE"), "Explain the parent block");
    action("drill");
    check(get("inspPipeTag").textContent.includes("BFI"), "Explain BFI1 inside the block");
    action("bfiarm");
    verifyTrip(0);
    action("bfireset");
    action("bfitrip");
    verifyTrip(2);
  }, 1366, "?mod=pid&tab=pid4&compdrill=1&bfitrip=1");
});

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
          if (id === "0a4" && i === 5) {
            const charge = computeChargeDerived();
            check(state.currentWt === 585 && charge.remainingWt === 15 &&
              state.stepIdx === 2 && charge.feedCmdText === "CLOSE",
              "The §0.4 trim close example agrees with Fill to Cutoff and Next Step");
          }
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
