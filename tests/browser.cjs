const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const root = path.join(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");

// Run the actual app in a clean desktop browser, including its script and stylesheet assets.
function browserTest(file, exercise, width = 1280, query = "", timeout = 60000) {
  const browser = [
    process.env.CHROME_PATH,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "/usr/bin/google-chrome", "/usr/bin/chromium",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ].find(value => value && fs.existsSync(value));
  assert.ok(browser, "Set CHROME_PATH to the local Chrome or Edge executable");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ve-predictions-"));
  try {
    const base = pathToFileURL(root + path.sep).href;
    const html = read(file).replace("<head>", '<head><base href="' + base + '">');
    const testPage = path.join(dir, file);
    const script = `<script>
      window.addEventListener('load', () => {
        try {
          (${exercise})(function check(value, label) { if (!value) throw Error(label) });
          document.body.textContent = "TEST_PASSED";
        } catch (error) {
          document.body.textContent = "TEST_FAILED " + error.stack;
        }
      });
    </script>`;
    fs.writeFileSync(testPage, html.replace("</body>", () => script + "</body>"));
    const result = spawnSync(browser, [
      "--headless=new", "--disable-gpu", "--no-first-run", "--disable-background-networking",
      "--user-data-dir=" + path.join(dir, "profile"), "--window-size=" + width + ",860",
      "--dump-dom", pathToFileURL(testPage).href + query,
    ], { encoding: "utf8", windowsHide: true, maxBuffer: 8000000, timeout });
    if (result.error) throw result.error;
    assert.equal(result.status, 0, result.stderr.slice(-500));
    const output = result.stdout.split(/<body[^>]*>/).at(-1).slice(0, 600);
    assert.ok(output.includes("TEST_PASSED"), output);
  } finally {
    if (path.dirname(dir) === os.tmpdir() && path.basename(dir).startsWith("ve-predictions-")) {
      fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
    }
  }
}

module.exports = browserTest;
