import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { escapeHtml as esc } from "../../scripts/docs-kit.js";
import { diceLesson, diceStudy } from "./dice.js";
import { guards } from "./guards.js";
import { dayBand } from "./day-bands.js";
import { probes } from "./probes.js";
import { findings } from "./findings.js";
import { upstreamMatches, workload } from "./applicability.js";

const read = (f) => readFileSync(new URL(f, import.meta.url), "utf8").trim();
const json = (f) => JSON.parse(read(f));
const samples = json("measurements.json"),
  upstream = json("upstream.json"),
  examples = json("examples.json");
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
  mismatch: "Wrong integer",
  refused: "Library refusal",
  "time-budget": "Time cutoff",
  "heap-budget": "Heap exhausted",
  "rss-budget": "RSS cutoff",
  "oracle-timeout": "Oracle timed out",
};
const number = (n) => n.toLocaleString("en-US");
const millis = (n) =>
  n === undefined ? "—" : n < 0.001 ? "<0.001" : n < 1 ? n.toFixed(3) : n < 100 ? n.toFixed(2) : number(Math.round(n));
const cod = (s) => "<code>" + esc(s) + "</code>";
const activeFindings = (d) => findings.filter((f) => f.matches.test((d.code ?? "") + " " + d.topic));
const checked = new Set();
function exampleData(d) {
  if (!d.module) return null;
  const rec = examples.examples[d.key];
  if (!checked.has(d.key)) {
    if (!rec || rec.sha256 !== createHash("sha256").update(d.code).digest("hex"))
      throw Error("Re-run scripts/measure-course-examples.js for " + d.key);
    checked.add(d.key);
  }
  return rec;
}
function limits(id) {
  const a = samples.entries[id],
    passes = a.filter((r) => r.verdict === "pass");
  const statements = [];
  if (passes.length) {
    const best = passes.at(-1);
    statements.push(
      "Largest passing sample " +
        number(best.n) +
        " (" +
        millis(best.elapsedMs) +
        " ms, " +
        number(best.rssMiB) +
        " MiB peak process RSS).",
    );
  }
  for (const status of new Set(a.filter((r) => r.verdict !== "pass").map((r) => r.verdict))) {
    const rows = a.filter((r) => r.verdict === status);
    statements.push(outcome[status] + " at " + rows.map((r) => number(r.n)).join(", ") + ".");
  }
  const slower = passes.find((r) => r.elapsedMs >= 1000) ?? passes.find((r) => r.elapsedMs >= 100);
  if (slower) {
    const threshold = slower.elapsedMs >= 1000 ? "one second" : "100 ms";
    statements.push(
      "The first sampled passing call above " +
        threshold +
        " used " +
        number(slower.n) +
        " (" +
        millis(slower.elapsedMs) +
        " ms).",
    );
  }
  if (a.length === passes.length) statements.push("The runs did not locate a ceiling for this family.");
  return statements.join(" ");
}
function table(id) {
  const p = probes[id],
    a = samples.entries[id];
  return `<div class="range-table"><table><caption>${esc(p.axis)} · one run per input</caption><thead><tr><th>Input</th><th>Sample</th><th>Result</th><th>Call (ms)</th><th>Peak RSS (MiB)</th></tr></thead><tbody>${a.map((r) => `<tr><th scope="row">${number(r.n)}</th><td>${p.normal.includes(r.n) ? "Baseline" : "Stretch"}</td><td>${esc(outcome[r.verdict] ?? r.verdict)}${r.verdict === "refused" ? " · " + esc(r.detail) : ""}</td><td>${esc(millis(r.elapsedMs))}</td><td>${r.rssMiB}</td></tr>`).join("")}</tbody></table></div>`;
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
    ? `<details class="risk"><summary>Accuracy notes (${list.length})</summary>${list.map((f) => "<p><strong>" + esc(f.title) + ".</strong> " + esc(f.text) + "</p>").join("")}</details>`
    : "";
}
export function lessonRange(c, d) {
  const unit = regimes[c.id][Math.floor((d.number - 1) / 8)],
    rec = exampleData(d);
  let body;
  if (!rec) {
    body =
      "<p><strong>Scope of verification.</strong> This day asks for a hand argument, construction or interpretation. The worked instance gives the input. General claims need the reasoning shown above. A measured time, memory ceiling or finite input sweep would not verify that claim.</p>";
  } else {
    const w = workload(d, unit.id),
      p = probes[w.id],
      v = rec.variation;
    const variant = v
      ? "<p><strong>Same arithmetic expression.</strong> Replaced its first numeral " +
        cod(v.original) +
        " with " +
        v.values.map(cod).join(", ") +
        ". All " +
        v.values.length +
        " defined variants agreed exactly with Python’s rational arithmetic. This varies the arithmetic operation while holding the rest of the expression fixed.</p>"
      : "";
    body = `<p><strong>Focal example.</strong> The code above passed its displayed check in ${esc(millis(rec.milliseconds))} ms on Node.${d.check?.reference ? " Both enclosure endpoints also met the lesson’s stated numerical tolerance." : ""}</p>${variant}
<p><strong>${w.match ? "Same API, measured input family." : "Related workload in this unit."}</strong> ${cod(p.api)} · ${esc(p.axis)}. Baseline test points across courses ${p.normal.map(number).join(", ")}. ${esc(p.oracle)}</p>
<p><strong>Practical limit.</strong> ${w.match ? "" : "The cutoff for this lesson’s own code is unmeasured. "}${esc(limits(w.id))} ${esc(scale[w.id])}</p>
<details><summary>Measured times, memory and outcomes</summary>${table(w.id)}<p>Each row measures the stated fixture. ${w.match ? "Other inputs to this API can take different paths." : "This workload uses a different operation or expression from the focal example. Its thresholds apply only to the named fixture."} Course intervals are estimates. Finite samples leave intermediate inputs and other problem families unverified.</p></details>${testExamples(d)}${["tuples", "dice"].includes(w.id) ? diceLesson() : ""}`;
  }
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
  const direct = c.days.filter((d) => d.module && workload(d, units[Math.floor((d.number - 1) / 8)].id).match).length;
  const count = c.days.filter((d) => d.module).length;
  return `<h3>Classroom inputs and practical limits</h3><p>${count} of 40 days include a checked executable example. On ${direct} days the measured size sweep exercises a named API used in the lesson. Each day identifies its tested inputs and the mathematical property checked. Hand-worked days give the input scale and the argument to verify.</p>
<details><summary>Ranges across the five units</summary>${units.map((u, i) => `<p><strong>Days ${i * 8 + 1}–${i * 8 + 8} · ${esc(c.units[i].title)}.</strong> ${esc(u.text)}</p><p>Unit benchmark · ${cod(probes[u.id].api)}, ${esc(probes[u.id].axis)}. ${esc(limits(u.id))}</p>`).join("")}</details>${notice(risks)}<p><a href="index.html#range-method">Measurement method, runtime limits and complete workload results</a></p>`;
}
export function rangeCatalog() {
  const rows = Object.values(samples.entries).flat(),
    bad = rows.filter((r) => r.verdict === "mismatch").length;
  return `<section id="range-method" class="catalog-group"><h2>Input ranges, performance and accuracy</h2><p>The typical ranges are teaching estimates for the 185 units. A lesson reports its actual worked input, additional checks where available, and the workload used to explore cost. Changing a matrix’s rank, a graph’s density, a pole’s location or an integer’s factors can matter more than increasing a single size parameter.</p>
<p>${Object.keys(examples.examples).length} different programs ran. ${number(examples.total)} additional arithmetic substitutions were compared with Python’s exact fractions. ${Object.keys(probes).length} parameterized workloads supplied ${rows.length} separate runs. ${rows.filter((r) => r.verdict === "pass").length} passed their stated checks and ${bad} returned an incorrect sample-size integer. The tables give refusals and resource stops individually.</p>
<details><summary>How time, memory and correctness were measured</summary><p>Workloads ran under Node ${esc(samples.node)} on ${esc(samples.platform)} with ${esc(samples.cpu)}. Each size used a fresh process, with up to two such processes in parallel. The timer around the public call excludes imports and oracle checks. The four-second controller deadline includes fixture setup and calculation. The oracle has a separate four-second budget. Peak RSS includes runtime, imports, input, call and checker. The controller sampled RSS every 35 ms, capped it at ${samples.rssLimitMiB} MiB, and set a ${samples.heapMiB} MiB V8 old-space limit. A dash means no completed call timing was recorded. “Heap exhausted” means the child reached its configured allocation limit. Baseline and stretch points are shared across courses. The 100 ms and one-second marks are reference points for interactive use. These single runs identify practical scale and ordering; timings vary with hardware and load.</p>
<p>Per-lesson timings use one run in a shared Node process. Package-test observations came from ${upstream.files} source test files run under Bun. ${upstream.partial.length} files had failing tests. Only successful test callbacks with a matching pass result contributed from those files. ${upstream.excluded.length} files were excluded completely. The Bun failure in the linear-algebra tests occurred in an unused fixture power before rational reconstruction ran. The logic failure occurred in the 20-atom model count. Passing cases can contain several API calls and only assert on the final result. Test links open the source at the exact package revision.</p><p>Root revision ${cod(samples.root)}.</p></details>
<details><summary>Reproduced accuracy and runtime findings</summary>${findings
    .map(
      (f) =>
        `<article><h3>${esc(f.title)}</h3><p>${esc(f.text)}</p>${Object.entries(observed)
          .map(
            ([name, rec]) => "<p>" + name + " " + esc(rec.version) + " · " + cod(JSON.stringify(rec.observed[f.id])) + "</p>",
          )
          .join("")}</article>`,
    )
    .join("")}</details>
${diceStudy(samples.pins.stats)}
<details><summary>All ${Object.keys(probes).length} workload tables</summary>${Object.entries(probes)
    .map(
      ([id, p]) =>
        `<details><summary>${esc(p.api)} · ${esc(p.axis)}</summary><p>${esc(p.oracle)} ${esc(scale[id])}</p><p>${esc(limits(id))}</p>${table(id)}</details>`,
    )
    .join("")}</details></section>`;
}
