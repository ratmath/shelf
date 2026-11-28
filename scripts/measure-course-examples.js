import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { curriculum } from "../course-guide/curriculum.js";
import { loadScope } from "./course-examples.js";

const root = resolve(process.env.RATMATH_ROOT ?? "../..");
const { courses } = await curriculum(root);
const { scope } = await loadScope(root);
const programs = {},
  examples = {};
for (const c of courses)
  for (const d of c.days) {
    if (!d.module || Object.hasOwn(examples, d.key)) continue;
    programs[d.key] = d.code;
    examples[d.key] = {
      sha256: createHash("sha256").update(d.code).digest("hex"),
      milliseconds: Number(d.exampleMs.toFixed(3)),
    };
  }
const oracle = spawnSync("python3", ["course-guide/ranges/arithmetic.py"], {
  input: JSON.stringify(programs),
  encoding: "utf8",
  maxBuffer: 8 * 1024 * 1024,
});
if (oracle.status !== 0) throw Error(oracle.stderr);
let total = 0;
for (const [key, { original, cases }] of Object.entries(JSON.parse(oracle.stdout))) {
  const values = [];
  for (const { value, expr, expected } of cases) {
    const out = String(scope.R([expr]));
    if (out !== expected) throw Error(key + " " + expr + " gave " + out + ", expected " + expected);
    values.push(value);
    total++;
  }
  examples[key].variation = { original, values };
}
writeFileSync("course-guide/ranges/examples.json", JSON.stringify({ node: process.version, total, examples }, null, 2) + "\n");
console.log(Object.keys(examples).length + " examples and " + total + " arithmetic input variations checked.");
