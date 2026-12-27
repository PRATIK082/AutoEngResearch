# ECU-ZC-REF ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-zc-ref.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-zc-ref.md).

# ECU-ZC-REF — Zone Controller Baseline Software Package Reference: Per-ECU V-Model Dossier

**Canonical ID:** `ECU-ZC-REF` — Zone Controller (baseline package `ecus/zone-controller`) (DERIVED / existing, [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §8, domain D7)  
**Layer:** `01d` living engineering handbook — per-ECU deep dossier for a **software baseline, not a standalone hardware ECU** *(assumption per [D7 domain derivation](../domains/07-zonal-gateways-and-hpc.md) §3.6, §8)*  
**Baseline:** [D7 domain derivation](../domains/07-zonal-gateways-and-hpc.md) · [D7 web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) · [SDV V-Model Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [legacy zone-controller handbook](../../../ecus/zone-controller/README.md) · [host `ZCU-FL`](./zcu-fl.md)  
**Host / SoC class:** `ZCU-FL` zone application MCU class with independent lockstep safety island *(shared silicon; no second hardware box)*  
**Stack / safety / placement:** AUTOSAR CP R24-11 (COM/PduR, CanSM/LinSM, E2E, SecOC, SOME/IP Serializer, Dcm/Dem, BswM, WdgM); ASIL-B *(illustrative)* baseline on ASIL-D capable `ZCU-FL`; G2 software baseline with no independent G1/G4 path  
**Input provenance:** `DERIVED (existing)` from `USER-##` architecture baselines, `WEB-A##`/`WEB-B##` D7 evidence corpus, legacy `ecus/zone-controller` package, and standards primary sources accessed 2026-12-26  
**Status:** `**Status**: Approved` V-Model chain (`DOM` → `SYS.1` → `HAZ` → `SYS.2` → `HWE` → `SWE.1` → `SWE.2` → `SWE.3` → `SWE.4`)  
**Research date / access date:** 2026-12-26

---

## 1. Working Concept, Placement and Envelope

### 1.1 Working concept (SYS.1 / SYS.2)

`ECU-ZC-REF` is the **canonical software baseline reference** for zone-controller functionality migrated from the legacy `ecus/zone-controller` handbook into an SDV zonal architecture. Its governing variant-consolidation rule from [D7 domain derivation](../domains/07-zonal-gateways-and-hpc.md) §3.6 and §8 is explicit: **`ECU-ZC-REF` is always a software baseline hosted on `ZCU-FL`, never a second hardware box** *(assumption)*. It owns no separate bill of materials, no separate supply or clock domain, and no independent G1/G4 safety path; it inherits `ZCU-FL` degraded-zone safe state and shares the host's lockstep safety island, eFuse drivers, CAN FD/LIN transceivers, 100/1000BASE-T1 PHY and HSM.

Functionally, the baseline consolidates four legacy capability groups into the `ZCU-FL` Classic Platform partition: regional body I/O and rim PDU abstraction, zonal eFuse/power-mode supervision, CP signal-to-PDU/SOME/IP gateway translation with E2E/SecOC, and baseline UDS/Dem plus A/B update staging. Its external diagnostic path is terminated by `ECU-NW-DIAG` (ISO 13400-2:2025 DoIP with optional TLS 3496 and `0xE0` central-security activation) and routed through `ECU-NW-CGW`; `ECU-ZC-REF` itself implements the target-side UDS ISO 14229-1:2026 responder with `0x29` Authentication preferred over `0x27` SecurityAccess, and exposes diagnostic data to SOVD (ISO 17978-1:2026 / ISO 17978-3:2026) only through the SOVD Classic Diagnostic Adapter on `HPC-CENTRAL`.

Four named software components realise the baseline:

| SWC ID | Name | AUTOSAR partition | Legacy mapping | Safety / security target *(illustrative)* |
|---|---|---|---|---|
| `SWC-ZC-RIM-IO` | Rim I/O Abstraction & Body PDU Adapter | CP R24-11 SWC above RTE + COM/PduR | `SWC-ZC-IO` | ASIL-B / SecOC on rim PDUs |
| `SWC-ZC-PWR-EFUSE` | Zonal eFuse, Wake Attribution & Load Shedding | CP R24-11 SWC + `BswM`/`EcuM` + eFuse driver | `SWC-ZC-POWER` | ASIL-B(D) supporting `ZCU-FL` safety island |
| `SWC-NW-S2S-TRANS` | Baseline PDU Gateway & Signal-to-Service Translation | CP R24-11 Translation SWC + SOME/IP Serializer + E2E | `SWC-ZC-GATEWAY` | ASIL-B(D) *(decomposed)* / E2E + SecOC |
| `SWC-ZC-BASE-UPDATE` | Baseline UDS/Dem Responder & A/B Update Staging | CP R24-11 `Dcm`/`Dem` + flash bootloader + HSM API | `SWC-ZC-UPDATE` + baseline `Dcm/Dem` | ASIL-B / SEC |

Operating principle: on authenticated wake (`UC-ZC-001`), `SWC-ZC-PWR-EFUSE` attributes the wake source and enables eFuse groups in a bounded sequence with current/voltage/temperature read-back; invalid inrush or short-circuit trips the channel and suppresses non-safety comfort loads while `ZCU-FL`'s independent safety island preserves local brake/steer/HV supervision. `SWC-ZC-RIM-IO` debounces hardwired inputs and LIN/PWM outputs and publishes mapped body PDUs with AUTOSAR E2E protection. `SWC-NW-S2S-TRANS` translates CP ISignal-PDUs to SOME/IP events and recomputes E2E CRC/MAC after the byte-layout change per AUTOSAR CP R24-11 §6.16.5; a CRC mismatch inhibits forwarding and substitutes the configured safe default. `SWC-ZC-BASE-UPDATE` handles target-side UDS sessions, `0x29`/`0x27` authorisation and A/B slot staging under `ECU-SY-UCM` campaign control, then restores `0x85 01`/`0x28 01` on session end or timeout. On `ZoneHeartbeat` 3-miss / 60 ms debounce *(illustrative)* or host power fault, the baseline enters the inherited `ZCU-FL` degraded-zone state; G1/G4 safety islands retain braking, steering, restraint and HV contactor paths locally.

```mermaid
flowchart LR
  RIM["Rim hardwired LIN and CAN FD body devices"]
  FL["ZCU-FL host ASIL-D safety island and eFuse drivers"]
  REF["ECU-ZC-REF baseline software on ZCU-FL"]
  CGW["ECU-NW-CGW and ECU-NW-DIAG"]
  HPC["HPC-CENTRAL UCM SOVD and VHM"]
  SAFE["ECU-SY-SAFE independent safe-state gate"]
  RIM -->|"PWM ADC LIN and CAN FD PDUs"| FL
  FL --> REF
  REF -->|"SOME-IP zone state and E2E"| CGW
  CGW -->|"UDS target requests"| REF
  REF -->|"A-B update status and Dem"| HPC
  REF -->|"Supervision only no actuator authority"| SAFE
  SAFE -->|"Degraded-zone safe state"| FL
```

Traces `DOM-NW-001`, `SYS1-NW-001`, `UC-NW-002`, `REQ-NW-FR-001`, `REQ-NW-FR-002`, `REQ-NW-CFG-001`.

### 1.2 Placement gate decision G1–G5 and variant consolidation rule

Placement gates follow [sdv-architecture-overview.md](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) §4 and [D7 domain derivation](../domains/07-zonal-gateways-and-hpc.md) §1, §8. `ECU-ZC-REF` resolves to **G2 only** — a software baseline on `ZCU-FL` with **no independent G1/G4 path**.

| Gate | Criterion | Application to `ECU-ZC-REF` |
|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms *(illustrative)*, fail-safe actuator loop | **Excluded.** Safety loops stay on `ZCU-FL` lockstep island and G1 safety ECUs; baseline SWCs never bypass the island. |
| `G2` | Regional I/O, LIN/CAN FD rim, local power switching | **Primary.** Legacy BCM I/O, eFuse channel control and rim PDU gateway execute here as `ZCU-FL` software. |
| `G3` | Cross-zone fusion, orchestration, OTA campaign, service discovery | **Boundary only.** SOME/IP-SD offers and OTA campaign authority reside on `HPC-CENTRAL`/`ECU-NW-CGW`; baseline consumes signed manifests. |
| `G4` | Safety redundancy / variant portability | **Inherited only.** Uses `ZCU-FL` safety island and independent `ECU-SY-SAFE` gate; adds no redundant hardware. |
| `G5` | Legacy certified black-box algorithm | **Boundary only.** Migrates legacy body I/O and gateway PDUs, not a certified black-box powertrain/ADS algorithm. |

**Variant consolidation rule (normative for this dossier):** for `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001`, `ECU-ZC-REF` is instantiated as a **build-time configuration of the `ZCU-FL` CP software image**, selected by the signed `VariantManifest`. No second physical controller, separate ECU address in the diagnostic gateway map, or separate power supply is allocated. Its `Dem` events and DTCs are reported under the `ZCU-FL` diagnostic identity, while its SWC IDs remain traceable in the V-model chain.

```mermaid
flowchart TD
  START["Legacy or new zonal function"]
  G1{"ASIL-D actuator loop with FTTI under 20 ms"}
  G2{"Regional I-O rim bus or eFuse channel"}
  G3{"Cross-zone fusion or campaign orchestration"}
  G4{"Independent redundant hardware path"}
  EDGE["G1 keep on ZCU-FL safety island or G1 ECU"]
  ZONE["G2 consolidate into ECU-ZC-REF baseline on ZCU-FL"]
  HPCG["G3 allocate to HPC-CENTRAL and ECU-NW-CGW"]
  INH["G4 inherit ZCU-FL safety island no second box"]
  START --> G1
  G1 -->|"Yes"| EDGE
  G1 -->|"No"| G2
  G2 -->|"Yes"| ZONE
  G2 -->|"No"| G3
  G3 -->|"Yes"| HPCG
  ZONE --> INH
```

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation | Evidence / status |
|---|---|---|
| Host | `ZCU-FL` (front-left zone controller), shared with `SWC-ZC-RIM-IO`, `SWC-ZC-HB-SUP`, `SWC-ZC-PWR-EFUSE` | [D7 derivation](../domains/07-zonal-gateways-and-hpc.md) §8; [legacy handbook](../../../ecus/zone-controller/README.md) §2 |
| SoC class | Zone application MCU plus independent lockstep safety island, 2× CAN FD + LIN, 1000BASE-T1 TC10 PHY, eFuse drivers, HSM, PMIC *(illustrative class; no second hardware box)* | [D7 derivation](../domains/07-zonal-gateways-and-hpc.md) §8; [D7 web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §4 |
| OS / stack | AUTOSAR CP R24-11: COM/PduR, CanSM/LinSM, E2E Transformer, SecOC, SOME/IP Serializer, Dcm/Dem, BswM, EcuM, WdgM, StbM | AUTOSAR CP R24-11 — accessed 2026-12-26 |
| Bus / PHY | CAN FD 64-byte payload per ISO 11898-1:2024 *(operating <= 2 Mbit/s body bus, assumption)*, LIN per ISO 17987, 100/1000BASE-T1 per IEEE 802.3bw/bp, SOME/IP + SOME/IP-SD | ISO 11898-1:2024 [URL](https://www.iso.org/standard/86384.html) — accessed 2026-12-26 |
| Electrical | Shared `ZCU-FL` supply; baseline incremental quiescent <= 2 mA *(illustrative)* within <= 5 mA per-ZCU target *(illustrative)*; LV 124 / ISO 16750 transients, UN R10 EMC | `REQ-NW-ENV-002`, `REQ-NW-ENV-003`; variant test plan pending |
| Thermal / power | Shared `ZCU-FL` 6–10 W typical / 16 W peak during eFuse inrush *(illustrative)*; no separate thermal envelope | [D7 web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §4 |
| Memory budget | <= 40 % of `ZCU-FL` application MCU flash/RAM *(illustrative)*; 512-entry PDU routing table *(illustrative)* | Calibration ledger pending |

### 1.4 Variant applicability and legacy consolidation

| Variant | `ECU-ZC-REF` baseline configuration |
|---|---|
| `VAR-CEV-001` (battery electric) | Full legacy body I/O and eFuse channel map on `ZCU-FL`, CAN FD/LIN ↔ SOME/IP S2S translation, `0x29` Authentication for baseline UDS write/flash, HVIL supervision remains on G1 local path. |
| `VAR-PSUV-001` (premium ICE / PHEV) | Same baseline plus additional legacy body comfort PDUs and G5 allowlist boundary for certified powertrain black-box traffic *(assumption)*. |
| `VAR-CVAN-001` (commercial van) | Reduced SOME/IP service catalogue, extended LIN and high-channel-count eFuse groups, optional `0x27` legacy compatibility *(assumption)*. |

| Legacy SWC (`ecus/zone-controller`) | Consolidated canonical SWC | Consolidation decision |
|---|---|---|
| `SWC-ZC-IO` | `SWC-ZC-RIM-IO` | Re-hosted on `ZCU-FL`; E2E/SecOC added for SDV rim PDU boundary. |
| `SWC-ZC-POWER` | `SWC-ZC-PWR-EFUSE` | Re-hosted on `ZCU-FL`; wake attribution and heartbeat debounce aligned with `SWC-ZC-HB-SUP`. |
| `SWC-ZC-GATEWAY` | `SWC-NW-S2S-TRANS` | Baseline instance of AUTOSAR CP Translation SWC; cross-zone authority moved to `ECU-NW-CGW`. |
| `SWC-ZC-UPDATE` | `SWC-ZC-BASE-UPDATE` | A/B staging and rollback retained; campaign authority moved to `ECU-SY-UCM` on `HPC-CENTRAL`. |

---

## 2. Use Cases and Mandatory Requirement Catalogue

### 2.1 Use cases (`UC-ZC-*`)

| UC ID | Use case | Actors | Trigger | Main flow | Postcondition | Trace |
|---|---|---|---|---|---|---|
| `UC-ZC-001` | Authenticated wake and eFuse rail sequencing | Wake source, `SWC-ZC-PWR-EFUSE`, `ZCU-FL` safety island | PEPS/door or scheduled timer *(assumption)* | Wake attribution → eFuse group soft-start with current read-back → power-mode ack to `ECU-NW-CGW` | `ZCU-FL` rails stable; safety island active | `UC-NW-001`, `REQ-NW-ENV-002` |
| `UC-ZC-002` | Rim I/O and body PDU aggregation | `SWC-ZC-RIM-IO`, rim sensors/actuators | Hardwired/LIN/CAN FD input change | Debounce → sensor plausibility → E2E-protected body PDU → safe-default substitution on invalid frame | Zone state published; no invalid PDU forwarded | `UC-NW-002`, `REQ-NW-FR-001` |
| `UC-ZC-003` | Baseline S2S PDU translation | `SWC-NW-S2S-TRANS`, `ECU-NW-CGW` | ISignal-PDU or SOME/IP event | E2E/SecOC check → COM translation → SOME/IP serialization → E2E CRC/MAC recompute | AP consumer sees valid event; CP actuator sees valid PDU | `UC-NW-003`, `REQ-NW-FR-002` |
| `UC-ZC-004` | Baseline UDS/Dem target diagnostics | `ECU-NW-DIAG`, `SWC-ZC-BASE-UPDATE` | Routed UDS `0x22`/`0x19`/`0x2E` via `ECU-NW-CGW` | `0x29` role check → DID/RID allowlist → response + own `Dem` event | Target diagnostics served under `ZCU-FL` identity; no fabricated peer DTC | `UC-NW-010`, `REQ-NW-DIAG-003` |
| `UC-ZC-005` | A/B baseline software update with rollback | `ECU-SY-UCM`, `SWC-ZC-BASE-UPDATE` | Signed campaign manifest | `0x10 0x02`, `0x28`, `0x85 02` → inactive slot staging → HSM signature check → `0x85 01`/`0x28 01` restore → trial boot | Active slot valid or last-known-good retained | `UC-NW-011`, `NFR-SDV-004` |
| `UC-ZC-006` | Degraded-zone safe state on heartbeat or eFuse fault | `ZCU-FL` safety island, `ECU-SY-SAFE` | 3-miss / 60 ms heartbeat *(illustrative)* or eFuse trip | Inhibit comfort loads → safe-default rim outputs → inherit `ZCU-FL` degraded state → report own `Dem` DFC | Brake/steer/HV loops unaffected locally | `UC-NW-006`, `ALG-SDV-002` |

### 2.2 Mandatory requirement types (32 rows)

All eight mandatory types from [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) §3 are covered. Every unsourced numeric value is marked *(illustrative)* or *(assumption)*. **Status**: Approved for the requirement baseline; pending OEM HARA/TARA and `ZCU-FL` integration sign-off on all illustrative values.

#### 2.2.1 Functional requirements

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZC-FR-001` | `ECU-ZC-REF` shall aggregate regional CAN FD/LIN rim signals and expose zone state as SOME/IP events; an invalid PDU shall be substituted by a configured safe default, never forwarded. | HIL injection of corrupt PDU; verify safe-default substitution and own `Dem` event. | ASIL-B / P1 | `REQ-NW-FR-001`; `SWC-ZC-RIM-IO` | [D7 derivation](../domains/07-zonal-gateways-and-hpc.md) §3.1 |
| `REQ-ZC-FR-002` | The baseline shall translate between CP signal-based PDUs and AP SOME/IP services via the CP Translation SWC, preserving payload serialisation and recomputing E2E CRC/MAC after layout change. | CP-to-AP and AP-to-CP conformance test (`STS_S2S_00001`). | ASIL-B(D) *(illustrative)* / P1 | `REQ-NW-FR-002`, `REQ-NW-IF-003`; `SWC-NW-S2S-TRANS` | AUTOSAR CP R24-11 Layered Software Architecture [URL](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) — accessed 2026-12-26 |
| `REQ-ZC-FR-003` | `SWC-ZC-PWR-EFUSE` shall control zonal eFuse groups with soft-start, current/voltage/temperature monitoring, overcurrent trip and wake-source attribution on the shared `ZCU-FL` hardware. | eFuse inrush and short-circuit bench test with channel read-back. | ASIL-B(D) *(illustrative)* / P1 | `UC-ZC-001`, `REQ-NW-ENV-002` | [legacy handbook](../../../ecus/zone-controller/README.md) §1; [D7 derivation](../domains/07-zonal-gateways-and-hpc.md) §8 |
| `REQ-ZC-FR-004` | The baseline shall provide target-side UDS/Dem handling and A/B update staging under `ECU-SY-UCM` without creating a separate diagnostic identity or second hardware ECU *(assumption)*. | Diagnostic address map and campaign integration test. | ASIL-B / P1 | `REQ-NW-CFG-001`; `SWC-ZC-BASE-UPDATE` | AUTOSAR CP R24-11 Dcm; [D7 derivation](../domains/07-zonal-gateways-and-hpc.md) §3.6 |

#### 2.2.2 Performance and timing requirements

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZC-PERF-001` | `ZoneHeartbeat` shall be emitted at 20 ms period with 3 consecutive missed frames / 60 ms debounce before zone degradation *(illustrative)*. | Timestamped heartbeat-loss HIL test. | ASIL-D supporting *(illustrative)* / P1 | `REQ-NW-PERF-003`; `ZCU-FL` | [D7 derivation](../domains/07-zonal-gateways-and-hpc.md) §3.2 |
| `REQ-ZC-PERF-002` | eFuse overcurrent trip and load shedding shall react within 10 ms *(illustrative)* while preserving independent `ZCU-FL` safety-island supply. | Current-step trip bench with safety-rail voltage trace. | ASIL-B(D) *(illustrative)* / P1 | `REQ-ZC-FR-003` | Engineering budget *(illustrative)* |
| `REQ-ZC-PERF-003` | Baseline S2S translation and PDU routing shall add <= 1.2 ms per direction *(illustrative)*; body CAN FD bus load <= 45 % at 2 Mbit/s data phase *(illustrative)*. | WCET trace and worst-case traffic-matrix bus-load measurement. | ASIL-B(D) / P2 | `REQ-NW-PERF-002` | [D7 derivation](../domains/07-zonal-gateways-and-hpc.md) §3.2 |
| `REQ-ZC-PERF-004` | Power-mode transition shall complete within 200 ms *(illustrative)* and wake propagation to `HPC-CENTRAL` <= 250 ms *(illustrative)*. | Wake and mode-transition latency bench. | QM / P2 | `REQ-NW-PERF-003` | [legacy handbook](../../../ecus/zone-controller/README.md) §5 |

#### 2.2.3 Safety requirements (ISO 26262:2018)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZC-SF-001` | Baseline faults, eFuse trips or rim bus-off shall not remove braking, steering, airbag, HV contactor or propulsion-inhibition paths; those loops remain on G1/G4 safety islands with independent supply and clock. | FMEA/FTA + HIL power-cut of `ZCU-FL` application rail; verify local actuator path intact. | ASIL-D *(context from `ZCU-FL`)* / P1 | `REQ-NW-SF-001`, `HAZ-ZC-001` | ISO 26262:2018 [URL](https://www.iso.org/standard/68383.html) — accessed 2026-12-26 |
| `REQ-ZC-SF-002` | `ZCU-FL` safety island shall implement lockstep/program-flow monitoring and dual-inverted safety state detection within FTTI <= 20 ms *(illustrative)*; baseline SWCs shall not write directly to safety-state storage. | Fault injection on lockstep core and safety-state storage; API isolation audit. | ASIL-D *(host)* / P1 | `REQ-NW-SF-002`; `HAZ-ZC-001` | ISO 26262-9:2018 Clause 5.4.9/Table 1 — accessed 2026-12-26 |
| `REQ-ZC-SF-003` | Invalid rim PDU or E2E/SecOC failure shall be substituted by configured safe default within one scheduling cycle *(illustrative: 10 ms)*, never forwarded to actuators. | E2E CRC/counter/DataID fault injection. | ASIL-B(D) *(illustrative)* / P1 | `REQ-ZC-FR-001`, `REQ-ZC-PERF-003` | AUTOSAR E2E Transformer — accessed 2026-12-26 |
| `REQ-ZC-SF-004` | Freedom from interference shall be preserved between baseline QM/ASIL-B SWCs and `ZCU-FL` ASIL-D island by memory partitioning, WdgM supervision and TSN class-A separation. | FFI audit and resource-starvation stress test. | ASIL-B(D) *(illustrative)* / P1 | `REQ-NW-SF-004`; `HAZ-ZC-001` | ISO 26262-9:2018 — accessed 2026-12-26 |

#### 2.2.4 Security requirements (ISO/SAE 21434, UN R155/R156)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZC-SEC-001` | Baseline CAN FD PDU groups shall carry AUTOSAR SecOC MAC and freshness counter; tampered or replayed frames shall be dropped and counted. | Wire capture + replay injection on rim CAN FD. | SEC / P1 | `REQ-NW-SEC-002` | AUTOSAR FO R24-11 SecOC; ISO/SAE 21434:2021 — accessed 2026-12-26 |
| `REQ-ZC-SEC-002` | Target-side UDS write, actuator and flash services shall require `0x29` Authentication (preferred over `0x27` SecurityAccess), standstill < 5 km/h *(illustrative)* and voltage checks; `0x27` is restricted to documented legacy G5 compatibility. | Unauthenticated `0x2E`/`0x2F`/`0x31`/`0x34` return NRC `0x33`/`0x34` *(illustrative)*. | ASIL-B / SEC / P1 | `REQ-NW-SEC-003`; `ECU-NW-DIAG` | ISO 14229-1:2026 [URL](https://www.iso.org/standard/87962.html) — accessed 2026-12-26 |
| `REQ-ZC-SEC-003` | Baseline software update shall verify HSM-backed signature and anti-rollback counter before slot activation and restore `0x85 01`/`0x28 01` on abort or timeout. | Tampered image and downgrade attack tests; forced abort test. | SEC / P1 | `REQ-ZC-FR-004`, `UC-ZC-005` | UN R156 01 series (in force 2026-06-04); ISO 21434 |
| `REQ-ZC-SEC-004` | No baseline SWC shall expose a direct OBD/DoIP socket or SOVD HTTP endpoint; external diagnostics and SOVD classic-adapter requests shall arrive only via `ECU-NW-DIAG` and `ECU-NW-CGW` with allowlisted logical addressing. | Port scan and negative routing test from OBD. | SEC / P1 | `REQ-ZC-SEC-002`; `ECU-NW-DIAG` | ISO 13400-2:2025 (TLS 3496 optional, `0xE0` central security); ISO 17978-3:2026 — accessed 2026-12-26 |

#### 2.2.5 Diagnostics requirements (UDS / DoIP / DTC / DID / RID)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZC-DIA-001` | As a UDS target behind `ECU-NW-DIAG`/DoIP, the baseline shall support `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27` (legacy), `0x28`, `0x29`, `0x2E`, `0x2F`, `0x31`, `0x3E`, `0x85` under the `ZCU-FL` diagnostic identity. | Target-side UDS service matrix via routed DoIP and UDSonCAN. | ASIL-B / P1 | `REQ-NW-DIAG-002`; `SWC-ZC-BASE-UPDATE` | ISO 14229-1:2026; ISO 15765-2 — accessed 2026-12-26 |
| `REQ-ZC-DIA-002` | The baseline shall report its own `Dem` DFCs for eFuse trip, rim PDU E2E/SecOC loss, heartbeat loss and route CRC mismatch, with freeze frame and StbM timestamp; it shall **not** fabricate peer-ECU DTCs. | Branch disconnect test; verify own DFC + receiver-side generic `U0140-87` *(illustrative OEM mapping)* only on affected receiver. | ASIL-B / P2 | `REQ-NW-DIAG-003`; `HAZ-ZC-001` | [D7 derivation](../domains/07-zonal-gateways-and-hpc.md) §3.5, §9 |
| `REQ-ZC-DIA-003` | During OTA campaigns the baseline shall honor `0x28` CommunicationControl and `0x85 02` DTC suspension for its own subsystem only, and guarantee `0x85 01`/`0x28 01` restoration within <= 5 s *(illustrative)* of session end or timeout. | Campaign abort fault injection with `Dem` retention audit for safety events. | ASIL-B / P1 | `REQ-ZC-FR-004`, `REQ-ZC-SF-004` | UN R156 01 series; ISO 14229-1:2026 |
| `REQ-ZC-DIA-004` | Diagnostic data exposed to SOVD shall be mediated by the `ECU-NW-DIAG` SOVD Classic Diagnostic Adapter with OAuth role-to-`0x29` mapping; the baseline shall not accept OAuth tokens directly. | SOVD `/faults` read + direct-token denial test. | QM / SEC / P2 | `REQ-DIAG-IF-003`; `ECU-NW-DIAG` | ISO 17978-1:2026; ISO 17978-3:2026 — accessed 2026-12-26 |

#### 2.2.6 Configuration and variant requirements

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZC-CFG-001` | `ECU-ZC-REF` shall be instantiated as a software baseline on `ZCU-FL` for `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001`, never as a second hardware box *(assumption)*. | Variant BOM, partition manifest and diagnostic address map review. | QM / P2 | `REQ-NW-CFG-001` | [D7 derivation](../domains/07-zonal-gateways-and-hpc.md) §3.6, §8 |
| `REQ-ZC-CFG-002` | The baseline shall load a CRC-protected static PDU route table with signed update and last-known-good fallback; a CRC mismatch shall inhibit forwarding. | Corrupt route-table NVM bench test. | ASIL-B(D) / P1 | `REQ-NW-CFG-003` | [D7 derivation](../domains/07-zonal-gateways-and-hpc.md) §3.6 |
| `REQ-ZC-CFG-003` | eFuse channel map, LIN cluster schedule, rim DID catalogue and `0x27`/`0x29` security-level assignment shall be derived from the signed `VariantManifest` with VIN/variant hash binding. | Variant-swap bench test and CRC audit. | ASIL-B / SEC / P2 | `REQ-ZC-CFG-001` | UN R156 01 series; [legacy handbook](../../../ecus/zone-controller/README.md) §2 |

#### 2.2.7 Interface requirements

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZC-IF-001` | `VehicleSpeed` (20 ms period, 100 ms timeout *(illustrative)*), `ZoneHeartbeat`, `DoorLockCommand` *(illustrative)* and `eFuseStatus` shall carry AUTOSAR E2E CRC, alive counter and DataID; CAN FD 64-byte payload per ISO 11898-1 and LIN at 20 kbit/s per ISO 17987. | E2E profile conformance check; bus-load measurement. | ASIL-B(D) / P1 | `REQ-NW-IF-001` | ISO 11898-1:2024 [URL](https://www.iso.org/standard/86384.html); ISO 17987 — accessed 2026-12-26 |
| `REQ-ZC-IF-002` | SOME/IP and SOME/IP-SD services shall use big-endian wire serialisation per AUTOSAR SOME/IP protocol; OfferService/SubscribeEvent and eventgroups shall be gated by `BswM`/PNC state. | SOME/IP conformance capture of header, serialisation and SD entries. | ASIL-B / P1 | `REQ-NW-IF-002`; `SWC-NW-S2S-TRANS` | AUTOSAR FO R24-11 SOME/IP Protocol [URL](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf) — accessed 2026-12-26 |
| `REQ-ZC-IF-003` | CP/AP interoperability shall use the Translation Software Component in CP with PortInterfaces and SOME/IP serialisation; IEEE 1722 TSCF/NTSCF ACF tunneling is a forward-compatible option only *(DRAFT / CDD-only limitation)*. | AP-CP S2S system test and ACF subtype check where enabled. | ASIL-B / P1 | `REQ-NW-IF-003` | AUTOSAR CP R24-11 `IEEE1722Tp` SWS [URL](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_IEEE1722TransportLayer.pdf) — accessed 2026-12-26 |
| `REQ-ZC-IF-004` | Baseline events shall consume `StbM` time distributed by `ECU-NW-TSYNC` over IEEE 802.1AS-2025 and provide a CAN time-sync reference where configured. | BMCA convergence and cross-node timestamp offset test. | ASIL-B / P2 | `REQ-NW-IF-004` | IEEE 802.1AS-2025 [URL](https://standards.ieee.org/ieee/802.1AS/11968) — accessed 2026-12-26 |

#### 2.2.8 Environmental, EMC, thermal and power requirements

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZC-ENV-001` | The baseline shall operate within `ZCU-FL` power and thermal envelope *(illustrative: 6–10 W typical, 16 W peak during eFuse inrush)* with no separate cooling provision. | Bench power and thermal soak on `ZCU-FL` hardware. | QM / P2 | `REQ-NW-ENV-001` | [D7 web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §4 |
| `REQ-ZC-ENV-002` | Parked quiescent contribution <= 2 mA *(illustrative)* within <= 5 mA per-ZCU target *(illustrative)* using TC10 sleep on 1000BASE-T1 PHYs and partial networking on CAN FD. | Quiescent-current measurement after sleep timer expiry. | QM / P2 | `REQ-NW-ENV-002` | `NFR-SDV-003` *(illustrative)* |
| `REQ-ZC-ENV-003` | Shared `ZCU-FL` hardware shall meet UN R10 EMC, ISO 16750 environmental/electrical load and LV 124 component requirements *(variant-specific test plan pending)*; safety and consumer trunks remain physically separated. | EMC chamber, thermal cycling, supply transient and load-dump tests. | ASIL-D supporting / P2 | `REQ-NW-ENV-003` | UN R10; ISO 16750; LV 124 — accessed 2026-12-26 |

---

## 3. V-Model Chain with Paired ATP / STP / ITP / UTP

`**Status**: Approved`. Level labels follow [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §1.1 and Spec Kit + `spec-kit-v-model` v0.7.2 ID schema (`REQ`, `ATP`, `SYS`, `STP`, `HAZ`, `ARCH`, `ITP`, `MOD`, `UTP`). Local-only toolchain paths are referenced in plain code only. Every development artefact carries `**Status**: Approved` before its paired test plan executes, and every paired test artefact carries an explicit `**Implements**:` directive.

| Level | Artifact / ID | Requirement or design statement | Traced REQ IDs | Paired test | Gate | `**Implements**:` |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-ZC-001` | Legacy BCM I/O, power, gateway and update capability consolidated into `ECU-ZC-REF` software baseline on `ZCU-FL`; G2 placement, no second hardware box *(assumption)* | `REQ-ZC-CFG-001`, `DOM-NW-001`, `DOM-SDV-003` | `ATP-ZC-001` | **Status**: Approved | `REQ-NW-CFG-001`, `REQ-NW-FR-001` |
| `SYS.1` | `SYS1-ZC-001` | Use cases `UC-ZC-001`..`006`, zone availability, wake attribution and inherited degraded-zone safe state | `REQ-ZC-FR-001`..`004`, `REQ-ZC-PERF-001`..`004` | `ATP-ZC-002` | **Status**: Approved | `DOM-ZC-001`, `UC-NW-001`, `UC-NW-002` |
| `HAZ` | `HAZ-ZC-001` | Joint HARA/TARA: eFuse overcurrent causing loss of supply rail, invalid rim PDU forwarded, S2S E2E chain break, unauthorised UDS write, OTA restore failure; ASIL decomposition and FFI *(illustrative)* | `REQ-ZC-SF-001`..`004`, `REQ-ZC-SEC-001`..`004` | `ATP-ZC-003` | **Status**: Approved | `SYS1-ZC-001`, `HAZ-SY-001` |
| `SYS.2` | `SYS2-ZC-001` | Allocation of 4 baseline SWCs to `ZCU-FL` CP partition, shared safety island boundary, eFuse/PDU/route tables, `StbM` sync | `REQ-ZC-FR-001`..`003`, `REQ-ZC-IF-001`..`004` | `STP-ZC-001` | **Status**: Approved | `SYS1-ZC-001`, `SYS2-NW-001` |
| `SYS.2` | `SYS2-ZC-002` | Diagnostic identity unification under `ZCU-FL`, `0x29`/`0x27` target-side gate, A/B update staging and SOVD adapter boundary via `ECU-NW-DIAG` | `REQ-ZC-FR-004`, `REQ-ZC-DIA-001`..`004`, `REQ-ZC-SEC-002`..`004` | `STP-ZC-002` | **Status**: Approved | `HAZ-ZC-001`, `SYS2-NW-002` |
| `HWE` | `HWE-ZC-001` | Shared `ZCU-FL` lockstep safety island, 2× CAN FD + LIN, 1000BASE-T1 TC10 PHY, eFuse drivers, HSM, PMIC *(no hardware added for `ECU-ZC-REF`)* | `REQ-ZC-ENV-001`..`003`, `REQ-ZC-SF-001`..`002` | `STP-ZC-003` | **Status**: Approved | `SYS2-ZC-001`, `HWE-NW-001` |
| `SWE.1` | `SWE1-ZC-001` | SSR: E2E safe-default substitution, eFuse trip supervision, CRC route table, `0x29` role gate, `0x85 01`/`0x28 01` restore, own-`Dem` discipline | `REQ-ZC-DIA-001`..`004`, `REQ-ZC-SF-003` | `ITP-ZC-001` | **Status**: Approved | `SYS2-ZC-001`, `SYS2-ZC-002` |
| `SWE.2` | `ARCH-ZC-001` (`SWE2-ZC-001`) | AUTOSAR CP architecture: 4 baseline SWCs over RTE/VFB, COM/PduR, E2E Transformer, SecOC, SOME/IP Serializer, BswM/EcuM, Dcm/Dem, WdgM | `REQ-ZC-FR-001`..`004`, `REQ-ZC-IF-002` | `ITP-ZC-002` | **Status**: Approved | `SWE1-ZC-001` |
| `SWE.3` | `MOD-ZC-001` (`SWE3-ZC-001`) | Module design: debounce and safe-default state, eFuse sequencing, dual-inverted route CRC, S2S E2E recompute, A/B slot marker and restore timer | `REQ-ZC-PERF-001`..`004`, `REQ-ZC-CFG-002` | `UTP-ZC-001` | **Status**: Approved | `ARCH-ZC-001`, `HAZ-ZC-001` |
| `SWE.4` | `SWE4-ZC-001` | Code-level design: static allocation, bounded loops, explicit initialisation, MISRA C:2025 / CERT C guards, dual-inverted eFuse enable, no direct safety-state write | `REQ-ZC-SF-001`..`004`, `REQ-ZC-SEC-003` | `UTP-ZC-002` | **Status**: Approved | `MOD-ZC-001` |

**Bidirectional closure:** `ATP` verifies `DOM`/`SYS.1`/`HAZ` intent against the consolidation rule, ISO 26262 and HARA/TARA; `STP` verifies `SYS.2`/`HWE` allocation on shared `ZCU-FL` hardware; `ITP` verifies `SWE.1`/`SWE.2` RTE/BSW integration and routed UDS/SOVD boundary; `UTP` verifies `SWE.3`/`SWE.4` runnables and defensive code.

| Paired test ID | Level | `**Implements**:` | Verification focus | Method | Gate |
|---|---|---|---|---|---|
| `ATP-ZC-001` | Acceptance | `DOM-ZC-001` | Consolidation rule, variant matrix and no-second-box audit | BOM + partition manifest review | **Status**: Approved |
| `ATP-ZC-002` | Acceptance | `SYS1-ZC-001` | Wake, rim aggregation, S2S events, heartbeat debounce | Vehicle HIL scenario suite | **Status**: Approved |
| `ATP-ZC-003` | Acceptance | `HAZ-ZC-001` | HARA/TARA closure, FFI, eFuse trip and safe state | Fault-injection HIL + FFA | **Status**: Approved |
| `STP-ZC-001` | System | `SYS2-ZC-001` | Shared `ZCU-FL` allocation, E2E/SecOC, timebase | Integrated zone + network bench | **Status**: Approved |
| `STP-ZC-002` | System | `SYS2-ZC-002` | Routed UDS `0x29` vs `0x27`, SOVD boundary, A/B restore | DoIP + UDS + SOVD campaign bench | **Status**: Approved |
| `STP-ZC-003` | System | `HWE-ZC-001` | EMC, LV 124, thermal, quiescent, eFuse inrush | Environmental and power bench | **Status**: Approved |
| `ITP-ZC-001` | Integration | `SWE1-ZC-001` | COM/PduR/E2E/Dem/CanTp/PduR integration | SWC-BSW integration HIL | **Status**: Approved |
| `ITP-ZC-002` | Integration | `ARCH-ZC-001` | 4-SWC wiring, Translation SWC `STS_S2S_00001`, `ECU-NW-CGW` link | AP-CP S2S integration bench | **Status**: Approved |
| `UTP-ZC-001` | Unit | `MOD-ZC-001` | Debounce, eFuse sequencing, dual-inverted CRC, A/B marker | C/C++ unit harness, MC/DC | **Status**: Approved |
| `UTP-ZC-002` | Unit | `SWE4-ZC-001` | Bounded loops, static allocation, safe-default fallback | Static analysis + unit tests | **Status**: Approved |

```mermaid
flowchart LR
  DOM["DOM ZC 001"] --> SYS1["SYS1 ZC 001"]
  SYS1 --> HAZ["HAZ ZC 001"]
  HAZ --> SYS2["SYS2 ZC 001 and 002"]
  SYS2 --> HWE["HWE ZC 001 shared ZCU-FL"]
  SYS2 --> SWE1["SWE1 ZC 001"]
  SWE1 --> ARCH["ARCH ZC 001"]
  ARCH --> MOD["MOD ZC 001"]
  MOD --> SWE4["SWE4 ZC 001"]
  DOM -.-> ATP1["ATP ZC 001"]
  SYS1 -.-> ATP2["ATP ZC 002"]
  HAZ -.-> ATP3["ATP ZC 003"]
  SYS2 -.-> STP1["STP ZC 001 and 002"]
  HWE -.-> STP2["STP ZC 003"]
  SWE1 -.-> ITP1["ITP ZC 001"]
  ARCH -.-> ITP2["ITP ZC 002"]
  MOD -.-> UTP1["UTP ZC 001"]
  SWE4 -.-> UTP2["UTP ZC 002"]
```

```mermaid
flowchart LR
  subgraph CP["AUTOSAR CP R24-11 on shared ZCU-FL"]
    IO["SWC-ZC-RIM-IO"]
    PWR["SWC-ZC-PWR-EFUSE"]
    S2S["SWC-NW-S2S-TRANS baseline"]
    UPD["SWC-ZC-BASE-UPDATE"]
    RTE["RTE and VFB"]
    BSW["COM PduR CanSM LinSM E2E SecOC SOME-IP Serializer Dcm Dem BswM WdgM"]
  end
  subgraph HOST["ZCU-FL host boundary"]
    ISO["Lockstep ASIL-D safety island"]
    EF["eFuse drivers and rim PHYs"]
  end
  subgraph EXT["External boundary"]
    CGW["ECU-NW-CGW and ECU-NW-DIAG"]
    UCM["ECU-SY-UCM on HPC-CENTRAL"]
  end
  IO --> RTE
  PWR --> RTE
  S2S --> RTE
  UPD --> RTE
  RTE --> BSW
  BSW --> EF
  PWR -->|"Supervision only"| ISO
  UPD -->|"Own Dem DFC"| CGW
  S2S -->|"SOME-IP serialized events"| CGW
  UCM -->|"Signed campaign"| UPD
```

---

## 4. Per-SWC Design

Each SWC declares its CP/AP partitioning, interface/signal/service contract, scheduling and calibration, architecture flowchart, decision flowchart with explicit fail-safe branch, sequence diagram, and failure-mode/DTC contract. `**Status**: Approved` and `**Implements**:` directives apply per SWC to `ARCH-ZC-001` and `SWE1-ZC-001`.

### 4.1 `SWC-ZC-RIM-IO` — Rim I/O Abstraction & Body PDU Adapter

**Role:** AUTOSAR CP SWC above RTE migrating legacy `SWC-ZC-IO` body I/O abstraction: hardwired digital/analog acquisition, PWM outputs, LIN master framing, debounce, sensor plausibility and E2E-protected body PDUs. Invalid PDUs are substituted by configured safe defaults and never forwarded. **Safety/security:** ASIL-B / SecOC on rim PDU groups.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Hardware | Hardwired switch/analog inputs, PWM/LIN outputs, rim sensor frames | Debounced switch state, normalised analog value, actuator command | Hardware filter + 10 ms debounce *(illustrative)* |
| Network | `VehicleSpeed`, `DoorLockCommand`, rim body PDUs | E2E-protected ISignal-PDUs via COM/PduR | AUTOSAR E2E CRC, alive counter, DataID; SecOC on safety-adjacent groups |
| Safe state | E2E check fail, ADC out-of-range, LIN bus-off | Configured safe-default PDU + own `Dem` event | 3-miss debounce *(illustrative)*; no invalid PDU forwarded |

**Scheduling:** `Runnable_Rim_Read` 10 ms, `Runnable_Rim_Debounce` 10 ms, `Runnable_Rim_Write` 10 ms *(illustrative)*; WCET <= 0.3 ms per cycle *(illustrative)*. **Calibration:** debounce times, ADC plausibility limits, safe-default map per PDU, LIN schedule table.

```mermaid
flowchart TD
  subgraph HW["Rim hardware"]
    DI["Hardwired digital and analog inputs"]
    DO["PWM and LIN outputs"]
    LB["LIN and CAN FD rim transceivers"]
  end
  subgraph CORE["SWC-ZC-RIM-IO"]
    DEB["Debounce and plausibility"]
    MAP["Body signal to PDU mapping"]
    E2E["E2E protect and safe-default substitution"]
    OWN["Dem event emitter"]
  end
  subgraph BUS["ZCU-FL COM and PduR"]
    COM["COM ISignal-PDUs"]
  end
  DI --> DEB
  DEB --> MAP
  MAP --> E2E
  E2E --> COM
  COM --> E2E
  E2E --> DO
  E2E --> LB
  E2E -->|"Invalid PDU or bus-off"| OWN
```

```mermaid
flowchart TD
  START["Rim input or PDU received"]
  DB{"Debounce and plausibility pass"}
  E2{"AUTOSAR E2E CRC counter and DataID valid"}
  DEF{"Safe-default configured"}
  PUB["Publish E2E-protected body PDU"]
  SAFE["Substitute safe default inhibit output and emit own Dem DFC"]
  START --> DB
  DB -->|"No"| SAFE
  DB -->|"Yes"| E2
  E2 -->|"No"| DEF
  DEF -->|"Yes"| SAFE
  DEF -->|"No"| SAFE
  E2 -->|"Yes"| PUB
```

```mermaid
sequenceDiagram
  participant S as "Rim sensor or LIN device"
  participant IO as "SWC-ZC-RIM-IO"
  participant P as "PduR and E2E Transformer"
  participant D as "Own Dem manager"
  S->>IO: "Switch state and analog sample"
  IO->>IO: "Debounce and plausibility check"
  IO->>P: "ISignal-PDU with E2E CRC counter DataID"
  P-->>IO: "Zone state PDU from ECU-NW-CGW"
  IO->>S: "PWM or LIN actuator command"
  Note over S,D: "Fault injection: corrupted E2E CRC"
  P->>IO: "PDU with invalid E2E CRC"
  IO->>IO: "3-miss debounce expires"
  IO->>S: "Safe-default output"
  IO->>D: "Report own rim PDU E2E DFC"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| Invalid E2E CRC / counter / DataID | E2E Transformer status | Safe-default substitution, 3-miss debounce *(illustrative)* | `ZC_RIM_E2E_LOSS` via own `Dem`, readable by `0x19` |
| ADC out-of-range or stuck switch | Plausibility and debounce | Ignore channel, safe default | `ZC_RIM_INPUT_PLAUS` |
| LIN / rim CAN FD bus-off | `LinSM`/`CanSM` | Comfort loads off, safety island unaffected | `ZC_RIM_BUSOFF`; peer logs own `U0140-87` *(illustrative)* |

`**Implements**:` `SWE1-ZC-001`, `REQ-ZC-FR-001`, `REQ-ZC-SF-003`. **Status**: Approved.

### 4.2 `SWC-ZC-PWR-EFUSE` — Zonal eFuse, Wake Attribution & Load Shedding

**Role:** Migrates legacy `SWC-ZC-POWER` onto shared `ZCU-FL` hardware: eFuse/load-switch control with soft-start, current/voltage/temperature read-back, wake-source attribution, power-mode sequencing and load shedding. It never writes directly to the `ZCU-FL` ASIL-D safety-state storage. **Safety/security:** ASIL-B(D) supporting `ZCU-FL` safety island *(decomposition requires independent safety element and DFA)*.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Supply | KL30, wake line, PMIC/SBC status, eFuse ADC read-back | Channel enable/disable, soft-start slew, trip latch | Dual-inverted enable word with read-back |
| Network | Power-mode request from `HPC-CENTRAL`/`BswM`, `eFuseStatus` consumer | `eFuseStatus`, wake attribution, power-mode ack | E2E-protected PDU via COM/PduR |
| Safety boundary | Overcurrent, overtemperature, undervoltage | Shed comfort groups, preserve island supply | Trip within 10 ms *(illustrative)*; `Dem` event |

**Scheduling:** `Runnable_Pwr_Seq` 10 ms *(illustrative)*, `Runnable_Efuse_Monitor` 5 ms *(illustrative)*, wake interrupt path <= 1 ms *(illustrative)*; bounded state machine, no dynamic memory. **Calibration:** per-channel current limits, soft-start slope, trip debounce, shed priority list, sleep delay.

```mermaid
flowchart TD
  subgraph HW["Shared ZCU-FL power hardware"]
    KL["KL30 and wake line"]
    EF["eFuse array and high-side switches"]
    ADC["Current voltage and temperature read-back"]
    ISO["ZCU-FL ASIL-D safety island supply"]
  end
  subgraph CORE["SWC-ZC-PWR-EFUSE"]
    WAKE["Wake-source attribution"]
    SEQ["Soft-start sequencing and power modes"]
    TRIP["Overcurrent and thermal trip detection"]
    SHED["Priority-based load shedding"]
    DUAL["Dual-inverted enable word and read-back"]
  end
  KL --> WAKE
  WAKE --> SEQ
  SEQ --> DUAL
  DUAL --> EF
  EF --> ADC
  ADC --> TRIP
  TRIP --> SHED
  SHED --> SEQ
  ADC -->|"Island rail out of range"| ISO
```

```mermaid
flowchart TD
  START["Wake or power-mode request"]
  VIN{"Supply and variant hash valid"}
  WAKE{"Wake source authenticated"}
  CUR{"Channel current below trip limit"}
  TMP{"Temperature within limit"}
  EN["Dual-inverted enable with read-back and soft-start"]
  SAFE["Trip channel shed comfort loads preserve island supply"]
  START --> VIN
  VIN -->|"No"| SAFE
  VIN -->|"Yes"| WAKE
  WAKE -->|"No"| SAFE
  WAKE -->|"Yes"| CUR
  CUR -->|"No"| SAFE
  CUR -->|"Yes"| TMP
  TMP -->|"No"| SAFE
  TMP -->|"Yes"| EN
```

```mermaid
sequenceDiagram
  participant W as "Authenticated wake source"
  participant P as "SWC-ZC-PWR-EFUSE"
  participant E as "eFuse array"
  participant I as "ZCU-FL safety island"
  W->>P: "Wake attribution and requested power mode"
  P->>P: "Verify variant hash and supply range"
  P->>E: "Dual-inverted enable and soft-start group 1"
  E-->>P: "Current voltage and temperature read-back"
  P->>I: "Report rails stable via supervision port only"
  Note over P,I: "Fault injection: overcurrent trip"
  E-->>P: "Channel current above trip limit"
  P->>E: "Latch trip and disable comfort group"
  P->>I: "Preserve independent island supply"
  P->>P: "Emit own Dem eFuse trip DFC"
```

**MISRA C:2025 / CERT C-oriented SWE.4 snippet (dual-inverted eFuse enable):**

```c
/* SWE4-ZC-001: dual-inverted eFuse enable with fail-safe branch */
#include <stdint.h>
#include <stdbool.h>

#define ZC_EFUSE_ENABLE_OK   0xA5U
#define ZC_EFUSE_ENABLE_INV  0x5AU
#define ZC_EFUSE_TRIP_MASK   0x01U

typedef struct {
    uint8_t  enable_word;
    uint8_t  inverted_word;
    uint32_t trip_flags;
    uint16_t current_ma;
    bool     island_supply_ok;
} ZcEfuseState;

bool ZcEfuse_AssertChannel(ZcEfuseState *const st, const uint32_t channel_mask)
{
    bool granted = false;

    if ((st == NULL) || (st->island_supply_ok == false) ||
        ((st->trip_flags & ZC_EFUSE_TRIP_MASK) != 0U)) {
        granted = false; /* fail-safe: never assert on trip or island fault */
    } else {
        st->enable_word = ZC_EFUSE_ENABLE_OK;
        st->inverted_word = ZC_EFUSE_ENABLE_INV;
        if ((st->enable_word == (uint8_t)(~st->inverted_word)) &&
            (st->current_ma < 10000U)) { /* 10000 mA illustrative limit */
            granted = true;
        } else {
            st->enable_word = 0U;
            st->inverted_word = 0U;
            granted = false;
        }
    }
    (void)channel_mask;
    return granted;
}
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| eFuse overcurrent / short circuit | ADC read-back vs calibrated limit | Latch trip, shed comfort group, preserve island rail | `ZC_EFUSE_TRIP` via own `Dem` |
| Dual-inverted enable mismatch | Read-back complement check | Force disable, fail-no-enable | `ZC_EFUSE_GATE_FAULT` |
| Undervoltage or cold-crank dip | Supply monitor | Shed non-safety loads, hold island supply | `ZC_PWR_UNDERVOLT` |

`**Implements**:` `SWE1-ZC-001`, `REQ-ZC-FR-003`, `REQ-ZC-SF-001`. **Status**: Approved.

### 4.3 `SWC-NW-S2S-TRANS` — Baseline PDU Gateway & Signal-to-Service Translation

**Role:** Baseline instance of the AUTOSAR CP R24-11 Translation Software Component migrating legacy `SWC-ZC-GATEWAY`: CP ISignal-PDU ↔ SOME/IP event/method translation, CRC-protected static PDU route table, E2E CRC/MAC recomputation after byte-layout change per AUTOSAR CP R24-11 §6.16.5, and SecOC verification on protected CAN FD groups. Cross-zone authority resides on `ECU-NW-CGW`; this SWC handles zone-local baseline translation. **Safety/security:** ASIL-B(D) *(decomposed, pending DFA)* / E2E + SecOC.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| CP side | CAN FD/LIN ISignal-PDUs via COM/PduR | Routed zone PDUs, safe-default substitution | AUTOSAR E2E, SecOC MAC + freshness |
| AP side | SOME/IP events and methods via SOME/IP Serializer | Serialized zone-state events to `ECU-NW-CGW` | Big-endian SOME/IP header per AUTOSAR FO R24-11 |
| Configuration | Signed CRC-protected static route table | Forward or fail-no-forward | Last-known-good fallback, `Dem` DFC on CRC mismatch |

**Scheduling:** `Runnable_S2S_CpToAp` and `Runnable_S2S_ApToCp` event-driven on PduR/SOME/IP indications; `Runnable_RouteCrc_Check` 100 ms *(illustrative)*; WCET <= 1.2 ms per translated PDU *(illustrative)*. **Calibration:** 512-entry route table *(illustrative)*, E2E profile IDs, DataID list, SecOC freshness window *(illustrative: 3)*, PNC offer/subscribe policy.

```mermaid
flowchart TD
  subgraph CPIN["CP signal domain"]
    CAN["CAN FD and LIN ISignal-PDUs"]
    COM["COM and PduR"]
  end
  subgraph CORE["SWC-NW-S2S-TRANS"]
    CRC["CRC-protected static route table"]
    VER["E2E and SecOC verification"]
    TRANS["Translation SWC signal to service"]
    RECOMP["E2E CRC MAC recomputation"]
    SAFE["Safe-default substitution"]
  end
  subgraph APIN["Service domain"]
    SER["SOME/IP Serializer and SD"]
    CGW["ECU-NW-CGW"]
  end
  CAN --> COM
  COM --> VER
  VER --> CRC
  CRC --> TRANS
  TRANS --> RECOMP
  RECOMP --> SER
  SER --> CGW
  VER -->|"E2E or SecOC failure"| SAFE
  CRC -->|"Route CRC mismatch"| SAFE
  SAFE --> COM
```

```mermaid
flowchart TD
  START["Incoming ISignal-PDU or SOME-IP event"]
  CRC{"Route table CRC valid"}
  AUTH{"E2E and SecOC verification pass"}
  MAP{"Route entry exists"}
  LAYOUT{"Payload layout changed"}
  DONE["Forward recomputed E2E CRC MAC to target domain"]
  SAFE["Fail-no-forward substitute safe default and emit own Dem DFC"]
  START --> CRC
  CRC -->|"No"| SAFE
  CRC -->|"Yes"| AUTH
  AUTH -->|"No"| SAFE
  AUTH -->|"Yes"| MAP
  MAP -->|"No"| SAFE
  MAP -->|"Yes"| LAYOUT
  LAYOUT -->|"Yes"| DONE
  LAYOUT -->|"No"| DONE
```

```mermaid
sequenceDiagram
  participant Z as "Rim CAN FD device"
  participant T as "SWC-NW-S2S-TRANS"
  participant C as "ECU-NW-CGW"
  participant D as "Own Dem manager"
  Z->>T: "E2E and SecOC protected ISignal-PDU"
  T->>T: "Verify E2E CRC counter DataID and SecOC MAC"
  T->>T: "Translate CP signal to SOME-IP event"
  T->>T: "Break E2E chain and recompute CRC MAC for uint8 layout"
  T->>C: "SOME-IP serialized zone-state event"
  C-->>T: "Authoritative zone state event"
  T-->>Z: "Translated CP PDU with recomputed E2E"
  Note over Z,D: "Fault injection: route table CRC mismatch"
  T->>T: "Periodic CRC check fails"
  T->>Z: "Fail-no-forward and safe-default substitution"
  T->>D: "Report own ZC_ROUTE_CRC DFC"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| Route-table CRC mismatch | Periodic and boot CRC | Inhibit forwarding, load last-known-good | `ZC_ROUTE_CRC` via own `Dem` |
| E2E chain not recomputed after layout change | Unit/integration check per AUTOSAR §6.16.5 | Discard and safe default; never transparent passthrough | `ZC_S2S_E2E_LOSS` |
| SecOC MAC or freshness failure | SecOC authentication status | Drop PDU, increment verify-attempt counter | `ZC_SECOC_AUTH_FAIL` + IDS mirror |

`**Implements**:` `SWE1-ZC-001`, `REQ-ZC-FR-002`, `REQ-ZC-IF-002`, `REQ-ZC-IF-003`. **Status**: Approved.

### 4.4 `SWC-ZC-BASE-UPDATE` — Baseline UDS/Dem Responder & A/B Update Staging

**Role:** Migrates legacy `SWC-ZC-UPDATE` plus baseline `Dcm`/`Dem` handling into the `ZCU-FL` CP partition under the `ZCU-FL` diagnostic identity. Handles target-side UDS ISO 14229-1:2026 services routed by `ECU-NW-DIAG`, `0x29` Authentication (preferred) and legacy `0x27` SecurityAccess, A/B slot staging with HSM signature and anti-rollback checks, and `0x85 01`/`0x28 01` restoration. SOVD access is mediated by the `ECU-NW-DIAG` Classic Diagnostic Adapter. **Safety/security:** ASIL-B / SEC.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Diagnostic ingress | UDSonCAN via `ECU-NW-CGW` from `ECU-NW-DIAG` (`0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x2F`, `0x31`, `0x3E`, `0x85`) | Positive responses / NRCs `0x33`, `0x34`, `0x36`, `0x37` *(illustrative policy)* | ISO 15765-2; own-Dem-only discipline |
| Update | Signed A/B image and `0x34`–`0x37` transfer from `ECU-SY-UCM` | Active slot swap marker, trial boot, rollback | HSM signature, anti-rollback counter, power-fail-safe marker |
| Fault reporting | Own `Dem` events, `0x85 02` suspension | Freeze frame + StbM timestamp | Safety events retained despite `0x85 02` |

**Scheduling:** `Runnable_Dcm_Main` 10 ms *(illustrative)*; `Runnable_Update_RestoreGuard` 100 ms with <= 5 s restore timeout *(illustrative)*; flash write path in bootloader partition with bounded erase/write loops. **Calibration:** DID/RID allowlist, `0x27` attempt limit *(illustrative: 3)*, `0x29` role-to-service matrix, anti-rollback counter policy, restore timeout.

```mermaid
flowchart TD
  subgraph IN["Routed diagnostic ingress"]
    DIAG["ECU-NW-DIAG and ECU-NW-CGW"]
    SOVD["SOVD Classic Diagnostic Adapter"]
  end
  subgraph CORE["SWC-ZC-BASE-UPDATE"]
    AUTH["0x29 Authentication and legacy 0x27 gate"]
    DCM["Dcm session DID RID and NRC handling"]
    OWN["Own Dem DFC and freeze frame"]
    AB["A-B slot staging and swap marker"]
    HSM["HSM signature and anti-rollback check"]
    REST["0x85 01 and 0x28 01 restore guard"]
  end
  subgraph HOST["ZCU-FL storage"]
    FLASH["A-B flash banks"]
  end
  DIAG --> AUTH
  SOVD --> DIAG
  AUTH --> DCM
  DCM --> AB
  DCM --> OWN
  AB --> HSM
  HSM --> FLASH
  REST --> DCM
  OWN -->|"Timestamped own DFC"| DIAG
```

```mermaid
flowchart TD
  START["Target-side UDS request"]
  ID{"ZCU-FL diagnostic identity and variant hash valid"}
  AUTH{"0x29 or permitted legacy 0x27 role satisfied"}
  COND{"Standstill and voltage conditions met"}
  SID{"SID DID in allowlist"}
  OTA{"Programming or 0x85 02 active"}
  EXEC["Execute service and arm restore guard"]
  REST["Force 0x85 01 and 0x28 01 on end or timeout"]
  DENY["NRC 0x33 or 0x34 and own security-event DFC"]
  START --> ID
  ID -->|"No"| DENY
  ID -->|"Yes"| AUTH
  AUTH -->|"No"| DENY
  AUTH -->|"Yes"| COND
  COND -->|"No"| DENY
  COND -->|"Yes"| SID
  SID -->|"No"| DENY
  SID -->|"Yes"| OTA
  OTA -->|"Yes"| EXEC
  OTA -->|"No"| EXEC
  EXEC --> REST
  REST -->|"Restore confirmed"| EXEC
  REST -->|"Timeout"| DENY
```

```mermaid
sequenceDiagram
  participant U as "ECU-SY-UCM campaign"
  participant D as "ECU-NW-DIAG and ECU-NW-CGW"
  participant B as "SWC-ZC-BASE-UPDATE"
  participant H as "HSM and A-B flash"
  U->>D: "Signed campaign manifest and routing activation 0xE0"
  D->>B: "0x29 Authentication proof then 0x10 0x02"
  B->>H: "Verify role standstill and variant hash"
  H-->>B: "Role granted"
  D->>B: "0x28 and 0x85 02 then 0x34 0x36 0x37"
  B->>H: "Write inactive slot with power-fail-safe marker"
  B->>H: "Verify signature and anti-rollback counter"
  Note over U,H: "Fault injection: aborted session before restore"
  B->>B: "Restore timer <= 5 s expires"
  B->>D: "Forced 0x85 01 and 0x28 01 plus own Dem event"
  B-->>U: "Rollback to last-known-good slot"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| Unauthenticated write/flash attempt | `0x29` role or `0x27` key check | NRC `0x33`/`0x34` *(illustrative)*; no write | `ZC_DIAG_AUTH_DENIED` via own `Dem` |
| Invalid image signature or rollback | HSM verify + anti-rollback counter | Reject activation, retain last-known-good slot | `ZC_UPDATE_SIG_FAIL` |
| OTA restore failure | `Runnable_Update_RestoreGuard` timeout <= 5 s *(illustrative)* | Forced `0x85 01`/`0x28 01`, abort campaign | `ZC_OTA_RESTORE_FAIL` |
| Peer-ECU network loss | E2E/heartbeat supervision | Do not fabricate peer DTC; report own loss DFC | Own `ZC_COM_LOSS`; receiver logs `U0140-87` *(illustrative)* |

`**Implements**:` `SWE1-ZC-001`, `REQ-ZC-FR-004`, `REQ-ZC-DIA-001`, `REQ-ZC-SEC-002`, `REQ-ZC-SEC-003`. **Status**: Approved.

---

## 5. Operating Modes, DTC/UDS Discipline and Failure Summary

```mermaid
stateDiagram-v2
  [*] --> SLEEP
  SLEEP --> WAKE_ATTRIB: "Authenticated wake source"
  WAKE_ATTRIB --> RAIL_SEQ: "Variant hash and supply valid"
  RAIL_SEQ --> RUN: "eFuse groups stable and heartbeating"
  RUN --> DIAG_SESSION: "Routed UDS diagnostic or SOVD adapter request"
  DIAG_SESSION --> OTA_STAGING: "0x29 role plus 0x10 0x02 and 0x85 02"
  OTA_STAGING --> RESTORING: "Session end abort or restore timeout"
  RESTORING --> RUN: "0x85 01 and 0x28 01 confirmed and slot valid"
  RUN --> DEGRADED_ZONE: "Heartbeat 3-miss or eFuse trip"
  DEGRADED_ZONE --> RUN: "Fault cleared and bounded restart"
  RESTORING --> DEGRADED_ZONE: "Restore failed or image CRC invalid"
  DEGRADED_ZONE --> SLEEP: "Sleep timer expired"
```

**Target-side UDS and diagnostic alignment:** `ECU-ZC-REF` is a UDS target behind `ECU-NW-DIAG`, so DoIP ISO 13400-2:2025 (UDP 13400 discovery, TCP 13400 or optional TLS 3496, `0x0005` activation incl. `0xE0` central security, `0x8001`..`0x8003`) terminates upstream. `0x29` Authentication (APCE/ACR, role per connection) is the preferred gate for `0x2E`/`0x2F`/`0x31`/`0x34`–`0x37` while `0x27` SecurityAccess remains for legacy G5 compatibility; SOVD ISO 17978 HTTP/REST requests reach the baseline only via the `ECU-NW-DIAG` Classic Diagnostic Adapter with OAuth-to-`0x29` role mapping. DTCs are **own-`Dem` only** under the `ZCU-FL` diagnostic identity; a generic `U0140-87` (FTB `0x87`) *(illustrative OEM-specific mapping)* is logged by an affected receiver, never fabricated by the proxy.

| Fault class | Detection mechanism | Safe state | DTC / UDS handling |
|---|---|---|---|
| Rim PDU E2E/SecOC failure | E2E Transformer + SecOC/HSM | Safe-default substitution, 3-miss debounce *(illustrative)* | `ZC_RIM_E2E_LOSS`, `ZC_SECOC_AUTH_FAIL` via `0x19` |
| eFuse overcurrent or island supply fault | ADC read-back + dual-inverted enable | Latch trip, shed comfort loads, preserve island supply | `ZC_EFUSE_TRIP`, `ZC_PWR_UNDERVOLT` |
| Route CRC mismatch | Dual-inverted CRC table | Fail-no-forward, last-known-good map | `ZC_ROUTE_CRC` |
| Heartbeat 3-miss / 60 ms *(illustrative)* | `ZoneHeartbeat` supervision | Inherit `ZCU-FL` degraded-zone state | `ZC_COM_LOSS`; peer logs own `U0140-87` *(illustrative)* |
| Auth bypass / OTA restore failure | `0x29`/`0x27` gate + restore guard | NRC `0x33`/`0x34`, forced `0x85 01`/`0x28 01`, rollback | `ZC_DIAG_AUTH_DENIED`, `ZC_OTA_RESTORE_FAIL` |

End-to-end worst-case path budget *(illustrative)*: rim CAN FD reception <= 1.0 ms + E2E/SecOC <= 0.5 ms + S2S translation and CRC recompute <= 1.2 ms + SOME/IP serialization <= 0.5 ms = **<= 3.2 ms** inside the `REQ-ZC-PERF-003` <= 1.2 ms per-stage translation target and `ZCU-FL` supervision FTTI <= 20 ms. These are engineering budgets, not measured production values.

---

## Reality Cross-Check

1. **Variant consolidation is the governing architectural fact.** [D7 domain derivation](../domains/07-zonal-gateways-and-hpc.md) §3.6, §8 and [D7 web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §1 explicitly define `ECU-ZC-REF` as a **software baseline on `ZCU-FL`, never a second hardware controller** *(assumption)*. This dossier therefore declares no separate BOM, supply, clock or independent G1/G4 path, and reports its `Dem` events under the `ZCU-FL` diagnostic identity while keeping SWC-level traceability to the legacy `ecus/zone-controller` package.
2. **S2S translation is real, with an E2E caveat.** AUTOSAR CP R24-11 places signal-service-translation in an Application Software Component above the RTE using `PortInterfaces`, COM, SOME/IP Serializer and E2E Transformer; §6.16.5 requires breaking the E2E chain and recomputing CRC/MAC because translation changes the uint8 payload layout. `SWC-NW-S2S-TRANS` implements that rule rather than transparent E2E passthrough.
3. **IEEE 1722 ACF tunneling is forward-compatible, not series baseline.** AUTOSAR CP R24-11 `IEEE1722Tp` supports ACF_CAN/ACF_LIN via TSCF/NTSCF but has CDD-only limitations without RTE, and AP R24-11 `RS_CM_00004`/`RS_CM_00006` are labelled DRAFT; therefore `REQ-ZC-IF-003` treats it as an option, with SOME/IP-based S2S as the baseline.
4. **Diagnostics security is an explicit engineering decision.** ISO 13400-2:2025 makes DoIP gateway functions mandatory while TLS port 3496, DoIP entity status monitoring and DoIP firewall are optional; activation type `0xE0` is the OEM-specific central-security approach. ISO 14229-1:2026 retains both `0x29` Authentication and `0x27` SecurityAccess, so this baseline prefers `0x29` while documenting `0x27` only for legacy G5 targets. SOVD (ISO 17978-1:2026 / -3:2026) reaches the baseline through `ECU-NW-DIAG`'s Classic Diagnostic Adapter because AUTOSAR AP Diagnostic Management does not support the DoIP gateway role.
5. **ASIL decomposition and FFI discipline.** `ASIL-B(D)` on `REQ-ZC-FR-002`, `REQ-ZC-PERF-003`, `REQ-ZC-SF-003` and `REQ-ZC-SEC-001` is valid only with a parent safety requirement, sufficient independence evidence and dependent failure analysis per ISO 26262-9:2018 Clause 5.4.9/Table 1 and Clause 7; hardware metric targets stay at the original ASIL on `ZCU-FL`.
6. **Open calibration gaps.** Incremental quiescent <= 2 mA, 6–10 W typical / 16 W peak `ZCU-FL` envelope, 512-entry route table, 10 ms eFuse trip, 20 ms heartbeat / 60 ms 3-miss debounce, 10000 mA *(illustrative code sample)* trip limit, standstill 5 km/h, <= 5 s OTA restore and <= 3.2 ms path budget are *(illustrative)* or *(assumption)* and require measured vehicle/HIL data per `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001`. Partition boundaries between `ECU-ZC-REF`, `SWC-ZC-HB-SUP`, `ECU-NW-CGW` and `ECU-SY-SAFE` remain an OEM integration decision.

---

## References

All sources accessed **2026-12-26**. Standards-body and public-documentation URLs only; local-only toolchain and internal playbooks are referenced in plain code, never linked.

1. AUTOSAR CP R24-11 — Explanation of Layered Software Architecture (Signal-Service-Translation, Translation Software Component, byte-order differences) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf> — accessed 2026-12-26.
2. AUTOSAR CP R24-11 — System Template §6.16 Signal Service Translation (`safeTranslation`, `secureTranslation`, §6.16.5 E2E CRC/MAC recomputation, `[TPS_SYST_03044]`) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_TPS_SystemTemplate.pdf> — accessed 2026-12-26.
3. AUTOSAR CP R24-11 — Specification of IEEE1722 Transport Protocol Module (ACF_CAN/ACF_LIN, TSCF/NTSCF, CDD-only limitations) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_IEEE1722TransportLayer.pdf> — accessed 2026-12-26.
4. AUTOSAR FO R24-11 — SOME/IP Protocol Specification and SOME/IP Service Discovery Protocol Specification — <https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf> ; <https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf> — accessed 2026-12-26.
5. AUTOSAR CP R24-11 — Specification of Diagnostic Communication Manager (`0x27` SecurityAccess and `0x29` Authentication) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf> — accessed 2026-12-26.
6. ISO — ISO 14229-1:2026, Road vehicles — Unified diagnostic services (UDS), Part 1: Application layer — <https://www.iso.org/standard/87962.html> — accessed 2026-12-26.
7. ISO — ISO 13400-2:2025, Road vehicles — Diagnostic communication over Internet Protocol (DoIP), Part 2 (mandatory gateway functions; optional TLS port 3496, `0xE0` central-security activation) — <https://www.iso.org/standard/87961.html> — accessed 2026-12-26.
8. ISO — ISO 17978-1:2026 and ISO 17978-3:2026, Road vehicles — Service-oriented vehicle diagnostics (SOVD), general principles and API — <https://www.iso.org/standard/85133.html> ; <https://www.iso.org/standard/86587.html> — accessed 2026-12-26.
9. AUTOSAR AP R25-11 — Explanation of Service-Oriented Vehicle Diagnostics (Classic Diagnostic Adapter, UDS as a subset) — <https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SOVD.pdf> — accessed 2026-12-26.
10. ISO — ISO 11898-1:2024, Road vehicles — Controller area network (CAN), Part 1: Data link layer and physical signalling — <https://www.iso.org/standard/86384.html> — accessed 2026-12-26.
11. IEEE SA — IEEE Std 802.1AS-2025, Timing and Synchronization for Time-Sensitive Applications; IEEE Std 802.1DG-2025, TSN Profile for Automotive In-Vehicle Ethernet Communications — <https://standards.ieee.org/ieee/802.1AS/11968> ; <https://standards.ieee.org/ieee/802.1DG/7480> — accessed 2026-12-26.
12. ISO — ISO 26262:2018 (Parts 2–9), Road vehicles — Functional safety — <https://www.iso.org/standard/68383.html> — accessed 2026-12-26; ISO — ISO 21448:2022, Road vehicles — Safety of the intended functionality — <https://www.iso.org/standard/69801.html> — accessed 2026-12-26.
13. ISO — ISO/SAE 21434:2021, Road vehicles — Cybersecurity engineering — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26; UNECE — UN Regulation No. 155 [2025/5] and UN Regulation No. 156 01 series (in force 2026-06-04) — <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security> — accessed 2026-12-26.
14. [D7 domain derivation](../domains/07-zonal-gateways-and-hpc.md) §3, §8, §9; [D7 web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §2.6, §3, §4; [legacy zone-controller handbook](../../../ecus/zone-controller/README.md) §1–§8 — accessed 2026-12-26.

