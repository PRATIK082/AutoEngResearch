# ECU-NW-DIAG Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-diag.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-diag.md).

## 1. Working Concept, Placement and Envelope

### 1.1 Working concept (SYS.1 / SYS.2)

`ECU-NW-DIAG` is the **external diagnostic termination and authentication authority** of the SDV vehicle. It terminates ISO 13400-2:2025 DoIP at the OBD connector, enforces the physical activation-line and logical-address trust boundary, and routes UDS ISO 14229-1:2026 requests to CP zone/rim ECUs (`UDSonCAN` ISO 15765-2, `UDSonLIN`) and to AP services (`UDSonIP` ISO 14229-5). It additionally hosts the service-oriented vehicle diagnostics (SOVD) edge adapter (ASAM SOVD / ISO 17978-1:2026 and ISO 17978-3:2026) that maps HTTP/REST + JSON + OAuth requests onto the classic UDS diagnostic adapter for HPC and legacy ECU resources.

Governing rule inherited from [D7 domain derivation](../domains/07-zonal-gateways-and-hpc.md) §1: **determinism before consolidation**. `ECU-NW-DIAG` never closes an actuator loop and never fabricates target-ECU DTCs on proxy paths; it reports only its own `Dem` events and security-event ledger entries. Diagnostic write, actuator and flash paths are gated by UDS `0x29` Authentication (preferred over `0x27` SecurityAccess), standstill and voltage checks, and optional DoIP TLS on TCP port 3496.

Four cooperating software components realise the working concept:

| SWC ID | Name | AUTOSAR partition | Primary standards | Safety / security target *(illustrative)* |
|---|---|---|---|---|
| `SWC-DIAG-DOIP-GW` | DoIP Gateway, Discovery, Activation & Connection Manager | CP R24-11 BSW + SWC on real-time partition | ISO 13400-2:2025, AUTOSAR CP `DiagnosticOverIP`, IANA ports 13400/3496 | ASIL-B / SEC |
| `SWC-DIAG-AUTH-GATE` | UDS `0x29`/`0x27` Authentication & SOVD OAuth Policy Gate | CP R24-11 `Dcm` security layer + AP DM peer | ISO 14229-1:2026, ISO/SAE 21434, UN R155 [2025/5], ISO 17978-3:2026 | ASIL-B / SEC |
| `SWC-DIAG-UDS-ROUTER` | UDSonIP to UDSonCAN/LIN Router & OTA Restore Guard | CP R24-11 `PduR`/`Dcm`/`CanTp`/`LinTp`, HSM keystore | ISO 14229-1/-2/-5, ISO 15765-2:2024, ISO 17987, UN R156 01 series | ASIL-B / SEC |
| `SWC-DIAG-SOVD-ADAPTER` | SOVD HTTP/REST Edge Adapter & Classic Diagnostic Adapter | AP R25-11 `ara::diag` DM / hardened POSIX service | ASAM SOVD 1.x, ISO 17978-1:2026, ISO 17978-3:2026, OAuth 2.0 | QM / SEC |

Operating principle: on OBD activation-line assertion (`UC-DIAG-001`), the node obtains an IP address, broadcasts DoIP vehicle announcement and answers UDP 13400 discovery with VIN, EID, GID and logical address. A tester opens TCP 13400 *(or TLS 3496 when TLS is enabled by OEM CSMS/TARA policy)* and sends routing activation `0x0005` with a configured tester source address and activation type; `0xE0` denotes the OEM-specific central-security activation type per ISO 13400-2:2025 and AUTOSAR CP `DiagnosticOverIP`, while `0x00` is default and `0x01` is regulation-required diagnostics. The gateway returns `0x10` on acceptance, or a negative code such as `0x00` (unknown source address), `0x02` (address/type mismatch on active socket), `0x06` (unsupported activation type), `0x07` (secure TLS socket required) or `0x08` (vehicle in critical state, for example interrupted OTA). Connection maintenance applies the 2 s initial inactivity timer, 300 s general inactivity timer and `0x0007`/`0x0008` alive check; diagnostic payloads use `0x8001` request, `0x8002` positive response and `0x8003` negative acknowledgement (including the 2025 `0x09` target-busy NACK).

Read-only UDS services (`0x22`, `0x19`, `0x3E`) are permitted in an activated routing session. Write, actuator, routine and flash services (`0x2E`, `0x2F`, `0x31`, `0x34`–`0x37`, `0x85 02`) require `0x29` Authentication (PKI certificate exchange or challenge-response) with `0x27` SecurityAccess retained only for legacy seeded ECUs under a documented migration plan; denied requests return NRC `0x33`/`0x34` *(illustrative OEM policy)*. During OTA campaigns, `0x10 0x02`, `0x28` CommunicationControl and `0x85 02` are forwarded with a bounded restore guard that forces `0x85 01`/`0x28 01` on session end or timeout. On route-table CRC mismatch, activation flood or timebase invalidity, `ECU-NW-DIAG` fails closed to read-only workshop diagnostics and logs a security event or its own `Dem` DFC; G1/G4 safety islands remain unaffected.

```mermaid
flowchart LR
  TST["Workshop tester OBD DoIP or SOVD client"]
  OBD["OBD activation line and DoIP PHY"]
  DIA["ECU-NW-DIAG on HPC-CENTRAL"]
  CGW["ECU-NW-CGW translation authority"]
  ZCU["ZCU-FL FR RL RR and ECU-ZC-REF"]
  RIM["Rim CAN FD and LIN UDS targets"]
  HPC["AP HPC-CENTRAL and HPC-ADAS"]
  IDS["ECU-SY-SEC IDS and SOC"]
  TST -->|"UDP 13400 TCP 13400 or TLS 3496"| OBD
  OBD --> DIA
  TST -->|"HTTPS REST OAuth SOVD"| DIA
  DIA -->|"UDSonIP and logical-address map"| CGW
  CGW -->|"UDSonCAN ISO-TP"| ZCU
  ZCU --> RIM
  DIA -->|"AP diagnostic services"| HPC
  DIA -->|"Timestamped security events"| IDS
  DIA -->|"Own Dem DFC only"| CGW
```

Traces `DOM-NW-001`, `SYS1-NW-001`, `UC-NW-010`, `REQ-NW-DIAG-001`, `REQ-NW-SEC-003`.

### 1.2 Placement gate decision G1–G5

Placement gates follow [sdv-architecture-overview.md](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) §4 and [D7 domain derivation](../domains/07-zonal-gateways-and-hpc.md) §1. `ECU-NW-DIAG` resolves to **G3**, with the **external-diagnostic trust boundary** and a G4 read-only fallback; it does not own G1/G2 actuator functions.

| Gate | Criterion | Application to `ECU-NW-DIAG` |
|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms *(illustrative)*, fail-safe actuator loop | **Excluded.** Diagnostic requests cannot assert safety actuation; `ECU-SY-SAFE` retains independent authority. |
| `G2` | Regional I/O, LIN/CAN FD rim, local power switching | **Boundary only.** Rim buses are reached via `ECU-NW-CGW`/`ZCU-*`, never driven directly from the OBD port. |
| `G3` | Cross-zone orchestration, service discovery, OTA campaign, diagnostics | **Primary.** DoIP termination, `0x29` auth gate, UDS routing and SOVD edge adapter execute on `HPC-CENTRAL`. |
| `G4` | Safety redundancy / variant portability | **Shared.** CRC-protected routing table, read-only fallback and independent `ECU-SY-SAFE` veto preserve safe state. |
| `G5` | Legacy certified black-box algorithm | **Boundary only.** Legacy ECUs are reached through allowlisted UDS proxy translation; no algorithm re-hosting. |

```mermaid
flowchart TD
  START["New diagnostic or service path"]
  G1{"ASIL-D actuator loop with FTTI under 20 ms"}
  G2{"Regional rim I-O or local power switching"}
  G3{"External diagnostic DoIP SOVD or OTA routing"}
  G4{"Safety redundancy or variant portability"}
  EDGE["G1 keep on local safety island"]
  ZONE["G2 allocate to ZCU baseline"]
  DIAG["G3 plus G4 host on ECU-NW-DIAG"]
  LEG["G5 allowlisted legacy UDS proxy only"]
  START --> G1
  G1 -->|"Yes"| EDGE
  G1 -->|"No"| G2
  G2 -->|"Yes"| ZONE
  G2 -->|"No"| G3
  G3 -->|"Yes"| G4
  G4 -->|"Yes or No"| DIAG
  G3 -->|"No"| LEG
```

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation | Evidence / status |
|---|---|---|
| Host | `HPC-CENTRAL` (vECU partition sharing the central gateway SoC) | Catalogue §8; [D7 derivation](../domains/07-zonal-gateways-and-hpc.md) §8; *not a separate hardware box* *(assumption)* |
| SoC class | Automotive gateway network processor with lockstep real-time cores, hardware security subsystem, Ethernet MAC/PFE, OBD activation discrete circuitry and CAN FD controller *(illustrative class)* | [D7 web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §4 diagnostics throughput row — accessed 2026-12-26 |
| OS / stack | AUTOSAR CP R24-11 `DiagnosticOverIP`, `DiagnosticCommunicationManager`, `PduR`, `CanTp`, `LinTp`, `Dem`, `SecOC`, `StbM`; AUTOSAR AP R25-11 `ara::diag` Diagnostic Management peer with UDS + SOVD server | AUTOSAR CP R24-11 SWS DiagnosticOverIP; AUTOSAR AP R25-11 SWS Diagnostics — accessed 2026-12-26 |
| Physical interfaces | OBD 16-pin diagnostic connector, activation line (discrete input), 100/1000BASE-T1 internal uplink, CAN FD up to 5 Mbit/s capability *(sourced silicon class)* with <= 2 Mbit/s operating body bus *(assumption)*, LIN per ISO 17987 | ISO 13400-2:2025; ISO 11898-1:2024; ISO 17987 — accessed 2026-12-26 |
| Electrical | 9–16 V nominal operating, 6 V cold-crank recovery *(illustrative)*; parked quiescent contribution <= 5 mA *(illustrative)*; LV 124 / ISO 16750 transients, UN R10 EMC | Variant-specific test plan pending *(assumption)* |
| Thermal / power | Typical 2–4 W diagnostic partition share, peak <= 6 W *(illustrative)*; ambient -40 to 105 °C, junction <= 125 °C *(illustrative pending silicon sign-off)* | Engineering envelope; calibrate on selected `HPC-CENTRAL` BOM |
| Memory / timing | <= 8 % real-time RAM, 256-entry logical-address map, 2 concurrent DoIP sockets *(illustrative)*; P2/P2* preserved with <= 10 ms added routing overhead per direction *(illustrative)* | `REQ-NW-PERF-004`, `REQ-NW-DIAG-001` |

### 1.4 Variant applicability

| Variant | Applicability of `ECU-NW-DIAG` |
|---|---|
| `VAR-CEV-001` (battery electric) | Full feature set: DoIP TLS 3496 enabled *(assumption)*, activation type `0xE0` central security, `0x29` Authentication for HV/charging/flashing DIDs, SOVD edge adapter for HPC diagnostics, OTA restore guard. |
| `VAR-PSUV-001` (premium ICE / PHEV) | Full DoIP/UDS feature set plus `0x27` SecurityAccess compatibility for certified powertrain black-box ECUs *(G5 boundary)*; extended legacy DID map *(assumption)*. |
| `VAR-CVAN-001` (commercial van) | Reduced service catalogue and optional TLS 3496 *(assumption)*, extended UDSonLIN target list, SOVD adapter limited to fleet workshop role *(assumption)*. |

All three variants share one signed logical-address map and one DoIP routing-activation policy schema; variants select CRC-protected parameter sets at boot with last-known-good fallback (`REQ-NW-CFG-004`).

---
