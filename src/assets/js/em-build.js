(() => {
  "use strict";
  const { lessons, replay } = EmBuilds;
  const names = Object.keys(lessons);
  const get = id => document.getElementById(id);
  const key = "ve_em_build_v1";
  const empty = () => ({ choices: ["", "", ""], tested: false, passed: false });
  let id, lesson, draft, records, first, run, scan;

  // All editable data is a bounded option index. The learner's text is never executed.
  function readBuilds() {
    const data = StudyProgress.read(key);
    for (const name of names) {
      const entry = data[name];
      if (!Array.isArray(entry?.choices) || entry.choices.length !== 3 ||
          !entry.choices.every(n => ["", 0, 1, 2].includes(n))) {
        data[name] = empty();
      } else {
        entry.tested = entry.tested === true && !entry.choices.includes("");
        entry.passed = entry.passed === true;
      }
    }
    return data;
  }
  let saved;

  function element(tag, text, attributes = {}) {
    const el = document.createElement(tag);
    el.textContent = text;
    for (const [name, value] of Object.entries(attributes)) el.setAttribute(name, value);
    return el;
  }

  function tabs() {
    get("modules").replaceChildren(...names.map((name, i) => {
      const link = element("a", (i + 1) + ". " + lessons[name].title, { href: "#" + name });
      if (name === id) link.setAttribute("aria-current", "page");
      if (saved[name].passed) link.append(element("small", "Passed"));
      return link;
    }));
  }

  function save() {
    if (!get("storage").hidden) return;
    try {
      // A second guide tab may have completed a different module.
      const latest = readBuilds();
      latest[id] = draft;
      localStorage.setItem(key, JSON.stringify(latest));
      saved = latest;
    } catch {
      get("storage").hidden = false;
    }
  }

  function load() {
    if (!saved || get("storage").hidden) saved = readBuilds();
    id = names.includes(location.hash.slice(1)) ? location.hash.slice(1) : "waste";
    lesson = lessons[id];
    draft = saved[id];
    run = scan = 0;
    get("broken").dataset.index = 0;
    tabs();
    document.title = lesson.title + " · Build and test";
    get("chapter").href = "DeltaV_Study_Guide.html#" + lesson.guide;
    get("identity").textContent = "AI Mental Model  ·  " + lesson.style + "  /  " + lesson.tag;
    get("title").textContent = lesson.titleLine;
    get("goal").textContent = lesson.goal;
    get("basis").textContent = lesson.basis;
    get("map").replaceChildren(...lesson.map.map(([name, body, path]) => {
      const row = document.createElement("div");
      row.append(element("h3", name), element("p", body), element("pre", path));
      return row;
    }));
    showPaths(false);
    get("fields").replaceChildren(...lesson.fields.map(({ name, options }, i) => {
      const label = element("label", name);
      const select = element("select", "", { id: "choice-" + i, required: "" });
      select.add(new Option("Choose…", ""));
      options.forEach((text, index) => select.add(new Option(text, index)));
      select.value = draft.choices[i];
      select.onchange = () => {
        draft.choices[i] = select.value === "" ? "" : Number(select.value);
        draft.tested = false;
        save();
        update();
      };
      label.append(select);
      return label;
    }));
    get("code").open = false;
    get("question").textContent = lesson.transfer.question;
    get("answers").replaceChildren(...lesson.transfer.options.map((text, index) => {
      const button = element("button", text);
      button.onclick = () => answer(index);
      return button;
    }));
    const lab = StudyProgress.labList(lesson.ch).find(l => l.id === lesson.lab);
    get("navigation").textContent = lesson.navigate;
    get("resources").replaceChildren(element("a", "Open Lab " + lesson.labName, { href: lab.href }));
    const extra = {
      waste: ["Discharge walkthrough", "index.html?tour=waste"],
      charge: ["Lab 0A4 · Valve travel", "index.html?ws=ws0a&lab=0a4"],
      header: ["Lab 1C2 · Mode change", "index.html?ws=ws1c&lab=1c2"],
    }[id];
    get("resources").append(element("a", extra[0], { href: extra[1] }));
    const next = names.find(name => name !== id && !saved[name].passed) || names[(names.indexOf(id) + 1) % names.length];
    get("next").href = "#" + next;
    get("next").textContent = "Next build · " + lessons[next].title;
    update();
  }

  function showPaths(visible) {
    get("paths").textContent = visible ? "Hide full paths" : "Show full paths";
    get("paths").setAttribute("aria-expanded", visible);
    get("map").querySelectorAll("pre").forEach(code => { code.hidden = !visible; });
  }

  function update() {
    const ready = !draft.choices.includes("");
    get("syntax").replaceChildren();
    if (ready) {
      get("syntax").append(element("p", lesson.reading));
      for (const [heading, line] of lesson.expressions(draft.choices)) {
        get("syntax").append(element("h3", heading), element("pre", line));
      }
    } else {
      get("syntax").textContent = "Choose all three rows to see the full example.";
    }
    get("transfer").hidden = true;
    get("feedback").textContent = "";
    get("experiment").hidden = true;
    get("next").hidden = true;
    for (const button of get("answers").children) button.removeAttribute("aria-pressed");

    const values = draft.tested ? draft.choices : lesson.fields.map(f => f.key);
    records = replay(lesson, values);
    const all = records.flat();
    const failures = all.filter(row => row.fault >= 0);
    first = records.findIndex(rows => rows.some(row => row.fault >= 0));
    get("first").hidden = first === -1;
    get("explain").hidden = !draft.tested || first !== -1;
    get("verdict").className = !draft.tested ? "" : first < 0 ? "pass" : "miss";
    if (!draft.tested) {
      get("verdict").textContent = ready ? "Ready to test. Your previous results are hidden until you run this build." :
        "Preview the expected readings or choose Try a faulty build to start with a mistake.";
    } else if (first === -1) {
      get("verdict").textContent = "All " + all.length + " scans match. Explain a fresh example, then design your own test.";
    } else {
      run = first;
      scan = records[first].findIndex(row => row.fault >= 0);
      get("verdict").textContent = "Mismatch on " + failures.length + " of " + all.length + " scans. First difference in " +
        lesson.runs[run].name + ", scan " + (scan + 1) + ".";
    }
    get("runs").replaceChildren(...records.map((rows, index) => {
      const wrong = rows.some(row => row.fault >= 0);
      const button = element("button", lesson.runs[index].name + (draft.tested ? wrong ? " · Fix" : " · OK" : ""));
      button.onclick = () => go(index, 0);
      return button;
    }));
    go(run, scan);
  }

  function go(index, point) {
    run = index;
    scan = point;
    const rows = records[run];
    const row = rows[scan];
    [...get("runs").children].forEach((button, i) => button.setAttribute("aria-pressed", run === i));
    get("scan").max = rows.length;
    get("scan").value = scan + 1;
    get("counter").textContent = "Scan " + (scan + 1) + " of " + rows.length;
    get("back").disabled = scan === 0;
    get("forward").disabled = scan === rows.length - 1;
    get("input").textContent = row.caption;
    get("extra").textContent = {
      waste: "Outlet pH · signal quality · treatment level",
      charge: "Request CLOSE · " + (row.inputs.done ? "target Idle · completed CHARGE" : "target CHARGE · completed Idle"),
      header: "B mode shown last · XV103 CLOSED · target ROUTE_TANK_A",
    }[id];
    get("outputs").replaceChildren(...lesson.columns.map((name, i) => {
      const tr = document.createElement("tr");
      const mismatch = row.built[i] !== row.expected[i];
      if (mismatch) tr.className = "difference";
      tr.append(element("th", name, { scope: "row" }),
        element("td", draft.tested ? row.built[i] + (mismatch ? " ✕" : "") : "—"),
        element("td", row.expected[i]));
      return tr;
    }));
    get("note").textContent = row.note;
    const repair = get("repair");
    repair.replaceChildren();
    if (row.fault >= 0) {
      const field = lesson.fields[row.fault];
      const jump = element("button", "Revisit choice " + (row.fault + 1));
      jump.onclick = () => get("choice-" + row.fault).focus();
      repair.append(element("p", field.why), jump);
    }
  }

  function test() {
    draft.tested = true;
    save();
    run = scan = 0;
    update();
    get("diagnosis").focus();
  }

  function answer(index) {
    const correct = index === lesson.transfer.key;
    [...get("answers").children].forEach((button, i) => button.setAttribute("aria-pressed", i === index));
    get("feedback").textContent = (correct ? "Correct. " : "Try again. ") + lesson.transfer.why[index];
    get("feedback").className = correct ? "pass" : "miss";
    get("experiment").hidden = !correct;
    get("next").hidden = true;
    if (!correct) return;
    const experiment = lesson.experiment;
    get("task").textContent = experiment.task;
    get("comparison-result").textContent = "";
    get("experiment-fields").replaceChildren(...experiment.inputs.map(([name, options]) => {
      const label = element("label", name);
      const select = document.createElement("select");
      options.forEach(value => select.add(new Option(value)));
      label.append(select);
      return label;
    }));
  }

  get("experiment").onchange = () => {
    get("comparison-result").textContent = "";
    get("next").hidden = true;
  };
  get("experiment").onsubmit = event => {
    event.preventDefault();
    const experiment = lesson.experiment;
    const inputs = experiment.sample(experiment.inputs.map(([, options], i) =>
      options[event.target.elements[i].selectedIndex]));
    const fault = draft.choices.slice();
    const [field, alternative] = experiment.change;
    fault[field] = alternative;
    const expected = lesson.evaluate(draft.choices, inputs)[experiment.output];
    const actual = lesson.evaluate(fault, inputs)[experiment.output];
    const exposed = actual !== expected && actual === experiment.expected;
    get("comparison-result").textContent = "Your build gives " + expected + ". The faulty one gives " +
      actual + ". " + (exposed ? experiment.lesson : experiment.hint);
    get("comparison-result").className = exposed ? "pass" : "miss";
    get("next").hidden = !exposed;
    if (exposed) {
      draft.passed = true;
      save();
      tabs();
      if (names.every(name => saved[name].passed)) {
        get("next").href = "index.html?ws=ws1c&lab=1c2";
        get("next").textContent = "All three passed · Compare them in Lab 1C2";
      }
    }
  };

  get("paths").onclick = () => showPaths(get("paths").getAttribute("aria-expanded") !== "true");
  get("build").onsubmit = event => {
    event.preventDefault();
    test();
  };
  get("broken").onclick = () => {
    // One bad setting isolates the fault. Subsequent loads rotate to another one.
    const i = Number(get("broken").dataset.index || 0);
    get("broken").dataset.index = (i + 1) % lesson.fields.length;
    draft.choices = lesson.fields.map((f, j) => i === j ? (f.key + 1) % 3 : f.key);
    draft.choices.forEach((value, j) => { get("choice-" + j).value = value; });
    test();
  };
  get("reset").onclick = () => {
    draft.choices = empty().choices;
    draft.tested = false;
    save();
    load();
    get("choice-0").focus();
  };
  get("scan").oninput = event => go(run, Number(event.target.value) - 1);
  get("back").onclick = () => go(run, scan - 1);
  get("forward").onclick = () => go(run, scan + 1);
  get("first").onclick = () => go(first, records[first].findIndex(row => row.fault >= 0));
  get("explain").onclick = () => {
    get("transfer").hidden = false;
    get("transfer").focus();
  };
  window.addEventListener("hashchange", () => {
    load();
    window.scrollTo(0, 0);
  });
  load();
})();
