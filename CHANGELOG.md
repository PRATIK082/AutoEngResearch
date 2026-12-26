# Changelog

All notable changes to AutoEngResearch are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses semantic versioning ([Semantic Versioning 2.0.0](https://semver.org/)) for documentation releases once versions are tagged. Dates use ISO 8601 (`YYYY-MM-DD`). Entries reference requirement, scenario, architecture decision, and specification IDs where applicable.

## [Unreleased]

### Added

- Domain-first repository foundation: a primary handbook under `book/` (front matter, vehicle E/E architecture, domains, platform, requirements, scenarios, design, problem patterns, standards) and an ECU/software-component catalogue under `ecus/`, alongside the existing frozen `research/` corpus.
- Body domain first deep dive under `book/02-domains/body/`: domain overview, function pages (exterior lighting, interior lighting, door control, window control, mirror control, seat comfort, climate control, wiper and washer, access and security), deep dives, requirements, scenarios, interfaces, diagnostics, failure modes, and diagrams.
- Cross-cutting requirements traceability matrix linking stakeholder needs, system requirements, software requirements, scenarios, and verification methods, plus scenario conventions and a reusable problem-pattern library.
- Architecture Decision Records `ADR-001` through `ADR-005`: domain-based repository taxonomy, separate requirements/scenarios/design artifacts, body domain as first deep dive, adoption of Spec Kit and the V-Model extension, and the Mermaid/SysML v2 diagram standard.
- Spec Kit + V-Model layer: `specs/NNN-feature/` structure with paired requirements, acceptance, system design/test, hazard analysis, architecture/integration test, module design/unit test, and generated traceability-matrix artifacts, backed by the `spec-kit-v-model` extension (0.7.2) and its PowerShell validators under `.specify/extensions/v-model/`.
- Authoring and validation tooling: reusable templates under `templates/` and `.specify/extensions/v-model/templates/`, `scripts/check_repo.mjs` (relative-link and duplicate-ID checks), `scripts/validate-mermaid.mjs` (Mermaid parser check), and the `docs-quality` GitHub Actions workflow that runs both Node checks plus all six V-Model validators and `build-matrix.ps1` for every `specs/*/v-model` directory and uploads traceability matrices as artifacts.
- Contributor workflow: `CONTRIBUTING.md` (branch naming, Conventional Commits, PR and review checklists, requirement/scenario ID rules, diagram and evidence rules, V-Model workflow, changelog expectations, code-of-conduct and security-reporting placeholders), `.github/PULL_REQUEST_TEMPLATE.md`, issue templates for bug reports, feature requests, and domain chapter proposals, and this changelog.
- Authoritative references: `docs/SPEC_KIT_V_MODEL_PLAYBOOK.md` (repository map, authoring rules, ID blocks, validator commands, quality checklist) and the repository constitution under `.specify/memory/constitution.md`.
- Three complete Spec Kit + V-Model flagship features: `specs/001-walk-away-locking/`, `specs/002-auto-light-control/`, and `specs/003-anti-pinch-window/`, each with `spec.md`, `plan.md`, `tasks.md` and all ten paired V-Model artifacts including generated traceability matrices.
- Eight ECU/SWC packages under `ecus/` (`bcm`, `door-module`, `seat-module`, `lighting-driver`, `zone-controller`, `adas-domain-controller`, `vehicle-control-unit`, `cockpit-domain-controller`) with architecture, working concept, requirements trace and per-SWC use cases/requirements/scenarios/interfaces.
- Diagram catalogue, Mermaid validation, SysML v2 draft models, and automated repository checks (`scripts/verify-all.ps1` plus `scripts/check_repo.mjs` and `scripts/validate-mermaid.mjs`).
- Reality cross-check evidence pack under `docs/reality-check/`: 71-source register, topic findings, and [REALITY_CHECK_REPORT.md](docs/reality-check/REALITY_CHECK_REPORT.md) recording verified claims, corrections, and residual limitations.
- [Requirement Decomposition Standard](docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and [level-chain template](templates/level-chain-template.md) defining vehicle-to-code traceability (DOM, SYS.1, SYS.2, HWE, SWE.1–SWE.4), nine requirement groups, four level-chain tables (functional/algorithmic, safety, non-functional/interface, hardware/domain), and seven diagram/design views; backed by `scripts/validate-level-chains.mjs`.
- Level-chain documents across flagship use cases (including the ASIL D Electric Parking Brake exemplar), V-Model specs, body functions and deep dives, ECUs, domains, and platform areas.
- `ADR-006` (vehicle variant, network, small-ECU, and visual explorer layers) and four additive layers on top of the existing top-level `book/`: `book/01b-vehicle-variants/` (three vehicle variants, variant matrix, use-case/ECU allocation, variant requirements and level chain), `book/03b-networks/` (topology catalogue, per-variant topologies, gateway routing, signal/service catalogue, timing/load budgets, security zones, diagnostics over network, network level chain), four additional small ECU packages (`headlamp-driver`, `hvac-panel`, `rain-light-sensor`, `latch-window-driver`) with SWCs and level chains, plus `diagrams/variant-to-network-overview.md` and `diagrams/ui-architecture.md`.
- Static visual explorer under `ui/` (GitHub Pages ready): deterministic zero-dependency `ui/scripts/generate-catalogue.mjs` producing `ui/data/catalogue.json`, `index.html`/`styles.css`/`app.js` with five layer switchers, Mermaid rendering and traceability filtering, plus `ui/tests/validate-ui.mjs` and `ui/VALIDATION.md`.
- Software-defined vehicle zonal architecture derivation under `book/01c-sdv-zonal-architecture/`, orchestrated via [SDV Zonal ECU Research Scope](docs/SDV_ZONAL_ECU_RESEARCH_SCOPE.md): 153 canonical ECU/vECU entries derived from 58 user-supplied items plus public inventories and production/SDV needs (2.64x baseline), 4 zones + central and upper HPC hosts, software-placement gates G1–G5, 8 domain deep dives, 9 modules / 35 applications, SoC/protocol matrices, vehicle flow and sequence diagrams, level chain, and independent cross-verification audits.
- Web-verified domain- and ECU-based V-Model derivation under `book/01d-domain-ecu-vmodel/`, orchestrated via [SDV V-Model Deep Research Protocol](docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md): 8 web-evidence reports with primary-source reality-gap ledgers, 8 domain V-Model specifications with all 8 mandatory requirement types and Approved gates, 24 per-ECU SWC dossiers with V-Model chains and DTC/UDS tables, 3 flagship Spec Kit + v-model spec sets, and independent cross-verification audits.

### Changed

- Reorganized the primary documentation around a domain-first taxonomy so vehicle features, system functions, logical architecture, ECU/hardware/software allocation, requirements, scenarios, and verification stay linked across `book/`, `ecus/`, and `specs/`.
- Root `README.md` navigation now introduces the domain-first book, repository map, contribution workflow, and definition of done for a domain chapter while preserving links to the legacy `research/` corpus.
- `book/00-front-matter/` now defines shared notation, identifier rules, evidence labels, and diagram conventions for handbook and V-Model layers.

### Deprecated

- None yet. Deprecated IDs and artifacts stay in place with `[DEPRECATED ...]` tags and are never renumbered or deleted.

### Removed

- Nothing. All existing repository content, including the legacy `research/` corpus, is preserved.

### Fixed

- None yet.

### Security

- Established a placeholder private-reporting process in `CONTRIBUTING.md`; use GitHub private vulnerability reporting for sensitive reports and do not disclose exploit details in public issues.
