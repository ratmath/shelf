# ratmath

This release exports [RatMath Core](https://ratmath.com/core/) for exact integers, fractions and rational intervals. The course guides import subject libraries such as `@ratmath/stats` directly from the linked umbrella workspace. The [Shelf catalogue](https://ratmath.com/shelf/) lists the available libraries.

```sh
npm install ratmath
```

```js
import * as Ratmath from "ratmath";      // one object, still tree-shaken

Ratmath.R`1/3 + 1/6`;                     // 1/2, exactly
Ratmath.linalg.Matrix.from([[1, "1/2"], [0, 3]]);
// Ratmath.algebraic, .analytic, .chaos, .complex, .discrete, .finance, .geo,
// .graphics, .linalg, .logic, .numtheory, .stats, .structures, .symbolic
```

Every Shelf library is included, each under its own name and never merged into
the top level, since 111 names (such as `factor`, `format` and `norm`) mean different things in
different libraries. `Ratmath.shelf` lists all fourteen.

## Ways in

| Form | Gives |
| --- | --- |
| `import * as Ratmath from "ratmath"` | One object; bundlers keep only what is used. Start here. |
| `import { R, Rational, core } from "ratmath"` | Just the names you use. |
| `import Ratmath from "ratmath"` | A plain frozen object with everything. Handy in scripts and notebooks; bundlers keep all of it. |
| `import { Matrix } from "ratmath/linalg"` | One library only: `ratmath/core`, `ratmath/linalg`, `ratmath/stats`, and so on. |
| `<script src="https://cdn.jsdelivr.net/npm/ratmath/dist/ratmath.global.js">` | A global `Ratmath` in a page with no build step. |

All of these hand out the libraries' own objects, never copies, so a
`Rational` from `ratmath` is a `Rational` to every library.

## Versions

- Each library keeps its own version number.
- The libraries list `@ratmath/core` as a peer dependency with an explicit
  range (`">=0.12.0"`), so a program has exactly one Core.
- `ratmath` follows Core: `ratmath` 0.12 is Core 0.12 plus library versions
  tested with it.

## This repository

- `index.js`, `index.d.ts`: the package. `core.js`, `linalg.js`, …: the
  `ratmath/<library>` subpaths, one line each.
- `scripts/check-ranges.js`: checks that the fourteen libraries' `package.json`
  files on GitHub main fit together (each sibling range accepts that sibling's
  version, Core is a peer whose range accepts the Core `ratmath` uses). CI runs
  it; run it before publishing any library too.
- `scripts/build.js`: builds `dist/ratmath.global.js` (not committed; built by
  `bun run build`, and before every publish).
- `tests/`: checks every way in against Core itself, including the browser file
  (built in memory, so plain `bun test` works, as in the umbrella repo).
- `docs/`: the site at [ratmath.com/shelf](https://ratmath.com/shelf/), served by
  GitHub Pages from `main`, `/docs`.

```sh
bun install
bun run test          # runs the tests (the browser file is built in memory)
bun run build         # writes dist/ratmath.global.js
bun run docs:build    # builds docs/ and runs every page's code box
```

### The Shelf page

`docs/index.html` is the Shelf page itself, written by hand (it has its own
styles and no build step). "On the shelf" has one `<article class="pkg">` per
library and one `<li>` per topic, each linking to that topic's documentation
page. "Planned" mirrors the roadmap in `ratmath/ratmath`
(`docs/design/library-roadmap.md`).

When a planned topic is built and its documentation page exists, move it: add
its `<li>` with the link under "On the shelf" (adding the library's article if
it is the library's first topic), and remove it from "Planned" here and from
the roadmap. A topic is never listed as available before its page is live.

The other pages are written in `docs/src/` and built into `docs/` by
`bun run docs:build`, with the runnable code box shared with the library docs
sites (`docs/assets/runbox.js`, `scripts/docs-kit.js`: keep them in step with
the other repositories). Add each new page to `PAGES` in `docs/assets/site.js`.

### The Course Test

`docs/course-test/` checks the whole shelf against school and university
mathematics: for each course a twenty-question test, answers worked out by
hand, and the same test answered with RatMath code, compared question by
question. The courses are written in `course-test/<nn>-<slug>.js` (each
exercise has the question, the independent answer, the RatMath code and the
expected output); `scripts/build-course-tests.js` runs every exercise's code
and writes the pages, including `findings.html`, the list of disagreements,
errors, partial answers and gaps.

The Shelf libraries are not on npm yet, so the build runs against a checkout
that has all of them installed with one Core: the umbrella repository, where
this repository is `shelf/ratmath`.

```sh
bun run course-tests                       # from shelf/ratmath in the umbrella
bun run course-tests --root ../umbrella    # or point at any such checkout
bun run course-tests --only calculus-1 --report --no-write   # print one course's outputs
```

When a library changes, rebuild and commit the pages; a new disagreement or
error shows up in the build's last line and on the findings page.

### Forty-day course guides

The [November 2026 QA follow-up](course-guide/qa-core-0.12.md) gives checked revisions, mathematical findings, benchmark results and remaining limits.

Open [the course directory](docs/course-guide/index.html) and choose a course.
Each HTML file contains its summary and all 40 lessons. Previous and Next, the
lecture selector and the arrow keys change days. A fragment such as
`real-analysis.html#day-28` links directly to a lesson. Each course file embeds its
navigation, styling and typeset equations and can be shared on its own. Keep
the course files beside the directory page to browse the full collection offline.
Copyable examples run as ES modules in the linked umbrella workspace.

The summaries count each focal problem once. Direct and assisted problems both
count toward the helpful percentage. The summary also shows the direct share,
the number worked by hand, and course-specific calculator suggestions. Some
courses revisit problems from neighboring courses. These percentages describe
the selected syllabi.

From this Shelf checkout in the prepared umbrella workspace:

```sh
bun run course-guide
CHROMIUM_BIN=/usr/bin/chromium bun run course-guide:test
```

Set `RATMATH_ROOT` to use a different prepared umbrella checkout. The updated guide was checked against umbrella revision `dbdb118` with Core 0.12.0 and Bun 1.4.2. The build checks every distinct
executable problem before writing the pages. The browser check exercises all
day views, local links used for navigation, phone layouts and the copyable
programs with their actual package imports.

Edit the matching file under `course-guide/plans/` to change a syllabus.
The first two lines discuss package usability and calculator design. The next
five lines each give a unit title, typical problem families and eight lesson
references, separated by ` :: `. An integer selects a question in the course's
own bank. A reference such as `12.04` selects question 4 from course 12.
Letters select the additional lesson rows in order. Each row gives a title,
problem and solution, with optional JavaScript and expected output. Prefix
arithmetic with `=` to use Core's R tag or prefix a calculation with `~ ` for
partial assistance. `course-guide/review.js` keeps classroom variants and
mathematical qualifications together. Regenerate the checked-in HTML after edits.

The input-range section on each day includes the course’s estimated problem scale,
a focal check, and applicable package fixtures and scaling measurements. The
directory includes all workload results, observed wrong answers and runtime
limits. Exact package revisions and machine details are in
`course-guide/ranges/measurements.json`. The build uses committed measurements
so an ordinary documentation rebuild preserves the published benchmark numbers.

To recollect the evidence, run the following from this checkout. The scaling
controller needs Linux and Node. The arithmetic oracle uses Python 3's standard
library. Package-test observation uses the umbrella's TypeScript and Bun.
`BUN_BIN` can name a Bun executable outside PATH.

```sh
node scripts/measure-course-ranges.js
node scripts/measure-course-examples.js
node scripts/measure-dice-storage.js
node scripts/collect-course-range-tests.js
node scripts/check-classroom-core.js
node scripts/check-course-range-findings.js
bun scripts/check-course-range-findings.js
node scripts/build-course-guide.js
```

The separate dice-storage comparison tests a larger 3 GiB V8 old-space budget
with a 4 GiB process RSS guard. To export measured runs and one evidence row
per lesson as CSV, use `node scripts/export-course-ranges.js <directory>`.

You can pass workload names such as `dice tuples` to the scaling controller to
refresh selected families against the same package revisions. All timing rows
are single observations. The benchmark table records cutoffs and refusals as
well as verified outputs.

### PDFs of the docs

`bun run pdf` prints every library's docs site to PDF, and joins them into one
PDF of the whole Shelf. It runs locally only, typically before an npm publish,
and writes to `pdf/`, which is gitignored: the PDFs are never committed.

It expects each library as a sibling checkout of this repository, with its
docs built, and Google Chrome installed (it drives Chrome through
`playwright-core`; set `CHROME_PATH` to use another Chromium-based browser):

```text
ai-repos/
  shelf/        this repository
  algebraic/    git clone https://github.com/ratmath/algebraic
  analytic/
  ...           all fourteen libraries
```

```sh
# in each library you want fresh: bun install && bun run docs:build
bun install
bun run pdf                  # all fourteen libraries, then the Shelf PDF (about 5 minutes)
bun run pdf linalg stats     # just these, then the Shelf PDF again
bun run pdf --combine        # only rebuild the Shelf PDF and the list
bun run pdf --from ~/elsewhere   # libraries in another folder
open pdf/index.html          # what was built, with version, commit and date
```

Each page is opened in Chrome so the demos appear and every code box runs, so
the PDF shows their output. Each PDF gets a cover (version, commit, build
time), a contents page with page numbers, bookmarks and page numbers. The
output:

- `pdf/<library>.pdf`, one per library.
- `pdf/ratmath-shelf.pdf`, all of them, with a bookmark per library and page.
- `pdf/index.html`, a list of the PDFs with the version, commit and date each
  was built from (`pdf/manifest.json` holds the same data). A `*` after a
  commit means the library had uncommitted changes to its docs or source.

### Releasing

`ratmath` follows Core's minor version (0.12.x goes with Core 0.12). For a
release, raise each `@ratmath/<library>` range to the version now on npm, run
`bun scripts/check-ranges.js`, `bun install`, and `bun run test`, then
`npm publish` (which builds the browser file and runs the tests first) and tag
`v<version>`.

### Adding a new library

1. Add `"@ratmath/<name>": "^x.y.z"` to `dependencies`, and the name to the list in
   `scripts/check-ranges.js` and `tests/package.test.js`.
2. In `index.js` and `index.d.ts`: `import * as <name> from "@ratmath/<name>"`,
   export it, add it to the default object and the `shelf` list.
3. Add a `./<name>` subpath (one-line `<name>.js` and `<name>.d.ts`, like `core.js`)
   to `exports` and `files`.

## Licence

MIT
