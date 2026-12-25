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

test("the printed source and in-app lessons match across all 16 chapters", () => {
  const normalize = html => html.replace(/(<[^>]*>|\s)+/g, " ").trim();
  const guide = normalize(read("DeltaV_Study_Guide.html"));
  const embedded = name => JSON.parse(explorer.match(new RegExp(name + " = (.*);"))[1]);
  const lessons = embedded("CHAPTER_DEEP_DIVES");
  const practice = embedded("CHAPTER_MASTERY_V73");
  const examples = embedded("AUTOPSY_HTML_BY_CH_V74");
  const oral = embedded("ORAL_DISSECTION_HTML_V75");
  for (let ch = 0; ch < 16; ch++) {
    const { clinicHtml, deleteTestHtml, svgHtml, caption } = practice[ch];
    for (const section of [lessons[ch].openHtml, lessons[ch].deepHtml, clinicHtml,
      deleteTestHtml, svgHtml, caption, examples[ch], oral[ch]]) {
      assert.ok(guide.includes(normalize(section)), "Chapter " + ch + " " + section.slice(0, 65));
    }
  }
  assert.ok(!guide.includes("AI02AVG/OUT.CV&#x27; &lt; 6.0"));
  assert.ok(!guide.includes("TIME_DURATION = 23.001"));
  assert.ok(guide.includes("131 = 0b10000011"));
  for (const source of [guide, explorer, read("ex.html")]) {
    assert.ok(!/\bTIME_UNIT\b/.test(source), "Match the simulator's TIME_UNIT1 parameter");
  }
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
  check(!get("#probe").hidden && get("#code").textContent.includes("/AI1/OUT.ST") &&
    get("#parameter").textContent.includes("/AI1/OUT.ST"), "Inspector path");
  check(get("#pathNote").textContent.includes("AI001/PV.ST") && !get("#pathNote").hidden, "Worksheet path");
  check(get(".miss strong").textContent.includes("Bad") && get(".miss").textContent.includes("You chose") &&
    get(".miss").textContent.includes("H4000"), "Review missed reading and actual result");
  check(!get("#worksheet").hidden && get("#worksheet").hash === "#study-11-predict", "Handover");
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
    check(get("#pathNote").hidden === !item.pathNote, "Stale note " + item.lab);
    check(get("#phLab").hidden === (item.ch !== 11), "Chapter 11 trend link " + item.lab);
    check(get("#worked strong").textContent.includes(item.change[first + 1]), "Reading order " + item.lab);
    get("summary").click();
    check(get("#transfer").open && fits(), "Transfer " + item.lab);
    check(get("#lab").href.endsWith("&lab=" + item.lab), "Lab route " + item.lab);
    if (item.lab === "13c2" || item.lab === "16a3") {
      check(!get("#math").hidden && get("#math").search === "?math=split", "Split and flow");
    }
  }
  const probe = predictionCases.find(item => item.id === "probe");
  solve(probe, true);
  check(get("#review").textContent === "Review (1)", "Guessed pair");
  get('#catalog [data-lab="0a3"]').click();
  solve(predictionCases[0], true);
  get("#review").click();
  solve(predictionCases[0], false);
  check(get("#selector").value === "0a3" && get("#next").textContent === "Next review", "Review selection");
  get("#next").click();
  check(get("#selector").value === probe.lab, "Advance to outstanding review");
  solve(probe, true);
  check(get("#next").hidden, "Avoid duplicate retry");
  get("#all").click();
  check(!get("#next").hidden && get("#next").textContent === "Next case", "Leave review");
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
  test("compare all seven advanced pH runs and inspect the loop at width " + width, () => {
    browserTest("ph-control.html", exercisePh, width);
  });
  test("complete the pH engineering workbench and five diagnostic reports at width " + width, () => {
    browserTest("ph-mastery.html", exerciseMastery, width);
  });
}

function exerciseMastery(check) {
  const get = id => document.getElementById(id);
  const fits = () => document.documentElement.scrollWidth <= document.documentElement.clientWidth;
  const go = id => {
    location.hash = id;
    window.dispatchEvent(new Event("hashchange"));
    check(!get(id).hidden && fits(), "Layout " + id);
  };
  const change = (id, value, event = "input") => {
    get(id).value = value;
    get(id).dispatchEvent(new Event(event, { bubbles: true }));
  };
  check(get("chem-data").innerText.includes("6.978") && get("mix-result").innerText.includes("9.695"), "Chemistry");
  change("control-capacity", 20);
  check(get("transfer").innerText.includes("1.83"), "Capacity");
  get("opposite").click();
  check(get("chem-data").innerText.includes("8.300") && fits(), "Reverse");
  go("fit");
  for (const key of ["vessel","batch"]) {
    get("fit-" + key).click();
    change("kind", key, "change");
    change("gain-fit", 1);
    change("delay-fit", 6);
    if (key === "vessel") change("tau-fit", 36);
    get("estimates").requestSubmit();
    check(get("fit-result").innerText.includes("Divide"), "Feedback " + key);
    change("gain-fit", key === "batch" ? 0.0015 : 0.08);
    get("estimates").requestSubmit();
    check(get("fit-result").innerText.includes("match") && fits(), "Good identification " + key);
  }
  get("send-model").click();
  window.dispatchEvent(new Event("hashchange"));
  check(get("process").value === "batch" && get("tuning").innerText.includes("37.04"), "Carry fit");
  change("process", "vessel", "change");
  get("stress").click();
  check(get("scores").innerText.includes("17.94"), "Stress");
  get("slower").click();
  check(get("scores").innerText.includes("10.97") && get("stability").innerText.includes("45.8"), "Margin");
  get("weight-test").click();
  check([...get("scores").rows].every(row => row.cells[1].textContent === row.cells[2].textContent), "Load");
  get("d-test").click();
  check(get("scores").innerText.includes("220.2") && fits(), "Derivative travel");
  change("control-multiplier",3);
  change("control-extra",30);
  change("control-lambda",6);
  check(!get("limit-warning").hidden && fits(), "Warn on extrapolation");
  go("faults");
  const pick = n => get("options").children[n].click();
  pick(0);
  check(get("options").children[0].dataset.result === "miss", "Report feedback");
  get("retry").click();
  for (const [i,[first,second]] of [[1,0],[2,1],[0,2],[1,1],[2,0]].entries()) {
    check(get("fault-list").selectedIndex === i && get("evidence").hidden, "New report " + i);
    pick(first);
    get("continue").click();
    check(!get("evidence").hidden, "Reveal evidence");
    pick(second);
    check(!get("handover").hidden && get("fault-progress").innerText.startsWith((i+1)+" of") &&
      fits(), "Handover " + i);
    get("continue").click();
  }
}

function exercisePh(check) {
  const get = id => document.getElementById(id);
  const shown = id => get(id).textContent;
  const change = (id, value) => {
    const slider = get(id);
    slider.value = value;
    slider.dispatchEvent(new Event("input"));
    check(slider.isConnected, "Preserve slider " + id);
  };
  check(get("lesson").length === 7 && shown("values").includes("43.7%"), "First sample");
  for (let n = 1; n <= 7; n++) {
    check(get("lesson").value === String(n), "Select " + n);
    const sliders = [...document.querySelectorAll(".knobs input")];
    const settings = () => sliders.map(el => el.type === "checkbox" ? el.checked : el.value);
    const a = settings();
    get("b").click();
    check(settings().filter((v, i) => a[i] !== v).length === 1, "One change " + n);
    check(document.documentElement.scrollWidth <= innerWidth, "Page overflow " + n);
    check(get("phTrend").innerHTML.indexOf("NaN") < 0 && get("curve").querySelector("circle"), "Valid SVG");
    if (n === 2) {
      get("cross").click();
      check(get("time").value === "23" && shown("values").includes("7.79") &&
        shown("values").includes("8.19") && shown("effect").includes("10 s"), "Delayed correction");
    }
    if (n === 4) {
      change("time", 10);
      check(shown("effect").includes("paused"), "Integral limit pause");
    }
    if (n === 7) {
      change("time", 1);
      check(shown("terms").includes("-1.49"), "Measurement derivative");
    }
    const count = get("phTrend").querySelectorAll("polyline").length;
    get("overlay").click();
    check(get("phTrend").querySelectorAll("polyline").length === count - 1, "Hide reference");
    change("time", 34);
    change("gain", 7);
    check(shown("currentHead").includes("Edited"), "Edited run");
    get("resetRun").click();
    check(get("gain").value !== "7" && get("time").value === "34", "Restore at same sample");
    get("next").click();
  }
  check(get("lesson").value === "1" && get("time").value === "0", "Wrap to first experiment");
}

test("calculator sliders retain focus and match both plotted demands and flow totals", () => {
  browserTest("index.html", check => {
    const get = id => document.getElementById(id);
    function slider(id) {
      const input = get(id);
      input.focus();
      return value => {
        input.value = value;
        input.dispatchEvent(new Event("input", { bubbles: true }));
        check(get(id) === input && document.activeElement === input, "Interrupted drag " + id);
        check(input.valueAsNumber === value, "Slider step " + id);
      };
    }
    openMathCoachModalV77("signal");
    const ma = slider("mcSliderMa");
    for (const value of [4.0064, 8, 12, 20]) {
      ma(value);
      check(get("aiResult").textContent.includes(value.toFixed(4)), "Signal " + value);
    }
    const ao = slider("mcSliderAo");
    for (const value of [0, 30, 100]) {
      ao(value);
      check(get("aoResult").textContent.includes((100 - value).toFixed(1) + "%"), "AO " + value);
    }
    openMathCoachModalV77("splt");
    const split = slider("mcSliderSplt");
    for (const [value, acid, base] of [
      [0,100,0], [24.5,50,0], [27.6,43.7,0], [49,0,0],
      [50,0,0], [51,0,0], [75.5,0,50], [100,0,100],
    ]) {
      split(value);
      check(Math.abs(134 - get("mcAcidPoint").getAttribute("cy") - acid) < 0.05, "Acid " + value);
      check(Math.abs(131 - get("mcBasePoint").getAttribute("y") - base) < 0.05, "Base " + value);
      check(get("mcPlotTitle").textContent.includes("acid demand is " + acid.toFixed(1) +
        "% and base demand is " + base.toFixed(1) + "%"), "Plot description " + value);
      check(get("splitResult").textContent.includes("deadband") === (acid + base === 0), "Band " + value);
    }
    const totals = () => [...get("volumeResult").querySelectorAll("strong")]
      .filter(el => el.textContent.endsWith(" L")).map(el => el.textContent).join("/");
    check(totals() === "2.00 L/2.00 L", "Initial volume");
    get("mcChkSecBug").click();
    check(totals() === "120.00 L/2.00 L", "Time unit");
    const flow = slider("mcSliderLpm");
    flow(0);
    check(totals() === "0.00 L/0.00 L", "Stopped meter");
    flow(60);
    const duration = slider("mcSliderDt");
    duration(3.08);
    check(totals() === "184.80 L/3.08 L", "Fractional seconds");
    duration(60);
    check(totals() === "3600.00 L/60.00 L", "One minute");
  });
});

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
  });
});

test("Chapter 11 controls reproduce all nine stages and the four handover readings", () => {
  browserTest("index.html", check => {
    applyDeepDivePreset("ch11_neutral_ok", 11);
    for (let stage = 0; stage < 9; stage++) {
      applyPwCycleStage(stage);
      render();
      for (const id of ["pwPh", "pwEqLvl", "pwTrtLvl"]) {
        const input = document.getElementById(id + "Slider");
        const label = document.getElementById(id + "Lbl");
        check(input.valueAsNumber === state[id] && parseFloat(label.textContent) === state[id],
          "Rounding in " + id + " at stage " + (stage + 1));
      }
    }
    applyPwCycleStage(6);
    const select = document.querySelector("#pwProbeQuality");
    const slider = document.querySelector("#pwPhSlider");
    for (const [ph, status, trip] of [[8, "good", false], [8, "bad", true],
      [10, "good", false], [10.8, "good", true], [5.9, "good", true],
      [6, "good", false], [10.1, "good", true], [8, "good", false]]) {
      slider.value = ph;
      slider.dispatchEvent(new Event("input", { bubbles: true }));
      select.value = status;
      select.dispatchEvent(new Event("change", { bubbles: true }));
      const pw = computePwNeutDerived();
      check(state.pwPh === ph && state.pwProbeBad === (status === "bad"), "Applied " + ph + " " + status);
      check(pw.cnd3PhOut === trip && pw.p02Run !== trip, "pH " + ph + " " + status);
      check(trip ? pw.holdBranch === "H4000" && pw.activeCmd === "HOLD" &&
        pw.xv05Pos === "RECIRC" : pw.xv05Pos === "DRAIN", "Branch or diverter");
      check(document.querySelector(".cs-expr-tree").innerText.includes("AI001/AI1/OUT.ST"), "Third test");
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
    const guard = "('//3WT-0001-AI001/PV.CV' < 6.0) OR " +
      "('//3WT-0001-AI001/PV.CV' > 10.0) OR ('//3WT-0001-AI001/PV.ST' <= BAD)";
    for (const [ph, status, trip] of [[6, "GOOD", false], [10, "GOOD", false],
      [10.8, "GOOD", true], [5.8, "GOOD", true], [8, "BAD", true], [8, "GOOD", false]]) {
      app.tags["//3WT-0001-AI001/PV.CV"] = ph;
      app.tags["//3WT-0001-AI001/PV.ST"] = status;
      const result = evalSandboxExpression(guard);
      check(result.ok && result.overall === trip, "Forge guard " + ph + " " + status);
    }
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

test("all 96 presets load and Chapters 0 and 11 reproduce the worked examples", () => {
  browserTest("index.html", check => {
    let count = 0;
    for (const [ch, chapter] of CHAPTER_MASTERY_V73.entries()) {
      for (const [idx, scan] of chapter.scans.entries()) {
        applyDeepDivePreset(scan.preset, ch);
        count++;
        if (ch === 0 && [0, 3, 4].includes(idx)) {
          const modal = document.querySelector("#mathCoachModal");
          const status = [128, 0, 0, 131, 16][idx];
          check(modal.classList.contains("open"), "Signal bench");
          check(modal.innerText.includes(status + " (0x"), "Status " + status);
          check(mcStateV77.ma === (idx === 4 ? 0 : 8), "Current");
          if (idx === 3) check(modal.innerText.includes("3000.00 kg"), "Manual output");
          closeMathCoachModalV77();
        } else if (ch === 0) {
          const loop = computeChargeDerived();
          check(loop.wireMa === (idx === 5 ? 12 : 8), "Wire current");
          check(loop.feedCmdText === "OPEN", "Request");
          check(loop.valvePvText === (idx === 2 ? "CLOSED" : "OPEN"), "Valve confirmation");
          check(Number(document.querySelector("#wtSlider").value) === state.currentWt, "Slider");
        } else if (ch === 11) {
          const pw = computePwNeutDerived(), sp = computeSpltDerived();
          const results = [
            pw.p01Run && pw.oprMaskVal === 47,
            sp.pidActual === "RCAS" && sp.pidOut === 27.6 && sp.acidOut === 43.7,
            sp.pidActual === "LO" && sp.acidOut === 100 && sp.baseOut === 0,
            pw.activeCmd === "HOLD" && pw.holdBranch === "H4000" && state.pwPh === 10.8,
            sp.pidActual === "IMan" && state.spAcidMode === "MAN" && state.spBaseMode === "MAN",
            pw.activeCmd === "DISCHARGE" && pw.oprMaskVal === 47 && pw.p02Run,
          ];
          check(results[idx], scan.preset);
        }
      }
    }
    check(count === 96, "Preset count");
  });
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
