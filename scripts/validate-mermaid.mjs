#!/usr/bin/env node
/**
 * validate-mermaid.mjs - parse every Mermaid fenced block under the domain-first
 * handbook, ECUs, specs, diagrams and docs with the real Mermaid parser.
 *
 * Usage:
 *   npm install --prefix scripts
 *   node scripts/validate-mermaid.mjs [--quiet]
 *
 * Dependencies (mermaid + jsdom) are resolved from scripts/node_modules.
 * Exit code 0 = all blocks parse, 1 = parse failures, 2 = dependencies missing.
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, "..");
const quiet = process.argv.includes("--quiet");

const scanDirs = ["book", "ecus", "specs", "diagrams", "docs", "templates", "adr"];
const extraFiles = ["README.md", "CONTRIBUTING.md", "ROADMAP.md"];

function walk(dir, acc) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const e of entries) {
    if (e.name === "node_modules" || e.name.startsWith(".")) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full, acc);
    else if (e.isFile() && /\.(md|mdx)$/i.test(e.name)) acc.push(full);
  }
}

function extractBlocks(file) {
  const text = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
  const lines = text.split("\n");
  const blocks = [];
  let inFence = false;
  let fenceStart = 0;
  let buf = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!inFence) {
      const m = line.match(/^\s*```\s*mermaid\s*$/i);
      if (m) {
        inFence = true;
        fenceStart = i + 1; // 1-based line number of opening fence
        buf = [];
      }
    } else if (/^\s*```\s*$/.test(line)) {
      blocks.push({ line: fenceStart, code: buf.join("\n") });
      inFence = false;
      buf = [];
    } else {
      buf.push(line);
    }
  }
  return blocks;
}

const files = [];
for (const d of scanDirs) walk(path.join(repoRoot, d), files);
for (const f of extraFiles) {
  const p = path.join(repoRoot, f);
  if (fs.existsSync(p)) files.push(p);
}
files.sort();

const require = createRequire(path.join(scriptDir, "package.json"));
let mermaid;
try {
  const jsdomMod = await import(pathToFileURL(require.resolve("jsdom")).href);
  const { JSDOM } = jsdomMod.JSDOM ? jsdomMod : jsdomMod.default;
  const dom = new JSDOM("<!DOCTYPE html><html><body></body></html>", { pretendToBeVisual: true });
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  const mermaidMod = await import(pathToFileURL(require.resolve("mermaid")).href);
  mermaid = mermaidMod.default ?? mermaidMod;
} catch (err) {
  console.error("ERROR: cannot load mermaid/jsdom. Run: npm install --prefix scripts");
  console.error(String(err && err.message ? err.message : err));
  process.exit(2);
}

mermaid.initialize({ startOnLoad: false, securityLevel: "strict" });

let totalBlocks = 0;
let totalFiles = 0;
const failures = [];
const rel = (p) => path.relative(repoRoot, p).replace(/\\/g, "/");

for (const file of files) {
  const blocks = extractBlocks(file);
  if (blocks.length === 0) continue;
  totalFiles++;
  for (const b of blocks) {
    totalBlocks++;
    try {
      await mermaid.parse(b.code, { suppressErrors: false });
    } catch (err) {
      const msg = String(err && err.message ? err.message : err)
        .replace(/\r/g, "")
        .split("\n")
        .slice(0, 6)
        .join(" | ");
      failures.push({ file: rel(file), line: b.line, msg: msg.slice(0, 400) });
    }
  }
}

if (!quiet) {
  console.log(`Mermaid blocks scanned: ${totalBlocks} in ${totalFiles} files`);
}
if (failures.length) {
  for (const f of failures) {
    console.log(`FAIL ${f.file}:${f.line} - ${f.msg}`);
  }
  console.log(`\n${failures.length} Mermaid block(s) failed to parse.`);
  process.exit(1);
}
if (!quiet) console.log("PASS: all Mermaid blocks parse.");
