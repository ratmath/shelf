// Public-operation limits read at the revisions in measurements.json.
export const guards = [
  [
    /discrete\.hamilton(Cycle|Path)/,
    "discrete/src/paths.js",
    322,
    "Exhaustive Hamiltonian search refuses graphs above 20 vertices.",
  ],
  [
    /discrete\.chromaticNumber/,
    "discrete/src/colouring.js",
    102,
    "The default coloring search budget is 2,000,000 steps. Difficulty depends on graph structure.",
  ],
  [
    /discrete\.coreVertices/,
    "discrete/src/cooperative.js",
    99,
    "Enumerating tight coalitional constraints is capped at six players.",
  ],
  [
    /discrete\.integerProgram/,
    "discrete/src/lp.js",
    437,
    "The default branch-and-bound budget is 20,000 subproblems. A difficult instance can exhaust it with few variables.",
  ],
  [/discrete\.linearProgram/, "discrete/src/lp.js", 251, "The default maxPivots setting is 100,000 for each simplex call."],
  [/logic\.minimize\(/, "logic/src/simplify.js", 156, "Table-based Boolean minimization refuses more than 14 atoms."],
  [
    /logic\.(truthTable|countModels|minterms|maxterms)\(/,
    "logic/src/semantics.js",
    78,
    "A displayed truth table is capped at 16 atoms. Packed bit-table operations have a 22-atom library limit and can hit an engine limit sooner.",
  ],
  [
    /logic\.foEntails/,
    "logic/src/fol-tableau.js",
    244,
    "Defaults search for countermodels up to four elements and allow a 5,000-step tableau budget. An unresolved result leaves the entailment open.",
  ],
  [
    /stats\.dice\(|stats\.die\([^)]*\)\.power\(/,
    "stats/src/finite.js",
    122,
    "A finite distribution product refuses more than 2,000,000 outcomes in an intermediate step. Storing the tuples can exhaust a smaller heap before that guard.",
  ],
  [
    /stats\.mannWhitneyTest/,
    "stats/src/rank.js",
    200,
    "Automatic mode uses exact counting when each group has at most 50 observations and both together have at most 80. Larger cases switch to a normal approximation.",
  ],
  [
    /finance\.binomialTree/,
    "finance/src/options.js",
    119,
    "Exact binomial trees are capped at 2,000 steps. Floating trees share the overall 100,000-step input guard and use approximate arithmetic.",
  ],
  [
    /numtheory\.frobenius/,
    "numtheory/src/diophantine.js",
    94,
    "With more than two coprime positive denominations, the residue-search branch caps the smallest coin at one million. Two denominations use the closed formula.",
  ],
  [
    /geo\.countTopologies/,
    "geo/src/finite-spaces.js",
    274,
    "The counting algorithm accepts at most five points. Listing all topologies is separately capped at four.",
  ],
  [
    /chaos\.(logistic|tent|doubling)[\s\S]*?\.orbit\(/,
    "chaos/src/map.js",
    77,
    "Exact iterations default to a 200,000-bit budget. The first over-budget step depends on the map and seed.",
  ],
];
