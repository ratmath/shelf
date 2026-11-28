import { readFileSync } from "node:fs";
const bench = JSON.parse(readFileSync(new URL("dice-storage.json", import.meta.url)));
const row = (n, mode) => bench.rows.find((r) => r.n === n && r.mode === mode);
const names = {
  implicit: "RatMath implicit product",
  listed: "RatMath explicit entries",
  codes: "Stored 32-bit IDs",
  stream: "Base-six reference scan",
  sums: "RatMath sum distribution",
};
export function diceLesson() {
  const p = row(7, "implicit");
  return `<p><strong>Seven ordered dice.</strong> The current product represents 279,936 outcomes in ${p.buildMs} ms and streams the order-sensitive probability check in ${p.queryMs} ms. Accessing <code>.entries</code> materializes all tuples. For the sum, <code>stats.die().sumOf(7)</code> needs only 36 totals. <a href="index.html#dice-storage">Compare the representations and their measured costs</a></p>`;
}
export function diceStudy(pin) {
  const p = row(7, "implicit"),
    nine = row(9, "implicit");
  return `<details id="dice-storage" open><summary>How much space do seven dice need?</summary>
<p>Seven fair independent dice have 6⁷ = 279,936 ordered rolls. The former implementation retained about 191 MiB of heap for the seven-die product. At the reviewed Stats revision <code>die().power(7)</code> keeps the seven factors and their integer weights. It built the same distribution in ${p.buildMs} ms with a measured heap change of ${p.retainedHeapMiB} MiB. <a href="https://github.com/ratmath/stats/blob/${pin}/src/finite.js#L74">Implementation</a></p>
<ul><li><strong>One roll.</strong> Each valid roll has probability 1/279936. Its fixed-length base-six ID fits in 19 bits. <code>.p(tuple)</code> combines the factors directly. Use <code>.count</code> for an exact BigInt cardinality.</li>
<li><strong>A sum.</strong> <code>die().sumOf(7).p(24)</code> gives 24017/279936. Convolution keeps only totals 7 through 42. Ignoring order but keeping the six face counts instead gives 792 patterns, each weighted by its multinomial coefficient.</li>
<li><strong>An event.</strong> “First equals last and at least one die shows six” has 6⁶−5⁶=31,031 favorable rolls. <code>.prob(predicate)</code> streams integer weights and divides once. <code>.entries</code> explicitly allocates and caches tuples. Its two-million-outcome guard permits eight dice and excludes listing nine. Point lookup, factorwise sampling and streaming can still use nine dice. A complex predicate can remain expensive.</li></ul>
<div class="range-table"><table><caption>Separate Node processes · 3 GiB V8 old-space limit · 4 GiB RSS guard</caption><thead><tr><th>Dice</th><th>Representation</th><th>Build ms</th><th>Query ms</th><th>Retained heap MiB</th><th>Buffer change, bytes</th><th>Peak process RSS MiB</th></tr></thead><tbody>${bench.rows.map((r) => `<tr><td>${r.n}</td><td>${names[r.mode]}</td><td>${r.buildMs ?? r.status}</td><td>${r.queryMs ?? "—"}</td><td>${r.retainedHeapMiB ?? "—"}</td><td>${r.retainedBufferBytes ?? "—"}</td><td>${r.peakMiB}</td></tr>`).join("")}</tbody></table></div>
<p>The nine-die API visited 10,077,696 rolls in ${nine.queryMs} ms and returned 1288991/10077696. Single-run timings depend on hardware and load. Heap and buffer figures are changes from a post-import baseline after garbage collection. All ordered rows check the same event. The explicit entries scan also checks each weight. Sum rows check the probability of the integer below or equal to the mean against a separate counting recurrence. The ID array and base-six scanner are reference implementations.</p></details>`;
}
