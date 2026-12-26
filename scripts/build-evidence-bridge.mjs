#!/usr/bin/env node
/**
 * build-evidence-bridge.mjs - deterministic bridge between the frozen research
 * evidence corpus (research/) and the living engineering handbook.
 *
 * Generates the managed region inside
 *   book/00-front-matter/research-evidence-bridge.md
 *
 * Checks:
 *   1. Every (W|G|NG)n-NNN research ID cited in published Markdown exists in
 *      research/KNOWLEDGE_INDEX.md.
 *   2. The generated managed region is up to date (use --check in CI).
 *
 * Usage:
 *   node scripts/build-evidence-bridge.mjs          # regenerate managed region
 *   node scripts/build-evidence-bridge.mjs --check  # verify without writing
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, "..");
const rel = (p) => path.relative(repoRoot, p).replace(/\\/g, "/");
const checkOnly = process.argv.includes("--check");

const BEGIN = "<!-- BEGIN GENERATED BRIDGE -->";
const END = "<!-- END GENERATED BRIDGE -->";
const BRIDGE_FILE = path.join(repoRoot, "book/00-front-matter/research-evidence-bridge.md");
const RESEARCH_DIR = path.join(repoRoot, "research");
const INDEX_FILE = path.join(repoRoot, "research/KNOWLEDGE_INDEX.md");

// Canonical research record ID shape (W1-001, G5-032, NG7-015).
// Excludes living handbook body-element codes such as B1E50 / B0A10 and
// living problem-pattern codes such as PP-BODY-001.
const RESEARCH_ID = /\b((?:W|G|NG)\d+-\d{3})\b/g;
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

const published = [];
for (const d of scanDirs) walk(path.join(repoRoot, d), published);
for (const f of extraFiles) {
  const p = path.join(repoRoot, f);
  if (fs.existsSync(p)) published.push(p);
}
published.sort();

// Canonical registry: every research ID appearing anywhere under research/
// (KNOWLEDGE_INDEX.md plus standalone workstream files and matrices).
const researchFiles = [];
walk(RESEARCH_DIR, researchFiles);
const indexed = new Set();
for (const file of researchFiles) {
  const text = fs.readFileSync(file, "utf8");
  for (const m of text.matchAll(RESEARCH_ID)) indexed.add(m[1]);
}

const citations = new Map(); // research ID -> Set of published relative paths
const unknown = new Map(); // unknown ID -> Set of published relative paths
const fileCitations = new Map(); // published file -> Set of research IDs
const stats = new Map(); // stream -> { indexed, cited }

for (const id of indexed) {
  const stream = id.split("-")[0];
  if (!stats.has(stream)) stats.set(stream, { indexed: 0, cited: 0 });
  stats.get(stream).indexed++;
}

for (const file of published) {
  const r = rel(file);
  if (r === "book/00-front-matter/research-evidence-bridge.md") continue;
  const text = fs.readFileSync(file, "utf8");
  const ids = new Set([...text.matchAll(RESEARCH_ID)].map((m) => m[1]));
  if (!ids.size) continue;
  fileCitations.set(r, ids);
  for (const id of ids) {
    const map = indexed.has(id) ? citations : unknown;
    if (!map.has(id)) map.set(id, new Set());
    map.get(id).add(r);
    if (indexed.has(id)) {
      const stream = id.split("-")[0];
      if (!stats.has(stream)) stats.set(stream, { indexed: 0, cited: 0 });
      stats.get(stream).cited++;
    }
  }
}

const errors = [];
for (const [id, sources] of [...unknown].sort()) {
  errors.push(`Unknown research ID ${id} cited in: ${[...sources].sort().join(", ")}`);
}

const entryPoints = [
  ["Domain / EE architecture", "book/01-vehicle-ee-architecture/README.md"],
  ["Body function engineering", "book/02-domains/body/README.md"],
  ["Vehicle variants", "book/01b-vehicle-variants/README.md"],
  ["SDV zonal ECU architecture", "book/01c-sdv-zonal-architecture/README.md"],
  ["Domain + ECU V-Model derivation", "book/01d-domain-ecu-vmodel/README.md"],
  ["Network topologies", "book/03b-networks/README.md"],
  ["Requirements & level chains", "book/04-requirements/README.md"],
  ["Design & level-chain index", "book/06-design/level-chain-index.md"],
  ["Problem patterns", "book/07-problem-patterns/README.md"],
  ["ECU / SWC catalogue", "ecus/README.md"],
  ["Flagship V-Model specs", "specs/README.md"],
  ["Visual explorer", "ui/README.md"],
];

const linkTo = (fromFile, target) => {
  const fromDir = path.posix.dirname(fromFile);
  let p = path.posix.relative(fromDir, target);
  if (!p.startsWith(".")) p = "./" + p;
  return p;
};

function buildRegion() {
  const lines = [];
  lines.push(BEGIN);
  lines.push("");
  lines.push(`**Generated by** \`scripts/build-evidence-bridge.mjs\` on 2026-12-27 — do not edit by hand.`);
  lines.push("");
  lines.push(`- Canonical research IDs registered under \`research/\` (see \`research/KNOWLEDGE_INDEX.md\`): **${indexed.size}**`);
  lines.push(`- Distinct research IDs cited by the living handbook: **${citations.size}**`);
  lines.push(`- Unknown research ID citations: **${unknown.size}**`);
  lines.push(`- Living Markdown files citing research IDs: **${fileCitations.size}**`);
  lines.push("");
  lines.push("### 1. Workstream bridge");
  lines.push("");
  lines.push("| Research stream | Indexed IDs | Cited IDs | Living handbook entry point |");
  lines.push("|---|---:|---:|---|");
  const streamTarget = {
    W1: ["book/04-requirements/README.md", "docs/REQUIREMENT_DECOMPOSITION_STANDARD.md"],
    W2: ["book/03-platform/middleware/README.md", "book/01d-domain-ecu-vmodel/domains/07-zonal-gateways-and-hpc.md"],
    W3: ["book/05-scenarios/README.md", "book/06-design/level-chain-index.md"],
    W4: ["book/08-standards/README.md", "docs/BOOK_STRATEGY_AND_IMPROVEMENT_PLAN.md"],
    W5: ["docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md", "docs/AGENT_BRIEF_ECU_VCYCLE_COMPLETION.md"],
    W6: ["book/01d-domain-ecu-vmodel/specs/102-sdv-ota-rollback-campaign/specification.md", "book/03-platform/ota/README.md"],
    W7: ["book/01d-domain-ecu-vmodel/domains/02-chassis-braking-dynamics.md", "book/01d-domain-ecu-vmodel/audits/vehicle-level-failure-point-audit.md"],
    G1: ["book/01d-domain-ecu-vmodel/soc-and-compute-platforms.md", "docs/SDV_SUPPLY_CHAIN_RESPONSIBILITY_MATRIX.md"],
    G2: ["book/02-domains/body/README.md", "book/01d-domain-ecu-vmodel/domains/04-body-comfort-lighting.md"],
    G3: ["book/03b-networks/README.md", "book/01d-domain-ecu-vmodel/domains/07-zonal-gateways-and-hpc.md"],
    G4: ["book/01d-domain-ecu-vmodel/domains/06-energy-charging-thermal.md", "book/01d-domain-ecu-vmodel/specs/101-hv-battery-thermal-safety/specification.md"],
    G5: ["book/02-domains/body/README.md", "book/01d-domain-ecu-vmodel/ecus/COVERAGE_MANIFEST.md"],
    G8: ["book/01d-domain-ecu-vmodel/soc-and-compute-platforms.md", "book/01c-sdv-zonal-architecture/ecu-master-catalogue.md"],
    NG1: ["book/01c-sdv-zonal-architecture/README.md", "docs/SDV_ZONAL_ECU_RESEARCH_SCOPE.md"],
    NG2: ["book/01d-domain-ecu-vmodel/README.md", "docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md"],
    NG3: ["book/01d-domain-ecu-vmodel/web-evidence/README.md", "book/03b-networks/topology-addenda-2026.md"],
    NG4: ["book/01d-domain-ecu-vmodel/domains/07-zonal-gateways-and-hpc.md", "book/01d-domain-ecu-vmodel/specs/102-sdv-ota-rollback-campaign/specification.md"],
    NG5: ["book/01d-domain-ecu-vmodel/domains/03-adas-autonomous-driving.md", "book/01d-domain-ecu-vmodel/specs/103-adas-fail-operational-mrm/specification.md"],
    NG6: ["book/01d-domain-ecu-vmodel/domains/01-powertrain-propulsion.md", "book/01d-domain-ecu-vmodel/domains/06-energy-charging-thermal.md"],
    NG7: ["book/01c-sdv-zonal-architecture/README.md", "docs/SDV_SUPPLY_CHAIN_RESPONSIBILITY_MATRIX.md"],
  };
  for (const stream of [...stats.keys()].sort()) {
    const targets = (streamTarget[stream] || ["book/00-front-matter/README.md"])
      .filter((t) => fs.existsSync(path.join(repoRoot, t)))
      .map((t) => `[${t}](${linkTo("book/00-front-matter/research-evidence-bridge.md", t)})`)
      .join(", ");
    lines.push(`| ${stream} | ${stats.get(stream).indexed} | ${stats.get(stream).cited} | ${targets || "—"} |`);
  }
  lines.push("");
  lines.push("### 2. Cited research IDs (evidence -> design)");
  lines.push("");
  if (!citations.size) {
    lines.push("_No canonical research IDs are cited yet._");
  } else {
    lines.push("| Research ID | Living handbook citation(s) |");
    lines.push("|---|---|");
    for (const [id, sources] of [...citations].sort()) {
      const src = [...sources].sort().map((s) => `[${s}](${linkTo("book/00-front-matter/research-evidence-bridge.md", s)})`).join("<br>");
      lines.push(`| \`${id}\` | ${src} |`);
    }
  }
  lines.push("");
  lines.push("### 3. Living entry points with no direct research-ID citation yet");
  lines.push("");
  lines.push("| Living layer | Entry point | Direct citations |");
  lines.push("|---|---|---:|");
  const allCitedFiles = new Set([...fileCitations.keys()]);
  for (const [label, target] of entryPoints) {
    if (!fs.existsSync(path.join(repoRoot, target))) continue;
    const subtreePrefix = target.replace(/\/[^/]+$/, "/");
    const n = [...allCitedFiles].filter((f) => f === target || f.startsWith(subtreePrefix)).length;
    lines.push(`| ${label} | [${target}](${linkTo("book/00-front-matter/research-evidence-bridge.md", target)}) | ${n} |`);
  }
  lines.push("");
  lines.push("<!-- END GENERATED BRIDGE -->");
  return lines.join("\n");
}

if (errors.length) {
  for (const e of errors) console.error("ERROR:", e);
  console.error(`\nEvidence bridge: ${errors.length} unknown research ID citation(s).`);
  process.exit(1);
}

const region = buildRegion();
if (!fs.existsSync(BRIDGE_FILE)) {
  console.error(`Missing ${rel(BRIDGE_FILE)}`);
  process.exit(1);
}
const current = fs.readFileSync(BRIDGE_FILE, "utf8");
const start = current.indexOf(BEGIN);
const end = current.indexOf(END);
if (start < 0 || end < 0 || end < start) {
  console.error(`Missing managed region markers in ${rel(BRIDGE_FILE)}`);
  process.exit(1);
}
const next = current.slice(0, start) + region + current.slice(end + END.length);
if (next !== current) {
  if (checkOnly) {
    console.error(`Evidence bridge is stale: run node scripts/build-evidence-bridge.mjs`);
    process.exit(1);
  }
  fs.writeFileSync(BRIDGE_FILE, next, "utf8");
}
console.log(`Evidence bridge: ${indexed.size} indexed research IDs, ${citations.size} cited, ${fileCitations.size} living files, 0 unknown citations (${checkOnly ? "check" : "generated"}).`);
