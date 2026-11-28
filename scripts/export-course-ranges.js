// Write CSVs for instructors who want to filter the evidence by course, API or outcome.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { curriculum } from "../course-guide/curriculum.js";
import { probes } from "../course-guide/ranges/probes.js";
import { upstreamMatches, workload } from "../course-guide/ranges/applicability.js";
import { dayBand } from "../course-guide/ranges/day-bands.js";
if (!process.argv[2]) throw Error("Supply an output directory for the two CSV files.");
const dest = resolve(process.argv[2]);
mkdirSync(dest, { recursive: true });
const read = (f) => readFileSync(join("course-guide/ranges", f), "utf8").trim();
const json = (f) => JSON.parse(read(f));
const data = json("measurements.json"),
  tested = json("examples.json").examples,
  observations = json("upstream.json").cases;
const units = Object.fromEntries(
  [...read("classroom.txt").matchAll(/^(\d\d)\n((?:[^\n]+\s\|\s[^\n]+(?:\n|$)){5})/gm)].map((m) => [
    m[1],
    m[2]
      .trim()
      .split("\n")
      .map((l) => l.split(" | ")),
  ]),
);
const csv = (file, rows) =>
  writeFileSync(
    join(dest, file),
    rows.map((row) => row.map((v) => '"' + String(v ?? "").replaceAll('"', '""') + '"').join(",")).join("\r\n") + "\r\n",
  );
const all = [
  [
    "workload",
    "public API",
    "varied input",
    "size",
    "series",
    "result",
    "public call ms",
    "peak process RSS MiB",
    "property checked",
    "detail",
  ],
];
for (const [id, rows] of Object.entries(data.entries)) {
  const p = probes[id];
  for (const r of rows)
    all.push([
      id,
      p.api,
      p.axis,
      r.n,
      p.normal.includes(r.n) ? "baseline" : "stretch",
      r.verdict,
      r.elapsedMs,
      r.rssMiB,
      p.oracle,
      ["refused", "mismatch"].includes(r.verdict) ? r.detail : "",
    ]);
}
csv("workload-runs.csv", all);
const days = [
  [
    "course",
    "day",
    "topic",
    "unit",
    "problem key",
    "rating",
    "typical unit inputs",
    "problem type inputs",
    "checked program ms",
    "arithmetic operand values tested",
    "matching APIs in passing tests",
    "workload relation",
    "measured API",
    "varied input",
    "baseline sizes",
    "stretch sizes",
    "first nonpassing sample",
    "property checked",
  ],
];
const { courses } = await curriculum(resolve(process.env.RATMATH_ROOT ?? "../.."));
for (const c of courses)
  for (const d of c.days) {
    const [suggested, typical] = units[c.id][Math.floor((d.number - 1) / 8)],
      w = d.module ? workload(d, suggested) : null,
      p = w ? probes[w.id] : null,
      r = tested[d.key];
    const first = w && data.entries[w.id].find((s) => s.verdict !== "pass");
    days.push([
      c.title,
      d.number,
      d.topic,
      d.unit.title,
      d.key,
      d.rating,
      typical,
      dayBand(d),
      r?.milliseconds,
      r?.variation?.values.join(" "),
      upstreamMatches(d, observations).join(" / "),
      w ? (w.match ? "shared named API" : "related workload") : "hand argument",
      p?.api,
      p?.axis,
      p?.normal.join(" "),
      p?.stretch.join(" "),
      first ? first.n + " " + first.verdict : "",
      p?.oracle,
    ]);
  }
csv("course-days.csv", days);
console.log(days.length - 1, "lesson rows and", all.length - 1, "workload rows.");
