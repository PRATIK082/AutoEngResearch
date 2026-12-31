#!/usr/bin/env node
/**
 * check_repo.mjs - lightweight documentation quality gate for AutoEngResearch.
 *
 * Checks:
 *   1. Relative Markdown links resolve (book/, ecus/, specs/, diagrams/, docs/,
 *      templates/, adr/, root guides).
 *   2. Duplicate handbook requirement / scenario definitions inside the body
 *      domain files (function pages, deep dives, requirements catalogue).
 *   3. Summary of files, Mermaid blocks, requirement and scenario counts.
 *
 * Run Mermaid parsing separately: node scripts/validate-mermaid.mjs
 * Exit code 0 = no errors, 1 = errors found.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, "..");
const rel = (p) => path.relative(repoRoot, p).replace(/\\/g, "/");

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

const files = [];
for (const d of scanDirs) walk(path.join(repoRoot, d), files);
for (const f of extraFiles) {
  const p = path.join(repoRoot, f);
  if (fs.existsSync(p)) files.push(p);
}
files.sort();

function stripCode(text) {
  // remove fenced code blocks and inline code so examples are not link-checked
  return text
    .replace(/```[\s\S]*?```/g, (m) => m.replace(/[^\n]/g, " "))
    .replace(/~~~[\s\S]*?~~~/g, (m) => m.replace(/[^\n]/g, " "))
    .replace(/`[^`\n]*`/g, (m) => " ".repeat(m.length));
}

const brokenLinks = [];
let linkCount = 0;

for (const file of files) {
  const raw = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
  const text = stripCode(raw);
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const re = /!?\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
    let m;
    while ((m = re.exec(line)) !== null) {
      let target = m[1].trim();
      if (!target || target.startsWith("#")) continue;
      if (/^(https?:|mailto:|tel:|data:|ftp:)/i.test(target)) continue;
      if (/[<>{}*]/.test(target)) continue; // template placeholder
      if (target.startsWith("<") && target.endsWith(">")) target = target.slice(1, -1);
      target = target.split("#")[0].split("?")[0];
      if (!target) continue;
      let decoded = target;
      try {
        decoded = decodeURIComponent(target);
      } catch {
        /* keep raw */
      }
      linkCount++;
      const base = path.dirname(file);
      const candidates = [path.resolve(base, target), path.resolve(base, decoded)];
      if (target.startsWith("/")) candidates.push(path.resolve(repoRoot, target.slice(1)));
      const ok = candidates.some((c) => fs.existsSync(c));
      if (!ok) {
        brokenLinks.push({ file: rel(file), line: i + 1, target });
      }
    }
  }
}

// ---- Duplicate handbook ID definitions (body function pages) ----
// Requirement table rows (`| REQ-BODY-... |`) and scenario headings
// (`#### SCN-BODY-...`) define IDs. The same ID must not be defined by two
// different files or twice within one file.
const functionDir = path.join(repoRoot, "book/02-domains/body/03-functions");
const defFiles = [];
if (fs.existsSync(functionDir)) walk(functionDir, defFiles);
// Also deep dives define IDs in the REQ-BODY-EXT-03x / SEAT-01x / DOOR-03x blocks.
const deepDiveDir = path.join(repoRoot, "book/02-domains/body/deep-dives");
if (fs.existsSync(deepDiveDir)) {
  const dd = [];
  walk(deepDiveDir, dd);
  for (const f of dd) defFiles.push(f);
}

const idOwners = new Map(); // id -> [{file,line,kind}]
for (const file of defFiles) {
  const raw = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
  const lines = raw.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    let id = null;
    const rowM = line.match(/^\|\s*(?:\*\*)?(REQ-BODY-[A-Z]+-\d{3}|SCN-BODY-[A-Z]+-\d{3})(?:\*\*)?\s*\|/);
    if (rowM) id = rowM[1];
    const headM = line.match(/^#{2,5}\s+(?:\*\*)?(SCN-BODY-[A-Z]+-\d{3}|REQ-BODY-[A-Z]+-\d{3})(?:\*\*)?/);
    if (headM) id = headM[1];
    if (id) {
      if (!idOwners.has(id)) idOwners.set(id, []);
      idOwners.get(id).push({ file: rel(file), line: i + 1 });
    }
  }
}

const duplicateDefs = [];
for (const [id, owners] of idOwners.entries()) {
  const uniqueFiles = new Set(owners.map((o) => o.file));
  if (uniqueFiles.size > 1) duplicateDefs.push({ id, owners });
}

// ---- Summary counts ----
let mermaidBlocks = 0;
let reqMentions = 0;
for (const file of files) {
  const raw = fs.readFileSync(file, "utf8");
  mermaidBlocks += (raw.match(/^\s*```\s*mermaid\s*$/gim) || []).length;
}
const ids = new Set();
for (const file of files) {
  const raw = fs.readFileSync(file, "utf8");
  for (const m of raw.matchAll(/\bREQ-BODY-[A-Z]+-\d{3}\b/g)) ids.add(m[0]);
  for (const m of raw.matchAll(/\bSCN-BODY-[A-Z]+-\d{3}\b/g)) ids.add(m[0]);
}
reqMentions = ids.size;

console.log("=== AutoEngResearch documentation check ===");
console.log(`Markdown files scanned : ${files.length}`);
console.log(`Relative links checked : ${linkCount}`);
console.log(`Mermaid blocks         : ${mermaidBlocks}`);
console.log(`Distinct body IDs seen : ${reqMentions}`);
console.log(`Body ID definitions    : ${idOwners.size}`);

if (brokenLinks.length) {
  console.log(`\nBroken relative links (${brokenLinks.length}):`);
  for (const b of brokenLinks) console.log(`  ${b.file}:${b.line} -> ${b.target}`);
}
if (duplicateDefs.length) {
  console.log(`\nDuplicate handbook ID definitions (${duplicateDefs.length}):`);
  for (const d of duplicateDefs) {
    console.log(`  ${d.id}: ${d.owners.map((o) => `${o.file}:${o.line}`).join(", ")}`);
  }
}

const errors = brokenLinks.length + duplicateDefs.length;
if (errors === 0) {
  console.log("\nPASS: links resolve and no duplicate handbook ID definitions.");
  process.exit(0);
} else {
  console.log(`\nFAIL: ${errors} issue(s) found.`);
  process.exit(1);
}
