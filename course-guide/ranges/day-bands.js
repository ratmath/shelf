// Lesson-specific estimates. A course's five unit bands supply the broader syllabus context.
const bands = [
  [
    /\b(skip count|counting on|counting back|counting collections)/i,
    "Use collections of 0–20 for counting by ones and short runs within 0–100 for skip counting.",
  ],
  [
    /place value|expanded form|read.*number|comparing whole|base.ten/i,
    "Use two or three place-value columns in introductory examples. Later examples may add columns through the millions.",
  ],
  [
    /addition facts|subtraction facts|make a ten|doubles facts|fact families/i,
    "Use two single-digit operands and totals up to about 20.",
  ],
  [
    /\b(coin|coins|change|money|cents)\b/i,
    "Use a few coin denominations or one transaction, usually with two decimal places and totals small enough to count by hand.",
  ],
  [
    /clock|elapsed time|telling time/i,
    "Use one or two clock readings in a 12- or 24-hour day, typically to the nearest 5 or 15 minutes.",
  ],
  [
    /least.common.multiple|common denominator|unlike denominators|equivalent fractions/i,
    "Use two to four fractions with nonzero denominators commonly between 2 and 20. Larger relatively prime denominators test intermediate growth.",
  ],
  [
    /percent|discount|sales tax|markup/i,
    "Use one or two successive rates, often 1–100%, and two decimal places for monetary results. Explicitly identify the base for each rate.",
  ],
  [
    /roundTo|rounding decimals|rounding whole/i,
    "Typical exercises round at one stated place, from hundreds or tens through tenths, hundredths or thousandths.",
  ],
  [
    /\bunits\.Q\b/,
    "Use one measured quantity with a short unit expression. Common conversions range from a factor of 10 to 1,000 in either direction.",
  ],
  [
    /symbolic\.solveSystem/,
    "Linear systems in written exercises usually have two or three unknowns and as many equations. Include a dependent or inconsistent pair.",
  ],
  [
    /symbolic\.solveInequality/,
    "Use one real variable with one or two inequality signs and low-degree expressions. Record excluded endpoints and signs of factors.",
  ],
  [
    /symbolic\.solve\b/,
    "Start with one unknown, small signed coefficients and degree one or two. Higher-degree or parameter-dependent equations need separate cases.",
  ],
  [
    /symbolic\.(factor|expand|completeSquare|together|apart)|factoring polynomial/i,
    "Use one or two variables and polynomial degrees roughly 2–6. Rational expressions often have two or three denominator factors.",
  ],
  [
    /symbolic\.(integrate|leibniz)|analytic\.(greens|surfaceIntegral|lineIntegral|changeOfVariables|reverseOrder)/,
    "Use a low-degree or elementary integrand and one to three integration variables, with one interval per dimension or a few piecewise bounds.",
  ],
  [
    /symbolic\.(limit)|one.sided limit|removable discontinuity/i,
    "Use one approach point or infinity, low-degree rational or elementary functions, and both directions when the domain permits.",
  ],
  [
    /taylor|power.series|seriesSolution/i,
    "Typical hand calculations keep 2–10 nonzero terms. Specify the expansion center and distance of the evaluation point from it.",
  ],
  [
    /symbolic\.sym.*\.diff|implicitDiff|inflections|symbolic\.extrema|stationary point/i,
    "Use one or two independent variables and first or second derivatives of short expressions. Check endpoints, singularities and the domain.",
  ],
  [
    /algebraic\.interpolate|analytic\.(interpolate|spline|chebyshevNodes)/,
    "Use roughly 3–10 distinct nodes. On the line, compare both a nodal value and a value between nodes.",
  ],
  [
    /linalg\.(det|inverse|rref|rank|nullspace|solve\b|lu\b|spaces)|row.reduction/i,
    "Hand calculations usually use 2–5 rows and columns with small integer or rational entries. Include deficient rank as a separate case.",
  ],
  [
    /linalg\.(eigen|jordan|charpoly|singularValues|definiteness|symmetricEigen)/,
    "Use 2×2 through 4×4 matrices for hand spectra, including repeated eigenvalues. An entry’s size alone gives little indication of root-isolation cost.",
  ],
  [
    /leastSquares|linearModel|regression|correlation/i,
    "Hand fits use about 4–12 paired observations. A classroom dataset can have tens to hundreds of rows and one to five predictors. Include a nonconstant predictor.",
  ],
  [
    /stats\.(mean\b|median|variance\b|sd\b|quartiles|modes|iqr|range\b)/,
    "Use lists of about 4–30 values by hand and tens to hundreds on a calculator. Include ties, fractions and even or odd sample sizes as appropriate.",
  ],
  [
    /stats\.(die|dice|finite|bayes)/,
    "Use a few events or a table of roughly 2–36 elementary outcomes. Two to four independent dice are common; verify whether the question needs ordered tuples or a sum.",
  ],
  [
    /stats\.(binomial|hypergeometric|geometric|poisson)/,
    "Typical examples use small integer counts, trial or population sizes from a few to about 100, and probabilities strictly between 0 and 1 unless studying an endpoint.",
  ],
  [
    /stats\.(normal|exponential|uniform|fromDensity)/,
    "Use a scalar random variable, one or two parameters, and one or two probability bounds. Normal-table exercises tend to stay within about 3 standard deviations.",
  ],
  [
    /stats\.markovChain/,
    "Use about 2–10 states, nonnegative rational transition probabilities and rows summing to one. Vary the class structure when testing uniqueness.",
  ],
  [
    /stats\.sampleSize|stats\.power/,
    "Use common confidence or power levels of 80–99%, margins around 0.01–0.1 on a unit scale, and a stated nonzero effect for a power calculation.",
  ],
  [
    /stats\.(anova|.*Test|.*Interval)/,
    "Typical exercises use 5–100 observations per group, or small count tables; confidence levels commonly run from 90% to 99%. The admissible data depend on the named procedure.",
  ],
  [
    /numtheory\.(modPow|crt|modInverse|legendre|jacobi|primitiveRoot|multiplicativeOrder|sqrtsMod)/,
    "Use small moduli, often 2–200, and one to four congruences or trial residues. Verify coprimality or primality when required.",
  ],
  [
    /numtheory\.(factor|primePi|sigma|tau|totient|isPerfect|mobius|carmichael)/,
    "Typical hand examples are positive integers up to thousands. For computation, distinguish a known-factor input or prime-count endpoint from a hard semiprime.",
  ],
  [
    /galoisField|conwayPolynomial|quadraticRing/,
    "Use characteristic 2, 3, 5 or 7 and extension degrees typically 2–4. Listing every element costs pᵈ entries.",
  ],
  [
    /galoisGroup|cyclotomic|isIrreducible|constructible|groebner|cosMinimal/,
    "Use low-degree defining polynomials, often degree 2–5, and one or two generators. State the base field and multiplicity or irreducibility assumptions.",
  ],
  [
    /structures\.(symmetric|alternating|cyclic|dihedral|quaternion|action)|Sylow/i,
    "Common examples include cyclic orders under 30, polygons with 3–12 sides, and permutations on 3–5 letters. Group order and permutation degree measure different things.",
  ],
  [
    /structures\.(smithForm|integerModule)|boundary matrix/i,
    "Hand examples use roughly 2–6 rows and columns over the integers. Keep entries small and specify the coefficient ring.",
  ],
  [
    /complex\.(residue|contourIntegral|countZeros|realLineIntegral|singularities|argumentPrinciple)|isolated singularit/i,
    "Use one oriented contour and roughly 1–4 candidate poles or zeros, commonly of order 1–3. Their separation from the contour matters.",
  ],
  [
    /complex\.(log|pow|roots|gamma|exp|polar|complex|Complex|zeta|mobius|rect)|complex arithmetic/i,
    "Use one to three complex inputs, often with small rational coordinates. State the branch, and handle zeros or cut crossings explicitly.",
  ],
  [
    /analytic\.(bisection|secant|newton|fixedPoint)/,
    "Use one scalar function, one starting point or bracket and about 3–20 displayed iterations. Typical requested errors are 10⁻³ to 10⁻¹⁰.",
  ],
  [
    /analytic\.(deltaFor|verifyCertificate|sequence|functionSequence)|epsilon.delta/i,
    "Classroom tolerances often range from 10⁻¹ to 10⁻⁶. The associated N or δ can be orders of magnitude larger or smaller, depending on the function.",
  ],
  [
    /analytic\.(odeMethod|odeSolve|firstOrder|linearODE|linearSystem|bvp|planarSystem)|Euler.s method/i,
    "Use a scalar ODE or a two-state system with a short time interval. Hand traces use a few steps and classroom comparisons commonly use 10–100.",
  ],
  [
    /discrete\.(chromatic|maximumClique|maximumIndependentSet|hamilton|planarity|isIsomorphic)/,
    "Hand graph examples usually have 3–12 vertices. Include edges or graph density as a second input because exact searches of the same order can differ sharply.",
  ],
  [
    /discrete\.(maximumMatching|maxFlow|assignment|transportation|stableMatching)/,
    "Use about 2–8 agents on each side or 3–12 network vertices. Store costs, capacities and missing or forbidden edges explicitly.",
  ],
  [
    /discrete\.(spanningTreeCount|walks|minimumSpanningTree|graph|digraph|complete|prufer|isBipartite|cycleGraph|petersen)/,
    "Use 3–20 labeled vertices and a stated edge list. For a walk count also supply length, usually a single digit in a hand problem.",
  ],
  [
    /discrete\.(binomial|multinomial|multichoose|derangementCount|stirling|partitionCount|bell|surjections|dyckWords|catalan)/,
    "Use about 3–20 labeled objects in hand examples. Counts can describe sets far too large to list. Enumeration exercises generally use fewer than ten objects.",
  ],
  [
    /discrete\.(bimatrixGame|matrixGame|saddlePoints|shapley|weightedVoting|cooperativeGame|borda|condorcet|apportion)/,
    "Hand payoff tables often have 2–4 strategies per player. Coalition or voting examples commonly have 3–8 players or candidates.",
  ],
  [
    /discrete\.(integerProgram|linearProgram)|linear programming/i,
    "Use 2–5 variables for a worked linear program or about 2–10 binary choices, a handful of constraints and small exact coefficients.",
  ],
  [
    /chaos\.(logistic|tent|doubling|catMap|henon|itinerary|sensitivity|superstable|periodDoubling)/,
    "Use short exact orbits, often 3–12 iterations, from rational seeds. A classroom plot can need hundreds of approximate iterates and has a different precision contract.",
  ],
  [
    /chaos\.(cantor|attractors|moran)|fractal dimension/i,
    "Use 2–8 similarity maps or construction depths typically 0–8. Compare dimension estimates with the number and ratios of pieces.",
  ],
  [
    /analytic\.(fourier|dft|convolution|alias|legendre|sturmLiouville)/,
    "Keep about 2–16 harmonics, nodes or modes in a worked example. For a transform specify interval, frequency convention and sampling rate.",
  ],
  [
    /analytic\.(wave|heat|pde|laplaceRectangle|laplaceDisc)/,
    "Use a one- or two-dimensional domain, simple boundary data and typically 1–16 modes or one characteristic. Record physical units and compatibility at the boundary.",
  ],
  [
    /logic\.(foEntails|checkFOProof|prenex|skolemize|structure|modalValid|findModel)/,
    "Use one or two quantifier alternations, a few predicate symbols and 1–5 individuals or worlds in explicit finite models. A universal validity claim ranges beyond these finite examples.",
  ],
  [
    /logic\.(countModels|valid\b|entails|satisfiable|cnf|classify|evaluate|minimize\b|fromMinterms|equivalent\b)/,
    "Typical written truth tables have 1–6 atoms and therefore 2–64 rows. Proof search and identifying a single model have different scaling.",
  ],
  [
    /logic\.(checkProof|checkResolution|prove|syllogism)/,
    "Use a handful of premises and approximately 3–20 proof lines. Subproofs, rule scope and variable binding determine validity.",
  ],
  [
    /logic\.(automaton|pda|grammar|toDFA|regexToNFA|minimizeAutomaton|binaryIncrement|turing|toRegex|recursive)/,
    "Use a handful of states or rules, an alphabet of 1–3 symbols and words commonly of length 0–20. State a step budget for search or simulation.",
  ],
  [
    /geo\.countTopologies/,
    "Hand enumeration is normally limited to 1–3 labeled points. Four and five points already need substantial bookkeeping.",
  ],
  [
    /geo\.(surface|classifySurface|simplicial)|Euler characteristic|fundamental group/i,
    "Use a low-genus surface or a small complex with a few to tens of faces. Face identifications and valid boundary data matter as much as counts.",
  ],
  [
    /analytic\.(curve|surface|metric)|curvature|geodesic/i,
    "Use one or two parameters, two or three ambient coordinates and one regular evaluation point or a short parameter interval.",
  ],
  [
    /finance\.(loan|annuity|bond|yieldCurve|compound|simpleInterest|irr|npv)/,
    "Use a few annual cash flows or 12–360 monthly periods, usually with moderate annual rates. Round monetary payments under the contract’s stated convention.",
  ],
  [
    /finance\.(binomialTree|blackScholes|strategy|parity)/,
    "Hand trees usually use 1–3 steps, classroom numerical trees about 5–25. Use consistent per-step factors and volatility/time units.",
  ],
  [
    /finance\.deMoivre/,
    "Use a limiting age around 80–120 years and a current age strictly below it when conditioning on survival.",
  ],
  [
    /geo\.(proofs\.|solids\[|solids\.)/,
    "This example selects a built-in theorem or solid. The input is a discrete choice from a finite catalog. The displayed call has no freely scalable numeric argument.",
  ],
];
export function dayBand(d) {
  const text = (d.code ?? "") + " " + d.topic;
  return bands.find(([re]) => re.test(text))?.[1] ?? "";
}
