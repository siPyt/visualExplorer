const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const browserTest = require("./browser.cjs");

const read = name => fs.readFileSync(path.join(__dirname, "..", name), "utf8");
const explorer = read("index.html");
const { lessons, replay } = vm.runInNewContext(read("src/assets/js/em-builds.js") + "\nEmBuilds");
const solution = { waste: [1, 0, 2], charge: [2, 0, 1], header: [0, 2, 1] };
const allScans = id => replay(lessons[id], solution[id]).flat();

test("only one build per module survives every scan and every failed build has an editable cause", () => {
  const guide = read("DeltaV_Study_Guide.html");
  for (const [id, lesson] of Object.entries(lessons)) {
    const passed = [];
    for (let n = 0; n < 27; n++) {
      const choices = [Math.floor(n / 9), Math.floor(n / 3) % 3, n % 3];
      const rows = replay(lesson, choices).flat();
      const failed = rows.filter(row => row.fault >= 0);
      if (!failed.length) passed.push(choices);
      for (const row of failed) {
        assert.ok(lesson.fields[row.fault]?.why, id + " explanation");
        assert.notEqual(choices[row.fault], solution[id][row.fault]);
      }
      for (const [, text] of lesson.expressions(choices)) assert.ok(text && !text.includes("undefined"));
    }
    assert.deepEqual(passed, [solution[id]]);
    assert.ok(guide.includes('id="' + lesson.guide + '"'));
    assert.ok(guide.includes('id="lab-' + lesson.lab + '"><strong>Lab ' + lesson.labName + " "));
    for (const [, text] of lesson.expressions(solution[id])) {
      assert.ok(explorer.includes(text), "Keep the reference expression or table path in sync with Visual Explorer · " + text);
    }
  }
});

test("guard, phase completion and route readbacks agree with the matching simulator examples", () => {
  // Run the same functions as Visual Explorer with isolated inputs for each record.
  const extract = name => {
    const start = explorer.indexOf("function " + name + "(");
    assert.ok(start > 0);
    return explorer.slice(start, explorer.indexOf("\n}", start) + 2);
  };
  const waste = vm.runInNewContext("(" + extract("evaluatePwNeut") + ")");
  const bit = flag => flag ? "TRUE" : "FALSE";
  for (const { inputs: s, expected } of allScans("waste")) {
    const p = waste({ pwCmd: "DISCHARGE", pwPh: s.ph, pwProbeBad: s.bad, pwTrtLvl: s.level });
    assert.deepEqual([...expected], [bit(!p.phInRange), bit(p.cnd3PhOut), bit(p.t9900Ok),
      p.activeCmd === "HOLD" ? "HOLD · " + p.holdBranch : p.t9900Ok ? "Finish" : "Continue",
      (p.p02Run ? "RUN" : "STOP") + " / " + p.xv05Pos]);
  }
  const state = { hdrCmdState: "ROUTE_TANK_A", ch7CmPrepMode: 0, hdrPress: 1, hdrPressLimit: 10 };
  const definitions = explorer.match(/const HDR_STATES = .*?;/)[0] + explorer.match(/const HDR_MASK = \{[\s\S]*?\n\};/)[0];
  const header = vm.runInNewContext(definitions + "\n(" + extract("computeHeaderDerived") + ")", { state });
  const match = flag => flag ? "Match" : "Mismatch";
  for (const { inputs: s, expected } of allScans("header")) {
    Object.assign(state, { hdrTraveling: s.a === "CLOSED", xv102StuckOpen: s.b === "OPEN", xv102Mode: s.mode });
    const h = header();
    assert.deepEqual([...expected], [match(h.xv101Match), match(state.xv102Mode === "CAS"), match(h.xv102Match), h.pmpCmd, h.aPv]);
  }
  const charge = vm.runInNewContext("(" + extract("computeChargeDerived") + ")", { state });
  for (const { inputs: s, expected } of allScans("charge")) {
    // The stroke simulator only models Good valve feedback. Check the extra written quality clause independently.
    if (!s.good) {
      assert.deepEqual([...expected], ["FALSE", "FALSE", "FALSE"]);
      continue;
    }
    Object.assign(state, { stepIdx: s.done ? 3 : 2, emState: s.done ? "COMPLETE" : "RUNNING",
      valveStuck: !s.closed, valveMode: "CAS", s20WaitTimer: s.seconds < 5, scaleSt: "GOOD" });
    const c = charge();
    assert.equal(c.aTarget, s.done ? "Idle" : "CHARGE");
    assert.deepEqual([...expected], [bit(c.valveShutOk), s.done ? "Inactive" : bit(c.t30Ok), bit(c.aPv === "CHARGE")]);
  }
});

for (const width of [390, 1366]) {
  test("build, repair, replay, design a test and resume all modules at " + width, () => {
    browserTest("build.html", check => {
      const get = id => document.getElementById(id);
      const click = id => get(id).click();
      const set = (select, index) => {
        select.selectedIndex = index;
        select.dispatchEvent(new Event("change", { bubbles: true }));
      };
      const choose = (id, index) => {
        history.replaceState(null, "", new URL("#" + id, location.href));
        window.dispatchEvent(new Event("hashchange"));
        check(get("modules").children[index].getAttribute("aria-current") === "page", "Module selection");
      };
      const sessions = [
        ["waste", [1, 0, 2], 1, [2, 1, 1], "12a5"],
        ["charge", [2, 0, 1], 2, [1, 1, 0], "1a2"],
        ["header", [0, 2, 1], 0, [1, 0, 1], "7e"],
      ];
      for (const [index, [id, choices, answer, inputs, lab]] of sessions.entries()) {
        choose(id, index);
        check(get("resources").firstChild.href.endsWith("lab=" + lab), "Direct lab " + id);
        check(!get("build").checkValidity(), "Starts blank");
        click("paths");
        check(get("map").querySelector("pre").offsetHeight, "Full paths visible");
        for (let i = 0; i < 3; i++) {
          click("broken");
          check(get("outputs").querySelector(".difference") && get("repair").textContent.includes("choice " + (i + 1)), "First mismatch " + id + i);
          get("runs").firstChild.click();
          click("forward");
          check(get("scan").value === "2", "Next scan");
          click("back");
          click("first");
          get("repair").querySelector("button").click();
          check(document.activeElement.id === "choice-" + i, "Return to failed choice");
        }
        choices.forEach((value, i) => set(get("choice-" + i), value + 1));
        check(get("first").hidden && get("explain").hidden, "Edits invalidate results");
        click("test");
        get("code").open = true;
        check(get("syntax").querySelector("pre") && get("verdict").className === "pass", "Correct build");
        click("explain");
        get("answers").children[(answer + 1) % 3].click();
        check(get("experiment").hidden && get("feedback").className === "miss", "Retry new example");
        get("answers").children[answer].click();
        check(!get("experiment").hidden, "Independent experiment");
        get("experiment").requestSubmit();
        check(get("next").hidden && get("comparison-result").className === "miss", "Matching outputs fail to expose fault");
        inputs.forEach((input, i) => set(get("experiment").elements[i], input));
        get("experiment").requestSubmit();
        check(!get("next").hidden && get("comparison-result").className === "pass", "Exposed " + id);
        check(document.documentElement.scrollWidth <= innerWidth, "Overflow " + id);
      }
      check(get("next").href.endsWith("lab=1c2"), "Three-module comparison");
      choose("waste", 0);
      check(get("verdict").className === "pass" && get("modules").querySelectorAll("small").length === 3, "Resume progress");
      const otherTab = JSON.parse(localStorage.getItem("ve_em_build_v1"));
      otherTab.header.choices = [0, 1, 2];
      localStorage.setItem("ve_em_build_v1", JSON.stringify(otherTab));
      click("reset");
      check(JSON.parse(localStorage.getItem("ve_em_build_v1")).header.choices.join() === "0,1,2", "Preserve builds from another tab");
      check(!get("build").checkValidity() && get("verdict").className === "", "Clear choices");
      check(localStorage.length === 1 && localStorage.getItem("ve_em_build_v1"), "Progress is independent");
      Storage.prototype.setItem = () => { throw Error("Blocked"); };
      click("broken");
      check(!get("storage").hidden && get("repair").children.length, "In-memory practice");
    }, width, "#waste");
  });
}
