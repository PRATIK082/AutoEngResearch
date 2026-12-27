// Static visual explorer for the AutoEngResearch handbook.
// Reads ./data/catalogue.json and the owning Markdown pages; never writes data.

const CATALOGUE_URL = document.body.dataset.catalogue || './data/catalogue.json';
const VMODEL_DIR = 'book/01d-domain-ecu-vmodel/';
const VMODEL_GROUPS = ['overview', 'web-evidence', 'domains', 'ecus', 'specs', 'audits'];
const LAYERS = [
  { key: 'variant', label: 'Vehicle Variant', listId: 'variant-list', selectId: 'variant-select', plural: 'variants' },
  { key: 'domain', label: 'Domain', listId: 'domain-list', selectId: 'domain-select', plural: 'domains' },
  { key: 'ecu', label: 'ECU', listId: 'ecu-list', selectId: 'ecu-select', plural: 'ecus' },
  { key: 'use-case', label: 'Use Case / Spec', listId: 'use-case-list', selectId: 'use-case-select', plural: 'specs' },
  { key: 'network', label: 'Network', listId: 'network-list', selectId: 'network-select', plural: 'networks' },
  { key: 'vmodel', label: '01d V-Model', listId: 'vmodel-list', selectId: 'vmodel-select', plural: 'vmodel' }
];
const LAYER_PREFIXES = {
  variant: 'book/01b-vehicle-variants/',
  domain: 'book/02-domains/',
  ecu: 'ecus/',
  'use-case': 'specs/',
  network: 'book/03b-networks/',
  vmodel: VMODEL_DIR
};
// Longest-boundary prefix matching keeps SYS2 / SWE1 / G5 / W6 / S-01 distinct.
const ID_PREFIXES = [
  'StR', 'SYS1', 'SYS2', 'SYS3', 'SYS4', 'SWE1', 'SWE2', 'SWE3', 'SWE4',
  'REQ', 'SCN', 'UC', 'SWC', 'CH', 'ECU', 'IF', 'PP', 'VAR', 'NET', 'ADR',
  'ZCU', 'HPC', 'ATP', 'STP', 'ITP', 'UTP', 'HAZ', 'ARCH', 'MOD', 'DOM',
  'HWE', 'FR', 'NFR', 'SG', 'TSR', 'DTC', 'RES', 'USER', 'WEB',
  'NG1', 'NG2', 'NG3', 'NG4', 'NG5', 'NG6', 'NG7', 'NG8', 'NG9', 'NG10', 'NG11',
  'W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7', 'W8', 'W9', 'W10', 'W11',
  'G1', 'G2', 'G3', 'G4', 'G5', 'G6', 'G7', 'G8', 'G9', 'G10', 'G11',
  'SYS', 'SWE', 'S', 'G'
];
const MAX_IDS_PER_GROUP = 40;
const MAX_LINKS = 16;
const MAX_LIST_BUTTONS = 30;
const MAX_ID_SEARCH = 40;

const els = {};
const state = {
  catalogue: null,
  selection: null, // { layer, path, title, owner, key, group }
  diagramKey: null,
  currentGraph: '',
  query: '',
  trace: 'all',
  category: 'all',
  layer: 'all',
  vmodelGroup: 'all',
  renderToken: 0,
  markdownCache: new Map()
};

function getEl(id) {
  return document.getElementById(id);
}

function cacheElements() {
  for (const layer of LAYERS) {
    els[layer.key + 'List'] = getEl(layer.listId);
    els[layer.key + 'Select'] = getEl(layer.selectId);
  }
  els.searchInput = getEl('search-input');
  els.traceFilter = getEl('trace-filter');
  els.categoryFilter = getEl('category-filter');
  els.layerTabs = getEl('layer-tabs');
  els.vmodelTabs = getEl('vmodel-tabs');
  els.idSearchSection = getEl('id-search-section');
  els.idSearchList = getEl('id-search-list');
  els.diagramList = getEl('diagram-list');
  els.sidebarStatus = getEl('status') || getEl('sidebar-status');
  els.appStatus = getEl('app-status');
  els.diagramContext = getEl('diagram-context');
  els.diagramPanelTitle = getEl('diagram-panel-title') || getEl('diagram-title');
  els.diagramCaption = getEl('diagram-caption');
  els.diagramMeta = getEl('diagram-meta');
  els.diagramEmpty = getEl('diagram-empty');
  els.diagramSource = getEl('diagram-source');
  els.mermaidStatus = getEl('mermaid-status');
  els.mermaidContainer = getEl('mermaid-container');
  els.sourceLink = getEl('source-link');
  els.detailContent = getEl('detail-content');
  els.traceContent = getEl('trace-content');
  els.diagramPicker = ensureDiagramPicker();
}

function ensureDiagramPicker() {
  let picker = getEl('diagram-picker');
  if (picker) return picker;
  const caption = getEl('diagram-caption');
  const stage = getEl('diagram-stage');
  const parent = caption && caption.parentNode ? caption.parentNode : stage && stage.parentNode;
  if (!parent) return null;
  picker = document.createElement('div');
  picker.id = 'diagram-picker';
  picker.className = 'tag-list';
  picker.setAttribute('role', 'group');
  picker.setAttribute('aria-label', 'Diagram selection');
  picker.style.padding = '0.6rem 1.1rem';
  caption && caption.insertAdjacentElement('afterend', picker);
  return picker;
}

function clearNode(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
}

function makeEl(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

function makeLink(text, href, className, title) {
  const a = makeEl('a', className, text);
  a.href = href;
  if (title) a.title = title;
  a.rel = 'noopener';
  return a;
}

function repoHref(sourcePath) {
  return '../' + String(sourcePath || 'README.md').replace(/^\/+/, '').split('/').map(encodeURIComponent).join('/');
}

function explorer() {
  return window.AutoEngExplorer || null;
}

function setSourceLink(path, label) {
  const api = explorer();
  if (api && typeof api.setSourceLink === 'function') {
    api.setSourceLink(path, label);
    return;
  }
  const md = String(path || 'README.md').replace(/^\/+/, '');
  if (els.sourceLink) {
    els.sourceLink.href = repoHref(md);
    if (label) els.sourceLink.textContent = label;
  }
  const fallback = getEl('github-fallback-link');
  if (fallback) {
    const base = document.body.dataset.githubBase || 'https://github.com/PRATIK082/AutoEngResearch/blob/main/';
    fallback.href = base.replace(/\/?$/, '/') + md.split('/').map(encodeURIComponent).join('/');
  }
}

function showFallback(message) {
  const api = explorer();
  if (api && typeof api.showFallback === 'function') {
    api.showFallback(message);
    return;
  }
  const fallback = getEl('mermaid-fallback');
  if (fallback) fallback.hidden = false;
  if (message && els.mermaidStatus) {
    els.mermaidStatus.hidden = false;
    els.mermaidStatus.textContent = message;
  }
}

function renderSource(graph) {
  const api = explorer();
  if (api && typeof api.renderSource === 'function') {
    api.renderSource(graph);
    return;
  }
  if (els.diagramSource) {
    els.diagramSource.hidden = false;
    const code = els.diagramSource.querySelector('code');
    if (code) code.textContent = graph;
  }
  if (els.diagramEmpty) els.diagramEmpty.hidden = true;
}

// --- Catalogue normalization ----------------------------------------------

function asArray(value) {
  if (value === null || value === undefined) return [];
  if (Array.isArray(value)) return value;
  if (typeof value === 'object') {
    return Object.entries(value).map(([key, entry]) =>
      entry && typeof entry === 'object' ? Object.assign({ path: key }, entry) : { path: key, title: String(entry) }
    );
  }
  return [];
}

function entryPath(entry) {
  if (typeof entry === 'string') return entry;
  if (entry && typeof entry === 'object') {
    return String(entry.path || entry.source || entry.sourcePath || entry.file || '').replace(/^\.\//, '').replace(/^\/+/, '');
  }
  return '';
}

function entryTitle(entry) {
  if (typeof entry === 'string') return entry;
  if (entry && typeof entry === 'object') return String(entry.title || entry.name || entry.path || '');
  return '';
}

function entryOwner(entry) {
  if (entry && typeof entry === 'object') return String(entry.owner || '');
  return '';
}

function entryType(entry) {
  if (entry && typeof entry === 'object') return String(entry.type || '');
  return '';
}

function normalizeCatalogue(raw) {
  if (!raw || typeof raw !== 'object') throw new Error('Catalogue root must be a JSON object.');
  const rawLayers = {
    variant: raw.variants,
    domain: raw.domains,
    ecu: raw.ecus,
    'use-case': raw.specs || raw.useCases || raw['use-cases'],
    network: raw.networks,
    vmodel: raw.vmodel
  };
  const layers = {};
  for (const layer of LAYERS) {
    const seen = new Set();
    layers[layer.key] = asArray(rawLayers[layer.key]).map((entry) => {
      const item = {
        layer: layer.key,
        path: entryPath(entry),
        title: entryTitle(entry),
        owner: entryOwner(entry),
        type: entryType(entry) || layer.key,
        group: entry && typeof entry === 'object' && entry.group ? String(entry.group) : ''
      };
      item.key = `${layer.key}:${item.path}`;
      return item;
    }).filter((item) => {
      if (!item.path || seen.has(item.key)) return false;
      seen.add(item.key);
      return true;
    });
  }

  const ordinals = new Map();
  const diagrams = asArray(raw.diagrams).map((entry, index) => {
    const path = entryPath(entry);
    const ordinal = ordinals.get(path) || 0;
    ordinals.set(path, ordinal + 1);
    const type = entryType(entry) || 'mermaid';
    const title = entryTitle(entry) || path;
    const owner = entryOwner(entry);
    return {
      key: `${path}#${ordinal}`,
      path,
      ordinal,
      title,
      type,
      owner,
      index
    };
  }).filter((d) => d.path);

  const ids = asArray(raw.ids).map((entry) => ({
    id: typeof entry === 'string' ? entry : String(entry.id || ''),
    kind: entry && entry.kind ? String(entry.kind) : '',
    path: entryPath(entry)
  })).filter((x) => x.id && x.path);

  const links = asArray(raw.links).map((entry) => ({
    from: entryPath(entry.from || entry),
    to: entryPath(entry.to || '')
  })).filter((x) => x.from && x.to);

  const chains = asArray(raw.chains).map((entry) => ({
    path: entryPath(entry),
    title: entryTitle(entry)
  })).filter((x) => x.path);

  const swcs = asArray(raw.swcs).map((entry) => ({
    path: entryPath(entry),
    title: entryTitle(entry),
    owner: entryOwner(entry)
  })).filter((x) => x.path);

  if (diagrams.length === 0) throw new Error('Catalogue contains no diagram entries.');

  return {
    generatedAt: String(raw.generatedAt || raw.generated || ''),
    counts: raw.counts && typeof raw.counts === 'object' ? raw.counts : {},
    layers,
    diagrams,
    ids,
    links,
    chains,
    swcs,
    allPaths: new Set([
      ...diagrams.map((d) => d.path),
      ...ids.map((x) => x.path),
      ...chains.map((x) => x.path),
      ...swcs.map((x) => x.path),
      ...Object.values(layers).flat().map((x) => x.path)
    ])
  };
}

// --- Filtering and indexing -----------------------------------------------

function idsByPath() {
  if (state.catalogue._idsByPath) return state.catalogue._idsByPath;
  const map = new Map();
  for (const entry of state.catalogue.ids) {
    if (!map.has(entry.path)) map.set(entry.path, []);
    map.get(entry.path).push(entry.id);
  }
  state.catalogue._idsByPath = map;
  return map;
}

function scopePrefixFor(item) {
  const p = item.path;
  const parts = p.split('/');
  if (item.layer === 'domain') {
    const domain = item.owner || parts[2] || '';
    return domain ? `book/02-domains/${domain}/` : 'book/02-domains/';
  }
  if (item.layer === 'ecu') {
    const slug = parts[0] === 'ecus' && parts.length >= 2 ? parts[1] : item.owner;
    return slug ? `ecus/${slug}/` : 'ecus/';
  }
  if (item.layer === 'use-case') {
    const feature = parts[0] === 'specs' && parts.length >= 2 ? parts[1] : item.owner;
    return feature ? `specs/${feature}/` : 'specs/';
  }
  if (item.layer === 'variant' && p.startsWith('book/01b-vehicle-variants/')) {
    return 'book/01b-vehicle-variants/';
  }
  if (item.layer === 'network' && p.startsWith('book/03b-networks/')) {
    return 'book/03b-networks/';
  }
  if (item.layer === 'vmodel') {
    if (item.group === 'ecus') return VMODEL_DIR + 'ecus/';
    if (item.group === 'domains') return VMODEL_DIR + 'domains/';
    if (item.group === 'web-evidence') return VMODEL_DIR + 'web-evidence/';
    if (item.group === 'specs') {
      return p.startsWith(VMODEL_DIR + 'specs/') && parts.length >= 4
        ? parts.slice(0, 4).join('/') + '/'
        : VMODEL_DIR + 'specs/';
    }
    if (item.group === 'audits') return VMODEL_DIR + 'audits/';
    return VMODEL_DIR;
  }
  return parts.length > 1 ? parts.slice(0, -1).join('/') + '/' : p;
}

function scopePathsFor(item) {
  const prefix = scopePrefixFor(item);
  const scoped = new Set([item.path]);
  for (const path of state.catalogue.allPaths) {
    if (path.startsWith(prefix)) scoped.add(path);
  }
  // For ADRs, cross-cutting documents and 01d artefacts, add one-hop linked
  // documents so parent domain / web-evidence context stays reachable.
  const allowLinks = item.layer === 'vmodel' ||
    (!item.path.startsWith('book/') && !item.path.startsWith('ecus/') && !item.path.startsWith('specs/'));
  if (allowLinks) {
    for (const link of state.catalogue.links) {
      if (link.from === item.path && state.catalogue.allPaths.has(link.to)) scoped.add(link.to);
      else if (link.to === item.path && state.catalogue.allPaths.has(link.from)) scoped.add(link.from);
    }
  }
  return scoped;
}

function prefixForId(id) {
  const upper = String(id || '').toUpperCase();
  return ID_PREFIXES.find((prefix) => upper === prefix || upper.startsWith(prefix + '-') || upper.startsWith(prefix + '.')) || 'OTHER';
}

function matchesTraceBucket(id, path, bucket) {
  if (bucket === 'all') return true;
  const upper = String(id || '').toUpperCase();
  const hay = `${path || ''}`.toLowerCase();
  switch (bucket) {
    case 'requirements':
      return /^(REQ|STR|DOM|SYS|SWE|HWE|FR|ALG|NFR)/.test(upper);
    case 'scenarios':
      return /^(SCN|UC)/.test(upper);
    case 'interfaces':
      return /^(IF|CH|SWC)/.test(upper);
    case 'safety':
      return /^(HAZ|FSR|SG|ASIL)/.test(upper) || /26262|asil|safety|hazard/.test(hay);
    case 'security':
      return /^(TSR|SEC|TARA)/.test(upper) || /21434|155|security|cyber|tara/.test(hay);
    case 'verification':
      return /^(VER|TEST|TC)/.test(upper) || /verif|test|matrix/.test(hay);
    default:
      return true;
  }
}

function idsForPaths(paths) {
  const byPath = idsByPath();
  const result = [];
  for (const path of paths) {
    for (const id of byPath.get(path) || []) {
      result.push({ id, path });
    }
  }
  return result;
}

function searchMatches(text) {
  if (!state.query) return true;
  return String(text || '').toLowerCase().includes(state.query);
}

function inVmodelGroup(path, group) {
  if (group === 'all') return path.startsWith(VMODEL_DIR);
  if (group === 'overview') return path.startsWith(VMODEL_DIR) && !path.slice(VMODEL_DIR.length).includes('/');
  return path.startsWith(VMODEL_DIR + group + '/');
}

function scopedItemsFor(layerKey) {
  if (state.layer !== 'all' && state.layer !== layerKey) return [];
  const byPath = idsByPath();
  return state.catalogue.layers[layerKey].filter((item) => {
    if (layerKey === 'vmodel' && !inVmodelGroup(item.path, state.vmodelGroup)) return false;
    if (state.query) {
      const localIds = (byPath.get(item.path) || []).join(' ');
      const hay = `${item.title} ${item.path} ${item.owner} ${item.type} ${item.group} ${localIds}`.toLowerCase();
      if (!hay.includes(state.query)) return false;
    }
    if (state.trace !== 'all') {
      const paths = scopePathsFor(item);
      const ids = idsForPaths(paths);
      if (!ids.some((x) => matchesTraceBucket(x.id, x.path, state.trace))) return false;
    }
    return true;
  });
}

function filteredDiagrams() {
  const byPath = idsByPath();
  const scope = state.selection ? scopePathsFor(state.selection) : null;
  const layerPrefix = LAYER_PREFIXES[state.layer] || '';
  return state.catalogue.diagrams.filter((d) => {
    if (layerPrefix && !d.path.startsWith(layerPrefix)) return false;
    if (state.layer === 'vmodel' && !inVmodelGroup(d.path, state.vmodelGroup)) return false;
    if (scope && !scope.has(d.path)) return false;
    if (state.category !== 'all' && d.type !== state.category) return false;
    if (state.trace !== 'all') {
      const ids = byPath.get(d.path) || [];
      const bucketHit = ids.some((id) => matchesTraceBucket(id, d.path, state.trace)) ||
        matchesTraceBucket('', d.path, state.trace);
      if (!bucketHit) return false;
    }
    if (state.query) {
      const hay = `${d.title} ${d.path} ${d.type} ${d.owner} ${(byPath.get(d.path) || []).join(' ')}`.toLowerCase();
      if (!hay.includes(state.query)) return false;
    }
    return true;
  });
}

// --- Markdown Mermaid block extraction ------------------------------------

function extractMermaidBlocks(text) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  let inFence = false;
  let buffer = [];
  for (const line of lines) {
    if (!inFence) {
      if (/^[ \t]*```[ \t]*mermaid[ \t]*$/i.test(line)) {
        inFence = true;
        buffer = [];
      }
    } else if (/^[ \t]*```[ \t]*$/.test(line)) {
      blocks.push(buffer.join('\n').trim());
      inFence = false;
      buffer = [];
    } else {
      buffer.push(line);
    }
  }
  return blocks;
}

function loadMermaidBlocks(path) {
  if (state.markdownCache.has(path)) return state.markdownCache.get(path);
  const url = repoHref(path);
  const promise = fetch(url, { cache: 'no-cache' })
    .then((response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.text();
    })
    .then((text) => {
      const blocks = extractMermaidBlocks(text);
      if (!blocks.length) throw new Error('no Mermaid blocks found');
      return blocks;
    })
    .catch((error) => {
      state.markdownCache.delete(path);
      throw error;
    });
  state.markdownCache.set(path, promise);
  return promise;
}

// --- Rendering -------------------------------------------------------------

function renderTabs() {
  if (els.layerTabs) {
    for (const tab of els.layerTabs.querySelectorAll('[data-layer-tab]')) {
      const active = tab.dataset.layerTab === state.layer;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
    }
  }
  if (els.vmodelTabs) {
    for (const tab of els.vmodelTabs.querySelectorAll('[data-vmodel-tab]')) {
      const active = tab.dataset.vmodelTab === state.vmodelGroup;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
    }
  }
}

function renderCategoryOptions() {
  if (!els.categoryFilter || !state.catalogue) return;
  const counts = new Map();
  for (const d of state.catalogue.diagrams) counts.set(d.type, (counts.get(d.type) || 0) + 1);
  const types = [...counts.keys()].sort();
  clearNode(els.categoryFilter);
  const all = makeEl('option', '', 'All categories');
  all.value = 'all';
  els.categoryFilter.appendChild(all);
  for (const type of types) {
    const opt = makeEl('option', '', `${type} (${counts.get(type)})`);
    opt.value = type;
    els.categoryFilter.appendChild(opt);
  }
  els.categoryFilter.value = types.includes(state.category) ? state.category : 'all';
  state.category = els.categoryFilter.value;
}

function renderDiagramList(diagrams) {
  if (!els.diagramList) return;
  const byPath = idsByPath();
  clearNode(els.diagramList);
  const shown = diagrams.slice(0, MAX_LIST_BUTTONS);
  for (const d of shown) {
    const button = makeEl('button', 'diagram-item');
    button.type = 'button';
    button.dataset.diagramId = [d.key].concat((byPath.get(d.path) || []).slice(0, 60)).join(' ');
    button.dataset.path = d.path;
    button.setAttribute('aria-pressed', String(d.key === state.diagramKey));
    button.appendChild(makeEl('span', 'diagram-item-title', d.title));
    button.appendChild(makeEl('span', 'diagram-item-meta', `${d.type} #${d.ordinal + 1} | ${d.path}`));
    button.addEventListener('click', () => selectDiagram(d));
    els.diagramList.appendChild(button);
  }
  if (diagrams.length > shown.length) {
    els.diagramList.appendChild(makeEl('p', 'item-empty', `+${diagrams.length - shown.length} more diagrams (refine filters)`));
  }
}

function renderIdSearch() {
  if (!els.idSearchSection || !els.idSearchList) return;
  if (!state.query) {
    els.idSearchSection.hidden = true;
    return;
  }
  const byId = new Map();
  for (const entry of state.catalogue.ids) {
    if (!entry.id.toLowerCase().includes(state.query)) continue;
    if (!byId.has(entry.id)) byId.set(entry.id, entry.path);
  }
  const matches = [...byId.entries()].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  clearNode(els.idSearchList);
  if (!matches.length) {
    els.idSearchSection.hidden = true;
    return;
  }
  els.idSearchSection.hidden = false;
  for (const [id, path] of matches.slice(0, MAX_ID_SEARCH)) {
    const li = makeEl('li');
    const wrap = makeEl('span', 'id-match');
    wrap.appendChild(makeLink(id, repoHref(path), 'tag', path));
    wrap.appendChild(makeEl('span', 'item-id', path));
    li.appendChild(wrap);
    els.idSearchList.appendChild(li);
  }
  if (matches.length > MAX_ID_SEARCH) {
    els.idSearchList.appendChild(makeEl('li', 'item-empty', `+${matches.length - MAX_ID_SEARCH} more IDs`));
  }
}

function renderSidebar(diagrams) {
  renderTabs();
  for (const layer of LAYERS) {
    const list = els[layer.key + 'List'];
    const select = els[layer.key + 'Select'];
    const items = scopedItemsFor(layer.key);
    if (select) {
      clearNode(select);
      const allOpt = makeEl('option', '', `All ${layer.plural}`);
      allOpt.value = 'all';
      select.appendChild(allOpt);
      for (const item of items) {
        const opt = makeEl('option', '', `${item.title} (${item.owner || item.path})`);
        opt.value = item.path;
        select.appendChild(opt);
      }
      select.value = state.selection && state.selection.layer === layer.key ? state.selection.path : 'all';
    }
    if (!list) continue;
    clearNode(list);
    if (!items.length) {
      list.appendChild(makeEl('li', 'item-empty', state.catalogue ? 'No matching artefacts' : 'Catalogue unavailable'));
      continue;
    }
    for (const item of items.slice(0, MAX_LIST_BUTTONS)) {
      const li = makeEl('li');
      const active = Boolean(state.selection && state.selection.key === item.key);
      const button = makeEl('button', 'item-button');
      button.type = 'button';
      button.dataset.id = item.path;
      button.dataset.layer = layer.key;
      button.dataset.key = item.key;
      button.setAttribute('aria-pressed', String(active));
      button.appendChild(makeEl('span', '', item.title));
      const tag = item.owner && item.owner !== item.title ? `${item.owner} | ${item.path}` : item.path;
      button.appendChild(makeEl('span', 'item-id', tag));
      button.addEventListener('click', () => toggleSelection(item));
      li.appendChild(button);
      list.appendChild(li);
    }
    if (items.length > MAX_LIST_BUTTONS) {
      list.appendChild(makeEl('li', 'item-empty', `+${items.length - MAX_LIST_BUTTONS} more (use select or search)`));
    }
  }

  renderIdSearch();
  renderDiagramList(diagrams || filteredDiagrams());
  if (els.sidebarStatus && state.catalogue) {
    const parts = [
      `${diagrams.length} of ${state.catalogue.diagrams.length} diagrams`,
      `${state.catalogue.ids.length} IDs`,
      `${state.catalogue.chains.length} chains`
    ];
    const vmodelCount = state.catalogue.layers.vmodel ? state.catalogue.layers.vmodel.length : 0;
    if (vmodelCount) parts.push(`${vmodelCount} 01d artefacts`);
    if (state.selection) parts.unshift(state.selection.title);
    if (state.layer !== 'all') parts.push(`layer: ${state.layer}`);
    if (state.vmodelGroup !== 'all' && state.layer === 'vmodel') parts.push(`01d: ${state.vmodelGroup}`);
    if (state.query) parts.push(`search: "${state.query}"`);
    if (state.trace !== 'all') parts.push(`trace: ${state.trace}`);
    els.sidebarStatus.textContent = parts.join(' | ');
  }
}

function renderDiagramPicker(diagrams) {
  if (!els.diagramPicker) return;
  clearNode(els.diagramPicker);
  if (!diagrams.length) {
    els.diagramPicker.hidden = true;
    return;
  }
  els.diagramPicker.hidden = false;
  // Keep the picker compact when a broad selection yields many diagrams.
  const shown = diagrams.slice(0, 60);
  for (const d of shown) {
    const button = makeEl('button', 'tag', `${d.type} #${d.ordinal + 1}`);
    button.type = 'button';
    button.dataset.diagramKey = d.key;
    button.title = `${d.title} (${d.path})`;
    button.setAttribute('aria-pressed', String(d.key === state.diagramKey));
    button.addEventListener('click', () => selectDiagram(d));
    els.diagramPicker.appendChild(button);
  }
  if (diagrams.length > shown.length) {
    els.diagramPicker.appendChild(makeEl('span', 'item-empty', `+${diagrams.length - shown.length} more (refine filters)`));
  }
}

function renderCaption(diagrams) {
  const label = state.selection ? state.selection.title : 'All diagrams';
  if (els.diagramContext) els.diagramContext.textContent = state.selection ? state.selection.layer : 'Explorer';
  if (els.diagramPanelTitle) els.diagramPanelTitle.textContent = label;
  if (els.diagramCaption) {
    els.diagramCaption.textContent = diagrams.length
      ? `${diagrams.length} diagram${diagrams.length === 1 ? '' : 's'} in view. Select a diagram tag to change the rendered block.`
      : 'No diagrams match the current filters.';
  }
}

function renderDetail(diagrams, scopePaths) {
  if (!els.detailContent) return;
  clearNode(els.detailContent);
  const ids = idsForPaths(scopePaths);
  const title = state.selection ? state.selection.title : 'Whole catalogue';
  const path = state.selection ? state.selection.path : 'ui/data/catalogue.json';

  els.detailContent.appendChild(makeEl('h3', '', 'Artefact'));
  const table = makeEl('table', 'kv-table');
  const rows = [
    ['Title', title],
    ['Layer', state.selection ? state.selection.layer : 'all'],
    ...(state.selection && state.selection.group ? [['01d section', state.selection.group]] : []),
    ['Owner', state.selection && state.selection.owner ? state.selection.owner : '-'],
    ['Diagrams in scope', String(diagrams.length)],
    ['IDs in scope', String(ids.length)],
    ['Generated', state.catalogue.generatedAt || '-']
  ];
  for (const [key, value] of rows) {
    const tr = makeEl('tr');
    tr.appendChild(makeEl('th', '', key));
    const td = makeEl('td');
    if (key === 'Layer' && state.selection) {
      td.appendChild(makeEl('span', 'badge badge-primary', state.selection.layer));
    } else {
      td.textContent = value;
    }
    tr.appendChild(td);
    table.appendChild(tr);
  }
  const sourceRow = makeEl('tr');
  sourceRow.appendChild(makeEl('th', '', 'Source of truth'));
  const sourceCell = makeEl('td');
  sourceCell.appendChild(makeLink(path, repoHref(path), '', 'Open owning Markdown'));
  sourceRow.appendChild(sourceCell);
  table.appendChild(sourceRow);
  els.detailContent.appendChild(table);

  if (state.catalogue.chains.length) {
    const chains = state.catalogue.chains.filter((c) => scopePaths.has(c.path));
    if (chains.length) {
      els.detailContent.appendChild(makeEl('h3', '', 'Level chains'));
      const list = makeEl('ul', 'grouped-links');
      for (const chain of chains.slice(0, 8)) {
        const li = makeEl('li');
        li.appendChild(makeLink(chain.title || chain.path, repoHref(chain.path)));
        list.appendChild(li);
      }
      els.detailContent.appendChild(list);
    }
  }
}

function renderTraceability(scopePaths) {
  if (!els.traceContent) return;
  clearNode(els.traceContent);
  const byPath = idsByPath();
  const groups = new Map();
  for (const entry of state.catalogue.ids) {
    if (!scopePaths.has(entry.path)) continue;
    if (!searchMatches(`${entry.id} ${entry.path}`)) continue;
    if (!matchesTraceBucket(entry.id, entry.path, state.trace)) continue;
    const prefix = prefixForId(entry.id);
    if (!groups.has(prefix)) groups.set(prefix, new Set());
    groups.get(prefix).add(entry.id);
  }

  els.traceContent.appendChild(makeEl('h3', '', 'Canonical IDs'));
  if (groups.size === 0) {
    els.traceContent.appendChild(makeEl('p', 'item-empty', 'No IDs match the current filter.'));
  } else {
    for (const prefix of [...groups.keys()].sort()) {
      const ids = [...groups.get(prefix)].sort();
      const block = makeEl('div');
      block.appendChild(makeEl('h3', '', `${prefix} (${ids.length})`));
      const list = makeEl('ul', 'trace-list');
      for (const id of ids.slice(0, MAX_IDS_PER_GROUP)) {
        const firstPath = state.catalogue.ids.find((x) => x.id === id && scopePaths.has(x.path)).path;
        const li = makeEl('li');
        li.appendChild(makeLink(id, repoHref(firstPath), 'tag', firstPath));
        list.appendChild(li);
      }
      block.appendChild(list);
      if (ids.length > MAX_IDS_PER_GROUP) {
        block.appendChild(makeEl('p', 'item-empty', `and ${ids.length - MAX_IDS_PER_GROUP} more ${prefix} IDs`));
      }
      els.traceContent.appendChild(block);
    }
  }

  if (state.selection) {
    const related = new Set();
    for (const link of state.catalogue.links) {
      if (link.from === state.selection.path) related.add(link.to);
      else if (link.to === state.selection.path) related.add(link.from);
    }
    const paths = [...related].filter((p) => searchMatches(p)).sort();
    if (paths.length) {
      els.traceContent.appendChild(makeEl('h3', '', 'Linked documents'));
      const list = makeEl('ul', 'grouped-links');
      for (const path of paths.slice(0, MAX_LINKS)) {
        const li = makeEl('li');
        li.appendChild(makeLink(path, repoHref(path)));
        list.appendChild(li);
      }
      els.traceContent.appendChild(list);
      if (paths.length > MAX_LINKS) {
        els.traceContent.appendChild(makeEl('p', 'item-empty', `and ${paths.length - MAX_LINKS} more linked documents`));
      }
    }
    const localIds = byPath.get(state.selection.path) || [];
    if (localIds.length) {
      els.traceContent.appendChild(makeEl('h3', '', 'IDs in owning document'));
      const list = makeEl('ul', 'trace-list');
      for (const id of [...new Set(localIds)].sort()) {
        const li = makeEl('li');
        li.appendChild(makeLink(id, repoHref(state.selection.path), 'badge', state.selection.path));
        list.appendChild(li);
      }
      els.traceContent.appendChild(list);
    }
  }
}

async function selectDiagram(diagram) {
  const token = ++state.renderToken;
  state.diagramKey = diagram.key;
  state.currentGraph = '';
  setSourceLink(diagram.path, diagram.title);
  renderDiagramPicker(filteredDiagrams());

  if (els.diagramMeta) {
    const parts = [diagram.type, `block ${diagram.ordinal + 1}`, diagram.path];
    if (state.catalogue.generatedAt) parts.push(`catalogue ${state.catalogue.generatedAt.slice(0, 10)}`);
    els.diagramMeta.textContent = parts.join(' | ');
  }
  if (els.mermaidStatus && explorer()) {
    els.mermaidStatus.hidden = true;
    els.mermaidStatus.textContent = '';
  }

  try {
    const blocks = await loadMermaidBlocks(diagram.path);
    if (token !== state.renderToken) return;
    const graph = blocks[diagram.ordinal] || blocks[0] || '';
    state.currentGraph = graph;
    if (!graph) {
      showFallback('No Mermaid block available; open the owning Markdown page.');
      return;
    }
    renderSource(graph);
    const api = explorer();
    if (api && typeof api.render === 'function') {
      await api.render(graph, diagram.key);
    } else if (window.mermaid && typeof window.mermaid.render === 'function' && els.mermaidContainer) {
      try {
        window.mermaid.initialize({ startOnLoad: false, securityLevel: 'strict' });
        const result = await window.mermaid.render('mmd-fallback-' + token, graph);
        els.mermaidContainer.innerHTML = result.svg;
        els.mermaidContainer.hidden = false;
        const fallback = getEl('mermaid-fallback');
        if (fallback) fallback.hidden = true;
      } catch (error) {
        showFallback('Diagram could not be rendered; use the owning Markdown link.');
      }
    } else {
      showFallback('Mermaid engine unavailable; use the owning Markdown link.');
    }
  } catch (error) {
    if (token !== state.renderToken) return;
    state.currentGraph = '';
    if (els.mermaidContainer) els.mermaidContainer.innerHTML = '';
    if (els.diagramSource) els.diagramSource.hidden = true;
    showFallback(`Could not fetch Mermaid source from ${diagram.path} (${error.message}).`);
  }
}

function renderSelection() {
  const diagrams = filteredDiagrams();
  const scope = state.selection ? scopePathsFor(state.selection) : state.catalogue.allPaths;
  renderSidebar(diagrams);
  renderCaption(diagrams);
  renderDiagramPicker(diagrams);
  renderDetail(diagrams, scope);
  renderTraceability(scope);

  if (!diagrams.length) {
    ++state.renderToken;
    state.diagramKey = null;
    state.currentGraph = '';
    setSourceLink(state.selection ? state.selection.path : 'README.md');
    if (els.mermaidContainer) els.mermaidContainer.innerHTML = '';
    if (els.diagramSource) els.diagramSource.hidden = true;
    if (els.diagramEmpty) {
      els.diagramEmpty.hidden = false;
      els.diagramEmpty.textContent = 'No diagram matches the current filters.';
    }
    if (els.diagramMeta) els.diagramMeta.textContent = 'Adjust the filters to see a diagram.';
    return;
  }

  let chosen = diagrams.find((d) => d.key === state.diagramKey) || diagrams[0];
  if (chosen.key === state.diagramKey && state.currentGraph) {
    renderDiagramPicker(diagrams);
    return;
  }
  selectDiagram(chosen);
}

function toggleSelection(item) {
  if (state.selection && state.selection.key === item.key) {
    state.selection = null;
  } else {
    state.selection = item;
  }
  state.diagramKey = null;
  state.currentGraph = '';
  renderSelection();
}

function defaultSelection() {
  const preferred = state.catalogue.layers.variant.find((x) => x.path.startsWith('book/01b-vehicle-variants/')) ||
    state.catalogue.layers.variant[0] ||
    state.catalogue.layers.ecu[0];
  return preferred || null;
}

function resetRender() {
  state.diagramKey = null;
  state.currentGraph = '';
}

function setLayer(layerKey, group) {
  state.layer = LAYERS.some((l) => l.key === layerKey) ? layerKey : 'all';
  state.vmodelGroup = state.layer === 'vmodel' && VMODEL_GROUPS.includes(group) ? group : 'all';
  if (state.selection && state.selection.layer !== state.layer) state.selection = null;
  if (state.layer === 'vmodel' && state.selection && state.vmodelGroup !== 'all' &&
      !inVmodelGroup(state.selection.path, state.vmodelGroup)) {
    state.selection = null;
  }
  resetRender();
  renderSelection();
}

function bindEvents() {
  if (els.layerTabs) {
    els.layerTabs.addEventListener('click', (event) => {
      const tab = event.target.closest('[data-layer-tab]');
      if (!tab) return;
      setLayer(tab.dataset.layerTab, state.layer === 'vmodel' ? state.vmodelGroup : 'all');
    });
  }
  if (els.vmodelTabs) {
    els.vmodelTabs.addEventListener('click', (event) => {
      const tab = event.target.closest('[data-vmodel-tab]');
      if (!tab) return;
      setLayer('vmodel', tab.dataset.vmodelTab);
    });
  }
  for (const layer of LAYERS) {
    const select = els[layer.key + 'Select'];
    if (!select) continue;
    select.addEventListener('change', () => {
      const value = select.value;
      state.selection = value === 'all'
        ? null
        : (state.catalogue.layers[layer.key].find((x) => x.path === value) || null);
      resetRender();
      renderSelection();
    });
  }
  if (els.searchInput) {
    els.searchInput.addEventListener('input', () => {
      state.query = els.searchInput.value.trim().toLowerCase();
      resetRender();
      renderSelection();
    });
  }
  if (els.traceFilter) {
    els.traceFilter.addEventListener('change', () => {
      state.trace = els.traceFilter.value || 'all';
      resetRender();
      renderSelection();
    });
  }
  if (els.categoryFilter) {
    els.categoryFilter.addEventListener('change', () => {
      state.category = els.categoryFilter.value || 'all';
      resetRender();
      renderSelection();
    });
  }
  const form = getEl('explorer-filters');
  if (form) form.addEventListener('submit', (event) => event.preventDefault());
  window.addEventListener('ui:mermaid-ready', () => {
    const api = explorer();
    if (api && state.currentGraph && state.diagramKey) {
      api.render(state.currentGraph, state.diagramKey);
    }
  });
}

function showError(message) {
  if (els.appStatus) {
    els.appStatus.hidden = false;
    els.appStatus.textContent = message;
  }
  if (els.sidebarStatus) els.sidebarStatus.textContent = 'Catalogue unavailable.';
  if (els.diagramContext) els.diagramContext.textContent = 'Explorer';
  if (els.diagramPanelTitle) els.diagramPanelTitle.textContent = 'Catalogue unavailable';
  if (els.diagramCaption) {
    els.diagramCaption.textContent = 'The generated catalogue could not be loaded. Read the Markdown handbook directly.';
  }
  if (els.diagramMeta) els.diagramMeta.textContent = 'Source of truth: committed Markdown and Mermaid blocks.';
  if (els.mermaidContainer) els.mermaidContainer.innerHTML = '';
  if (els.diagramSource) els.diagramSource.hidden = true;
  if (els.diagramPicker) els.diagramPicker.hidden = true;
  if (els.diagramEmpty) {
    els.diagramEmpty.hidden = false;
    els.diagramEmpty.textContent = 'Run "node ui/scripts/generate-catalogue.mjs" from the repository root to regenerate the catalogue.';
  }
  setSourceLink('README.md', 'Repository README');
  showFallback('Using the authoritative Markdown sources instead of the generated catalogue.');
  for (const layer of LAYERS) {
    const list = els[layer.key + 'List'];
    if (list) {
      clearNode(list);
      list.appendChild(makeEl('li', 'item-empty', 'Catalogue unavailable'));
    }
    const select = els[layer.key + 'Select'];
    if (select) {
      clearNode(select);
      const opt = makeEl('option', '', 'Catalogue unavailable');
      opt.value = 'all';
      select.appendChild(opt);
    }
  }
  if (els.idSearchSection) els.idSearchSection.hidden = true;
  if (els.idSearchList) clearNode(els.idSearchList);
  if (els.diagramList) clearNode(els.diagramList);
  if (els.detailContent) {
    clearNode(els.detailContent);
    els.detailContent.appendChild(makeEl('p', 'empty-state', 'Catalogue unavailable.'));
  }
  if (els.traceContent) clearNode(els.traceContent);
}

async function loadCatalogue() {
  cacheElements();
  bindEvents();
  try {
    const response = await fetch(CATALOGUE_URL, { cache: 'no-cache' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const raw = await response.json();
    state.catalogue = normalizeCatalogue(raw);
    if (els.appStatus) els.appStatus.hidden = true;
    renderCategoryOptions();
    state.selection = defaultSelection();
    renderSelection();
  } catch (error) {
    showError(`Could not load ${CATALOGUE_URL}: ${error.message}. Run "node ui/scripts/generate-catalogue.mjs" or read the Markdown handbook directly.`);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', loadCatalogue);
} else {
  loadCatalogue();
}
