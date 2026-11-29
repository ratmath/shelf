import { readFileSync, readdirSync } from "node:fs";
import { resolve, join } from "node:path";
import { pathToFileURL } from "node:url";
import { LIBRARIES, fixRaw, judge, loadScope } from "../scripts/course-examples.js";
import { lastExpression, runCode } from "../docs/assets/runbox.js";
import { agreesAtPrecision } from "./precision.js";
import { revisions } from "./review.js";

const pad = (n) => String(n).padStart(2, "0");
function readPlan(file) {
  const [friendliness, design, ...rows] = readFileSync(file, "utf8").trim().split(/\r?\n/);
  const parts = rows.map((row) => row.split(" :: "));
  const units = parts.slice(0, 5).map(([title, practice, sequence]) => ({ title, practice, refs: sequence.split(/\s+/) }));
  const extras = parts.slice(5).map(([topic, q, a, source, expect], i) => {
    const partial = source?.startsWith("~ ");
    const code = partial ? source.slice(2) : source;
    if (!q || !a || Boolean(code) !== Boolean(expect)) throw Error(file + ": incomplete lesson " + i);
    return { topic, q, a, code: code?.startsWith("=") ? "R`" + code.slice(1) + "`" : code, expect, partial, plain: true };
  });
  const refs = units.flatMap((u) => u.refs);
  if (
    units.some((u) => u.refs.length !== 8) ||
    new Set(refs).size !== 40 ||
    !Array.from({ length: 20 }, (_, i) => String(i + 1)).every((r) => refs.includes(r)) ||
    !extras.every((_, i) => refs.includes(String.fromCharCode(97 + i)))
  )
    throw Error(file + ": incomplete or repeated day");
  return { friendliness, design, units, extras };
}

// Build the imports for the example, excluding property names and locally declared names.
function exampleModule(code, scope) {
  const identifiers = code
    .replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, " ")
    .replaceAll("...", " ");
  const names = Object.keys(scope).filter(
    (n) =>
      n !== "default" &&
      new RegExp("(?<![.\\w$])" + n + "(?![\\w$])").test(identifiers) &&
      !new RegExp("\\b(?:let|const|var|function)\\s+" + n + "\\b").test(code),
  );
  const libraries = [...LIBRARIES, "units"].filter((n) => names.includes(n));
  const named = names.filter((n) => !libraries.includes(n));
  // One npm package, ratmath, gives Core's names and every library; units is Core's subpath.
  const fromRatmath = [...libraries.filter((n) => n !== "units"), ...named];
  const imports = fromRatmath.length ? [`import { ${fromRatmath.join(", ")} } from "ratmath";`] : [];
  if (libraries.includes("units")) imports.push(`import * as units from "@ratmath/core/units";`);
  if (/\bPRINT\(/.test(code)) imports.push("const PRINT = console.log;");
  return {
    imports: imports.join("\n"),
    names,
    packages: [...new Set([...libraries.map((n) => (n === "units" ? "core" : n)), ...(named.length ? ["core"] : [])])],
  };
}

function printableProgram(code, imports, run) {
  const { head, expr } = lastExpression(code);
  const value = run.value;
  const useString =
    value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    value.toString !== Object.prototype.toString &&
    String(value) === run.text;
  // For scalar library values, print their mathematical notation when available.
  const last =
    expr && useString
      ? expr.includes("//") || expr.includes("\n")
        ? "String(\n" + expr.trim() + "\n)"
        : "String(" + expr.trim() + ")"
      : expr?.trim();
  const output =
    last &&
    (last.includes("\n") || last.includes("//") || last.length > 85
      ? "console.log(\n" + last + "\n);"
      : "console.log(" + last + ");");
  return [imports, head.trim(), output].filter(Boolean).join("\n\n");
}

export async function curriculum(root) {
  const { scope, versions } = await loadScope(root);
  const files = readdirSync("course-test")
    .filter((f) => /^\d+-.*\.js$/.test(f))
    .sort();
  const courses = new Map();
  for (const file of files) {
    const id = file.slice(0, 2),
      slug = file.slice(3, -3);
    const bank = fixRaw((await import(pathToFileURL(resolve("course-test", file)))).default);
    courses.set(id, { id, slug, ...bank, ...readPlan(join("course-guide/plans", file.replace(".js", ".txt"))) });
  }
  const checked = new Map(),
    failures = [];
  for (const c of courses.values()) {
    c.days = [];
    for (const unit of c.units)
      for (const ref of unit.refs) {
        let key, source, ex;
        if (/^[a-z]$/.test(ref)) {
          key = c.id + "." + ref;
          ex = c.extras[ref.charCodeAt(0) - 97];
        } else {
          const [id, n] = ref.includes(".") ? ref.split(".") : [c.id, ref];
          key = id + "." + pad(n);
          source = courses.get(id);
          const original = source?.exercises[Number(n) - 1];
          if (!original) throw Error("Missing " + key);
          ex = { ...original, ...revisions[key] };
        }
        if (!ex) throw Error("Missing " + key);
        if (!checked.has(key)) {
          let module, result;
          if (ex.code) {
            module = exampleModule(ex.code, scope);
            const localScope = Object.fromEntries(module.names.map((n) => [n, scope[n]]));
            const run = await runCode(ex.code, localScope);
            module.src = printableProgram(ex.code, module.imports, run);
            result = judge(ex, run);
            if (!run.error && ex.check?.reference && !agreesAtPrecision(run.value, ex.check.reference))
              failures.push(key + " exceeds endpoint tolerance " + ex.check.text + " with " + run.text);
            if (!["agrees", "partial"].includes(result.verdict))
              failures.push(key + " " + result.verdict + " " + result.out + " (expected " + (ex.expect ?? ex.expectText) + ")");
          }
          const rating =
            !module || !module.packages.length
              ? "hand"
              : ex.role || ex.partial || result.verdict === "partial"
                ? "assisted"
                : "direct";
          checked.set(key, { ...ex, key, module, result, rating });
        }
        c.days.push({ ...checked.get(key), unit, number: c.days.length + 1 });
      }
  }
  if (failures.length) throw Error("Example verification failed:\n" + failures.join("\n"));
  return {
    courses: [...courses.values()],
    versions,
    unique: checked.size,
    runs: [...checked.values()].filter((d) => d.module).length,
  };
}
