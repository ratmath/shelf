// Independent classroom checks. Run against the pinned umbrella with Node or Bun.
import assert from "node:assert/strict";
import { Integer, Rational, rounding } from "@ratmath/core";
import { Q, clock, simpleDate } from "@ratmath/core/units";

const checks = {};
function check(group, observed, expected) {
  assert.deepEqual(observed, expected, group);
  checks[group] = (checks[group] ?? 0) + 1;
}
const modes = [
  "half-up",
  "half-down",
  "half-even",
  "half-odd",
  "half-ceil",
  "half-floor",
  "away-from-zero",
  "toward-zero",
  "floor",
  "ceil",
];
// Reference uses integer distances to adjacent candidates, entirely below 2^53.
function reference(n, d, mode) {
  const a = Math.floor(n / d),
    b = Math.ceil(n / d);
  if (a === b) return a;
  if (mode === "floor") return a;
  if (mode === "ceil") return b;
  const toward = n < 0 ? b : a,
    away = n < 0 ? a : b;
  if (mode === "toward-zero") return toward;
  if (mode === "away-from-zero") return away;
  const lower = n - a * d,
    upper = b * d - n;
  if (lower !== upper) return lower < upper ? a : b;
  return {
    "half-up": away,
    "half-down": toward,
    "half-even": a % 2 === 0 ? a : b,
    "half-odd": a % 2 !== 0 ? a : b,
    "half-ceil": b,
    "half-floor": a,
  }[mode];
}
for (const mode of modes) {
  const round = rounding(mode);
  for (let n = -63; n <= 63; n++)
    for (const d of [1, 2, 3, 4, 5, 8, 10]) {
      const x = new Rational(n, d),
        y = round(x);
      check("Integer return type", y instanceof Integer, true);
      check("signed rounding", y.value, BigInt(reference(n, d, mode)));
      for (const place of [-2, 1, 2]) {
        const num = 10 ** Math.max(place, 0),
          den = 10 ** Math.max(-place, 0);
        const target = reference(n * num, d * den, mode);
        const r = x.roundTo(place, mode);
        check("decimal places", r.numerator * BigInt(num), BigInt(target * den) * r.denominator);
      }
    }
}
check("default tie", new Rational(-65).roundTo(-1).toString(), "-70");
check(
  "custom convention",
  rounding(({ floor, ceil, fraction }) => (fraction.lessThan(new Rational(7, 10)) ? floor : ceil))("-1.3").value,
  -1n,
);
for (let quarters = 0; quarters <= 12; quarters++)
  for (let dimes = 0; dimes <= 10; dimes++)
    for (let pennies = 0; pennies <= 4; pennies++) {
      const money = Q(quarters + " quarter")
        .add(Q(dimes + " dime"))
        .add(Q(pennies + " penny"));
      check("mixed US coins", money.to("cent").value.toString(), String(25 * quarters + 10 * dimes + pennies));
    }
for (let minute = 0; minute < 1440; minute++)
  for (const delta of [-2881, -61, -1, 0, 1, 61, 1441]) {
    const t = clock(Math.floor(minute / 60), minute % 60).add(delta + " min");
    const total = minute + delta,
      day = Math.floor(total / 1440);
    check("clock rollover", [t.daysLater, t.secondsSinceMidnight], [day, (total - day * 1440) * 60]);
  }
for (const year of [1, 4, 100, 400, 1582, 1900, 2000, 2024, 2100, 2400, 9999])
  for (let m = 1; m <= 12; m++) {
    const d = simpleDate(year, m, 1),
      iso = String(d),
      ref = new Date(iso + "T00:00:00Z");
    check("calendar weekday", d.weekday, ref.getUTCDay());
    for (const offset of [0, 1, 27, 28, 29, 30]) {
      const later = d.addDays(offset),
        want = new Date(+ref + offset * 86400000).toISOString().slice(0, 10);
      check("calendar addition", String(later), want);
      check("calendar difference", d.daysUntil(later), offset);
    }
  }
console.log(
  JSON.stringify(
    { runtime: globalThis.Bun?.version ?? process.version, checks, total: Object.values(checks).reduce((a, b) => a + b, 0) },
    null,
    2,
  ),
);
