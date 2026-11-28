import { toNum } from "../course-test/lib.js";

// A point approximation may be graded at the printed precision. For an
// interval, require both ends (all four corners for a complex rectangle)
// to meet that tolerance. This tests numerical agreement, not enclosure proof.
function ends(x) {
  if (x?.low !== undefined && x?.high !== undefined) return [toNum(x.low), toNum(x.high)];
  if (x?.lo !== undefined && x?.hi !== undefined) return [toNum(x.lo), toNum(x.hi)];
  if (typeof x === "object" && x?.value !== undefined && x.value !== x) return ends(x.value);
  return [toNum(x)];
}
export function agreesAtPrecision(value, ref) {
  const values = ref.many ? [...value] : [value];
  return (
    values.length === ref.targets.length &&
    values.every((v, i) => {
      const target = ref.targets[i];
      if (!ref.complex) return ends(v).every((z) => Math.abs(z - target) <= ref.tol * Math.max(1, Math.abs(target)));
      while (v && v.re === undefined && v.value !== undefined && v.value !== v) v = v.value;
      const [a, b] = target,
        limit = ref.tol * Math.max(1, Math.hypot(a, b));
      return ends(v?.re ?? v).every((x) => ends(v?.im ?? 0).every((y) => Math.hypot(x - a, y - b) <= limit));
    })
  );
}
