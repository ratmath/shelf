// Run from shelf/ratmath inside the prepared umbrella. The source packages stay intact.
import { mkdtempSync, mkdirSync, readdirSync, readFileSync, writeFileSync, existsSync, symlinkSync, rmSync } from "node:fs";
import { resolve, join, dirname } from "node:path";
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import { curriculum } from "../course-guide/curriculum.js";
import { upstreamMatches } from "../course-guide/ranges/applicability.js";
import { LIBRARIES } from "./course-examples.js";
const root = resolve(process.env.RATMATH_ROOT ?? "../.."),
  here = resolve("course-guide/ranges");
const ts = createRequire(join(root, "package.json"))("typescript");
const f = ts.factory;
const work = mkdtempSync(join(root, "tmp", "guide-input-tests-"));
const jobs = [],
  failed = [],
  partial = [],
  sources = new Map();
const methods = new Set([
  "exact",
  "value",
  "at",
  "add",
  "subtract",
  "multiply",
  "divide",
  "pow",
  "solve",
  "factor",
  "expand",
  "differentiate",
  "diff",
  "integrate",
  "evaluate",
  "subs",
  "simplify",
  "cdf",
  "pdf",
  "prob",
  "quantile",
  "mean",
  "variance",
  "sd",
  "termsForError",
  "limit",
  "sum",
  "radius",
  "interval",
  "sample",
  "root",
  "roots",
  "classify",
  "rank",
  "eigenvalues",
  "trace",
  "det",
  "roundTo",
  "orbit",
  "fixedPoints",
  "homology",
  "genus",
  "count",
  "run",
  "accepts",
  "degree",
  "fit",
  "predict",
  "price",
  "balance",
  "payment",
  "to",
  "compose",
  "inverse",
  "verify",
  "elementOrder",
  "monotone",
  "nFor",
  "uniform",
  "pointwise",
  "find",
  "partial",
  "normal",
  "curvature",
  "area",
  "gaussian",
  "residue",
  "winding",
  "iterate",
  "pValue",
  "power",
  "test",
  "toFixed",
  "floor",
  "ceil",
  "exp",
  "sin",
  "cos",
  "taylor",
  "matrix",
  "kernel",
  "period",
  "graph",
]);
function instrument(text, file, pkg) {
  const ast = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const names = new Map();
  for (const st of ast.statements) {
    if (!ts.isImportDeclaration(st)) continue;
    const spec = st.moduleSpecifier.text;
    let lib =
      spec.match(/^@ratmath\/([\w-]+)$/)?.[1] ??
      (/^(?:\.\.\/)+(?:index(?:\.js)?|src\/(?:rational|integer|fraction|rational-interval|fraction-interval)\.js)$/.test(spec)
        ? pkg
        : null);
    if (!lib) continue;
    const bindings = st.importClause?.namedBindings;
    if (bindings && ts.isNamespaceImport(bindings)) names.set(bindings.name.text, lib);
    else for (const b of bindings?.elements ?? []) names.set(b.name.text, lib + "." + (b.propertyName ?? b.name).text);
    if (st.importClause?.name) names.set(st.importClause.name.text, lib + "." + st.importClause.name.text);
  }
  const id = (s) => f.createIdentifier(s),
    str = (s) => f.createStringLiteral(s);
  const call = (name, args) => f.createCallExpression(id(name), undefined, args);
  function qualified(expr) {
    const word = expr?.getText(ast);
    if (!word || !/^[\w$]+(?:\.[\w$]+)*$/.test(word)) return null;
    const [base, ...rest] = word.split(".");
    return names.has(base) ? [names.get(base), ...rest].join(".") : null;
  }
  const transformed = ts.transform(ast, [
    (context) => {
      function visit(node) {
        if (ts.isNewExpression(node) && qualified(node.expression)) {
          return call("__rgNew", [
            str(qualified(node.expression)),
            node.expression,
            f.createArrayLiteralExpression(node.arguments?.map((a) => ts.visitNode(a, visit)) ?? []),
          ]);
        }
        if (ts.isCallExpression(node) && !node.questionDotToken) {
          const expr = node.expression;
          if (
            ts.isIdentifier(expr) &&
            ["test", "it"].includes(expr.text) &&
            node.arguments.length >= 2 &&
            ts.isStringLiteralLike(node.arguments[0])
          ) {
            const args = node.arguments.map((a) => ts.visitNode(a, visit));
            if (ts.isArrowFunction(node.arguments[1]) || ts.isFunctionExpression(node.arguments[1])) {
              const line = ast.getLineAndCharacterOfPosition(node.getStart(ast)).line + 1;
              args[1] = call("__rgCase", [str(file), f.createNumericLiteral(line), args[0], args[1]]);
            }
            return f.updateCallExpression(node, expr, node.typeArguments, args);
          }
          const key = qualified(expr);
          if (
            ts.isPropertyAccessExpression(expr) &&
            !expr.questionDotToken &&
            (key || methods.has(expr.name.text)) &&
            expr.expression.kind !== ts.SyntaxKind.SuperKeyword &&
            !ts.isPrivateIdentifier(expr.name)
          ) {
            return f.createCallExpression(
              call("__rgMember", [ts.visitNode(expr.expression, visit), str(expr.name.text), key ? str(key) : f.createNull()]),
              undefined,
              node.arguments.map((a) => ts.visitNode(a, visit)),
            );
          }
          if (key && ts.isIdentifier(expr))
            return f.createCallExpression(
              call("__rgNamed", [str(key), expr]),
              undefined,
              node.arguments.map((a) => ts.visitNode(a, visit)),
            );
        }
        return ts.visitEachChild(node, visit, context);
      }
      return (sf) => ts.visitNode(sf, visit);
    },
  ]);
  const printed = ts.createPrinter().printFile(transformed.transformed[0]);
  transformed.dispose();
  return (
    "import {member as __rgMember,named as __rgNamed,construct as __rgNew,checked as __rgCase} from " +
    JSON.stringify(join(here, "observe.js")) +
    ";\n" +
    printed
  );
}
for (const pkg of LIBRARIES.filter((x) => x !== "graphics")) {
  const src = resolve(root, pkg === "core" ? "core" : "shelf/" + pkg),
    dest = join(work, pkg);
  mkdirSync(join(dest, "tests"), { recursive: true });
  for (const name of readdirSync(src))
    if (!["tests", ".git", "tmp"].includes(name)) symlinkSync(join(src, name), join(dest, name));
  for (const file of readdirSync(join(src, "tests"))) {
    const path = join(src, "tests", file),
      out = join(dest, "tests", file);
    if (!file.endsWith(".test.js")) {
      symlinkSync(path, out);
      continue;
    }
    const label = pkg + "/tests/" + file;
    writeFileSync(out, instrument(readFileSync(path, "utf8"), label, pkg));
    jobs.push({ pkg, label, out, dest });
  }
}
async function run(job) {
  const log = job.out + ".jsonl";
  const proc = spawn(process.env.BUN_BIN ?? "bun", ["test", job.out], {
    cwd: job.dest,
    env: { ...process.env, RATMATH_CALL_LOG: log },
    stdio: ["ignore", "ignore", "pipe"],
  });
  let output = "";
  proc.stderr.on("data", (chunk) => {
    output += chunk;
  });
  const timer = setTimeout(() => proc.kill("SIGKILL"), 90000);
  const code = await new Promise((done, reject) => {
    proc.on("error", reject);
    proc.on("exit", done);
  });
  clearTimeout(timer);
  const passedTitles = new Set(
    output
      .split("\n")
      .filter((l) => l.startsWith("(pass) "))
      .map((l) =>
        l
          .replace(/^\(pass\) /, "")
          .replace(/ \[.*?ms\]$/, "")
          .split(" > ")
          .at(-1),
      ),
  );
  if (code !== 0) {
    if (code !== 1 || !/\d+ pass/.test(output) || !passedTitles.size) {
      failed.push(job.label);
      return;
    }
    partial.push(job.label);
  }
  if (!existsSync(log)) return;
  for (const line of readFileSync(log, "utf8").trim().split("\n")) {
    if (!line) continue;
    const { file, line: lineno, title, calls } = JSON.parse(line);
    if (code !== 0 && !passedTitles.has(title)) continue;
    for (const [key, args] of Object.entries(calls)) {
      const entry = sources.get(key) ?? [];
      entry.push({ file, line: lineno, title, args });
      sources.set(key, entry);
    }
  }
}
try {
  let next = 0;
  await Promise.all(
    Array.from({ length: 2 }, async () => {
      while (next < jobs.length) await run(jobs[next++]);
    }),
  );
  const cases = {};
  for (const [key, records] of [...sources].sort(([a], [b]) => a.localeCompare(b))) {
    records.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
    const distinct = new Set(records.flatMap((r) => r.args));
    const chosen = [],
      seen = new Set();
    for (const i of [0, records.length - 1, Math.floor(records.length / 2), ...records.keys()]) {
      const r = records[i];
      if (chosen.length >= 4) break;
      if (!r.args.some((a) => !seen.has(a))) continue;
      r.args.forEach((a) => seen.add(a));
      chosen.push({ ...r, args: r.args.slice(0, 2) });
    }
    cases[key] = { tests: records.length, inputs: distinct.size, examples: chosen };
  }
  const { courses } = await curriculum(root);
  const used = new Set(courses.flatMap((c) => c.days.flatMap((d) => upstreamMatches(d, cases))));
  const selected = Object.fromEntries([...used].sort().map((k) => [k, cases[k]]));
  writeFileSync(
    join(here, "upstream.json"),
    JSON.stringify({ files: jobs.length, excluded: failed.sort(), partial: partial.sort(), cases: selected }, null, 2) + "\n",
  );
  console.log(jobs.length + " files, " + failed.length + " excluded, " + Object.keys(cases).length + " observed API paths.");
} finally {
  rmSync(work, { recursive: true, force: true });
}
