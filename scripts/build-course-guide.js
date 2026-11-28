// Run from the Shelf checkout with its integrated subject packages available.
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { curriculum } from "../course-guide/curriculum.js";
import { coursePage, catalog } from "../course-guide/pages.js";

const root = resolve(process.env.RATMATH_ROOT ?? "../..");
const { courses, versions, unique, runs } = await curriculum(root);
// Render and validate every page before replacing any previously built pages.
const pages = courses.map((c) => [c.slug + ".html", coursePage(c)]);
pages.push(["index.html", catalog(courses, versions)]);
const dir = "docs/course-guide";
mkdirSync(dir, { recursive: true });
for (const [name, html] of pages) writeFileSync(join(dir, name), html);
console.log(
  `${courses.length} courses, ${courses.reduce((n, c) => n + c.days.length, 0)} lessons, ${unique} distinct focal problems, ${runs} checked executable examples. Wrote ${pages.length} pages.`,
);
