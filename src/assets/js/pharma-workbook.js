// Each lesson fits one Letter sheet. All prompts precede the removable answer key.
function buildPharmaWorkbook(study, paper) {
  "use strict";
  const { topics, line, sources } = study;
  paper.replaceChildren();
  function add(parent, tag, text, style) {
    const elem = document.createElement(tag);
    if (text) elem.textContent = text;
    if (style) elem.className = style;
    parent.append(elem);
    return elem;
  }

  function sheet(section, title) {
    const page = add(paper, "section");
    const header = add(page, "div", "Visual Explorer · " + section, "tag");
    add(header, "span", "Pharma automation · " + paper.children.length);
    add(page, "h1", title);
    return page;
  }

  function record(page, topic) {
    add(page, "p", topic.lead);
    add(page, "h2", topic.example);
    for (const [label, fact, note] of topic.rows) {
      const row = add(page, "article");
      add(row, "b", label);
      add(row, "p", fact, "fact");
      if (note) add(row, "p", note);
    }
    if (topic.official) add(page, "p", "Official DeltaV · " + topic.official);
    add(page, "p", topic.takeaway);
  }

  function prompt(page, check, label) {
    add(page, "h3", label + " · " + check.ask);
    const answers = add(page, "ol");
    answers.type = "A";
    for (const [text] of check.choices) add(answers, "li", text);
  }

  topics.forEach((topic, i) => {
    const page = sheet("Lesson " + (i + 1) + " · " + topic.name, topic.title);
    record(page, topic);
    topic.checks.forEach((check, j) => prompt(page, check, (i + 1) + "." + (j + 1)));
    const refs = add(page, "p", "Further reading · ", "refs");
    topic.refs.forEach((id, j) => {
      if (j) refs.append("  /  ");
      const [title, href] = sources[id];
      add(refs, "a", title).href = href;
    });
    add(page, "p", "AI Mental Model · Fictional training records. Follow approved site procedures.");
  });

  const report = sheet("Combined case · Records", line.title);
  record(report, line);
  add(report, "h2", "Record notes");
  add(report, "p", "Which times match? Which entries identify a person, task or run? " +
    "Underline facts you can verify. List any evidence you still need.");
  for (let i = 0; i < 8; i++) add(report, "div", "", "rule");
  add(report, "p", "Keep this page beside the next sheet. The seven decisions use the same records.");
  const questions = sheet("Combined case · Decisions", "Line 3 · Job K63");
  line.checks.forEach((check, i) => prompt(questions, check, "K" + (i + 1)));
  add(questions, "p", "Use the record on page 8. Remove the following pages for independent study.");

  function solution(page, check, label) {
    const item = add(page, "article");
    const [text, why] = check.choices[check.correct];
    add(item, "h3", label + " · " + "ABC"[check.correct] + " · " + text);
    add(item, "p", why);
  }

  for (const start of [0, 4]) {
    const page = sheet("Answer key", start === 0 ? "Lessons 1–4" : "Lessons 5–7");
    topics.slice(start, start + 4).forEach((topic, i) => {
      const n = start + i + 1;
      add(page, "h2", n + " · " + topic.name);
      topic.checks.forEach((check, j) => solution(page, check, n + "." + (j + 1)));
    });
    add(page, "p", "For feedback on other choices, open the lesson in Visual Explorer.");
  }

  const answers = sheet("Answer key", "Line 3 · Worked decisions");
  line.checks.forEach((check, i) => solution(answers, check, "K" + (i + 1)));
  add(answers, "p", "Training only. Source links on the lesson sheets distinguish U.S. rules " +
    "and guidance from international reading. Check applicability with the site quality unit.");
}
