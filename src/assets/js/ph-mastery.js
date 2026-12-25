(() => {
  "use strict";
  const m = PhAnalysis;
  const $ = id => document.getElementById(id);
  const f = (v, n = 2) => (Math.abs(v) < 0.5 * 10 ** -n ? 0 : v).toFixed(n);
  const seq = (length, map) => Array.from({ length }, (_, i) => map(i));
  const gold = "#ffcf79", mint = "#59e4c9", white = "#ecf6ff", lilac = "#ccadff";
  const metric = items => items.map(([name, value]) =>
    `<div><span>${name}</span><strong>${value}</strong></div>`).join("");
  const table = items => items.map(([name, a, b]) =>
    `<tr><th scope="row">${name}</th><td>${a}</td><td>${b}</td></tr>`).join("");
  const chemical = { ph: 8, capacity: 40, pka: 8, pulse: -1, ratio: 50 };
  const chem = { ...chemical };
  const cfg = { ...m.nominal };
  let record = "vessel";
  let active;
  const ranges = [];
  function range(parent, obj, key, title, min, max, step, unit = "") {
    const id = "control-" + key;
    const div = document.createElement("div");
    div.className = "range";
    div.innerHTML = `<div class="label"><label for="${id}">${title}</label><output for="${id}" id="${id}-read"></output></div>
      <input type="range" min="${min}" max="${max}" step="${step}" id="${id}">`;
    $(parent).append(div);
    $(id).oninput = () => { obj[key] = $(id).valueAsNumber; draw(); };
    ranges.push(() => {
      $(id).value = obj[key];
      $(id + "-read").textContent = obj[key] + unit;
    });
  }

  // The SVG stays mounted while dragging. All curves use the same scale per panel.
  function chart(id, { x, y, xticks, yticks, lines, cursor, points = [], vertical = [], axis = "", onSeek }) {
    const node = $(id), w = node.clientWidth, h = node.clientHeight;
    if (!w || !h) return;
    const left = w < 400 ? 43 : 52, right = w - 24, top = 15, bottom = h - (axis ? 43 : 26);
    const X = v => left + (right - left) * (v - x[0]) / (x[1] - x[0]);
    const Y = v => bottom - (bottom - top) * (v - y[0]) / (y[1] - y[0]);
    const text = (a,b,t,anchor="middle") =>
      `<text x="${a}" y="${b}" fill="#adc1d2" text-anchor="${anchor}">${t}</text>`;
    const parts = [];
    for (const tick of yticks) {
      const v = Number(tick);
      parts.push(`<path d="M${left} ${Y(v)}H${right}" stroke="#294058"/>`, text(left - 6, Y(v) + 4, tick, "end"));
    }
    for (const tick of xticks) {
      const [value, name] = Array.isArray(tick) ? tick : [tick, tick];
      parts.push(`<path d="M${X(value)} ${top}V${bottom}" stroke="#23394d"/>`, text(X(value), bottom + 17, name));
    }
    if (axis) parts.push(text((left+right)/2, h-4, axis));
    for (const v of vertical) {
      parts.push(`<path d="M${X(v)} ${top}V${bottom}" stroke="#aa91d8" stroke-dasharray="2 4"/>`);
    }
    for (const [pairs, color, dash = "none", width = 2] of lines) {
      const pts = pairs.map(([a,b]) => f(X(a), 1) + "," + f(Y(b), 1)).join(" ");
      parts.push(`<polyline points="${pts}" stroke="${color}" stroke-width="${width}" stroke-linejoin="round" stroke-dasharray="${dash}" fill="none"/>`);
    }
    if (cursor !== undefined) parts.push(`<path d="M${X(cursor)} ${top}V${bottom}" stroke="${white}" stroke-dasharray="4 3"/>`);
    for (const [a,b,color] of points) {
      parts.push(`<circle cx="${X(a)}" cy="${Y(b)}" r="4.8" fill="${color}" stroke="#081724" stroke-width="1.7"/>`);
    }
    node.setAttribute("viewBox", `0 0 ${w} ${h}`);
    node.innerHTML = parts.join("");
    if (onSeek) {
      const seek = ev => {
        const rel = (ev.clientX - node.getBoundingClientRect().left - left) / (right - left);
        $(onSeek).value = Math.round(x[0] + rel * (x[1] - x[0]));
        draw();
      };
      node.onpointerdown = ev => { node.setPointerCapture(ev.pointerId); seek(ev); };
      node.onpointermove = ev => { if (node.hasPointerCapture(ev.pointerId)) seek(ev); };
    }
  }

  range("chem-inputs", chem, "ph", "Initial pH", 6, 10, 0.1);
  range("chem-inputs", chem, "capacity", "Total buffer C", 0, 100, 5, " µmol/L");
  range("chem-inputs", chem, "pka", "Acid pKₐ", 6, 10, 0.1);
  range("chem-inputs", chem, "pulse", "Signed change Δq", -10, 10, 0.25, " µeq/L");
  range("mix-inputs", chem, "ratio", "pH 10 stream", 0, 100, 1, "%");
  $("balance-reset").onclick = () => { Object.assign(chem, chemical); draw(); };
  $("opposite").onclick = () => { chem.pulse *= -1; draw(); };
  $("at-pka").onclick = () => { chem.ph = chem.pka; draw(); };

  function balance() {
    const { ph, capacity, pka, pulse, ratio } = chem;
    const a = m.pulse(ph, 0, pka, pulse), b = m.pulse(ph, capacity, pka, pulse);
    const width = Math.max(2, Math.ceil(Math.abs(pulse) * 0.6) * 2);
    const curve = (q, c) => seq(161, i => {
      const delta = width * (i - 80) / 80;
      return [delta, m.invert(q + delta, c, pka)];
    });
    const first = curve(a.q, 0), second = curve(b.q, capacity);
    const span = Math.max(.05, Math.ceil(Math.max(...first.map(([,v]) => Math.abs(v - ph))) * 20) / 20);
    chart("equilibrium", {
      x: [-width,width], y: [ph-span,ph+span],
      xticks: [-width,-width/2,0,width/2,width], yticks: seq(5,i=>f(ph + (i-2)*span/2,2)),
      axis: "Change in charge   Δq (µeq/L)",
      lines: [[first,gold],[second,mint],[[[-width,ph],[width,ph]],white,"4 5",1]],
      cursor: pulse, points: [[pulse,a.final,gold],[pulse,b.final,mint]]
    });
    $("chem-data").innerHTML = table([
      ["Initial q · µeq/L", f(a.q), f(b.q)],
      ["Capacity β · µeq/L per pH",f(a.beta),f(b.beta)],
      ["Tangent estimate", f(a.prediction,3), f(b.prediction,3)],
      ["Equilibrium pH", f(a.final,3), f(b.final,3)],
      ["Actual change",f(a.final-ph,3),f(b.final-ph,3)]
    ]);
    $("beta-read").textContent = "At this starting point the buffered tank needs " + f(b.beta/a.beta) +
      " times as much charge for the same very small pH change. For a large change, follow the curve.";
    $("balance-proof").textContent = "The deprotonated fraction is " + f(b.fraction,4) +
      ". Water contributes " + f(b.water,3) + " and the acid pair contributes " + f(b.pair,3) +
      " to β. The new buffered q is " + f(b.q + pulse,3) + " µeq/L.";
    const low = m.state(6, 0, 8).q, high = m.state(10, 0, 8).q;
    const mixed = low + ratio / 100 * (high - low);
    $("mix-result").innerHTML = metric([["Mean of pH numbers",f(6 + 4*ratio/100)],
      ["Balance result",f(m.invert(mixed,0,8),3)]]);
    $("mix-proof").textContent = "Mix the conserved quantities first. " + (100-ratio) + "% of " +
      f(low,3) + " plus " + ratio + "% of " + f(high,3) + " gives " + f(mixed,3) + " µeq/L. Then solve for pH.";
    const nominalBeta = m.state(ph,40,pka).beta;
    $("transfer").textContent = "Relative to C = 40 at this same pH and pKₐ, the current local chemical sensitivity is " +
      f(nominalBeta/b.beta) + "×. The next record uses its own measured gain.";
  }

  function selectRecord(id) {
    record = id;
    $("estimates").reset();
    $("fit-solution").open = false;
    $("fit-result").textContent = "";
    $("kind").onchange();
    $("sample").value = record === "batch" ? 66 : 42;
    draw();
  }
  $("fit-batch").onclick = () => selectRecord("batch");
  $("fit-vessel").onclick = () => selectRecord("vessel");
  $("sample").oninput = draw;
  $("kind").onchange = () => {
    $("fit-result").textContent = "";
    const rate = $("kind").value === "batch";
    $("units").textContent = rate ? "Rate gain k′ · pH/(point·s)" : "Process gain K · pH/point";
    $("tau-box").hidden = $("tau-fit").disabled = rate;
  };
  $("estimates").oninput = () => { $("fit-result").textContent = ""; };
  $("kind").onchange();
  $("estimates").onsubmit = ev => {
    ev.preventDefault();
    const v = key => $(key + "-fit").valueAsNumber;
    const fit = m.identify(m.models[record]);
    const feedback = [];
    if ($("kind").value !== record) feedback.push("Revisit the trace shape. Does the late slope approach zero?");
    else {
      if (Math.abs(v("gain")/fit.gain - 1) > 0.02) feedback.push(record === "batch" ?
        "Divide the late slope by the five-point step." : "Divide the final pH change by the five-point step.");
      if (Math.abs(v("delay")-fit.delay) > 0.25) feedback.push("Find the time where the response leaves the baseline.");
      if (fit.tau && Math.abs(v("tau")-fit.tau) > 0.25) feedback.push("Subtract the delay from the 63.2% timestamp.");
    }
    $("fit-result").textContent = feedback.join(" ") || "Model and estimates match the record. Now test the fit against a changed process.";
  };
  $("send-model").onclick = () => {
    Object.assign(cfg, m.nominal);
    $("process").value = record;
    $("instant-time").value = 10;
    location.hash = "challenge";
  };

  function fitPanel() {
    const isBatch = record === "batch", model = m.models[record], fit = m.identify(model);
    const t = $("sample").valueAsNumber, ph = m.response(model,t);
    $("fit-vessel").setAttribute("aria-pressed", !isBatch);
    $("fit-batch").setAttribute("aria-pressed", isBatch);
    $("sample-read").value = t + " s · " + f(ph,4) + " pH";
    const marks = isBatch ? [6,26,66,120] : [6,42,78,180];
    chart("step-graph", {
      x:[0,180], y:[7.95,isBatch ? 9.4 : 8.45], xticks:[0,30,60,90,120,150,180],
      yticks: isBatch ? [8,8.3,8.6,8.9,9.2] : [8,8.1,8.2,8.3,8.4], axis:"Elapsed time (s)",
      lines:[[seq(181,i=>[i,m.response(model,i)]),mint]], vertical:marks, cursor:t,
      points:[[t,ph,gold]], onSeek:"sample"
    });
    if ($("landmarks").dataset.model !== record) {
      $("landmarks").dataset.model = record;
      $("landmarks").replaceChildren();
      for (const n of marks) {
        const b = document.createElement("button");
        b.textContent = n + " s";
        b.onclick = () => { $("sample").value = n; draw(); };
        $("landmarks").append(b);
      }
    }
    $("step-evidence").textContent = isBatch ?
      "Use 26 and 66 seconds to measure the late slope. Extend the line backward to 8.00 pH. The intercept gives the effective delay." :
      "The fitted asymptote is 8.4000 pH. Find 63.21% of the change, about 8.2528 pH. The delay ends at 6 seconds. The last visible point is still approaching the asymptote.";
    $("fit-proof").innerHTML = isBatch ?
      '<p>Between 26 and 66 s the reading moves from 8.15 to 8.45. Slope = 0.30 / 40 = 0.0075 pH/s. Divide by 5 to get k′ = 0.0015 pH/(point·s).</p><p>θ = 26 − (8.15 − 8) / 0.0075 = 6 s. The record has no steady plateau or finite τ.</p>' :
      '<p>K = (8.40 − 8.00) / 5 = 0.08 pH/point. At 42 s the response reaches 1 − exp(−1) of its total change. Subtract 6 s of delay to obtain τ = 36 s.</p>';
    const k = m.tune(fit, 12);
    $("fit-tuning").textContent = "At λ = 12 s the SIMC rule gives Kc = " + f(k.kc) +
      " points/pH and Ti = " + f(k.ti,0) + " s. Compare the units of Kc with the units of your fitted gain.";
  }

  range("plant-inputs", cfg, "multiplier", "Actual gain / fitted gain", 0.5, 3, 0.1, "×");
  range("plant-inputs", cfg, "extra", "Extra delay", 0, 30, 1, " s");
  range("tune-inputs", cfg, "lambda", "Target response λ", 6, 60, 1, " s");
  range("tune-inputs", cfg, "weight", "P setpoint weight w", 0, 1, 0.1);
  range("tune-inputs", cfg, "td", "D time on PV", 0, 8, 0.5, " s");
  $("process").onchange = draw;
  $("event").onchange = () => { cfg.event = $("event").value; draw(); };
  $("noise-test").onchange = () => { cfg.noise = $("noise-test").checked; draw(); };
  $("instant-time").oninput = draw;
  function example(change, at) {
    Object.assign(cfg, m.nominal, change);
    $("instant-time").value = at;
    draw();
  }
  $("test-reset").onclick = () => example({},10);
  $("stress").onclick = () => example({multiplier:1.6,extra:8},40);
  $("slower").onclick = () => { cfg.lambda = 24; draw(); };
  $("weight-test").onclick = () => example({weight:0,event:"load"},125);
  $("d-test").onclick = () => example({td:4,noise:true},1);

  function responsePlot(id, run, ref, key, t) {
    const isPH = key === "ph";
    const paths = [[ref.samples.map(r=>[r.t,r[key]]),gold,"5 3",2.7],
      [run.samples.map(r=>[r.t,r[key]]),mint,"none",1.7]];
    if (isPH) paths.unshift([run.samples.map(r=>[r.t,r.sp]),white,"3 4",1.2]);
    const values = paths.flatMap(([line])=>line.map(pair=>pair[1]));
    const lo = isPH ? Math.min(7.95,Math.floor(Math.min(...values)*20)/20) : -10;
    const hi = isPH ? Math.max(8.25,Math.ceil(Math.max(...values)*20)/20) : 10;
    chart(id, { x:[0,240], y:[lo,hi], xticks:[0,60,120,180,240].map(v=>[v,v+"s"]),
      yticks: isPH ? seq(5,i=>f(lo+(hi-lo)*i/4)) : [-10,-5,0,5,10], lines:paths, cursor:t,
      points:[[t,run.samples[t][key],mint]], onSeek:"instant-time"
    });
  }

  function stability(c, margin) {
    const toDb = w => 20 * Math.log10(m.frequency(c,w).mag);
    const end = Math.log10(Math.PI);
    chart("frequency", { x:[-3,end], y:[-60,80], xticks:[[-3,".001"],[-2,".01"],[-1,".1"],[0,"1"],[end,"π"]],
      yticks:[-60,0,40,80], axis:"Angular frequency (rad/s) · log scale",
      lines:[[[[-3,0],[end,0]],white,"4 4",1], [seq(201,i=>{
        const w = -3+i*(end+3)/200;
        return [w,toDb(10**w)];
      }),mint]],
      points:margin.wc ? [[Math.log10(margin.wc),0,gold]] : []
    });
    $("phase").hidden = $("phase-caption").hidden = !margin.wc;
    if (margin.wc) {
      const angles = seq(101, i => {
        const w = margin.wc*(0.5+i/100);
        return [w, m.frequency(c,w).phase*180/Math.PI];
      });
      const lo = Math.floor((Math.min(-180,...angles.map(a=>a[1]))-5)/10)*10;
      const hi = Math.ceil((Math.max(-180,...angles.map(a=>a[1]))+5)/10)*10;
      const start = margin.wc*0.5, stop = margin.wc*1.5;
      chart("phase", { x:[start,stop], y:[lo,hi],
        xticks:[start,margin.wc,stop].map(w=>[w,f(w,4)]),
        yticks:[lo,(lo+hi)/2,hi], axis:"Angular frequency (rad/s) · linear scale",
        lines:[[[[start,-180],[stop,-180]],white,"4 4",1],[angles,mint]],
        points:[[margin.wc,margin.pm-180,gold]], cursor:margin.wc
      });
    }
    $("stability").innerHTML = margin.wc ? metric([["ωc · rad/s",f(margin.wc,4)],["Phase margin",f(margin.pm,1)+"°"],
      ["Delay reserve",f(margin.delayRoom,2)+" s"]]) : "";
    $("margin-text").textContent = !margin.wc ? "No unique unity crossing. Inspect the full frequency response." :
      "The loop phase at 0 dB is " + f(margin.pm-180,1) + "°. " +
      (margin.pm > 0 ? "At this frequency each extra second of delay consumes " + f(margin.wc*180/Math.PI,2) +
        "° of phase. Reserve is phase margin in radians divided by ωc." : "The phase has reached or passed −180°. Inspect the growing oscillation and any limiting.");
  }

  function challenge() {
    $("event").value = cfg.event;
    $("noise-test").checked = cfg.noise;
    const t = $("instant-time").valueAsNumber;
    const model = m.models[$("process").value];
    const c = m.coefficients(model,cfg), run = m.simulate(c), margin = m.margin(c);
    const base = m.coefficients(model,{ ...cfg, lambda:12, weight:1, td:0 });
    const ref = m.simulate(base), other = m.margin(base), r = run.samples[t];
    $("instant-read").value = t + " s";
    $("scenario").textContent = [cfg.event !== "load" && "+0.20 pH at 10 s",
      cfg.event !== "step" && "−2 pts load at 110 s"].filter(Boolean).join(" · ");
    $("tuning").innerHTML = "Kc = " + f(c.kc) + " points/pH<br>Ti = " + f(c.ti,1) + " s · Td = " + f(c.td,1) +
      " s<br>Actual delay = " + c.delay + " s";
    responsePlot("loop-graph",run,ref,"ph",t);
    responsePlot("trim-graph",run,ref,"u",t);
    $("snapshot").innerHTML = metric([["True pH",f(r.ph,3)],["Probe PV",f(r.pv,3)],["P",f(r.p)],["I",f(r.i)],["D",f(r.d)],["Trim",f(r.u)]]);
    $("sample-proof").textContent = "SP " + f(r.sp) + " · Raw sum " + f(r.raw) + " · " +
      (r.held ? "Integral paused" : "Next I change " + f(r.di,3)) + " · Arriving trim + load " + f(r.arrival);
    $("update-proof").textContent = "At " + t + " s the next true deviation equals " + f(c.a,5) + " × (" +
      f(r.ph,4) + " − 8) + " + f(c.b,6) + " × (" + f(r.arrival,3) + "). The input has " + c.delay + " s of delay.";
    $("limit-warning").hidden = !(run.outside || ref.outside);
    $("limit-warning").textContent = "A simulated trace leaves the assumed local range of 8 ± 0.60 pH. Treat the excursion as a model warning. The calculated amplitude is an extrapolation.";
    $("scores").innerHTML = table([
      ["IAE · pH·s", f(run.iae), f(ref.iae)],
      ["Output travel · pts", f(run.travel,1), f(ref.travel,1)],
      ["At limits · s",run.atLimit,ref.atLimit],
      ...(cfg.event === "load" ? [] : [["Peak over SP before 110 s", f(run.peak,3), f(ref.peak,3)]]),
      ...(cfg.event === "step" ? [] : [["Peak |error| from 110 s", f(run.loadPeak,3), f(ref.loadPeak,3)]]),
      ["Phase margin",margin.wc ? f(margin.pm,1)+"°" : "—",other.wc ? f(other.pm,1)+"°" : "—"]
    ]);
    stability(c,margin);
  }

  function draw() {
    ranges.forEach(update=>update());
    if (active === "balance") balance();
    if (active === "fit") fitPanel();
    if (active === "challenge") challenge();
  }
  const links = [...document.querySelectorAll(".chapters a")];
  function route() {
    active = (links.find(a => a.hash === location.hash) || links[0]).hash.slice(1);
    for (const link of links) {
      const key = link.hash.slice(1);
      $(key).hidden = active !== key;
      if (key === active) link.setAttribute("aria-current","page");
      else link.removeAttribute("aria-current");
    }
    draw();
    window.scrollTo(0,0);
  }
  window.addEventListener("hashchange",route);
  window.addEventListener("resize",draw);
  route();
})();
