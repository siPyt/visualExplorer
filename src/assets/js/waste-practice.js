(() => {
  "use strict";
  const open = document.getElementById("tour-practice");
  if (!open) return;
  const key = "ve_waste_cases_v1";
  const { build, day, restore, plan, finish } = WasteCases;
  const dialog = document.createElement("dialog");
  dialog.id = "waste-practice";
  dialog.setAttribute("aria-labelledby", "wp-title");
  document.body.append(dialog);
  let session;
  let position;
  let temporary = false;
  const yes = value => value ? "Yes" : "No";
  const run = value => value ? "Run" : "Stop";
  const trip = value => value ? "Trip" : "Clear";
  const buildCase = card => build(card.id, card.attempt, evaluatePwNeut);
  const labs = StudyProgress.labList(11);

  function updateLauncher() {
    const current = temporary ? session : restore(StudyProgress.read(key));
    const due = Object.values(current.log).filter(r => r.due <= day()).length;
    const resume = current.round.some(c => c.why === -1);
    open.textContent = "Find the cause · " +
      (resume ? "Resume practice" : due ? due + " due for review" : "3 practice cases");
  }

  function labLink(item) {
    const lab = labs.find(row => row.id === item.lab);
    return `<a href="${lab.href}" target="_blank" rel="noopener">Open Lab ${item.lab.replace(/^1[23]/, "11").toUpperCase()} ↗</a>`;
  }

  function save() {
    if (!temporary) {
      try { localStorage.setItem(key, JSON.stringify({ ...session, position })); }
      catch { temporary = true; }
    }
  }

  function begin(retry) {
    session.round = plan(session.log, day(), retry);
    position = 0;
    save();
  }

  function resume() {
    if (!temporary) {
      const saved = StudyProgress.read(key);
      session = restore(saved);
      const first = session.round.findIndex(c => c.why === -1);
      position = first < 0 ? session.round.length : first;
      // Leave the explanation open if the learner closed it mid-review.
      if (saved.position === position - 1 && position > 0) position--;
    }
    if (!session.round.length || (position === session.round.length &&
        Object.values(session.log).some(r => r.due <= day()))) begin();
    render();
    dialog.showModal();
  }

  // Only illuminate a route when the model requests pump operation. RECIRC
  // indicates valve position even when the pump is stopped.
  function map({ inputs: s, result: p }) {
    const idle = "#446079";
    const active = "#5eead4";
    const pipe = on => on ? active : idle;
    const tank = (x, title, level, colour) => {
      const h = 0.68 * level;
      return `<text x="${x + 43}" y="47">${title}</text>
        <rect x="${x}" y="56" width="86" height="72" rx="8" stroke="#afcce0" fill="#102237" stroke-width="2"/>
        <rect x="${x + 2}" y="${126 - h}" width="82" height="${h}" rx="4" fill="${colour}"/>
        <text x="${x + 43}" y="98" style="font-size:19px">${level}%</text>`;
    };
    const pump = (x, id, on) => `<circle cx="${x}" cy="95" r="18" fill="#102237" stroke="${pipe(on)}" stroke-width="3"/>
      <text x="${x}" y="100">${id}</text><text x="${x}" y="131" fill="${on ? active : "#b4c9db"}">${run(on)}</text>`;
    const drain = p.xv05Pos === "DRAIN";
    return `<svg class="wp-map" viewBox="0 0 390 160" aria-hidden="true">
      <g fill="none" stroke-width="4" stroke-linejoin="round">
        <path d="M92 95 H178" stroke="${pipe(p.p01Run)}"/>
        <path d="M264 95 H340" stroke="${pipe(p.p02Run)}"/>
        <path d="M340 95 H381" stroke="${pipe(drain)}"/>
        <path d="M340 95 V23 H221 V32" stroke="${pipe(p.p02Run && !drain)}"/>
      </g>
      <path d="M215 30 H227 L221 37 Z" fill="${pipe(p.p02Run && !drain)}"/>
      <path d="M379 89 V101 L387 95 Z" fill="${pipe(drain)}"/>
      <path d="M168 89 V101 L176 95 Z" fill="${pipe(p.p01Run)}"/>
      <text x="282" y="15" fill="${p.p02Run && !drain ? active : "#b4c9db"}">Recirculate</text>
      <text x="363" y="80">Drain</text>
      ${tank(6, "Source", s.pwEqLvl, "#145684")}
      ${tank(178, "Treatment", s.pwTrtLvl, "#116763")}
      ${pump(134, "P01", p.p01Run)}${pump(303, "P02", p.p02Run)}
      <text x="93" y="151">XV01 · ${p.xv01Pos}</text>
      <text x="292" y="151">XV05 · ${p.xv05Pos}</text>
    </svg>`;
  }

  function readings({ inputs: s, result: p }) {
    const values = { "Sequence": p.pill };
    if (s.pwCmd === "TRANSFER" || s.pwCmd === "IDLE") {
      values["Source · LI001"] = s.pwEqLvl + "%";
      values["Treatment · LI002"] = s.pwTrtLvl + "%";
      values["P01 · XV01"] = run(p.p01Run) + " · " + p.xv01Pos;
      values["FAL001 enabled"] = yes(p.fal001Enab);
      values[s.pwCmd === "IDLE" ? "Ready to transfer" : "Transfer finished"] = yes(p.t9900Ok);
    } else {
      if (s.pwCmd === "TREAT") {
        values["Treatment step"] = s.pwTreatRecovery ? "S0100R" : "S0100";
        values["Tank pH · AI02AVG"] = s.pwPh.toFixed(1);
        values["In band · CND2"] = yes(p.cnd2Stable);
        values["Acid · Base"] = p.acidDose + "% · " + p.baseDose + "%";
        values["Timer · TMR1"] = s.pwTmr1Trip ? "Expired" : "No timeout";
      } else {
        values["Treatment · LI002"] = s.pwTrtLvl + "%";
        values["Outlet pH · AI001"] = s.pwPh.toFixed(1);
        values["AI001 quality"] = s.pwProbeBad ? "Bad" : "Good";
        values["Guard · CND3"] = trip(p.cnd3PhOut);
      }
      values["Device monitor"] = trip(p.sentinelFault);
      values["Process monitor"] = trip(p.holdMonFault);
      values["P02 · XV05"] = run(p.p02Run) + " · " + p.xv05Pos;
    }
    return values;
  }

  function board(original, test) {
    const before = readings(original);
    const after = test && readings(test);
    const rows = Object.entries(before).map(([name, value]) => {
      const changed = test && after[name] !== value;
      return `<tr class="${changed ? "wp-change" : ""}"><th scope="row">${name}</th><td>${value}</td>
        ${test ? `<td>${changed ? '<span class="wp-delta" aria-label="Changed">● </span>' : ""}${after[name]}</td>` : ""}</tr>`;
    });
    return `<section class="wp-board" aria-label="Simulator evidence">
      <h3>${test ? "Test" : "Original"} · ${original.inputs.pwCmd} command</h3>
      ${map(test || original)}
      <table aria-label="Equipment readings"><thead><tr><th>Reading</th><th>Original</th>${test ? "<th>Test</th>" : ""}</tr></thead>
      <tbody>${rows.join("")}</tbody></table>
      ${test ? '<small>● Changed in this test</small>' : ""}
    </section>`;
  }

  const options = (rows, action) => rows.map((r, i) =>
    `<button data-${action}="${i}">${r.label}</button>`).join("");
  function task(item, card) {
    const test = item.choices[card.pick];
    const reason = item.reasons[card.why];
    if (!test) return `
      <span class="wp-step">1 · Predict one change</span><h3>${item.goal}</h3>
      <p>Read the original values. Pick one change to test. Everything else starts the same.</p>
      ${options(item.choices, "pick")}
      ${card.hint ? '<p class="wp-tip">' + item.hint + '</p>' : '<button class="wp-link" data-action="hint">Show me where to look</button>'}`;
    const summary = `<p class="wp-tested">Tested · ${test.label}</p>`;
    if (!test.correct) return summary + `
      <h3>That change missed the goal</h3>
      <p>${item.miss}</p><p class="wp-tip">${item.goal}</p>
      <button class="wp-primary" data-action="retry">Try again from the original</button>`;
    if (!reason) return summary + `
      <span class="wp-step">2 · Goal reached. Explain why.</span>
      <h3>${item.ask}</h3>
      <p>Compare both columns. Pick the explanation the readings support.</p>
      ${options(item.reasons, "why")}`;
    const correct = item.reasons.find(r => r.correct);
    return `
      <span class="wp-step">${reason.correct ? "Explanation correct" : "Review the evidence"}</span>
      <h3>${correct.label}</h3>
      ${reason.correct ? "" : `<p class="wp-miss">You chose “${reason.label}” ${reason.feedback}</p>`}
      <p>${correct.feedback}</p>
      <p class="wp-tip"><b>Try it aloud.</b> ${item.recall}</p>
      <button class="wp-primary" data-action="next">${position + 1 === session.round.length ? "See my review" : "Next case"}</button>
      ${labLink(item)}`;
  }

  const gaps = () => session.round.filter(card => card.hint || card.miss).map(card => card.id);
  function review() {
    const retry = gaps();
    const total = session.round.length;
    const records = Object.values(session.log);
    const next = Math.min(...records.map(r => r.due)) - day();
    const due = records.filter(r => r.due <= day()).length;
    const schedule = due ? due + (due === 1 ? " topic is" : " topics are") + " ready for review." :
      next === 1 ? "Your next review is tomorrow." : "Your next review is in " + next + " days.";
    return `<section class="wp-review">
      <h3>${total - retry.length} of ${total} explained without help</h3>
      <p>Both predictions and explanations count. A hint or a missed choice brings the topic back with new readings.</p>
      ${session.round.map(card => {
        const item = buildCase(card);
        return `<div><strong>${item.title}</strong>${labLink(item)}
          <span>${retry.includes(card.id) ? "Try again" : "Independent"} · ${item.recall}</span>
          <details><summary>Compare your explanation</summary><p>${item.example}</p></details></div>`;
      }).join("")}
      <p><b>${records.length} of ${WasteCases.ids.length} topics practiced.</b> ${schedule}
        This browser remembers your results separately from the workshops.</p>
      ${retry.length ? '<button data-action="gaps" class="wp-primary">Retry with new readings</button>' : ""}
      <button data-action="new" class="${retry.length ? "" : "wp-primary"}">Next 3 cases</button>
      <a href="DeltaV_Study_Guide.html#waste-map" target="_blank" rel="noopener">Chapter 11 process map ↗</a>
    </section>`;
  }

  function render() {
    const card = session.round[position];
    const item = card && buildCase(card);
    dialog.innerHTML = `<div class="wp-head">
      <div><span class="wp-step">Process waste · Find the cause${card ? " · " + (position + 1) + " of " + session.round.length : ""}</span>
      <h2 id="wp-title" tabindex="-1" autofocus>${item ? item.title : "Round review"}</h2></div>
      <button data-action="close">Close</button></div>
      ${item ? `<div class="wp-grid">${board(item.original, item.choices[card.pick])}
        <section class="wp-task" tabindex="-1" aria-live="polite">${task(item, card)}</section></div>` : review()}
      <footer>${temporary ? "Progress is only available in this tab. " : ""}AI Mental Model · Offline snapshots. These comparisons do not authorize plant actions or restarts.</footer>`;
    dialog.scrollTop = 0;
    if (dialog.open) {
      const target = card && (card.pick >= 0 || card.hint) ? ".wp-task" : "#wp-title";
      dialog.querySelector(target).focus({ preventScroll: true });
      if (target === ".wp-task" && dialog.querySelector(target).getBoundingClientRect().top >
          dialog.getBoundingClientRect().bottom - 160) {
        dialog.querySelector(target).scrollIntoView({ block: "start" });
      }
    }
  }

  dialog.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    const { action, pick, why } = button.dataset;
    const card = session.round[position];
    if (action === "close") return dialog.close();
    if (action === "new" || action === "gaps") begin(action === "gaps" ? gaps() : undefined);
    else if (action === "next") position++;
    else if (action === "hint") card.hint = true;
    else if (action === "retry") card.pick = -1;
    else if (pick !== undefined) {
      card.pick = Number(pick);
      if (!buildCase(card).choices[card.pick].correct) card.miss = true;
    } else if (why !== undefined) {
      card.why = Number(why);
      if (!buildCase(card).reasons[card.why].correct) card.miss = true;
      finish(session.log, card, day());
    }
    save();
    render();
  });

  updateLauncher();
  dialog.addEventListener("close", updateLauncher);
  window.addEventListener("pageshow", updateLauncher);
  window.addEventListener("storage", updateLauncher);
  open.onclick = resume;
  if (new URLSearchParams(location.search).get("practice") === "1") resume();
})();
