import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { findings } from "../course-guide/ranges/findings.js";
import { loadScope } from "./course-examples.js";
const { scope } = await loadScope(resolve(process.env.RATMATH_ROOT ?? "../.."));
const observed = {};
for (const f of findings) {
  try {
    observed[f.id] = f.run(scope);
  } catch (e) {
    observed[f.id] = { error: e.name, message: e.message };
  }
}
// Match the dispositions printed in the guide. A changed outcome needs a new review.
const exact = {
  bigint: ["accepted", "accepted"],
  modelbits: "1048575",
  split: [
    ["1/-2", "0/5"],
    ["0/5", "1/3"],
  ],
  density: { mass: "enclosure", massProven: false, strict: "StatsError" },
  sample: Array(3).fill("3841458820694125959"),
  null: 1,
  tail: false,
  capture: "errors",
  clockshift: [27392, 27393],
  outcomekey: [1, "1", "1"],
};
for (const [id, wanted] of Object.entries(exact)) assert.deepEqual(observed[id], wanted, id);
assert.equal(observed.input.fromString, "9007199254740993");
assert.equal(observed.input.fromBigInt, observed.input.fromString);
assert.match(observed.input.constructorResult, /safe integer/);
assert.equal(observed.root[0], "1:1");
assert.ok(observed.root[1] <= 1 && observed.root[2] >= 1);
assert.equal(observed.identity.error, "ChaosError");
assert.match(observed.identity.message, /no closed form/);
assert.equal(observed.boundary.error, "GeoError");
assert.match(observed.boundary.message, /boundary/);
const runtime = globalThis.Bun ? "bun" : "node",
  version = globalThis.Bun?.version ?? process.version;
writeFileSync("course-guide/ranges/findings-" + runtime + ".json", JSON.stringify({ version, observed }, null, 2) + "\n");
