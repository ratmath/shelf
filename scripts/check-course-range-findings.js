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
const runtime = globalThis.Bun ? "bun" : "node",
  version = globalThis.Bun?.version ?? process.version;
writeFileSync("course-guide/ranges/findings-" + runtime + ".json", JSON.stringify({ version, observed }, null, 2) + "\n");
