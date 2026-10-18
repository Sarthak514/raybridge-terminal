#!/usr/bin/env node
/**
 * Builds a single self-contained HTML file (dist/raybridge-terminal.html) by inlining the
 * local <link rel="stylesheet"> and <script src> tags of frontend/index.html IN ORDER.
 * The output behaves exactly like the modular app and is handy for offline sharing / one-file hosting.
 * (Tailwind and Chart.js remain CDN-loaded - see docs/ARCHITECTURE.md.)
 */
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

const FRONTEND = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "frontend");

export async function buildBundle(outFile = path.resolve(FRONTEND, "..", "dist", "raybridge-terminal.html")) {
  const html = await readFile(path.join(FRONTEND, "index.html"), "utf8");
  const read = (rel) => readFile(path.join(FRONTEND, rel), "utf8");
  const inlineGroup = async (source, tagRe, attr, wrap) => {
    // replace each run of consecutive local tags with ONE inline block (replacer fn: JS code contains `$`)
    const groups = [...source.matchAll(new RegExp(`(?:[ \\t]*${tagRe}\\n)+`, "g"))];
    let out = source;
    for (const g of groups) {
      const files = [...g[0].matchAll(new RegExp(`${attr}="([^"]+)"`, "g"))].map((m) => m[1]);
      const body = (await Promise.all(files.map(read))).join("");
      out = out.replace(g[0], () => wrap(body));
    }
    return out;
  };
  let out = await inlineGroup(html, '<link rel="stylesheet" href="css/[^"]+" />', "href", (b) => `<style>\n${b}</style>\n`);
  out = await inlineGroup(out, '<script src="js/[^"]+"></script>', "src", (b) => `<script>\n${b}</script>\n`);
  await mkdir(path.dirname(outFile), { recursive: true });
  await writeFile(outFile, out);
  return { outFile, bytes: Buffer.byteLength(out), sha256: createHash("sha256").update(out).digest("hex") };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const r = await buildBundle();
  console.log(`Built ${path.relative(process.cwd(), r.outFile)}  (${(r.bytes / 1024).toFixed(0)} KiB)  sha256=${r.sha256.slice(0, 16)}...`);
}
