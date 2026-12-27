#!/usr/bin/env node
// Generates a lighting-driver-style ECU package skeleton from a 01d dossier.
// Usage: node scripts/generate-ecu-package-skeleton.mjs <canonical-id-or-dossier-file> [--out <dir>] [--force]
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const force = args.includes('--force');
const outIdx = args.indexOf('--out');
const outArg = outIdx >= 0 ? args[outIdx + 1] : null;
const target = args.find((a) => a !== '--force' && a !== '--out' && a !== outArg);
if (!target) {
  console.error('Usage: node scripts/generate-ecu-package-skeleton.mjs <canonical-id-or-dossier-file> [--out <dir>] [--force]');
  process.exit(2);
}

const dossiersDir = path.join('book', '01d-domain-ecu-vmodel', 'ecus');
function resolveDossier(t) {
  if (fs.existsSync(t) && fs.statSync(t).isFile()) return t;
  const byName = path.join(dossiersDir, t.toLowerCase().endsWith('.md') ? t.toLowerCase() : `${t.toLowerCase()}.md`);
  if (fs.existsSync(byName)) return byName;
  const files = fs.readdirSync(dossiersDir).filter((f) => f.endsWith('.md'));
  const needle = t.toUpperCase();
  for (const f of files) {
    const txt = fs.readFileSync(path.join(dossiersDir, f), 'utf8');
    if (txt.includes(`**Canonical ID:** \`${needle}\``) || txt.includes(`# ${needle}`)) return path.join(dossiersDir, f);
  }
  throw new Error(`Dossier not found for target: ${t}`);
}

const dossierPath = resolveDossier(target);
const src = fs.readFileSync(dossierPath, 'utf8').replace(/^\uFEFF/, '');
const idMatch = src.match(/\*\*Canonical ID:\*\*\s*`([^`]+)`/) || src.match(/^#\s+([A-Z][A-Z0-9-]+)/m);
const canonicalId = idMatch ? idMatch[1].trim() : path.basename(dossierPath, '.md').toUpperCase();
const slug = canonicalId.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const outDir = outArg || path.join('ecus', slug);
fs.mkdirSync(path.join(outDir, 'swcs'), { recursive: true });

const swcIds = [...new Set((src.match(/\bSWC-[A-Z0-9][A-Z0-9-]*\b/g) || []))].sort();
function writeIfMissing(file, content) {
  if (fs.existsSync(file) && !force) {
    console.log(`SKIP ${file} (exists; use --force to overwrite)`);
    return;
  }
  fs.writeFileSync(file, content, 'utf8');
  console.log(`WRITE ${file}`);
}

const relDossier = path.relative(outDir, dossierPath).replace(/\\/g, '/');
const header = `# ${canonicalId} ECU Package\n\n**Canonical ID:** \`${canonicalId}\`  \n**Status:** Generated skeleton from 01d dossier  \n**Authoritative detailed dossier:** [${path.basename(dossierPath)}](${relDossier})\n\n> This package follows the \`ecus/lighting-driver/\` structure. The 01d dossier remains the authoritative web-verified V-cycle source; split/expand sections here when program-specific implementation artifacts are needed.\n`;

writeIfMissing(path.join(outDir, 'README.md'), header + `\n## Role and scope\n\nSee authoritative dossier: [${path.basename(dossierPath)}](${relDossier}).\n\n## SWCs\n\n${swcIds.map((s) => `- [${s}](swcs/${s}.md)`).join('\n') || '- (no SWC IDs detected)'}\n`);
writeIfMissing(path.join(outDir, 'architecture.md'), header + `\n## Architecture\n\nDerived from authoritative dossier. Expand with block diagram, ports, scheduling, memory/config, and variants.\n\n## SWC inventory\n\n${swcIds.map((s) => `- ${s}`).join('\n') || '- (none detected)'}\n`);
writeIfMissing(path.join(outDir, 'working-concept.md'), header + `\n## Working concept\n\nDerived from authoritative dossier. Expand with modes, timing, diagnostics, degradation, and calibration behavior.\n`);
writeIfMissing(path.join(outDir, 'requirements-trace.md'), header + `\n## Requirements trace\n\nDerived from authoritative dossier. Expand with REQ/SYS/SWE/ATP/STP/ITP/UTP rows for this ECU package.\n`);
writeIfMissing(path.join(outDir, 'level-chain.md'), header + `\n## Level chain\n\nSee authoritative dossier for the full DOM/SYS.1/SYS.2/HWE/SWE.1–SWE.4 chain and Mermaid views.\n`);

for (const swc of swcIds) {
  writeIfMissing(path.join(outDir, 'swcs', `${swc}.md`), `# ${swc}\n\n**Parent ECU:** \`${canonicalId}\`  \n**Authoritative dossier:** [${path.basename(dossierPath)}](../${relDossier})\n\n## Purpose\n\n(Expand from dossier SWC section.)\n\n## Ports and interfaces\n\n(Expand.)\n\n## Behavior / diagnostics / calibration\n\n(Expand.)\n`);
}

console.log(`Done. ECU=${canonicalId} dossier=${dossierPath} swcs=${swcIds.length} out=${outDir}`);
