const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const m = require("../src/assets/js/ph-model.js");
const close = (actual, expected, places = 2) => {
  assert.equal(Number(actual.toFixed(places)), expected);
};

test("9.6 pH reproduces the Chapter 11 splitter and delayed response", () => {
  const a = m.simulate(), b = m.simulate({ reset: 18 });
  assert.equal(a.length, 181);
  for (const run of [a, b]) {
    close(run[0].p, -22.4);
    close(run[0].out, 27.6);
    close(run[0].acid, 43.7, 1);
    assert.equal(run[0].base, 0);
    assert.equal(run[0].i, 0);
    for (const r of run.slice(0, 6)) close(r.tank, 9.6);
    close(run[6].tank, 9.53);
    close(run[6].pv, 9.58);
    assert.equal(run[5].arriving, -run[0].acid);
  }
  close(b[1].i, -1.24);
  close(b[1].out, 26.36);
  close(a[20].tank, 8.48);
  close(b[20].tank, 7.94);
  close(b[20].pv, 8.2);
  close(b[20].i, -18.83);
  assert.equal(m.metrics(a).crossing, null);
  assert.equal(m.metrics(b).crossing, 20);
});

test("the printed delay plot and worked crossing agree with both model traces", () => {
  const book = fs.readFileSync(path.join(__dirname, "../DeltaV_Study_Guide.html"), "utf8");
  const lesson = book.split("<!-- ADVANCED_PH_BEGIN -->")[1].split("<!-- ADVANCED_PH_END -->")[0];
  for (let i = 1; i <= 7; i++) assert.ok(lesson.includes('href="ph-control.html?lesson=' + i + '"'));
  const a = m.simulate({ gain: 26, reset: 48, delay: 1 });
  const b = m.simulate({ gain: 26, reset: 48, delay: 13 });
  const lines = [...lesson.matchAll(/<polyline [^>]*points="([^"]+)"/g)];
  for (const [index, [rows, key]] of [[a,"tank"], [b,"tank"], [b,"pv"]].entries()) {
    const values = lines[index][1].split(" ");
    assert.equal(values.length, 61);
    values.forEach((pair, t) => {
      const [x, y] = pair.split(",").map(Number);
      close(38 + t * 10.8, x, 1);
      close(40 + (10 - rows[t][key]) * 35, y, 1);
    });
  }
  assert.equal(m.metrics(a).settled, 78);
  assert.equal(m.metrics(b).settled, null);
  assert.equal(m.metrics(b).crossing, 23);
  close(b[23].tank, 7.79);
  close(b[23].pv, 8.19);
  close(b[23].out, 31.29);
  close(b[23].acid, 36.1, 1);
  assert.equal(b[23].arriving, -100);
  assert.ok(b[24].p > 0 && b[24].acid > 0 && b[24].i < 0);
});

test("limit pause preserves stored I, the ramp changes SP, and derivative uses measured slope", () => {
  const c = { start: 10.6, gain: 25, reset: 25, delay: 4 };
  const a = m.simulate({ ...c, guard: false }), b = m.simulate(c);
  assert.equal(a[10].out, 0);
  assert.equal(b[10].out, 0);
  close(a[10].i, -25.43);
  assert.equal(b[10].i, 0);
  assert.ok(b[10].frozen && !b[30].frozen);
  const ramp = m.simulate({ ramp: 60, rate: 4 });
  close(ramp[0].sp, 9.6);
  close(ramp[30].sp, 8.8);
  close(ramp[60].sp, 8);
  close(ramp[1].d, 0);
  const noisy = m.simulate({ reset: 60, noise: 0.08, rate: 4 });
  close(noisy[1].d, -1.49);
  close(m.metrics(noisy).travel, 515, 0);
  const gain = m.simulate({ gain: 21, reset: 50, delay: 8, notch: true });
  const first = gain.find(r => r.factor === 0.35);
  assert.ok(first.i < 0);
  assert.equal(first.i, gain[first.t - 1].i + gain[first.t - 1].di);
  assert.equal(first.di, 21 * 0.35 * first.error / 50);
});

test("no simultaneous demands or nonfinite readings at the slider extremes", () => {
  for (const start of [5.4, 8, 10.6]) {
    for (const delay of [0, 20]) {
      for (const reset of [0, 1, 120]) {
        const config = { start, delay, reset, gain: 40, noise: 0.2, rate: 8, guard: false };
        const rows = m.simulate(config);
        for (const r of rows) {
          for (const v of Object.values(r)) assert.ok(typeof v === "boolean" || Number.isFinite(v));
          for (const value of [r.acid, r.base, r.out]) assert.ok(value >= 0 && value <= 100);
          assert.equal(r.acid * r.base, 0);
          if (r.out >= 49 && r.out <= 51) assert.equal(r.acid + r.base, 0);
        }
      }
    }
  }
  close(m.sensitivity(10.6), 0.25);
  const steady = m.simulate({ start: 8 });
  assert.equal(m.metrics(steady).settled, 0);
  assert.ok(steady.every(r => r.out === 50 && r.pv === 8));
});
