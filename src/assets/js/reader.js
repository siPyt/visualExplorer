(() => {
  "use strict";
  const byId = id => document.getElementById(id);
  const rail = byId("sgNavRail");
  const search = byId("sgNavSearch");
  const matches = byId("sgMatches");
  const list = byId("sgRailList");
  const counter = byId("sgResultsCount");
  const launcher = byId("sgNavFab");
  const wide = matchMedia("(min-width: 1320px)");
  const groups = [...list.querySelectorAll(".sg-nav-grp")];
  const clean = text => text.trim().replace(/\s+/g, " ");

  // The index supplies the same learning question on screen and on every
  // printed sheet. A named page runs up to the next chapter or appendix.
  const routes = [...document.querySelectorAll("#master-toc [data-running]")];
  const runningHeads = document.createElement("style");
  runningHeads.media = "print";
  runningHeads.textContent = routes.map((row, i) => {
    const id = row.querySelector("a").hash;
    const title = JSON.stringify(row.dataset.running);
    const question = JSON.stringify(row.cells[1].textContent);
    return `body > ${id}, body > ${id} ~ * { page: lesson${i}; }
      @page lesson${i} {
        @top-left { content: ${title}; }
        @bottom-left { content: ${question}; }
      }`;
  }).join("\n");
  document.head.append(runningHeads);

  function link(href, title) {
    const node = document.createElement("a");
    node.href = href;
    node.textContent = title;
    return node;
  }

  // The same question and observation follow the same numbered action in both tools.
  for (const lab of document.querySelectorAll("li[id^='lab-']")) {
    const [question, ...notes] = labLessons[lab.id.slice(4)];
    const title = lab.querySelector(":scope > strong");
    const name = lab.querySelector(".lab-start a").textContent.replace(/^Open lab/i, "Lab");
    const heading = document.createElement("strong");
    heading.className = "lab-question";
    heading.textContent = name + " · " + question;
    heading.setAttribute("role", "heading");
    heading.setAttribute("aria-level", "4");
    lab.prepend(heading);
    if (title) {
      title.classList.add("lab-original");
      lab.querySelector(".lab-notes summary")?.after(title);
    }
    lab.querySelectorAll(".lab-route ol > li").forEach((step, i) => {
      const observation = document.createElement("span");
      observation.className = "lab-learn";
      observation.textContent = notes[i];
      step.append(observation);
    });
  }

  for (const [i, answer] of document.querySelectorAll(".worked-ans").entries()) {
    const button = document.createElement("button");
    button.className = "answer-toggle no-print";
    answer.id ||= "worked-answer-" + i;
    button.setAttribute("aria-controls", answer.id);
    function toggle(visible) {
      button.setAttribute("aria-expanded", visible);
      button.textContent = visible ? "Hide worked answer" : "Show worked answer";
      answer.classList.toggle("concealed", !visible);
    }
    button.onclick = () => toggle(answer.classList.contains("concealed"));
    toggle(false);
    answer.before(button);
  }

  const chapters = [...document.querySelectorAll("body > h2[id]")];
  const waste = "index.html?tour=waste";
  for (const [i, chapter] of chapters.slice(0, 16).entries()) {
    const actions = document.createElement("nav");
    actions.className = "reading-start chapter-tools no-print";
    const next = link("", "");
    next.dataset.nextLab = i;
    const read = document.createElement("label");
    const check = document.createElement("input");
    check.type = "checkbox";
    check.dataset.sgread = i;
    read.append(check, " Mark chapter read");
    if (i === 11) actions.append(link(waste, "Walk through a waste batch"),
      link(waste + "&practice=1", "Find the cause · 3 practice cases"));
    const build = { 1: "charge", 4: "charge", 7: "header", 11: "waste" }[i];
    if (build) actions.append(link("build.html#" + build, "Build and test the logic"));
    actions.append(next, link("predict.html?ch=" + i, "Predict a result"), read);
    const goal = document.createElement("p");
    goal.className = "chapter-goal no-print";
    const page = routes[i].querySelector("[data-page]").dataset.page;
    goal.append(routes[i].cells[1].textContent, link("#master-toc", "Study index"),
      link("DeltaV_Study_Guide.pdf#page=" + page, "PDF p. " + page));
    actions.prepend(goal);
    chapter.after(actions);
  }
  const progressLinks = [...document.querySelectorAll("[data-next-lab]")];
  // Use the same answer below the question on screen and in a separate key on paper.
  for (const [i, question] of document.querySelectorAll(".self-test li").entries()) {
    const answer = byId("key-" + (i + 1));
    const details = document.createElement("details");
    const summary = document.createElement("summary");
    summary.textContent = "Check answer " + (i + 1);
    const explanation = document.createElement("div");
    for (const child of [...answer.childNodes].slice(1)) {
      explanation.append(child.cloneNode(true));
    }
    details.className = "no-print";
    details.append(summary, explanation);
    question.append(details);
  }
  document.querySelector(".self-key").classList.add("key-on-paper");
  function sync() {
    const progress = StudyProgress.snapshot();
    progressLinks.forEach((next, i) => {
      const { hits, total, lab, read } = progress[i];
      next.href = lab.href;
      next.textContent = (hits === total ? "Replay labs" : hits ? "Continue labs" : "Start labs")
        + " · " + hits + "/" + total + " checks";
      next.nextElementSibling.nextElementSibling.querySelector("input").checked = read;
    });
  }
  sync();
  for (const event of ["focus", "storage", "pageshow"]) window.addEventListener(event, sync);
  document.addEventListener("change", event => {
    if (event.target.matches("[data-sgread]")) sync();
  });

  // Group the text under the nearest heading so matches land at a readable section,
  // including unnumbered headings, tables, diagrams, appendices and individual labs.
  const entries = [];
  let section = "Start";
  function add(node, heading, extra = "") {
    const title = clean(heading.textContent);
    // Prefer the existing section anchor when a heading lives inside a wrapper.
    const target = node.id || !heading.id ? node : heading;
    if (!target.id) target.id = "reading-" + entries.length;
    entries.push({ node: target, title, section, text: extra + " " + clean(node.textContent) });
  }
  for (const node of document.body.children) {
    if (node === launcher) break;
    if (node.matches(".no-print, script")) continue;
    if (node.matches("h2")) {
      section = /^ch\d+$/.test(node.id) ? "Ch. " + node.id.slice(2) :
        node.textContent.split(":")[0];
      add(node, node, groups.find(g => g.dataset.navch === node.id)?.dataset.search || "");
    } else if (node.matches(".workshop")) {
      const heading = node.querySelector(".ws-title");
      heading.setAttribute("role", "heading");
      heading.setAttribute("aria-level", "3");
      add(node, heading);
      entries.at(-1).text = node.querySelector(".workshop-setup").textContent;
      for (const lab of node.querySelectorAll("li[id^='lab-']")) {
        add(lab, lab.querySelector(".lab-question"), lab.id);
      }
    } else if (node.matches(".self-test")) {
      for (const question of node.children) {
        add(question, question, "Appendix B question " + question.id.slice(6));
        entries.at(-1).title = "Question " + question.id.slice(6) + " · " +
          clean(question.textContent.split("Check answer ")[0]).slice(0, 95);
      }
    } else if (node.matches("h3,h4,h5,.ph-lesson,.v75-oral-dissect-card,.check-box,.doc-header,.waste-map,.batch-trace,.first-check,.last-check")) {
      add(node, node.querySelector("h1,h2,h3,h4,.box-head,strong") || node);
    } else if (node.matches(".self-key")) {
      continue;
    } else if (entries.length) {
      entries.at(-1).text += " " + clean(node.textContent);
    }
  }
  for (const entry of entries) {
    entry.titleKey = entry.title.toLowerCase();
    entry.key = (entry.section + " " + entry.title + " " + entry.text).toLowerCase();
  }

  function showResults() {
    const query = clean(search.value).toLowerCase();
    matches.hidden = !query;
    list.hidden = !!query;
    counter.textContent = "";
    matches.replaceChildren();
    if (!query) return;
    const parts = query.split(" ");
    const results = entries.filter(entry => parts.every(word => entry.key.includes(word)));
    const rank = entry => entry.titleKey.includes(query) ? 0 :
      parts.every(word => entry.titleKey.includes(word)) ? 1 :
      entry.key.includes(query) ? 2 : 3;
    results.sort((a, b) => rank(a) - rank(b));
    counter.textContent = results.length ? results.length + " matches · Enter opens first" :
      "No matches. Try a lab number or one term.";
    const batch = document.createDocumentFragment();
    for (const entry of results) {
      const item = link("#" + entry.node.id, entry.title);
      const label = document.createElement("small");
      label.textContent = entry.section;
      item.prepend(label);
      const pos = entry.text.toLowerCase().indexOf(parts[0]);
      if (rank(entry) >= 2 && pos >= 0) {
        const excerpt = document.createElement("span");
        excerpt.textContent = (pos > 30 ? "…" : "") +
          entry.text.slice(Math.max(0, pos - 30), pos + 78) + "…";
        item.append(excerpt);
      }
      batch.append(item);
    }
    matches.append(batch);
    matches.scrollTop = 0;
  }

  function toggleRail(open) {
    document.body.classList.toggle("sg-rail-open", open);
    launcher.setAttribute("aria-expanded", open);
    if (!open) launcher.focus({ preventScroll: true });
  }
  toggleRail(wide.matches);
  launcher.onclick = () => { toggleRail(true); search.focus(); };
  byId("sgNavClose").onclick = () => toggleRail(false);
  search.oninput = showResults;
  search.onkeydown = event => {
    if (event.key === "Enter") matches.querySelector("a")?.click();
    if (event.key === "ArrowDown") matches.querySelector("a")?.focus();
  };
  rail.addEventListener("click", event => {
    if (event.target.closest('a[href^="#"]') && !wide.matches) toggleRail(false);
  });
  document.addEventListener("keydown", event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === "/" && !event.target.closest("input,textarea,[contenteditable]")) {
      event.preventDefault();
      toggleRail(true);
      search.select();
    }
    if (event.key === "Escape" && document.body.classList.contains("sg-rail-open")) {
      event.preventDefault();
      if (search.value) {
        search.value = "";
        showResults();
        search.focus();
      } else toggleRail(false);
    }
  });

  const bookmarkKey = "ve_reading_v1";
  const resume = byId("resumeReading");
  function mark(entry) {
    resume.href = "#" + entry.node.id;
    resume.textContent = "Resume · " + entry.title.slice(0, 72);
    resume.hidden = false;
  }
  const last = StudyProgress.read(bookmarkKey);
  const saved = entries.find(e => e.node.id === last.id && e.title === last.title);
  if (saved) mark(saved);
  let bookmarkTimer;
  function onScroll() {
    const full = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    byId("sgRailProgBar").style.width = Math.min(100, scrollY * 100 / full) + "%";
    const active = chapters.findLast(ch => ch.getBoundingClientRect().top <= 120);
    for (const group of groups) {
      group.classList.toggle("active", group.dataset.navch === (active?.id || "master-toc"));
    }
    const chapter = active?.id.match(/^ch(\d+)$/)?.[1] || 0;
    const deep = byId("sgLaunchActiveDd");
    deep.href = "index.html?dd=" + chapter;
    deep.textContent = "Ch. " + chapter + " simulator";
    clearTimeout(bookmarkTimer);
    if (!active) return;
    bookmarkTimer = setTimeout(() => {
      const entry = entries.findLast(e => e.node.getBoundingClientRect().top <= 120);
      if (!entry) return;
      mark(entry);
      try {
        localStorage.setItem(bookmarkKey, JSON.stringify({ id: entry.node.id, title: entry.title }));
      } catch { /* The resume link still works until the tab closes. */ }
    }, 350);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
})();
