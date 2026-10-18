#!/usr/bin/env node
/**
 * Fast structural checks (no browser needed):
 *   1. every local <script src>/<link href> in frontend/index.html exists
 *   2. no file under frontend/js or frontend/css is orphaned (unreferenced)
 *   3. no file is referenced twice (double-loading would re-run top-level code)
 *   4. every JS file parses on its own (clean statement boundaries)
 *   5. the load ORDER matches scripts/load-order.lock.json (later files wrap/override globals of
 *      earlier ones, so order is a contract). Intentional change: npm run verify -- --update-lock
 */
import { readFile, writeFile, readdir } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const FRONTEND = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "frontend");
const html = await readFile(path.join(FRONTEND, "index.html"), "utf8");

const refs = [...html.matchAll(/<(?:script src|link rel="stylesheet" href)="((?:js|css)\/[^"]+)"/g)].map((m) => m[1]);
const problems = [];

const dupes = refs.filter((r, i) => refs.indexOf(r) !== i);
dupes.forEach((d) => problems.push(`referenced more than once: ${d}`));

const walk = async (dir) =>
  (await readdir(dir, { withFileTypes: true, recursive: true }))
    .filter((e) => e.isFile())
    .map((e) => path.relative(FRONTEND, path.join(e.parentPath ?? e.path, e.name)).split(path.sep).join("/"));
const onDisk = [...(await walk(path.join(FRONTEND, "js"))), ...(await walk(path.join(FRONTEND, "css")))];

refs.filter((r) => !onDisk.includes(r)).forEach((r) => problems.push(`referenced but missing: ${r}`));
onDisk.filter((f) => !refs.includes(f)).forEach((f) => problems.push(`orphaned (not referenced by index.html): ${f}`));

for (const f of refs.filter((r) => r.endsWith(".js") && onDisk.includes(r))) {
  const r = spawnSync(process.execPath, ["--check", path.join(FRONTEND, f)], { encoding: "utf8" });
  if (r.status !== 0) problems.push(`syntax error in ${f}:\n${r.stderr.split("\n").slice(0, 4).join("\n")}`);
}

const LOCK = path.join(path.dirname(fileURLToPath(import.meta.url)), "load-order.lock.json");
if (process.argv.includes("--update-lock")) {
  await writeFile(LOCK, JSON.stringify(refs, null, 2) + "\n");
  console.log(`Wrote ${path.relative(process.cwd(), LOCK)} (${refs.length} entries).`);
} else {
  const locked = JSON.parse(await readFile(LOCK, "utf8").catch(() => "[]"));
  if (JSON.stringify(locked) !== JSON.stringify(refs)) {
    const at = refs.findIndex((r, i) => r !== locked[i]);
    problems.push(
      `load order differs from scripts/load-order.lock.json (first difference at position ${at + 1}: ` +
      `expected "${locked[at] ?? "<end>"}", found "${refs[at] ?? "<end>"}").\n` +
      `   Later scripts wrap/override earlier ones - see docs/ARCHITECTURE.md. If this change is intentional, ` +
      `run: npm run verify -- --update-lock`);
  }
}

if (problems.length) {
  console.error("Structure verification FAILED:\n - " + problems.join("\n - "));
  process.exit(1);
}
console.log(`Structure OK: ${refs.length} local assets, all present, load order matches lockfile, all JS parses.`);
