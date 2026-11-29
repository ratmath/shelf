export function diceLesson() {
  return `<p><strong>Ordered dice.</strong> <code>stats.die().power(7)</code> keeps one factor per die, so its 279,936 ordered outcomes are never listed unless you ask for <code>.entries</code>. A point probability combines the factors directly; an arbitrary event predicate streams every outcome, so its cost still grows like 6ⁿ. For a sum, <code>stats.die().sumOf(7)</code> needs only the 36 totals. Explicit listing is capped at two million outcomes, so eight dice can be listed and nine cannot.</p>`;
}
