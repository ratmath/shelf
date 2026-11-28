// Each fixture supplies a fresh input, the public call, and a separately computed oracle.
// Normal sizes are editorial classroom examples. Stretch sizes deliberately exceed them.
export const probes = {};
function row(id, api, axis, normal, stretch, oracle, make) {
  probes[id] = { api, axis, normal, stretch, oracle, make };
}
const series = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const matrix = (n, f) => series(n, (i) => series(n, (j) => f(i, j)));
const fact = (n) => {
  let a = 1n;
  for (let i = 2n; i <= BigInt(n); i++) a *= i;
  return a;
};
function eq(x, p, q = 1n) {
  if (x?.low !== undefined && x?.high !== undefined) return eq(x.low, p, q) && eq(x.high, p, q);
  if (typeof x?.numerator === "bigint") return x.numerator * BigInt(q) === BigInt(p) * x.denominator;
  if (x?.value !== undefined && typeof x.value === "bigint") x = x.value;
  const [a, b = "1"] = String(x).split("/");
  return BigInt(a) * BigInt(q) === BigInt(p) * BigInt(b);
}
function inside(x, p, q = 1n) {
  if (x.low === undefined) return eq(x, p, q);
  const Q = x.low.constructor,
    value = new Q(BigInt(p), BigInt(q));
  return x.low.compareTo(value) <= 0 && x.high.compareTo(value) >= 0;
}
function near(x, y, tol = 1e-9) {
  const number = (v) => (typeof v === "number" ? v : (v?.toNumber?.() ?? Number(String(v))));
  return Math.max(Math.abs(number(x?.low ?? x) - y), Math.abs(number(x?.high ?? x) - y)) <= tol;
}
row(
  "whole",
  "core.R",
  "whole-number operand",
  [0, 1, 10, 20, 100, 1000, 1000000],
  [1000000000, 9007199254740991],
  "(n+7)(n−3) by independent BigInt arithmetic.",
  (s, n) => [() => s.R`(${String(n)}+7)*(${String(n)}-3)`, (x) => eq(x, (BigInt(n) + 7n) * (BigInt(n) - 3n))],
);
row(
  "fraction",
  "core.Rational.add",
  "denominator",
  [1, 2, 3, 12, 100, 1000],
  [1000003, 1000000007],
  "Cross-multiply 1/n + 1/(n+1) against (2n+1)/(n(n+1)).",
  (s, n) => {
    const k = BigInt(n),
      a = new s.Rational(1n, k),
      b = new s.Rational(1n, k + 1n);
    return [() => a.add(b), (x) => eq(x, 2n * k + 1n, k * (k + 1n))];
  },
);
row(
  "bits",
  "core.Rational.multiply",
  "operand bits",
  [8, 32, 64, 256],
  [1024, 8192, 32768, 131072],
  "Cross-multiply the unreduced integer products; operands have unlike denominators.",
  (s, n) => {
    const k = (1n << BigInt(n)) - 1n,
      a = new s.Rational(k - 2n, k),
      b = new s.Rational(k - 4n, k - 6n);
    return [() => a.multiply(b), (x) => eq(x, (k - 2n) * (k - 4n), k * (k - 6n))];
  },
);
row(
  "list",
  "core.range",
  "terms",
  [1, 10, 100, 1000],
  [10000, 100000, 1000000],
  "Check length and every consecutive integer from 1 through n.",
  (s, n) => [() => s.range(1, n), (x) => Array.from(x).length === n && Array.from(x).every((v, i) => eq(v, i + 1))],
);
row(
  "decimal",
  "core.Rational.roundTo",
  "decimal places",
  [0, 1, 2, 4, 10],
  [50, 250, 1000],
  "Round one third toward zero and compare with (10^d−1)/(3×10^d).",
  (s, n) => {
    const a = new s.Rational(1n, 3n),
      p = 10n ** BigInt(n);
    return [() => a.roundTo(n, "floor"), (x) => eq(x, (p - 1n) / 3n, p)];
  },
);
row(
  "unit",
  "units.Q",
  "length in metres",
  [1, 10, 100, 1000],
  [1000000, 1000000000],
  "After conversion to cm the numeric value is exactly 100n.",
  (s, n) => [() => s.units.Q(n + " m").to("cm"), (x) => String(x) === String(100 * n) + " cm"],
);
row(
  "linear",
  "symbolic.solve",
  "absolute coefficient",
  [1, 2, 10, 100],
  [10000, 1000000000],
  "Solve n·x+1=3n+1; the unique root is 3.",
  (s, n) => [() => s.symbolic.solve(n + "*x+1=" + (3 * n + 1), "x"), (x) => String(x) === "x = 3"],
);
row(
  "poly",
  "symbolic.expand",
  "degree",
  [1, 2, 4, 8],
  [16, 32, 64, 128],
  "Sum the expanded coefficients at x=1 by direct substitution; result 2^n. Also check at x=0 and 2.",
  (s, n) => [
    () => s.symbolic.expand("(x+1)^" + n),
    (x) => [0, 1, 2].every((k) => eq(s.symbolic.sym(String(x)).subs({ x: k }).simplify(), BigInt(k + 1) ** BigInt(n))),
  ],
);
row(
  "derivative",
  "symbolic.sym.diff",
  "degree",
  [1, 2, 4, 8],
  [16, 64, 256, 1024],
  "Derivative of x^n at 2 is n·2^(n−1).",
  (s, n) => {
    const f = s.symbolic.sym("x^" + n);
    return [() => f.diff("x"), (x) => eq(x.subs({ x: 2 }).simplify(), BigInt(n) * 2n ** BigInt(n - 1))];
  },
);
row(
  "integral",
  "symbolic.integrate",
  "degree",
  [0, 1, 2, 5, 10],
  [30, 100, 500],
  "The integral of x^n over [0,1] is 1/(n+1).",
  (s, n) => [() => s.symbolic.integrate("x^" + n, "x", { from: 0, to: 1 }).value, (x) => eq(x, 1, n + 1)],
);
row(
  "limit",
  "symbolic.limit",
  "polynomial degree",
  [1, 2, 3, 6],
  [12, 32, 128],
  "For n≥1, (x^n−1)/(x−1) tends to n at x=1.",
  (s, n) => [() => s.symbolic.limit("(x^" + n + "-1)/(x-1)", "x", 1).value, (x) => eq(x, n)],
);
row(
  "radical",
  "algebraic.sqrt",
  "integer scale k",
  [1, 2, 7, 50],
  [10000, 1000000],
  "√(k²) has the nonnegative rational value k.",
  (s, n) => [() => s.algebraic.sqrt(n * n).toRational(), (x) => eq(x, n)],
);
row(
  "det",
  "linalg.det.exact",
  "square matrix side",
  [1, 2, 3, 5, 10],
  [25, 50, 100, 200],
  "Dense matrix I+J has eigenvalues 1 (n−1 times) and n+1.",
  (s, n) => {
    const m = matrix(n, (i, j) => 1 + Number(i === j));
    return [() => s.linalg.det(m).exact(), (x) => eq(x, n + 1)];
  },
);
row(
  "solve",
  "linalg.solve.exact",
  "unknowns",
  [1, 2, 4, 8],
  [16, 32, 64, 128],
  "For dense I+J and b=(n+1)·1 every component of x must be one.",
  (s, n) => {
    const m = matrix(n, (i, j) => 1 + Number(i === j)),
      b = Array(n).fill(n + 1);
    return [
      () => s.linalg.solve(m, b).exact(),
      (x) =>
        x.x.toArray().flat().length === n &&
        x.x
          .toArray()
          .flat()
          .every((a) => eq(a, 1)),
    ];
  },
);
row(
  "eigen",
  "linalg.eigenvalues.exact",
  "matrix side",
  [1, 2, 3, 4],
  [6, 10, 18],
  "An upper bidiagonal matrix has diagonal entries 1 through n as its full spectrum.",
  (s, n) => {
    const m = matrix(n, (i, j) => (i === j ? i + 1 : Number(j === i + 1)));
    return [
      () => s.linalg.eigenvalues(m).exact(),
      (x) =>
        x.real.length === n &&
        series(n, (i) => i + 1).every((k) => x.real.some((v) => s.algebraic.format(v.value) === String(k))),
    ];
  },
);
row(
  "ls",
  "linalg.leastSquares.exact",
  "observations",
  [2, 3, 5, 20],
  [100, 500, 2000],
  "For y=2+3x, recover both coefficients with zero residual.",
  (s, n) => {
    const a = series(n, (i) => [1, i]),
      b = series(n, (i) => 2 + 3 * i);
    return [() => s.linalg.leastSquares(a, b).exact().x.toArray().flat(), (v) => eq(v[0], 2) && eq(v[1], 3)];
  },
);
row(
  "mean",
  "stats.mean",
  "observations",
  [2, 5, 20, 100],
  [1000, 10000, 100000],
  "Mean of integers 1 through n is (n+1)/2.",
  (s, n) => {
    const data = series(n, (i) => i + 1);
    return [() => s.stats.mean(data), (x) => eq(x, n + 1, 2)];
  },
);
row(
  "median",
  "stats.median",
  "observations",
  [3, 6, 25, 100],
  [1000, 10000, 100000],
  "The median of n descending consecutive integers 1…n is (n+1)/2.",
  (s, n) => {
    const data = series(n, (i) => n - i);
    return [() => s.stats.median(data), (x) => eq(x, n + 1, 2)];
  },
);
row(
  "binomial",
  "stats.binomial.pmf",
  "trials",
  [1, 5, 20, 100],
  [500, 2000, 10000],
  "For fair trials, P(exactly one success)=n/2^n.",
  (s, n) => [() => s.stats.binomial(n, "1/2").pmf(1), (x) => eq(x, n, 2n ** BigInt(n))],
);
row(
  "normal",
  "stats.normal.cdf",
  "standard deviations from mean",
  [0, 1, 2, 3],
  [5, 8, 12, 24],
  "Compare both endpoints against tabulated Φ(z) at 0,1,2,3,5 and symmetry Φ(−z)=1−Φ(z); check nonzero negative tail.",
  (s, n) => {
    const ref = { 0: 0.5, 1: 0.841344746068543, 2: 0.977249868051821, 3: 0.99865010196837, 5: 0.999999713348428 };
    return [
      () => [s.stats.normal().cdf(n), s.stats.normal().cdf(-n)],
      ([a, b]) => {
        const Q = s.Rational,
          one = new Q(1n),
          lo = (a.low ?? a).add(b.low ?? b),
          hi = (a.high ?? a).add(b.high ?? b);
        return (
          lo.compareTo(one) <= 0 &&
          hi.compareTo(one) >= 0 &&
          (b.high ?? b).compareTo(new Q(0n)) > 0 &&
          (!(n in ref) || near(a, ref[n], 1e-8))
        );
      },
    ];
  },
);
row(
  "infer",
  "stats.tTest",
  "observations per sample",
  [3, 8, 20, 50],
  [200, 1000, 10000],
  "A symmetric sample centered at its hypothesized mean has t=0 and a two-sided p-value of 1.",
  (s, n) => {
    const a = series(n, (i) => 2 * i - n + 1);
    return [() => s.stats.tTest(a, { mu: 0 }), (x) => near(x.statistic, 0) && near(x.pValue, 1)];
  },
);
row(
  "regress",
  "stats.leastSquares",
  "observations",
  [2, 4, 10, 50],
  [200, 2000, 20000],
  "All residuals must vanish on the exact line y=2x+3.",
  (s, n) => {
    const x = series(n, (i) => i),
      y = x.map((i) => 2 * i + 3);
    return [() => s.stats.leastSquares(x, y), (f) => f.residuals.length === n && f.residuals.every((v) => eq(v, 0))];
  },
);
row(
  "dice",
  "stats.die.sumOf",
  "six-sided dice",
  [1, 2, 5, 10, 30],
  [100, 250, 500],
  "For a sum of n fair dice, E[X]=7n/2 and Var[X]=35n/12.",
  (s, n) => [
    () => {
      const x = s.stats.die().sumOf(n);
      return [x.mean(), x.variance()];
    },
    (v) => eq(v[0], 7 * n, 2) && eq(v[1], 35 * n, 12),
  ],
);
row(
  "chain",
  "stats.markovChain.stationary",
  "states",
  [2, 3, 5, 10],
  [20, 50, 100],
  "A strictly positive uniform transition matrix has uniform stationary probabilities.",
  (s, n) => {
    const m = matrix(n, () => "1/" + n);
    return [
      () => s.stats.markovChain(m).stationary().distribution,
      (x) => Object.keys(x).length === n && Object.values(x).every((a) => eq(a, 1, n)),
    ];
  },
);
row(
  "density",
  "stats.fromDensity",
  "monomial degree",
  [0, 1, 2, 4],
  [8, 16, 32],
  "For density proportional to x^k on [0,1], the normalizing constant is k+1 and mean is (k+1)/(k+2).",
  (s, n) => [
    () => s.stats.fromDensity(n === 0 ? "1" : "x^" + n, [0, 1], { normalize: true }),
    (x) => eq(x.constant, n + 1) && eq(x.mean, n + 1, n + 2),
  ],
);
row(
  "sample",
  "stats.sampleSize",
  "decimal places in margin",
  [1, 2, 3, 4],
  [6, 8, 9, 10],
  "For the 95% known-σ mean interval, both bound endpoints must have the same ceiling and the returned n must equal that exact integer.",
  (s, n) => [
    () => s.stats.sampleSize({ margin: "1/" + 10n ** BigInt(n), sigma: 1 }),
    (x) => {
      const lo = String(x.bound.low.ceil()),
        hi = String(x.bound.high.ceil());
      return lo === hi && BigInt(lo) === BigInt(x.n);
    },
  ],
);
row(
  "gcd",
  "numtheory.gcd",
  "operand bits",
  [4, 8, 16, 32],
  [256, 4096, 32768],
  "Consecutive integers m,m+1 are coprime, so gcd(7m,7(m+1))=7.",
  (s, n) => {
    const m = 2n ** BigInt(n) - 1n;
    return [() => s.numtheory.gcd(7n * m, 7n * (m + 1n)), (x) => eq(x, 7)];
  },
);
row(
  "modular",
  "numtheory.modPow",
  "exponent bits",
  [2, 4, 8, 16],
  [64, 1024, 8192],
  "Reduce the exponent independently modulo the order 3 of 2 mod 7.",
  (s, n) => {
    const e = 2n ** BigInt(n) - 1n;
    return [() => s.numtheory.modPow(2n, e, 7n), (x) => eq(x, [1, 2, 4][Number(e % 3n)])];
  },
);
row(
  "factor",
  "numtheory.factor",
  "known semiprime",
  [15, 77, 899, 10403],
  [1022117, 100160063, 1000036000099],
  "Recover both planted prime factors, including exponent one.",
  (s, n) => {
    const p = { 15: 3, 77: 7, 899: 29, 10403: 101, 1022117: 1009, 100160063: 10007, 1000036000099: 1000003 }[n];
    return [() => s.numtheory.formatFactors(s.numtheory.factor(BigInt(n))), (x) => String(x) === p + " · " + n / p];
  },
);
row(
  "primepi",
  "numtheory.primePi",
  "upper endpoint",
  [10, 100, 1000, 10000],
  [100000, 1000000, 10000000],
  "Compare with known π(10^k) values 4,25,168,1229,9592,78498,664579.",
  (s, n) => [
    () => s.numtheory.primePi(n),
    (x) => eq(x, { 10: 4, 100: 25, 1000: 168, 10000: 1229, 100000: 9592, 1000000: 78498, 10000000: 664579 }[n]),
  ],
);
row(
  "choose",
  "discrete.binomial",
  "objects",
  [2, 5, 10, 52],
  [100, 500, 2000, 10000],
  "Check k!(n−k)!·C(n,k)=n! for k=floor(n/2).",
  (s, n) => {
    const k = Math.floor(n / 2);
    return [() => s.discrete.binomial(n, k), (x) => BigInt(x) * fact(k) * fact(n - k) === fact(n)];
  },
);
row(
  "partitions",
  "discrete.stirling2",
  "elements",
  [2, 4, 8, 15],
  [32, 128, 512],
  "S(n,2)=2^(n−1)−1 from counting the two nonempty, unlabeled blocks.",
  (s, n) => [() => s.discrete.stirling2(n, 2), (x) => eq(x, 2n ** BigInt(n - 1) - 1n)],
);
row(
  "symmetric",
  "structures.symmetric.orderStatistics",
  "permuted points",
  [2, 3, 4, 5],
  [6, 7, 8],
  "Count every permutation by order; the histogram totals n! and contains one identity.",
  (s, n) => [
    () => [...s.structures.symmetric(n).orderStatistics()],
    (x) => x.reduce((t, p) => t + BigInt(p[1]), 0n) === fact(n) && x.some((p) => Number(p[0]) === 1 && Number(p[1]) === 1),
  ],
);
row(
  "ring",
  "structures.Zn.units",
  "modulus",
  [2, 6, 12, 30],
  [120, 1000, 10000],
  "Enumerate the residues independently and select those coprime to n by Euclid's algorithm.",
  (s, n) => {
    const gcd = (a, b) => (b ? gcd(b, a % b) : a);
    return [
      () => s.structures.Zn(n).units().map(String).sort(),
      (x) =>
        String(x) ===
        String(
          series(n, (i) => i)
            .filter((i) => gcd(i, n) === 1)
            .map(String)
            .sort(),
        ),
    ];
  },
);
row(
  "galois",
  "algebraic.galoisGroup",
  "prime radicand",
  [2, 3, 5, 11],
  [101, 1009, 10007],
  "x³−p is Eisenstein and has nonsquare discriminant −27p², so its Galois group has order 6.",
  (s, n) => [() => s.algebraic.galoisGroup([-BigInt(n), 0n, 0n, 1n]), (x) => eq(x.order, 6) && eq(x.discriminant, -27 * n * n)],
);
row(
  "smith",
  "structures.smithForm",
  "square matrix side",
  [1, 2, 3, 5],
  [10, 25, 50],
  "For a diagonal matrix with 1,2,4,… each invariant factor already divides the next.",
  (s, n) => {
    const m = matrix(n, (i, j) => (i === j ? 2n ** BigInt(i) : 0n));
    return [() => s.structures.smithForm(m).diagonal, (x) => x.length === n && x.every((a, i) => eq(a, 2n ** BigInt(i)))];
  },
);
row(
  "complex",
  "complex.complex",
  "absolute component",
  [1, 3, 10, 100],
  [100000, 1000000000],
  "The product (n+i)(n−i) has imaginary part zero and real part n²+1.",
  (s, n) => [() => s.complex.complex("(" + n + "+i)*(" + n + "-i)"), (x) => eq(x.re, BigInt(n) ** 2n + 1n) && eq(x.im, 0)],
);
row(
  "winding",
  "complex.winding",
  "positive circuits",
  [1, 2, 4, 8],
  [32, 128, 1024],
  "A counterclockwise diamond traversed n times has winding n about the origin.",
  (s, n) => {
    const loop = Array.from({ length: n }, () => ["1", "i", "-1", "-i"])
      .flat()
      .concat("1");
    return [() => s.complex.winding(loop), (x) => eq(x, n)];
  },
);
row(
  "residue",
  "complex.residue",
  "pole location",
  [0, 1, 2, 5],
  [50, 1000, 1000000],
  "The coefficient of (z−a)^−1 in 1/(z−a) is exactly one.",
  (s, n) => [
    () => s.complex.residue("1/(z-" + n + ")", n),
    (x) => x.contains(s.complex.complex("1")) && near(x.width, 0, 1e-8) && near(x.height, 0, 1e-8),
  ],
);

row(
  "graph",
  "discrete.isBipartite",
  "cycle vertices",
  [3, 4, 5, 12, 30],
  [100, 1000, 10000],
  "A cycle has a bipartition precisely when its length is even.",
  (s, n) => {
    const g = s.discrete.cycleGraph(n);
    return [() => s.discrete.isBipartite(g), (x) => x === (n % 2 === 0)];
  },
);
row(
  "graphcount",
  "discrete.spanningTreeCount",
  "complete-graph vertices",
  [2, 3, 5, 8],
  [16, 32, 64, 128],
  "Cayley's formula gives n^(n−2) labeled spanning trees of K_n.",
  (s, n) => {
    const g = s.discrete.complete(n);
    return [() => s.discrete.spanningTreeCount(g), (x) => eq(x, BigInt(n) ** BigInt(n - 2))];
  },
);
row(
  "colour",
  "discrete.chromaticNumber",
  "cycle vertices",
  [3, 4, 5, 10, 15],
  [25, 50, 101],
  "Odd cycles require three colours, even cycles two.",
  (s, n) => {
    const g = s.discrete.cycleGraph(n);
    return [() => s.discrete.chromaticNumber(g).number, (x) => x === (n % 2 ? 3 : 2)];
  },
);
row(
  "matching",
  "discrete.maximumMatching",
  "vertices per side",
  [1, 2, 5, 10],
  [25, 50, 100],
  "K_(n,n) has a diagonal perfect matching of size n.",
  (s, n) => {
    const g = s.discrete.completeBipartite(n, n);
    return [() => s.discrete.maximumMatching(g), (x) => x.perfect && Number(x.size) === n];
  },
);
row(
  "lp",
  "discrete.linearProgram",
  "variables",
  [1, 2, 3, 5],
  [10, 25, 50, 100],
  "Maximize Σxᵢ under xᵢ≤i+1 and x≥0. The positive objective saturates every coordinate.",
  (s, n) => {
    const p = { maximize: Array(n).fill(1), constraints: series(n, (i) => [series(n, (j) => Number(i === j)), "<=", i + 1]) };
    return [() => s.discrete.linearProgram(p), (x) => eq(x.value, (n * (n + 1)) / 2) && x.x.every((v, i) => eq(v, i + 1))];
  },
);
row(
  "ip",
  "discrete.integerProgram",
  "binary choices",
  [2, 4, 6, 10],
  [16, 24, 32],
  "With equal unit weights and capacity n/2, the optimum takes the largest floor(n/2) profits.",
  (s, n) => {
    const k = Math.floor(n / 2),
      p = { maximize: series(n, (i) => i + 1), constraints: [[Array(n).fill(1), "<=", k]] };
    return [() => s.discrete.integerProgram(p, { binary: true }), (x) => eq(x.value, (k * (2 * n - k + 1)) / 2)];
  },
);
row(
  "assign",
  "discrete.assignment",
  "rows and columns",
  [1, 2, 4, 8],
  [16, 32, 64, 128],
  "Unit diagonal and strictly larger off-diagonal costs force the unique identity assignment, cost n.",
  (s, n) => {
    const m = matrix(n, (i, j) => 1 + Math.abs(i - j));
    return [() => s.discrete.assignment(m), (x) => eq(x.cost, n)];
  },
);
row(
  "game",
  "discrete.matrixGame",
  "strategies per player",
  [2, 3, 4, 5],
  [8, 12, 20],
  "The identity payoff game has value 1/n by uniform mixing for both players.",
  (s, n) => {
    const m = matrix(n, (i, j) => Number(i === j));
    return [() => s.discrete.matrixGame(m), (x) => eq(x.value, 1, n)];
  },
);
row(
  "point",
  "geo.midpoint",
  "absolute coordinate",
  [0, 1, 10, 100],
  [1000000, 1000000000],
  "Midpoint of (−k,0) and (k,2k) equals (0,k).",
  (s, n) => [() => s.geo.midpoint([-n, 0], [n, 2 * n]), (x) => eq(x.x, 0) && eq(x.y, n)],
);
row(
  "triangle",
  "geo.triangle",
  "scale on a 3–4–5 triangle",
  [1, 2, 5, 10],
  [100, 10000, 1000000],
  "The unsigned area scales by k² from 6.",
  (s, n) => [() => s.geo.triangle([0, 0], [3 * n, 0], [0, 4 * n]).area, (x) => eq(x, 6n * BigInt(n) ** 2n)],
);
row(
  "topology",
  "geo.countTopologies",
  "labeled points",
  [1, 2, 3, 4],
  [5, 6],
  "Compare the counts of labeled topologies with 1,4,29,355,6942,209527.",
  (s, n) => [() => s.geo.countTopologies(n), (x) => eq(x, [0, 1, 4, 29, 355, 6942, 209527][n])],
);
row(
  "logic",
  "logic.countModels",
  "Boolean atoms",
  [1, 2, 4, 8],
  [12, 16, 19, 20, 24],
  "A disjunction of n distinct atoms is false in exactly one of its 2^n valuations.",
  (s, n) => {
    const atoms = series(n, (i) => "p" + i);
    return [() => s.logic.countModels(atoms.join(" | "), atoms), (x) => eq(x, 2n ** BigInt(n) - 1n)];
  },
);
row(
  "proof",
  "logic.entails",
  "successive implications",
  [1, 2, 4, 8],
  [16, 32, 64, 128],
  "The assumptions p₀, p₀→p₁, … imply pₙ by repeated modus ponens.",
  (s, n) => {
    const premises = ["p0", ...series(n, (i) => "p" + i + " -> p" + (i + 1))].join(", ");
    return [() => s.logic.entails(premises, "p" + n).status, (x) => x === "valid"];
  },
);
row(
  "automaton",
  "logic.regexToNFA / logic.toDFA",
  "literal word length",
  [1, 2, 4, 8],
  [16, 32, 64, 128],
  "A recognizer for a literal word accepts that word and rejects the shorter and longer neighbours.",
  (s, n) => {
    const w = "a".repeat(n);
    return [() => s.logic.toDFA(s.logic.regexToNFA(w)), (x) => x.accepts(w) && !x.accepts(w + "a") && !x.accepts(w.slice(1))];
  },
);
row(
  "machine",
  "logic.binaryIncrement.run",
  "input bits",
  [1, 2, 4, 8],
  [32, 128, 512, 2048],
  "Incrementing a string of n ones gives 1 followed by n zeroes.",
  (s, n) => {
    const machine = s.logic.binaryIncrement();
    return [
      () => machine.run("1".repeat(n), { budget: 10 * n + 100 }),
      (x) => String(x.tape).replace(/_/g, "") === "1" + "0".repeat(n),
    ];
  },
);
row(
  "orbit",
  "chaos.logistic.orbit",
  "exact iterations",
  [0, 1, 3, 6, 10],
  [12, 15, 18, 20],
  "At r=4 and x₀=1/3, compare with the unreduced integer recurrence p′=4p(q−p), q′=q².",
  (s, n) => [
    () => s.chaos.logistic(4).orbit("1/3", n).at(-1),
    (x) => {
      let p = 1n,
        q = 3n;
      for (let i = 0; i < n; i++) {
        p = 4n * p * (q - p);
        q = q * q;
      }
      return eq(x, p, q);
    },
  ],
);
row(
  "fractal",
  "chaos.cantor.stage",
  "construction depth",
  [0, 1, 3, 6],
  [10, 14, 18],
  "At stage n the middle-thirds construction consists of exactly 2^n intervals.",
  (s, n) => [() => s.chaos.cantor().stage(n), (x) => x.length === 2 ** n],
);
row(
  "bisection",
  "analytic.bisection",
  "decimal tolerance exponent",
  [2, 4, 6, 8],
  [10, 12, 16, 24],
  "Both the returned root and its final bracket must contain or agree with √2 to the requested tolerance, allowing one double-precision ulp for the floating trace. Check enclosure endpoint squares.",
  (s, n) => [
    () => s.analytic.bisection("x^2-2", [1, 2], { digits: n + 2, steps: Math.ceil(n * Math.log2(10)) + 3 }),
    (x) => {
      const l = x.root.low,
        h = x.root.high,
        row = x.iterations.at(-1);
      return (
        l.multiply(l).compareTo(new s.Rational(2n)) <= 0 &&
        h.multiply(h).compareTo(new s.Rational(2n)) >= 0 &&
        h.subtract(l).compareTo(new s.Rational(1n, 10n ** BigInt(n))) <= 0 &&
        Math.abs(row.x - Math.SQRT2) <= Math.max(2 * 10 ** -n, Number.EPSILON)
      );
    },
  ],
);
row(
  "sequence",
  "analytic.sequence.nFor",
  "decimal tolerance exponent",
  [1, 2, 3, 4],
  [6, 8, 12, 16],
  "For |1/n|<10^−d the first index is 10^d+1, including the strict-boundary case.",
  (s, n) => [() => s.analytic.sequence("1/n").nFor("1/" + 10n ** BigInt(n)), (x) => eq(x.N, 10n ** BigInt(n) + 1n)],
);
row(
  "quad",
  "analytic.quadratureRule",
  "Simpson panels",
  [1, 2, 4, 10],
  [32, 128, 512, 2048],
  "Simpson's rule integrates x³ on [0,1] exactly, giving 1/4 at every panel count.",
  (s, n) => [() => s.analytic.quadratureRule("x^3", [0, 1], { rule: "simpson", n }).value, (x) => eq(x, 1, 4)],
);
row(
  "ode",
  "analytic.odeMethod",
  "Euler steps",
  [1, 4, 10, 50],
  [100, 300, 1000],
  "For y′=y and h=1/n, check the floating Euler iterate against exp(n log1p(1/n)) within 10⁻¹¹. Method error relative to e is separate.",
  (s, n) => [
    () => s.analytic.odeMethod("y", { y0: 1, until: 1, steps: n, method: "euler" }).steps.at(-1).y,
    (x) => near(x, Math.exp(n * Math.log1p(1 / n)), 1e-11),
  ],
);
row(
  "interpolation",
  "analytic.interpolate",
  "distinct nodes",
  [2, 3, 5, 8],
  [16, 32, 64],
  "For nodes sampled on y=2x+1 the interpolant reproduces that line at the off-grid point n+1.",
  (s, n) => {
    const pts = series(n, (i) => [i, 2 * i + 1]);
    return [() => s.analytic.interpolate(pts).at(n + 1), (x) => eq(x, 2 * n + 3)];
  },
);
row(
  "curve",
  "analytic.curve.length",
  "parameter interval end",
  [1, 2, 5, 10],
  [100, 1000, 10000],
  "The straight curve (3t,4t) from 0 to n has length 5n.",
  (s, n) => [() => s.analytic.curve(["3*t", "4*t"], "t").length([0, n]), (x) => inside(x, 5 * n)],
);
row(
  "surface",
  "analytic.surface",
  "coefficient of the mixed term",
  [1, 2, 3, 5],
  [10, 50, 100],
  "The graph z=k u v at the origin has Gaussian curvature −k².",
  (s, n) => [() => s.analytic.surface(["u", "v", n + "*u*v"], ["u", "v"]).at(0, 0).gaussian, (x) => inside(x, -n * n)],
);
row(
  "heat",
  "analytic.heat",
  "requested sine terms",
  [1, 2, 4, 8],
  [16, 32, 64],
  "At x=1/2, t=1/10 a unit sine mode decays to exp(−π²/10). Test containment against the closed form to double precision. A loose tail bound at low order reduces usable precision.",
  (s, n) => [
    () => s.analytic.heat({ k: 1, length: 1, initial: "sin(pi*x)", terms: n }).at("1/2", "1/10").value,
    (x) =>
      x.low.toNumber() <= Math.exp(-(Math.PI ** 2) / 10) + 2e-15 && x.high.toNumber() >= Math.exp(-(Math.PI ** 2) / 10) - 2e-15,
  ],
);
row(
  "wave",
  "analytic.wave",
  "integer periods",
  [1, 2, 3, 5],
  [10, 100, 1000],
  "Unit string with initial displacement sin(πx) and zero velocity returns to amplitude one at its midpoint at time 2n.",
  (s, n) => [() => s.analytic.wave({ c: 1, length: 1, position: "sin(pi*x)" }).at("1/2", 2 * n), (x) => near(x, 1, 1e-7)],
);
row(
  "fourier",
  "analytic.fourier.exact",
  "partial-sum order",
  [1, 2, 4, 8],
  [16, 32, 64],
  "For odd f(x)=x, every cosine coefficient vanishes, including the constant term.",
  (s, n) => [
    () => s.analytic.fourier("x", [-1, 1], { terms: n }).exact(),
    (x) => x.a.length === n + 1 && x.a.every((v) => inside(v, 0) && near(v, 0, 1e-4)),
  ],
);
row(
  "dft",
  "analytic.dft",
  "sample count",
  [2, 4, 8, 16],
  [32, 64, 128, 256],
  "The DFT of a unit impulse is identically one in every frequency bin.",
  (s, n) => {
    const data = series(n, (i) => Number(i === 0));
    return [() => s.analytic.dft(data), (x) => x.values.length === n && x.values.every((v) => String(v) === "1")];
  },
);
row(
  "compound",
  "finance.compound",
  "annual periods",
  [1, 5, 10, 30],
  [100, 500, 2000, 10000],
  "At 5%, the balance on 100 is exactly 100·21^n/20^n.",
  (s, n) => [() => s.finance.compound(100, "5%", n), (x) => eq(x, 100n * 21n ** BigInt(n), 20n ** BigInt(n))],
);
row(
  "annuity",
  "finance.annuity",
  "payments",
  [1, 12, 60, 360],
  [1000, 5000, 20000],
  "At 5% per period a unit annuity-immediate has PV 20·(1−(20/21)^n).",
  (s, n) => [
    () => s.finance.annuity({ payment: 1, rate: "5%", periods: n }).presentValue,
    (x) => eq(x, 20n * (21n ** BigInt(n) - 20n ** BigInt(n)), 21n ** BigInt(n)),
  ],
);
row(
  "tree",
  "finance.binomialTree",
  "time steps",
  [1, 2, 5, 10, 25],
  [50, 100, 250, 2001],
  "A zero-strike European call on a non-dividend-paying stock is worth the spot. Exact factors satisfy d<g<u.",
  (s, n) => [
    () =>
      s.finance.binomialTree({ spot: 50, strike: 0, steps: n, up: "6/5", down: "4/5", growth: "21/20", type: "call" }).price,
    (x) => eq(x, 50),
  ],
);
row(
  "gradient",
  "analytic.gradientDescent",
  "iterations",
  [1, 2, 4, 10],
  [30, 100, 300],
  "For f=x²+y², step 1/4 and start (1,1), each coordinate halves every iteration.",
  (s, n) => [
    () => s.analytic.gradientDescent("x^2+y^2", ["1", "1"], { step: "1/4", steps: n }).final,
    (x) => x.length === 2 && x.every((v) => eq(v, 1, 2n ** BigInt(n))),
  ],
);

row(
  "tuples",
  "stats.die.power",
  "six-sided dice in the ordered sample space",
  [1, 2, 3, 4],
  [7, 9, 32, 100],
  "The implicit product has 6^n ordered tuples. Check the exact count and the probability of the all-sixes tuple without listing it.",
  (s, n) => [
    () => s.stats.die().power(n),
    (x) => x.count === 6n ** BigInt(n) && eq(x.p(Array(n).fill(6)), 1n, 6n ** BigInt(n)),
  ],
);

row(
  "trig",
  "symbolic.evaluate / symbolic.parse",
  "scalar multiplier",
  [1, 2, 10, 100],
  [1000, 1000000],
  "At π/6, n sin(π/6)=n/2. Check inclusion or double agreement.",
  (s, n) => [
    () => s.symbolic.evaluate(s.symbolic.parse(n + "*sin(pi/6)")),
    (x) => (x.low ? inside(x, n, 2) : near(x, n / 2, 1e-10)),
  ],
);
row(
  "alginterp",
  "algebraic.interpolate",
  "equally spaced nodes",
  [2, 3, 4, 6],
  [10, 25, 50, 100],
  "The polynomial interpolating 3+2x has coefficients 3,2 and all higher terms vanish.",
  (s, n) => [
    () => s.algebraic.interpolate(series(n, (i) => [i, 3 + 2 * i])),
    (x) => eq(x[0], 3) && eq(x[1], 2) && x.slice(2).every((v) => eq(v, 0)),
  ],
);
row(
  "legendrepoly",
  "analytic.legendre",
  "polynomial degree",
  [0, 1, 2, 5, 10],
  [20, 50, 100],
  "P_n(1)=1 and P_n(−1)=(−1)^n; coefficients of opposite parity vanish.",
  (s, n) => [
    () => s.analytic.legendre(n),
    (x) => {
      const Q = s.Rational;
      return (
        x.length === n + 1 &&
        eq(
          x.reduce((a, b) => a.add(b), new Q(0n)),
          1,
        ) &&
        x.every((a, i) => (i - n) % 2 === 0 || eq(a, 0))
      );
    },
  ],
);
row(
  "classify",
  "analytic.pde.classify",
  "mixed-derivative coefficient B",
  [0, 1, 2, 3, 5],
  [50, 10000],
  "A=C=1 gives discriminant B²−4. Its sign identifies elliptic, parabolic and hyperbolic cases.",
  (s, n) => [
    () => s.analytic.pde.classify({ A: 1, B: n, C: 1 }),
    (x) => eq(x.discriminant, n * n - 4) && x.type === (n < 2 ? "elliptic" : n === 2 ? "parabolic" : "hyperbolic"),
  ],
);
row(
  "transport",
  "analytic.pde.transport",
  "wave speed",
  [1, 2, 3, 5],
  [10, 100, 10000],
  "At x=1,t=2 with initial data x², translation gives (1−2c)².",
  (s, n) => [() => s.analytic.pde.transport({ speed: n, initial: "x^2" }).at(1, 2).value, (x) => inside(x, (1 - 2 * n) ** 2)],
);
row(
  "fixcount",
  "chaos.catMap.fixedPointCount",
  "iterate",
  [1, 2, 3, 5, 10],
  [100, 1000, 10000],
  "Tr(A^n) satisfies T₀=2,T₁=3,Tₙ=3Tₙ₋₁−Tₙ₋₂. Fixed-point count equals Tₙ−2.",
  (s, n) => [
    () => s.chaos.catMap().fixedPointCount(n),
    (x) => {
      let a = 2n,
        b = 3n;
      for (let i = 0; i < n; i++) [a, b] = [b, 3n * b - a];
      return eq(x, a - 2n);
    },
  ],
);
row(
  "shark",
  "chaos.sharkovskii.forces",
  "period exponent k",
  [1, 2, 3, 5],
  [10, 20, 30],
  "A period 2^k forces a period 2^(k−1) and the reverse implication fails.",
  (s, n) => [
    () => [s.chaos.sharkovskii.forces(2 ** n, 2 ** (n - 1)), s.chaos.sharkovskii.forces(2 ** (n - 1), 2 ** n)],
    (x) => x[0] === true && x[1] === false,
  ],
);
row(
  "cyclic",
  "structures.cyclic.elementOrder",
  "group order",
  [2, 4, 6, 12, 24],
  [100, 1000, 10000],
  "The element 2 of Z/n has order n/gcd(2,n).",
  (s, n) => [
    () => {
      const g = s.structures.cyclic(n);
      return g.elementOrder(g.element(2 % n));
    },
    (x) => eq(x, n / (n % 2 ? 1 : 2)),
  ],
);
row(
  "order",
  "numtheory.multiplicativeOrder",
  "prime modulus",
  [3, 5, 7, 11, 23],
  [101, 1009, 10007],
  "Compute the order by multiplying 2 repeatedly modulo p until the first return to 1.",
  (s, n) => [
    () => s.numtheory.multiplicativeOrder(2n, BigInt(n)),
    (x) => {
      let k = 1,
        a = 2 % n;
      while (a !== 1) {
        a = (a * 2) % n;
        k++;
      }
      return eq(x, k);
    },
  ],
);
row(
  "primitive",
  "numtheory.primitiveRoot",
  "prime modulus",
  [3, 5, 7, 11, 23],
  [101, 1009, 10007],
  "Powers of a primitive root must visit every nonzero residue modulo p.",
  (s, n) => [
    () => s.numtheory.primitiveRoot(BigInt(n)),
    (x) => {
      let a = 1;
      const seen = new Set();
      for (let i = 1; i < n; i++) {
        a = (a * Number(x)) % n;
        seen.add(a);
      }
      return seen.size === n - 1 && !seen.has(0);
    },
  ],
);
row(
  "finitegroup",
  "structures.galoisField",
  "prime characteristic",
  [2, 3, 5, 7],
  [11, 19, 31],
  "Choose an irreducible quadratic over F_p. Exhaustively check a·a⁻¹=1 for each nonzero field element.",
  (s, n) => {
    const square = new Set(series(n, (i) => (i * i) % n)),
      a = series(n, (i) => i).find((k) => !square.has(k));
    const f = s.structures.galoisField(n, 2, n === 2 ? [1, 1, 1] : [n - a, 0, 1]);
    return [
      () =>
        f
          .elements()
          .filter((a) => !f.equals(a, f.zero))
          .map((a) => f.mul(a, f.inv(a))),
      (x) => x.length === n * n - 1 && x.every((v) => f.equals(v, f.one)),
    ];
  },
);
row(
  "rref",
  "linalg.rref.exact",
  "matrix side",
  [1, 2, 4, 8],
  [16, 32, 64, 128],
  "A lower triangular square matrix with diagonal 1 is invertible and reduces to the identity.",
  (s, n) => {
    const m = matrix(n, (i, j) => Number(i >= j));
    return [
      () => s.linalg.rref(m).exact(),
      (x) => x.pivots.length === n && x.matrix.toArray().every((r, i) => r.every((v, j) => eq(v, Number(i === j)))),
    ];
  },
);
row(
  "spline",
  "analytic.spline",
  "equally spaced knots",
  [2, 3, 5, 10],
  [20, 50, 100, 200],
  "Natural cubic interpolation reproduces affine data at the midpoint between the first two knots.",
  (s, n) => {
    const p = series(n, (i) => [i, 3 * i + 2]);
    return [() => s.analytic.spline(p).at("1/2"), (x) => inside(x, 7, 2)];
  },
);
row(
  "simple",
  "finance.simpleInterest",
  "years at 5% per year",
  [0, 1, 5, 10, 30],
  [100, 1000, 100000],
  "Interest on 100 at 5% per year is 5n, giving balance 100+5n.",
  (s, n) => [() => s.finance.simpleInterest(100, "5%", n), (x) => eq(x.interest, 5 * n) && eq(x.total, 100 + 5 * n)],
);
row(
  "actuary",
  "finance.deMoivre.completeExpectation",
  "current age; limiting age 100",
  [0, 20, 40, 65, 90],
  [98, 99],
  "Under de Moivre’s uniform lifetime law, remaining life at age x is uniform on [0,100−x] and has mean (100−x)/2.",
  (s, n) => [() => s.finance.deMoivre(100).completeExpectation(n), (x) => eq(x, 100 - n, 2)],
);
row(
  "loan",
  "finance.loan",
  "monthly payments",
  [1, 12, 60, 360],
  [600, 1200, 2400],
  "At 6% nominal annual interest with monthly payments, the unrounded level payment on 100 equals (1/2)·201^n/(201^n−200^n).",
  (s, n) => [
    () => s.finance.loan({ principal: 100, rate: "6%", periods: n }).exactPayment,
    (x) => eq(x, 201n ** BigInt(n), 2n * (201n ** BigInt(n) - 200n ** BigInt(n))),
  ],
);
row(
  "recursion",
  "logic.recursive.examples.factorial.at",
  "natural-number argument",
  [0, 1, 4, 7],
  [12, 20, 50, 100],
  "Compare primitive-recursive factorial with the integer product 1⋯n.",
  (s, n) => [() => s.logic.recursive.examples.factorial.at(n), (x) => eq(x, fact(n))],
);
row(
  "minDFA",
  "logic.minimizeAutomaton",
  "literal word length",
  [1, 2, 4, 8],
  [16, 32, 64],
  "Minimizing a DFA for a singleton word preserves acceptance of the word and rejects every strict prefix and its one-letter extension.",
  (s, n) => {
    const w = "a".repeat(n),
      d = s.logic.toDFA(s.logic.regexToNFA(w));
    return [
      () => s.logic.minimizeAutomaton(d),
      (x) => x.accepts(w) && !x.accepts(w + "a") && series(n, (k) => w.slice(0, k)).every((p) => !x.accepts(p)),
    ];
  },
);
row(
  "metric",
  "geo.metric.distance",
  "absolute coordinate",
  [0, 1, 3, 10],
  [10000, 1000000],
  "Taxicab distance from (0,−n) to (n,n) equals 3n.",
  (s, n) => [() => s.geo.metric("taxicab").distance([0, -n], [n, n]), (x) => eq(x, 3 * n)],
);
row(
  "bimatrix",
  "discrete.bimatrixGame.pureEquilibria",
  "strategies per player",
  [2, 3, 4, 5],
  [10, 25, 50, 100],
  "For identical identity payoff matrices, exactly the n matching pure profiles are Nash equilibria.",
  (s, n) => {
    const m = matrix(n, (i, j) => Number(i === j));
    return [() => s.discrete.bimatrixGame(m, m).pureEquilibria(), (x) => x.length === n];
  },
);
row(
  "linearfit",
  "stats.linearModel",
  "observations; one predictor",
  [4, 5, 10, 50],
  [200, 1000, 5000],
  "Check recovery of intercept 3 and slope 2 from exact data y=3+2x.",
  (s, n) => {
    const x = series(n, (i) => i),
      y = x.map((i) => 3 + 2 * i);
    return [() => s.stats.linearModel(x, y).coefficients, (v) => eq(v[0], 3) && eq(v[1], 2)];
  },
);

row(
  "complexparse",
  "complex.Complex.parse",
  "real part of the numerator",
  [1, 2, 5, 10],
  [100, 1000000],
  "For (n+i)/(1−i), the exact real and imaginary components are (n−1)/2 and (n+1)/2.",
  (s, n) => [() => s.complex.Complex.parse("(" + n + "+i)/(1-i)"), (x) => eq(x.re, n - 1, 2) && eq(x.im, n + 1, 2)],
);
row(
  "together",
  "symbolic.together",
  "pole separation parameter",
  [1, 2, 3, 5],
  [10, 50, 1000],
  "Combine 1/(x−n)+1/(x+n); at x=0, n+1 and −n−1 compare with 2x/(x²−n²). Exclude both original poles.",
  (s, n) => [
    () => s.symbolic.together("1/(x-" + n + ")+1/(x+" + n + ")"),
    (x) => [0, n + 1, -n - 1].every((k) => eq(x.subs({ x: k }).simplify(), 2 * k, k * k - n * n)),
  ],
);
row(
  "fo",
  "logic.foEntails",
  "unary predicate premises",
  [1, 2, 3, 5],
  [8, 12, 20],
  "Universal premises ∀x Pᵢ(x) entail their conjunction at the named individual a by instantiation.",
  (s, n) => {
    const names = series(n, (i) => "P" + i);
    return [
      () =>
        s.logic.foEntails(
          names.map((k) => "forall x. " + k + "(x)"),
          names.map((k) => k + "(a)").join(" & "),
        ).status,
      (x) => x === "valid",
    ];
  },
);
row(
  "pda",
  "logic.pda",
  "balanced block length",
  [0, 1, 2, 5, 10],
  [25, 100, 500],
  "The PDA accepts aⁿbⁿ (including ε) and rejects aⁿbⁿ⁺¹.",
  (s, n) => {
    const p = s.logic.pda({
      start: "q0",
      accept: ["q2"],
      moves: [
        ["q0", "a", "ε", "q0", "A"],
        ["q0", "ε", "ε", "q1", "ε"],
        ["q1", "b", "A", "q1", "ε"],
        ["q1", "ε", "Z", "q2", "Z"],
      ],
    });
    const w = "a".repeat(n) + "b".repeat(n);
    return [() => [p.accepts(w), p.accepts(w + "b")], (x) => x[0] === true && x[1] === false];
  },
);
row(
  "compose",
  "logic.recursive.compose",
  "natural-number input",
  [0, 1, 5, 21],
  [100, 500, 1000],
  "Compose addition with two identical projections; the result must equal 2n.",
  (s, n) => {
    const { compose, proj, examples } = s.logic.recursive;
    return [() => compose(examples.add, [proj(1, 1), proj(1, 1)]).at(n), (x) => eq(x, 2 * n)];
  },
);
row(
  "mu",
  "logic.recursive.mu",
  "nonnegative radicand",
  [0, 1, 9, 30],
  [100, 10000, 1000000],
  "Unbounded minimization with the predicate (y+1)²>n computes floor(√n). Check adjacent integer squares.",
  (s, n) => {
    const r = s.logic.recursive.mu({ arity: 2, name: "gt", at: (y, x) => ((y + 1n) ** 2n > x ? 0n : 1n) });
    return [
      () => r.at(n),
      (x) => {
        const k = BigInt(x);
        return k * k <= BigInt(n) && (k + 1n) ** 2n > BigInt(n);
      },
    ];
  },
);
row(
  "simdim",
  "chaos.attractors.carpet.similarityDimension",
  "requested bits",
  [8, 16, 24, 40],
  [64, 128, 256],
  "For eight self-similar pieces of ratio 1/3, dimension d solves 3^d=8. Compare enclosure endpoints to log(8)/log(3) to floating precision.",
  (s, n) => [
    () => s.chaos.attractors.carpet().similarityDimension({ bits: n }).interval,
    (x) => {
      const val = Math.log(8) / Math.log(3);
      return (
        x[0].toNumber() <= val + 3e-15 &&
        x[1].toNumber() >= val - 3e-15 &&
        x[1].subtract(x[0]).toNumber() <= 2 ** -Math.min(n, 40)
      );
    },
  ],
);
row(
  "parallelogram",
  "geo.proofs.parallelogram",
  "coordinate scale of a separate specialization",
  [1, 2, 5, 10],
  [100, 10000],
  "Check the fixed symbolic result, then specialize A=(0,0), B=(2n,0), C=(3n,n), D=(n,n). Both diagonal midpoints equal (3n/2,n/2).",
  (s, n) => [
    () => [s.geo.proofs.parallelogram().proved, s.geo.midpoint([0, 0], [3 * n, n]), s.geo.midpoint([2 * n, 0], [n, n])],
    ([proved, ...p]) => proved === true && p.every((a) => eq(a.x, 3 * n, 2) && eq(a.y, n, 2)),
  ],
);
row(
  "ninepoint",
  "geo.proofs.ninePointCircle",
  "coordinate scale of a separate specialization",
  [1, 2, 5, 10],
  [100, 10000],
  "Check the fixed theorem result and a right triangle with legs 4n and 2n. The side-midpoint circle has center (n,n/2) and squared radius 5n²/4.",
  (s, n) => [
    () => [s.geo.proofs.ninePointCircle().proved, s.geo.triangle([0, 0], [4 * n, 0], [0, 2 * n]).ninePointCircle],
    ([proved, p]) => proved === true && eq(p.center.x, n) && eq(p.center.y, n, 2) && eq(p.radius2, 5 * n * n, 4),
  ],
);
row(
  "solids",
  "geo.solids",
  "number of catalog solids checked",
  [1, 2, 3, 5],
  [7, 9],
  "Compare the vertex, edge and face counts with the known convex polyhedra and verify V−E+F=2 for each.",
  (s, n) => {
    const solids = [
      ["tetrahedron", 4, 6, 4],
      ["cube", 8, 12, 6],
      ["octahedron", 6, 12, 8],
      ["dodecahedron", 20, 30, 12],
      ["icosahedron", 12, 30, 20],
      ["cuboctahedron", 12, 24, 14],
      ["truncatedOctahedron", 24, 36, 14],
      ["truncatedTetrahedron", 12, 18, 8],
      ["truncatedCube", 24, 36, 14],
    ].slice(0, n);
    return [
      () => solids.map(([name]) => s.geo.solids[name]()),
      (a) => a.every((s, i) => eq(s.V, solids[i][1]) && eq(s.E, solids[i][2]) && eq(s.F, solids[i][3]) && eq(s.euler, 2)),
    ];
  },
);

row("coins", "units.Q", "quarters of a dollar", [0,1,3,10,40], [1000,1000000], "Each quarter is exactly 25 cents.", (s,n)=>[()=>s.units.Q(n+" quarter").to("cent").value,x=>eq(x,25*n)]);
row("clock", "units.clock.add", "elapsed minutes after 23:30", [0,1,30,90,1440],[10080,525600], "Integer division gives the number of midnight crossings and the remainder gives the exact time on the 24-hour clock.", (s,n)=>[()=>s.units.clock("23:30").add(n+" min"),x=>x.daysLater===Math.floor((1410+n)/1440)&&x.secondsSinceMidnight===((1410+n)%1440)*60]);
row("calendar", "units.simpleDate.addDays", "days after 2000-02-28", [0,1,2,7,30,365],[1461,36524,146097], "Compare the Gregorian date against UTC calendar arithmetic over days, centuries and a 400-year cycle.", (s,n)=>[()=>s.units.simpleDate("2000-02-28").addDays(n),x=>String(x)===new Date(Date.UTC(2000,1,28)+n*86400000).toISOString().slice(0,10)]);
