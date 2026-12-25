// Only a check's last result belongs in storage. Lesson navigation is shareable in the URL.
const PharmaReview = (() => {
  "use strict";
  const key = (group, number) => group.id + "." + (number + 1);
  function counts(group, results) {
    const scores = group.checks.map((_, index) => results[key(group, index)]);
    return {
      clear: scores.filter(score => score === "clear").length,
      missed: scores.filter(score => score === "review").length,
    };
  }

  function route(groups, results, search) {
    const params = new URLSearchParams(search);
    const group = groups.find(item => item.id === params.get("topic")) ||
      groups.find(item => counts(item, results).clear < item.checks.length) || groups[0];
    const direct = Number(params.get("check")) - 1;
    const pending = group.checks.findIndex((_, i) => results[key(group, i)] !== "clear");
    const index = Number.isInteger(direct) && group.checks[direct] ? direct : Math.max(0, pending);
    return { group, index };
  }

  // Cycle in the order of the workbook, skipping resolved items when reviewing misses.
  function findNext(groups, results, group, index, reviewOnly) {
    const all = groups.flatMap(item => item.checks.map((_, i) => ({ group: item, index: i })));
    const here = all.findIndex(item => item.group === group && item.index === index);
    const ordered = all.slice(here + 1).concat(all.slice(0, here + 1));
    const state = item => results[key(item.group, item.index)];
    if (reviewOnly) return ordered.find(item => state(item) === "review");
    return ordered.find(item => !["clear", "review"].includes(state(item))) ||
      ordered.find(item => state(item) === "review");
  }

  return { key, counts, route, findNext };
})();

if (typeof module !== "undefined") module.exports = PharmaReview;
else startStudy();

function startStudy() {
  "use strict";
  const { topics, line, sources } = PharmaStudy;
  const { key, counts, route, findNext } = PharmaReview;
  const groups = [...topics, line];
  const total = groups.reduce((sum, item) => sum + item.checks.length, 0);
  const storage = "ve_pharma_study_v1";
  const results = StudyProgress.read(storage);
  const $ = id => document.getElementById(id);
  let group, index, reviewing = false, memoryOnly = false;

  function element(tag, text) {
    const item = document.createElement(tag);
    if (text !== undefined) item.textContent = text;
    return item;
  }

  function url(item, i) {
    const query = "?topic=" + item.id;
    return query + (i === undefined ? "" : "&check=" + (i + 1));
  }

  function focusAt(box, target) {
    target.focus({ preventScroll: true });
    box.scrollIntoView({ block: "start" });
  }

  function navigate(item, i, inReview = false, jump = false) {
    reviewing = inReview;
    const search = url(item, i);
    // File viewers can restrict history changes. Keep the activity usable in that case.
    try { history.pushState(null, "", search); } catch {}
    show(search, jump);
  }

  function progress() {
    let solved = 0, misses = 0;
    $("menu").replaceChildren();
    $("picker").replaceChildren();
    groups.forEach((item, n) => {
      const { clear, missed } = counts(item, results);
      solved += clear;
      misses += missed;
      const count = clear + "/" + item.checks.length;
      const link = element("a");
      link.href = url(item);
      const label = item === line ? "L3" : String(n + 1).padStart(2, "0");
      const badge = element("span", count);
      if (missed) badge.className = "missed";
      link.append(element("span", label), item.name, badge);
      if (item === group) link.setAttribute("aria-current", "page");
      link.onclick = event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        navigate(item);
      };
      $("menu").append(link);
      $("picker").add(new Option(item.name + " · " + count, item.id, false, item === group));
    });
    $("meter").max = total;
    $("meter").value = solved;
    $("total").textContent = solved + " / " + total;
    $("review").disabled = !misses;
    $("review").textContent = "Review misses (" + misses + ")";
  }

  function renderTabs() {
    $("tabs").replaceChildren(...group.checks.map((_, i) => {
      const tab = element("button", i + 1);
      const result = results[key(group, i)];
      const status = result === "clear" ? "correct" : result === "review" ? "review" : "untried";
      if (status === "correct") tab.className = "pass";
      if (status === "review") tab.className = "due";
      tab.setAttribute("aria-label", "Check " + (i + 1) + ", " + status);
      if (i === index) tab.setAttribute("aria-current", "step");
      tab.onclick = () => navigate(group, i, false, true);
      return tab;
    }));
  }

  function renderRecord() {
    $("section").textContent = group === line ? "Combined case · Line 3" :
      "Lesson " + (topics.indexOf(group) + 1) + " · " + group.name;
    document.title = group.name + " · Pharma automation · Visual Explorer";
    $("title").textContent = group.title;
    $("lead").textContent = group.lead;
    $("example").textContent = group.example;
    $("evidence").replaceChildren(...group.rows.map(([label, fact, reason], i) => {
      const row = element(reason ? "summary" : "div");
      row.append(element("strong", label), element("span", fact));
      if (!reason) return row;
      const entry = element("details");
      entry.open = i === 0;
      entry.append(row, element("p", reason));
      entry.ontoggle = expandLabel;
      return entry;
    }));
    $("expand").hidden = group === line;
    expandLabel();
    $("official").hidden = !group.official;
    if (group.official) {
      $("official").replaceChildren(element("strong", "Official DeltaV · "), group.official);
    }
    $("lesson").textContent = group.takeaway;
    $("related").href = group.related[0];
    $("related").textContent = group.related[1];
    $("sources").open = false;
    const refs = group.refs || [...new Set(topics.flatMap(item => item.refs))];
    $("reading").replaceChildren(...refs.map(id => {
      const [label, href] = sources[id];
      const link = element("a", label + " ↗");
      link.target = "_blank";
      link.rel = "noopener";
      link.href = href;
      return link;
    }));
  }

  function expandLabel() {
    $("expand").textContent = $("evidence").querySelector("details:not([open])") ?
      "Expand all" : "Collapse all";
  }

  function applyResult(correct) {
    if (!memoryOnly) Object.assign(results, StudyProgress.read(storage));
    results[key(group, index)] = correct ? "clear" : "review";
    try {
      localStorage.setItem(storage, JSON.stringify(results));
    } catch {
      memoryOnly = true;
      $("alert").textContent = "Storage is unavailable. Results will last while this page is open.";
      $("alert").hidden = false;
    }
    progress();
    renderTabs();
  }

  function grade(choice, button) {
    const check = group.checks[index];
    const correct = choice === check.correct;
    for (const option of $("options").children) option.disabled = true;
    button.className = $("feedback").className = correct ? "pass" : "due";
    applyResult(correct);
    $("feedback").hidden = false;
    $("why").textContent = check.choices[choice][1];
    $("verdict").textContent = correct ? "Correct" : "Check the evidence again";
    $("revisit").hidden = !check.topic;
    if (check.topic) {
      const source = topics.find(item => item.id === check.topic);
      $("revisit").href = url(source);
      $("revisit").textContent = "Review " + source.name;
    }
    $("retry").hidden = correct;
    const next = findNext(groups, results, group, index, reviewing);
    const same = next && next.group === group && next.index === index;
    $("next").hidden = !!same;
    if (next) {
      const miss = results[key(next.group, next.index)] === "review";
      const destination = next.group === group ? "check " + (next.index + 1) : next.group.name;
      $("next").textContent = (miss ? "Review " : "Next · ") + destination;
      $("next").onclick = () => navigate(next.group, next.index, reviewing, next.group === group);
    } else {
      const pending = findNext(groups, results, group, index, false);
      $("verdict").textContent = pending ? "Review complete" : "All " + total + " checks correct";
      $("next").textContent = pending ? "Continue studying" : "Open batch review";
      $("next").onclick = () => {
        if (pending) navigate(pending.group, pending.index);
        else location.href = "pharma.html";
      };
    }
    $("verdict").focus({ preventScroll: true });
    $("feedback").scrollIntoView({ block: "nearest" });
    $("actions").scrollIntoView({ block: "nearest" });
  }

  function ask() {
    const check = group.checks[index];
    const topic = topics.find(item => item.id === check.topic);
    $("step").textContent = (reviewing ? "Review" : topic ? topic.name : "Knowledge check") +
      " · " + (index + 1) + " of " + group.checks.length;
    renderTabs();
    $("question").textContent = check.ask;
    $("feedback").hidden = $("retry").hidden = $("next").hidden = true;
    $("options").replaceChildren(...check.choices.map(([text], i) => {
      const button = element("button");
      button.append(element("b", "ABC"[i]), text);
      button.onclick = () => grade(i, button);
      return button;
    }));
  }

  function show(search, jump = false, initial = false) {
    const selected = route(groups, results, search);
    const changed = group !== selected.group;
    group = selected.group;
    index = selected.index;
    progress();
    if (changed) renderRecord();
    ask();
    if (!initial) {
      if (jump) focusAt($("exercise"), $("question"));
      else focusAt($("title").closest("article"), $("title"));
    }
  }

  $("picker").onchange = () => navigate(groups.find(item => item.id === $("picker").value));
  $("expand").onclick = () => {
    const expand = !!$("evidence").querySelector("details:not([open])");
    for (const detail of $("evidence").children) detail.open = expand;
    expandLabel();
  };
  $("jump").onclick = event => {
    event.preventDefault();
    focusAt($("exercise"), $("question"));
  };
  $("retry").onclick = () => {
    ask();
    focusAt($("exercise"), $("question"));
  };
  $("review").onclick = () => {
    const item = findNext(groups, results, group, index, true);
    if (item) navigate(item.group, item.index, true);
  };
  window.onpopstate = () => {
    reviewing = false;
    show(location.search);
  };
  $("print").onclick = () => window.print();
  buildPharmaWorkbook(PharmaStudy, $("paper"));
  show(location.search, false, true);
}
