#!/usr/bin/env node
// Materializes lighting-driver-style ECU packages under ecus/ from 01d dossiers.
// Default: only missing canonical IDs (no overwrite of existing rich packages).
// Usage: node scripts/materialize-ecu-packages.mjs [--all] [--force] [--ids ECU-PT-TCM,ECU-CH-ABS]
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const force = args.includes('--force');
const all = args.includes('--all');
const idsArgIdx = args.indexOf('--ids');
const onlyIds = idsArgIdx >= 0 ? new Set(args[idsArgIdx + 1].split(',').map(s=>s.trim().toUpperCase()).filter(Boolean)) : null;

const dossiersDir = path.join('book','01d-domain-ecu-vmodel','ecus');
const ecusDir = 'ecus';

function read(p){ return fs.readFileSync(p,'utf8').replace(/^\uFEFF/,''); }
function write(p,c){ fs.mkdirSync(path.dirname(p),{recursive:true}); fs.writeFileSync(p,c,'utf8'); }
function existsNonEmptyDir(p){ return fs.existsSync(p) && fs.statSync(p).isDirectory() && fs.readdirSync(p).length>0; }

function extractSection(src, headingRe){
  const m = src.match(headingRe);
  if(!m) return null;
  const start = m.index;
  const rest = src.slice(start + m[0].length);
  // next same-level heading
  const level = (m[0].match(/^#+/)||['##'])[0];
  const next = rest.match(new RegExp(`\n${level} `));
  const end = next ? (start + m[0].length + next.index) : src.length;
  return src.slice(start,end).trim() + '\n';
}

function extractSwcBlocks(src){
  // split by SWC headings like ## 4. SWC-... or ### SWC-...
  const blocks = [];
  const re = /(^#{2,4}\s+.*\b(SWC-[A-Z0-9-]+)\b.*$)/gm;
  let matches=[]; let m;
  while((m=re.exec(src))) matches.push({idx:m.index, heading:m[0], id:m[2]});
  for(let i=0;i<matches.length;i++){
    const start=matches[i].idx;
    const end=i+1<matches.length?matches[i+1].idx:src.length;
    blocks.push({id:matches[i].id, content:src.slice(start,end).trim()+'\n'});
  }
  return blocks;
}

const existingPkgIds = new Set();
// map existing package README ECU IDs
for(const d of fs.existsSync(ecusDir)?fs.readdirSync(ecusDir):[]){
  const rp=path.join(ecusDir,d,'README.md');
  if(!fs.existsSync(rp)) continue;
  const t=read(rp);
  const mm=t.match(/\*\*ECU ID:\*\*\s*`?([A-Z0-9-]+)/);
  if(mm) existingPkgIds.add(mm[1].trim());
}
// also treat existing directory names as reserved
const existingDirs = new Set(fs.existsSync(ecusDir)?fs.readdirSync(ecusDir).filter(d=>fs.statSync(path.join(ecusDir,d)).isDirectory()):[]);

const files = fs.readdirSync(dossiersDir).filter(f=>f.endsWith('.md') && !['README.md','COVERAGE_MANIFEST.md'].includes(f)).sort();
let made=0, skipped=0;
for(const f of files){
  const src=read(path.join(dossiersDir,f));
  const idMatch = src.match(/\*\*Canonical ID:\*\*\s*`([^`]+)`/) || src.match(/^#\s+([A-Z][A-Z0-9]+-[A-Z0-9-]+)/m);
  const canonicalId = idMatch ? idMatch[1].trim() : f.replace('.md','').toUpperCase();
  if(onlyIds && !onlyIds.has(canonicalId.toUpperCase())) continue;
  const slug = canonicalId.toLowerCase();
  const outDir = path.join(ecusDir, slug);
  // skip if rich package exists for same canonical id in different folder
  if(!all && existingPkgIds.has(canonicalId) && !existingDirs.has(slug)) { skipped++; continue; }
  // skip if target dir exists and looks rich unless force
  if(!force && existingDirs.has(slug) && existsNonEmptyDir(outDir) && fs.existsSync(path.join(outDir,'architecture.md')) && fs.existsSync(path.join(outDir,'swcs'))) { skipped++; continue; }
  // do not overwrite the 12 legacy rich packages by name
  if(!force && ['bcm','door-module','lighting-driver','headlamp-driver','hvac-panel','latch-window-driver','rain-light-sensor','seat-module','vehicle-control-unit','zone-controller','adas-domain-controller','cockpit-domain-controller'].includes(slug)) { skipped++; continue; }

  fs.mkdirSync(path.join(outDir,'swcs'),{recursive:true});
  const relDossier = path.relative(outDir, path.join(dossiersDir,f)).replace(/\\/g,'/');
  const banner = `> Canonical package generated from 01d dossier. Source of truth: [${f}](${relDossier}).\n\n`;
  // README
  write(path.join(outDir,'README.md'), `# ${canonicalId} ECU Package\n\n${banner}${src}\n`);
  // architecture
  const arch = extractSection(src, /^##\s+.*(Architecture|Block|SWC architecture|Software architecture|Internal).*$/mi) || `## Architecture\n\nSee [README.md](README.md) and source dossier [${f}](${relDossier}).\n`;
  write(path.join(outDir,'architecture.md'), `# ${canonicalId} Architecture\n\n${banner}${arch}`);
  // working concept
  const wc = extractSection(src, /^##\s+.*(Working concept|Behavior|Operation|Modes|State machine|Timing).*$/mi) || `## Working concept\n\nSee [README.md](README.md) and source dossier [${f}](${relDossier}).\n`;
  write(path.join(outDir,'working-concept.md'), `# ${canonicalId} Working Concept\n\n${banner}${wc}`);
  // requirements trace
  const req = extractSection(src, /^##\s+.*(Requirement|Trace|V-Cycle|Verification).*$/mi) || `## Requirements trace\n\nSee [README.md](README.md) and source dossier [${f}](${relDossier}).\n`;
  write(path.join(outDir,'requirements-trace.md'), `# ${canonicalId} Requirements Trace\n\n${banner}${req}`);
  // level chain
  const lc = extractSection(src, /^##\s+.*(Level chain|DOM\/SYS|V-cycle chain).*$/mi) || `## Level chain\n\nSee [README.md](README.md) and source dossier [${f}](${relDossier}).\n`;
  write(path.join(outDir,'level-chain.md'), `# ${canonicalId} Level Chain\n\n${banner}${lc}`);
  // swcs
  const swcBlocks = extractSwcBlocks(src);
  if(swcBlocks.length===0){
    // create placeholder from SWC IDs
    const ids=[...new Set((src.match(/\bSWC-[A-Z0-9][A-Z0-9-]*\b/g)||[]))];
    for(const id of ids) write(path.join(outDir,'swcs',`${id}.md`), `# ${id}\n\n**Parent ECU:** \`${canonicalId}\`  \n${banner}See [README.md](../README.md) for SWC details.\n`);
  } else {
    for(const b of swcBlocks) write(path.join(outDir,'swcs',`${b.id}.md`), `# ${b.id}\n\n**Parent ECU:** \`${canonicalId}\`  \n${banner}${b.content}`);
  }
  made++;
  console.log(`MADE ${canonicalId} -> ${outDir}`);
}
console.log(`done made=${made} skipped=${skipped}`);
