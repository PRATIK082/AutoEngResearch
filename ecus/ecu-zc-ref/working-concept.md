# ECU-ZC-REF Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-zc-ref.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-zc-ref.md).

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
