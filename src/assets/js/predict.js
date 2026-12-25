(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const storageKey = "ve_prediction_review_v1";
  const cases = predictionCases;
  let marks = StudyProgress.read(storageKey);
  const calculators = {
    "0a3": ["1", "Test the transmitter"],
    "9b3": ["1", "Compare CAS and MAN"],
    "13c2": ["split", "Plot both demands"],
    "16a3": ["split", "Compare flow totals"],
  };
  const params = new URLSearchParams(location.search);
  const review = item => marks[item.lab] === "review";
  const passed = item => marks[item.lab] === "clear";
  const form = document.querySelector("form");
  let current;
  let reviewing = false;
  let order;
  let localOnly = false;

  function element(tag, text, className) {
    const node = document.createElement(tag);
    node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function renderList() {
    const count = cases.filter(passed).length;
    const due = cases.filter(review).length;
    if (!due) reviewing = false;
    $("next").hidden = reviewing && due === 1 && review(current);
    $("next").textContent = reviewing ? "Next review" : count === cases.length ? "Practice again" : "Next case";
    $("score").textContent = count + " / " + cases.length + " clear";
    $("progress").max = cases.length;
    $("progress").value = count;
    $("all").setAttribute("aria-pressed", !reviewing);
    $("review").setAttribute("aria-pressed", reviewing);
    $("review").textContent = "Review (" + due + ")";
    $("review").disabled = !due;
    $("catalog").replaceChildren();
    $("selector").replaceChildren();
    for (const item of cases) {
      // Keep the result being read selected until the learner advances.
      if (reviewing && item !== current && !review(item)) continue;
      const label = review(item) ? "Review" : passed(item) ? "Clear" : "New";
      const btn = element("button", "");
      btn.dataset.lab = item.lab;
      btn.setAttribute("aria-label", `Chapter ${item.ch}, ${item.title}, ${label}`);
      if (item === current) btn.setAttribute("aria-current", "true");
      btn.append(element("span", String(item.ch).padStart(2, "0"), "number"),
        element("span", item.title),
        element("span", review(item) ? "↺" : passed(item) ? "✓" : "", label.toLowerCase()));
      $("catalog").append(btn);
      $("selector").add(new Option(`${item.ch} · ${item.title} · ${label}`, item.lab));
    }
    $("selector").value = current.lab;
    $("storage").classList.toggle("issue", localOnly);
    $("storage").textContent = localOnly ? "Storage unavailable. Results last for this tab."
      : "Misses and guesses go to Review. Results are saved in this browser.";
    const active = $("catalog").querySelector('[aria-current="true"]');
    if (active) {
      const list = $("catalog");
      const top = active.offsetTop - list.scrollTop;
      if (top < 0 || top + active.offsetHeight > list.clientHeight) {
        list.scrollTop = active.offsetTop - list.clientHeight / 2;
      }
    }
  }

  function choice(group, text, value) {
    const label = element("label", "", "option");
    const input = document.createElement("input");
    input.type = "radio";
    input.name = group;
    input.value = value;
    input.required = true;
    label.append(input, element("span", text));
    return label;
  }

  function start(item, initial = false) {
    current = item;
    // Vary the presentation on a retry without changing the underlying readings.
    order = initial || Math.random() < 0.5 ? [0, 1] : [1, 0];
    form.reset();
    form.hidden = false;
    $("prediction").hidden = false;
    $("reason").hidden = $("result").hidden = true;
    $("transfer").open = false;
    $("chapter").textContent = "Chapter " + item.ch;
    $("title").textContent = item.title;
    $("context").textContent = item.context;
    $("fixed").textContent = item.fixed;
    $("parameter").textContent = item.change[0];
    $("question").textContent = item.question;
    $("readings").replaceChildren();
    $("outcomes").replaceChildren();
    for (const [i, source] of order.entries()) {
      const name = i ? "Case B" : "Case A";
      const reading = element("div", "", "reading");
      reading.append(element("b", name), element("strong", item.change[source + 1]),
        element("span", "", "pick"));
      $("readings").append(reading);
      const field = document.createElement("fieldset");
      field.append(element("legend", name));
      item.choices.forEach((text, j) => field.append(choice("case" + i, text, j)));
      $("outcomes").append(field);
    }
    $("rules").replaceChildren();
    $("rules").disabled = true;
    $("hint").textContent = "Choose one outcome for each case.";
    renderList();
    try {
      history.replaceState(null, "", "?ch=" + current.ch + "&lab=" + current.lab);
    } catch {
      // Some file viewers restrict changes to local URLs. The exercise still works.
    }
    if (!initial) $("title").focus();
  }

  function explain() {
    $("prediction").hidden = true;
    $("reason").hidden = false;
    $("rules").disabled = false;
    if (!$("rules").childElementCount) {
      const rules = [choice("why", current.rule, "rule"), choice("why", current.trap, "trap")];
      $("rules").append(...(Math.random() < 0.5 ? rules : rules.reverse()));
    }
    $("reason-title").focus();
  }

  function showResult() {
    const data = new FormData(form);
    const rightRule = data.get("why") === "rule";
    let hits = 0;
    $("worked").replaceChildren();
    order.forEach((source, i) => {
      const expected = current.key[source];
      const picked = Number(data.get("case" + i));
      const correct = picked === expected;
      if (correct) hits++;
      const block = element("div", "", correct ? "match" : "miss");
      const name = i ? "B" : "A";
      block.append(element("strong", `${correct ? "✓" : "Recheck"} ${name} · ${current.change[source + 1]}`));
      if (!correct) block.append(element("p", "You chose “" + current.choices[picked] + "”"));
      block.append(element("p", "Result · " + current.choices[expected]), element("p", current.trace[source]));
      $("worked").append(block);
    });
    const clear = rightRule && hits === 2 && !$("guess").checked;
    marks[current.lab] = clear ? "clear" : "review";
    try {
      const latest = StudyProgress.read(storageKey);
      latest[current.lab] = marks[current.lab];
      localStorage.setItem(storageKey, JSON.stringify(latest));
      Object.assign(marks, latest);
      localOnly = false;
    } catch {
      localOnly = true;
    }
    form.hidden = true;
    $("result").hidden = false;
    $("verdict").textContent = hits === 2 && rightRule ? "Both predictions and your reasoning match."
      : hits === 2 ? "Both predictions match. Revisit the rule."
      : rightRule ? "Right rule. Check how you applied it." : "Trace the change one step at a time.";
    $("feedback").textContent = (rightRule ? current.rule : current.correction + " " + current.rule)
      + (clear ? "" : " Saved for review.");
    $("code").hidden = !current.code;
    $("code").textContent = current.code || "";
    $("pathNote").hidden = !current.pathNote;
    $("pathNote").textContent = current.pathNote || "";
    $("follow").textContent = current.follow;
    $("answer").textContent = current.answer;
    $("probe").hidden = current.id !== "probe";
    $("worksheet").hidden = current.ch !== 11;
    $("phLab").hidden = current.ch !== 11;
    const calculator = calculators[current.lab];
    $("math").hidden = !calculator;
    if (calculator) {
      $("math").href = "index.html?math=" + calculator[0];
      $("math").textContent = calculator[1];
    }
    const lab = StudyProgress.labList(current.ch).find(l => l.id === current.lab);
    $("lab").href = lab.href;
    $("guide").href = "DeltaV_Study_Guide.html#lab-" + lab.id;
    renderList();
    $("verdict").focus();
  }

  form.addEventListener("change", () => {
    const data = new FormData(form);
    const picks = [...document.querySelectorAll(".pick")];
    picks.forEach((node, i) => {
      node.textContent = current.choices[data.get("case" + i)] || "";
    });
    $("hint").textContent = picks.every(node => node.textContent)
      ? "Predictions ready. Now choose the rule." : "Choose one outcome for each case.";
  });

  form.addEventListener("submit", event => {
    event.preventDefault();
    if ($("reason").hidden) explain();
    else showResult();
  });
  $("back").onclick = () => {
    $("reason").hidden = true;
    $("rules").disabled = true;
    $("prediction").hidden = false;
    $("continue").focus();
  };
  $("again").onclick = () => start(current);
  $("next").onclick = () => {
    const i = cases.indexOf(current);
    const rest = cases.slice(i + 1).concat(cases.slice(0, i));
    start(reviewing ? rest.find(review) : rest.find(item => !passed(item)) || rest[0]);
  };
  $("catalog").onclick = event => {
    const btn = event.target.closest("button");
    if (btn) start(cases.find(item => item.lab === btn.dataset.lab));
  };
  $("selector").onchange = event => start(cases.find(item => item.lab === event.target.value));
  $("all").onclick = () => {
    reviewing = false;
    renderList();
  };
  $("review").onclick = () => {
    reviewing = true;
    start(cases.find(review));
  };

  window.addEventListener("storage", event => {
    if ((event.key === storageKey || event.key === null) && !localOnly) {
      marks = StudyProgress.read(storageKey);
      renderList();
    }
  });

  const ch = params.get("ch");
  const chapter = cases.filter(item => String(item.ch) === ch);
  start(chapter.find(item => item.lab === params.get("lab")) || chapter[0] ||
    cases.find(review) || cases.find(item => item.id === "probe" && !passed(item)) ||
    cases.find(item => !passed(item)) || cases[0], true);
})();
