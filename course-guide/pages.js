import { readFileSync } from "node:fs";
import { courseRanges, lessonRange, rangeCatalog } from "./ranges/presentation.js";
import { howTo } from "./how-to.js";
import katex from "katex";
import { escapeHtml as esc, unescapeHtml } from "../scripts/docs-kit.js";

const stylesheet = readFileSync(new URL("./guide.css", import.meta.url), "utf8");
const navigation = readFileSync(new URL("./reader.js", import.meta.url), "utf8");

const pad = (n) => String(n).padStart(2, "0");
const id = (n) => "day-" + pad(n);
const labels = { direct: "Direct calculation", assisted: "Assisted", hand: "Worked by hand" };
const percent = (n) => (100 * n) / 40 + "%";
function math(s) {
  // Bank prose contains TeX, currency escapes, and occasional inline <code>.
  const parts = s.split(/(\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\]|<\/?(?:code|em|strong|i|b)>)/g);
  return parts
    .map((p) => {
      if (p.startsWith("\\(") || p.startsWith("\\["))
        return katex.renderToString(unescapeHtml(p.slice(2, -2)), {
          output: "mathml",
          displayMode: p.startsWith("\\["),
          throwOnError: true,
        });
      if (/^<\/?(?:code|em|strong|i|b)>$/.test(p)) return p;
      return esc(unescapeHtml(p).replaceAll("\\$", "$").replaceAll("{,}", ","));
    })
    .join("");
}
const prose = (d, x) => (d.plain ? esc(d[x]) : math(d[x]));
function tally(c) {
  const totals = { direct: 0, assisted: 0, hand: 0 };
  for (const d of c.days) totals[d.rating]++;
  return totals;
}
const dayLink = (d) => `<a href="#${id(d.number)}"><span>Day ${d.number}</span> ${esc(d.topic)}</a>`;
const rating = (d) => `<span class="tag ${d.rating}">${labels[d.rating]}</span>`;
function frame(title, body, reader = false) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} · RatMath Course Guide</title><style>${stylesheet}</style></head>
<body><a class="skip" href="#main">Skip to content</a><header><div class="wrap mast"><a class="wordmark" href="https://ratmath.com/shelf/">RatMath <span>Shelf</span></a><a href="index.html">Course guide</a></div></header>
<main class="wrap" id="main">${body}</main>${reader ? "<script>" + navigation + "</script>" : ""}</body></html>\n`;
}

function summary(c) {
  const totals = tally(c),
    helpful = 40 - totals.hand;
  const list = c.units
    .map(
      (u, i) =>
        `<details class="unit"><summary><span>Days ${i * 8 + 1}–${i * 8 + 8}</span> ${esc(u.title)}</summary><p>${esc(u.practice)}</p><p class="unitstats">${Object.entries(
          tally({ days: c.days.slice(i * 8, i * 8 + 8) }),
        )
          .map(([k, n]) => n + " " + labels[k].toLowerCase())
          .join(" · ")}</p><ol start="${i * 8 + 1}">${c.days
          .slice(8 * i, 8 * i + 8)
          .map((d) => `<li>${dayLink(d)}</li>`)
          .join("")}</ol></details>`,
    )
    .join("");
  const packageCounts = new Map();
  for (const d of c.days) for (const n of d.module?.packages ?? []) packageCounts.set(n, 1 + (packageCounts.get(n) ?? 0));
  return `<section class="panel overview" id="summary" aria-label="Course summary"><p class="kicker">Course summary</p><h2>Where RatMath helps</h2>
<div class="overview-grid"><div class="measure"><strong>${percent(helpful)}</strong><p>${helpful} of 40 focal problems use RatMath for a calculation or a substantive step.</p>
<div class="bar" aria-hidden="true"><i style="width:${percent(totals.direct)}"></i><b style="width:${percent(totals.assisted)}"></b></div>
<dl>${Object.entries(totals)
    .map(([k, n]) => `<div><dt>${labels[k]}</dt><dd>${n} · ${percent(n)}</dd></div>`)
    .join("")}</dl></div>
<div><h3>Using the packages</h3><p>${esc(c.friendliness)}</p><h3>Calculator interface</h3><p>${esc(c.design)}</p></div></div>
<h3>Packages used in the lessons</h3><p class="libraries">${[...packageCounts]
    .sort((a, b) => b[1] - a[1])
    .map(([n, count]) => `<a href="https://ratmath.com/${n}/">@ratmath/${n}</a> (${count} days)`)
    .join(" · ")}</p>
<details><summary>How to read the percentages</summary><p>Each of the 40 focal problems has equal weight. Direct means the displayed package calculation answers the computational question after the inputs are set up. Assisted means it contributes a step and the worked solution supplies essential reasoning, interpretation or selection. Worked by hand means the guide relies on a construction, argument or judgment for that task. The helpful share combines direct and assisted days. Courses and instructors assign different mixes of problems. The percentages describe this syllabus.</p></details>
${courseRanges(c)}
<h3>Lecture and problem-set sequence</h3>${list}<p><a class="primary" href="#day-01">Start day 1 →</a></p></section>`;
}

function usage(d) {
  if (!d.module)
    return `<h3>Working without a calculator</h3><p>Use the argument or construction in the worked solution. This lesson assigns the reasoning to the student.</p>`;
  const note = howTo(d);
  const output = esc(d.result.out);
  const result =
    output.length > 440
      ? `<details><summary>Show full computed output</summary><pre class="output">${output}</pre></details>`
      : `<pre class="output">${output}</pre>`;
  return `<h3>${d.module.packages.length ? "Using RatMath" : "JavaScript demonstration"}</h3><p>${esc(note)}</p>
<div class="codehead"><span>JavaScript module</span><button type="button" data-copy>Copy example</button></div><pre class="source"><code>${esc(d.module.src)}</code></pre>
<p class="outlabel">Checked output</p>${result}<details class="runhelp"><summary>Run this example locally</summary><p>Use the integrated RatMath workspace with the subject packages linked. Save this example as <code>lesson.mjs</code> in its root and run <code>node lesson.mjs</code>. The guide formats library objects as mathematical values. Your console may also print their fields or JavaScript type suffixes.</p><p><a href="https://github.com/ratmath/ratmath#workspace-setup">Workspace setup instructions</a></p></details>`;
}

function lesson(c, d) {
  const start = Math.floor((d.number - 1) / 8) * 8;
  const related = c.days[start + ((d.number - 1 - start + 1) % 8)];
  return `<article class="panel lesson" id="${id(d.number)}" aria-label="Day ${d.number}" hidden>
<p class="kicker">Day ${pad(d.number)} / 40 <span>·</span> ${esc(d.unit.title)}</p><h2>${esc(d.topic)}</h2>
<div class="statusline">${rating(d)}${d.module?.packages.length ? `<span>${d.module.packages.map((n) => "@ratmath/" + n).join(" · ")}</span>` : ""}</div>
<h3>Problem</h3><div class="question">${prose(d, "q")}</div>
<h3>Worked solution</h3><div class="working">${prose(d, "a")}</div>${usage(d)}
${lessonRange(c,d)}
<aside class="practice"><h3>Problem-set practice</h3><p>${esc(d.unit.practice)}</p><p><strong>Companion problem.</strong> ${prose(related, "q")}</p><p>${dayLink(related)} · worked example</p></aside></article>`;
}

export function coursePage(c) {
  const options = c.units
    .map(
      (u, i) =>
        `<optgroup label="${esc(u.title).replaceAll('"', "&quot;")}">${c.days
          .slice(i * 8, i * 8 + 8)
          .map((d) => `<option value="${id(d.number)}">Day ${d.number} · ${esc(d.topic)}</option>`)
          .join("")}</optgroup>`,
    )
    .join("");
  return frame(
    c.title,
    `<div class="courseintro"><p class="kicker">${esc(c.level)}</p><h1>${esc(c.title)}</h1></div>
<nav class="controls" aria-label="Lecture navigation"><button type="button" id="prev" disabled aria-label="Previous page">← Previous</button><label for="day">View</label><select id="day"><option value="summary">Course summary</option>${options}</select><button type="button" id="next" aria-label="Next page">Next →</button><a href="#summary" class="summarylink">Summary</a></nav>
<p class="keyhint">Use the left and right arrow keys to turn pages.</p><div id="announcement" class="sr" role="status"></div>
${summary(c)}${c.days.map((d) => lesson(c, d)).join("\n")}
<nav class="turn" aria-label="Turn page"><button type="button" data-step="-1" disabled>← Previous</button><button type="button" data-step="1">Next →</button></nav>
<noscript><style>.panel[hidden]{display:block}.controls,.turn,.keyhint,[data-copy]{display:none}</style><p>JavaScript is off. All lessons are available in reading order.</p></noscript>`,
    true,
  );
}

export function catalog(courses, versions) {
  const levels = [...new Set(courses.map((c) => c.level))];
  const section = (level, i) =>
    `<section class="catalog-group" id="level-${i}"><h2>${esc(level)}</h2><div class="cards">${courses
      .filter((c) => c.level === level)
      .map((c) => {
        const t = tally(c);
        return `<article><h3><a href="${c.slug}.html">${esc(c.title)}</a></h3><p>${esc(c.units.map((u) => u.title).join(" · "))}</p><a class="coverlink" href="${c.slug}.html#summary">${percent(40 - t.hand)} helpful · course summary →</a></article>`;
      })
      .join("")}</div></section>`;
  return frame(
    "Course directory",
    `<div class="catalogintro"><p class="kicker">Mathematics · teaching and practice</p><h1>Course guide</h1><p class="lead">Explore 40 lectures and problem sets per course, from counting collections to undergraduate proofs. Each day pairs a worked example with a RatMath calculation or a hand solution.</p></div>
<nav class="levels" aria-label="Course levels">${levels.map((l, i) => `<a href="#level-${i}">${esc(l)}</a>`).join("")}<a href="#range-method">Input ranges and limits</a></nav>
${levels.map(section).join("")}${rangeCatalog()}<details><summary>Examples, software and verification</summary><p>The guide adapts the Shelf Course Test and adds classroom problems on reasoning, modeling and boundary cases. Related courses share selected examples. Course ratings count one focal problem per day. Each displayed calculation ran against the integrated checkout. Expected values, stored predicates or numerical tolerances check the displayed examples. A passing numerical check establishes agreement on that input. Proofs and modeling choices are explained in the worked solutions.</p>
<p>Package versions: ${Object.entries(versions)
      .map(([n, v]) => esc(n + " " + v))
      .join(
        ", ",
      )}.</p><p><a href="https://github.com/ratmath/shelf">Shelf source</a> · <a href="https://github.com/ratmath/ratmath#workspace-setup">Set up the packages</a></p></details>`,
  );
}
