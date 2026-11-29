// Docs bundle entry: everything `import * as Ratmath from "ratmath"` gives,
// plus the one-object form itself under the name `Ratmath`.
export * from "../index.js";
export { default as Ratmath } from "../index.js";
// Core's units subpath (clock, simpleDate, quantities), used by the course guides' code boxes.
export * as units from "@ratmath/core/units";
