# UI Static Viewer Architecture

**Status:** Draft architecture overview, 2026-12-26.
**Scope:** How the static visual explorer under `ui/` reads authoritative text sources, generates `ui/data/catalogue.json`, validates the result, renders Mermaid in the browser, and publishes through GitHub Pages.
**Rules:** [ADR-005](../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) - [ADR-006](../adr/ADR-006-vehicle-variant-network-and-visual-explorer-layers.md) - [Diagram catalogue](README.md) - [UI README](../ui/README.md) - [UI validation](../ui/VALIDATION.md)

## 1. Text-first source of truth

All engineering content is authored as committed text in `book/`, `ecus/`, `specs/`, `diagrams/`, `adr/` and `docs/`: Markdown prose, fenced Mermaid blocks, SysML v2 models under [diagrams/sysml/](sysml/README.md), and generated JSON. As required by [ADR-006](../adr/ADR-006-vehicle-variant-network-and-visual-explorer-layers.md), the UI is a **read-only view**, not a second authoring surface. Requirements (`REQ-*`), scenarios (`SCN-*`), stakeholder needs (`StR-*`), ECUs (`ECU-*`), SWCs (`SWC-*`), variants (`VAR-*`) and network topologies (`NET-TOPO-*`) remain defined by their owning Markdown pages; the UI only indexes and displays them and links back to the owning source path.

Authoring conventions follow [ADR-005](../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md): GitHub-safe `flowchart`, `stateDiagram-v2` and `sequenceDiagram` blocks with quoted ASCII labels, validated by [validate-mermaid.mjs](../scripts/validate-mermaid.mjs). Binary or GUI-only diagram files are not sources of truth.

## 2. Component architecture

```mermaid
flowchart TD
    subgraph SRC["Authoritative text sources"]
        MD["book/ ecus/ specs/ diagrams/ adr/ docs/<br/>Markdown and fenced Mermaid"]
        SYSML["diagrams/sysml/<br/>SysML v2 textual models"]
    end
    subgraph GEN["Generation and quality gates"]
        GEN_SCRIPT["ui/scripts/generate-catalogue.mjs<br/>zero-dependency deterministic indexer"]
        CAT["ui/data/catalogue.json<br/>sorted read-only catalogue"]
        UI_VAL["ui/tests/validate-ui.mjs<br/>schema, paths, UI files, vendor-token check"]
        REPO_VAL["scripts/check_repo.mjs<br/>scripts/validate-mermaid.mjs"]
    end
    subgraph VIEW["Static browser viewer - no backend"]
        HTML["ui/index.html<br/>switchers and status regions"]
        CSS["ui/styles.css<br/>layout and theme"]
        APP["ui/app.js<br/>fetch, normalize, filter, Mermaid render"]
        MERMAID["Mermaid renderer<br/>strict security level"]
    end
    subgraph PUB["Publishing"]
        PAGES["GitHub Pages<br/>static hosting of ui/"]
        READER["Reader<br/>variant, domain, ECU, use-case, network views"]
    end

    MD --> GEN_SCRIPT
    SYSML --> GEN_SCRIPT
    GEN_SCRIPT --> CAT
    CAT --> UI_VAL
    MD --> REPO_VAL
    UI_VAL -->|"pass before commit"| PAGES
    REPO_VAL -->|"pass before merge"| PAGES
    CAT --> APP
    HTML --> APP
    CSS --> HTML
    APP --> MERMAID
    PAGES --> READER
    READER -->|"source link"| MD
```

`ui/index.html` loads `ui/styles.css` and `ui/app.js` as an ES module. `ui/app.js` fetches `./data/catalogue.json`, normalizes the arrays in memory, populates the variant, domain, ECU, use-case and network switchers, supports category and free-text filtering, and renders the selected Mermaid block with `securityLevel: 'strict'`. When the renderer is unavailable, the viewer falls back to a link to the owning Markdown page where GitHub renders the diagram. There is no API, database, authentication, telemetry or write path.

## 3. Catalogue dataflow

`ui/scripts/generate-catalogue.mjs` walks the source directories, extracts H1 titles, Mermaid blocks, canonical IDs, relative links and level chains, and emits a deterministic JSON object with `generatedAt`, `counts`, and ten arrays: `variants`, `networks`, `domains`, `ecus`, `swcs`, `specs`, `diagrams`, `ids`, `links` and `chains`. Entity entries carry `path`, `title`, `type` and `owner`; ID entries carry `id`, `kind` and `path`; link entries carry `from` and `to`. All paths are repository-relative so every view can resolve back to its owning Markdown source.

```mermaid
flowchart LR
    subgraph INPUT["Text extraction"]
        T1["H1 titles and section paths"]
        T2["Fenced Mermaid blocks"]
        T3["Canonical IDs REQ SCN StR UC SWC CH PP ADR VAR NET ECU"]
        T4["Relative Markdown links and level chains"]
    end
    subgraph INDEX["Generated JSON - ui/data/catalogue.json"]
        J1["variants networks domains ecus swcs specs"]
        J2["diagrams - path title type owner"]
        J3["ids and links - traceability edges"]
        J4["chains and counts - integrity summary"]
    end
    subgraph BROWSER["Browser view - ui/app.js"]
        B1["Switchers: variant domain ECU use case network"]
        B2["Search and category filters"]
        B3["Mermaid render and source link"]
        B4["Traceability detail panel"]
    end

    T1 --> J1
    T2 --> J2
    T3 --> J3
    T4 --> J4
    J1 --> B1
    J2 --> B2
    J2 --> B3
    J3 --> B4
    J4 --> B2
    B3 -->|"owner path"| T1
    B4 -->|"canonical ID"| T3
```

## 4. Generation, validation and publishing sequence

The sequence below shows the required order from a source edit to a published static view. `ui/tests/validate-ui.mjs` checks the generated catalogue schema, non-empty arrays, existence of every diagram path and owner path, the three core UI files, and the absence of the forbidden vendor token anywhere under `ui/`. See [UI validation](../ui/VALIDATION.md) for command details and CI integration notes.

```mermaid
sequenceDiagram
    participant Author as Author
    participant Src as Markdown and Mermaid sources
    participant Gen as generate-catalogue.mjs
    participant Cat as catalogue.json
    participant Val as validate-ui.mjs
    participant Pages as GitHub Pages
    participant Reader as Reader

    Author->>Src: Edit variant, domain, ECU, network or spec page
    Author->>Gen: node ui/scripts/generate-catalogue.mjs
    Gen->>Src: Read committed text
    Gen->>Cat: Write sorted JSON index
    Author->>Val: node ui/tests/validate-ui.mjs
    Val->>Cat: Check schema, arrays and paths
    Val->>Pages: Commit catalogue and sources after pass
    Pages->>Reader: Serve ui/index.html, app.js, styles.css and catalogue.json
    Reader->>Pages: Fetch catalogue and render selected Mermaid view
    Reader->>Src: Follow owning Markdown source link
```

## 5. Publishing and operational boundaries

- **GitHub Pages:** the [UI README](../ui/README.md#github-pages-setup) recommends publishing from `main` with `/ (root)` as the source folder so the explorer lives at `<site>/ui/` and relative `../` source links resolve to committed Markdown on GitHub. Publishing `/ui` at the site root breaks those `../` source links. An automated alternative is a Pages workflow that uploads the `ui` directory as a static artifact after the quality gates pass; see [GitHub Pages documentation](https://docs.github.com/en/pages) (accessed 2026-12-26).
- **Local viewing:** `ui/` uses ES modules and `fetch`, so serve it over HTTP (for example `npx serve ui` or `python -m http.server 8000`, port `8000` *(illustrative)*) rather than opening `file://`.
- **Rendering dependency:** Mermaid is loaded dynamically from a public CDN with `securityLevel: 'strict'`; offline viewing requires a local bundle or GitHub rendering of the underlying Markdown.
- **Illustrative engineering figures:** variant timing, bus-load and ASIL values displayed by the explorer are *(illustrative)* or *(assumption)* in the underlying sources and are not certified by the UI.

## Reality Cross-Check

| Claim | Evidence | Status |
|---|---|---|
| Text-first authoritative sources and read-only UI decision | [ADR-005](../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md), [ADR-006](../adr/ADR-006-vehicle-variant-network-and-visual-explorer-layers.md) | Verified repository governance |
| Catalogue generator inputs, ten arrays and JSON fields | [generate-catalogue.mjs](../ui/scripts/generate-catalogue.mjs) and [catalogue.json](../ui/data/catalogue.json) | Verified repository implementation |
| Browser viewer structure, switchers, fallback and strict Mermaid initialization | [index.html](../ui/index.html), [app.js](../ui/app.js), [styles.css](../ui/styles.css), [UI README](../ui/README.md) | Verified repository implementation |
| Validator checks and CI placement | [validate-ui.mjs](../ui/tests/validate-ui.mjs), [UI validation](../ui/VALIDATION.md), [docs-quality.yml](../.github/workflows/docs-quality.yml) | Verified implementation / (assumption) CI addition |
| GitHub Pages `/ (root)` versus `/ui` link behaviour, local HTTP port `8000` | [UI README](../ui/README.md#github-pages-setup); port is an example | Verified guidance / (illustrative) port |
| Mermaid CDN rendering dependency and offline fallback | [UI README](../ui/README.md#limitations) and [app.js](../ui/app.js) | Verified repository implementation |

## References

1. [ADR-005: Mermaid and SysML v2 Diagram Standard](../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) - accessed 2026-12-26; repository governance.
2. [ADR-006: Vehicle-Variant, Network, Small-ECU and Visual Explorer Layers](../adr/ADR-006-vehicle-variant-network-and-visual-explorer-layers.md) - accessed 2026-12-26; repository governance.
3. [Diagram Catalogue](README.md) and [SysML v2 catalogue](sysml/README.md) - accessed 2026-12-26; repository baseline.
4. [UI README](../ui/README.md) and [UI Validation](../ui/VALIDATION.md) - accessed 2026-12-26; repository implementation guide.
5. [Catalogue generator](../ui/scripts/generate-catalogue.mjs), [generated catalogue](../ui/data/catalogue.json), [UI validation script](../ui/tests/validate-ui.mjs) - accessed 2026-12-26; repository implementation.
6. [index.html](../ui/index.html), [styles.css](../ui/styles.css), [app.js](../ui/app.js) - accessed 2026-12-26; repository implementation.
7. [Repository link and ID check](../scripts/check_repo.mjs), [Mermaid validator](../scripts/validate-mermaid.mjs), [Docs quality workflow](../.github/workflows/docs-quality.yml) - accessed 2026-12-26; repository quality gates.
8. [GitHub Pages documentation](https://docs.github.com/en/pages) - accessed 2026-12-26; hosting documentation.
9. [Mermaid documentation](https://mermaid.js.org/) - accessed 2026-12-26; diagram syntax documentation.
10. [Python http.server documentation](https://docs.python.org/3/library/http.server.html) - accessed 2026-12-26; local static server documentation.
