const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const vm = require("node:vm");
const { test } = require("node:test");
const { pathToFileURL } = require("node:url");

const root = path.join(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const explorer = read("index.html");
const progress = read("src/assets/js/study-progress.js");
const cases = read("src/assets/js/prediction-cases.js");
const storage = new Map();
const api = vm.runInNewContext(progress + "\nStudyProgress", {
  localStorage: { getItem: key => storage.get(key) },
});

test("the coach counts actual checks, handles bad storage and targets the first gap", () => {
  storage.set("dv_ve_ws_checks_v65", "bad json");
  assert.equal(api.snapshot()[11].hits, 0);
  storage.set("dv_sg_read_v77", JSON.stringify({ 11: true }));
  storage.set("ve_dd_clinic_v73", JSON.stringify({ "11:0": 0, "11:1": 0 }));
  const checks = { "ws12:fake:0": true };
  for (const l of api.labList(11).slice(0, 2)) {
    for (let i = 0; i < l.count; i++) checks[l.ws + ":" + l.id + ":" + i] = true;
  }
  storage.set("dv_ve_ws_checks_v65", JSON.stringify(checks));
  const first = api.snapshot()[11];
  assert.equal(first.pillars, 0);
  assert.equal(first.next.href, "index.html?dd=11&view=clinic");
  assert.equal(first.hits, 6);
  assert.equal(first.total, 39);
  storage.set("ve_dd_clinic_v73", JSON.stringify({ "11:0": 1, "11:1": 1 }));
  const next = api.snapshot()[11];
  assert.equal(next.pillars, 1);
  assert.equal(next.next.href, "index.html?ws=ws12&lab=12a3");
});

test("every prediction has two readings, explanations and a working guide route", () => {
  const items = vm.runInNewContext(cases + "\npredictionCases");
  const book = read("DeltaV_Study_Guide.html");
  assert.equal(items.length, 19);
  assert.equal(new Set(items.map(item => item.lab)).size, items.length);
  assert.equal(new Set(items.map(item => item.ch)).size, 16);
  for (const item of items) {
    assert.equal(item.key.length, 2);
    assert.equal(item.trace.length, 2);
    assert.notEqual(item.change[1], item.change[2]);
    assert.ok(item.key.every(key => item.choices[key]));
    assert.ok(item.follow && item.answer && item.rule && item.trap && item.correction);
    const lab = api.labList(item.ch).find(lab => lab.id === item.lab);
    assert.ok(book.includes(lab.href.replace("&", "&amp;")), lab.href);
    assert.ok(book.includes('id="lab-' + lab.id + '"'));
  }
});

// Run the actual app in a clean desktop browser, including its script and stylesheet assets.
function browserTest(file, exercise, width = 1280) {
  const browser = [
    process.env.CHROME_PATH,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "/usr/bin/google-chrome", "/usr/bin/chromium",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ].find(value => value && fs.existsSync(value));
  assert.ok(browser, "Set CHROME_PATH to the local Chrome or Edge executable");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ve-predictions-"));
  try {
    const base = pathToFileURL(root + path.sep).href;
    const html = read(file).replace("<head>", '<head><base href="' + base + '">');
    const testPage = path.join(dir, file);
    const script = `<script>
      window.addEventListener('load', () => {
        try {
          (${exercise})(function check(value, label) { if (!value) throw Error(label) });
          document.body.textContent = "TEST_PASSED";
        } catch (error) {
          document.body.textContent = "TEST_FAILED " + error.stack;
        }
      });
    </script>`;
    fs.writeFileSync(testPage, html.replace("</body>", () => script + "</body>"));
    const result = spawnSync(browser, [
      "--headless=new", "--disable-gpu", "--no-first-run", "--disable-background-networking",
      "--user-data-dir=" + path.join(dir, "profile"), "--window-size=" + width + ",860",
      "--dump-dom", testPage,
    ], { encoding: "utf8", windowsHide: true, maxBuffer: 8000000, timeout: 60000 });
    if (result.error) throw result.error;
    assert.equal(result.status, 0, result.stderr.slice(-500));
    const output = result.stdout.split(/<body[^>]*>/).at(-1).slice(0, 600);
    assert.ok(output.includes("TEST_PASSED"), output);
  } finally {
    if (path.dirname(dir) === os.tmpdir() && path.basename(dir).startsWith("ve-predictions-")) {
      fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
    }
  }
}

function exercisePredictions(check) {
  const get = selector => document.querySelector(selector);
  const pick = (group, value) => get(`input[name="${group}"][value="${value}"]`).click();
  const submit = () => get("form").requestSubmit();
  const fits = () => document.documentElement.scrollWidth <= innerWidth;
  check(get("#title").textContent.includes("pH"), "Initial pair");
  pick("case0", 0);
  submit();
  check(get("#reason").hidden, "Missing second answer");
  pick("case1", 0);
  submit();
  get("#back").click();
  check(get("#reason").hidden && !get("#prediction").hidden, "Edit picks");
  submit();
  pick("why", "trap");
  submit();
  check(get(".miss") && get("#review").textContent === "Review (1)", "Missed pair");
  check(!get("#probe").hidden && get("#code").textContent.includes("/PV.ST"), "Probe trace");
  get("#review").click();
  check(get("#catalog").childElementCount === 1, "Filter");
  get("#all").click();
  function solve(item, guess) {
    check(fits(), "Overflow in " + item.title);
    const first = get("#readings strong").textContent === item.change[1] ? 0 : 1;
    pick("case0", item.key[first]);
    pick("case1", item.key[1 - first]);
    submit();
    check(!get("#reason").hidden && fits(), "Reason step " + item.lab);
    pick("why", "rule");
    if (guess) get("#guess").click();
    submit();
    check(!get("#result").hidden && !get(".miss"), "Incorrect grade " + item.lab);
    get("summary").click();
    check(get("#transfer").open && fits(), "Transfer " + item.lab);
    check(get("#lab").href.endsWith("&lab=" + item.lab), "Lab route " + item.lab);
  }
  solve(predictionCases.find(item => item.id === "probe"), true);
  check(get("#review").textContent === "Review (1)", "Guessed pair");
  get("#again").click();
  for (const item of predictionCases) {
    get('#catalog [data-lab="' + item.lab + '"]').click();
    solve(item, false);
  }
  check(get("#score").textContent === "19 / 19 clear" && get("#review").disabled, "All clear");
  check(!localStorage.getItem("dv_ve_ws_checks_v65"), "Practice must not award lab credit");
  get("#next").click();
  check(!get("form").hidden, "Next");
}

for (const width of [390, 1366]) {
  test("grade all pairs and review mistakes at width " + width, () => {
    browserTest("predict.html", exercisePredictions, width);
  });
}

test("coach matches all lab and clinic definitions, including reset and replay", () => {
  browserTest("index.html", check => {
    const defs = getWorkshopDefs(computeChargeDerived(), computeHeaderDerived(),
      computeTwoStageDerived(), computePidDerived(), computeCascadeDerived(),
      computePwNeutDerived(), computeSpltDerived(), computeDcSafeDerived(),
      computeLiveSafeDerived());
    const checks = {}, clinic = {}, read = {};
    for (let ch = 0; ch < 16; ch++) {
      const labs = StudyProgress.labList(ch);
      const expected = WS_ORDER.filter(k => wsKeyToChapter(k) === ch)
        .flatMap(ws => defs[ws].labs.map(l => [ws, l.id, l.checks.length]));
      const actual = labs.map(l => [l.ws, l.id, l.count]);
      check(JSON.stringify(expected) === JSON.stringify(actual), "Mismatch in chapter " + ch);
      read[ch] = true;
      CHAPTER_MASTERY_V73[ch].quiz.forEach((q, i) => { clinic[ch + ":" + i] = q.ans; });
      for (const l of labs) {
        for (let i = 0; i < l.count; i++) checks[l.ws + ":" + l.id + ":" + i] = true;
      }
    }
    localStorage.setItem("ve_dd_clinic_v73", JSON.stringify(clinic));
    localStorage.setItem("dv_sg_read_v77", JSON.stringify(read));
    localStorage.setItem(WS_STORAGE_KEY, JSON.stringify(checks));
    check(StudyProgress.snapshot().every(row => row.pillars === 2), "Clinic or workshops");
    activateWorkshop("ws0a", "0a1");
    document.querySelector("#btnOffline").click();
    check(StudyProgress.snapshot()[0].hits === 34, "Replay lost earned credit");
    document.querySelector("#btnWsResetProg").click();
    check(StudyProgress.snapshot()[0].hits === 23, "Reset should clear only ws0a");
    openMathCoachModalV77("coach");
    check(document.querySelectorAll(".mc-ch-card").length === 16, "Coach grid");
    document.querySelector("[data-mcjumpws]").click();
    check(state.activeLabId === "0a1", "Jump to first open lab");
    document.querySelector("#btnCloseLabRunner").click();
    applyDeepDivePreset("ch11_neutral_ok", 11);
    const select = document.querySelector("#pwProbeQuality");
    for (const [ph, status, trip] of [[6, "good", false], [10, "good", false],
      [10.8, "good", true], [5.8, "good", true], [8, "bad", true], [8, "good", false]]) {
      state.pwPh = ph;
      select.value = status;
      select.dispatchEvent(new Event("change", { bubbles: true }));
      const pw = computePwNeutDerived();
      check(pw.cnd3PhOut === trip && pw.p02Run !== trip, "pH " + ph + " " + status);
      check(trip ? pw.holdBranch === "H4000" && pw.activeCmd === "HOLD" &&
        pw.xv05Pos === "RECIRC" : pw.xv05Pos === "DRAIN", "Branch or diverter");
      check(document.querySelector(".cs-expr-tree").innerText.includes("OUT.ST"), "Third test");
    }
    state.pwProbeBad = true;
    applyPwCycleStage(6);
    check(!state.pwProbeBad, "Cycle preset leaked Bad status");
  });
});

test("Forge and the coach agree on all 130 drill assignments", () => {
  const coach = read("src/assets/js/study-progress.js");
  const exercise = function (check) {
    const drills = DECODE_DRILLS.concat(BUILD_DRILLS, DEBUG_DRILLS);
    check(drills.length === 130, "Expected 130 drills");
    const solved = {};
    for (const drill of drills) {
      const ch = inferDrillChapter(drill);
      solved[drill.id] = true;
      localStorage.setItem("deltav_expression_forge_v1", JSON.stringify({ solved }));
      const row = StudyProgress.snapshot()[ch];
      check(row.solved === drills.filter(d => solved[d.id] && inferDrillChapter(d) === ch).length,
        "Assignment for " + drill.id);
    }
    check(StudyProgress.snapshot().every(row => row.pillars === 1), "Unsolved chapter");
  };
  browserTest("ex.html", "function(check) {" + coach + "\n(" + exercise + ")(check)}");
});

test("the Study Guide suggests clinic, unfinished lab and drills in order", () => {
  browserTest("DeltaV_Study_Guide.html", check => {
    const target = () => document.querySelector(".sg-coach-next-btn").getAttribute("href");
    check(target() === "#ch0", "Read first");
    document.querySelector("[data-sgread]").click();
    check(target() === "index.html?dd=0&view=clinic", "Clinic after reading");
    localStorage.setItem("ve_dd_clinic_v73", '{"0:0":0,"0:1":1}');
    window.dispatchEvent(new Event("focus"));
    check(target() === "index.html?ws=ws0a&lab=0a1", "Lab after clinic");
    const checks = {};
    for (const lab of StudyProgress.labList(0)) {
      for (let i = 0; i < lab.count; i++) checks[lab.ws + ":" + lab.id + ":" + i] = true;
    }
    localStorage.setItem("dv_ve_ws_checks_v65", JSON.stringify(checks));
    window.dispatchEvent(new Event("storage"));
    check(target() === "ex.html?ch=0", "Drills after workshops");
  });
});
