// Browser navigation and the actual copyable ES modules, using local files only.
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright-core";
import { show, ratmathFormat } from "../docs/assets/runbox.js";

const root = resolve(process.env.RATMATH_ROOT ?? ".");
const dir = resolve("docs/course-guide");
const files = readdirSync("course-test")
  .filter((f) => /^\d+-.*\.js$/.test(f))
  .sort()
  .map((f) => f.slice(3, -3) + ".html");
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_BIN ?? process.env.CHROME_PATH,
  headless: true,
  args: process.getuid?.() === 0 ? ["--no-sandbox"] : [],
});
const cache = new Map(),
  errors = [];
let lessons = 0,
  runs = 0;
mkdirSync(join(root, "tmp"), { recursive: true });
const tmp = mkdtempSync(join(root, "tmp", "course-guide-check-"));
try {
  const page = await browser.newPage({ viewport: { width: 1100, height: 850 }, reducedMotion: "reduce" });
  const origin = "http://127.0.0.1";
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    const name = url.pathname.slice(1);
    // Web fonts are optional styling; the check runs offline.
    if (/^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) return route.abort();
    // The shared Shelf assets (style.css, ratmath.js, runbox.js) sit beside the guide.
    if (url.origin === origin && /^assets\/[\w.-]+$/.test(name)) return route.fulfill({ path: resolve("docs", name) });
    if (url.origin !== origin || ![...files, "index.html"].includes(name)) {
      errors.push("Unexpected request " + url);
      return route.abort();
    }
    await route.fulfill({ path: join(dir, name) });
  });
  page.on("pageerror", (err) => errors.push(err.message));
  const catalog = readFileSync(join(dir, "index.html"), "utf8");
  for (const file of files) {
    assert(catalog.includes('href="' + file + '"'));
    await page.goto(origin + "/" + file);
    assert.equal(await page.locator(".panel:visible").getAttribute("id"), "summary");
    // Every lesson's code box runs in the browser against the Shelf bundle and shows the checked output.
    await page.waitForFunction(() => document.documentElement.dataset.runboxes === "ready", null, { timeout: 60000 });
    const boxErrors = await page.evaluate(async () => {
      const bad = [];
      const norm = (t) => t.replace(/\s+/g, " ").trim();
      for (const day of document.querySelectorAll(".lesson")) {
        const box = day.querySelector(".runbox");
        if (!box) continue;
        await box.runCode(box.querySelector("textarea").value);
        const out = box.querySelector(".runbox-out");
        const err = out.querySelector(".rb-error");
        if (err) {
          bad.push(day.id + " " + err.textContent);
          continue;
        }
        const value = out.querySelector(".rb-value");
        if (value) value.querySelector(".rb-type")?.remove();
        const shown = value ? value.textContent : [...out.querySelectorAll(".rb-print")].map((p) => p.textContent).join("\n");
        const checked = day.querySelector(".output").textContent;
        if (norm(shown) !== norm(checked)) bad.push(day.id + " shows " + shown.slice(0, 120) + " instead of " + checked.slice(0, 120));
      }
      return bad;
    });
    for (const b of boxErrors) errors.push(file + "#" + b);
    runs += await page.locator(".lesson .runbox").count();
    const examples = await page.locator(".lesson").evaluateAll((days) =>
      days.map((d) => ({
        id: d.id,
        src: d.querySelector(".source")?.textContent,
        output: d.querySelector(".output")?.textContent,
        rating: d.querySelector(".tag").classList[1],
        range: d.querySelector(".input-range")?.textContent,
        q: d.querySelector(".question").textContent,
        a: d.querySelector(".working").textContent,
      })),
    );
    assert.equal(examples.length, 40);
    const helpful = examples.filter((e) => e.rating !== "hand").length;
    assert.equal(await page.locator(".measure strong").textContent(), helpful * 2.5 + "%");
    for (const [i, e] of examples.entries()) {
      assert(e.q.trim() && e.a.trim());
      assert(e.range?.includes("Typical inputs for this unit."), file + " missing range on " + e.id);
      assert(e.src || e.range.includes("Scope of verification."), file + " missing evidence on " + e.id);
      assert(!/\d ms\b|MiB/.test(e.range), file + " still shows a timing on " + e.id);
      assert.equal(e.id, "day-" + String(i + 1).padStart(2, "0"));
      await page.keyboard.press("ArrowRight");
      await page.waitForFunction((id) => document.querySelector(".panel:not([hidden])")?.id === id, e.id);
      assert.equal(await page.locator(".panel:visible").count(), 1);
      if (e.src && !cache.has(e.src)) {
        const path = join(tmp, "example-" + cache.size + ".mjs");
        // Capture the values a normal console would receive, then apply the docs display format.
        writeFileSync(path, "export const printed = [];\nconst console = {log:(...args)=>printed.push(args)};\n" + e.src);
        try {
          const { printed } = await import(pathToFileURL(path));
          const output = printed.map((args) => args.map((x) => show(x, 0, ratmathFormat)).join(" "));
          assert(output.at(-1) === e.output || output.join("\n") === e.output, "module output differs from the lesson");
        } catch (error) {
          errors.push(file + "#" + e.id + " " + error.message);
        }
        cache.set(e.src, e.output);
      } else if (e.src) assert.equal(cache.get(e.src), e.output);
      lessons++;
    }
    assert(await page.locator("#next").isDisabled());
    await page.keyboard.press("ArrowLeft");
    await page.waitForURL("**#day-39");
    await page.locator("#day").selectOption("day-07");
    await page.waitForURL("**#day-07");
    await page.locator("#prev").click();
    await page.waitForURL("**#day-06");
    await page.goBack();
    await page.waitForURL("**#day-07");
    await page.locator(".summarylink").click();
    await page.waitForURL("**#summary");
    await page.waitForFunction(() => document.querySelector("#prev").disabled);
  }
  await page.goto(origin + "/grades-k-2.html#day-02");
  await page.locator("#next").click();
  await page.waitForFunction(() => !document.querySelector("#day-03").hidden);
  await page.locator(".turn [data-step='-1']").click();
  await page.waitForFunction(() => !document.querySelector("#day-02").hidden);
  await page.locator(".skip").focus();
  await page.keyboard.press("Enter");
  assert.equal(await page.locator(".panel:visible").getAttribute("id"), "day-02");
  assert(await page.evaluate(() => document.activeElement === document.querySelector("#day-02 h2")));
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"], { origin });
  await page.locator("#day-02 details.module summary").click();
  await page.locator("#day-02 [data-copy]").click();
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), await page.locator("#day-02 .source").textContent());
  await page.setViewportSize({ width: 375, height: 760 });
  for (const f of ["index.html", ...files]) {
    await page.goto(origin + "/" + f + (f === "index.html" ? "" : "#day-01"));
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), f + " mobile overflow");
    const overflow = await page.evaluate(() => {
      const panels = [...document.querySelectorAll(".panel")];
      const bad = [];
      panels.forEach((p) => {
        p.hidden = true;
      });
      for (const panel of panels) {
        panel.hidden = false;
        if (document.documentElement.scrollWidth > innerWidth) bad.push(panel.id);
        panel.hidden = true;
      }
      return bad;
    });
    assert.deepEqual(overflow, [], f + " mobile overflow " + overflow.join(", "));
  }
} finally {
  await browser.close();
  rmSync(tmp, { recursive: true, force: true });
}
assert.deepEqual(errors, []);
console.log(
  `${files.length} courses, ${lessons} keyboard-accessible lessons, ${runs} code boxes run in the browser and ${cache.size} distinct Node modules verified.`,
);
