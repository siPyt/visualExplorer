(() => {
  "use strict";
  const m = PhModel;
  const $ = id => document.getElementById(id);
  const experiments = [
    {
      name: "The first correction", labels: ["P only", "Add I"], a: {}, b: { reset: 18 },
      question: "Can the same first valve demand lead to different tank pH?",
      task: "Read second 0, then compare second 20. Look for the term that remembers past error.",
      answer: "Both start at 27.6% output and 43.7% acid. At second 0, I is still zero. Run B carries past error into later commands. Run A can stop inside the splitter deadband with a small offset.",
      oral: "Explain why 50% is the neutral command here. What would 0% request?"
    },
    {
      name: "Mixing delay", labels: ["1 s delay", "13 s delay"], a: { gain: 26, reset: 48, delay: 1 }, b: { delay: 13 },
      question: "Why does the same tuning cause repeated swings in one tank?",
      task: "Choose B and jump to First crossing. Compare what the probe sees with the correction reaching the tank.",
      answer: "B has 13 seconds of commands in transit. The tank can keep moving after PID output changes direction. The probe adds another lag. The separation between the gold and green traces matters.",
      oral: "What trend would you need before blaming a sticky valve for these swings?"
    },
    {
      name: "Reset time", labels: ["18 s reset", "70 s reset"], a: { reset: 18 }, b: { reset: 70 },
      question: "Which reset time builds a larger correction each second?",
      task: "Compare next I at second 0, then look at the deepest excursion past 8.",
      answer: "The same P of −22.4 points contributes −1.24 points per second at 18 s reset and −0.32 at 70 s. A smaller reset time gives more integral action in this equation.",
      oral: "Which run crosses first? Does it also settle first?"
    },
    {
      name: "Integral windup", labels: ["Free I", "Pause I"], a: { start: 10.6, gain: 25, reset: 25, delay: 4, guard: false }, b: { guard: true },
      question: "What keeps demanding acid after the output hits its limit?",
      task: "Inspect second 10 in both runs. Compare the internal sum, limited command and stored I.",
      answer: "Both start at the 0% output limit. A keeps storing negative error. B pauses further negative integration at that limit. Once the sum comes back into range, B has less stored correction to unwind.",
      oral: "How does a software output clamp differ from feedback that tells you whether a downstream block accepted a command?"
    },
    {
      name: "Setpoint ramp", labels: ["Step", "60 s ramp"], a: { gain: 21, reset: 50, delay: 8 }, b: { ramp: 60 },
      question: "Can a new setpoint path reduce the swing with identical tuning?",
      task: "Compare acid demand at second 0, then move to second 30 and read the working setpoint.",
      answer: "A immediately targets 8.0. B starts at 9.6 and reaches 8.8 halfway through the ramp. Its initial error is zero. Compare peak excursion and travel as well as the time to reach the target.",
      oral: "In the TREAT diagram, where would you compare the requested target with the working setpoint?"
    },
    {
      name: "Changing gain", labels: ["Fixed", "Reduced"], a: { gain: 21, reset: 50, delay: 8 }, b: { notch: true },
      question: "Will reducing gain near the target always improve settling?",
      task: "Choose B. Watch P and the next I increment when the absolute error falls to 1.2 pH or less.",
      answer: "This exercise multiplies P and future I increments by 0.35 inside the band. It preserves stored I. B moves the output less here, yet misses the settling test. A gain change can bring a tradeoff.",
      oral: "Explain the difference between a change in tank sensitivity and a change in controller gain."
    },
    {
      name: "Derivative & noise", labels: ["PI", "PID"], a: { reset: 60, noise: 0.08 }, b: { rate: 4 },
      question: "Why does the output move more when the tank trends look similar?",
      task: "Inspect the first four seconds. Compare D and total output travel under the same repeating probe noise.",
      answer: "Both probes have the same noise pattern. B differentiates a filtered change in measurement. Even a small alternating signal can repeatedly move the command. Travel measures commanded motion only.",
      oral: "How would you separate measurement noise from a genuine disturbance using an independent reading?"
    }
  ];
  const controls = [
    ["start", "Starting pH", 5.4, 10.6, 0.1, ""],
    ["gain", "Gain", 1, 40, 1, " pts/pH"],
    ["reset", "Reset time", 0, 120, 1, " s"],
    ["rate", "Derivative time", 0, 8, 0.5, " s"],
    ["delay", "Mixing delay", 0, 20, 1, " s"],
    ["ramp", "Setpoint ramp", 0, 120, 5, " s"],
    ["noise", "Probe noise", 0, 0.2, 0.01, " pH"]
  ];
  let experiment, active, config, run, ref, stats, comparison, timer;
  const edited = () => Object.keys(config).some(key => config[key] !== preset(active)[key]);
  const opposite = () => active === "a" ? "b" : "a";
  const preset = key => ({ ...m.defaults, ...experiment.a, ...(key === "b" ? experiment.b : {}) });
  const fmt = (value, n = 2) => Math.abs(value) < 0.5 / 10 ** n ? (0).toFixed(n) : value.toFixed(n);
  const signed = n => (n > 0.00499 ? "+" : "") + fmt(n);
  const pct = n => fmt(n, 1) + "%";
  const seconds = n => n === null ? "—" : n + " s";
  const time = () => $("time").valueAsNumber;
  function addControls() {
    for (const [key, label, min, max, step] of controls) {
      const node = document.createElement("div");
      node.innerHTML = `<div class="label"><label for="${key}">${label}</label><output id="${key}Value" for="${key}"></output></div>
        <input type="range" id="${key}" min="${min}" max="${max}" step="${step}">`;
      $("controls").append(node);
      $(key).oninput = () => { config[key] = $(key).valueAsNumber; refresh(); };
    }
    for (const id of ["guard", "notch"]) {
      $(id).onchange = () => { config[id] = $(id).checked; refresh(); };
    }
  }

  function chooseRun(key) {
    active = key;
    config = preset(key);
    refresh();
  }

  function chooseLesson(number) {
    experiment = experiments[number];
    $("lesson").selectedIndex = number;
    $("question").textContent = experiment.question;
    $("task").textContent = experiment.task;
    $("a").textContent = "A · " + experiment.labels[0];
    $("b").textContent = "B · " + experiment.labels[1];
    $("answer").textContent = experiment.answer;
    $("oral").textContent = experiment.oral;
    $("explanation").open = false;
    $("time").value = 0;
    $("overlay").checked = true;
    chooseRun("a");
    try { history.replaceState(null, "", "?lesson=" + (number + 1)); } catch {}
  }

  function refresh() {
    pause();
    run = m.simulate(config);
    ref = m.simulate(preset(opposite()));
    stats = m.metrics(run);
    comparison = m.metrics(ref);
    const custom = edited();
    for (const [key, , , , , unit] of controls) {
      $(key).value = config[key];
      $(key + "Value").textContent = key === "ramp" && !config[key] ? "Step"
        : !config[key] && ["reset", "rate", "noise"].includes(key) ? "Off" : config[key] + unit;
    }
    for (const key of ["a", "b"]) $(key).setAttribute("aria-pressed", key === active);
    for (const key of ["guard", "notch"]) $(key).checked = config[key];
    $("resetRun").disabled = !custom;
    $("condition").textContent = custom ? "Edited " + active.toUpperCase() + ". The spoken answer uses the original pair. Restore the run to match it."
      : "Fixed target 8.00 pH · 1 s samples. Switching A or B loads that preset and keeps the time cursor.";
    const other = opposite().toUpperCase();
    $("otherName").textContent = $("refHead").textContent = other;
    $("currentHead").textContent = (custom ? "Edited " : "") + active.toUpperCase();
    $("ghostLabel").textContent = other + " · Tank pH";
    $("cross").disabled = stats.crossing === null;
    $("cross").textContent = stats.crossing === null ? "No crossing" : "First crossing · " + seconds(stats.crossing);
    $("stats").innerHTML = [
      ["Peak past 8", s => fmt(s.peak) + " pH"],
      ["Settled by", s => seconds(s.settled)],
      ["At 0 or 100%", s => seconds(s.limited)],
      ["Output travel", s => Math.round(s.travel) + " pts"]
    ].map(([name, show]) => `<tr><th scope="row">${name}</th><td>${show(stats)}</td><td>${show(comparison)}</td></tr>`).join("");
    draw();
  }

  const label = (x, y, text, anchor = "middle") =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" fill="#adc1d2">${text}</text>`;
  const poly = (points, color, dash, width = 2) =>
    `<polyline points="${points}" stroke="${color}" stroke-width="${width}" stroke-linejoin="round" ${dash ? 'stroke-dasharray="' + dash + '"' : ""} fill="none"/>`;
  const left = 36, right = 16;
  function plot(id, lo, hi, ticks, paths) {
    const svg = $(id), w = svg.clientWidth, h = svg.clientHeight;
    const x = t => left + t * (w - left - right) / m.end;
    const y = v => h - 21 - (v - lo) / (hi - lo) * (h - 32);
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    let parts = "";
    if (id === "phTrend") {
      parts += `<rect fill="#1a423f" x="${left}" y="${y(8.1)}" width="${x(m.end) - left}" height="${y(7.9)-y(8.1)}"/>`;
    }
    for (const v of ticks) {
      parts += poly(`${left},${y(v)} ${x(m.end)},${y(v)}`, "#263e52", "", 1) + label(left - 6, y(v) + 4, v, "end");
    }
    for (let t = 0; t <= m.end; t += w < 430 ? 60 : 30) {
      parts += poly(`${x(t)},10 ${x(t)},${h - 21}`, "#263e52", "", 1) + label(x(t), h - 4, t + "s");
    }
    for (const [data, key, color, dash] of paths) {
      parts += poly(data.map(r => fmt(x(r.t),1) + "," + fmt(y(r[key]),1)).join(" "), color, dash);
    }
    svg.innerHTML = parts + `<g class="cursor"><line y1="6" y2="${h-18}" stroke="#f0f7ff" stroke-dasharray="2 3"/>
      <circle r="4" fill="${paths.at(-1)[2]}" stroke="#091824" stroke-width="1.5"/></g>`;
    svg.moveCursor = t => {
      svg.querySelector(".cursor").setAttribute("transform", "translate(" + x(t) + " 0)");
      svg.querySelector("circle").setAttribute("cy", y(run[t][paths.at(-1)[1]]));
    };
    function seek(event) {
      pause();
      $("time").value = Math.round((event.clientX - svg.getBoundingClientRect().left - left) * m.end / (w - left - right));
      inspect();
    }
    svg.onpointerdown = e => { svg.setPointerCapture(e.pointerId); seek(e); };
    svg.onpointermove = e => { if (svg.hasPointerCapture(e.pointerId)) seek(e); };
  }

  function draw() {
    const overlay = $("overlay").checked;
    $("ghostLabel").hidden = !overlay;
    const paths = [[run, "sp", "#f4f7ff", "4 5"], [run, "tank", "#ffcf79"], [run, "pv", "#59e4c9"]];
    if (overlay) paths.unshift([ref, "tank", "#ccadff", "7 4"]);
    const span = Math.max(1, Math.ceil(Math.max(...paths.flatMap(([data,key]) => data.map(r => Math.abs(8 - r[key]))))));
    plot("phTrend", 8-span, 8+span, Array.from({length:span*2+1}, (_,i)=>8-span+i), paths);
    plot("valveTrend", 0, 100, [0, 50, 100], [[run,"acid","#ff9477"],[run,"base","#80bbff"],[run,"out","#e4ecf5"]]);
    inspect();
  }

  function curve(r) {
    const x = v => 160 + v * 21;
    const y = v => 63 - (v - 8) * 17;
    const points = Array.from({length:121}, (_,i) => {
      const v = i / 10 - 6;
      return x(v) + "," + y(m.curve(v));
    });
    $("curve").innerHTML = [5,8,11].map(v => label(26, y(v)+4,v,"end") +
      poly("34," + y(v) + " 286," + y(v),"#324859","",1)).join("") +
      poly(points.join(" "), "#59e4c9") + label(34,135,"More acid","start") + label(286,135,"More base","end") +
      `<circle cx="${x(m.inventory(r.tank))}" cy="${y(r.tank)}" r="5" fill="#ffcf79" stroke="#081823" stroke-width="1.5"/>`;
    $("slope").textContent = "Tank slope " + fmt(r.sensitivity);
    $("curveText").textContent = "At pH " + fmt(r.tank) + ", a small change in inventory has about " +
      Math.round(100 * r.sensitivity) + "% of its effect at pH 8.00 in this model. Compare the flat ends with the steep center.";
  }

  function inspect() {
    const r = run[time()];
    $("clock").value = $("instant").textContent = seconds(r.t);
    $("phTrend").moveCursor(r.t);
    $("valveTrend").moveCursor(r.t);
    $("values").innerHTML = [
      ["pv","Probe PV",fmt(r.pv)],["tank","Tank pH",fmt(r.tank)],["sp","Working SP",fmt(r.sp)],
      ["out","PID output",pct(r.out)],["acid","Acid",pct(r.acid)],["base","Base",pct(r.base)]
    ].map(([color,key,value])=>`<div class="${color}"><small>${key}</small><strong>${value}</strong></div>`).join("");
    $("terms").innerHTML = [
      ["Error (SP − PV)", signed(r.error)], ["P · gain × error × " + r.factor, signed(r.p)],
      ["I · stored", signed(r.i)], ["D · filtered PV", signed(r.d)],
      ["50 + P + I + D", fmt(r.raw)], ["Limited output", pct(r.out)]
    ].map(([key,value]) => `<div><span>${key}</span><b>${value}</b></div>`).join("");
    const action = r.frozen ? "I is paused at the output limit." : !config.reset ? "I is off."
      : "Next I change " + signed(r.di) + " points.";
    const arriving = !r.arriving ? "No correction reaches the tank this second." :
      "Now arriving from " + seconds(r.t - config.delay) + " · " + pct(Math.abs(r.arriving)) + (r.arriving < 0 ? " acid." : " base.");
    $("effect").textContent = action + " " + arriving;
    curve(r);
  }

  function pause() {
    clearInterval(timer);
    timer = null;
    $("play").textContent = "▶ Play";
  }
  $("play").onclick = () => {
    if (timer) return pause();
    if (time() === m.end) { $("time").value = 0; inspect(); }
    $("play").textContent = "Ⅱ Pause";
    timer = setInterval(() => {
      $("time").value = time() + 1;
      inspect();
      if (time() === m.end) pause();
    }, 180);
  };
  $("time").oninput = () => { pause(); inspect(); };
  $("cross").onclick = () => { pause(); $("time").value = stats.crossing; inspect(); };
  $("overlay").onchange = draw;
  $("a").onclick = () => chooseRun("a");
  $("b").onclick = () => chooseRun("b");
  $("resetRun").onclick = () => chooseRun(active);
  $("lesson").onchange = () => chooseLesson($("lesson").selectedIndex);
  $("next").onclick = () => chooseLesson(($("lesson").selectedIndex + 1) % experiments.length);
  $("download").onclick = () => {
    const keys = Object.keys(run[0]);
    const header = [...Object.keys(config), ...keys].join(",");
    const rows = run.map(r => [...Object.values(config), ...keys.map(k=>r[k])].join(","));
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([[header, ...rows].join("\r\n")], {type:"text/csv"}));
    link.download = "ph-lesson-" + ($("lesson").selectedIndex + 1) + "-" + active + (edited() ? "-edited" : "") + ".csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };
  addControls();
  experiments.forEach((item, index) => $("lesson").add(new Option((index + 1) + ". " + item.name, index + 1)));
  const requested = Number(new URLSearchParams(location.search).get("lesson")) - 1;
  chooseLesson(experiments[requested] ? requested : 0);
  new ResizeObserver(draw).observe($("chart"));
})();
