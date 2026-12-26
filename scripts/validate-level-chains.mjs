// Validates level-chain documents against docs/REQUIREMENT_DECOMPOSITION_STANDARD.md
// Usage: node scripts/validate-level-chains.mjs [--quiet]
import fs from 'node:fs';
import path from 'node:path';

const quiet = process.argv.includes('--quiet');
const root = process.cwd();

const GROUPS = [
  'Domain Requirements (DOM)',
  'Functional and Algorithmic Requirements (FR / ALG)',
  'Non-Functional Requirements (NFR)',
  'Interface Requirements (IF)',
  'Safety Requirements (ISO 26262)',
  'Hardware Requirements (HWE)',
  'System-Level Requirements (SYS.1 / SYS.2 / SYS.3)',
  'Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)',
  'Security Requirements (ISO/SAE 21434)',
];

const CHAINS = {
  'Functional / Algorithmic Chain': ['SYS.1', 'SYS.2', 'SWE.1', 'SWE.3', 'SWE.4'],
  'Safety Chain (ISO 26262)': ['SYS.1', 'SYS.2', 'SWE.1', 'SWE.3', 'SWE.4'],
  'Non-Functional / Interface Chain': ['SYS.1', 'SYS.2', 'SWE.1', 'SWE.3', 'SWE.4'],
  'Hardware and Domain Chain': ['DOM', 'SYS.1', 'SYS.2', 'HWE.1', 'HWE.2', 'HWE.3'],
};

const VIEWS = [
  'Vehicle-to-Stack Context Diagram',
  'System Architecture Diagram',
  'Functional and Algorithmic Flow Diagram',
  'Interaction Sequence Diagram',
  'SWC and Software Architecture Diagram',
  'State Flow and State Machine',
  'Module Design and Code-Level Design',
];

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (e.name.endsWith('.md')) out.push(p);
  }
  return out;
}

function collectFiles() {
  const files = new Set();
  for (const f of walk('book/02-domains/body/09-level-chains')) files.add(f);
  for (const f of walk('book/05-scenarios/chains')) files.add(f);
  for (const dir of ['book/01b-vehicle-variants', 'book/01c-sdv-zonal-architecture', 'book/01d-domain-ecu-vmodel/specs', 'book/02-domains', 'book/03-platform', 'book/03b-networks', 'ecus', 'specs']) {
    if (!fs.existsSync(dir)) continue;
    const rootCandidate = path.join(dir, 'level-chain.md');
    if (fs.existsSync(rootCandidate)) files.add(rootCandidate);
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (!e.isDirectory()) continue;
      const candidate = path.join(dir, e.name, 'level-chain.md');
      if (fs.existsSync(candidate)) files.add(candidate);
    }
  }
  return [...files].sort();
}

function sections(text, level = '##') {
  const re = new RegExp(`^${level} (.+)$`, 'gm');
  const found = [];
  let m;
  while ((m = re.exec(text))) found.push({ title: m[1].trim(), start: m.index });
  return found.map((s, i) => ({
    title: s.title,
    body: text.slice(s.start, i + 1 < found.length ? found[i + 1].start : text.length),
  }));
}

function tableRows(body) {
  return body.split('\n').filter((l) => l.trim().startsWith('|') && !/^\|[\s:|-]+\|?$/.test(l.trim()));
}

const files = collectFiles();
let errors = 0;
let totalReqRows = 0;
let totalChainRows = 0;
let totalMermaid = 0;

for (const file of files) {
  const text = fs.readFileSync(path.join(root, file), 'utf8').replace(/^\uFEFF/, '');
  const h2 = sections(text, '##');
  const h3 = sections(text, '###');
  const errs = [];
  const h2Titles = h2.map((s) => s.title);

  for (const g of GROUPS) {
    const s = h2.find((x) => x.title === g);
    if (!s) { errs.push(`missing group "## ${g}"`); continue; }
    const rows = tableRows(s.body);
    if (rows.length < 3) errs.push(`group "${g}" has <1 data row`);
    else {
      const cols = rows[0].split('|').length - 2;
      if (cols < 8) errs.push(`group "${g}" header has ${cols} columns (expected >=8)`);
      totalReqRows += Math.max(0, rows.length - 2);
    }
  }

  for (const [chain, levels] of Object.entries(CHAINS)) {
    const s = h3.find((x) => x.title === chain);
    if (!s) { errs.push(`missing chain "### ${chain}"`); continue; }
    const rows = tableRows(s.body).slice(2);
    const present = new Set(rows.map((r) => (r.match(/^\|\s*([A-Z0-9.]+)\s*\|/) || [])[1]));
    for (const lv of levels) {
      if (!present.has(lv)) errs.push(`chain "${chain}" missing level ${lv}`);
    }
    totalChainRows += rows.length;
  }

  for (const v of VIEWS) {
    const s = h2.find((x) => x.title === v);
    if (!s) { errs.push(`missing view "## ${v}"`); continue; }
    const mermaid = (s.body.match(/```mermaid\b/g) || []).length;
    const code = (s.body.match(/```(?:c|cpp|pseudocode)\b/g) || []).length;
    if (v === 'Module Design and Code-Level Design') {
      if (code < 1) errs.push(`view "${v}" missing C/pseudocode SWE.4 snippet`);
    } else if (mermaid < 1) {
      errs.push(`view "${v}" missing Mermaid diagram`);
    }
    totalMermaid += mermaid;
  }

  if (!h2Titles.includes('Reality Cross-Check')) errs.push('missing "## Reality Cross-Check"');
  if (!h2Titles.includes('References')) errs.push('missing "## References"');

  if (errs.length) {
    errors += errs.length;
    console.log(`FAIL ${file}`);
    for (const e of errs) console.log(`  - ${e}`);
  } else if (!quiet) {
    console.log(`PASS ${file}`);
  }
}

console.log(`Level-chain validation: ${files.length} files, ${totalReqRows} requirement rows, ${totalChainRows} chain rows, ${totalMermaid} Mermaid blocks, ${errors} errors`);
process.exit(errors ? 1 : 0);
