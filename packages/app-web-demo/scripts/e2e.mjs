// Drives the built page in real Chromium and checks engine results.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "vite";

// oxlint-disable-next-line node/no-process-env
const shots = process.env.SHOTS_DIR;
const server = await preview({ preview: { port: 4173 } });
// CHROMIUM_PATH runs an already-installed Chromium instead of the one Playwright downloads.
const browser = await chromium.launch({
  // oxlint-disable-next-line node/no-process-env
  executablePath: process.env.CHROMIUM_PATH,
});
const page = await browser.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
// Vite moves to the next free port when 4173 is taken, so use the URL it reports.
await page.goto(server.resolvedUrls.local[0]);
await page.waitForSelector("body[data-ready='1']");
const hat = async () =>
  await page.evaluate(() => globalThis.__cursorless.state());
const type = async (t) => {
  await page.fill("#cmd", t);
  await page.press("#cmd", "Enter");
  await page.waitForFunction(
    () => document.querySelector("#status").textContent,
  );
};

let st = await hat();
assert.equal(st.text, "hello bat world bar");
assert.ok(st.hats.length >= 4, "hats allocated");
if (shots) {
  await page.screenshot({ path: `${shots}/1-initial.png` });
}

// Ask: hat dots were oblong; draw them as VS Code does. VS Code's default hat is Cursorless
// resources/images/hats/default.svg (a 12x9 ellipse), 0.36em tall less the default shape's 30%
// (shapeAdjustments.ts), centred 0.05em above the font's ascent line (VscodeHatRenderer.processSvg),
// in #757180 (cursorless.colors.light default).
const dots = await page.evaluate(() =>
  [...document.querySelectorAll("#doc .cl-hat")].map((h) => {
    const glyph = document.createRange();
    glyph.selectNodeContents(
      [...h.parentElement.childNodes].find(
        (n) => n.nodeType === Node.TEXT_NODE,
      ),
    );
    const dot = h.querySelector("path") ?? h;
    const g = glyph.getBoundingClientRect(),
      r = dot.getBoundingClientRect();
    return {
      style: h.dataset.hat,
      color: getComputedStyle(dot).fill,
      em: Number.parseFloat(getComputedStyle(h).fontSize),
      w: r.width,
      h: r.height,
      dx: (r.left + r.right) / 2 - (g.left + g.right) / 2,
      cy: (r.top + r.bottom) / 2,
      top: g.top,
    };
  }),
);
assert.equal(dots.length, st.hats.length);
for (const d of dots) {
  assert.ok(
    Math.abs(d.w / d.h - 12 / 9) < 0.02,
    `hat is a 12x9 ellipse, got ${d.w}x${d.h}`,
  );
  assert.ok(Math.abs(d.h - 0.36 * 0.7 * d.em) < 0.1, `hat height ${d.h}px`);
  assert.ok(
    Math.abs(d.dx) < 0.5,
    `hat centred over its letter, off by ${d.dx}px`,
  );
  assert.ok(
    Math.abs(d.cy - (d.top - 0.05 * d.em)) < 0.5,
    `hat sits 0.05em above the ascent line, centre ${d.cy} vs ${d.top}`,
  );
  if (d.style === "default") {
    assert.equal(d.color, "rgb(117, 113, 128)");
  }
}

// The 'a' hat sits on "bat".
await type("take air");
st = await hat();
assert.deepEqual(st.selections, ["bat"]);

// Ask: command blocks get syntax highlighting. Colors are VS Code Light+ JSON tokens (light_vs.json).
const json = await page.evaluate(() => {
  const last = document.querySelector("#last");
  const color = (sel, text) => {
    const token = [...last.querySelectorAll(sel)].find(
      (s) => s.textContent === text,
    );
    return token && getComputedStyle(token).color;
  };
  return {
    text: last.textContent,
    key: color(".json-key", '"spokenForm"'),
    str: color(".json-str", '"take air"'),
    num: color(".json-num", String(JSON.parse(last.textContent).version)),
    lit: color(".json-lit", "false"),
    plain: getComputedStyle(last).color,
  };
});
assert.deepEqual(JSON.parse(json.text).action.target.mark, {
  type: "decoratedSymbol",
  symbolColor: "default",
  character: "a",
});
assert.equal(json.key, "rgb(4, 81, 165)");
assert.equal(json.str, "rgb(163, 21, 21)");
assert.equal(json.num, "rgb(9, 134, 88)");
assert.equal(json.lit, "rgb(0, 0, 255)");
assert.equal(json.plain, "rgb(0, 0, 0)");
if (shots) {
  await page.screenshot({ path: `${shots}/2-take.png` });
}

// The 'b' hat sits on "bar".
await type("chuck bat");
st = await hat();
assert.equal(st.text.includes("bar"), false);
assert.equal(st.text.replaceAll(/\s+/gu, " ").trim(), "hello bat world");
if (shots) {
  await page.screenshot({ path: `${shots}/3-chuck.png` });
}

await page.fill("#text", "one two three");
await page.click("#load");
// The hat on "one" sits on its "n".
await type("change near");
st = await hat();
assert.equal(st.text.trim(), "two three");
assert.ok(!st.text.includes("one"), "change removed the first token");

await page.click("summary:has-text('Raw JSON')");
await page.fill(
  "#json",
  JSON.stringify({
    version: 7,
    spokenForm: "take air",
    usePrePhraseSnapshot: false,
    action: {
      name: "setSelection",
      target: {
        type: "primitive",
        mark: {
          type: "decoratedSymbol",
          symbolColor: "default",
          character: "w",
        },
      },
    },
  }),
);
await page.click("#runjson");
await page.waitForFunction(() =>
  document.querySelector("#status").textContent.startsWith("ok"),
);

await type("take banana");
assert.match(await page.textContent("#status"), /error/u);
if (shots) {
  await page.screenshot({ path: `${shots}/4-error.png` });
}

// Ask: "take funk in the browser test". A TypeScript document needs the parser
// and Cursorless's queries, both loaded in the page; the cursor starts at 0:0.
await page.selectOption("#language", "typescript");
await page.fill(
  "#text",
  "function alpha(a: number) {\n  return a;\n}\n\nfunction beta() {}\n",
);
await page.click("#load");
await page.waitForFunction(() =>
  document.querySelector("#doc").textContent.includes("beta"),
);
// The phrase box has no scope words, so "take funk" goes in as its command JSON.
await type(
  JSON.stringify({
    version: 7,
    spokenForm: "take funk",
    usePrePhraseSnapshot: false,
    action: {
      name: "setSelection",
      target: {
        type: "primitive",
        modifiers: [
          { type: "containingScope", scopeType: { type: "namedFunction" } },
        ],
      },
    },
  }),
);
assert.match(await page.textContent("#status"), /^ok/u);
st = await hat();
assert.deepEqual(st.selections, [
  "function alpha(a: number) {\n  return a;\n}",
]);
if (shots) {
  await page.screenshot({ path: `${shots}/5-take-funk.png` });
}

assert.deepEqual(errors, []);
console.log("e2e ok");
await browser.close();
server.httpServer.close();
