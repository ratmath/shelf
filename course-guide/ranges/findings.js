export const findings = [
  {
    id: "input",
    status: "Input contract",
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
    status: "Runtime limit",
    title: "BigInt capacity depends on the runtime",
    matches: /\.pow\(|\*\*|\.orbit\(|R`[^`]*\^/,
    text: "Bun 1.4.2 and Node both accepted 2^1048575 and 2^1048576. The latter shift failed on Bun 1.4.0. Core now declares Bun ≥1.4.2. Passing these two shifts only establishes a lower bound on capacity.",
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
    status: "Fixed",
    title: "The 20-atom model count passes",
    matches: /countModels|truth.table/i,
    text: "The disjunction of 20 distinct atoms has 2²⁰−1 = 1048575 satisfying assignments. Both runtimes now return that count. Logic also removed the extra bit required by its earlier intermediate mask.",
    run: (s) => String(s.logic.countModels(Array.from({ length: 20 }, (_, i) => "p" + i).join(" | "))),
  },
  {
    id: "split",
    status: "Fixed",
    title: "Mixed-denominator mediants stay inside the interval",
    matches: /mediant|FractionInterval/,
    text: "Splitting [1/(−2),1/3] now gives a common endpoint 0/5. Both child intervals lie inside the parent.",
    run: (s) =>
      new s.FractionInterval(new s.Fraction(1, -2), new s.Fraction(1, 3))
        .mediantSplit()
        .map((i) => [String(i.low), String(i.high)]),
  },
  {
    id: "density",
    status: "Qualified",
    title: "A density can carry unproven total mass",
    matches: /fromDensity|normalize.*density/i,
    text: "On [0,1], (1+10⁻⁵⁰)cos(x)/sin(1) has mass 1+10⁻⁵⁰. The default result reports massProven=false and supplies its enclosure. Pass {requireExactMass:true} when a proof of unit mass is required. The strict option refuses this example.",
    run: (s) => {
      const f="(1+1/10^50)*cos(x)/sin(1)";
      const {mass,massProven}=s.stats.fromDensity(f,[0,1]).checks;
      let strict="accepted";
      try { s.stats.fromDensity(f,[0,1],{requireExactMass:true}); } catch(e){ strict=e.name; }
      return {mass,massProven,strict};
    },
  },
  {
    id: "sample",
    status: "Fixed",
    title: "Large sample sizes preserve the exact ceiling",
    matches: /sampleSize|power analysis/i,
    text: "At margin 10⁻⁹, σ=1 and 95% confidence, n and the ceilings of both bound endpoints now equal 3841458820694125959. The large result is a BigInt. Preserve that type during further calculations.",
    run: (s) => {
      const r = s.stats.sampleSize({ margin: "0.000000001", sigma: 1 });
      return [String(r.bound.low.ceil()), String(r.bound.high.ceil()), String(BigInt(r.n))];
    },
  },
  {
    id: "null",
    status: "Fixed",
    title: "Power at the null is handled explicitly",
    matches: /sampleSize|power analysis/i,
    text: "For μ=μ₀, σ=1 and α=0.05, the continuous known-σ test has power 0.05 for every positive sample size. The planner returns the minimum n=1 for a target of 0.04.",
    run: (s) => s.stats.sampleSize({ power: "0.04", mu: 0, mu0: 0, sigma: 1 }).n,
  },
  {
    id: "root",
    status: "Fixed",
    title: "Bisection identifies the root selected by its trace",
    matches: /bisection/,
    text: "For (x−1)(x−6)(x−9) on [0,10], the certificate now returns the root 1 inside the last displayed bracket. A sign-changing interval can still contain several roots.",
    run: (s) => {
      const b = s.analytic.bisection("(x-1)*(x-6)*(x-9)", [0, 10]),
        r = b.iterations.at(-1);
      return [String(b.root), r.a, r.b];
    },
  },
  {
    id: "tail",
    status: "Fixed",
    title: "The verifier rejects a false tail index",
    matches: /verifyCertificate|\.nFor\(|analytic\.sequence/,
    text: "For aₙ=1/(1+(n−50)²) and ε=1/2, changing N to 1 now fails verification. The later term a₅₀=1 proves the modified claim false.",
    run: (s) => {
      const c = s.analytic.sequence("1/(1+(n-50)^2)").nFor("1/2").certificate;
      return s.analytic.verifyCertificate({ ...c, N: 1 }).valid;
    },
  },
  {
    id: "capture",
    status: "Fixed",
    title: "The first-order checker rejects variable capture",
    matches: /foEntails|checkFOProof|first.order|quantifier/i,
    text: "Equality substitution from x=a and ∀x P(a) to ∀x P(x) now produces errors. A two-element model with x assigned to a and P true only of a refutes the conclusion.",
    run: (s) => s.logic.checkFOProof("1. x = a   premise\n2. ∀x P(a)   premise\n3. ∀x P(x)   =E 1, 2").status,
  },
  {
    id: "identity",
    status: "Fixed",
    title: "A display name no longer identifies a dynamical family",
    matches: /invariantDensity|lyapunov|chaos\.logistic/i,
    text: "The custom identity map named “logistic” no longer receives the r=4 logistic exponent. The closed-form helper refuses the unrecognized formula. For the identity, log|f′|=0.",
    run: (s) => s.chaos.invariantDensity(s.chaos.map("x", { name: "logistic", params: { r: 4 } })).exponent,
  },
  {
    id: "boundary",
    status: "Fixed",
    title: "Invalid boundary counts are rejected",
    matches: /classifySurface|classification of surfaces/i,
    text: "Euler characteristic 2 with orientability true and −2 boundary circles now raises GeoError. The boundary count must be a nonnegative integer.",
    run: (s) => s.geo.classifySurface({ euler: 2, orientable: true, boundaryComponents: -2 }).name,
  },
  {
    id:"clockshift", status:"Open", title:"Very large clock durations can lose whole seconds",
    matches:/units\.clock|clock arithmetic/i,
    text:"Adding 9007199254740993 seconds to midnight returns second 27392 of the day. Exact reduction modulo 86400 gives 27393. ClockTime converts the duration to Number before wrapping. For huge durations, reduce with BigInt before constructing a classroom clock.",
    run:s=>[s.units.clock("00:00").add("9007199254740993 s").secondsSinceMidnight,Number(9007199254740993n%86400n)]
  },{
    id:"outcomekey", status:"Open", title:"Two distinct categorical tuples can merge",
    matches:/stats\.(finite|dice|die)\(/,
    text:"A uniform table on the two arrays [‘a,sb’,‘c’] and [‘a’,‘b,sc’] should give each probability 1/2. The table reports one outcome with probability 1 because the composite string keys collide. Use unambiguous scalar IDs for such labels. Ordinary numeric dice faces have distinct keys.",
    run:s=>{const x=["a,sb","c"],y=["a","b,sc"];const d=s.stats.finite([x,y]);return [d.size,String(d.p(x)),String(d.p(y))];}
  }
];
