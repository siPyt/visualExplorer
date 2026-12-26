// Chrome's command-line PDF export omits the chapter, workshop and lab bookmarks.
// Request an outline over a private browser pipe and finish the new file before replacing it.
const { spawn } = require("node:child_process");
const { once } = require("node:events");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

// Chromium expands the guide's sibling links to the author's file:/// path.
// Keep each URI relative to the PDF. PDF whitespace before the opening
// parenthesis preserves all byte offsets in Chromium's cross-reference table.
function makeLinksRelative(pdf, input) {
  const root = pathToFileURL(path.dirname(input) + path.sep).href.replace(/[()\\]/g, "\\$&");
  const absolute = Buffer.from("/URI (" + root);
  const relative = Buffer.from("/URI " + " ".repeat(root.length) + "(");
  const bytes = fs.readFileSync(pdf);
  let offset = bytes.indexOf(absolute);
  if (offset === -1) return;
  while (offset !== -1) {
    relative.copy(bytes, offset);
    offset = bytes.indexOf(absolute, offset + absolute.length);
  }
  fs.writeFileSync(pdf, bytes);
}

async function printGuide(browser, input, output) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "ve-guide-"));
  const staged = output + "." + process.pid + ".tmp";
  const chrome = spawn(browser, [
    "--headless=new", "--disable-gpu", "--no-first-run", "--disable-background-networking",
    "--remote-debugging-pipe", "--user-data-dir=" + profile, "about:blank",
  ], { stdio: ["ignore", "ignore", "ignore", "pipe", "pipe"], windowsHide: true });
  const pending = new Map();
  let partial = "";
  let id = 0;
  let sessionId;
  chrome.stdio[4].setEncoding("utf8").on("data", data => {
    const frames = (partial + data).split("\0");
    partial = frames.pop();
    for (const frame of frames) {
      const message = JSON.parse(frame);
      pending.get(message.id)?.(message);
      pending.delete(message.id);
    }
  });

  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(Error(method + " timed out")), 120000);
      pending.set(++id, message => {
        clearTimeout(timer);
        if (message.error) reject(Error(message.error.message));
        else resolve(message.result);
      });
      chrome.stdio[3].write(JSON.stringify({ id, sessionId, method, params }) + "\0");
    });
  }

  const closed = once(chrome, "close");
  try {
    const { targetInfos } = await send("Target.getTargets");
    const page = targetInfos.find(target => target.type === "page");
    ({ sessionId } = await send("Target.attachToTarget", {
      targetId: page.targetId, flatten: true,
    }));
    await send("Page.navigate", { url: pathToFileURL(input).href });
    for (let attempt = 0; ; attempt++) {
      const { result } = await send("Runtime.evaluate", {
        expression: "document.readyState === 'complete' && " +
          "document.querySelectorAll('.lab-learn').length === 830 && document.fonts.ready.then(() => true)",
        awaitPromise: true,
      });
      if (result?.value === true) break;
      if (attempt >= 150) throw Error("Guide did not load all 830 step explanations");
      await new Promise(resolve => setTimeout(resolve, 200));
    }
    const { stream } = await send("Page.printToPDF", {
      preferCSSPageSize: true, printBackground: true, displayHeaderFooter: false,
      generateDocumentOutline: true, transferMode: "ReturnAsStream",
    });
    let chunk;
    do {
      chunk = await send("IO.read", { handle: stream, size: 512 * 1024 });
      fs.appendFileSync(staged, Buffer.from(chunk.data, chunk.base64Encoded ? "base64" : "utf8"));
    } while (!chunk.eof);
    await send("IO.close", { handle: stream });
    makeLinksRelative(staged, input);
    fs.renameSync(staged, output);
  } finally {
    sessionId = undefined;
    if (chrome.exitCode === null) await send("Browser.close").catch(() => chrome.kill());
    await closed;
    fs.rmSync(staged, { force: true });
    try {
      await fs.promises.rm(profile, { force: true, recursive: true, maxRetries: 8 });
    } catch (error) {
      console.warn("Temporary browser profile cleanup failed", error.message);
    }
  }
}

printGuide(...process.argv.slice(2)).catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
