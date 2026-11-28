// Compare exact representations of independent fair d6 rolls on Linux, one worker at a time.
import { fork } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { cpus } from "node:os";
import { fileURLToPath } from "node:url";
import { die } from "@ratmath/stats";

const MiB = 1024 ** 2,
  heapLimit = 3072,
  rssLimit = 4096,
  deadline = 90000;
const round = (x) => Math.round(x * 100) / 100;
const expected = (n) => 6 ** (n - 1) - 5 ** (n - 1);
const event = (faces) => faces[0] === faces.at(-1) && faces.includes(6);
function decode(id, faces) {
  for (let j = faces.length - 1; j >= 0; j--) {
    faces[j] = (id % 6) + 1;
    id = Math.floor(id / 6);
  }
}
function countSums(n, total) {
  let row = [1];
  for (let i = 0; i < n; i++) {
    const next = Array(row.length + 5).fill(0);
    for (let j = 0; j < row.length; j++) for (let face = 0; face < 6; face++) next[j + face] += row[j];
    row = next;
  }
  return row[total - n];
}
function checkq(q, p, size) {
  if (q.numerator * BigInt(size) !== BigInt(p) * q.denominator) throw Error("Probability check failed");
}
if (process.argv[2] === "--worker") {
  const n = Number(process.argv[4]),
    mode = process.argv[3],
    size = 6 ** n,
    target = Math.floor(3.5 * n);
  const d = die(),
    faces = new Array(n);
  global.gc();
  const startMem = process.memoryUsage(),
    start = performance.now();
  let keep = null,
    query;
  if (mode === "implicit") {
    keep = d.power(n);
    if (keep.size !== size) throw Error("Cardinality");
    query = () => {
      const p = keep.prob(event);
      checkq(p, expected(n), size);
      return String(p);
    };
  } else if (mode === "listed") {
    keep = d.power(n).entries;
    if (keep.length !== size) throw Error("Listed cardinality");
    query = () => {
      let hits=0;
      for (const [roll, weight] of keep) {
        checkq(weight, 1, size);
        if(event(roll)) hits++;
      }
      if(hits!==expected(n))throw Error("Listed count");
      return hits+"/"+size;
    };
  } else if (mode === "codes") {
    keep = new Uint32Array(size);
    for (let i = 0; i < size; i++) keep[i] = i;
    query = () => {
      let count = 0;
      for (const code of keep) {
        decode(code, faces);
        if (event(faces)) count++;
      }
      if (count !== expected(n)) throw Error("Count");
      return [count, size].join("/");
    };
  } else if (mode === "stream") {
    query = () => {
      let count = 0;
      for (let code = 0; code < size; code++) {
        decode(code, faces);
        if (event(faces)) count++;
      }
      if (count !== expected(n)) throw Error("Count");
      return [count, size].join("/");
    };
  } else if (mode === "sums") {
    keep = d.sumOf(n);
    if (keep.size !== 5 * n + 1) throw Error("Support");
    query = () => {
      const p = keep.p(target);
      checkq(p, countSums(n, target), size);
      return "P(sum=" + target + ") = " + p;
    };
  }
  const buildMs = performance.now() - start;
  global.gc();
  const held = process.memoryUsage();
  const qstart = performance.now(),
    answer = query(),
    queryMs = performance.now() - qstart;
  // keep and query must survive the retained-size measurement.
  process.send(
    {
      n,
      mode,
      size,
      buildMs: round(buildMs),
      queryMs: round(queryMs),
      answer,
      retainedHeapMiB: round((held.heapUsed - startMem.heapUsed) / MiB),
      retainedBufferBytes: held.arrayBuffers - startMem.arrayBuffers,
      peakMiB: round(process.resourceUsage().maxRSS / 1024),
      status: "pass",
    },
    () => process.disconnect(),
  );
} else {
  if (process.platform !== "linux") throw Error("RSS guard uses /proc on Linux.");
  const rows = [];
  for (const n of [6, 7, 8, 9])
    for (const mode of ["codes", "stream", "sums", "implicit", "listed"]) {
      if (mode === "listed" && n === 9) continue; // Above the two-million-outcome guard.
      const proc = fork(fileURLToPath(import.meta.url), ["--worker", mode, String(n)], {
        execArgv: ["--expose-gc", "--max-old-space-size=" + heapLimit],
        silent: true,
      });
      let peak = 0,
        msg,
        reason = "",
        errors = "";
      proc.stderr.on("data", (chunk) => {
        errors = (errors + chunk).slice(-4000);
      });
      proc.stdout.resume();
      function stop(why) {
        if (!reason) {
          reason = why;
          proc.kill("SIGKILL");
        }
      }
      const timer = setTimeout(() => stop("time-budget"), deadline);
      const monitor = setInterval(() => {
        try {
          const rss = Number(readFileSync("/proc/" + proc.pid + "/status", "utf8").match(/^VmRSS:\s+(\d+)/m)?.[1] ?? 0) / 1024;
          peak = Math.max(peak, rss);
          if (rss >= rssLimit) stop("rss-budget");
        } catch {}
      }, 50);
      proc.on("message", (m) => {
        msg = m;
      });
      await new Promise((done, reject) => {
        proc.once("exit", done);
        proc.once("error", reject);
      });
      clearInterval(monitor);
      clearTimeout(timer);
      if (!msg && !reason && !/heap out of memory/i.test(errors)) throw Error(mode + " " + n + " failed: " + errors);
      const row = msg ?? { n, mode, size: 6 ** n, status: reason || "heap-budget" };
      row.peakMiB = round(Math.max(row.peakMiB ?? 0, peak));
      rows.push(row);
      console.log(JSON.stringify(row));
    }
  writeFileSync(
    "course-guide/ranges/dice-storage.json",
    JSON.stringify(
      {
        node: process.version,
        cpu: cpus()[0].model,
        heapLimitMiB: heapLimit,
        rssLimitMiB: rssLimit,
        deadlineMs: deadline,
        rows,
      },
      null,
      2,
    ) + "\n",
  );
}
