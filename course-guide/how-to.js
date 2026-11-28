// Brief reading instructions for recurring public APIs. Exercise-specific
// mathematical qualifications in review.js take precedence in the lesson.
const patterns = [
  [/units\.clock\(/, "Start with an explicit 12- or 24-hour time and add a duration with units. Read daysLater when the move crosses midnight. Clock arithmetic accepts whole seconds."],
  [/units\.simpleDate\(/, "Enter a Gregorian date as YYYY-MM-DD. Add whole days, then read weekdayName. These classroom dates cover years 1–9999."],
  [/units\.Q\([^)]*(quarter|penny|dime|nickel|cent)/, "Enter each US coin count with its denomination, add the quantities, then convert the total to cents or USD."],
  [/\.roundTo\(/, "A negative place rounds to tens or hundreds. Core’s default half-up rule sends ties away from zero. For example, 65 rounds to 70 at the tens place, while half-even gives 60."],
  [/\.placeValue\(/, "Place zero is ones, place one is tens, and place minus one is tenths. digitAt gives the digit and placeValue gives its contribution."],
  [
    /\bsequence\(/,
    "Enter the term in n. The sequence method works with the rule for the terms, so retain the index and its starting value when adapting the example.",
  ],
  [
    /\bpowerSeries\(/,
    "Enter the coefficient as a function of the index. Keep the centre and starting index with the series when reading the convergence result.",
  ],
  [
    /\bsymbolic\.integrate\(/,
    "Pass the integrand and variable separately. Finite bounds request a definite integral. For an antiderivative, differentiate the proposed expression on its domain.",
  ],
  [
    /\bsymbolic\.limit\(/,
    "Supply the expression, variable and approach point. At jumps and endpoints the direction of approach matters.",
  ],
  [
    /\bsymbolic\.solve\(/,
    "Write the equation and name the variable to solve for. Check returned candidates against the original domain and any restrictions in the question.",
  ],
  [
    /\bsymbolic\.equal\(/,
    "Compare the two expressions symbolically. Work on their common domain, including any restrictions introduced by division.",
  ],
  [
    /\bsymbolic\.(expand|factor|completeSquare)\(/,
    "Enter the expression in the form given. Expand or factor the result in reverse to check that it represents the original expression.",
  ],
  [
    /\bgeo\.triangle\(/,
    "Enter the coordinates in vertex order. Read the requested centre, length or radius using the same coordinate system as the problem.",
  ],
  [
    /\blinalg\.(rref|nullSpace|solve|inverse|det)\(/,
    "Enter the matrix one row at a time, preserving the order of the unknowns. Use the result with the original matrix to check the required relation.",
  ],
  [
    /\bstructures\.smithForm\(/,
    "Enter the integer matrix with its original row and column bases. Read the diagonal invariant factors together with any free summands.",
  ],
  [
    /\b(?:linalg|algebraic)\.(eigen|singularValues)/,
    "Supply the matrix in row order. Keep exact roots in algebraic form when comparing multiplicities or reporting a stretch factor.",
  ],
  [
    /\bstats\.(tTest|chiSquareTest|proportionTest|anova)\(/,
    "Enter the observations or count table in the order specified. Match the alternative and test options to the question before interpreting the statistic and tail probability.",
  ],
  [
    /\bstats\.(meanInterval|varianceInterval|proportionInterval)\(/,
    "Identify the parameter, enter the sample information and select the interval method. Read the two returned bounds using the units of that parameter.",
  ],
  [
    /\bstats\.(binomial|poisson|normal|geometric|hypergeometric)\(/,
    "Set the distribution parameters first. Distinguish a point probability, a lower cumulative probability and its complementary tail when reading the result.",
  ],
  [
    /\bfinance\.(loan|annuity|compound|bond|presentValue|npv)\(/,
    "Match the interest convention, cash-flow dates and number of periods to the question. Keep intermediate values at full precision and round money at the requested stage.",
  ],
  [
    /\bnumtheory\.(modPow|modInverse|crt|sqrtsMod|rootsMod)\(/,
    "Enter whole numbers and keep the modulus with each residue. Check a proposed residue by substitution into the original congruence.",
  ],
  [
    /\blogic\.(satisfiable|entails|countModels|truthTable|tautology)\(/,
    "Translate the statement into the propositional syntax in the example. Parenthesize the intended scope and read a valuation as an assignment to those named propositions.",
  ],
  [
    /\blogic\.(fo|prenex|skolem)/i,
    "Write down the domain, bound variables and scope of each quantifier before translating the formula. Track the free variables when interpreting the result.",
  ],
  [
    /\bdiscrete\.(binomial|multinomial|permutations|stirling|catalan|partition)/i,
    "Decide what counts as one outcome and whether order matters. Supply the sizes to the counting function and keep the returned whole number exact.",
  ],
  [
    /\bchaos\.(logistic|tent|doubling|henon|lorenz|quadratic)/,
    "Specify the map or flow and its parameter before choosing an initial state. Keep finite orbit data separate from conclusions about all subsequent iterates.",
  ],
  [
    /\banalytic\.(heat|wave|laplaceDisc|laplaceRectangle|bvp)/,
    "Enter the differential equation data with the domain, boundary conditions and initial profile requested. Evaluate the resulting solution at the stated coordinates.",
  ],
  [
    /\banalytic\.(fourier|dft|transform|fft)/i,
    "Use the period or sample convention shown. Keep the normalization when converting a coefficient or transform value back to the original signal.",
  ],
  [
    /\bunits\.Q\(/,
    "Attach the unit when entering each measurement. Convert compatible quantities to a common unit before reading or comparing their values.",
  ],
  [
    /\bR`/,
    "Put the arithmetic inside the R tag so RatMath parses the literals. Keep fractions as ratios throughout the calculation and attach the units from the problem to the result.",
  ],
  [
    /\bnew (Integer|Rational)\(/,
    "Construct an Integer or Rational before applying its methods. Use fraction strings or integer inputs to preserve exact values.",
  ],
];
export function howTo(d) {
  if (d.role) return d.role;
  const note = patterns.find(([re]) => re.test(d.code))?.[1];
  if (note) return note;
  if (d.rating === "assisted")
    return "Use the result for the computational step. The worked solution explains the remaining mathematical inference.";
  if (d.rating === "hand") return "The demonstration uses JavaScript. The mathematical reasoning is in the worked solution.";
  return "Use the data and parameter order shown below. Compare the returned value with the intermediate quantities in the worked solution.";
}
