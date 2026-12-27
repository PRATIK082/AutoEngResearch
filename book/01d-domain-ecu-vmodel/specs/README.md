# Flagship Spec Kit + v-model Feature Specifications

Three cross-domain feature specifications demonstrate the complete local [Spec Kit + v-model v0.7.2](https://github.com/leocamello/spec-kit-v-model) artifact chain: `specification.md`, `plan.md`, `tasks.md`, `design.md`, `traceability-matrix.md`, and `level-chain.md`. Each carries the 8 mandatory requirement types, `**Status**: Approved` gates, `Implements` directives pairing `ATP`/`STP`/`ITP`/`UTP` artefacts, Mermaid block/flow/sequence/state views, `## Reality Cross-Check`, and `## References`.

| Spec | Scope | Canonical ECU anchors | Primary regulatory / standard anchor |
|---|---|---|---|
| [101-hv-battery-thermal-safety](./101-hv-battery-thermal-safety/specification.md) | HV battery thermal runaway detection, isolation, contactor opening and cooling escalation | `ECU-PT-BMS`, `ECU-PT-MCU`, `ECU-EN-DCDC`, `ECU-EN-CTHERM`, `ECU-CH-BBW` | UN R100 05 series, ISO 26262-9:2018, ISO 15118-20 |
| [102-sdv-ota-rollback-campaign](./102-sdv-ota-rollback-campaign/specification.md) | OTA campaign orchestration, A/B slot activation, RXSWIN and safe rollback | `ECU-SY-OTA`, `ECU-SY-SEC`, `ECU-NW-CGW`, `ZCU-FL`, `HPC-CENTRAL` | UN R156 **01 series**, ISO 24089:2023, AUTOSAR AP R26-11 UCM/V-UCM |
| [103-adas-fail-operational-mrm](./103-adas-fail-operational-mrm/specification.md) | ADAS/ADS fault detection, minimal-risk manoeuvre, braking and steering fallback | `ECU-AD-*`, `ECU-CH-BBW`, `ECU-CH-EPS`, `ECU-SY-SAFE` | ISO 21448:2022 (SOTIF), ISO 26262, UN R152 |

## Spec Kit + v-model conventions used

- Ordered artefact production: specification → acceptance → traceability → system design → system test → hazard analysis → architecture design → integration test → module design → unit test → plan → tasks → implement.
- ID schema: `REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP`, with bidirectional trace links back to [domain V-Model documents](../domains/README.md), [per-ECU dossiers](../ecus/README.md), and the [153-entry canonical catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md).
- Local Spec Kit + v-model CLI and prompts remain untracked/ignored; public artefacts stand alone and never link to local-only paths.

See also: [../README.md](../README.md), [../audits/README.md](../audits/README.md), [../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md).
