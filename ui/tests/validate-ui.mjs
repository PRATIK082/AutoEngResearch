#!/usr/bin/env node
/**
 * validate-ui.mjs - zero-dependency validator for the static visual explorer.
 *
 * Checks:
 *   1. ui/data/catalogue.json exists, parses, and matches the generated schema
 *      (required non-empty arrays, entity fields, generatedAt, counts).
 *   2. Every diagram path, entity owner path, ID source path and link endpoint
 *      in the catalogue resolves to a file on disk.
 *   3. ui/index.html, ui/styles.css and ui/app.js exist and are non-empty.
 *   4. No file under ui/ contains the forbidden vendor token.
 *
 * Usage: node ui/tests/validate-ui.mjs
 * Exit code 0 = pass, 1 = validation failure.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const uiDir = path.resolve(scriptDir, "..");
const repoRoot = path.resolve(uiDir, "..");
const cataloguePath = path.join(uiDir, "data", "catalogue.json");
const rel = (p) => path.relative(repoRoot, p).replace(/\\/g, "/");

// Assembled from character codes so this validator itself never contains the
// exact forbidden vendor string. Lowercase standalone forms are also rejected,
// while the substring inside "cockpit" is explicitly allowed.
const forbiddenUpper = String.fromCharCode(75, 80, 73, 84);
const forbiddenStandalone = new RegExp(`(?<![A-Za-z])${forbiddenUpper}(?![A-Za-z])`, "i");

const errors = [];

function fail(message) {
  errors.push(message);
}

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

// ---- 1. Catalogue schema ----
let catalogue = null;
if (!fs.existsSync(cataloguePath)) {
  fail(`missing catalogue: ${rel(cataloguePath)}`);
} else {
  try {
    catalogue = JSON.parse(fs.readFileSync(cataloguePath, "utf8"));
  } catch (err) {
    fail(`invalid JSON in ${rel(cataloguePath)}: ${err.message}`);
  }
}

const ENTITY_ARRAYS = [
  "variants",
  "networks",
  "domains",
  "ecus",
  "swcs",
  "specs",
  "vmodel",
  "diagrams",
  "chains",
];
const OTHER_ARRAYS = ["ids", "links"];
const REQUIRED_ARRAYS = [...ENTITY_ARRAYS, ...OTHER_ARRAYS];
const COUNT_KEYS = [
  "files",
  "variants",
  "networks",
  "domains",
  "ecus",
  "swcs",
  "specs",
  "vmodel",
  "diagrams",
  "ids",
  "links",
  "chains",
  "mermaidBlocks",
];
const VMODEL_GROUPS = new Set(["overview", "web-evidence", "domains", "ecus", "specs", "audits"]);

let checkedArrays = 0;
let entryCount = 0;

if (catalogue !== null) {
  if (!isObject(catalogue)) {
    fail("catalogue root must be a JSON object");
  } else {
    if (!isNonEmptyString(catalogue.generatedAt)) {
      fail("catalogue.generatedAt must be a non-empty string");
    }
    if (!isObject(catalogue.counts)) {
      fail("catalogue.counts must be an object");
    } else {
      for (const key of COUNT_KEYS) {
        const value = catalogue.counts[key];
        if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
          fail(`catalogue.counts.${key} must be a non-negative number`);
        }
      }
    }

    for (const key of REQUIRED_ARRAYS) {
      const arr = catalogue[key];
      if (!Array.isArray(arr)) {
        fail(`catalogue.${key} must be an array`);
        continue;
      }
      checkedArrays++;
      if (arr.length === 0) {
        fail(`catalogue.${key} must not be empty`);
        continue;
      }
      if (isObject(catalogue.counts) && typeof catalogue.counts[key] === "number" && catalogue.counts[key] !== arr.length) {
        fail(`catalogue.counts.${key} (${catalogue.counts[key]}) disagrees with catalogue.${key}.length (${arr.length})`);
      }
      arr.forEach((item, index) => {
        entryCount++;
        const at = `catalogue.${key}[${index}]`;
        if (!isObject(item)) {
          fail(`${at} must be an object`);
          return;
        }
        const fields = key === "links" ? ["from", "to"] : key === "ids" ? ["id", "kind", "path"] : ["path", "title"];
        for (const field of fields) {
          if (!isNonEmptyString(item[field])) {
            fail(`${at}.${field} must be a non-empty string`);
          }
        }
        if (key === "vmodel" && !VMODEL_GROUPS.has(item.group)) {
          fail(`${at}.group must be one of ${[...VMODEL_GROUPS].join(", ")}`);
        }
      });
    }
  }
}

// ---- 2. Path existence (diagram paths, owner paths, ID paths, link endpoints) ----
const checkedPaths = new Map(); // normalized path -> first source location

function checkPath(rawPath, source) {
  if (!isNonEmptyString(rawPath)) return;
  let candidate = rawPath.trim().split("#")[0].split("?")[0];
  if (!candidate || /^(https?:|mailto:|data:|ftp:)/i.test(candidate)) return;
  try {
    candidate = decodeURIComponent(candidate);
  } catch {
    /* keep raw */
  }
  const bases = [repoRoot, uiDir, path.dirname(cataloguePath)];
  const exists = bases.some((base) => fs.existsSync(path.resolve(base, candidate)));
  const normalized = candidate.replace(/\\/g, "/");
  if (!checkedPaths.has(normalized)) checkedPaths.set(normalized, source);
  if (!exists) {
    fail(`missing path ${candidate} (from ${source})`);
  }
}

function looksLikePath(value) {
  if (!isNonEmptyString(value)) return false;
  const text = value.trim();
  if (/\s|\n/.test(text) || /^(https?:|mailto:|data:|ftp:|#)/i.test(text)) return false;
  return text.includes("/") || /\.(md|mdx|json|mjs|js|css|html|sysml|ya?ml|svg|png)$/i.test(text);
}

if (isObject(catalogue)) {
  for (const key of ENTITY_ARRAYS.concat("ids")) {
    const arr = catalogue[key];
    if (!Array.isArray(arr)) continue;
    arr.forEach((item, index) => {
      if (!isObject(item)) return;
      const at = `${key}[${index}]`;
      if (isNonEmptyString(item.path)) checkPath(item.path, `${at}.path`);
      if (key !== "ids" && looksLikePath(item.owner)) checkPath(item.owner, `${at}.owner`);
    });
  }
  if (Array.isArray(catalogue.links)) {
    catalogue.links.forEach((item, index) => {
      if (!isObject(item)) return;
      checkPath(item.from, `links[${index}].from`);
      checkPath(item.to, `links[${index}].to`);
    });
  }
}

// ---- 3. Core UI files ----
const coreUiFiles = ["index.html", "styles.css", "app.js"];
let checkedUiFiles = 0;
for (const name of coreUiFiles) {
  const full = path.join(uiDir, name);
  checkedUiFiles++;
  if (!fs.existsSync(full)) {
    fail(`missing UI file: ${rel(full)}`);
  } else if (fs.statSync(full).size === 0) {
    fail(`empty UI file: ${rel(full)}`);
  }
}

// ---- 4. Forbidden vendor token scan across ui/ ----
function walk(dir, acc) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, acc);
    else if (entry.isFile()) acc.push(full);
  }
}

const uiFiles = [];
walk(uiDir, uiFiles);
uiFiles.sort();
let forbiddenHits = 0;
for (const file of uiFiles) {
  let contents;
  try {
    contents = fs.readFileSync(file, "utf8");
  } catch {
    continue;
  }
  const lines = contents.split(/\r?\n/);
  lines.forEach((line, index) => {
    if (line.includes(forbiddenUpper) || forbiddenStandalone.test(line)) {
      forbiddenHits++;
      fail(`forbidden vendor token at ${rel(file)}:${index + 1}`);
    }
  });
}

// ---- Summary ----
const arrayCounts = REQUIRED_ARRAYS.map((key) => {
  const len = isObject(catalogue) && Array.isArray(catalogue[key]) ? catalogue[key].length : 0;
  return `${key}=${len}`;
}).join(", ");

console.log("=== AutoEngResearch UI validation ===");
console.log(`Catalogue        : ${rel(cataloguePath)}`);
console.log(`Required arrays  : ${checkedArrays}/${REQUIRED_ARRAYS.length} (${arrayCounts})`);
console.log(`Entries checked  : ${entryCount}`);
console.log(`Paths checked    : ${checkedPaths.size}`);
console.log(`Core UI files    : ${checkedUiFiles}/${coreUiFiles.length}`);
console.log(`ui/ files scanned: ${uiFiles.length}`);
console.log(`Forbidden tokens : ${forbiddenHits}`);

if (errors.length) {
  console.log(`\nFAIL: ${errors.length} issue(s) found.`);
  for (const message of errors) console.log(`  ${message}`);
  process.exit(1);
}
console.log("\nPASS: catalogue schema, paths, UI files and vendor-token checks all clear.");
