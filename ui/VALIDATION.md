# UI Validation

**Scope:** Validation of the static visual explorer under `ui/`, its generated catalogue `ui/data/catalogue.json`, and the relationship to the existing repository quality gates.
**Status:** Draft operational guide, 2026-12-26.
**Governance:** [ADR-005](../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) - [ADR-006](../adr/ADR-006-vehicle-variant-network-and-visual-explorer-layers.md) - [UI README](README.md) - [UI architecture](../diagrams/ui-architecture.md)

## 1. Commands to run

Run all commands from the repository root. Use separate commands rather than shell chaining.

```sh
node ui/scripts/generate-catalogue.mjs
node ui/tests/validate-ui.mjs
node --check ui/app.js
node scripts/check_repo.mjs
node scripts/validate-mermaid.mjs
node scripts/validate-level-chains.mjs
```

Regenerate the catalogue after any change to authoritative Markdown under `book/`, `ecus/`, `specs/`, `diagrams/`, `adr/` or `docs/`, then run `node ui/tests/validate-ui.mjs` and commit the updated `ui/data/catalogue.json` together with its source changes. See [regenerating the catalogue](README.md#regenerate-the-catalogue) for the generator contract.

## 2. What `ui/tests/validate-ui.mjs` checks

`ui/tests/validate-ui.mjs` is a Node ESM script with zero external dependencies. It prints a summary and exits `1` on any failure, `0` on a clean pass.

| Check | Details |
|---|---|
| Catalogue presence and JSON syntax | `ui/data/catalogue.json` must exist and parse as a JSON object. |
| Schema and non-empty arrays | `generatedAt` is a non-empty string; `counts` holds non-negative numbers for `files`, `variants`, `networks`, `domains`, `ecus`, `swcs`, `specs`, `vmodel`, `diagrams`, `ids`, `links`, `chains`, `mermaidBlocks`; the eleven arrays `variants`, `networks`, `domains`, `ecus`, `swcs`, `specs`, `vmodel`, `diagrams`, `chains`, `ids`, `links` must exist and be non-empty. Each entity item has non-empty `path` and `title`, each `vmodel` item has a valid `group`, each `ids` item has `id`, `kind`, `path`, and each `links` item has `from`, `to`. Array lengths must agree with `counts` for the same keys. |
| Diagram and owner path existence | Every `path` in `diagrams`, entity arrays, `ids` and `chains`, every `from` / `to` link endpoint, and any `owner` value that looks like a file path is resolved against the repository root and must exist on disk. Category-style `owner` values such as `body`, `variants` or `ECU-BODY-BCM` are not file paths and are skipped. |
| Core UI files | `ui/index.html`, `ui/styles.css` and `ui/app.js` must exist and be non-empty. |
| Forbidden vendor token | All files under `ui/` are scanned line by line; no uppercase occurrence of the forbidden vendor token and no standalone case-insensitive occurrence is allowed. Lowercase or mixed-case `cockpit` is permitted, and the catalogue generator renders uppercase canonical HPC titles in mixed case so no uppercase substring enters `ui/`. The validator constructs the token from character codes so the script itself stays clean. |

Example summary on a clean run:

```text
=== AutoEngResearch UI validation ===
Catalogue        : ui/data/catalogue.json
Required arrays  : 10/10 (variants=11, networks=12, domains=6, ecus=12, swcs=33, specs=3, diagrams=528, chains=22, ids=12478, links=2490)
Entries checked  : 15595
Paths checked    : 265
Core UI files    : 3/3
ui/ files scanned: 7
Forbidden tokens : 0

PASS: catalogue schema, paths, UI files and vendor-token checks all clear.
```

Counts vary as the handbook grows; the figures above are a snapshot from 2026-12-26 *(illustrative baseline)*.

## 3. Relationship to repository quality gates

| Script | Scope | What it catches that the others do not |
|---|---|---|
| `node scripts/check_repo.mjs` | Relative links and duplicate requirement/scenario definitions in `book/`, `ecus/`, `specs/`, `diagrams/`, `docs/`, `templates/`, `adr/` and root guides | Broken Markdown links and duplicate `REQ-BODY-*` / `SCN-BODY-*` definitions. It does **not** scan `ui/` Markdown links or JSON. |
| `node scripts/validate-mermaid.mjs` | Fenced Mermaid blocks in the same directories | Mermaid parser errors in the authoritative Markdown sources. It does **not** inspect `ui/data/catalogue.json` or `ui/app.js`. |
| `node scripts/validate-level-chains.mjs` | `level-chain.md` files across domains, ECUs, architecture, variants and networks | Missing H2/H3 sections, table contracts and chain IDs required by the decomposition standard. |
| `node --check ui/app.js` | Browser ES module syntax | JavaScript syntax errors in the explorer module. |
| `node ui/tests/validate-ui.mjs` | `ui/` files and the generated catalogue | Missing or malformed catalogue arrays, stale or dangling paths to Markdown sources, missing HTML/CSS/JS entry points, and forbidden vendor tokens in `ui/`. |

The validators are complementary: a passing `validate-ui.mjs` does not replace `check_repo.mjs` or `validate-mermaid.mjs`, because the catalogue is derived data while the Markdown and Mermaid blocks are the authoritative sources. Conversely, `check_repo.mjs` cannot detect a catalogue that references a deleted Markdown page until `validate-ui.mjs` runs.

## 4. CI integration notes

The existing [docs-quality workflow](../.github/workflows/docs-quality.yml) runs on pull requests and pushes to `main`, sets up Node.js 22, installs `scripts/` dependencies, and runs `check_repo.mjs`, `validate-mermaid.mjs` and the PowerShell V-Model validators. Recommended additive step (no changes committed by this guide):

```yaml
      - name: Validate visual explorer catalogue and UI files
        run: |
          node ui/tests/validate-ui.mjs
          node --check ui/app.js
```

Order the step after `node scripts/check_repo.mjs` and `node scripts/validate-mermaid.mjs`. Both commands use only the Node.js standard library, so no extra `npm install` is needed. The same two commands can be added to `scripts/verify-all.ps1` for local parity with CI.

For GitHub Pages publishing, the [UI README](README.md#github-pages-setup) documents a no-workflow deployment from the `main` branch using `/ (root)` as the source folder so that `<site>/ui/` is served alongside the Markdown pages. An alternative fully automated deployment can use `actions/upload-pages-artifact` with `path: ui` and `actions/deploy-pages` in a dedicated Pages job after the validation job succeeds; keep `ui/data/catalogue.json` committed and validated before deployment so the published view always matches the handbook. See [GitHub Pages documentation](https://docs.github.com/en/pages) (accessed 2026-12-26).

## 5. Troubleshooting

- **Missing path errors after deleting or renaming a Markdown page:** update the source links, then run `node ui/scripts/generate-catalogue.mjs` and `node ui/tests/validate-ui.mjs`. Regeneration, not manual JSON editing, is the fix.
- **Array length disagreement with `counts`:** the catalogue was edited by hand or generated from a partial tree; regenerate from the repository root.
- **Forbidden token error:** remove the token from the offending `ui/` file. If the word appears as part of `cockpit`, it is allowed; a standalone uppercase or lowercase occurrence is rejected.
- **Offline browser rendering:** `ui/app.js` falls back to a link to the owning Markdown page when the Mermaid CDN is unavailable; see [UI README limitations](README.md#limitations) and [UI architecture](../diagrams/ui-architecture.md).

## Reality Cross-Check

| Claim | Evidence | Status |
|---|---|---|
| Existing CI runs `check_repo.mjs`, `validate-mermaid.mjs`, Node 22 and PowerShell V-Model validators | [docs-quality.yml](../.github/workflows/docs-quality.yml) | Verified repository baseline |
| Catalogue schema (`generatedAt`, `counts`, ten arrays, entity/ID/link fields) | [generate-catalogue.mjs](scripts/generate-catalogue.mjs) and [catalogue.json](data/catalogue.json) | Verified repository baseline |
| `check_repo.mjs` does not scan `ui/` | [check_repo.mjs](../scripts/check_repo.mjs) `scanDirs` and [UI README](README.md#validation-commands) | Verified repository baseline |
| Example array counts in section 2 | `node ui/tests/validate-ui.mjs` output on 2026-12-26 | (illustrative) snapshot, not a fixed contract |
| CI YAML snippet and Pages deployment option | Recommendations derived from the existing workflow and [GitHub Pages documentation](https://docs.github.com/en/pages) (accessed 2026-12-26) | (assumption) proposed integration, not committed workflow code |

## References

1. [UI validation script](tests/validate-ui.mjs) - accessed 2026-12-26; repository implementation.
2. [Catalogue generator](scripts/generate-catalogue.mjs) and [generated catalogue](data/catalogue.json) - accessed 2026-12-26; repository implementation.
3. [UI README](README.md) and [UI architecture](../diagrams/ui-architecture.md) - accessed 2026-12-26; repository baseline.
4. [Repository link and ID check](../scripts/check_repo.mjs), [Mermaid validator](../scripts/validate-mermaid.mjs), [level-chain validator](../scripts/validate-level-chains.mjs) - accessed 2026-12-26; repository implementation.
5. [Docs quality workflow](../.github/workflows/docs-quality.yml) - accessed 2026-12-26; repository CI baseline.
6. [ADR-005: Mermaid and SysML v2 Diagram Standard](../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) and [ADR-006: Vehicle-Variant, Network, Small-ECU and Visual Explorer Layers](../adr/ADR-006-vehicle-variant-network-and-visual-explorer-layers.md) - accessed 2026-12-26; repository governance.
7. [GitHub Pages documentation](https://docs.github.com/en/pages) - accessed 2026-12-26; hosting documentation.
8. [Node.js documentation](https://nodejs.org/docs/latest/api/) - accessed 2026-12-26; runtime documentation.
