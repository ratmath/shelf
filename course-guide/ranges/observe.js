// Loaded only by the temporary, instrumented sibling test files.
import { appendFileSync } from "node:fs";
import { AsyncLocalStorage } from "node:async_hooks";
const active = new AsyncLocalStorage();
const origins = new WeakMap();
function describe(x, depth = 0) {
  if (typeof x === "function") return "function";
  if (x === null || x === undefined) return String(x);
  if (typeof x === "string") return JSON.stringify(x.length <= 55 ? x : x.slice(0, 48) + "… (" + x.length + " chars)");
  if (typeof x === "bigint") return x.toString().length <= 20 ? String(x) : x.toString().length + " decimal characters";
  if (typeof x !== "object") return String(x);
  if (Array.isArray(x)) {
    if (depth >= 2) return "array[" + x.length + "]";
    const shape =
      x.length && Array.isArray(x[0]) && x.every((r) => Array.isArray(r) && r.length === x[0].length)
        ? x.length + "×" + x[0].length
        : "n=" + x.length;
    return (
      "[" +
      x
        .slice(0, 4)
        .map((v) => describe(v, depth + 1))
        .join(", ") +
      (x.length > 4 ? ", …" : "") +
      "] (" +
      shape +
      ")"
    );
  }
  if (typeof x.numerator === "bigint" && typeof x.denominator === "bigint")
    return describe(x.numerator) + "/" + describe(x.denominator);
  if (x instanceof Map || x instanceof Set) return x.constructor.name + "(" + x.size + ")";
  if (depth < 2 && x.constructor === Object)
    return (
      "{" +
      Object.entries(x)
        .slice(0, 5)
        .map(([k, v]) => k + "=" + describe(v, depth + 1))
        .join(", ") +
      "}"
    );
  return x.constructor?.name ?? "object";
}
function record(key, args, result) {
  const data = active.getStore();
  if (!key || !data) return result;
  if (result !== null && (typeof result === "object" || typeof result === "function")) origins.set(result, key);
  const values = data.calls.get(key) ?? new Set();
  if (values.size < 6) {
    try {
      values.add(
        args
          .map((x) => describe(x))
          .join(", ")
          .slice(0, 175) || "(no arguments)",
      );
    } catch {
      /* display is optional */
    }
  }
  data.calls.set(key, values);
  return result;
}
export function member(obj, prop, known) {
  const fn = obj[prop],
    origin = origins.get(obj),
    key = known || (origin && origin + "." + prop);
  return function (...args) {
    return record(key, args, Reflect.apply(fn, obj, args));
  };
}
export function named(key, fn) {
  return (...args) => record(key, args, fn(...args));
}
export function construct(key, ctor, args) {
  return record(key, args, Reflect.construct(ctor, args));
}
export function checked(file, line, title, fn) {
  return function (...args) {
    const data = { calls: new Map() };
    const flush = () => {
      if (data.calls.size)
        appendFileSync(
          process.env.RATMATH_CALL_LOG,
          JSON.stringify({ file, line, title, calls: Object.fromEntries([...data.calls].map(([k, v]) => [k, [...v]])) }) + "\n",
        );
    };
    return active.run(data, () => {
      const result = Reflect.apply(fn, this, args);
      if (result && typeof result.then === "function")
        return result.then((v) => {
          flush();
          return v;
        });
      flush();
      return result;
    });
  };
}
