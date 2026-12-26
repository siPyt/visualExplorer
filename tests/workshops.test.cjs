// Run with node --test tests/workshops.test.cjs. No browser extensions or network required.
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { test } = require("node:test");

const root = path.resolve(__dirname, "..");
const explorer = fs.readFileSync(path.join(root, "index.html"), "utf8");
const guide = fs.readFileSync(path.join(root, "DeltaV_Study_Guide.html"), "utf8");
const routes = [...guide.matchAll(/<li id="lab-(\w+)"[\s\S]*?<\/ol>\s*<div class="finding">.*?<\/div>/g)]
  .map(m => m[0]);

test("each lab opens from the book and has a unique section link and numbered actions", () => {
  assert.equal(routes.length, 197);
  assert.equal(new Set(routes.map(route => route.match(/id="(.*?)"/)[1])).size, routes.length);
  for (const route of routes) {
    const [, lab] = route.match(/id="lab-(\w+)"/);
    const [, section] = route.match(/href="#(study-[\w.]+)"/);
    assert.ok(route.includes("&amp;lab=" + lab + '"'), lab);
    assert.equal(guide.split('id="' + section + '"').length, 2, section);
    assert.ok(route.includes('class="where"'), lab);
  }
});

// Runs after the actual app script, using a fresh profile so the learner's scores stay intact.
function exerciseLabs(routes) {
  const check = (condition, message) => {
    if (!condition) throw Error(message);
  };
  const get = selector => document.querySelector(selector);
  function change(node, value) {
    node.value = value;
    node.dispatchEvent(new Event(node.type === "range" ? "input" : "change", { bubbles: true }));
  }
  function clickTarget(node) {
    const b = node.getBoundingClientRect();
    // A wire, table and hollow group each have different hit areas.
    for (const y of [.5, .1, .9, .2, .8, .35, .65, .04, .96]) {
      for (const x of [.5, .1, .9, .3, .7, .2, .8, .05, .95]) {
        const hit = document.elementFromPoint(b.left + b.width * x, b.top + b.height * y);
        if (hit?.closest("[data-id],button") === node) {
          hit.dispatchEvent(new MouseEvent("click", { bubbles: true }));
          return;
        }
      }
    }
    throw Error("No clickable point on " + node.outerHTML.slice(0, 120));
  }

  let context = "opening the runner";
  let actions = 0;
  try {
    get("#btnLabRunner").click();
    check(get("#selLab").value === "0a1", context);
    get('[data-tab="p1"]').click();
    get('[data-loadlab="return"]').click();
    check(state.tab === "p5" && labRun.index === 0, "Wrong tab recovery");
    get('[data-loadlab="find"]').click();
    check(document.activeElement.id === "btnOffline", "Find control did not focus Off-Line");
    get("#btnCloseLabRunner").click();
    check(!get(".lab-focus-ctrl"), "Highlight left after closing runner");
    get("#btnLabRunner").click();

    const parsed = new DOMParser().parseFromString("<ol>" + routes.join("") + "</ol>", "text/html");
    for (const lab of [...parsed.querySelectorAll("body > ol > li")].reverse()) {
      const query = new URL(lab.querySelector("a").href, location.href).searchParams;
      const id = query.get("lab");
      context = id;
      if (state.activeWs !== query.get("ws")) change(get("#selWorkshop"), query.get("ws"));
      change(get("#selLab"), id);
      check(state.activeLabId === id, "Deep link loaded another lab");
      check(get(".lr-meaning a").hash === lab.querySelector(".finding a").hash, "Reading link");
      check(get(".lr-meaning p").textContent === lab.querySelector(".finding").lastChild.textContent.trim(),
        "Takeaway differs from book");

      const steps = [...lab.querySelectorAll(".lab-route li")];
      check(steps.length === labRun.actions.length, "Action count differs from book");
      for (const [i, step] of steps.entries()) {
        context = id + " step " + (i + 1);
        const node = labRun.target;
        check(node && node.getBoundingClientRect().width, "Missing or hidden target");
        const cue = get(".lr-action").textContent.replace(/\s+/g, " ");
        const instruction = step.lastChild.textContent.trim();
        check(cue.startsWith(instruction), "Expected " + instruction + " but saw " + cue);
        get('[data-loadlab="find"]').click();
        if (node.type === "range" || node.tagName === "SELECT") {
          const value = labRun.actions[i].split("=")[1];
          check(node.value !== value, "Choice was already selected");
          change(node, value);
        } else {
          clickTarget(node);
        }
        check(labRun.index === i + 1, "Action failed to advance");
        actions++;
      }
      check(!get(".lr-check.todo"), "Missing checkpoint");
    }
    check(Object.keys(state.wsDoneChecks).length === 536, "Incomplete coverage");
    check(actions === 830, "Wrong action count");
    get("#btnWsResetProg").click();
    check(get(".lr-check.todo") && labRun.index === 0, "Reset failed");
    document.body.textContent = "WORKSHOPS_PASSED";
  } catch (error) {
    document.body.textContent = context + " " + error.message;
  }
}

test("all actions are reachable and earn the 536 checks in reverse lab order", () => {
  const browser = [
    process.env.CHROME_PATH,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "/usr/bin/google-chrome", "/usr/bin/chromium",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ].find(file => file && fs.existsSync(file));
  assert.ok(browser, "Set CHROME_PATH to a Chrome or Edge executable");
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "ve-workshops-"));
  try {
    const file = path.join(temp, "test.html");
    const data = JSON.stringify(routes).replaceAll("<", "\\u003c");
    const script = "<script>(" + exerciseLabs.toString() + ")(" + data + ")</script>";
    const base = pathToFileURL(root + path.sep).href;
    fs.writeFileSync(file, explorer.replace("<head>", '<head><base href="' + base + '">')
      .replace("</body>", () => script + "</body>"));
    const result = spawnSync(browser, [
      "--headless=new", "--disable-background-networking", "--no-first-run",
      "--disable-gpu", "--window-size=1280,820", "--user-data-dir=" + path.join(temp, "profile"),
      "--dump-dom", file,
    ], { encoding: "utf8", windowsHide: true, maxBuffer: 5000000, timeout: 120000 });
    if (result.error) throw result.error;
    assert.equal(result.status, 0, result.stderr.slice(-500));
    const output = result.stdout.split("<body>")[1]?.slice(0, 300);
    assert.ok(output?.includes("WORKSHOPS_PASSED"), output);
  } finally {
    if (path.dirname(temp) === os.tmpdir() && path.basename(temp).startsWith("ve-workshops-")) {
      fs.rmSync(temp, { recursive: true, force: true, maxRetries: 3 });
    }
  }
});
