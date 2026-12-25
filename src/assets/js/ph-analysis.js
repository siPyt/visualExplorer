// §11.9 laboratory. These are ideal solutions and local, synthetic response models.
// No connection to the teaching simulator's commands, learner scores or site systems.
(function (root) {
  "use strict";

  // All concentrations are in micromoles per litre. q is signed strong-ion excess
  // in microequivalents per litre. Only the monovalent pair HA / A− is modeled.
  function state(ph, total, pKa) {
    const h = 10 ** (6 - ph), oh = 10 ** (ph - 8);
    const fraction = 1 / (1 + 10 ** (pKa - ph));
    const water = Math.LN10 * (h + oh);
    const pair = Math.LN10 * total * fraction * (1 - fraction);
    return { ph, h, oh, fraction, q: oh - h + total * fraction, water, pair, beta: water + pair };
  }

  function invert(q, total, pKa) {
    let lo = 0, hi = 14;
    if (q < state(lo, total, pKa).q || q > state(hi, total, pKa).q) {
      throw new RangeError("Outside the teaching curve");
    }
    for (let n = 0; n < 56; n++) {
      const test = (lo + hi) / 2;
      if (state(test, total, pKa).q > q) hi = test;
      else lo = test;
    }
    return (lo + hi) / 2;
  }

  function pulse(ph, total, pKa, delta) {
    const start = state(ph, total, pKa);
    return { ...start, prediction: ph + delta / start.beta, final: invert(start.q + delta, total, pKa) };
  }

  // A local signed trim input, already on an active branch. Positive raises pH.
  // t in seconds, u in output points. t=0 is the instant of the open-loop step.
  const models = {
    vessel: { delay: 6, gain: 0.08, tau: 36, step: 5 },
    batch: { delay: 6, gain: 0.0015, tau: null, step: 5 }
  };
  function response(model, t) {
    const elapsed = Math.max(0, t - model.delay);
    const shape = model.tau ? 1 - Math.exp(-elapsed / model.tau) : elapsed;
    return 8 + model.gain * model.step * shape;
  }

  function identify(model) {
    // Ideal landmarks. The asymptote and onset come from the generated record.
    const onset = model.delay;
    if (model.tau) {
      const final = 8 + model.gain * model.step;
      const target = 8 + (final - 8) * (1 - Math.exp(-1));
      let t = onset;
      while (t < 180 && response(model, t) < target - 1e-10) t++;
      return { delay: onset, tau: t - onset, gain: (final - 8) / model.step, final, target };
    }
    const early = response(model, 26), late = response(model, 66);
    const slope = (late - early) / 40;
    return { delay: 26 - (early - 8) / slope, gain: slope / model.step, tau: null, early, late };
  }

  // SIMC PI for a first-order or integrating model with effective delay.
  function tune(fit, lambda) {
    const window = lambda + fit.delay;
    return {
      kc: (fit.tau || 1) / (fit.gain * window),
      ti: fit.tau ? Math.min(fit.tau, 4 * window) : 4 * window
    };
  }

  const nominal = { lambda: 12, multiplier: 1, extra: 0, weight: 1, td: 0, noise: false, event: "both" };
  function coefficients(model, options) {
    const c = { ...nominal, ...options };
    const { kc, ti } = tune(identify(model), c.lambda);
    const a = model.tau ? Math.exp(-1 / model.tau) : 1;
    const b = model.gain * c.multiplier * (model.tau ? 1 - a : 1);
    return { ...c, a, b, delay: model.delay + c.extra, kc, ti };
  }

  function simulate(c) {
    const samples = [];
    let y = 0, i = 0, slope = 0, last = 0, travel = 0, iae = 0, atLimit = 0;
    let peak = 0, loadPeak = 0, outside = false;
    for (let t = 0; t <= 240; t++) {
      const r = t >= 10 && c.event !== "load" ? 0.2 : 0;
      const load = t >= 110 && c.event !== "step" ? -2 : 0;
      const pv = y + (c.noise ? 0.015 * Math.sin(Math.PI * t / 2) : 0);
      const error = r - pv;
      if (t) slope += (pv - last - slope) / 3;
      const p = c.kc * (c.weight * r - pv);
      const d = -c.kc * c.td * slope;
      const raw = p + i + d, u = Math.max(-10, Math.min(10, raw));
      const held = (raw >= 10 && error > 0) || (raw <= -10 && error < 0);
      const di = held ? 0 : c.kc * error / c.ti;
      const row = { t, sp: 8 + r, ph: 8 + y, pv: 8 + pv, p, i, d, di, u, raw, load, held };
      samples.push(row);
      if (t) travel += Math.abs(u - samples[t - 1].u);
      if (t < 240) {
        iae += Math.abs(r - y);
        if (Math.abs(u) === 10) atLimit++;
      }
      if (t >= 10 && t < 110) peak = Math.max(peak, y - r);
      if (t >= 110) loadPeak = Math.max(loadPeak, Math.abs(r - y));
      if (Math.abs(y) > 0.6) outside = true;
      const past = samples[t - c.delay];
      row.arrival = past ? past.u + past.load : 0;
      y = c.a * y + c.b * row.arrival;
      last = pv;
      i += di;
    }
    return { samples, iae, travel, atLimit, peak, loadPeak, outside };
  }

  // z = exp(jw) for a one-second sample. C uses the stored integral BEFORE
  // this sample's update. P setpoint weighting is outside the feedback path.
  function frequency(c, w) {
    const cos = Math.cos(w), sin = Math.sin(w);
    const den = 1 + 4 / 9 - 4 * cos / 3;
    const dr = (5 / 9) * (1 - cos) / den, di = sin / (9 * den);
    const cr = c.kc * (1 - 0.5 / c.ti + c.td * dr);
    const ci = c.kc * (-0.5 / (c.ti * Math.tan(w / 2)) + c.td * di);
    const mag = c.b * Math.hypot(cr, ci) / Math.hypot(cos - c.a, sin);
    const phase = Math.atan2(ci, cr) - Math.atan2(sin, cos - c.a) - c.delay * w;
    return { mag, phase };
  }

  function margin(c) {
    // Interpolate all unity-gain crossings on the principal sampling interval.
    // A single phase-margin number would be misleading with multiple crossings.
    let left = 1e-6, high = frequency(c, left).mag >= 1;
    const roots = [];
    for (let j = 1; j <= 640; j++) {
      const right = 1e-6 * (Math.PI * 1e6) ** (j / 640);
      const next = frequency(c, right).mag >= 1;
      if (next !== high) {
        let lo = left, hi = right;
        for (let k = 0; k < 48; k++) {
          const mid = (lo + hi) / 2;
          if ((frequency(c, mid).mag >= 1) === high) lo = mid;
          else hi = mid;
        }
        roots.push((lo + hi) / 2);
      }
      left = right;
      high = next;
    }
    if (roots.length !== 1) return { crossings: roots.length };
    const wc = roots[0], phase = frequency(c, wc).phase;
    const pm = Math.PI + phase;
    return { crossings: 1, wc, phase, pm: pm * 180 / Math.PI, delayRoom: pm > 0 ? pm / wc : 0 };
  }

  const api = { state, invert, pulse, models, response, identify, tune, nominal, coefficients, simulate, frequency, margin };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.PhAnalysis = api;
})(globalThis);
