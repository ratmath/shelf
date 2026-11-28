// Classroom variants of bank exercises. Expectations here apply to the displayed
// computation. An assisted exercise still requires the mathematical step named below.
// Require containment of both rational reference bounds and cap the full width.
// Bounds for 4π and exp(−π²/10) are outward rounded to 15 decimal places.
function encloses(lo, hi, width) {
  return (v) => {
    const Rational = v.low.constructor;
    const lower = new Rational(lo),
      upper = new Rational(hi);
    return !v.low.greaterThan(lower) && !v.high.lessThan(upper) && !v.high.subtract(v.low).greaterThan(new Rational(width));
  };
}
const t = String.raw;
export const revisions = {
  "01.06": { code: "const tens = (486n / 10n) % 10n;\nnew Integer(tens * 10n)", expect: "80" },
  "01.08": { code: 'new Rational(65n).roundTo(-1, "half-up")' },
  "01.11": { code: "R`3*25+2*10+4`", expect: "99" },
  "01.12": {
    code: 'const minutes = BigInt(String(R`2*60+30+45`));\nString(minutes / 60n) + ":" + String(minutes % 60n).padStart(2, "0")',
  },
  "09.04": { role: "State the domain restriction sin(2x) ≠ 0 before canceling a common factor." },
  10.07: { q: t`For the fitted line \(\hat y=0.8x+1.8\), find the residual of the observation \((3,5)\).` },
  "15.20": {
    code: "R`20+70*(4/7)^2`",
    expect: "300/7",
    role: "Model the temperature excess above ambient and infer its ten-minute multiplier from the observations.",
  },
  17.07: {
    role: "Verify x² ≥ 0 and integrate x² on [0,2] to get 8/3. This supplies the normalization argument for this density.",
  },
  18.09: { q: t`For the regression of \(y=(2,4,5,4,6)\) on \(x=(1,2,3,4,5)\) with an intercept, find \(R^2\).` },
  23.02: {
    role: "Check the strict inequality at n=10000 and use monotonicity for every n≥10001. A certificate flag by itself is insufficient.",
  },
  "23.10": { role: "Discard the negative solution because the mean value point must belong to (0,2)." },
  23.11: {
    role: "Use continuity and opposite endpoint signs for existence. The numerical root supplies the requested decimal value.",
  },
  23.15: { role: "The two evaluations illustrate the cases. Use geometric decay for every 0≤x<1 and handle x=1 separately." },
  23.16: {
    code: 'analytic.functionSequence("x^n").uniform(["0","1/2"]).verdict',
    expect: "uniform",
    role: "For the half-open interval prove that the supremum is 1 for each n, although no x in the interval attains it.",
  },
  23.19: {
    role: "Verify that cosine maps [0,1] into itself and bound its derivative by sin(1)<1 before applying the contraction theorem.",
  },
  29.01: {
    a: t`The fixed points are 0 and \(2/3\). The first repels since its multiplier is 3. At \(2/3\) the multiplier is −1, so the linear test is inconclusive. In the displaced coordinate \(y=x-2/3\), the second iterate is \(y-18y^3-27y^4\). For sufficiently small nonzero y this preserves the sign and strictly decreases the magnitude, giving local attraction.`,
    role: "Read “neutral” as a multiplier classification. Use the second iterate to determine nonlinear stability.",
  },
  29.06: {
    role: "The log 2 exponent is typical for the invariant measure of this particular logistic map. The fixed orbit at zero has exponent log 4.",
  },
  "32.10": {
    status: undefined,
    expect: "[6, 10, 14]",
    role: "These bounded languages illustrate increasing state counts. Use the pumping argument to handle every possible pumping length.",
  },
  32.15: {
    status: undefined,
    expect: "running",
    role: "A budget of 1000 steps gives a finite trace. The diagonal contradiction in the solution establishes undecidability.",
  },
  33.03: {
    status: undefined,
    expect: "true",
    role: "The rational triples illustrate the triangle inequality. Prove subadditivity and compare metric balls for all radii near zero.",
  },
  33.04: {
    code: null,
    a: t`\([0,1]\) is compact by Heine–Borel. The cover \((1/n,1)\), \(n\ge2\), of \((0,1)\) has no finite subcover. For any two distinct rationals choose an irrational strictly between them. Its two open half-lines separate the pair in any rational subspace containing both. Thus every connected subset of the rationals has at most one point.`,
  },
  33.07: {
    role: "The fixed-point iteration finds the cosine example. Apply the intermediate value theorem to f(x)−x to handle every continuous self-map.",
  },
  33.14: {
    q: "Can a closed triangulated surface have 8 vertices, 24 edges and 14 triangular faces? Separately, what does Euler characteristic −2 imply for a connected, closed, orientable surface?",
    a: "Each triangle contributes three edge incidences and each edge lies in two triangles. Here 42 ≠ 48, so these data are impossible. Independently, χ=2−2g gives genus two under the stated hypotheses.",
    code: "const incidence = 3*14 === 2*24;\n[incidence, geo.classifySurface({euler: -2, orientable: true}).genus]",
    expect: "[false, 2]",
    role: "Count triangle–edge incidences before interpreting an Euler characteristic as a surface invariant.",
  },
  35.04: {
    q: t`On the unit rod with zero endpoint temperatures and \(u(x,0)=x(1-x)\), find the first Fourier sine coefficient \(b_1\).`,
  },
  35.17: {
    q: t`On the whole line solve \(u_t=u_{xx}\) with initial profile \(e^{-x^2}\). Show the total heat is constant and find it.`,
    role: "Integrate the PDE and use decay of the boundary flux at both infinities. The initial Gaussian integral sets the constant.",
  },
  36.08: {
    q: "On a $250,000, 30-year amortizing loan at nominal 6% compounded monthly, add $200 to every scheduled monthly payment. How many payments are needed?",
  },
  36.12: {
    q: "A 10-year bond with face value 100 pays a 5% nominal annual coupon semiannually. At what nominal yield compounded semiannually does it sell at par?",
  },
  10.09: { q: "For a binomial random variable with 10 trials and success probability 0.3, find P(X≤2)." },
  16.16: {
    q: "An undirected graph has edges AB 4, AC 2, BC 1, BD 5, CD 8, CE 10 and DE 2. Find the weight of a minimum spanning tree.",
  },
  28.02: {
    q: "For the triangle with vertices (0,0), (4,0) and (0,3), find the Euler line and verify that the centroid divides the orthocentre–circumcentre segment in ratio 2:1.",
  },
  28.03: { q: "For the triangle with vertices (0,0), (4,0) and (0,3), find the centre and radius of the nine-point circle." },
  32.17: {
    q: "A four-bit ripple adder has no carry input. It uses one half adder (XOR, AND) and three five-gate full adders. Count the gates and the longest input-to-output gate depth.",
    a: "There are 2+3×5=17 gates. The half adder produces its carry at depth 1. Each further carry adds an AND and an OR along the critical path, giving depth 1+2×3=7.",
    check: undefined,
    expect: "[17, 7]",
  },
  35.13: { q: "Find the steady harmonic temperature in the unit disc at radius 1/2 and angle 0 when the rim is held at cos²θ." },
  36.05: {
    q: "Find the present value of ten payments of $100 each, at the start of each year, at an annual effective rate of 5%.",
  },
  "36.10": {
    q: "A project costs $1000 now and pays $300, $400 and $500 at the ends of years one through three. Find its annual internal rate of return.",
  },
  37.02: {
    q: "Maximize 3x+5y subject to x≤4, 2y≤12, 3x+2y≤18 and x,y≥0. Find the shadow prices in this constraint order and check that the dual value equals 36.",
  },
  13.18: {
    check: encloses("12.566370614359172", "12.566370614359173", "0.000013"),
    role: "Obtain the exact flux 4π from the divergence theorem. The surface integral independently encloses it, with width below 0.000013.",
  },
  30.04: {
    q: "A period-two square wave equals −1 on (−1,0) and +1 on (0,1). To what value does its Fourier series converge at the origin?",
    check: encloses("0", "0", "0.0000000001"),
    role: "Use the jump-average theorem for the infinite series. The finite Fourier evaluation illustrates the value at this point.",
  },
  30.16: {
    check: encloses("0.372707838853437", "0.372707838853438", "0.0000006"),
    role: "Use separation of variables for the time dependence. The evaluated series encloses the predicted value with width below 0.0000006.",
  },
  35.18: {
    check: encloses("1/8", "1/8", "0.000000011"),
    role: "Integrate the steady equation and apply both boundary conditions to obtain the exact polynomial. Compare its midpoint value to the numerical boundary-value enclosure.",
  },
  "05.04": { role: "The floor gives the lower whole number. Add one for the upper bound and read the separately rounded tenth." },
  "07.20": {
    role: "Identify the common midpoint in vector coordinates. The named theorem returns a success flag and statement; the argument in the solution explains the bisection.",
  },
  10.17: {
    role: "Use the two-sided one-sample model; interpret its p-value under the null and check the independence and distribution assumptions for these eight observations.",
  },
  10.18: {
    role: "Each face has expected count ten under fairness. Interpret the tail probability as evidence about this model. A large p-value does not establish fairness.",
  },
  10.19: {
    q: "Of 50 students who studied, 45 passed. Of 50 who did not study, 15 passed. Run the Pearson test of independence without a continuity correction.",
    role: "Use studying as rows and passing as columns. Interpret association in the sample and consider how the students were selected.",
  },
  11.13: {
    role: "Let a side be x and enforce the perimeter by taking the other side as 20−x. The area is strictly concave, so its interior stationary point is the global maximum.",
  },
  15.17: {
    role: "Intersect the nullclines in the feasible quadrant. Identify the exact equilibria before interpreting the computed linearization at each point.",
  },
  "16.20": {
    role: "The call tests the proposed threshold of 25. To show minimality, distribute 24 people evenly across the 12 months.",
  },
  "17.10": {
    role: "The convolution gives the exact tail. For the normal estimate use mean 350, variance 100×35/12 and the continuity-corrected cutoff 369.5.",
  },
  18.05: {
    role: "Preserve the order of the before and after observations so each difference concerns the same patient. Interpret the two-sided test of the mean difference.",
  },
  24.02: {
    role: "Rationalize the difference to explain cancellation. The comparison reports the floating result beside the high-precision value.",
  },
  28.19: {
    a: "For a nondegenerate triangle take the circumcentre as vector origin, so the orthocentre has vector h=a+b+c. The map P↦(H+P)/2 takes the circumcircle to a circle with centre (H+O)/2. Images of A,B,C are the three vertex–orthocentre midpoints. Images of their antipodes are the side midpoints, since (h−a)/2=(b+c)/2. Reflect H across each sideline: that reflection lies on the circumcircle by the supplementary-angle criterion, and its midpoint with H is the altitude foot. Thus all nine points lie on the image circle, with coincidences allowed.",
    role: "Read the construction hypotheses and trace the homothety in the worked solution. A named theorem result alone does not explain the geometry.",
  },
  33.18: {
    role: "Identify the group presented by each output: one free generator, two commuting free generators, or one generator with square one.",
  },
  34.19: {
    a: "On this spherical patch the area integral is cos(1)−cos(2). The two meridians are geodesics; the two parallels contribute a total signed geodesic curvature cos(2)−cos(1). Four right-angle exterior turns sum to 2π. Their sum is 2π, as required for a disk.",
    role: "Orient the boundary consistently, include the corner turns and compare both sides. The Boolean output records agreement for this patch.",
  },
  "06.02": {
    role: "Assume a nondegenerate trapezoid so its height is positive. Dividing by h would require a separate case if the equation were used with h=0.",
  },
  11.09: {
    role: "The routine searches a finite window. Factor the derivative 3(x−3)(x+1) to show these are all the real stationary points.",
  },
  14.16: { role: "Compare the computed rank to the target dimension two. Equality establishes surjectivity." },
  15.15: {
    role: "Combine each eigenvector with its exponential exp(λt) and give the two independent coefficients for the general solution.",
  },
  19.14: {
    role: "Use the meaning of the Carmichael exponent on units. Divisibility of 560 by that exponent supplies the step applying to every coprime base.",
  },
  21.06: {
    role: "The class number and UFD flag identify this ring. Use the two irreducible factorizations of 6 and the norm argument to exhibit the obstruction.",
  },
  25.09: {
    code: "const witness = discrete.planarity(discrete.petersen()).kuratowski;\n[witness.kind, witness.paths]",
    check: ([kind, paths]) => {
      if (kind !== "K3,3" || paths.length !== 9) return false;
      const branches = new Set(paths.flatMap((p) => [p[0], p.at(-1)]));
      const internal = paths.flatMap((p) => p.slice(1, -1));
      const adjacent = (a, b) => !a.split(",").some((i) => b.split(",").includes(i));
      if (
        branches.size !== 6 ||
        internal.some((v) => branches.has(v)) ||
        new Set(internal).size !== internal.length ||
        !paths.every((p) => p.length >= 2 && p.slice(1).every((v, i) => adjacent(p[i], v)))
      )
        return false;
      const edge = (a, b) => paths.some((p) => (p[0] === a && p.at(-1) === b) || (p[0] === b && p.at(-1) === a));
      const seed = paths[0][0],
        right = [...branches].filter((v) => edge(seed, v)),
        left = [...branches].filter((v) => !right.includes(v));
      return left.length === 3 && right.length === 3 && left.every((a) => right.every((b) => edge(a, b)));
    },
    a: "Use the two-element subsets of {1,2,3,4,5} as Petersen vertices; adjacent labels are disjoint. The nine displayed paths have six branch vertices and pairwise disjoint interiors. Suppress the internal degree-two vertices and their endpoints form K₃,₃. This subdivision witnesses nonplanarity.",
  },
  29.11: {
    role: "The code displays the z-coordinates and the stability types. Use the equilibrium equations to recover both signs of the nonzero x and y coordinates.",
  },
  37.04: { role: "The solver flags infeasibility. Subtract the two bounds on the same sum to exhibit the contradiction." },
  37.05: {
    role: "Supply a feasible ray, for example x=y=t with t≥0. Along it the objective grows as 2t, proving the solver status.",
  },
  "37.20": {
    role: "Transpose the constraint matrix, exchange objective and right-hand sides, and set the dual inequality directions. The two solver calls check the proposed dual on this instance.",
  },
};
