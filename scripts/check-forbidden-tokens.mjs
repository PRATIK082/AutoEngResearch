#!/usr/bin/env node
/**
 * Repository-wide forbidden proprietary name check.
 *
 * Rejects standalone case-insensitive occurrences of the forbidden token.
 * The "cockpit" substring (e.g. HPC-COCKPIT, which contains the uppercase
 * letters K-P-I-T contiguously) is explicitly allowed.
 * The token is assembled from char codes so this script itself stays clean.
 */
import fs from "node:fs";
import path from "node:path";

const forbiddenUpper = String.fromCharCode(75, 80, 73, 84);
const forbiddenStandalone = new RegExp(
  `(?<![A-Za-z])${forbiddenUpper}(?![A-Za-z])`,
  "i"
);
const TEXT_EXT = new Set([
  ".md", ".json", ".yml", ".yaml", ".mjs", ".js", ".cjs", ".ts",
  ".ps1", ".py", ".txt", ".html", ".css", ".rs", ".toml", ".xml",
  ".xsd", ".svg", ".csv", ".arxml",
]);
const SKIP_DIRS = new Set([
  ".git", "node_modules", ".opencode", ".specify",
]);
const SKIP_FILES = new Set(["Task.md"]);
const SKIP_REL = new Set([
  "docs/SPEC_KIT_V_MODEL_PLAYBOOK.md",
]);

const root = process.cwd();
const issues = [];
let scanned = 0;

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = path.relative(root, full).split(path.sep).join("/");
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      walk(full);
      continue;
    }
    if (!entry.isFile()) continue;
    if (!TEXT_EXT.has(path.extname(entry.name).toLowerCase())) continue;
    if (SKIP_FILES.has(entry.name) || SKIP_REL.has(rel)) continue;
    scanned++;
    const text = fs.readFileSync(full, "utf8");
    const lines = text.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (forbiddenStandalone.test(line)) {
        issues.push(`${rel}:${i + 1}`);
      }
    }
  }
}

walk(root);

console.log("=== Forbidden proprietary token check ===");
console.log(`Text files scanned : ${scanned}`);
console.log(`Forbidden hits     : ${issues.length}`);
if (issues.length) {
  for (const issue of issues.slice(0, 50)) console.log(`  ${issue}`);
  if (issues.length > 50) console.log(`  ... and ${issues.length - 50} more`);
  console.log("FAIL: forbidden proprietary name found.");
  process.exit(1);
}
console.log("PASS: zero forbidden proprietary names.");
