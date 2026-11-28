import { probes } from "./probes.js";

const groups = [
  ["decimal", /roundTo|toDecimal|toScientificNotation|toRepeatingDecimal/],
  ["list", /\b(range|sum|product)\s*\(/],
  ["fraction", /toMixedString|divmod|\.abs\(/],
  ["rref", /linalg\.(spaces|rank|nullspace|lu|inverse|cond)/],
  ["eigen", /linalg\.(eigen|jordan|charpoly|singularValues|definiteness|symmetricEigen|methods\.powerMethod)/],
  ["ls", /linalg\.gramSchmidt|analytic\.leastSquares/],
  ["solve", /linalg\.methods|symbolic\.solveSystem|analytic\.linearSystem/],
  [
    "point",
    /geo\.(crossRatio|collinear|inversion|projectivePlane|circle|line|rotation|reflection|hpoint|point|dot|distance|translation|perpendicular|dilation|horizon|tangent)/,
  ],
  ["triangle", /geo\.(interiorAngle|pick|polygon|triangle|htriangle|striangle|angleSum)/],
  ["topology", /geo\.(simplicial|surface|classifySurface)/],
  ["residue", /complex\.(countZeros|argumentPrinciple|trigIntegral|realLineIntegral|laurent|contourIntegral|singularities)/],
  ["complex", /complex\./],
  [
    "derivative",
    /symbolic\.(extrema|implicitDiff|inflections|leibniz|taylor)|analytic\.(lagrange|field|metric|curl|divergence|potential)/,
  ],
  ["integral", /analytic\.(greens|lineIntegral|surfaceIntegral|changeOfVariables|reverseOrder|darboux)|symbolic\.(sum|apart)/],
  ["linear", /symbolic\.solve/],
  ["poly", /symbolic\.|algebraic\.(groebner|ideal|cyclotomic|cosMinimal|factor|isIrreducible|polynomial)/],
  ["radical", /algebraic\.(sqrt|roots|constructible|fromQuadratic|extension)/],
  ["infer", /stats\.(.*Test|.*Interval|power|anova|fit|betaPrior)/],
  ["tuples", /stats\.(dice|finite|die)\b/],
  ["binomial", /stats\.(hypergeometric|geometric|poisson)/],
  ["density", /stats\.(exponential|uniform)/],
  ["median", /stats\.(quartiles|iqr|modes)/],
  ["mean", /stats\.(variance|sd|range|correlation)/],
  ["ring", /structures\.(Zn|ring|ideal|gaussianIntegers|quadraticRing|polynomialDomain)/],
  ["cyclic", /structures\.(cyclic|abelianGroups)/],
  ["symmetric", /structures\.(dihedral|alternating|quaternion|action|sign|burnside|symmetric)/],
  ["modular", /numtheory\.(mod|crt|jacobi|legendre|sqrtsMod|carmichael|pell)/],
  ["gcd", /numtheory\.(egcd|gcd|frobenius|solveLinear|nonNegativeSolutions)/],
  ["factor", /numtheory\./],
  ["colour", /discrete\.(chromatic|isIsomorphic|maximumClique|maximumIndependentSet|hamilton)/],
  ["matching", /discrete\.(maxFlow|stableMatching)/],
  [
    "graph",
    /discrete\.(graph|digraph|complete|cycleGraph|walks|spectrum|planarity|prufer|hypercube|bridges|girth|diameter|cutVertices|eulerTour|minimumSpanningTree|shortestPath|petersen)/,
  ],
  ["partitions", /discrete\.(stirling|bell|partition|surjection)/],
  [
    "choose",
    /discrete\.(catalan|composition|dyck|derangement|multinomial|multichoose|labelledTrees|inclusionExclusion|countColourings|binomial)/,
  ],
  ["game", /discrete\.(saddlePoints|bimatrixGame|cgame|cooperativeGame|shapley|weightedVoting|coreVertices)/],
  ["lp", /discrete\.transportation/],
  [
    "proof",
    /logic\.(foEntails|checkProof|prove|checkResolution|findModel|modalValid|validSyllogisms|syllogism|skolemize|prenex)/,
  ],
  ["logic", /logic\.(countModels|equivalent\b|valid\b|classify|cnf|evaluate|minimize\b|fromMinterms|satisfiable|adders)/],
  ["automaton", /logic\.(automaton|equivalentAutomata|grammar|pda|product|toRegex|toDFA)/],
  ["machine", /logic\.(turing|recursive)/],
  ["fractal", /chaos\.(cantor|attractors|moran)/],
  ["orbit", /chaos\./],
  ["wave", /analytic\.(wave|sturmLiouville)/],
  ["heat", /analytic\.(heat|laplaceRectangle|laplaceDisc)/],
  ["fourier", /analytic\.(fourier|laplace|inverseLaplace)/],
  ["dft", /analytic\.(alias|convolution)/],
  ["ode", /analytic\.(ode|firstOrder|exactEquation|linearODE|planarSystem|seriesSolution|stability|bvp)/],
  ["bisection", /analytic\.(newton|secant|fixedPoint)/],
  ["quad", /analytic\.(gaussRule|richardson)/],
  ["sequence", /analytic\.(sequence|functionSequence|powerSeries|verifyCertificate|deltaFor)/],
  ["annuity", /finance\.(bond|yieldCurve|irr|npv|perpetuity)/],
  ["tree", /finance\.(blackScholes|parity|strategy)/],
  ["compound", /finance\./],
];
const packageNames =
  /\b(core|algebraic|analytic|linalg|structures|symbolic|complex|discrete|stats|numtheory|logic|chaos|geo|finance|units)\.([A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*)/g;
export function apiInfo(d) {
  let code = d.code ?? "";
  for (const match of code.matchAll(
    /\bconst\s+(\w+)\s*=\s*(algebraic|analytic|linalg|structures|symbolic|complex|discrete|stats|numtheory|logic|chaos|geo|finance)\s*;/g,
  ))
    code = code.replace(new RegExp("\\b" + match[1] + "\\.", "g"), match[2] + ".");
  const paths = new Set([...code.matchAll(packageNames)].map((m) => m[0]));
  for (const name of d.module?.names ?? [])
    if (!["core", "units"].includes(name) && d.module.packages.includes("core") && !d.module.packages.includes(name))
      paths.add("core." + name);
  const methods = new Set([...code.matchAll(/\.(\w+)\s*\(/g)].map((m) => m[1]));
  return { code, paths: [...paths], methods };
}
export function workload(d, unit) {
  const { paths, methods, code } = apiInfo(d);
  if (!paths.length && !d.module) return null;
  if (/units\.Q\([^)]*\b(quarter|dime|nickel|penny|cent|USD)\b/.test(code)) return {id:"coins",match:true};
  if (code.includes("logic.recursive")) {
    if (/\bfactorial\.at/.test(code)) return { id: "recursion", match: true };
    if (/\bmu\(/.test(code)) return { id: "mu", match: true };
    if (/\bcompose\(/.test(code)) return { id: "compose", match: true };
  }
  let best = null,
    score = 0;
  for (const [id, p] of Object.entries(probes)) {
    if(id==="coins")continue;
    const names = p.api.split(" / ");
    const hit = names.every((name) => {
      const parts = name.split(".");
      return paths.some(
        (k) =>
          name === k ||
          (name.startsWith(k + ".") &&
            name
              .slice(k.length + 1)
              .split(".")
              .every((m) => methods.has(m))) ||
          (k.startsWith(name + ".") && parts.length >= 2),
      );
    });
    const weight = hit ? Math.max(...names.map((s) => s.length)) + (/^(whole|complex)$/.test(id) ? -12 : 0) : 0;
    if (weight > score) {
      score = weight;
      best = id;
    }
  }
  if (best && best !== "whole") return { id: best, match: true };
  for (const [id, re] of groups) if (re.test(code)) return { id, match: false };
  if (best === "whole" && !code.includes("/") && !code.includes(".") && !code.includes("^")) return { id: best, match: true };
  if (paths.some((x) => x.startsWith("core.")) && paths.every((x) => x.startsWith("core.")))
    return { id: /\^|\.pow\(/.test(code) ? "bits" : /\/|\d\.\d/.test(code) ? "fraction" : "whole", match: false };
  return { id: unit, match: false };
}
export function upstreamMatches(d, cases) {
  const { paths, methods } = apiInfo(d);
  const matches = [];
  for (const path of paths) {
    const choices = [...methods].map((m) => path + "." + m).filter((k) => Object.hasOwn(cases, k));
    for (const k of [path, ...choices]) if (Object.hasOwn(cases, k) && !matches.includes(k)) matches.push(k);
  }
  return matches;
}
