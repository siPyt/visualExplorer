const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const api = require("../src/assets/js/practice-schedule.js");
const cases = require("../src/assets/js/pharma-cases.js");
const browserTest = require("./browser.cjs");

test("all 72 shift practice versions have a local lesson, explanation and answer", () => {
  assert.equal(api.skills.length,16);
  let count = 0;
  for (const family of api.skills) {
    const versions=new Set();
    for (let version=0; version<family.versions; version++) {
      const q=api.card({id:family.id,version});
      count++;
      const [file,hash]=q.link.split("#");
      const html=fs.readFileSync(path.join(__dirname,"..",file.split("?")[0]),"utf8");
      if (hash) assert.ok(html.includes('id="'+hash+'"'),q.link);
      assert.ok(q.hint && q.transfer && q.why && q.prompt && q.steps.length>=2);
      versions.add(JSON.stringify(q.givens));
      if (q.oral) assert.equal(q.steps.length,3);
      else {
        assert.ok(Number.isFinite(q.value));
        assert.ok(api.grade(q,Number(q.value.toFixed(q.digits))).correct,q.id);
        assert.ok(!api.grade(q,null).correct);
        assert.ok(!api.grade(q,q.value+1).correct);
      }
    }
    assert.equal(versions.size,family.versions);
  }
  assert.equal(count,72);
  const first=api.card({id:"command",version:0});
  assert.ok(api.grade(first,-22.4).reason.includes("bias"));
  assert.ok(api.grade(first,72.4).reason.includes("sign"));
  assert.ok(api.grade(first,27.6).correct);
});

test("misses, guesses and hints lead to new versions, with calendar spacing and no early promotion", () => {
  const start=api.day(new Date(2026,11,25,19,30));
  assert.equal(api.day(new Date(2026,11,26,1,5))-start,1);
  const session=api.restore(null);
  session.round=api.plan(session.log,start);
  const r=session.round;
  assert.deepEqual(r.cards.map(c=>c.id),["command","split","integral","delay","handover"]);
  for(let index=0;index<5;index++) {
    const q=api.card(r.cards[index]);
    r.hint=index===2;
    api.record(session,index===0||q.oral?null:q.value,index!==1,start);
    api.record(session,null,false,start); // duplicate submit
    assert.equal(session.log[q.id].attempts,1);
    assert.equal(session.log[q.id].due,start+(index>=3?1:0));
    r.index++;
  }
  assert.deepEqual(api.restore(JSON.parse(JSON.stringify(session))),session);
  const next=api.plan(session.log,start);
  assert.deepEqual(next.cards.slice(0,3),r.cards.slice(0,3).map(c=>({...c,version:1})));
  assert.equal(next.cards[3].id,"gain");
  assert.equal(next.cards[4].id,"authority");
  for(const [elapsed,expected] of [[0,1],[0,1],[1,4],[2,4],[4,11],[11,25],[25,55],[55,85]]) {
    session.round=api.plan(session.log,start+elapsed,["delay"]);
    const q=api.card(session.round.cards[0]);
    api.record(session,q.value,true,start+elapsed);
    assert.equal(session.log.delay.due,start+expected);
  }
  assert.equal(api.restore({round:{cards:[{id:"bad",version:0}]}}).round,null);
  assert.deepEqual(api.restore({log:{split:{due:1}}}).log,{});
});

test("six training packets pair a decision with evidence, a limited claim and an oral rubric", () => {
  assert.equal(cases.length,6);
  assert.equal(new Set(cases.map(c=>c.lot)).size,6);
  for (const c of cases) {
    assert.equal(c.checks.length,3);
    assert.ok(c.refs.length && c.answer && c.follow && c.handover && c.decision[c.key]);
    if (c.numeric === undefined) assert.ok(c.options[c.pick]);
    assert.ok(c.log.length>=3 && c.log.every(row=>row.length===3));
  }
  assert.equal(cases[0].numeric,5200-4800-350-42);
  assert.ok(cases[4].decision[cases[4].key].includes("four minutes"));
});

function shiftUI(check) {
  const get = id => document.getElementById(id);
  const state = () => JSON.parse(localStorage.getItem("ve_shift_practice_v1"));
  const fits = () => document.documentElement.scrollWidth <= document.documentElement.clientWidth;
  const enter = value => {
    get("answer").value = value;
    get("form").requestSubmit();
  };
  check(fits() && get("paper").childElementCount===2,"Initial practice layout");
  enter("abc");
  check(!get("error").hidden && get("feedback").hidden, "Bad number");
  enter("−22.4");
  check(get("diagnosis").textContent.includes("bias"),"Sign and diagnosis");
  get("next").click();
  get("guess").click();
  enter("43,7%");
  check(state().round.results[1].correct && !state().round.results[1].clear,"Guess");
  get("next").click();
  get("hint").click();
  check(!get("clue").hidden && state().round.hint,"Hint");
  enter("-1.24");
  get("next").click();
  get("teach").click();
  check(get("verdict").innerText.includes("10 s"),"Worked solution");
  get("next").click();
  check(!get("oral").hidden && fits(),"Oral exercise");
  get("timer").click();
  get("reveal").click();
  check(!get("scoreOral").hidden && get("next").hidden && state().round.revealed,"Self rating");
  get("covered").click();
  get("next").click();
  check(get("score").innerText.includes("1 of 5") && fits(),"Score");
  get("retry").click();
  check(state().round.cards.length===4 && state().round.cards.every(c=>c.version===1),"Fresh retry");
  for (const card of state().round.cards) {
    enter(String(PracticeSchedule.card(card).value));
    get("next").click();
  }
  check(get("retry").hidden && get("score").innerText.includes("4 of 4"),"Clean retry");
  get("newRound").click();
  check(state().round.cards[0].id==="gain" && !get("problem").hidden,"Next material");
  check(!localStorage.getItem("dv_ve_ws_checks_v65"),"Do not grant official credit");
}

function pharmaUI(check) {
  const get = id => document.getElementById(id);
  const fits = () => document.documentElement.scrollWidth <= document.documentElement.clientWidth;
  const grade = () => JSON.parse(localStorage.getItem("ve_packaging_review_v1"));
  const choose = index => get("options").children[index].click();
  check(get("paper").childElementCount===6 && fits(),"Casebook layout");
  function solve(c, correct) {
    check(get("found").hidden && get("title").textContent===c.title,"Initial record "+c.lot);
    if (c.numeric!==undefined) {
      get("number").value = correct ? c.numeric : 0;
      get("form").requestSubmit();
    } else choose(c.pick);
    check(get("found").hidden && !get("feedback").hidden,"Staged feedback");
    get("next").click();
    check(!get("found").hidden && fits(),"Supporting evidence "+c.lot);
    choose(c.key);
    get("next").click();
    check(!get("write").hidden && !get("draft").value && get("rubric").hidden,"Fresh handover");
    get("draft").value="draft must stay in this page";
    get("compare").click();
    check(get("draft").readOnly && !get("rubric").hidden && fits(),"Draft and checklist");
    get("checks").querySelectorAll("input").forEach(box=>box.click());
    get("finish").click();
    check(grade()[c.lot]===(correct?"clear":"review"),"Result "+c.lot);
    check(!JSON.stringify(localStorage).includes("draft must stay"), "Do not store handover");
  }
  solve(PharmaCases[0],false);
  get("review").click();
  for (const [index,c] of PharmaCases.entries()) {
    if (index) get("advance").click();
    solve(c,true);
  }
  check(get("review").disabled && get("count").innerText==="6 / 6 clear" && fits(),"Final review");
}

for (const width of [390,1366]) {
  test("retry a shift round with fresh values at "+width,()=>browserTest("practice.html",shiftUI,width));
  test("review all pharma packets, including a miss and an unsaved draft at "+width,
    ()=>browserTest("pharma.html",pharmaUI,width));
}
