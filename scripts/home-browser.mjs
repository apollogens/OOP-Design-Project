import { strict as assert } from "node:assert";
import { Buffer } from "node:buffer";
import { spawn } from "node:child_process";
import { once } from "node:events";
import {
  mkdir,
  mkdtemp,
  realpath,
  rename,
  rm,
  writeFile,
} from "node:fs/promises";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { URL, fileURLToPath } from "node:url";

const origin = new URL(process.argv[2] ?? "http://127.0.0.1:3000");
assert(
  origin.protocol === "http:" &&
    origin.hostname === "127.0.0.1" &&
    origin.pathname === "/" &&
    !origin.search &&
    !origin.hash &&
    !origin.username &&
    !origin.password,
  "Use an HTTP origin on 127.0.0.1",
);

const root = await realpath(fileURLToPath(new URL("../", import.meta.url)));
const captureFolder = process.argv[3] ?? "phase-02";
assert(
  /^phase-[\d.]+$/.test(captureFolder),
  "Use a phase name (for example phase-02.1) for the capture folder",
);
let output = root;

for (const part of [".local", "qa", captureFolder]) {
  output = join(output, part);
  await mkdir(output).catch((error) => {
    if (error.code !== "EEXIST") throw error;
  });
  assert.equal(
    await realpath(output),
    output,
    "Test output must stay in the workspace",
  );
}

const profile = await mkdtemp(join(output, "profile-"));
const chrome = spawn(
  process.env.CHROME_BIN ??
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  [
    "--headless",
    "--remote-debugging-pipe",
    "--disable-background-networking",
    "--disable-breakpad",
    "--disable-crash-reporter",
    "--disable-component-update",
    "--no-first-run",
    "--no-default-browser-check",
    "--use-mock-keychain",
    "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1",
    `--user-data-dir=${profile}`,
    "about:blank",
  ],
  { stdio: ["ignore", "ignore", "pipe", "pipe", "pipe"] },
);
chrome.stderr.resume();

const requests = new Map();
const events = [];
let buffer = "";
let sequence = 0;
let sessionId;
let browserError;

function closeConnection(error) {
  browserError = error;
  for (const { reject } of requests.values()) reject(error);
  requests.clear();
}

chrome.once("error", closeConnection);
chrome.stdio[3].on("error", closeConnection);
chrome.stdio[4].on("error", closeConnection);
chrome.once("exit", () => closeConnection(new Error("Chrome closed")));
chrome.stdio[4].setEncoding("utf8").on("data", (chunk) => {
  buffer += chunk;
  for (let end = buffer.indexOf("\0"); end >= 0; end = buffer.indexOf("\0")) {
    const message = JSON.parse(buffer.slice(0, end));
    buffer = buffer.slice(end + 1);
    if (!message.id) {
      events.push(message);
      continue;
    }

    const request = requests.get(message.id);
    requests.delete(message.id);
    if (message.error) {
      request?.reject(new Error(JSON.stringify(message.error)));
    } else {
      request?.resolve(message.result);
    }
  }
});

async function send(method, params = {}) {
  if (browserError) throw browserError;
  const id = ++sequence;
  const request = new Promise((resolve, reject) => {
    requests.set(id, { resolve, reject });
    chrome.stdio[3].write(
      JSON.stringify({ id, method, params, sessionId }) + "\0",
    );
  });
  const timer = new globalThis.AbortController();

  try {
    return await Promise.race([
      request,
      delay(10_000, null, { signal: timer.signal }).then(() => {
        throw new Error(`Chrome command timed out: ${method}`);
      }),
    ]);
  } finally {
    timer.abort();
    requests.delete(id);
  }
}

async function evaluate(expression) {
  const evaluation = await send("Runtime.evaluate", {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  assert(
    !evaluation.exceptionDetails,
    JSON.stringify(evaluation.exceptionDetails),
  );
  return evaluation.result.value;
}

async function until(description, condition) {
  for (let attempt = 0; attempt < 160; attempt++) {
    if (await condition()) return;
    await delay(25);
  }
  throw new Error(`Timed out waiting for ${description}`);
}

async function navigate(path) {
  const start = events.length;
  const url = new URL(path, origin).href;
  const { loaderId, errorText } = await send("Page.navigate", { url });
  assert.equal(errorText, undefined, `Could not load ${url}`);
  await until(`page load for ${path}`, () =>
    events
      .slice(start)
      .some(
        ({ method, params }) =>
          method === "Page.lifecycleEvent" &&
          params.name === "load" &&
          params.loaderId === loaderId,
      ),
  );
  assert.equal(await evaluate("location.href"), url);
  return start;
}

async function writeArtifact(name, data) {
  const temporary = join(profile, name);
  await writeFile(temporary, data, { flag: "wx" });
  await rename(temporary, join(output, name));
}

async function capture(name) {
  const { data } = await send("Page.captureScreenshot", { format: "png" });
  await writeArtifact(`${name}.png`, Buffer.from(data, "base64"));
}

function assertNoErrors(start) {
  const failures = events.slice(start).filter(({ method, params }) => {
    switch (method) {
      case "Runtime.exceptionThrown":
        return true;
      case "Runtime.consoleAPICalled":
        return ["assert", "error", "warning"].includes(params.type);
      case "Log.entryAdded":
        return params.entry.level === "error";
      case "Network.responseReceived":
        return (
          params.response.url.startsWith(origin.href) &&
          params.response.status >= 400
        );
      case "Network.loadingFailed":
        return !params.canceled;
      default:
        return false;
    }
  });
  assert.deepEqual(failures, [], "Unexpected runtime or network failures");
}

function networkMetrics(start) {
  const resources = new Map();

  for (const { method, params } of events.slice(start)) {
    if (
      method === "Network.requestWillBeSent" &&
      params.request.url.startsWith(origin.href)
    ) {
      resources.set(params.requestId, { type: params.type, bytes: 0 });
    }
    const resource = resources.get(params.requestId);
    if (resource && method === "Network.responseReceived")
      resource.type = params.type;
    if (resource && method === "Network.loadingFinished") {
      resource.bytes = params.encodedDataLength;
    }
  }

  const bytesFor = (type) =>
    [...resources.values()].reduce(
      (total, resource) =>
        total + (resource.type === type ? resource.bytes : 0),
      0,
    );
  return {
    requests: resources.size,
    javascriptBytes: bytesFor("Script"),
    imageBytes: bytesFor("Image"),
  };
}

const viewports = [
  [1920, 1080],
  [1440, 900],
  [1280, 800],
  [1024, 768],
  [768, 1024],
  [390, 844],
  [375, 812],
];
const menuButton = "header button[aria-controls][aria-expanded]";
const button = `document.querySelector(${JSON.stringify(menuButton)})`;
const panel = `document.getElementById(${button}.getAttribute("aria-controls"))`;

async function press(key, code, windowsVirtualKeyCode) {
  const event = { key, code, windowsVirtualKeyCode };
  const text = { Enter: "\r", Space: " " }[code];
  await send("Input.dispatchKeyEvent", {
    type: text ? "keyDown" : "rawKeyDown",
    ...event,
    text,
    unmodifiedText: text,
  });
  await send("Input.dispatchKeyEvent", { type: "keyUp", ...event });
}

function hasMenuState(open) {
  return evaluate(`${button}.getAttribute("aria-expanded") === "${open}"`);
}

async function checkMenu() {
  assert.equal(await hasMenuState(false), true);
  await evaluate(`${button}.focus()`);
  await press("Enter", "Enter", 13);
  await until("Enter to open the menu", () => hasMenuState(true));
  await delay(250);

  const layout = await evaluate(`(() => {
    const trigger = ${button}.getBoundingClientRect();
    const menu = ${panel};
    const box = menu.getBoundingClientRect();
    return {
      compact: box.width > 0 && box.width <= 320 && box.height <= 240,
      fits: box.left >= 0 && box.right <= innerWidth && box.bottom <= innerHeight,
      anchored: box.top >= trigger.bottom - 1 && box.top - trigger.bottom <= 24
        && Math.abs(box.right - trigger.right) <= 24,
      links: [...menu.querySelectorAll("a[href]")].map((link) => link.pathname),
    };
  })()`);
  assert.equal(layout.compact, true, "Navigation panel must remain compact");
  assert.equal(
    layout.fits,
    true,
    "Navigation panel must fit inside the viewport",
  );
  assert.equal(
    layout.anchored,
    true,
    "Navigation panel must open below its trigger",
  );
  assert.deepEqual(layout.links, ["/shop", "/collections", "/about"]);
  await capture("menu-390x844");

  if (!(await evaluate(`${panel}.contains(document.activeElement)`))) {
    await press("Tab", "Tab", 9);
  }
  assert.equal(
    await evaluate(`${panel}.contains(document.activeElement)`),
    true,
  );
  assert.equal(
    await evaluate("document.activeElement.matches(':focus-visible')"),
    true,
  );
  await press("Escape", "Escape", 27);
  await until("Escape to close the menu", () => hasMenuState(false));
  assert.equal(await evaluate(`document.activeElement === ${button}`), true);

  await press(" ", "Space", 32);
  await until("Space to open the menu", () => hasMenuState(true));
  for (const [type, buttons] of [
    ["mousePressed", 1],
    ["mouseReleased", 0],
  ]) {
    await send("Input.dispatchMouseEvent", {
      type,
      x: 6,
      y: 380,
      button: "left",
      buttons,
      clickCount: 1,
    });
  }
  await until("outside click to close the menu", () => hasMenuState(false));
  assert.equal(await hasMenuState(false), true);

  await evaluate(`${button}.focus()`);
  await press("Enter", "Enter", 13);
  await until("menu to reopen", () => hasMenuState(true));
  if (!(await evaluate(`${panel}.contains(document.activeElement)`))) {
    await press("Tab", "Tab", 9);
  }
  assert.equal(await evaluate("document.activeElement.pathname"), "/shop");
  await press("Enter", "Enter", 13);
  await until("Shop link navigation", () =>
    evaluate('location.pathname === "/shop"'),
  );
  await until("Shop page to render", () =>
    evaluate(
      'document.querySelector("main h1")?.textContent?.trim() === "Shop"',
    ),
  );
  assert.equal(await hasMenuState(false), true);
}

const measure = `(() => {
  let lcp = null;
  let cls = 0;
  let windowStart = -Infinity;
  let lastShift = -Infinity;
  let windowTotal = 0;
  if (PerformanceObserver.supportedEntryTypes.includes("largest-contentful-paint")) {
    new PerformanceObserver((list) => {
      lcp = list.getEntries().at(-1)?.startTime ?? lcp;
    }).observe({ type: "largest-contentful-paint", buffered: true });
  }
  if (PerformanceObserver.supportedEntryTypes.includes("layout-shift")) {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (entry.hadRecentInput) continue;
        if (entry.startTime - lastShift > 1000 || entry.startTime - windowStart > 5000) {
          windowStart = entry.startTime;
          windowTotal = 0;
        }
        lastShift = entry.startTime;
        windowTotal += entry.value;
        cls = Math.max(cls, windowTotal);
      }
    }).observe({ type: "layout-shift", buffered: true });
  }
  globalThis.oopBrowserMetrics = () => ({
    lcpMs: lcp === null ? null : Math.round(lcp),
    cls: Number(cls.toFixed(5)),
  });
})()`;

const inspectHome = `(async () => {
  const h1 = document.querySelector("main h1");
  const cta = document.querySelector('main a[href="/collections"]');
  const vase = document.querySelector("img[data-hero-vase]");
  const tray = document.querySelector("img[data-hero-tray]");
  const trigger = ${button};
  await Promise.all([vase.decode(), tray.decode(), document.fonts.ready]);
  const glyphs = ["Objects", "OF PROTEST"];
  const fontElements = [...h1.children].slice(0, 2).concat(cta);
  const fonts = await Promise.all(
    fontElements.map((element, index) => {
      const { fontStyle, fontWeight, fontFamily } = getComputedStyle(element);
      return document.fonts
        .load(fontStyle + " " + fontWeight + " 24px " + fontFamily, glyphs[index] ?? "SHOP COLLECTION")
        .then((faces) => ({ family: fontFamily, loaded: faces.length > 0 && faces.every((face) => face.status === "loaded") }));
    }),
  );
  const vaseBox = vase.getBoundingClientRect();
  const buttonBox = trigger.getBoundingClientRect();
  return {
    headings: document.querySelectorAll("main h1").length,
    heading: h1.innerText.replace(/\\s+/g, " ").trim().toUpperCase(),
    cta: cta.innerText.replace(/\\s+/g, " ").trim().toUpperCase(),
    viewport: innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
    images: {
      vase: [vase.naturalWidth, vase.naturalHeight],
      tray: [tray.naturalWidth, tray.naturalHeight],
    },
    vaseHasAlt: Boolean(vase.getAttribute("alt")?.trim()),
    vaseEager: vase.loading !== "lazy",
    vaseFitsWidth: vaseBox.left >= -1 && vaseBox.right <= innerWidth + 1,
    menuName: trigger.getAttribute("aria-label") ?? trigger.textContent,
    menuTarget: [buttonBox.width, buttonBox.height],
    cartName: document.querySelector('header a[href="/cart"]')?.getAttribute("aria-label"),
    fonts,
  };
})()`;

const results = [];

try {
  const version = await send("Browser.getVersion");
  const { targetId } = await send("Target.createTarget", {
    url: "about:blank",
  });
  ({ sessionId } = await send("Target.attachToTarget", {
    targetId,
    flatten: true,
  }));
  for (const domain of ["Page", "Runtime", "Network", "Log"]) {
    await send(`${domain}.enable`);
  }
  await send("Page.setLifecycleEventsEnabled", { enabled: true });
  await send("Network.setCacheDisabled", { cacheDisabled: true });
  await send("Page.addScriptToEvaluateOnNewDocument", { source: measure });

  for (const [width, height] of viewports) {
    await send("Emulation.setDeviceMetricsOverride", {
      width,
      height,
      mobile: width < 600,
      deviceScaleFactor: 1,
    });
    const start = await navigate("/");
    const home = await evaluate(inspectHome);
    assert.equal(home.headings, 1);
    assert.equal(home.heading, "OBJECTS OF PROTEST");
    assert.match(home.cta, /^SHOP COLLECTION/);
    assert.equal(home.viewport, width);
    assert(home.scrollWidth <= width, `Horizontal overflow at ${width}px`);
    assert(home.vaseFitsWidth, `Fluid Vase overflows at ${width}px`);
    assert(
      home.vaseHasAlt && home.vaseEager,
      "Main product image needs alt text and eager loading",
    );
    assert(
      Object.values(home.images).every((dimensions) =>
        dimensions.every(Boolean),
      ),
    );
    assert.match(home.menuName?.trim(), /^menu$/i);
    assert(
      home.menuTarget.every((size) => size >= 44),
      "Menu target is smaller than 44px",
    );
    assert.match(home.cartName, /\bcart\b.*\b0\b/i);
    assert.equal(home.fonts.length, 3);
    assert(
      home.fonts.every(({ loaded }) => loaded),
      JSON.stringify(home.fonts),
    );
    await delay(550);
    assertNoErrors(start);
    await capture(`home-${width}x${height}`);

    const result = {
      viewport: [width, height],
      images: home.images,
      ...networkMetrics(start),
      ...(await evaluate("globalThis.oopBrowserMetrics()")),
    };
    results.push(result);
    console.log("PASS", JSON.stringify(result));

    if (width === 390) {
      await checkMenu();
      assertNoErrors(start);
      console.log(
        "PASS keyboard disclosure, focus, outside dismissal and link navigation",
      );
    }
  }

  for (const path of ["/shop", "/collections", "/about", "/cart"]) {
    const start = await navigate(path);
    const heading = await evaluate(
      'document.querySelector("main h1")?.textContent?.trim()',
    );
    assert.match(heading, new RegExp(path.slice(1), "i"));
    assertNoErrors(start);
  }
  console.log("PASS Shop, Collections, About and Cart routes");

  await send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value: "reduce" }],
  });
  const reducedStart = await navigate("/");
  assert.equal(
    await evaluate('matchMedia("(prefers-reduced-motion: reduce)").matches'),
    true,
  );
  assert.equal(
    await evaluate(`document.getAnimations().filter(
      (animation) =>
        animation.effect?.target?.closest("main, header") &&
        animation.effect.getComputedTiming().activeDuration > 0
    ).length`),
    0,
  );
  await evaluate(`${button}.focus()`);
  await press("Enter", "Enter", 13);
  await until("reduced motion disclosure", () => hasMenuState(true));
  assert.equal(
    await evaluate(`document.getAnimations().filter(
      (animation) =>
        animation.effect?.target?.closest("main, header") &&
        animation.effect.getComputedTiming().activeDuration > 0
    ).length`),
    0,
  );
  assertNoErrors(reducedStart);
  console.log("PASS prefers-reduced-motion and functional disclosure");

  await send("Network.setBlockedURLs", { urls: ["*.woff2"] });
  const fallbackStart = await navigate("/");
  const fallback = await evaluate(`(async () => {
    await document.fonts.ready;
    return {
      width: innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      title: document.querySelector("main h1").innerText.replace(/\\s+/g, " ").trim().toUpperCase(),
      cta: document.querySelector('main a[href="/collections"]').getBoundingClientRect().height,
    };
  })()`);
  assert.equal(fallback.title, "OBJECTS OF PROTEST");
  assert(fallback.scrollWidth <= fallback.width && fallback.cta >= 44);
  assert(
    events
      .slice(fallbackStart)
      .some(
        ({ method, params }) =>
          method === "Network.loadingFailed" && params.blockedReason,
      ),
    "Expected at least one blocked font request",
  );
  console.log("PASS fallback typography with custom font requests blocked");

  await writeArtifact(
    "results.json",
    JSON.stringify({ browser: version.product, viewports: results }, null, 2) +
      "\n",
  );
} finally {
  if (
    chrome.pid !== undefined &&
    chrome.exitCode === null &&
    chrome.signalCode === null
  ) {
    const exited = once(chrome, "exit");
    chrome.kill();
    await exited;
  }
  await rm(profile, { recursive: true, force: true });
}
