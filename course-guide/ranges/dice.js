import { readFileSync } from "node:fs";
const bench = JSON.parse(readFileSync(new URL("dice-storage.json", import.meta.url)));
const row = (n, mode) => bench.rows.find((r) => r.n === n && r.mode === mode);
const seconds = (ms) => (ms / 1000).toFixed(2);
const shown = (n) => n.toLocaleString("en-US");
export function diceLesson() {
  const e = row(7, "eager"),
    stream = row(7, "stream");
  return `<p><strong>Why seven dice hit the small heap.</strong> There are 279,936 ordered rolls. With more memory, the current tuple distribution built in ${seconds(e.buildMs)} s and retained ${e.retainedHeapMiB} MiB of JavaScript heap. A base-six counter checked an order-sensitive event over every roll in ${stream.queryMs} ms. If the question asks only for the sum, <code>stats.die().sumOf(7)</code> keeps just 36 totals. <a href="index.html#dice-storage">Representations, measurements and examples</a></p>`;
}
export function diceStudy(pin) {
  const seven = row(7, "eager"),
    nine = row(9, "stream");
  const names = {
    eager: "RatMath full distribution",
    codes: "Stored 32-bit outcome IDs",
    stream: "Streamed base-six counter",
    sums: "RatMath sum distribution",
  };
  const ordered = [7, 8, 9].flatMap((n) => ["eager", "codes", "stream", "sums"].flatMap((k) => row(n, k) ?? []));
  const source = "https://github.com/ratmath/stats/blob/" + pin + "/src/finite.js";
  return `<details id="dice-storage" open><summary>Why seven fair dice can fill a heap</summary>
<p>Seven dice have 6⁷ = 279,936 ordered rolls. A roll fits in 19 bits. In the restricted run the eager distribution exhausted a 224 MiB V8 old-space budget. Given a 3 GiB old-space budget, the same public call completed in ${seconds(seven.buildMs)} s, kept ${seven.retainedHeapMiB} MiB of additional JavaScript heap after garbage collection (about ${Math.round((seven.retainedHeapMiB * 1024 ** 2) / seven.size)} bytes per outcome), and reached ${seven.peakMiB} MiB peak process RSS. This cost is high for an independent uniform product.</p>
<p><code>stats.dice(7)</code> calls <code>die().power(7)</code>. The generic product extends tuples using a fresh array, calculates an exact Rational weight for each one, and stores outcome–weight pairs. The finite distribution builds string keys and a Map for random access, merges equal outcomes and verifies total mass. Some intermediate arrays coexist during construction. This supports arbitrary weighted outcomes, but fair dice share one weight and every tuple is already unique. <a href="${source}#L118">Product construction</a> · <a href="${source}#L41">Finite distribution and index</a></p>
<h3>Choose what the question needs</h3><ul>
<li><strong>One ordered outcome.</strong> Check that its seven faces are in 1–6. Its probability is exactly 1/279936. Encoding a roll uses <code>id = 6 * id + (face - 1)</code> starting at zero. Leading ones are recovered because the roll length is known. Decoding uses remainders modulo six from right to left. Keeping the length, die model and ID range represents the entire uniform sample space.</li>
<li><strong>A total.</strong> Seven dice give 36 totals, 7 through 42. <code>stats.die().sumOf(7).p(24)</code> gives 24017/279936. Exact convolution counts how many ordered rolls lead to each total. Distinct totals have different weights.</li>
<li><strong>Face counts.</strong> Ignoring order gives C(12,5)=792 six-face histograms. Weight each by 7! divided by the product of the six count factorials, then divide by 6⁷ for probability.</li>
<li><strong>An order-sensitive event.</strong> Stream an integer counter through the ID range and decode only the current roll. For “first equals last and at least one die is six”, there are 6⁶−5⁶=31,031 favorable rolls. A bitset caching this one event for all seven-die rolls needs 34,992 bytes. The full set of IDs is implicit.</li>
<li><strong>Sampling.</strong> Generate seven independent uniform face values directly. For loaded independent dice, keep their six probabilities and multiply the relevant entries. For arbitrary dependence, a joint table or another specification of the dependence is needed.</li></ul>
<div class="range-table"><table><caption>Separate storage experiment · one fresh Node process per row</caption><thead><tr><th>Dice</th><th>Representation</th><th>Build ms</th><th>Query ms</th><th>Retained heap MiB</th><th>Retained buffer bytes¹</th><th>Peak RSS MiB</th></tr></thead><tbody>${ordered.map((r) => `<tr><td>${r.n}</td><td>${names[r.mode]}</td><td>${r.buildMs}</td><td>${r.queryMs}</td><td>${r.retainedHeapMiB}</td><td>${shown(r.retainedBufferBytes)}</td><td>${r.peakMiB}</td></tr>`).join("")}</tbody></table></div>
<p>¹ Heap and buffer columns give changes from a post-import baseline after forced garbage collection. Small changes include runtime noise. A 32-bit ID array has exactly four payload bytes per roll. The first three representations answer the same ordered event. The sum representation answers a different query, the probability of the integer just below or equal to the mean. Each answer was checked independently. The reference scans count favorable outcomes as integers and divide once; RatMath’s generic event loop adds rational weights. Timings include the stated result checks. The scanner and typed arrays are benchmark prototypes. Current RatMath supplies the eager and sum distributions.</p>
<p>The streamed scan evaluated all ${shown(nine.size)} nine-die rolls in ${nine.queryMs} ms here. The current generic product has a separate two-million-outcome guard, which excludes nine dice even on a larger heap. Streaming an arbitrary predicate still takes one visit per roll. A calculator can keep an independent product implicit, route a sum to convolution, and offer enumeration or export on demand.</p></details>`;
}
