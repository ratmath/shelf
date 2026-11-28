import { readFileSync } from "node:fs";
import { escapeHtml as esc } from "../../scripts/docs-kit.js";
import { diceLesson } from "./dice.js";
import { guards } from "./guards.js";
import { dayBand } from "./day-bands.js";
import { probes } from "./probes.js";
import { findings } from "./findings.js";
import { upstreamMatches } from "./applicability.js";

const read = (f) => readFileSync(new URL(f, import.meta.url), "utf8").trim();
const json = (f) => JSON.parse(read(f));
// measurements.json holds the size sweeps; the pages show only the slow or refused cases.
const samples = json("measurements.json"),
  upstream = json("upstream.json");
const observed = { Node: json("findings-node.json"), Bun: json("findings-bun.json") };
const scale = Object.fromEntries(
  read("scale.txt")
    .split("\n")
    .map((s) => s.split(" | ")),
);
const regimes = {};
let course;
for (const line of read("classroom.txt").split("\n")) {
  if (/^\d\d$/.test(line)) {
    course = line;
    regimes[course] = [];
    continue;
  }
  const [id, text] = line.split(" | ");
  if (!probes[id] || !text) throw Error("Incomplete classroom range " + line);
  regimes[course].push({ id, text });
}
for (const [id, p] of Object.entries(probes)) {
  const rows = samples.entries[id];
  if (!scale[id] || !rows || [...p.normal, ...p.stretch].some((n) => !rows.some((r) => r.n === n)))
    throw Error("Missing measurement for " + id);
}
const outcome = {
  pass: "Passed",
  mismatch: "Oracle mismatch",
  refused: "Library refusal",
  "time-budget": "Time cutoff",
  "heap-budget": "Heap exhausted",
  "rss-budget": "Memory cutoff",
  "oracle-timeout": "Oracle timed out",
};
const number = (n) => n.toLocaleString("en-US");
const seconds = (ms) => (ms / 1000).toFixed(ms < 10000 ? 1 : 0) + " s";
const cod = (s) => "<code>" + esc(s) + "</code>";
// Per-lesson notes leave out findings already fixed; the directory keeps the full history.
const activeFindings = (d) => findings.filter((f) => f.status !== "Fixed" && f.matches.test((d.code ?? "") + " " + d.topic));
// A sweep counts as slow when a passing call took at least this long.
const SLOW_MS = 1000;
/** The size sweeps that stopped (time, memory, refusal) or passed slowly, smallest such size first. */
function slowCases() {
  const out = [];
  for (const [id, p] of Object.entries(probes)) {
    const rows = samples.entries[id];
    // A refusal before any size passed is an input precondition (a spline needs three points), not a limit.
    const firstPass = rows.findIndex((r) => r.verdict === "pass");
    const stop = firstPass < 0 ? rows[0] : rows.slice(firstPass).find((r) => r.verdict !== "pass");
    const slow = rows.find((r) => r.verdict === "pass" && r.elapsedMs >= SLOW_MS);
    if (!stop && !slow) continue;
    const parts = [];
    if (slow) parts.push("size " + number(slow.n) + " took " + seconds(slow.elapsedMs));
    if (stop) parts.push((outcome[stop.verdict] ?? stop.verdict).toLowerCase() + " at size " + number(stop.n) + (stop.verdict === "refused" && stop.detail ? " (" + stop.detail + ")" : ""));
    out.push({ api: p.api, axis: p.axis, oracle: p.oracle, text: parts.join("; ") });
  }
  return out;
}
function testExamples(d) {
  const hits = upstreamMatches(d, upstream.cases);
  if (!hits.length) return "";
  return `<details><summary>Additional inputs from package tests</summary><p>These arguments were observed in passing test cases. The linked assertions show what the tests actually checked. Structured inputs are abbreviated.</p>${hits
    .map((name) => {
      const c = upstream.cases[name];
      const lines = c.examples
        .slice(0, 2)
        .map((r) => {
          const [pkg, ...file] = r.file.split("/");
          const url = "https://github.com/ratmath/" + pkg + "/blob/" + samples.pins[pkg] + "/" + file.join("/") + "#L" + r.line;
          return "<li>" + r.args.map(cod).join(" or ") + ' · <a href="' + url + '">' + esc(r.title) + "</a></li>";
        })
        .join("");
      return (
        "<p>" +
        cod(name) +
        " · " +
        c.tests +
        " passing test case" +
        (c.tests === 1 ? "" : "s") +
        ", " +
        c.inputs +
        " distinct argument description" +
        (c.inputs === 1 ? "" : "s") +
        "</p><ul>" +
        lines +
        "</ul>"
      );
    })
    .join("")}</details>`;
}
function notice(list) {
  return list.length
    ? `<details class="risk"><summary>Accuracy notes (${list.length})</summary>${list.map((f) => "<p><strong>" + esc(f.status+" · "+f.title) + ".</strong> " + esc(f.text) + "</p>").join("")}</details>`
    : "";
}
export function lessonRange(c, d) {
  const unit = regimes[c.id][Math.floor((d.number - 1) / 8)];
  const body = d.module
    ? testExamples(d) + (/stats\.(die|dice)\(|\.power\(/.test(d.code ?? "") ? diceLesson() : "")
    : "<p><strong>Scope of verification.</strong> This day asks for a hand argument, construction or interpretation. The worked instance gives the input. General claims need the reasoning shown above.</p>";
  const sourceGuards = guards
    .filter(([re]) => re.test(d.code ?? ""))
    .map(([, path, line, text]) => {
      const [pkg, ...file] = path.split("/");
      return (
        "<p><strong>Implementation limit.</strong> " +
        esc(text) +
        ' <a href="https://github.com/ratmath/' +
        pkg +
        "/blob/" +
        samples.pins[pkg] +
        "/" +
        file.join("/") +
        "#L" +
        line +
        '">Source at the tested revision</a></p>'
      );
    })
    .join("");
  const specific = dayBand(d);
  const flags = activeFindings(d).filter(
    (f) =>
      !["input", "bigint"].includes(f.id) ||
      /large|overflow|precision|floating|BigInt|scientific notation|orbit|binary exponent/i.test(d.topic),
  );
  return `<section class="input-range"><h3>Input range and limits</h3><p><strong>Typical inputs for this unit.</strong> ${esc(unit.text)}</p>${specific ? "<p><strong>For this problem type.</strong> " + esc(specific) + "</p>" : ""}${body}${sourceGuards}${notice(flags)}</section>`;
}
export function courseRanges(c) {
  const units = regimes[c.id];
  if (units.length !== 5) throw Error("Missing unit range for " + c.id);
  const used = new Set(c.days.flatMap((d) => activeFindings(d).map((f) => f.id)));
  const risks = findings.filter((f) => used.has(f.id) && !["input", "bigint"].includes(f.id));
  const count = c.days.filter((d) => d.module).length;
  return `<h3>Classroom inputs</h3><p>${count} of 40 days include a checked executable example. Each day gives the input scale it expects. Hand-worked days give the argument to verify.</p>
<details><summary>Ranges across the five units</summary>${units.map((u, i) => `<p><strong>Days ${i * 8 + 1}–${i * 8 + 8} · ${esc(c.units[i].title)}.</strong> ${esc(u.text)}</p>`).join("")}</details>${notice(risks)}<p><a href="index.html#range-method">Inputs that are slow or refused</a></p>`;
}
export function rangeCatalog() {
  const slow = slowCases();
  return `<section id="range-method" class="catalog-group"><h2>Input ranges and slow cases</h2><p>The typical ranges on each course page are teaching estimates. Changing a matrix’s rank, a graph’s density, a pole’s location or an integer’s factors can matter more than increasing a single size parameter. Classroom-sized inputs run in well under a second.</p>
<details open><summary>Inputs that took a second or more, or were stopped (${slow.length} families)</summary><p>Each family is one public call swept over a growing size, one run per size in a fresh process with a four-second budget and a ${samples.rssLimitMiB} MiB memory cap. A refusal is the library declining an input it cannot handle exactly or within its guard. Times are from one machine and vary with hardware.</p><ul>${slow
    .map((r) => `<li>${cod(r.api)} · ${esc(r.axis)}: ${esc(r.text)}. <span class="muted">${esc(r.oracle)}</span></li>`)
    .join("")}</ul></details>
<details><summary>Reproduced accuracy findings</summary>${findings
    .map(
      (f) =>
        `<article><h3>${esc(f.status + " · " + f.title)}</h3><p>${esc(f.text)}</p>${Object.entries(observed)
          .map(([name, rec]) => "<p>" + name + " " + esc(rec.version) + " · " + cod(JSON.stringify(rec.observed[f.id])) + "</p>")
          .join("")}</article>`,
    )
    .join("")}</details></section>`;
}
