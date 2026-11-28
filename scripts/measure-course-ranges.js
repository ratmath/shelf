// Linux benchmark controller. Each input runs in a fresh, bounded Node process.
import { fork } from "node:child_process";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { cpus, platform, arch } from "node:os";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { probes } from "../course-guide/ranges/probes.js";
import { loadScope, LIBRARIES } from "./course-examples.js";
const root = resolve(process.env.RATMATH_ROOT ?? "../..");
const budgetMs = 4000,
  rssLimitMiB = 384,
  heapMiB = 224;
if (process.argv[2] === "--case") {
  const { scope } = await loadScope(root);
  const [id, raw] = process.argv.slice(3),
    n = Number(raw);
  process.send({ ready: true });
  let result, elapsedMs, verdict, detail;
  try {
    const [compute, check] = probes[id].make(scope, n);
    const start = performance.now();
    try {
      result = await compute();
    } finally {
      elapsedMs = performance.now() - start;
    }
    process.send({ computed: true, elapsedMs });
    try {
      verdict = check(result) ? "pass" : "mismatch";
      if (verdict === "mismatch") detail = String(result).slice(0, 160);
    } catch (e) {
      verdict = "oracle-error";
      detail = e.message;
    }
  } catch (e) {
    verdict = "refused";
    detail = e.name + ": " + e.message;
  }
  process.send({ verdict, elapsedMs, detail, rssMiB: process.resourceUsage().maxRSS / 1024 }, () => process.disconnect());
} else {
  if (platform() !== "linux") throw Error("This collector measures child RSS via Linux /proc.");
  const path = "course-guide/ranges/measurements.json";
  const selected = process.argv.slice(2);
  const rev = (dir) => execFileSync("git", ["-C", dir, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();
  const pins = Object.fromEntries(LIBRARIES.map((n) => [n, rev(resolve(root, n === "core" ? "core" : "shelf/" + n))]));
  const metadata = {
    node: process.version,
    platform: platform() + " " + arch(),
    cpu: cpus()[0].model,
    budgetMs,
    rssLimitMiB,
    heapMiB,
    root: rev(root),
    pins,
  };
  const previous = selected.length && existsSync(path) ? JSON.parse(readFileSync(path)) : null;
  if (previous && Object.entries(metadata).some(([key, value]) => JSON.stringify(previous[key]) !== JSON.stringify(value)))
    throw Error("The runtime, machine, budget or revisions changed. Recollect all workloads in one run.");
  const entries = previous?.entries ?? {};
  const ids = selected.length ? selected : Object.keys(probes);
  for (const id of ids) if (!probes[id]) throw Error("No probe " + id);
  async function trial(id, n) {
    const child = fork(fileURLToPath(import.meta.url), ["--case", id, String(n)], {
      execArgv: ["--max-old-space-size=" + heapMiB],
      silent: true,
    });
    let result,
      peak = 0,
      err = "",
      reason,
      phase = "loading",
      elapsedMs;
    child.stderr.on("data", (c) => {
      err = (err + c).slice(-3000);
    });
    child.stdout.resume();
    const stop = (r) => {
      if (!reason) {
        reason = r;
        child.kill("SIGKILL");
      }
    };
    let timer = setTimeout(() => stop("startup-timeout"), 20000);
    const monitor = setInterval(() => {
      try {
        const txt = readFileSync("/proc/" + child.pid + "/status", "utf8"),
          v = Number(txt.match(/^VmRSS:\s+(\d+)/m)?.[1] ?? 0) / 1024;
        peak = Math.max(peak, v);
        if (v >= rssLimitMiB) stop("rss-budget");
      } catch {}
    }, 35);
    child.on("message", (msg) => {
      if (msg.ready) {
        phase = "calculation";
        clearTimeout(timer);
        timer = setTimeout(() => stop("time-budget"), budgetMs);
      }
      if (msg.computed) {
        phase = "oracle";
        elapsedMs = msg.elapsedMs;
        clearTimeout(timer);
        timer = setTimeout(() => stop("oracle-timeout"), budgetMs);
      }
      if (msg.verdict) result = msg;
    });
    await new Promise((res, rej) => {
      child.on("error", rej);
      child.on("exit", res);
    });
    clearTimeout(timer);
    clearInterval(monitor);
    const r = result ?? {
      verdict: reason ?? (/heap out of memory|allocation failed/i.test(err) ? "heap-budget" : "process-error"),
      elapsedMs,
      detail: reason ? phase : err.slice(-240),
    };
    return {
      n,
      ...r,
      elapsedMs: r.elapsedMs === undefined ? undefined : Number(r.elapsedMs.toFixed(4)),
      rssMiB: Number(Math.max(peak, r.rssMiB ?? 0).toFixed(1)),
    };
  }
  const pending = ids.flatMap((id) => [...probes[id].normal, ...probes[id].stretch].map((n) => ({ id, n })));
  for (const id of ids) entries[id] = [];
  let cursor = 0;
  await Promise.all(
    Array.from({ length: 2 }, async () => {
      while (cursor < pending.length) {
        const { id, n } = pending[cursor++];
        entries[id].push(await trial(id, n));
      }
    }),
  );
  for (const a of Object.values(entries)) a.sort((x, y) => x.n - y.n);
  writeFileSync(path, JSON.stringify({ ...metadata, entries }, null, 2) + "\n");
  for (const id of ids) {
    const bad = entries[id].filter((x) => x.verdict !== "pass");
    console.log(id, entries[id].length, bad.map((x) => x.n + "=" + x.verdict + " " + (x.detail ?? "")).join(" | "));
  }
}
