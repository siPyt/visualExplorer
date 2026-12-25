const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const browserTest = require("./browser.cjs");
const { topics, line, sources } = require("../src/assets/js/pharma-topics.js");
const { key, counts, route, findNext } = require("../src/assets/js/pharma-study.js");
const groups = [...topics, line];
const root = path.join(__dirname, "..");

test("each pharma topic has a worked example, two checks and a matching Line 3 decision", () => {
  assert.deepEqual(topics.map(item => item.id),
    ["gmp", "validation", "part11", "isa88", "capa", "utilities", "change"]);
  assert.deepEqual(line.checks.map(check => check.topic), topics.map(item => item.id));
  assert.deepEqual(new Set(topics.flatMap(topic => topic.refs)), new Set(Object.keys(sources)));
  for (const [title, url] of Object.values(sources)) {
    assert.ok(title.length > 15);
    assert.equal(new URL(url).protocol, "https:");
  }
  const questions = new Set();
  for (const item of groups) {
    const [file] = item.related[0].split("?");
    assert.ok(fs.existsSync(path.join(root, file)));
    if (item !== line) {
      assert.equal(item.checks.length, 2);
      assert.equal(item.rows.length, 4);
      assert.ok(item.rows.every(row => row.length === 3 && row[2].length > 40));
    }
    for (const check of item.checks) {
      assert.equal(check.choices.length, 3);
      assert.ok(check.choices[check.correct]);
      assert.equal(new Set(check.choices.map(row => row[0])).size, 3);
      assert.ok(check.choices.every(([label, why]) => label && why.length > 28));
      questions.add(check.ask);
    }
  }
  assert.equal(questions.size, 21);
});

test("independent answer key, units, time alignment and sample size match the records", () => {
  const answers = groups.map(group => group.checks.map(c => "ABC"[c.correct]).join(""));
  assert.deepEqual(answers, ["BC", "AC", "CB", "BA", "CA", "BC", "AB", "CABCBAC"]);
  const answer = check => check.choices[check.correct][0];
  assert.equal(answer(topics[5].checks[0]), (6 * 100 - 570) + " kPa");
  assert.ok(answer(topics[4].checks[1]).includes(8 / 20 * 100 + "%"));
  assert.ok(answer(line.checks[4]).includes(3 / 12 * 100 + "%"));
  assert.match(line.rows[1][1], /540 kPa gauge at 08:09/);
  assert.match(line.rows[1][0], /08:15/);
  assert.equal(answer(line.checks[5]), "Unknown from these records");
});

test("resume, invalid links, unattempted work and cycling only through open misses", () => {
  const first = topics[0];
  const results = { "gmp.1": "clear", "gmp.2": "review", "line.7": "review" };
  assert.equal(key(line, 6), "line.7");
  assert.deepEqual(counts(first, results), { clear: 1, missed: 1 });
  assert.deepEqual(route(groups, results, "?topic=missing&check=NaN"), { group: first, index: 1 });
  assert.deepEqual(route(groups, results, "?topic=line&check=6"), { group: line, index: 5 });
  assert.deepEqual(route(groups, results, "?topic=change&check=3"), { group: topics[6], index: 0 });
  assert.deepEqual(findNext(groups, results, first, 1, true), { group: line, index: 6 });
  assert.deepEqual(findNext(groups, results, line, 6, true), { group: first, index: 1 });
  assert.deepEqual(findNext(groups, results, first, 1, false), { group: topics[1], index: 0 });
  for (const item of groups) {
    item.checks.forEach((_, i) => { results[key(item, i)] = "clear"; });
  }
  assert.equal(findNext(groups, results, line, 6, false), undefined);
  results["validation.2"] = "review";
  assert.deepEqual(findNext(groups, results, line, 6, false), { group: topics[1], index: 1 });
  assert.deepEqual(route(groups, results, ""), { group: topics[1], index: 1 });
});

function walkthrough(check) {
  const $ = id => document.getElementById(id);
  const click = id => $(id).click();
  const pick = i => $("options").children[i].click();
  const { topics, line } = PharmaStudy;
  const groups = [...topics, line];
  const storage = "ve_pharma_study_v1";
  const fits = () => document.documentElement.scrollWidth <= document.documentElement.clientWidth;
  check($("menu").children.length === 8 && fits(), "navigation and initial width");
  check($("paper").children.length === 12, "12 workbook sheets");
  let printed = "";
  for (const page of [...$("paper").children].slice(9)) printed += page.textContent;
  check($("review").disabled && $("total").textContent === "0 / 21", "new learner");
  pick(0);
  check(!$("review").disabled && $("retry").hidden === false, "miss enters review");
  click("review");
  check($("step").textContent.startsWith("Review"), "review mode");
  pick(1);
  check($("review").disabled && $("next").textContent === "Continue studying", "review resolved");
  click("next");
  check($("question").textContent === topics[0].checks[1].ask, "return to remaining work");
  groups.forEach((item, n) => {
    if (n % 2) {
      $("picker").value = item.id;
      $("picker").dispatchEvent(new Event("change"));
    } else {
      $("menu").children[n].click();
    }
    check($("title").textContent === item.title && $("picker").value === item.id, item.id);
    check($("official").hidden === !item.official, "label vendor material");
    check($("expand").hidden === (item === line), "case rows stay visible");
    if (item !== line) {
      click("expand");
      check($("evidence").querySelectorAll("[open]").length === 4, "open all");
      click("expand");
      check(!$("evidence").querySelector("[open]"), "collapse all");
    }
    $("sources").open = true;
    check($("reading").children.length >= 2 && fits(), "reading and layout " + item.id);
    item.checks.forEach((question, i) => {
      $("tabs").children[i].click();
      check($("question").textContent === question.ask, "question " + i);
      const order = [0, 1, 2].filter(x => x !== question.correct).concat(question.correct);
      for (const option of order) {
        pick(option);
        const right = option === question.correct;
        check($("why").textContent === question.choices[option][1] && fits(), "feedback");
        check($("retry").hidden === right && $("options").children[0].disabled, "grade lock");
        if (!right) click("retry");
      }
      check(printed.includes(question.choices[question.correct][1]), "matching printed rationale");
      if (item === line) check($("revisit").href.endsWith("?topic=" + question.topic), "remedy");
    });
  });
  check($("total").textContent === "21 / 21", "complete");
  check($("next").textContent === "Open batch review", "transition to prior exercises");
  const saved = JSON.parse(localStorage.getItem(storage));
  check(Object.keys(saved).length === 21 && Object.values(saved).every(v => v === "clear"),
    "only outcome flags stored");
  check(localStorage.getItem("ve_packaging_review_v1") === null, "old results independent");
}

for (const width of [390, 1366]) {
  test("exercise all 63 pharma choices, review misses and match print answers at " + width,
    () => browserTest("pharma-study.html", walkthrough, width));
}
