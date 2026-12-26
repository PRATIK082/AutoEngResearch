# SDV Zonal ECU Architecture — Deep Research and Derivation Layer

**Status:** Active derivation baseline (branch `research/sdv-zonal-ecu-architecture`, based on `research/domain-ecu-taxonomy` at `8a049c3`)  
**Date:** 2026-12-26  
**Parent handbook:** [book/00-front-matter/README.md](../00-front-matter/README.md) · [book/01-vehicle-ee-architecture/README.md](../01-vehicle-ee-architecture/README.md)  
**Related layers:** [Vehicle variants](../01b-vehicle-variants/README.md) · [Network topologies](../03b-networks/README.md) · [ECU packages](../../ecus/README.md) · [Requirement Decomposition Standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)  
**Orchestration and verification protocol:** [docs/SDV_ZONAL_ECU_RESEARCH_SCOPE.md](../../docs/SDV_ZONAL_ECU_RESEARCH_SCOPE.md)

---

## 1. What this layer is

This layer answers one engineering question: **given the real ECU population of a production vehicle and the upcoming software-defined vehicle (SDV) zonal architecture, what exact electronic control units, virtual ECUs, modules, applications, SoCs, protocols, stacks, flows, conditions and interactions must be derived — and where does each software function physically run?**

It takes the user-supplied 58-ECU baseline (plus two high-end/luxury vehicle ECU inventories supplied in the same brief) and expands it into a **153-entry canonical ECU/vECU catalogue** with explicit traceability, host allocation, compute platform, protocol stack, safety classification and per-domain / per-module engineering detail.

`research/` remains the frozen 289-record evidence corpus. This directory is part of the **living engineering handbook** (`book/`) and follows the [Requirement Decomposition Standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (DOM / SYS.1 / SYS.2 / HWE / SWE.1–SWE.4; 9 requirement groups, 4 chain tables, 7 diagram views).

## 2. Interpretation of the brief (transcription-normalised)

The verbal brief contained speech-to-text approximations. The canonical engineering interpretation used consistently across this layer is:

| Brief wording | Canonical term used here | Rationale |
|---|---|---|
| "journals", "HPC journal" | **Zonal Controller / Zonal Gateway (ZCU)** and **HPC compute host** | Four physical zones plus central/upper high-performance compute; "software moved to journal / ECU / shared" is the ZCU-vs-edge-vs-HPC software placement decision. |
| "front two zones, back two zones, middle one HPC, up two HPC" | `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `HPC-CENTRAL` (middle), `HPC-ADAS` + `HPC-COCKPIT` (upper) | 4-zone topology with 1 central orchestration HPC and 2 upper compute HPCs; ADAS/ADS and cockpit/IVI are virtualised where safety isolation permits. |
| "adders" | **ADAS / ADS** | High-end perception, fusion, planning and fail-operational control in `HPC-ADAS`. |
| "ECO / ECI / VCU" | **ECU / vECU / VCU** | Canonical `ECU-*` / `ZCU-*` / `HPC-*` IDs; `ECU-PT-VCU` is the vehicle control unit. |
| "derive each and every ECU, all components, protocols, stacks, SoCs, flows, entire vehicle network and system architecture" | Master catalogue + domain pages + module/application pages + flow/sequence indexes | Every user input item is mapped to at least one canonical ID, and every derived ID has a documented derivation reason. |

## 3. Canonical backbone pages

| Page | Content |
|---|---|
| [sdv-architecture-overview.md](./sdv-architecture-overview.md) | Four-zone + dual/central HPC topology, placement rules, failover, power modes, OTA, safety and security principles |
| [ecu-master-catalogue.md](./ecu-master-catalogue.md) | 153 canonical ECU / vECU / ZCU / HPC entries with input trace, host, SoC class, stack, ASIL and detail-page pointer |
| [user-ecu-derivation-trace.md](./user-ecu-derivation-trace.md) | Complete `USER-01..58` → canonical ID mapping, deduplication, consolidation and derived-addition rationale |
| [zonal-allocation-matrix.md](./zonal-allocation-matrix.md) | Physical host → function/software allocation, edge vs ZCU vs HPC vs shared logic, power/thermal/redundancy budgets |
| [soc-and-compute-platforms.md](./soc-and-compute-platforms.md) | Public-source SoC families, hypervisors, OS partitions, isolation, safety mechanisms |
| [protocol-and-stack-matrix.md](./protocol-and-stack-matrix.md) | CAN FD / CAN XL / LIN / FlexRay / Automotive Ethernet / TSN / SOME/IP / DDS / DoIP / UDS / SecOC / MACsec / AUTOSAR CP+AP |
| [vehicle-flows-and-sequence-diagrams.md](./vehicle-flows-and-sequence-diagrams.md) | End-to-end boot, power-mode, ADAS sensor-to-actuator, zone failover, OTA, diagnostic and security flows |
| [module-application-catalogue.md](./module-application-catalogue.md) | Module → application → architecture / flowchart / sequence / logic / conditions index |
| [level-chain.md](./level-chain.md) | Validator-checked DOM→SWE.4 level chain for the SDV zonal architecture layer |

## 4. Domain derivation pages (ECU-level detail)

| # | Domain | Page |
|---|---|---|
| 01 | Powertrain & Propulsion | [domains/01-powertrain-propulsion.md](./domains/01-powertrain-propulsion.md) |
| 02 | Chassis, Braking & Dynamics | [domains/02-chassis-braking-dynamics.md](./domains/02-chassis-braking-dynamics.md) |
| 03 | ADAS & Autonomous Driving | [domains/03-adas-autonomous-driving.md](./domains/03-adas-autonomous-driving.md) |
| 04 | Body, Comfort & Lighting | [domains/04-body-comfort-lighting.md](./domains/04-body-comfort-lighting.md) |
| 05 | Infotainment, Connectivity & HMI | [domains/05-infotainment-connectivity-hmi.md](./domains/05-infotainment-connectivity-hmi.md) |
| 06 | Energy, Charging & Thermal | [domains/06-energy-charging-thermal.md](./domains/06-energy-charging-thermal.md) |
| 07 | Zonal Gateways, Central HPC & Networking | [domains/07-zonal-gateways-and-hpc.md](./domains/07-zonal-gateways-and-hpc.md) |
| 08 | Safety, Cybersecurity, OTA & Diagnostics | [domains/08-safety-cyber-ota-diagnostics.md](./domains/08-safety-cyber-ota-diagnostics.md) |

## 5. Module and application design pages

Each module contains multiple applications; each application carries its own architecture, flowchart, sequence diagram, trigger conditions and logic gates.

| # | Module | Page |
|---|---|---|
| 01 | Zone I/O and Actuation | [modules/01-zone-io-and-actuation.md](./modules/01-zone-io-and-actuation.md) |
| 02 | Power Modes and Energy Orchestration | [modules/02-power-modes-and-energy-orchestration.md](./modules/02-power-modes-and-energy-orchestration.md) |
| 03 | Perception, Fusion and Localisation | [modules/03-perception-fusion-and-localisation.md](./modules/03-perception-fusion-and-localisation.md) |
| 04 | ADAS Control and Fail-Operational | [modules/04-adas-control-and-fail-operational.md](./modules/04-adas-control-and-fail-operational.md) |
| 05 | HMI and Cockpit Services | [modules/05-hmi-and-cockpit-services.md](./modules/05-hmi-and-cockpit-services.md) |
| 06 | Connectivity and V2X | [modules/06-connectivity-and-v2x.md](./modules/06-connectivity-and-v2x.md) |
| 07 | OTA and Software Lifecycle | [modules/07-ota-and-software-lifecycle.md](./modules/07-ota-and-software-lifecycle.md) |
| 08 | Diagnostics and Vehicle Health | [modules/08-diagnostics-and-vehicle-health.md](./modules/08-diagnostics-and-vehicle-health.md) |
| 09 | Security, Isolation and Trust | [modules/09-security-isolation-and-trust.md](./modules/09-security-isolation-and-trust.md) |

## 6. Cross-verification audits

Independent verifier agents audit a peer producer's deliverables for missing use cases, weak quantitative data, missing diagrams, broken IDs and standards alignment; findings and applied fixes are recorded under [audits/](./audits/README.md).

## 7. Engineering guardrails (unchanged from prior sessions)

- `research/` is a **frozen** 289-record evidence corpus (`research/book/` 45 chapters); never rewrite it for convenience. Bridge citations are tracked in [Two-Book Strategy and Improvement Plan](../../docs/BOOK_STRATEGY_AND_IMPROVEMENT_PLAN.md).
- `.opencode/`, `.specify/`, `Task.md`, `docs/SPEC_KIT_V_MODEL_PLAYBOOK.md` and every prompt/AI-agent-specific Markdown file stay **local-only** (untracked + ignored); no links to them in published docs.
- **Zero** forbidden proprietary organisation exact-token references; neutral AUTOSAR, ISO, UNECE and public-source citations only (`cockpit` substring is allowed).
- All numeric thresholds not taken from a cited standard or datasheet are marked *(illustrative)* or *(assumption)*.
- All Mermaid diagrams must parse under `node scripts/validate-mermaid.mjs`; all relative links resolve under `node scripts/check_repo.mjs`; level chains pass `node scripts/validate-level-chains.mjs`.
