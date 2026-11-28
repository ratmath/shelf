# RatMath Core and Shelf · QA follow-up

**28 November 2026 · Core 0.12.0 · Integrated umbrella dbdb118**

## Decision for instructors and maintainers

The update resolves the earlier counterexamples in proof checking, bisection, interval splitting, sample-size calculations and surface classification. The probability-density constructor now identifies unresolved normalization and offers a strict mode. The new Core APIs cover ordinary school rounding, US coins, elapsed clock time and Gregorian calendar exercises. All 37 course guides have been rebuilt against the updated packages.

Three issues matter before sharing executable material. Two distinct categorical outcomes can silently receive the wrong probabilities. A clock can silently lose seconds with a very large exact duration. Many checked-in documentation demos use the previous rounding convention, and the default browser build can break mixed Integer/Rational operations. Only the categorical issue needs as few as two ordinary classroom observations to corrupt a numerical result in the installed packages. The browser issue affects ordinary inputs in the demos.

| What ran | Result |
|---|---|
| Core, 14 subjects and the Shelf aggregate | 2,959 package tests passed. All 16 suites also passed under coverage. |
| Independent mathematics | 7,931 reference cases agreed. A separate 56,963 assertions for rounding, money, clocks and dates passed on each of Node and Bun. |
| Official Course Test | 735 agreements, one partial answer, four declared gaps, zero disagreements and zero execution errors across 740 exercises. |
| Forty-day guides | 37 courses, 1,480 lessons, 1,149 distinct focal problems. Browser navigation and all 934 distinct copyable modules passed. |
| Measured input ranges | 106 workload families, 779 trials, 755 completed with the expected result. The other 24 hit a time or memory budget or received an explicit refusal. |
| Documentation | 16 successful source builds, 344 generated topic or usage pages. A separate Chromium test of the compiled modules exposed errors missed by those builds. |

The review uses Node 24.22.3 and Bun 1.4.2 on Linux x86-64. The umbrella moved from `46ee49b` to `dbdb118`, Core from `6be686d` to `4e8c3f5` and the official Shelf from `51eef35` to `99deb24`. Subject version strings often stayed the same across changed commits. The hashes identify the tested integration. Runtime, documentation and sample answers are in scope. The detailed prose review sampled explanations and revisited the earlier flagged items. The hosted sites, public registry releases and downstream applications were outside this run. [Umbrella revision](https://github.com/ratmath/ratmath/tree/dbdb1187cd75441ac90871b4d7d446902a9b0060) · [Core revision](https://github.com/ratmath/core/tree/4e8c3f5e8d02cf1bd40dfff33f4f1a07a1e50cd0) · [Official Shelf revision](https://github.com/ratmath/shelf/tree/99deb24ba503aa7f7284f8829a07b36eba80ba68)

## What happened to the original findings

| Prior finding | Evidence at the new pins |
|---|---|
| First-order equality captured a free variable | The checker rejects the inference from x = a and ∀x P(a) to ∀x P(x). The two-element countermodel still supplies an independent reason for rejection. |
| A false sequence-tail certificate verified | For aₙ = 1/(1+(n−50)²), changing the genuine threshold from 52 to 1 now fails verification. At n = 50 the term is 1 and violates the requested ½ bound. |
| Bisection named a different root | For (x−1)(x−6)(x−9) on [0,10], the reported root is now 1, inside the bracket reached by the iterations. |
| Mixed signs sent a mediant outside its interval | Splitting [1/(−2),1/3] now gives the shared endpoint 0/5. The pieces cover the parent. |
| Unproved mass was treated as a distribution | For (1+10⁻⁵⁰)cos(x)/sin(1) on [0,1], the mass is exactly 1+10⁻⁵⁰. The default returns `massProven: false`. Passing `{requireExactMass: true}` refuses it. Use strict mode for a normalization proof. |
| Sample-size ceiling lost precision | At 95% confidence, σ = 1 and margin 10⁻⁹, both certified ceilings and the returned n agree at 3,841,458,820,694,125,959. The large result is a BigInt. |
| Power planning refused a qualifying null effect | At the null with α = .05, every positive sample size has power .05 in this known-σ test. A .04 target now returns the minimum, n = 1. |
| A map's display name selected the wrong theorem | An identity map named “logistic” is refused by the special-family density calculation. The former log(2) exponent was false for the identity. |
| Negative boundary counts produced named surfaces | The classifier now rejects −2 boundary components before classification. |
| The 20-atom model count and reconstruction test failed on Bun | The 20-atom disjunction returns 1,048,575. The modular reconstruction fixture no longer builds its unused giant power. The separate 64-by-64 solve test now compares A·x to the original right-hand side. |
| BigInt engine boundary and the teaching cascade | Both tested runtimes construct 2¹⁰⁴⁸⁵⁷⁶. The six-level period-doubling documentation example now builds. This probes the previous failing size. Larger intermediates, explicit package guards and available memory still constrain actual computations. |

A model count, a passing proof checker and a recorded enclosure each establish a different claim. For new high-stakes examples retain the hypotheses, an independently checkable witness and at least one example the checker must reject. The evidence contains public-API reproductions and observed results on both runtimes.

## Open mathematical errors and browser behavior

**Stats can merge two distinct ordered outcomes.** Form a uniform distribution on `x = ["a,sb","c"]` and `y = ["a","b,sc"]` using `stats.finite([x,y])`. Each has probability ½. The result has size 1 and gives probability 1 for either lookup. Composite lookup keys join the encoded elements using a delimiter that can also occur in a label. Give each category a distinct scalar ID before constructing the distribution. A repair should encode the type and boundaries of every component and test nested collections, repeated outcomes and labels containing delimiters. [Finite distribution keys](https://github.com/ratmath/stats/blob/8f9d83c745254bac83b48f67ce8d4896a8073a64/src/finite.js#L10)

**Core clock arithmetic can silently lose an exact second.** `clock("00:00").add("9007199254740993 s").secondsSinceMidnight` returns 27,392. Exact integer reduction modulo 86,400 gives 27,393. Core converts the exact duration to a JavaScript Number before wrapping. For ordinary classroom shifts, keep both the seconds and their sum with the starting seconds in the safe integer range. For a huge duration, use BigInt division and a nonnegative remainder to recover both the day count and clock time. A library fix could compute them exactly or reject an unrepresentable combination before conversion. [Clock duration conversion](https://github.com/ratmath/core/blob/4e8c3f5e8d02cf1bd40dfff33f4f1a07a1e50cd0/src/time.js#L45)

**The answer in a documentation demo depends on the bundle.** The installed source rounds 65 to tens as 70. In Chromium, the checked-in Core, Finance and Stats demos also give 70. The other 13 checked-in site modules give 60 and return a bare BigInt from `floor()`. Rebuilding the 16 sites against the pins brings the tens result to 70 everywhere. A second calculation exposes two further problems in those freshly compiled modules.

| Calculation on q = 65/2 | Upstream rebuilds | Independently checked remedy |
|---|---|---|
| `q.floor().value` should equal 32n | 14 succeed. Algebraic and Structures throw because the Integer class registration is missing from their narrow bundle. | Explicitly export Integer alongside Rational from those two documentation entry points. |
| `new Rational(q.floor())` should equal 32, and `q.add(q.floor())` should equal 129/2 | All 16 fail at least as early as conversion. Where floor succeeds, Core's constructor-name checks see minified class names. | Disable identifier minification while keeping syntax and whitespace minification. With both changes, all four browser probes pass on all 16 rebuilds. |

The Shelf guide branch applies the build change to its docs and global browser bundle, adds a mixed-arithmetic regression to the global-bundle test and rebuilds its docs asset. The other package builds used disposable copies to verify the remedy. Their official files and the live deployments require a separate release. An effective release check imports the emitted JavaScript in a browser and also performs mixed-type arithmetic. [Rational conversion](https://github.com/ratmath/core/blob/4e8c3f5e8d02cf1bd40dfff33f4f1a07a1e50cd0/src/rational.js#L220) · [Core 0.12.0 release notes](https://github.com/ratmath/core/blob/4e8c3f5e8d02cf1bd40dfff33f4f1a07a1e50cd0/CHANGELOG.md)

## What changed in the classroom guides

**Elementary arithmetic.** The school default rounds ties away from zero. Thus 65 and −65 rounded to tens give 70 and −70. With explicit `"half-even"` they give 60 and −60. `roundTo` on a Rational returns a Rational. Whole-number `round`, `floor`, `ceil` and `trunc` return a Core Integer. Read `.value` when a caller needs native BigInt arithmetic. Core's changelog retains one sentence describing the older half-even default. The current API, worked examples and independent tests agree on half-up.

**Money, clock and calendar.** The guide now uses coin quantities directly. Three quarters, two dimes and four pennies total 99 cents. `clock("2:30 PM").add("45 min")` gives 3:15 PM. Three days after Monday, 23 November 2026 is Thursday. The place-value and estimation lessons use Core operations directly. These functions model US denominations, whole-second clock arithmetic and the proleptic Gregorian calendar. Foreign exchange, historical calendar transitions and daylight-saving rules require additional modeling.

The classroom assertions cover 10 rounding modes on signed rational inputs, three nonzero decimal-place selections, a custom rounding rule, 715 mixed-coin combinations, all 1,440 starting minutes against seven positive, zero or negative offsets, and selected dates from years 1–9999 including 1900 and 2000. The range guide also runs progressively larger money, clock and calendar fixtures. It identifies a test point, its reference answer and any observed cutoff separately from a proposed classroom range.

**Upper-level answers and grading.** Real Analysis Q10 now restricts the mean-value point to (0,2). Differential Equations Q20 now checks the actual temperature 300/7. Topology Q14 uses V = 10, E = 36, F = 24, verifies 3F = 2E and obtains genus 2. The incidence identity is necessary. A triple satisfying it alone does not establish realizability. Topology Q7 correctly gives partial credit for calculating a fixed point when the exercise also asks for a theorem. The four declared gaps ask for proofs about the pumping lemma, the halting problem, equivalence to a bounded metric, and connectedness/compactness.

The local materials also correct two stale notes. Real Analysis Q15 now returns [0,1] at the two points actually sampled. Geometric decay supplies the argument at every interior point. Both supported representations of √13 yield the periodic continued fraction [3; overline(1,1,1,1,6)]. Q16 distinguishes the computed closed interval from the half-open interval in the question. The latter has supremum 1 at each n even though that value is never attained. The dynamics guide explains how the second iterate establishes attraction at the logistic fixed point whose multiplier is −1.

**How to use the course percentages.** Each course's denominator is its 40 selected lessons. A day counts as helpful when RatMath solves its focal problem or carries out an identified part. The K–2 guide rose from 35/40 to 36/40, or 90%. Every other course retained its percentage, even where the explanation, safety limits or code improved. These are instructional judgments about a published syllabus. Proof construction, modeling and deciding which theorem applies still need separate assessment. The official bank's 735 agreements measure something different. Stronger evidence of broad undergraduate mastery would require held-out problems, separately scored proof obligations and independent grading of hypotheses and domains.

## What the benchmarks say

**Ordered dice.** Seven fair dice have 279,936 ordered outcomes. The new Stats product keeps one factor per die and integer weights. A direct tuple lookup uses the factors. An arbitrary predicate streams the product and can still take time proportional to 6ⁿ. Asking for `.entries` creates and caches the tuples. For a sum alone, `die().sumOf(7)` uses the 36 possible totals from 7 through 42.

| Dice and operation | Build | Event query | Retained heap change | Peak process RSS |
|---|---:|---:|---:|---:|
| 7, implicit | 0.34 ms | 33.46 ms | 0.02 MiB | 63.58 MiB |
| 7, explicit entries | 583.82 ms | 140.62 ms | 105.49 MiB | 222.08 MiB |
| 8, explicit entries | 2,470.61 ms | 339.52 ms | 642.86 MiB | 842.93 MiB |
| 9, implicit | 0.31 ms | 387.43 ms | 0.02 MiB | 64.32 MiB |

The event was “first equals last and at least one face is six.” It has 6ⁿ⁻¹−5ⁿ⁻¹ favorable rolls for n ≥ 2. The seven-die result was 31031/279936, the nine-die result 1288991/10077696. Nine dice legitimately exceed the two-million-entry explicit listing cap. The implicit distribution still represented and scanned all 10,077,696 rolls. These are single-process observations per case on Node with a 3 GiB old-space allowance and a 4 GiB RSS stop. The evidence also measures packed 32-bit IDs, a base-six scan and convolution. Heap change is measured after collection. RSS includes the runtime.

**Range trials.** Each of 779 isolated trials had a four-second calculation budget, a 224 MiB V8 old-space allowance and a 384 MiB process RSS stop. There were 13 time cutoffs, ten library refusals and one RSS cutoff. There were zero oracle disagreements among completed trials. A 10,000-element cyclic fixture reached the RSS stop. The tested heat and Fourier fixtures at sizes 32 and 64 reached the time stop. The guide identifies the exact workload behind each observation, including when it differs from the focal problem. Resource cutoffs are observations for this host and these inputs. An explicit refusal can also express a mathematical precondition.

**Microbenchmarks.** Median microseconds per complete public-API operation, with two warm-up and nine timed batches. Both runtimes used the same CPU affinity on an AMD EPYC 9V74 cloud host. Imports were outside the timed batch. The evidence includes all batches and quartiles. Host activity can affect comparisons.

| Operation | Node 24.22.3 | Bun 1.4.2 |
|---|---:|---:|
| Multiply dense 32-bit rationals | 0.49 | 0.84 |
| Multiply dense 1,024-bit rationals | 122.22 | 50.35 |
| Multiply dense 8,192-bit rationals | 6,929.21 | 1,467.81 |
| 4-by-4 exact determinant | 34.13 | 54.76 |
| 12-by-12 exact determinant | 280.10 | 187.38 |
| Exact logistic orbit, ten iterations | 544.34 | 284.36 |

## Coverage, setup and reproducibility

**What the package tests exercise.** The 16 LCOV reports record 81,779/85,215 executable source lines (96.0%) and 17,229/18,314 functions (94.1%). Core reached 7,492/7,493 lines. Graphics canvas rendering reached 1.4%, analytic uniform convergence 70.1% and symbolic assumptions 77.4%. The linalg worker did not appear in the recorded denominator. Branch coverage was unavailable. The probability-key and browser counterexamples illustrate gaps that a high line count leaves open.

The separate mathematical controls use Python Fraction, determinant expansion by permutations, small combinatorial counts, trial division, exact polynomial/algebraic identities and rigorous rational exponential bounds. The guide builder checked 938 distinct executable examples, with 1,519 additional arithmetic input variants. The browser pass separately verified 934 distinct copyable modules across the 1,480 day views. An instrumented inventory of examples from 168 upstream test files also supplies usage examples. One analytic geometry file produced a partial inventory. The corresponding normal test suite passed.

**Installation and type declarations.** A frozen workspace install passed. All 16 packages were packed and installed together in a separate offline consumer. The aggregate exported Core and marked zero subjects as included. Direct subject imports shared Core's Rational class, and the units subpath worked. Runtime export-name checks and strict TypeScript declaration compilation passed across all 16 packages. The umbrella still selects Bun 1.4.0 while Core requires at least 1.4.2. Use 1.4.2 for reproducing these results. Use strings or BigInts when exact integers may exceed the safe JavaScript Number range.

**Teaching documentation and calculator design.** All local documentation sites built. The local link check covered 510 HTML pages including the guide. One editable example per site ran and reset in Chromium. Source checks, link checks and browser arithmetic probe different properties. A classroom calculator can reduce entry errors by showing the rounding convention beside place value, the chosen unit beside money, and midnight rollover beside clock results. For probability, offer point probability, a sum, an event predicate and explicit listing as separate operations and show the outcome count before listing. For proof-heavy subjects, show hypotheses, enclosures and unresolved obligations beside the numerical answer. Each course page gives its own interface suggestions.

The guide is a local, shareable Shelf branch based on official `99deb24`. The umbrella and its pinned upstream sources can be checked independently of the guide changes. The evidence archive contains the 1,480 lesson and 779 workload rows, probes, coverage counts, exact dependency revisions, package and course logs, browser results before and after the remedy, and the benchmark batch data. The offline guide ZIP opens at `index.html`.
