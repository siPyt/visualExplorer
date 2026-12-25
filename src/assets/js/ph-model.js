// Chapter 11.8. A deterministic classroom model, independent of any controller or I/O.
// One sample per second. x is a fictional signed inventory, with no dose or mass units.
(function (root) {
  "use strict";
  const end = 180;
  const target = 8;
  const defaults = {
    start: 9.6, gain: 14, reset: 0, rate: 0, delay: 5, ramp: 0,
    noise: 0, guard: true, notch: false
  };
  const clamp = n => Math.max(0, Math.min(100, n));
  const curve = x => 8 + 3 * Math.tanh(x / 3);
  const inventory = ph => 3 * Math.atanh((ph - 8) / 3);
  const sensitivity = ph => 1 - ((ph - 8) / 3) ** 2;

  function simulate(settings) {
    const c = { ...defaults, ...settings };
    const rows = [];
    let x = inventory(c.start);
    let probe = c.start;
    let integral = 0;
    let slope = 0;
    for (let t = 0; t <= end; t++) {
      // Ramp begins at the initial reading. A zero ramp selects an immediate step.
      const sp = c.ramp && t < c.ramp ? c.start + (target - c.start) * t / c.ramp : target;
      const tank = curve(x);
      const pv = probe + c.noise * Math.sin(t * Math.PI / 2);
      const error = sp - pv;
      const factor = c.notch && Math.abs(error) <= 1.2 ? 0.35 : 1;
      if (t) slope += ((pv - rows[t - 1].pv) - slope) / 3;
      const p = c.gain * factor * error;
      const d = -c.gain * c.rate * slope;
      const raw = 50 + p + integral + d;
      const out = clamp(raw);
      const acid = clamp((49 - out) * 100 / 49);
      const base = clamp((out - 51) * 100 / 49);
      const blocked = (raw >= 100 && error > 0) || (raw <= 0 && error < 0);
      const frozen = Boolean(c.reset && c.guard && blocked);
      const di = c.reset && !frozen ? p / c.reset : 0;
      const row = { t, sp, tank, pv, error, p, i: integral, d, di, raw, out, acid, base,
        factor, frozen, slope, sensitivity: sensitivity(tank) };
      rows.push(row);
      // The t-delay command acts during [t,t+1). The displayed PV lags the mixed tank.
      const past = rows[t - c.delay];
      row.arriving = past ? past.base - past.acid : 0;
      x += 0.22 * row.arriving / 100;
      probe += (curve(x) - probe) / 3;
      integral += di;
    }
    return rows;
  }

  function metrics(rows) {
    const direction = Math.sign(rows[0].tank - target);
    let peak = 0, peakAt = 0, settled = 0, travel = 0, limited = 0, crossing = null;
    for (const r of rows) {
      const past = direction * (target - r.tank);
      if (past > peak) { peak = past; peakAt = r.t; }
      if (direction && past >= 0 && crossing === null) crossing = r.t;
      if (Math.abs(r.tank - target) > 0.1) settled = r.t + 1;
      if (r.t) travel += Math.abs(r.out - rows[r.t - 1].out);
      if (r.t < rows.length - 1 && (r.out === 0 || r.out === 100)) limited++;
    }
    if (settled > rows.length - 1 - 15) settled = null;
    return { peak, peakAt, settled, travel, limited, crossing };
  }

  const api = { end, target, defaults, curve, inventory, sensitivity, simulate, metrics };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.PhModel = api;
})(globalThis);
