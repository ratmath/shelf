import { existsSync, readFileSync, realpathSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
export const LIBRARIES = ["core", "algebraic", "analytic", "linalg", "graphics", "structures", "symbolic", "complex", "discrete", "stats", "numtheory", "logic", "chaos", "geo", "finance"];

export async function loadScope(ROOT) {
  const scope = {};
  const versions = {};
  for (const name of LIBRARIES) {
    const dir = join(ROOT, "node_modules", "@ratmath", name);
    if (!existsSync(join(dir, "package.json"))) throw new Error(`@ratmath/${name} not found under ${ROOT}/node_modules (use --root <dir>)`);
    const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
    // the commit too, where the library is a git checkout: unreleased changes share a version number
    let commit = "";
    try {
      // only when the package directory is itself a checkout, not an npm install inside some other repository
      const real = realpathSync(dir);
      const git = (...a) => execFileSync("git", ["-C", real, ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
      if (realpathSync(git("rev-parse", "--show-toplevel")) === real) commit = git("rev-parse", "--short", "HEAD");
    } catch {
      // not a checkout (an installed package)
    }
    versions[name] = commit ? `${pkg.version} (commit ${commit})` : pkg.version;
    const main = pkg.exports?.["."]?.default ?? pkg.exports?.["."] ?? pkg.main ?? "index.js";
    scope[name] = await import(pathToFileURL(join(dir, typeof main === "string" ? main : "index.js")).href);
  }
  // Core's subpaths: units (Q, units) and refine.
  scope.units = await import(pathToFileURL(join(ROOT, "node_modules", "@ratmath", "core", "src", "units.js")).href);
  // Core's everyday names at the top, as in the ratmath package.
  for (const [k, v] of Object.entries(scope.core)) if (k !== "default") scope[k] = v;
  return { scope, versions };
}

// ------------------------------------------------------------------ verdicts

// A BigInt prints as 7n; the suffix is a JavaScript type marker, not part of the value.
const norm = (s) => String(s).replace(/\s+/g, " ").replace(/(\d)n\b/g, "$1").trim();

/** Compare a run with an exercise's independent answer. */
export function judge(ex, res) {
  const out = res.hasValue ? res.text : res.prints.map((p) => p.text).join("\n");
  if (ex.status === "gap" && !ex.code) return { verdict: "gap", out: "" };
  // a gap whose code throws stays a gap on the page, but the error is kept so it is not hidden
  if (res.error) return { verdict: ex.status === "gap" ? "gap" : "error", errored: true, out: `${res.error.name}: ${res.error.message}` };
  let agree;
  if (typeof ex.check === "function") {
    try {
      agree = !!ex.check(res.value, out);
    } catch (e) {
      agree = false;
    }
  } else if (ex.expect instanceof RegExp) agree = ex.expect.test(out);
  else if (Array.isArray(ex.expect)) agree = ex.expect.some((e) => norm(e) === norm(out));
  else if (ex.expect !== undefined) agree = norm(ex.expect) === norm(out);
  else agree = false;
  if (!agree) return { verdict: ex.status === "gap" ? "gap" : "disagrees", out };
  return { verdict: ex.status === "partial" ? "partial" : ex.status === "gap" ? "gap" : "agrees", out };
}

export function fixRaw(v) {
  if (typeof v === "string") return v.replace(/\\u([0-9a-fA-F]{4})/g, (m, h) => (parseInt(h, 16) >= 0x80 ? String.fromCharCode(parseInt(h, 16)) : m));
  if (Array.isArray(v)) return v.map(fixRaw);
  if (v && typeof v === "object" && Object.getPrototypeOf(v) === Object.prototype) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k === "check" ? x : fixRaw(x)]));
  return v;
}
