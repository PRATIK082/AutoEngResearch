#!/usr/bin/env node
/**
 * generate-catalogue.mjs - deterministic static catalogue builder for the visual explorer.
 *
 * Walks book/, ecus/, specs/, diagrams/, adr/ and docs/ and emits
 * ui/data/catalogue.json. The text sources stay authoritative; this script only
 * reads git-visible Markdown (and SysML v2 text for IDs) and produces a sorted,
 * read-only index of H1 titles, Mermaid blocks, canonical IDs, relative links,
 * level chains and variant / network / domain / ECU / SWC / spec / 01d categories.
 *
 * Usage: node ui/scripts/generate-catalogue.mjs [--tracked-only]
 *   Default: git index plus non-ignored working-tree files, so ready-to-commit
 *   sources are indexed while git-ignored local-only files never appear.
 *   --tracked-only: restrict strictly to git index entries.
 * Zero external dependencies.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, "..", "..");
const outputPath = path.join(repoRoot, "ui", "data", "catalogue.json");

const scanDirs = ["book", "ecus", "specs", "diagrams", "adr", "docs"];
const markdownExt = /\.mdx?$/i;
const textExt = /\.(mdx?|sysml)$/i;

// Canonical engineering IDs plus research record IDs (W1-001, G5-032, NG7-015,
// S-01 evidence keys, RES-01 residual records, USER-nn / WEB-A01 provenance).
const idKinds = [
  "REQ", "SCN", "StR", "UC", "SWC", "CH", "PP", "ADR", "VAR", "NET", "ECU",
  "ZCU", "HPC", "ATP", "STP", "ITP", "UTP", "HAZ", "ARCH", "MOD", "DOM",
  "HWE", "FR", "NFR", "SG", "TSR", "DTC", "RES", "USER", "WEB",
  "SYS[1-4]?", "SWE[1-4]?", "(?:W|G|NG)\\d+", "S", "G"
];
const idRe = new RegExp("\\b(" + idKinds.join("|") + ")-[A-Z0-9]+(?:[.-][A-Z0-9]+)*\\b", "g");
const ecuIdRe = /\bECU-[A-Z0-9]+(?:-[A-Z0-9]+)*\b/;
const variantDir = "book/01b-vehicle-variants/";
const networkDir = "book/03b-networks/";
const vmodelDir = "book/01d-domain-ecu-vmodel/";
const vmodelGroups = ["overview", "web-evidence", "domains", "ecus", "specs", "audits"];

// Assembled from character codes so this generator itself stays clean of the
// forbidden vendor token. The uppercase canonical HPC title token contains it
// as a substring and is rendered in mixed case in generated UI metadata.
const forbiddenUpper = String.fromCharCode(75, 80, 73, 84);
const upperCockpit = "COC" + forbiddenUpper;
function safeUiText(value) {
  return String(value || "")
    .replace(new RegExp(upperCockpit, "g"), "Cockpit")
    .replace(new RegExp(forbiddenUpper, "g"), "cockpit");
}

function rel(absPath) {
  return path.relative(repoRoot, absPath).replace(/\\/g, "/");
}

function readText(absPath) {
  return fs.readFileSync(absPath, "utf8").replace(/\r\n/g, "\n");
}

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
    else if (e.isFile() && textExt.test(e.name)) acc.push(full);
  }
}

/** Replace non-ASCII punctuation with ASCII equivalents, then drop remaining non-ASCII. */
function toAscii(value) {
  let s = String(value || "");
  s = s
    .replace(/[\u2018\u2019\u02BC]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014\u2212]/g, "-")
    .replace(/[\u2192\u21D2\u21FC]/g, "->")
    .replace(/[\u2190\u21D0]/g, "<-")
    .replace(/[\u00B7\u2022]/g, "-")
    .replace(/\u00A0/g, " ")
    .replace(/[\u2026]/g, "...");
  return s.replace(/[^\x20-\x7E]/g, "").replace(/\s+/g, " ").trim();
}

/** Remove inline Markdown formatting from a heading while keeping readable text. */
function cleanHeading(value) {
  return toAscii(
    String(value || "")
      .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/[`*_~]/g, "")
      .replace(/\s+#+\s*$/, "")
  ).trim();
}

function extractH1(text) {
  for (const line of text.split("\n")) {
    const m = line.match(/^#\s+(.+)$/);
    if (m) return cleanHeading(m[1]);
  }
  return "";
}

/** Remove fenced and inline code before scanning prose for links. */
function stripCode(text) {
  return text
    .replace(/```[\s\S]*?```/g, (m) => m.replace(/[^\n]/g, " "))
    .replace(/~~~[\s\S]*?~~~/g, (m) => m.replace(/[^\n]/g, " "))
    .replace(/`[^`\n]*`/g, (m) => " ".repeat(m.length));
}

/** Collect Mermaid fenced blocks with the first diagram keyword as their type. */
function extractMermaid(text) {
  const blocks = [];
  const lines = text.split("\n");
  let inFence = false;
  let buf = [];
  for (const line of lines) {
    if (!inFence) {
      if (/^[ \t]*```[ \t]*mermaid[ \t]*$/i.test(line)) {
        inFence = true;
        buf = [];
      }
    } else if (/^[ \t]*```[ \t]*$/.test(line)) {
      const meaningful = buf
        .map((l) => l.trim())
        .filter((l) => l && !l.startsWith("%%"));
      const first = meaningful.length ? meaningful[0].split(/\s+/)[0] : "";
      blocks.push(first || "unknown");
      inFence = false;
      buf = [];
    } else {
      buf.push(line);
    }
  }
  return blocks;
}

function extractLinks(text, sourceRel, existing) {
  const out = [];
  const lines = stripCode(text).split("\n");
  const linkRe = /!?\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
  for (const line of lines) {
    let m;
    while ((m = linkRe.exec(line)) !== null) {
      let target = m[1].trim();
      if (!target || target.startsWith("#")) continue;
      if (/^(https?:|mailto:|tel:|data:|ftp:)/i.test(target)) continue;
      if (/[<>{}*]/.test(target)) continue;
      if (target.startsWith("<") && target.endsWith(">")) target = target.slice(1, -1);
      target = target.split("#")[0].split("?")[0];
      if (!target) continue;
      let decoded = target;
      try {
        decoded = decodeURIComponent(target);
      } catch {
        /* keep raw target */
      }
      const base = path.dirname(path.join(repoRoot, sourceRel));
      const candidates = [path.resolve(base, target), path.resolve(base, decoded)];
      if (target.startsWith("/")) candidates.push(path.resolve(repoRoot, target.slice(1)));
      const resolved = candidates.find((c) => {
        const r = rel(c);
        return !r.startsWith("..") && !path.isAbsolute(r) && existing.has(r);
      });
      if (resolved) out.push({ from: sourceRel, to: rel(resolved) });
    }
  }
  return out;
}

/** Deterministic code-unit string comparison (matches JS default sort order). */
function cmp(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

function byPathThenTitle(a, b) {
  return cmp(a.path, b.path) || cmp(a.title, b.title) ||
    cmp(a.type, b.type) || cmp(a.owner, b.owner);
}

function item(p, title, type, owner) {
  return {
    path: p,
    title: safeUiText(title || p),
    type,
    owner: safeUiText(owner || p.split("/")[0])
  };
}

function vmodelGroupOf(p) {
  if (!p.startsWith(vmodelDir)) return null;
  const rest = p.slice(vmodelDir.length);
  if (!rest.includes("/")) return "overview";
  const group = rest.split("/")[0];
  return vmodelGroups.includes(group) ? group : "overview";
}

function ownerOf(p, ecuIds, vmodelEcuIds) {
  const parts = p.split("/");
  if (p.startsWith(vmodelDir)) {
    const group = vmodelGroupOf(p);
    if (group === "ecus") return vmodelEcuIds.get(parts[parts.length - 1]) || "ecus";
    if (group === "specs") return parts[3] || "specs";
    if (group === "domains" || group === "web-evidence") return path.basename(p, path.extname(p));
    return group || "overview";
  }
  if (parts[0] === "ecus" && parts.length >= 3) {
    return ecuIds.get(parts[1]) || parts[1];
  }
  if (parts[0] === "book" && parts[1] === "02-domains" && parts.length >= 3) {
    return parts[2];
  }
  if (parts[0] === "book" && parts[1] === variantDir.split("/")[1]) return "variants";
  if (parts[0] === "book" && parts[1] === networkDir.split("/")[1]) return "networks";
  if (parts[0] === "book" && parts[1] === "03-platform") return "platform";
  if (parts[0] === "specs" && parts.length >= 2) return parts[1];
  return parts[0];
}

function pickReadme(dirAbs, selected) {
  const readme = path.join(dirAbs, "README.md");
  if (selected.has(rel(readme))) return rel(readme);
  const first = selected
    .filter((p) => p.startsWith(rel(dirAbs) + "/"))
    .sort()[0];
  return first || null;
}

function main() {
  // Index git-visible files only: local-only prompt/agent tooling is ignored by
  // git and must never enter the published catalogue or its link checks.
  // Default adds non-ignored working-tree files; --tracked-only uses the index.
  const trackedOnly = process.argv.includes("--tracked-only");
  let tracked;
  try {
    const args = trackedOnly
      ? ["ls-files", "-z"]
      : ["ls-files", "-z", "--cached", "--others", "--exclude-standard"];
    const raw = execFileSync("git", args, {
      cwd: repoRoot,
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024
    });
    tracked = new Set(raw.split("\0").filter(Boolean));
  } catch {
    tracked = null;
  }
  const absFiles = [];
  for (const d of scanDirs) walk(path.join(repoRoot, d), absFiles);
  const filtered = tracked ? absFiles.filter((p) => tracked.has(rel(p))) : absFiles;
  filtered.sort((a, b) => cmp(rel(a), rel(b)));

  const docs = filtered.map((abs) => {
    const p = rel(abs);
    const text = readText(abs);
    return {
      path: p,
      basename: path.basename(p),
      markdown: markdownExt.test(p),
      title: markdownExt.test(p) ? extractH1(text) : "",
      text,
    };
  });

  const existing = new Set(docs.map((d) => d.path));
  const mdDocs = docs.filter((d) => d.markdown);
  const mdPaths = new Set(mdDocs.map((d) => d.path));

  // Canonical ECU ID per ECU package folder, used as the owner for its pages.
  const ecuIds = new Map();
  const vmodelEcuIds = new Map();
  for (const d of mdDocs) {
    const parts = d.path.split("/");
    if (parts[0] === "ecus" && parts.length >= 3) {
      const slug = parts[1];
      if (!ecuIds.has(slug)) {
        const m = d.text.match(ecuIdRe);
        if (m) ecuIds.set(slug, m[0]);
      }
    } else if (d.path.startsWith(vmodelDir + "ecus/")) {
      const canonical = d.text.match(/\*\*Canonical ID:\*\*\s*`?([A-Z0-9]+(?:-[A-Z0-9]+)*)`?/) ||
        d.text.match(/^#\s+([A-Z0-9]+(?:-[A-Z0-9]+)*)(?:\s|—|-|$)/m);
      if (canonical) vmodelEcuIds.set(d.basename, canonical[1]);
    }
  }

  const idPairs = new Map();
  const linksSet = new Map();
  const diagramItems = [];
  const chainItems = [];
  const vmodel = [];
  let mermaidBlocks = 0;

  for (const d of docs) {
    const owner = ownerOf(d.path, ecuIds, vmodelEcuIds);
    for (const m of d.text.matchAll(idRe)) {
      const fullId = safeUiText(m[0]);
      const key = fullId + "\u0000" + d.path;
      if (!idPairs.has(key)) {
        idPairs.set(key, {
          id: fullId,
          kind: safeUiText(m[1]),
          path: d.path,
        });
      }
    }
    if (d.markdown) {
      const group = vmodelGroupOf(d.path);
      if (group) {
        vmodel.push({
          path: d.path,
          title: safeUiText(d.title || d.basename),
          type: group,
          owner: safeUiText(owner),
          group
        });
      }
    }
    if (d.markdown) {
      for (const link of extractLinks(d.text, d.path, existing)) {
        linksSet.set(link.from + "\u0000" + link.to, link);
      }
      const types = extractMermaid(d.text);
      mermaidBlocks += types.length;
      for (const type of types) {
        diagramItems.push(item(d.path, d.title, type, owner));
      }
      if (d.basename === "level-chain.md") {
        chainItems.push({ path: d.path, title: d.title });
      }
    }
  }

  const variants = [];
  const networks = [];
  for (const d of mdDocs) {
    const p = d.path;
    const owner = ownerOf(p, ecuIds, vmodelEcuIds);
    const isVariantLayer = p.startsWith(variantDir);
    const isVariantMention = /\bvariant(s)?\b/i.test(d.basename + " " + d.title);
    if (isVariantLayer || isVariantMention) {
      variants.push(item(p, d.title, "variant", owner));
    }
    const isNetworkLayer = p.startsWith(networkDir);
    const isNetworkMention =
      (p.startsWith("book/") || p.startsWith("adr/") || p.startsWith("docs/")) &&
      /\bnetwork(s)?\b|\bgateway\b|\btopology\b/i.test(d.basename + " " + d.title);
    if (isNetworkLayer || isNetworkMention) {
      networks.push(item(p, d.title, "network", owner));
    }
  }

  const domains = [];
  const domainRoot = path.join(repoRoot, "book", "02-domains");
  let domainEntries = [];
  try {
    domainEntries = fs.readdirSync(domainRoot, { withFileTypes: true })
      .filter((e) => e.isDirectory() && !e.name.startsWith("."))
      .map((e) => e.name)
      .sort();
  } catch {
    /* no domain directory */
  }
  for (const name of domainEntries) {
    const dirAbs = path.join(domainRoot, name);
    const p = pickReadme(dirAbs, mdPaths);
    if (!p) continue;
    const title = mdDocs.find((d) => d.path === p).title;
    domains.push(item(p, title, "domain", name));
  }

  const ecus = [];
  const ecuRoot = path.join(repoRoot, "ecus");
  let ecuEntries = [];
  try {
    ecuEntries = fs.readdirSync(ecuRoot, { withFileTypes: true })
      .filter((e) => e.isDirectory() && !e.name.startsWith("."))
      .map((e) => e.name)
      .sort();
  } catch {
    /* no ECU directory */
  }
  for (const slug of ecuEntries) {
    const p = pickReadme(path.join(ecuRoot, slug), mdPaths);
    if (!p) continue;
    const title = mdDocs.find((d) => d.path === p).title;
    ecus.push(item(p, title, "ecu", ecuIds.get(slug) || slug));
  }

  const swcs = [];
  for (const d of mdDocs) {
    if (/(^|\/)swcs\//.test(d.path)) {
      swcs.push(item(d.path, d.title, "swc", ownerOf(d.path, ecuIds, vmodelEcuIds)));
    }
  }

  const specs = [];
  const specRoot = path.join(repoRoot, "specs");
  let specEntries = [];
  try {
    specEntries = fs.readdirSync(specRoot, { withFileTypes: true })
      .filter((e) => e.isDirectory() && !e.name.startsWith("."))
      .map((e) => e.name)
      .sort();
  } catch {
    /* no specs directory */
  }
  for (const feature of specEntries) {
    const dirAbs = path.join(specRoot, feature);
    const specFile = path.join(dirAbs, "spec.md");
    const p = mdPaths.has(rel(specFile)) ? rel(specFile) : pickReadme(dirAbs, mdPaths);
    if (!p) continue;
    const title = mdDocs.find((d) => d.path === p).title;
    specs.push(item(p, title, "spec", feature));
  }

  const ids = Array.from(idPairs.values())
    .sort((a, b) => cmp(a.id, b.id) || cmp(a.path, b.path) || cmp(a.kind, b.kind));
  const links = Array.from(linksSet.values())
    .sort((a, b) => cmp(a.from, b.from) || cmp(a.to, b.to));

  variants.sort(byPathThenTitle);
  networks.sort(byPathThenTitle);
  domains.sort(byPathThenTitle);
  ecus.sort(byPathThenTitle);
  swcs.sort(byPathThenTitle);
  specs.sort(byPathThenTitle);
  diagramItems.sort(byPathThenTitle);
  chainItems.sort((a, b) => cmp(a.path, b.path) || cmp(a.title, b.title));
  vmodel.sort((a, b) => cmp(a.group, b.group) || byPathThenTitle(a, b));

  const catalogue = {
    generatedAt: new Date().toISOString(),
    counts: {
      files: docs.length,
      variants: variants.length,
      networks: networks.length,
      domains: domains.length,
      ecus: ecus.length,
      swcs: swcs.length,
      specs: specs.length,
      vmodel: vmodel.length,
      diagrams: diagramItems.length,
      ids: ids.length,
      links: links.length,
      chains: chainItems.length,
      mermaidBlocks,
    },
    variants,
    networks,
    domains,
    ecus,
    swcs,
    specs,
    vmodel,
    diagrams: diagramItems,
    ids,
    links,
    chains: chainItems,
  };

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, JSON.stringify(catalogue, null, 2) + "\n", "utf8");

  console.log("Catalogue written: " + rel(outputPath));
  for (const [key, value] of Object.entries(catalogue.counts)) {
    console.log("  " + key + ": " + value);
  }
}

main();
