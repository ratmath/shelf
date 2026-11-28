export const findings = [
  {
    id: "input",
    title: "An integer can lose a digit before RatMath receives it",
    matches: /\b(Rational|Integer|Number)\b|R`/,
    text: "The decimal integer 9007199254740993 supplied as a JavaScript Number has already become 9007199254740992. The Rational constructor refuses this unsafe Number. Supply a BigInt or an exact string. Converting a rounded Number back to BigInt preserves the earlier error.",
    run: (s) => {
      let unsafe;
      try {
        unsafe = String(new s.Rational(9007199254740993));
      } catch (e) {
        unsafe = e.message;
      }
      return {
        numberSeen: String(9007199254740993),
        constructorResult: unsafe,
        fromString: String(new s.Rational("9007199254740993")),
        fromBigInt: String(new s.Rational(9007199254740993n)),
      };
    },
  },
  {
    id: "bigint",
    title: "BigInt capacity depends on the runtime",
    matches: /\.pow\(|\*\*|\.orbit\(|R`[^`]*\^/,
    text: "On Bun 1.4.0 the shift producing 2^1048575 succeeded and the next one raised a BigInt size error. Node accepted both in this checkout. An intermediate numerator or denominator can reach the limit while the represented value is small.",
    run: () =>
      [1048575, 1048576].map((k) => {
        try {
          return 1n << BigInt(k) > 0n ? "accepted" : "unexpected";
        } catch (e) {
          return e.message;
        }
      }),
  },
  {
    id: "modelbits",
    title: "A 20-atom truth table reaches Bun’s BigInt limit",
    matches: /countModels|truth.table/i,
    text: "Counting models of a disjunction of 20 distinct atoms needs a truth bitset with 2²⁰ positions. Node returned 1048575. Bun 1.4.0 raised a BigInt size error before the library’s 22-atom guard. This is a runtime refusal at a realistic computational assignment size.",
    run: (s) => String(s.logic.countModels(Array.from({ length: 20 }, (_, i) => "p" + i).join(" | "))),
  },
  {
    id: "split",
    title: "A negative denominator can put a mediant outside its interval",
    matches: /mediant|FractionInterval/,
    text: "Splitting [1/(−2),1/3] returned a split point of 2. Write the first endpoint as −1/2 and check that each child stays inside the parent.",
    run: (s) =>
      new s.FractionInterval(new s.Fraction(1, -2), new s.Fraction(1, 3))
        .mediantSplit()
        .map((i) => [String(i.low), String(i.high)]),
  },
  {
    id: "density",
    title: "An enclosure of one can admit an unnormalized density",
    matches: /fromDensity|normalize.*density/i,
    text: "On [0,1], (1+10⁻⁵⁰)cos(x)/sin(1) has mass 1+10⁻⁵⁰. fromDensity accepted it with mass status “enclosure”. An interval containing one cannot certify equality to one.",
    run: (s) => s.stats.fromDensity("(1+1/10^50)*cos(x)/sin(1)", [0, 1]).checks,
  },
  {
    id: "sample",
    title: "A large sample size can round to the wrong integer",
    matches: /sampleSize|power analysis/i,
    text: "At margin 10⁻⁹, σ=1 and 95% confidence, both endpoints of the returned bound have ceiling 3841458820694125959. The returned n represents 3841458820694126080. Read the ceilings as exact integers and check that they agree.",
    run: (s) => {
      const r = s.stats.sampleSize({ margin: "0.000000001", sigma: 1 });
      return [String(r.bound.low.ceil()), String(r.bound.high.ceil()), String(BigInt(r.n))];
    },
  },
  {
    id: "null",
    title: "The power planner refuses an attainable target at the null",
    matches: /sampleSize|power analysis/i,
    text: "With μ=μ₀, σ=1 and α=0.05, power for the continuous known-σ test is 0.05. A requested minimum of 0.04 is already satisfied. The planner refuses this case.",
    run: (s) => s.stats.sampleSize({ power: "0.04", mu: 0, mu0: 0, sigma: 1 }),
  },
  {
    id: "root",
    title: "A root certificate and its iteration trace can select different roots",
    matches: /bisection/,
    text: "On [0,10] for (x−1)(x−6)(x−9), bisection reported the exact root 6 while its last bracket enclosed 1. Isolate a single root before using the reported error or interpreting the trace.",
    run: (s) => {
      const b = s.analytic.bisection("(x-1)*(x-6)*(x-9)", [0, 10]),
        r = b.iterations.at(-1);
      return [String(b.root), r.a, r.b];
    },
  },
  {
    id: "tail",
    title: "A sequence certificate can miss a later violation",
    matches: /verifyCertificate|\.nFor\(|analytic\.sequence/,
    text: "For aₙ=1/(1+(n−50)²) the checker accepted a certificate changed to N=1 at ε=1/2. Yet a₅₀=1. Verify that monotonicity or a uniform bound covers every index from the claimed N onward.",
    run: (s) => {
      const c = s.analytic.sequence("1/(1+(n-50)^2)").nFor("1/2").certificate;
      return s.analytic.verifyCertificate({ ...c, N: 1 }).valid;
    },
  },
  {
    id: "capture",
    title: "First-order equality substitution can capture a variable",
    matches: /foEntails|checkFOProof|first.order|quantifier/i,
    text: "The checker accepted ∀x P(x) from x=a and ∀x P(a) by equality substitution. A two-element model with x assigned to a and P true only of a refutes the conclusion. Check substitutions for capture and rename bound variables first.",
    run: (s) => s.logic.checkFOProof("1. x = a   premise\n2. ∀x P(a)   premise\n3. ∀x P(x)   =E 1, 2").status,
  },
  {
    id: "identity",
    title: "A custom map’s name can trigger the wrong dynamical formula",
    matches: /invariantDensity|lyapunov|chaos\.logistic/i,
    text: "Naming the identity map “logistic” with metadata r=4 returned a Lyapunov exponent of log(2) from invariantDensity. The identity has derivative 1 and exponent 0. Use the actual map formula to check a named-map shortcut.",
    run: (s) => s.chaos.invariantDensity(s.chaos.map("x", { name: "logistic", params: { r: 4 } })).exponent,
  },
  {
    id: "boundary",
    title: "An impossible boundary count can produce a surface name",
    matches: /classifySurface|classification of surfaces/i,
    text: "Euler characteristic 2 with orientability true and −2 boundary components returned “torus with -2 holes”. Validate nonnegative integer boundary counts before applying the surface classification.",
    run: (s) => s.geo.classifySurface({ euler: 2, orientable: true, boundaryComponents: -2 }).name,
  },
];
