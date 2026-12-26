# Visual Explorer (`ui/`)

## Purpose

`ui/` is a static, read-only visual explorer for the AutoEngResearch handbook. It lets a reader switch between vehicle variants, domains, ECUs, use cases, networks, and the `book/01d-domain-ecu-vmodel/` layer (web evidence, domain V-models, canonical ECU dossiers, flagship specs 101–107 and peer audits), filter the diagram catalogue by category and free-text search across canonical ECU, SWC, requirement and research record IDs, render the selected Mermaid diagram in the browser, and inspect a traceability detail panel with linked IDs and the owning Markdown source path.

The explorer is driven by a generated [catalogue](data/catalogue.json) and uses [app.js](app.js) as an ES module loaded by [index.html](index.html). It follows [ADR-006: Vehicle-Variant, Network, Small-ECU and Visual Explorer Layers](../adr/ADR-006-vehicle-variant-network-and-visual-explorer-layers.md) and is intended to be deployable as static files on GitHub Pages.

## Text sources remain authoritative

All engineering content is authored as committed Markdown, Mermaid blocks, SysML v2 models, and JSON under `book/`, `ecus/`, `specs/`, `diagrams/`, and `adr/`. Examples of authoritative entry points are the [repository map](../README.md), [vehicle E/E architecture](../book/01-vehicle-ee-architecture/README.md), [body domain](../book/02-domains/body/README.md), [requirements and traceability](../book/04-requirements/README.md), and the [level-chain index](../book/06-design/level-chain-index.md).

The UI never edits or authors requirements. It resolves canonical repository IDs such as `REQ-BODY-*`, `SCN-BODY-*`, `ECU-*`, `ZCU-*`, `HPC-*`, `SWC-*`, `CH-*`, `StR-*`, `ATP-*`, `STP-*`, `ITP-*`, `UTP-*`, `REQ-*-*`, research evidence keys `S-nn`, residual records `RES-nn`, and research record IDs `W1-001` / `G5-032` / `NG7-015`; every diagram links back to its source Markdown path. Diagram syntax and authoring rules are defined by [ADR-005: Mermaid and SysML v2 Diagram Standard](../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) and the Spec Kit + V-Model Playbook (local-only, never indexed or linked from published pages).

## Regenerate the catalogue

From the repository root, run:

```sh
node ui/scripts/generate-catalogue.mjs
```

The generator reads git-visible Markdown and SysML v2 sources under `book/`, `ecus/`, `specs/`, `diagrams/`, `adr/` and `docs/`, extracts Mermaid blocks, canonical IDs, relative links and the 01d artefact groups, and writes `ui/data/catalogue.json`. It uses `git ls-files -z --cached --others --exclude-standard` by default so ready-to-commit sources are indexed while git-ignored local-only files (for example `.opencode/`, `Task.md` and the local playbook) never appear; pass `--tracked-only` to scan git index entries exclusively. Commit the regenerated catalogue alongside the source changes that produced it, and re-run after each batch of new 01d dossiers or flagship specs. If the catalogue file is absent or invalid, `app.js` shows an error banner and a fallback link, and points the reader to the Markdown sources instead of failing silently.

## Filter layers and search IDs

The sidebar provides a **Handbook layer** tab bar (`All`, `Variants`, `Domains`, `ECUs`, `Use cases`, `Networks`, `01d V-Model`) alongside the existing variant, domain, ECU, use-case, network and diagram-category switchers. Selecting `01d V-Model` reveals **01d section** tabs for `All 01d`, `Web Evidence`, `Domains`, `ECU Dossiers`, `Flagship Specs` and `Peer Audits`, plus an artefact select and quick-pick list. The free-text search matches titles, paths, owners and canonical IDs across all layers, and surfaces a **Canonical ID matches** list with relative links to the owning Markdown pages.

## Run locally

The explorer uses ES modules and `fetch`, so it must be served over HTTP rather than opened with a `file://` URL. From the repository root:

```sh
npx serve ui
```

or, using the Python standard library:

```sh
python -m http.server 8000
```

Then open the `ui/` folder in the browser (`http://localhost:8000/ui/` when serving the repository root, or the URL printed by `npx serve ui`). Serving the repository root is recommended because `app.js` fetches the owning Markdown files at `../<path>` to extract each Mermaid block. See the [serve package page](https://www.npmjs.com/package/serve) and the [Python `http.server` documentation](https://docs.python.org/3/library/http.server.html).

## GitHub Pages setup

1. In the repository settings, open **Pages** and choose **Build and deployment**.
2. Select **Deploy from a branch**, choose `main`, and set the folder to `/ (root)` so the explorer is published at `<site>/ui/` together with the Markdown handbook.
3. Alternatively, choose `/ui` to publish the explorer at the site root; in that configuration the `../` source links to repository Markdown pages point outside the Pages site, so use the repository tree for source Pages.
4. Confirm that `ui/data/catalogue.json` is committed and that [GitHub Pages](https://docs.github.com/en/pages) has finished publishing.

No build step, workflow secret, or server-side runtime is required.

## Validation commands

Run these from the repository root:

```sh
node --check ui/app.js
node ui/tests/validate-ui.mjs
node scripts/check_repo.mjs
node scripts/validate-mermaid.mjs
node scripts/validate-level-chains.mjs
```

`validate-ui.mjs` checks catalogue schema (including the `vmodel` array and group values), path resolvability, core UI files and forbidden tokens across `ui/`; `check_repo.mjs` verifies relative Markdown links and duplicate handbook ID definitions; `validate-mermaid.mjs` parses Mermaid blocks; `validate-level-chains.mjs` checks level-chain structure. Regenerate `ui/data/catalogue.json` with `node ui/scripts/generate-catalogue.mjs` after any source change and compare the generated JSON before committing. Note that `check_repo.mjs` scans the handbook directories and root guides, not `ui/`; verify links inside `ui/README.md` separately when editing this file.

## No-backend design

The explorer is composed of static HTML, one ES module, and one generated JSON file. `app.js` fetches `./data/catalogue.json` at load time, normalizes the catalogue in memory, populates the switchers, and filters diagrams and IDs locally. Mermaid is loaded as an ES module from [jsDelivr Mermaid ESM](https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs) with a second CDN at `https://unpkg.com/mermaid@11/dist/mermaid.esm.min.mjs`, and initialized with `startOnLoad: false` and `securityLevel: 'strict'`.

When a diagram is selected, `app.js` fetches the owning Markdown page over HTTP and extracts the corresponding fenced Mermaid block, then hands the graph text to `window.AutoEngExplorer.render(...)`. The bootstrap also exposes `setSourceLink(...)`, `showFallback(...)`, and `renderSource(...)` so the source link and GitHub fallback stay in sync.

There is no API, database, authentication, telemetry, or write path. All data comes from committed files, and the browser performs read-only rendering.

## Limitations

- **Network dependency for rendering:** Mermaid rendering needs the CDN bundle. Without it (offline or blocked CDN), the explorer falls back to a link to the owning Markdown page, where GitHub renders the diagram. A local Mermaid bundle can be substituted when offline viewing is required.
- **Local serving scope:** with `npx serve ui`, the HTTP root is `ui/` and requests for `../<path>` to owning Markdown files are blocked by the server; the explorer then shows the owning Markdown fallback link. Use `python -m http.server` from the repository root for full local Mermaid extraction.
- **Catalogue freshness:** the generated JSON must be regenerated and committed whenever source Markdown changes; stale catalogue data does not update automatically. The index stores page titles, diagram types, canonical IDs, links, and chains, not full prose, so free-text search matches this metadata rather than every word of the handbook.
- **Illustrative engineering figures:** variant timing, bus-load, and ASIL allocations in the underlying sources are *(illustrative)* or *(assumption)* until OEM-specific HARA, TARA, and measurements exist. The UI displays these values without certifying them.
- **Browser scope:** the explorer visualizes committed Mermaid blocks and linked IDs. Formal SysML v2 models remain text sources under `diagrams/sysml/`.
- **Link-check scope:** `scripts/check_repo.mjs` does not currently include `ui/` in its Markdown scan.

## Reality Cross-Check

The design follows the text-first, GitHub-renderable source rule in [ADR-005](../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) and the read-only UI decision in [ADR-006](../adr/ADR-006-vehicle-variant-network-and-visual-explorer-layers.md). No measured or certified numeric engineering values are claimed here; the only numeric examples are the local HTTP port `8000` *(illustrative)* and the Mermaid major version `11` pinned in the CDN URL. Browser rendering is a convenience layer: the Markdown pages remain the authoritative source for diagrams, requirement IDs, and traceability chains.

## References

- Mermaid documentation and ESM bundle (primary CDN), `https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs`, accessed 2026-12-26
- Mermaid ESM bundle (secondary CDN), `https://unpkg.com/mermaid@11/dist/mermaid.esm.min.mjs`, accessed 2026-12-26
- `serve` npm package, `https://www.npmjs.com/package/serve`, accessed 2026-12-26
- Python `http.server` documentation, `https://docs.python.org/3/library/http.server.html`, accessed 2026-12-26
- GitHub Pages documentation, `https://docs.github.com/en/pages`, accessed 2026-12-26
- MDN Web Docs, Fetch API, `https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API`, accessed 2026-12-26
- Node.js documentation, `https://nodejs.org/docs/latest/api/`, accessed 2026-12-26
- ISO 26262 (Road vehicles - Functional safety), `https://www.iso.org/standard/68383.html`, accessed 2026-12-26
- ISO/SAE 21434 (Road vehicles - Cybersecurity engineering), `https://www.iso.org/standard/70918.html`, accessed 2026-12-26
- AUTOSAR, `https://www.autosar.org/`, accessed 2026-12-26
- UNECE Regulation No. 155 (Cybersecurity), `https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-vehicles-and-vehicle-types`, accessed 2026-12-26
- UNECE Regulation No. 156 (Software updates), `https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-updates-and-software-update-management-system`, accessed 2026-12-26
