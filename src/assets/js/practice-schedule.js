// Day numbers represent local calendar dates, independent of clock changes.
(function (root) {
  "use strict";
  const bank = typeof module === "object" && module.exports ? require("./practice-bank.js") : root.PracticeBank;
  const skills = Object.values(bank);
  const intervals = [1,3,7,14,30];
  const day = (d=new Date()) => Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()) / 86400000;
  const validId = id => typeof id === "string" && Object.hasOwn(bank,id);
  const validCard = c => c && validId(c.id) && Number.isInteger(c.version) &&
    c.version >= 0 && c.version < bank[c.id].versions;
  const card = c => bank[c.id].build(c.version);
  const seen = record => Number.isInteger(record?.attempts) && record.attempts > 0 &&
    Number.isInteger(record.due) && Number.isInteger(record.last) &&
    Number.isInteger(record.level) && record.level >= 0 && record.level <= intervals.length;

  function restore(raw) {
    const log = {};
    for (const {id} of skills) if (seen(raw?.log?.[id])) log[id] = raw.log[id];
    const r = raw?.round;
    const ok = Array.isArray(r?.cards) && r.cards.length >= 1 && r.cards.length <= 5 &&
      r.cards.every(validCard) && new Set(r.cards.map(c=>c.id)).size === r.cards.length &&
      Number.isInteger(r.index) && r.index >= 0 && r.index <= r.cards.length &&
      Array.isArray(r.results) && r.results.length >= r.index &&
      r.results.length <= Math.min(r.index+1,r.cards.length) &&
      r.results.every(item => item && typeof item.clear === "boolean" &&
        typeof item.correct === "boolean" && (item.value === null || Number.isFinite(item.value)));
    return {log, round:ok ? r : null};
  }

  function plan(log, today, retry = []) {
    // An overdue problem comes first, followed by fresh material. Only use an
    // early review to fill an otherwise short mixed set.
    function rank(skill) {
      const s = log[skill.id];
      return !s ? 1 : s.due <= today ? 0 : 2;
    }
    const byPriority = (a,b) => rank(a)-rank(b) ||
      (log[a.id]?.due || 0)-(log[b.id]?.due || 0) || (log[a.id]?.attempts || 0)-(log[b.id]?.attempts || 0);
    const ordered = skills.slice().sort(byPriority);
    const selected = retry.length ? retry.map(id=>bank[id]) :
      [...ordered.filter(s=>!s.oral).slice(0,4), ordered.find(s=>s.oral)];
    return {
      cards:selected.map(s=>({id:s.id,version:(log[s.id]?.attempts || 0) % s.versions})),
      retry: Boolean(retry.length), index:0, results:[], hint:false, revealed:false
    };
  }

  function grade(q, value) {
    if (value === null) return {correct:false,reason:"Study the worked example, then try the next version."};
    const near = n => Math.abs(n-value) <= 0.5 * 10 ** -q.digits + 1e-10;
    if (near(q.value)) return {correct:true,reason:"Your result matches the calculation."};
    const trap = q.traps.find(([n])=>near(n));
    return {correct:false, reason:trap ? trap[1] : "Check the sign, the units and the order of operations below."};
  }

  function record(session, value, sure, today) {
    const {log,round:r} = session;
    if (r.results.length !== r.index || r.index === r.cards.length) return;
    const q = card(r.cards[r.index]);
    const correct = q.oral ? Boolean(sure) : grade(q,value).correct;
    const clear = correct && sure && !r.hint;
    const old = log[q.id];
    let level = 0, due = today;
    if (clear) {
      if (old && old.due > today) {
        // Repeating a successful item early does not count as a spaced review.
        level = old.level;
        due = old.due;
      } else {
        level = Math.min(intervals.length, (old?.level || 0)+1);
        due = today + intervals[level-1];
      }
    }
    log[q.id] = {attempts:(old?.attempts || 0)+1,level,due,last:today};
    r.results.push({value,correct,clear,hint:!!r.hint});
  }

  const api = {skills,day,restore,plan,card,grade,record};
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.PracticeSchedule = api;
})(globalThis);
