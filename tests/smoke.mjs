// Browser smoke test: loads the screener in headless Chrome and fails if the
// page doesn't work. Run against a local server in CI before deploying, and
// against the live site afterwards.
//
//   node tests/smoke.mjs <url> [--expect-version <hash>]
//
// --expect-version checks that every local script and stylesheet is requested
// with ?v=<hash>, i.e. that the deploy stamped asset versions and the live
// page isn't serving stale HTML.
//
// Needs Node 22+ (global WebSocket) and Chrome. Set CHROME to the binary path
// if it isn't in the usual place.

import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const args = process.argv.slice(2);
const url = args[0];
const vi = args.indexOf("--expect-version");
const expectVersion = vi >= 0 ? args[vi + 1] : null;
if (!url) {
  console.error("usage: node tests/smoke.mjs <url> [--expect-version <hash>]");
  process.exit(2);
}

const chromePath = process.env.CHROME || [
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/google-chrome-stable",
  "/usr/bin/chromium",
].find(existsSync);
if (!chromePath) { console.error("Chrome not found; set CHROME"); process.exit(2); }

const port = 9300 + Math.floor(Math.random() * 500);
const profile = mkdtempSync(join(tmpdir(), "smoke-"));
const chrome = spawn(chromePath, [
  "--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
  "--no-first-run", "--no-default-browser-check", "--window-size=1400,900",
  ...(process.env.CI ? ["--no-sandbox"] : []),
  "about:blank",
], { stdio: "ignore" });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const origin = new URL(url).origin;
const failures = [];
const fail = (msg) => failures.push(msg);
const requested = [];   // same-origin URLs the page requested
let ws, nextId = 0;
const pending = new Map();

async function connect() {
  for (let i = 0; i < 100; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const page = list.find((t) => t.type === "page");
      if (page) {
        ws = new WebSocket(page.webSocketDebuggerUrl);
        await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
        ws.onmessage = (ev) => onMessage(JSON.parse(ev.data));
        return;
      }
    } catch {}
    await sleep(200);
  }
  throw new Error("could not connect to Chrome");
}

function onMessage(m) {
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; }
  const p = m.params;
  switch (m.method) {
    case "Runtime.exceptionThrown":
      fail(`page exception: ${p.exceptionDetails.exception?.description || p.exceptionDetails.text}`);
      break;
    case "Runtime.consoleAPICalled":
      if (p.type === "error" || p.type === "warning")
        fail(`console ${p.type}: ${p.args.map((a) => a.value ?? a.description).join(" ")}`);
      break;
    case "Network.requestWillBeSent":
      if (p.request.url.startsWith(origin)) requested.push(p.request.url);
      break;
    case "Network.responseReceived":
      // The browser asks for /favicon.ico by itself; it isn't part of the page.
      if (p.response.url.startsWith(origin) && p.response.status >= 400 &&
          new URL(p.response.url).pathname !== "/favicon.ico")
        fail(`HTTP ${p.response.status} for ${p.response.url}`);
      break;
    case "Network.loadingFailed":
      if (!p.canceled) fail(`request failed: ${p.errorText} (${p.requestId})`);
      break;
  }
}

const send = (method, params = {}) => new Promise((resolve) => {
  const id = ++nextId;
  pending.set(id, resolve);
  ws.send(JSON.stringify({ id, method, params }));
});
async function evaluate(expression) {
  const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (r.result?.exceptionDetails) throw new Error(`evaluate: ${r.result.exceptionDetails.text}`);
  return r.result.result.value;
}
async function hover(selector) {
  const c = await evaluate(`(() => { const e = document.querySelector(${JSON.stringify(selector)});
    if (!e) return null; e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect();
    return { x: r.left + Math.min(r.width / 2, 40), y: r.top + r.height / 2 }; })()`);
  if (!c) { fail(`no element to hover: ${selector}`); return null; }
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: c.x, y: c.y });
  await sleep(500);
  return evaluate(`(() => { const t = document.getElementById("tooltip");
    return t && t.classList.contains("on")
      ? { title: t.querySelector(".tooltip-title").textContent, body: t.querySelector(".tooltip-body").textContent }
      : null; })()`);
}

async function waitFor(expression, ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await evaluate(expression)) return true;
    await sleep(200);
  }
  return false;
}

try {
  await connect();
  await send("Runtime.enable");
  await send("Network.enable");
  // A fresh profile already has an empty cache; this also bypasses any service worker.
  await send("Network.setCacheDisabled", { cacheDisabled: true });
  await send("Emulation.setDeviceMetricsOverride", { width: 1400, height: 900, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url });

  if (!(await waitFor(`document.querySelectorAll("#screen-table tbody tr").length > 0`, 20000)))
    fail("screener table never rendered any rows");
  // descriptions.json loads after the table; give it a moment.
  await waitFor(`document.querySelector("#screen-table td.name[data-tip-title]") !== null`, 5000);

  const page = await evaluate(`({
    rows: document.querySelectorAll("#screen-table tbody tr").length,
    meta: document.getElementById("meta-bar")?.textContent || "",
    error: document.querySelector(".error")?.textContent || "",
    headers: document.querySelectorAll("#screen-table th").length,
    headersWithTip: document.querySelectorAll("#screen-table th[data-tip]").length,
    namesWithDesc: document.querySelectorAll("#screen-table td.name[data-tip-title]").length,
    assets: [...document.querySelectorAll("script[src], link[rel=stylesheet]")]
      .map(e => e.getAttribute("src") || e.getAttribute("href"))
      .filter(u => !/^(https?:)?\\/\\//.test(u)),
  })`);

  if (page.error) fail(`page shows an error: ${page.error}`);
  if (!page.headers || page.headersWithTip !== page.headers)
    fail(`${page.headers - page.headersWithTip} of ${page.headers} column headers have no tooltip`);
  if (page.rows > 0 && page.namesWithDesc / page.rows < 0.9)
    fail(`only ${page.namesWithDesc} of ${page.rows} company names have a description`);

  const headerTip = await hover('#screen-table th[data-key="_score"]');
  if (!headerTip?.body) fail("hovering the Score header showed no tooltip");
  const nameTip = await hover("#screen-table tbody tr td.name");
  if (!nameTip?.body) fail("hovering a company name showed no tooltip");

  if (expectVersion) {
    for (const a of page.assets)
      if (!a.endsWith(`?v=${expectVersion}`)) fail(`asset not versioned with ${expectVersion}: ${a}`);
  } else {
    for (const a of page.assets)
      if (!/\?v=[\w-]+$/.test(a)) fail(`asset has no ?v= version, so browsers may cache it across deploys: ${a}`);
  }

  console.log(`rows=${page.rows} headers=${page.headers} descriptions=${page.namesWithDesc} ` +
    `assets=${page.assets.join(",")}`);
  console.log(`requests: ${requested.length} same-origin`);
} catch (e) {
  fail(String(e));
} finally {
  chrome.kill();
  try { rmSync(profile, { recursive: true, force: true }); } catch {}
}

if (failures.length) {
  console.error(`SMOKE TEST FAILED (${url}):\n  - ` + failures.join("\n  - "));
  process.exit(1);
}
console.log(`Smoke test passed: ${url}`);
