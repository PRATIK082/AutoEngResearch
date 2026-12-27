# ECU-NW-DIAG ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-diag.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-diag.md).

# ECU-NW-DIAG — Diagnostics / DoIP Router ECU: Per-ECU V-Model Dossier

**Canonical ID:** `ECU-NW-DIAG` — Diagnostics / DoIP Router ECU (DERIVED, [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §8, domain D7)  
**Layer:** `01d` living engineering handbook — per-ECU deep dossier  
**Baseline:** [D7 domain derivation](../domains/07-zonal-gateways-and-hpc.md) · [D7 web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) · [SDV V-Model Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [sibling `ECU-NW-CGW`](./ecu-nw-cgw.md)  
**Host / SoC class:** `HPC-CENTRAL` vECU partition; gateway MCU class with DoIP PHY, OBD activation circuitry and CAN FD transceiver *(illustrative silicon selection)*  
**Stack / safety / placement:** AUTOSAR CP R24-11 DoIP + Dcm/Dem with AUTOSAR AP R25-11 DM/SOVD peer on `HPC-CENTRAL`; ASIL-B / SEC *(illustrative)*; placement G3 + external-diagnostic trust boundary  
**Input provenance:** `DERIVED` from `USER-##` architecture baselines, `WEB-A##`/`WEB-B##` D7 evidence corpus, and standards primary sources accessed 2026-12-26  
**Status:** `**Status**: Approved` V-Model chain (`DOM` → `SYS.1` → `HAZ` → `SYS.2` → `HWE` → `SWE.1` → `SWE.2` → `SWE.3` → `SWE.4`)  
**Research date / access date:** 2026-12-26

---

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

## 2. Use Cases and Mandatory Requirement Catalogue

### 2.1 Use cases (`UC-DIAG-*`)

| UC ID | Use case | Actors | Trigger | Main flow | Postcondition | Trace |
|---|---|---|---|---|---|---|
| `UC-DIAG-001` | OBD DoIP discovery and routing activation | Workshop tester, `SWC-DIAG-DOIP-GW` | Physical OBD plug-in and activation line | IP assignment → vehicle announcement → UDP 13400 discovery → TCP 13400 / TLS 3496 *(assumption)* → `0x0005` with `0x00`/`0x01`/`0xE0` → response `0x10` or negative code | Activated socket with configured tester SA; inactivity timers armed | `UC-NW-010`, `REQ-NW-DIAG-001` |
| `UC-DIAG-002` | Authenticated UDS read and write proxy | Tester, `SWC-DIAG-AUTH-GATE`, target ECU | `0x22` or `0x2E` request | Payload type `0x8001` → `0x29` role check → logical-address allowlist → ISO-TP segmentation → target response `0x8002` | Read value or written DID; no target DTC fabricated by proxy | `REQ-NW-SEC-003`, `REQ-NW-DIAG-002` |
| `UC-DIAG-003` | Secure flash and OTA communication restore | Tester, `ECU-SY-UCM`, `SWC-DIAG-UDS-ROUTER` | Signed campaign + `0x10 0x02` | `0x29` Authentication → `0x28`, `0x85 02` → `0x34`/`0x36`/`0x37` → CRC/signature check → forced `0x85 01`/`0x28 01` | Active A/B slot or last-known-good; communication restored | `UC-NW-011`, `REQ-NW-DIAG-004` |
| `UC-DIAG-004` | SOVD HTTP/REST diagnostic access | Backend or proximity client, `SWC-DIAG-SOVD-ADAPTER` | OAuth token and HTTP/REST request to `/components` or `/faults` | TLS termination → token validation → component resource resolution → mapping to UDS or native SOVD operation → JSON response | Self-describing diagnostic result with own `Dem` evidence | ISO 17978-1:2026, ISO 17978-3:2026 |
| `UC-DIAG-005` | Activation flood and misactivation defence | `SWC-DIAG-DOIP-GW`, `ECU-NW-FW`, `ECU-SY-SEC` | Repeated `0x0005` or unknown SA | Token bucket *(illustrative: 5 attempts per 10 s)* → negative `0x00`/`0x06`/`0x07` → socket close → timestamped IDS event | Availability preserved; safety allowlist unaffected | `UC-NW-008`, `REQ-NW-SEC-004` |
| `UC-DIAG-006` | Route-table CRC failure and read-only fallback | `SWC-DIAG-UDS-ROUTER`, `ECU-SY-SAFE` | NVM CRC mismatch or target bus-off | Fail-no-forward for write services → load last-known-good map → `Dem` DFC → restrict workshop to read-only | No invalid UDS frame forwarded; local safety path intact | `REQ-NW-CFG-004`, `REQ-NW-DIAG-003` |

### 2.2 Mandatory requirement types (32 rows)

All eight mandatory types from [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) §3 are covered. Every unsourced numeric value is marked *(illustrative)* or *(assumption)*. **Status**: Approved for the requirement baseline; pending OEM HARA/TARA and CSMS sign-off on all illustrative values.

#### 2.2.1 Functional requirements

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-DIAG-FR-001` | `ECU-NW-DIAG` shall implement all ISO 13400-2:2025 mandatory DoIP gateway functions: IP assignment, vehicle announcement/discovery, basic status, connection establishment/maintenance, data routing and error handling. | DoIP conformance suite: discovery, `0x0005` activation, alive check `0x0007`/`0x0008`, `0x8001`..`0x8003`, negative header ACK. | ASIL-B / P1 | `REQ-NW-DIAG-001`; `ECU-NW-DIAG` | ISO 13400-2:2025 [URL](https://www.iso.org/standard/87961.html) — accessed 2026-12-26 |
| `REQ-DIAG-FR-002` | The node shall map DoIP/UDSonIP requests into UDSonCAN (ISO 15765-2) and UDSonLIN by CRC-protected logical-address table and wrap target responses and NRCs back into `0x8002`/`0x8003`. | Service matrix test across CAN FD and LIN targets with functional and physical addressing. | ASIL-B / P1 | `REQ-NW-DIAG-002`; `ECU-NW-CGW`, `ECU-ZC-REF` | ISO 14229-1:2026 [URL](https://www.iso.org/standard/87962.html); ISO 15765-2 — accessed 2026-12-26 |
| `REQ-DIAG-FR-003` | The SOVD edge adapter shall expose self-describing HTTP/REST resources for `HPC-CENTRAL` diagnostic data and translate legacy ECU operations via a Classic Diagnostic Adapter while preserving UDS authorisation roles. | SOVD client test of `/components`, `/faults` and `/operations` plus UDS CDA mapping. | QM / SEC / P2 | `UC-DIAG-004`; `HPC-CENTRAL` | ISO 17978-3:2026 [URL](https://www.iso.org/standard/86587.html); AUTOSAR AP R25-11 SOVD explanation [URL](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SOVD.pdf) — accessed 2026-12-26 |
| `REQ-DIAG-FR-004` | During OTA campaigns the router shall forward `0x10 0x02`, `0x28`, `0x85 02` and guarantee `0x85 01`/`0x28 01` restoration on normal end, abort or timeout. | Campaign test with forced abort and power cycle; verify bus communication restored. | ASIL-B / P1 | `REQ-NW-DIAG-004`; `ECU-SY-UCM` | UN R156 01 series (in force 2026-06-04); [D7 derivation](../domains/07-zonal-gateways-and-hpc.md) §3.5 |

#### 2.2.2 Performance and timing requirements

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-DIAG-PERF-001` | DoIP routing shall add <= 10 ms overhead per direction while preserving ISO 14229-2 P2/P2* session timing *(illustrative)*. | Timestamped DoIP-to-UDSonCAN round-trip measurement at worst-case bus load. | ASIL-B / P2 | `REQ-NW-PERF-004` | ISO 13400-2:2025; ISO 14229-2 — accessed 2026-12-26 |
| `REQ-DIAG-PERF-002` | Connection maintenance shall enforce the 2 s initial inactivity timer and 300 s general inactivity timer and release an unresponsive socket after alive check `0x0007`/`0x0008` *(standard-defined timers; verify OEM profile)*. | Inactivity and alive-check timer bench with socket table inspection. | QM / P2 | `REQ-NW-DIAG-001` | ISO 13400-2:2025 [URL](https://www.iso.org/standard/87961.html) — accessed 2026-12-26 |
| `REQ-DIAG-PERF-003` | `Runnable_Dcm_Main` period <= 10 ms and worst-case diagnostic packet WCET <= 1.0 ms *(illustrative)* shall hold under concurrent SOVD and DoIP load. | Worst-case execution trace on HIL under 100 percent diagnostic stress. | ASIL-B / P2 | `UC-DIAG-002`, `UC-DIAG-004` | Engineering budget *(illustrative)* |
| `REQ-DIAG-PERF-004` | SOVD HTTP/REST request-to-UDS dispatch latency <= 250 ms *(illustrative)* excluding target-ECU processing time. | SOVD client timing trace on Vehicle HIL. | QM / P3 | `UC-DIAG-004` | Engineering budget *(illustrative)* |

#### 2.2.3 Safety requirements (ISO 26262:2018)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-DIAG-SF-001` | Diagnostic write/actuator services shall be inhibited while `VehicleSpeed >= 5 km/h` *(illustrative)* or when `ECU-SY-SAFE` asserts a safety-critical state; safety actuation loops remain on G1/G4 islands. | HIL speed injection and `0x2F`/`0x31` denial; verify local brake/steer path intact. | ASIL-B(D) *(illustrative)* / P1 | `REQ-NW-SF-001`; `ECU-SY-SAFE` | ISO 26262:2018 [URL](https://www.iso.org/standard/68383.html) — accessed 2026-12-26 |
| `REQ-DIAG-SF-002` | DoIP activation with activation type `0x08` vehicle-critical-state semantics shall be denied with response `0x08` during non-interruptible software update or MRM *(standard-defined response; OEM policy for state binding)*. | Fault injection during simulated OTA/MRM; confirm `0x08` and no target disturbance. | ASIL-B / P1 | `REQ-DIAG-FR-004` | ISO 13400-2:2025 [URL](https://www.iso.org/standard/87961.html) — accessed 2026-12-26 |
| `REQ-DIAG-SF-003` | Proxy fault, route-CRC failure or diagnostic misuse shall never assert an actuator output or suppress safety DTC reporting; FFI with ASIL control shall be preserved by partition and allowlist separation. | FFI audit, resource-starvation stress andDem retention check under `0x85 02`. | ASIL-B(D) *(illustrative)* / P1 | `REQ-NW-SF-004`; `HAZ-DIAG-001` | ISO 26262-9:2018 Clause 5.4.9/Table 1 — accessed 2026-12-26 |
| `REQ-DIAG-SF-004` | Where automated-driving supervision interacts with diagnostic sessions, `ECU-NW-DIAG` shall not remove SOTIF-relevant fallback monitoring; ISO 21448:2022 arguments remain on the ADS safety case. | SOTIF review and HIL diagnostic-during-ADS test. | ASIL-B(D) *(assumption)* / P2 | `ISO 21448:2022`; `HPC-ADAS` | ISO 21448:2022 [URL](https://www.iso.org/standard/69801.html) — accessed 2026-12-26 |

#### 2.2.4 Security requirements (ISO/SAE 21434, UN R155/R156)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-DIAG-SEC-001` | Write, actuator, routine and flash UDS services shall require `0x29` Authentication (APCE or ACR) as preferred gate; `0x27` SecurityAccess is permitted only for legacy targets with documented CSMS risk acceptance and attempt counters (NRC `0x36`/`0x37`). | Unauthenticated `0x2E`/`0x2F`/`0x31`/`0x34` return NRC `0x33`/`0x34` *(illustrative)*; `0x27` attempt counter verified on legacy path. | ASIL-B / SEC / P1 | `REQ-NW-SEC-003` | ISO 14229-1:2026 [URL](https://www.iso.org/standard/87962.html); AUTOSAR CP R24-11 Dcm [URL](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) — accessed 2026-12-26 |
| `REQ-DIAG-SEC-002` | DoIP TLS on TCP 3496 is an **optional** ISO 13400-2:2025 feature; when enabled by OEM CSMS/TARA policy, authenticated write/flash sessions shall require the secured socket and respond with routing activation negative code `0x07` on an unsecured socket. | TLS 1.2/1.3 handshake and `0x07` enforcement test; unsecured read-only path verified. | SEC / P1 | `REQ-NW-CFG-004`; `UC-DIAG-001` | ISO 13400-2:2025 [URL](https://www.iso.org/standard/87961.html); ACM formal analysis [URL](https://dl.acm.org/doi/fullHtml/10.1145/3600160.3600184) — accessed 2026-12-26 |
| `REQ-DIAG-SEC-003` | Routing activation shall be bound to the physical OBD activation line, configured `DoIPTesterSA` allowlist, selected activation type incl. `0xE0` central security, and logical-address allowlist; unknown source addresses and wrong-socket activations return `0x00`/`0x02`/`0x06` and close the socket. | Negative DoIP conformance fuzz across all activation types. | SEC / P1 | `REQ-NW-SEC-001` | AUTOSAR CP R24-11 SWS DiagnosticOverIP [URL](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf) — accessed 2026-12-26 |
| `REQ-DIAG-SEC-004` | Activation storms, malformed `0x8001` payloads and SOVD token abuse shall be rate-limited *(illustrative: 5 activations per 10 s, 2 concurrent sockets)* and mirrored with StbM timestamps to `ECU-SY-SEC`; fail-closed with safety allowlist preserved. | Flood generator + IDS mirror verification. | SEC / P1 | `REQ-NW-SEC-004`; `ECU-SY-SEC` | UN R155 [2025/5]; [D7 derivation](../domains/07-zonal-gateways-and-hpc.md) §3.4 |
| `REQ-DIAG-SEC-005` | SOVD OAuth 2.0 tokens shall be validated against the OEM PKI/role policy and mapped to `0x29` Authentication roles; no SOVD endpoint may bypass UDS security gating. | Negative token test and role-escalation test on `/operations`. | SEC / P1 | `UC-DIAG-004` | ASAM SOVD [URL](https://www.asam.net/standards/detail/sovd); ISO 17978-3:2026 — accessed 2026-12-26 |

#### 2.2.5 Diagnostics requirements (UDS / DoIP / DTC / DID / RID)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-DIAG-DIA-001` | The gateway shall support UDS `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x2F`, `0x31`, `0x34`–`0x37`, `0x3E`, `0x84`, `0x85` with distinct `0x29` Authentication and `0x27` SecurityAccess handling, and map SOVD `/faults` reads to `0x19`. | UDS SID conformance matrix + SOVD `/faults` equivalence test. | ASIL-B / P1 | `REQ-NW-DIAG-002`; `ECU-NW-CGW` | ISO 14229-1:2026 [URL](https://www.iso.org/standard/87962.html) — accessed 2026-12-26 |
| `REQ-DIAG-DIA-002` | DoIP header version `0x04` *(ISO 13400-2:2025 Edition 3)*, inverse version `0xFB`, payload types `0x0001`–`0x0008`, `0x8001`–`0x8003` and negative ACK `0x09` target busy shall be handled; unsupported payload types return negative ACK. | Packets from all three files generated by protocol fuzzer. | QM / P1 | `REQ-NW-DIAG-001` | ISO 13400-2:2025 [URL](https://www.iso.org/standard/87961.html) — accessed 2026-12-26 |
| `REQ-DIAG-DIA-003` | Proxy paths shall not fabricate target-ECU DTCs; receiving nodes log their own network-loss DTC such as `U0140-87` (FTB `0x87`) *(illustrative OEM mapping)* while `ECU-NW-DIAG` reports its own `Dem` DFCs for activation flood, route CRC, P2 timeout and auth denial. | Disconnect CAN FD branch; verify receiver-side DTC only plus own `Dem` event. | ASIL-B / P2 | `REQ-NW-DIAG-003` | [D7 derivation](../domains/07-zonal-gateways-and-hpc.md) §3.5 |
| `REQ-DIAG-DIA-004` | Security events shall carry StbM-synchronised timestamps, tester SA, activation type and DID/SID context without embedding secrets or private keys. | Log capture inspection and key-leak scan. | SEC / P2 | `REQ-DIAG-SEC-004` | ISO/SAE 21434:2021 [URL](https://www.iso.org/standard/70918.html) — accessed 2026-12-26 |

#### 2.2.6 Configuration and variant requirements

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-DIAG-CFG-001` | `ECU-NW-DIAG` is a vECU partition on `HPC-CENTRAL` for `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001`; no separate physical diagnostic ECU is created *(assumption)*. | Variant BOM and partition manifest review. | QM / P2 | `REQ-NW-CFG-001` | [D7 derivation](../domains/07-zonal-gateways-and-hpc.md) §3.6 |
| `REQ-DIAG-CFG-002` | DoIP TLS 3496 enablement, activation-type policy incl. `0xE0`, `DoIPTesterSA` allowlist, logical-address map and `0x27`/`0x29` security level assignment shall be CRC-protected and configurable per OEM CSMS/TARA. | Signed configuration diff and NVM CRC corruption test with last-known-good fallback. | SEC / P1 | `REQ-NW-CFG-004` | ISO 13400-2:2025 optional TLS/firewall [URL](https://www.iso.org/standard/87961.html) — accessed 2026-12-26 |
| `REQ-DIAG-CFG-003` | Gateway DID coding and SOVD resource catalogue shall be bound to the signed variant manifest; mismatched VIN or variant hash shall inhibit privileged diagnostics. | Variant-swap bench test. | ASIL-B / P2 | `REQ-DIAG-SF-001` | UN R156 01 series — accessed 2026-12-26 |

#### 2.2.7 Interface requirements

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-DIAG-IF-001` | External OBD interface shall use UDP 13400 discovery, TCP 13400 unsecured data and TCP 3496 TLS-secured data *(IANA registered / standard profile)*, with DoIP header version `0x04` per ISO 13400-2:2025. | Wire capture of discovery, activation and data phases. | QM / P1 | `REQ-NW-DIAG-001` | ISO 13400-2:2025; IANA service registry — accessed 2026-12-26 |
| `REQ-DIAG-IF-002` | Internal target interfaces shall use UDSonCAN ISO 15765-2 (CAN FD 64-byte payload per ISO 11898-1:2024), UDSonLIN per ISO 17987 and UDSonIP ISO 14229-5 toward AP services. | Multi-bus conformance capture and ISO-TP segmentation boundary test. | ASIL-B / P1 | `REQ-NW-DIAG-002`, `REQ-NW-IF-001` | ISO 11898-1:2024 [URL](https://www.iso.org/standard/86384.html) — accessed 2026-12-26 |
| `REQ-DIAG-IF-003` | SOVD interface shall use HTTP/REST + JSON over TLS with OAuth 2.0 authorisation and preserve a one-to-one trace from each SOVD operation to its UDS or native AP diagnostic primitives. | SOVD conformance test + operation traceability audit. | QM / SEC / P2 | `REQ-DIAG-FR-003` | ISO 17978-1:2026 [URL](https://www.iso.org/standard/85133.html); ASAM SOVD — accessed 2026-12-26 |
| `REQ-DIAG-IF-004` | Security events and `Dem` freeze frames shall be timestamped from `StbM` fed by `ECU-NW-TSYNC`, with sync-status flag indicating synced/holdover/free-running. | Timestamp offset measurement and IDS ingestion check. | SEC / P2 | `REQ-NW-IF-004` | [D7 derivation](../domains/07-zonal-gateways-and-hpc.md) §3.7 |

#### 2.2.8 Environmental, EMC, thermal and power requirements

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-DIAG-ENV-001` | The diagnostic partition shall meet `HPC-CENTRAL` power and thermal envelope *(illustrative: 2–4 W typical, <= 6 W peak)* and shed non-safety SOVD traffic before safety-plane degradation. | Bench power and thermal soak under diagnostic stress. | QM / P2 | `REQ-NW-ENV-001`, `REQ-NW-ENV-004` | [D7 web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §4 |
| `REQ-DIAG-ENV-002` | OBD activation-line circuitry shall survive ISO 16750 / LV 124 transients, load-dump and ESD without false wake or spurious activation line assertion; UN R10 EMC compliance *(variant test plan pending)*. | EMC chamber, transient generator and ESD test. | ASIL-B / P2 | `REQ-NW-ENV-003` | UN R10; ISO 16750; LV 124 — accessed 2026-12-26 |
| `REQ-DIAG-ENV-003` | Parked quiescent contribution of OBD termination and DoIP PHY shall be <= 5 mA *(illustrative)* with activation-line wake only on authenticated source. | Quiescent-current measurement after sleep timer expiry. | QM / P2 | `REQ-NW-ENV-002` | `NFR-SDV-003` *(illustrative)* |

---

## 3. V-Model Chain with Paired ATP / STP / ITP / UTP

`**Status**: Approved`. Level labels follow [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §1.1 and Spec Kit + `spec-kit-v-model` v0.7.2 ID schema (`REQ`, `ATP`, `SYS`, `STP`, `HAZ`, `ARCH`, `ITP`, `MOD`, `UTP`). Local-only toolchain paths are referenced in plain code only. Every development artefact carries `**Status**: Approved` before its paired test plan executes, and every paired test artefact carries an explicit `**Implements**:` directive.

| Level | Artifact / ID | Requirement or design statement | Traced REQ IDs | Paired test | Gate | `**Implements**:` |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-DIAG-001` | Vehicle diagnostic boundary on `HPC-CENTRAL`: DoIP ISO 13400-2:2025, UDS ISO 14229-1:2026, SOVD ISO 17978, UN R155/R156 CSMS/SUMS scope, variants `VAR-*` | `REQ-DIAG-CFG-001`, `DOM-NW-001` | `ATP-DIAG-001` | **Status**: Approved | `REQ-NW-DIAG-001`, `REQ-NW-SEC-003` |
| `SYS.1` | `SYS1-DIAG-001` | Use cases `UC-DIAG-001`..`006`, vehicle-level diagnostic availability, OBD activation and G3 trust boundary | `REQ-DIAG-FR-001`..`004`, `REQ-DIAG-PERF-001`..`004` | `ATP-DIAG-002` | **Status**: Approved | `DOM-DIAG-001`, `UC-NW-010`, `UC-NW-011` |
| `HAZ` | `HAZ-DIAG-001` | Joint HARA/TARA: unauthenticated write/flash, activation flood, routing-table CRC loss, `0x85 02` restore failure, SOVD role escalation; ASIL/SEC targets *(illustrative)* | `REQ-DIAG-SF-001`..`004`, `REQ-DIAG-SEC-001`..`005` | `ATP-DIAG-003` | **Status**: Approved | `SYS1-DIAG-001`, `HAZ-SY-001` |
| `SYS.2` | `SYS2-DIAG-001` | Allocation to 4 SWCs, TCP 13400 / TLS 3496 policy, logical-address map, `0x29` auth gate, SOVD adapter, P2/P2* budget | `REQ-DIAG-FR-001`..`003`, `REQ-DIAG-PERF-001`..`002` | `STP-DIAG-001` | **Status**: Approved | `SYS1-DIAG-001`, `SYS2-NW-002` |
| `SYS.2` | `SYS2-DIAG-002` | OTA communication control, `0x85 01`/`0x28 01` restore guard, `ECU-SY-SAFE` veto and IDS mirror boundary | `REQ-DIAG-FR-004`, `REQ-DIAG-SF-002`..`003`, `REQ-DIAG-SEC-004` | `STP-DIAG-002` | **Status**: Approved | `HAZ-DIAG-001`, `SYS2-NW-002` |
| `HWE` | `HWE-DIAG-001` | OBD activation-line discrete input, DoIP PHY, CAN FD transceiver, lockstep real-time core, HSM keystore, independent supply supervision | `REQ-DIAG-ENV-001`..`003`, `REQ-DIAG-SF-001` | `STP-DIAG-003` | **Status**: Approved | `SYS2-DIAG-001`, `HWE-NW-001` |
| `SWE.1` | `SWE1-DIAG-001` | SSR: activation-line gate, `0x0005` SA check, `0x29` role gating, route CRC, restore timer, own-`Dem` discipline | `REQ-DIAG-DIA-001`..`004`, `REQ-DIAG-IF-001`..`004` | `ITP-DIAG-001` | **Status**: Approved | `SYS2-DIAG-001`, `SYS2-DIAG-002` |
| `SWE.2` | `ARCH-DIAG-001` (`SWE2-DIAG-001`) | AUTOSAR CP/AP partitioning: 4 SWCs over RTE/VFB, DoIP, Dcm/Dem, CanTp/LinTp, AP DM/SOVD, HSM API | `REQ-DIAG-FR-001`..`004`, `REQ-DIAG-CFG-002` | `ITP-DIAG-002` | **Status**: Approved | `SWE1-DIAG-001` |
| `SWE.3` | `MOD-DIAG-001` (`SWE3-DIAG-001`) | Module design: connection table, token bucket, activation/context state machine, dual-inverted route CRC, bounded ISO-TP buffer, SOVD-to-UDS map | `REQ-DIAG-SF-002`, `REQ-DIAG-PERF-003`, `REQ-DIAG-SEC-004` | `UTP-DIAG-001` | **Status**: Approved | `ARCH-DIAG-001`, `HAZ-DIAG-001` |
| `SWE.4` | `SWE4-DIAG-001` | Code-level design: static allocation, bounded loops, explicit initialisation, MISRA C:2025 / CERT C guards, safe default on CRC or auth failure | `REQ-DIAG-SF-001`..`004`, `REQ-DIAG-SEC-001`..`005` | `UTP-DIAG-002` | **Status**: Approved | `MOD-DIAG-001` |

**Bidirectional closure:** `ATP` verifies `DOM`/`SYS.1`/`HAZ` intent against ISO 13400-2:2025, ISO 14229-1:2026, UN R155/R156 and HARA/TARA; `STP` verifies `SYS.2`/`HWE` allocation and hardware mechanisms; `ITP` verifies `SWE.1`/`SWE.2` SWC/BSW integration, DoIP-UDS translation and SOVD CDA mapping; `UTP` verifies `SWE.3`/`SWE.4` runnables and defensive code.

| Paired test ID | Level | `**Implements**:` | Verification focus | Method | Gate |
|---|---|---|---|---|---|
| `ATP-DIAG-001` | Acceptance | `DOM-DIAG-001` | Regulatory/standard scope and variant coverage | Standards conformance review | **Status**: Approved |
| `ATP-DIAG-002` | Acceptance | `SYS1-DIAG-001` | DoIP discovery/activation/routing, P2/P2* and SOVD access | DoIP + UDS + SOVD tester on HIL | **Status**: Approved |
| `ATP-DIAG-003` | Acceptance | `HAZ-DIAG-001` | HARA/TARA closure, `0x29` gate, `0x85` restore, fail-closed read-only | Attack + fault-injection HIL | **Status**: Approved |
| `STP-DIAG-001` | System | `SYS2-DIAG-001` | DoIP `0xE0`/`0x07`, TLS 3496 optionality, `0x27` vs `0x29` split | System DoIP conformance bench | **Status**: Approved |
| `STP-DIAG-002` | System | `SYS2-DIAG-002` | OTA abort restore, IDS mirror, `ECU-SY-SAFE` veto | Integrated OTA + diagnostic bench | **Status**: Approved |
| `STP-DIAG-003` | System | `HWE-DIAG-001` | Activation-line transients, EMC, thermal, quiescent | EMC/LV 124/thermal bench | **Status**: Approved |
| `ITP-DIAG-001` | Integration | `SWE1-DIAG-001` | Dcm/DoIP/PduR/CanTp/LinTp and own-Dem discipline | Integration HIL with branch disconnect | **Status**: Approved |
| `ITP-DIAG-002` | Integration | `ARCH-DIAG-001` | 4-SWC RTE/VFB wiring, AP DM SOVD bridge, HSM auth | SWC integration bench | **Status**: Approved |
| `UTP-DIAG-001` | Unit | `MOD-DIAG-001` | Connection-table state, token bucket, dual-inverted CRC, restore timer | C/C++ unit harness, MC/DC | **Status**: Approved |
| `UTP-DIAG-002` | Unit | `SWE4-DIAG-001` | Bounded loops, static allocation, auth fallback, no secret leakage | Static analysis + unit tests | **Status**: Approved |

```mermaid
flowchart LR
  DOM["DOM DIAG 001"] --> SYS1["SYS1 DIAG 001"]
  SYS1 --> HAZ["HAZ DIAG 001"]
  HAZ --> SYS2["SYS2 DIAG 001 and 002"]
  SYS2 --> HWE["HWE DIAG 001"]
  SYS2 --> SWE1["SWE1 DIAG 001"]
  SWE1 --> ARCH["ARCH DIAG 001"]
  ARCH --> MOD["MOD DIAG 001"]
  MOD --> SWE4["SWE4 DIAG 001"]
  DOM -.-> ATP1["ATP DIAG 001"]
  SYS1 -.-> ATP2["ATP DIAG 002"]
  HAZ -.-> ATP3["ATP DIAG 003"]
  SYS2 -.-> STP1["STP DIAG 001 and 002"]
  HWE -.-> STP2["STP DIAG 003"]
  SWE1 -.-> ITP1["ITP DIAG 001"]
  ARCH -.-> ITP2["ITP DIAG 002"]
  MOD -.-> UTP1["UTP DIAG 001"]
  SWE4 -.-> UTP2["UTP DIAG 002"]
```

```mermaid
flowchart LR
  subgraph CP["AUTOSAR Classic Platform real-time partition"]
    DOIP["SWC-DIAG-DOIP-GW"]
    AUTH["SWC-DIAG-AUTH-GATE"]
    ROUT["SWC-DIAG-UDS-ROUTER"]
    RTE["RTE and VFB"]
    BSW["DoIP Dcm Dem PduR CanTp LinTp SecOC StbM"]
  end
  subgraph AP["AUTOSAR Adaptive Platform HPC-CENTRAL"]
    SOVD["SWC-DIAG-SOVD-ADAPTER"]
    DM["ara::diag DM UDS and SOVD server"]
    HSM["HSM keystore and PKI"]
  end
  DOIP --> RTE
  AUTH --> RTE
  ROUT --> RTE
  RTE --> BSW
  BSW --> DOIP
  SOVD --> DM
  DM -->|"UDS CDA mapping"| BSW
  AUTH -->|"0x29 role proof"| HSM
  SOVD -->|"OAuth token and role"| AUTH
  ROUT -->|"Own Dem DFC and security event"| BSW
```

---

## 4. Per-SWC Design

Each SWC declares its CP/AP partitioning, interface/signal/service contract, scheduling and calibration, architecture flowchart, decision flowchart with explicit fail-safe branch, sequence diagram, and failure-mode/DTC contract. `**Status**: Approved` and `**Implements**:` directives apply per SWC to `ARCH-DIAG-001` and `SWE1-DIAG-001`.

### 4.1 `SWC-DIAG-DOIP-GW` — DoIP Gateway, Discovery, Activation & Connection Manager

**Role:** Implements ISO 13400-2:2025 mandatory vehicle-gateway functions on the CP real-time partition with AUTOSAR `DiagnosticOverIP` BSW. Manages UDP discovery on 13400, TCP 13400 unsecured data and TCP 3496 TLS-secured data *(optional feature)*, header version `0x04`, activation `0x0005`, alive check `0x0007`/`0x0008`, diagnostic message `0x8001`..`0x8003` and negative ACK handling. **Safety/security:** ASIL-B / SEC.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| External | UDP 13400 discovery, OBD activation line, TCP 13400 or TLS 3496 `0x0005` (7 or 11 bytes) | Vehicle announcement with VIN/EID/GID/logical address; routing activation response `0x10`, `0x00`, `0x02`, `0x06`, `0x07`, `0x08`; `0x8008` alive check | ISO 13400-2:2025; configured `DoIPTesterSA` and activation-type policy |
| Internal | DoIP diagnostic message `0x8001`, AliveCheck `0x0007` | UDS A_Data to `SWC-DIAG-AUTH-GATE` / `SWC-DIAG-UDS-ROUTER`; `0x8002`/`0x8003` response | AUTOSAR DoIP/PduR; socket inactivity 2 s / 300 s *(standard)* |
| Boundary | Flood, malformed header, unsupported payload type | Negative ACK (`0x02` incorrect pattern, `0x03` unsupported type, `0x09` target busy) + socket close + IDS event | Token bucket 5 activations/10 s *(illustrative)* |

**Scheduling:** `Runnable_DoIP_Rx` and `Runnable_DoIP_Tx` event-driven on socket; `Runnable_DoIP_ConnectionMgmt` 10 ms *(illustrative)* managing initial/general inactivity timers and alive check; runs on M7 real-time partition, WCET <= 0.4 ms per DoIP packet *(illustrative)*, CPU <= 8 % *(illustrative)*. **Calibration:** TLS 3496 enable, `DoIPTesterSA` allowlist, accepted activation types (`0x00`, `0x01`, `0xE0`), max concurrent sockets *(illustrative: 2)*, token-bucket rate/burst.

```mermaid
flowchart TD
  subgraph EXT["External diagnostic boundary"]
    LINE["OBD activation line"]
    TST["DoIP tester UDP and TCP"]
  end
  subgraph CORE["SWC-DIAG-DOIP-GW"]
    ANN["Vehicle announcement and discovery"]
    ACT["Routing activation 0x0005 SA and type check"]
    TLSG["Secured socket required 0x07 gate"]
    SOCK["Connection table and inactivity timers"]
    MSG["Diagnostic message 0x8001 to 0x8003 and NACK"]
    TB["Activation token bucket"]
    EV["Security-event emitter"]
  end
  subgraph INNER["CP diagnostic stack"]
    DCM["Dcm and PduR"]
  end
  LINE --> ANN
  TST --> ACT
  ANN --> ACT
  ACT --> TLSG
  TLSG --> SOCK
  TB --> ACT
  SOCK --> MSG
  MSG --> DCM
  ACT -->|"Unknown SA or wrong socket"| EV
  TB -->|"Flood detected"| EV
```

```mermaid
flowchart TD
  START["Incoming DoIP frame"]
  LINE{"Activation line asserted"}
  HDR{"Header version 0x04 and length valid"}
  ACT{"Payload 0x0005 with configured SA and allowed type"}
  SEC{"TLS 3496 required for requested activation"}
  TOK{"Token bucket permits activation"}
  VCRIT{"Vehicle state allows diagnostics"}
  OK["Response 0x10 register socket and arm timers"]
  DENY["Negative response 0x00 0x02 0x06 0x07 or 0x08 and close socket"]
  EV["Log StbM-stamped security event to IDS"]
  START --> LINE
  LINE -->|"No"| DENY
  LINE -->|"Yes"| HDR
  HDR -->|"No"| DENY
  HDR -->|"Yes"| ACT
  ACT -->|"No"| DENY
  ACT -->|"Yes"| SEC
  SEC -->|"No on unsecured socket"| DENY
  SEC -->|"Yes"| TOK
  TOK -->|"No"| EV
  TOK -->|"Yes"| VCRIT
  VCRIT -->|"No"| DENY
  VCRIT -->|"Yes"| OK
  DENY --> EV
```

```mermaid
sequenceDiagram
  participant T as "Workshop DoIP tester"
  participant GW as "SWC-DIAG-DOIP-GW"
  participant FW as "ECU-NW-FW"
  participant IDS as "ECU-SY-SEC"
  T->>GW: "UDP 13400 vehicle discovery request"
  GW->>T: "Vehicle announcement VIN EID GID logical address"
  T->>GW: "TCP 13400 or TLS 3496 connect"
  T->>GW: "Routing activation 0x0005 with activation type 0xE0"
  GW->>FW: "Policy check SA and activation type"
  FW-->>GW: "Allow"
  GW->>T: "Routing activation response 0x10"
  Note over T,IDS: "Failure injection: unsecured socket when TLS required"
  T->>GW: "Routing activation 0x0005 on TCP 13400"
  GW->>T: "Routing activation response 0x07 secure socket required"
  GW->>IDS: "StbM-stamped security event and socket close"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| Unknown tester SA or wrong socket | `SWS_DoIP_00101`/`00104`/`00106`/`00160` | Response `0x00`/`0x02`/`0x06`, socket close | Security-event log; no target DTC |
| TLS required on unsecured socket | `DoIPRoutingActivationSecurityRequired` *(AUTOSAR CP)* | Response `0x07`, socket close | `DIAG_DOIP_TLS_REQUIRED` |
| Vehicle critical during activation | OTA/MRM state flag | Response `0x08`, no routing | `DIAG_DOIP_BUSY_STATE` |
| Activation flood | Token bucket 5 attempts/10 s *(illustrative)* | Reject activation, rate-limit, IDS event | `DIAG_DOIP_FLOOD` |

`**Implements**:` `SWE1-DIAG-001`, `REQ-DIAG-FR-001`, `REQ-DIAG-SEC-002`, `REQ-DIAG-SEC-003`. **Status**: Approved.

### 4.2 `SWC-DIAG-AUTH-GATE` — UDS `0x29`/`0x27` Authentication & SOVD OAuth Policy Gate

**Role:** Enforces the UDS authorisation gate before any privileged diagnostic operation. Implements ISO 14229-1:2026 `0x29` Authentication (Authentication with PKI Certificate Exchange, APCE, and Authentication with Challenge-Response, ACR) as the preferred role-establishment mechanism, with `0x27` SecurityAccess retained for legacy seeded ECUs, plus SOVD OAuth 2.0 token-to-role mapping. **Standards:** ISO 14229-1:2026, ISO/SAE 21434:2021, ISO 17978-3:2026, AUTOSAR CP `Dcm` and AP `ara::diag`. ASIL-B / SEC.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Ingress | UDS `0x29` subfunction APCE/ACR, legacy `0x27` requestSeed/sendKey, SOVD OAuth bearer token | Positive response with role/session handle or NRC `0x33`/`0x34`/`0x36`/`0x37` | HSM-backed PKI verification; attempt counters and back-off |
| Context | `VehicleSpeed`, supply voltage, `ECU-SY-SAFE` state, signed variant manifest | Write/flash gate open or closed | Standstill < 5 km/h *(illustrative)*, voltage > 11 V *(illustrative)* |
| Egress | Approved role + DID/SID allowlist | Authorisation token to `SWC-DIAG-UDS-ROUTER` and `SWC-DIAG-SOVD-ADAPTER` | Per-connection role, revocable certificate, no secret logging |

**Scheduling:** `Runnable_Auth_Challenge` event-driven with <= 500 ms challenge expiry *(illustrative)*; `Runnable_Auth_ConditionCheck` 20 ms *(illustrative)*; certificate chain validation delegated to HSM with bounded WCET <= 3 ms *(illustrative)*. **Calibration:** `0x29` role-to-SID/DID matrix, `0x27` attempt limit *(illustrative: 3)* and delay *(illustrative: 10 s)*, standstill threshold, voltage threshold, OAuth issuer/JWKS pinning.

```mermaid
flowchart TD
  subgraph REQ["Diagnostic requests"]
    UDS["UDS 0x29 APCE or ACR"]
    LEG["Legacy UDS 0x27 seed and key"]
    SOVD["SOVD OAuth 2.0 bearer token"]
  end
  subgraph GATE["SWC-DIAG-AUTH-GATE"]
    HSM["HSM certificate and signature verification"]
    ROLE["Role and SID DID allowlist"]
    COND["Standstill voltage and safe-state gate"]
    CNT["Attempt counter and back-off"]
    DENY["NRC 0x33 0x34 0x36 0x37 and event log"]
  end
  subgraph OUT["Downstream"]
    ROUT["SWC-DIAG-UDS-ROUTER"]
    ADP["SWC-DIAG-SOVD-ADAPTER"]
  end
  UDS --> HSM
  LEG --> CNT
  SOVD --> HSM
  HSM --> ROLE
  CNT --> ROLE
  ROLE --> COND
  COND -->|"Pass"| ROUT
  COND -->|"Pass"| ADP
  HSM -->|"Invalid chain or token"| DENY
  CNT -->|"Attempt limit exceeded"| DENY
  COND -->|"Moving or low voltage"| DENY
```

```mermaid
flowchart TD
  START["Privileged UDS or SOVD request"]
  MECH{"0x29 Authentication presented"}
  LEG{"Legacy target and 0x27 permitted"}
  PROOF{"Certificate chain or ACR proof valid"}
  COND{"Standstill and voltage conditions met"}
  ROLE{"Role allows requested SID DID"}
  GRANT["Issue scoped role and forward request"]
  DENY["Return NRC 0x33 or 0x34 and log security event"]
  START --> MECH
  MECH -->|"Yes"| PROOF
  MECH -->|"No"| LEG
  LEG -->|"Yes"| PROOF
  LEG -->|"No"| DENY
  PROOF -->|"No"| DENY
  PROOF -->|"Yes"| COND
  COND -->|"No"| DENY
  COND -->|"Yes"| ROLE
  ROLE -->|"No"| DENY
  ROLE -->|"Yes"| GRANT
```

```mermaid
sequenceDiagram
  participant T as "Authenticated tester or SOVD client"
  participant A as "SWC-DIAG-AUTH-GATE"
  participant H as "HSM and PKI"
  participant R as "SWC-DIAG-UDS-ROUTER"
  T->>A: "0x29 APCE certificate exchange or ACR challenge"
  A->>H: "Verify chain revocation and proof"
  H-->>A: "Valid role flash_writer"
  A->>A: "Check standstill supply voltage and safe-state flag"
  A->>R: "Scoped role token for 0x2E and 0x34 to 0x37"
  R-->>A: "Target positive response"
  A-->>T: "UDS 0x69 or SOVD 200 OK"
  Note over T,R: "Fault injection: attempt limit exceeded on legacy path"
  T->>A: "0x27 sendKey wrong key after 3 attempts"
  A-->>T: "NRC 0x37 requiredTimeDelayNotExpired"
  A->>A: "Increment DIAG_AUTH_DENIED and notify IDS"
```

**MISRA C:2025 / CERT C-oriented SWE.4 snippet (defensive condition check):**

```c
/* SWE4-DIAG-001: bounded, statically allocated authentication condition check */
#include <stdint.h>
#include <stdbool.h>

#define DIAG_AUTH_MAX_ATTEMPTS 3U
#define DIAG_STANDSTILL_KMH    5U
#define DIAG_MIN_VOLTAGE_MV    11000U

typedef struct {
    uint16_t speed_kmh;
    uint16_t supply_mv;
    uint8_t  failed_attempts;
    bool     safety_critical_active;
    bool     auth_role_verified;
} DiagAuthContext;

bool DiagAuth_PrivilegedAllowed(const DiagAuthContext *const ctx)
{
    bool allowed = false;

    if (ctx == NULL) {
        allowed = false;
    } else if ((ctx->auth_role_verified == true) &&
               (ctx->failed_attempts < DIAG_AUTH_MAX_ATTEMPTS) &&
               (ctx->safety_critical_active == false) &&
               (ctx->speed_kmh < DIAG_STANDSTILL_KMH) &&
               (ctx->supply_mv >= DIAG_MIN_VOLTAGE_MV)) {
        allowed = true;
    } else {
        allowed = false; /* fail-closed; caller emits DIAG_AUTH_DENIED */
    }
    return allowed;
}
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| Missing or invalid `0x29` proof / `0x27` key | HSM verify or `CompareKey` | NRC `0x33`/`0x34` *(illustrative)*; no write forwarded | `DIAG_AUTH_DENIED` |
| Repeated wrong key | Attempt counter | NRC `0x36` then `0x37` delay *(standard NRC semantics)* | `DIAG_AUTH_LOCKOUT` + IDS event |
| Vehicle moving or low voltage | `VehicleSpeed`, supply monitor | Deny write/flash; read-only remains available | `DIAG_AUTH_COND_FAIL` |
| SOVD OAuth token expired or wrong scope | JWKS/issuer validation | HTTP 401/403; no UDS mapping | `DIAG_SOVD_AUTH_DENIED` |

`**Implements**:` `SWE1-DIAG-001`, `REQ-DIAG-SEC-001`, `REQ-DIAG-SEC-005`, `REQ-DIAG-SF-001`. **Status**: Approved.

### 4.3 `SWC-DIAG-UDS-ROUTER` — UDSonIP to UDSonCAN/LIN Router & OTA Restore Guard

**Role:** Translates the authenticated UDS A_Data into UDSonCAN (ISO 15765-2), UDSonLIN or UDSonIP using a CRC-protected static logical-address map, wraps target responses/NRCs back into DoIP `0x8002`/`0x8003`, and enforces the OTA `0x85 01`/`0x28 01` restore guard on session end, abort or timeout. **Safety/security:** ASIL-B / SEC; never fabricates a target-ECU DTC.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Ingress | Authorised UDS request + scoped role token | Physical or functional UDS request on target bus | ISO-TP segmentation, CRC-protected logical-address map |
| Egress | Target response or NRC | DoIP diagnostic message `0x8002`/`0x8003` | P2/P2* preserved with <= 10 ms added overhead *(illustrative)* |
| OTA | `0x10 0x02`, `0x28`, `0x85 02`, `0x34`–`0x37` | Restore command after session end / <= 5 s timeout *(illustrative)* | Dual-inverted restore-arm word; last-known-good map fallback |

**Scheduling:** `Runnable_Uds_Route` event-driven on Dcm/PduR indication; `Runnable_OtaRestoreGuard` 100 ms *(illustrative)* with <= 5 s forced-restore timeout *(illustrative)*; static ISO-TP buffers *(illustrative: 4096 B rx / tx)*, no dynamic allocation. **Calibration:** logical-address allowlist, functional addressing group, ISO-TP block size / separation time, restore timeout, P2/P2* budgets.

```mermaid
flowchart TD
  subgraph IN["Authenticated ingress"]
    DCM["Dcm A_Data from AUTH-GATE"]
    TOK["Scoped role and SID check"]
  end
  subgraph CORE["SWC-DIAG-UDS-ROUTER"]
    MAP["CRC-protected logical-address map"]
    CAN["CanTp ISO-TP UDSonCAN"]
    LIN["LinTp UDSonLIN"]
    IP["UDSonIP AP services"]
    GUARD["Dual-inverted OTA restore guard"]
    OWN["Own Dem DFC reporter"]
  end
  subgraph TGT["Targets"]
    ZCU["ZCU and rim ECUs"]
    AP["HPC AP diagnostic servers"]
  end
  DCM --> TOK
  TOK --> MAP
  MAP --> CAN
  MAP --> LIN
  MAP --> IP
  CAN --> ZCU
  LIN --> ZCU
  IP --> AP
  GUARD --> CAN
  GUARD --> LIN
  GUARD --> IP
  MAP -->|"CRC mismatch or address absent"| OWN
  GUARD -->|"Restore timeout"| OWN
```

```mermaid
flowchart TD
  START["Authorised UDS request"]
  CRC{"Logical-address map CRC valid"}
  ADDR{"Target logical address in allowlist"}
  SID{"SID permitted by role and session"}
  OTA{"Programming or 0x85 02 active"}
  FWD["Forward with ISO-TP and start restore guard"]
  REST["Force 0x85 01 and 0x28 01 restore"]
  SAFE["Fail closed read-only and emit own Dem DFC"]
  START --> CRC
  CRC -->|"No"| SAFE
  CRC -->|"Yes"| ADDR
  ADDR -->|"No"| SAFE
  ADDR -->|"Yes"| SID
  SID -->|"No"| SAFE
  SID -->|"Yes"| OTA
  OTA -->|"Yes"| FWD
  OTA -->|"No"| FWD
  FWD --> REST
  REST -->|"Restore confirmed"| FWD
  REST -->|"Timeout"| SAFE
```

```mermaid
sequenceDiagram
  participant T as "Workshop tester"
  participant R as "SWC-DIAG-UDS-ROUTER"
  participant E as "Target ECU UDSonCAN"
  participant S as "ECU-SY-SAFE"
  T->>R: "0x10 0x02 then 0x28 01 01 then 0x85 02"
  R->>E: "Forward session and communication control"
  E-->>R: "Positive responses"
  R->>R: "Arm dual-inverted restore guard <= 5 s"
  T->>R: "0x34 RequestDownload and 0x36 TransferData"
  R->>E: "ISO-TP segmented flash data"
  Note over T,S: "Fault injection: session aborted before restore"
  R->>S: "Notify diagnostic abort"
  R->>E: "Forced 0x85 01 and 0x28 01 before timeout"
  R-->>T: "DoIP 0x8003 negative ack and restore confirmed"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| Logical-address map CRC mismatch | Boot and periodic CRC | Inhibit routing; load last-known-good; read-only workshop mode | `DIAG_ROUTE_CRC` |
| Target logical address absent or bus-off | Map lookup / `CanSM` | DoIP `0x8003` NACK `0x09` target busy *(2025)*; no fabricated target DTC | `DIAG_TARGET_UNREACHABLE`; receiver logs own `U0140-87` *(illustrative)* |
| P2/P2* timeout on target path | ISO 14229-2 timer | Report timeout to tester; force `0x85 01`/`0x28 01` | `DIAG_RESPONSE_TIMEOUT` |
| OTA restore timer expiry | `Runnable_OtaRestoreGuard` | Forced communication/DTC restore, campaign abort | `DIAG_OTA_RESTORE_FAIL` |

`**Implements**:` `SWE1-DIAG-001`, `REQ-DIAG-FR-002`, `REQ-DIAG-FR-004`, `REQ-DIAG-DIA-003`. **Status**: Approved.

### 4.4 `SWC-DIAG-SOVD-ADAPTER` — SOVD HTTP/REST Edge Adapter & Classic Diagnostic Adapter

**Role:** Provides the service-oriented vehicle diagnostics edge API over HTTPS/REST + JSON with OAuth 2.0 authorisation on the AP partition of `HPC-CENTRAL`, exposing self-describing resources for HPC diagnostic data and mapping classic ECU operations through a Classic Diagnostic Adapter onto `SWC-DIAG-AUTH-GATE` and `SWC-DIAG-UDS-ROUTER`. **Standards:** ASAM SOVD, ISO 17978-1:2026, ISO 17978-3:2026, AUTOSAR AP R25-11 `ara::diag` Diagnostic Management. **Safety/security:** QM / SEC; strictly subordinate to UDS authorisation roles.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| External | HTTPS REST `/components`, `/faults`, `/operations`, `/modes` with OAuth bearer token | JSON diagnostic data, fault records, operation results | TLS, OAuth 2.0, role-to-UDS mapping |
| Internal | Mapped UDS/Dem requests | Authorised UDS requests via `AUTH-GATE` → `UDS-ROUTER`; AP-native DM calls | No direct bus access; UDS authorisation never bypassed |
| Modes | SOVD `communication_control`, `control_dtc_settings` *(standardised SOVD modes per AUTOSAR AP DM)* | Equivalent `0x28`/`0x85` behaviour with restore guard | Bounded timeout, `Dem` event report |

**Scheduling:** Event-driven request handler on AP partition with bounded worker pool *(illustrative: 4 workers)*; request timeout 250 ms to dispatch *(illustrative)*; no critical ASIL control responsibility. **Calibration:** OAuth issuer/JWKS pinning, resource-to-DID/RID map, allowed SOVD modes, TLS profile *(assumption)*.

```mermaid
flowchart TD
  CLI["SOVD client proximity remote or in-vehicle"]
  subgraph AP["AUTOSAR AP R25-11 partition"]
    TLS["HTTPS TLS and OAuth validation"]
    RES["Self-describing REST resources"]
    CDA["Classic Diagnostic Adapter mapping"]
    DM["ara::diag DM UDS and SOVD"]
  end
  subgraph CP["CP partition"]
    AUTH["SWC-DIAG-AUTH-GATE"]
    ROUT["SWC-DIAG-UDS-ROUTER"]
  end
  CLI --> TLS
  TLS --> RES
  RES -->|"HPC native data"| DM
  RES -->|"Legacy ECU operation"| CDA
  CDA --> AUTH
  AUTH --> ROUT
  DM -->|"Own Dem evidence"| RES
```

```mermaid
flowchart TD
  START["SOVD HTTP REST request"]
  TOK{"OAuth token valid and scope sufficient"}
  RES{"Component resource in signed catalogue"}
  MODE{"Mode operation allowed in current session"}
  MAP{"Map to UDS DID RID or native AP call"}
  OK["Dispatch through AUTH-GATE and return JSON"]
  DENY["HTTP 401 or 403 and log DIAG_SOVD_AUTH_DENIED"]
  FALL["HTTP 404 or 409 and log DIAG_SOVD_RESOURCE_DENIED"]
  START --> TOK
  TOK -->|"No"| DENY
  TOK -->|"Yes"| RES
  RES -->|"No"| FALL
  RES -->|"Yes"| MODE
  MODE -->|"No"| FALL
  MODE -->|"Yes"| MAP
  MAP --> OK
```

```mermaid
sequenceDiagram
  participant C as "SOVD client"
  participant A as "SWC-DIAG-SOVD-ADAPTER"
  participant G as "SWC-DIAG-AUTH-GATE"
  participant R as "SWC-DIAG-UDS-ROUTER"
  C->>A: "GET /components with OAuth bearer token"
  A->>A: "Validate issuer signature and scope"
  A->>G: "Request mapped role for 0x19 ReadDTCInformation"
  G-->>A: "Scoped read role granted"
  A->>R: "Forward mapped 0x19 request"
  R-->>A: "Target DTC snapshot with own-Dem separation"
  A-->>C: "JSON /faults response"
  Note over C,R: "Failure injection: token scope escalation attempt"
  C->>A: "POST /operations/flash_write with read-only token"
  A-->>C: "HTTP 403 Forbidden"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| Invalid, expired or over-scoped OAuth token | Token validation against pinned JWKS | HTTP 401/403; no UDS dispatch | `DIAG_SOVD_AUTH_DENIED` |
| Unknown component or operation | Signed resource catalogue | HTTP 404/409; no legacy bus traffic | `DIAG_SOVD_RESOURCE_DENIED` |
| AP DM UDS/SOVD capability mismatch | Capability negotiation | Disable unsupported endpoints; report degraded status | `DIAG_SOVD_MODE_UNSUPPORTED` |

`**Implements**:` `SWE1-DIAG-001`, `REQ-DIAG-FR-003`, `REQ-DIAG-SEC-005`, `REQ-DIAG-IF-003`. **Status**: Approved.

---

## 5. Operating Modes, DTC/UDS Discipline and Timing Summary

```mermaid
stateDiagram-v2
  [*] --> NOT_READY
  NOT_READY --> DISCOVERABLE: "Activation line asserted and IP assigned"
  DISCOVERABLE --> ROUTING_ACTIVE: "0x0005 accepted with code 0x10"
  ROUTING_ACTIVE --> READ_ONLY: "0x22 and 0x19 requests"
  READ_ONLY --> AUTHENTICATED: "0x29 Authentication and conditions OK"
  AUTHENTICATED --> OTA_PROGRAMMING: "0x10 0x02 with 0x28 and 0x85 02"
  OTA_PROGRAMMING --> RESTORING: "Session end or restore timeout"
  RESTORING --> ROUTING_ACTIVE: "0x85 01 and 0x28 01 confirmed"
  ROUTING_ACTIVE --> FAIL_CLOSED: "Route CRC fault or activation flood"
  FAIL_CLOSED --> READ_ONLY: "Last-known-good map restored"
  ROUTING_ACTIVE --> SOCKET_CLOSED: "Alive check or inactivity timeout"
  OTA_PROGRAMMING --> SOCKET_CLOSED: "Unrecoverable fault abort"
  SOCKET_CLOSED --> DISCOVERABLE: "New connection requested"
```

**Distinct `0x27` vs `0x29` discipline (ISO 14229-1:2026):** `0x27` SecurityAccess is the legacy symmetric seed-and-key gate with attempt counters and NRC `0x36`/`0x37`; `0x29` Authentication is the preferred asymmetric PKI certificate exchange (APCE) or challenge-response (ACR) mechanism that establishes a revocable, role-scoped authorisation per connection. Both services remain in the 2026 edition (whose foreword lists ResponseOnEvent `0x86` corrections as the main change); `ECU-NW-DIAG` uses `0x29` for all new write/actuator/flash flows and restricts `0x27` to G5 legacy targets.

| DoIP payload / UDS SID | Meaning in `ECU-NW-DIAG` |
|---|---|
| `0x0001` / `0x0004` | Vehicle announcement / vehicle identification response |
| `0x0002` / `0x0003` | Vehicle discovery request / response (UDP 13400) |
| `0x0005` / `0x0006` | Routing activation request / response (`0x00`, `0x02`, `0x06`, `0x07`, `0x08`, `0x10`) |
| `0x0007` / `0x0008` | Alive check request / response |
| `0x8001` / `0x8002` / `0x8003` | Diagnostic message request / positive response / negative ACK (`0x09` target busy) |
| `0x10`, `0x28`, `0x85` | Session control, CommunicationControl, ControlDTCSetting with restore guard |
| `0x22`, `0x2E`, `0x19`, `0x14` | DID read/write, DTC read/clear; proxy logs own `Dem` only |
| `0x27` vs `0x29` | Legacy seed-key gate vs preferred role-scoped Authentication |
| `0x31`, `0x34`–`0x37`, `0x3E`, `0x84` | RoutineControl, flash download sequence, TesterPresent, SecuredDataTransmission |

**Fault class summary:**

| Fault class | Detection | Safe state | DTC / UDS handling |
|---|---|---|---|
| Activation storm / unknown SA | Token bucket + SA allowlist | Reject `0x00`/`0x06`, close socket | `DIAG_DOIP_FLOOD`, IDS event; no target DTC |
| Auth bypass attempt | `0x29`/`0x27` role check + OAuth scope | NRC `0x33`/`0x34`, HTTP 403 | `DIAG_AUTH_DENIED`, `DIAG_SOVD_AUTH_DENIED` |
| Route-table CRC failure | Dual-inverted CRC check | Last-known-good map, read-only | `DIAG_ROUTE_CRC` |
| Target unreachable / bus-off | `CanSM` / ISO-TP timeout | DoIP NACK `0x09`, restore `0x85 01`/`0x28 01` | `DIAG_TARGET_UNREACHABLE`; receiver logs own `U0140-87` *(illustrative)* |
| Thermal / low-voltage | Supply and temperature monitor | Shed SOVD load, preserve DoIP read path | `DIAG_THERMAL_DERATE`, `DIAG_LV_RECOVERY` |

End-to-end worst-case budget *(illustrative)*: DoIP receive <= 0.4 ms + auth role check <= 1.0 ms + logical-address lookup and ISO-TP segmentation <= 1.5 ms + CAN FD queuing <= 2.0 ms + target processing (excluded) = **<= 4.9 ms** added overhead per direction, within the <= 10 ms `REQ-DIAG-PERF-001` target and ISO 14229-2 P2/P2*. These are engineering budgets, not measured production values.

---

## Reality Cross-Check

1. **DoIP gateway functions are mandatory; TLS, entity status monitoring and DoIP firewall are optional.** ISO 13400-2:2025 (Edition 3, published 2025-06) specifies mandatory IP assignment, vehicle announcement/discovery, basic status, connection establishment/maintenance, data routing and error handling, and explicitly lists DoIP entity status monitoring, TLS and DoIP entity firewall capabilities as optional. TLS on port 3496 is therefore modelled as an OEM CSMS/TARA decision in `REQ-DIAG-SEC-002`, not as a standard-mandated property; server authentication is required by the TLS profile while client authentication is optional because UDS normally authenticates the client.
2. **`0xE0` central-security activation and TLS enforcement `0x07` are real but policy-bound.** ISO 13400-2:2025 and AUTOSAR CP `DiagnosticOverIP` define activation type `0xE0` as the OEM-specific central-security approach and response code `0x07` as "denied because the specified activation type requires a secure TLS TCP_DATA socket". `0x08` denotes vehicle critical state, for example interrupted software update. Exact `DoIPTesterSA` ranges, `0xE0` confirmation workflow and TLS cipher profiles remain OEM calibration *(assumption)*.
3. **ISO 14229-1:2026 retains both `0x27` and `0x29`.** The fourth edition (published 2026-06-05) incorporates Amendment 1:2022 and lists corrections to ResponseOnEvent (`0x86`) as its main change; the service set is unchanged. `0x29` Authentication (APCE / ACR, role per connection, revocable certificate) is preferred over `0x27` SecurityAccess (symmetric seed-key, attempt counters), which remains necessary for legacy G5 targets. Security guidance recommends migrating from `0x27` to `0x29` on new architectures.
4. **SOVD is an ISO/ASAM standardised complement, not a replacement for the DoIP gateway.** ISO 17978-1:2026 (general information) and ISO 17978-3:2026 (API) standardise service-oriented vehicle diagnostics using HTTP/REST, JSON and OAuth for proximity, remote and in-vehicle use cases, with UDS accessible through a Classic Diagnostic Adapter. AUTOSAR AP R25-11 Diagnostic Management implements a UDS server and SOVD server but explicitly states that the **DoIP gateway is not supported by AP DM** — so ISO 13400-2 gateway routing stays on the CP `ECU-NW-DIAG` / `ECU-NW-CGW` path while SOVD maps through the adapter.
5. **Proxy DTC discipline is an engineering rule, not a standard DTC assignment.** `U0140-87` (FTB `0x87`) is an *(illustrative OEM-specific mapping)* for receiver-side network loss; `ECU-NW-DIAG` reports only its own `Dem` DFCs and timestamped security events, never target-ECU DTCs. UN R155 [2025/5] treats gateways and external diagnostic interfaces as critical elements, justifying the activation-line, auth, rate-limit and event-log controls.
6. **Open calibration gaps.** TLS 3496 enablement, `0xE0` confirmation workflow, `DoIPTesterSA` list, logical-address map, `0x27`/`0x29` security-level matrix, SOVD OAuth issuer/JWKS pinning, 2–4 W typical / <= 6 W peak power, <= 5 mA quiescent, 5 activations/10 s token bucket, 2 s/300 s inactivity profile, standstill 5 km/h and <= 10 ms routing overhead are *(illustrative)* or *(assumption)* pending OEM CSMS/TARA, HARA, HIL timing and thermal sign-off. The split of duty between `ECU-NW-DIAG`, `ECU-NW-CGW`, `ECU-NW-FW` and `ECU-SY-SEC` vECU partitions remains an OEM architecture decision.

---

- **Vehicle-level failure-point handoff (`VLP-019`, `VLP-020` (P0-7 / P1-4)):** per [vehicle-level failure-point audit](../audits/vehicle-level-failure-point-audit.md), fail-closed DoIP/SOVD boundary, `0x29` Authentication with `0x27` fallback separation, and bounded `0x85`/`0x28` session restoration remain to be proven at vehicle level *(residual vehicle-level proof item)*.
## References

All sources accessed **2026-12-26**. Standards-body and public-documentation URLs only; local-only toolchain and internal playbooks are referenced in plain code, never linked.

1. ISO — ISO 13400-2:2025, Road vehicles — Diagnostic communication over Internet Protocol (DoIP), Part 2: Transport protocol and network layer services (mandatory gateway functions; optional TLS, DoIP entity status monitoring and firewall; protocol version `0x04`) — <https://www.iso.org/standard/87961.html> — accessed 2026-12-26.
2. ISO — ISO 14229-1:2026, Road vehicles — Unified diagnostic services (UDS), Part 1: Application layer (`0x27` SecurityAccess, `0x29` Authentication, `0x86` corrections) — <https://www.iso.org/standard/87962.html> — accessed 2026-12-26.
3. ISO — ISO 17978-1:2026, Road vehicles — Service-oriented vehicle diagnostics (SOVD), Part 1: General information, definitions, rules and basic principles — <https://www.iso.org/standard/85133.html> — accessed 2026-12-26.
4. ISO — ISO 17978-3:2026, Road vehicles — Service-oriented vehicle diagnostics (SOVD), Part 3: Application programming interface (API) — <https://www.iso.org/standard/86587.html> — accessed 2026-12-26.
5. ASAM — ASAM SOVD, Service-Oriented Vehicle Diagnostics (HTTP/REST, JSON, OAuth, UDS as a subset, proximity/remote/in-vehicle) — <https://www.asam.net/standards/detail/sovd> — accessed 2026-12-26.
6. AUTOSAR AP R25-11 — Explanation of Service-Oriented Vehicle Diagnostics (SOVD reference architecture, HPC feasibility, UDS integration) — <https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SOVD.pdf> — accessed 2026-12-26.
7. AUTOSAR AP R25-11 — Specification of Diagnostics (UDS/SOVD Diagnostic Management, DoIP gateway unsupported by DM, DoIP protocol version 4, SOVD mode limitations) — <https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf> — accessed 2026-12-26.
8. AUTOSAR CP R24-11 — Specification of Diagnostic over IP (`0x0005` routing activation, `0xE0` central security, response codes `0x00`/`0x02`/`0x06`/`0x07`/`0x08`/`0x10`, `DoIPRoutingActivationSecurityRequired`) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf> — accessed 2026-12-26.
9. AUTOSAR CP R24-11 — Specification of Diagnostic Communication Manager (`0x29` Authentication and `0x27` SecurityAccess) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf> — accessed 2026-12-26.
10. ACM Digital Library — Formal Security Analysis of Vehicle Diagnostic Protocols (DoIP TLS optionality, TLS 1.2/1.3 cipher suites, server-only authentication requirement, TLS 1.3 recommendation) — <https://dl.acm.org/doi/fullHtml/10.1145/3600160.3600184> — accessed 2026-12-26.
11. Diadrom — ISO 14229-1:2026: what changed in the new UDS edition (`0x27` and `0x29` retained; `0x86` corrections) — <http://diadrom.com/insights/iso-14229-1-2026-what-changed> — accessed 2026-12-26.
12. ISO — ISO 26262:2018 (Parts 2–9), Road vehicles — Functional safety — <https://www.iso.org/standard/68383.html> — accessed 2026-12-26; ISO — ISO 21448:2022, Road vehicles — Safety of the intended functionality — <https://www.iso.org/standard/69801.html> — accessed 2026-12-26.
13. ISO — ISO/SAE 21434:2021, Road vehicles — Cybersecurity engineering — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26; UNECE — UN Regulation No. 155, Cyber security and cyber security management system — <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security> — accessed 2026-12-26.
14. ISO — ISO 11898-1:2024 / ISO 15765-2 / ISO 17987 / ISO 14229-2 / ISO 14229-5 — <https://www.iso.org/standard/86384.html> — accessed 2026-12-26.
15. [D7 domain derivation](../domains/07-zonal-gateways-and-hpc.md) §3, §7.2, §8, §9; [D7 web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §2.6, §3, §4 — accessed 2026-12-26.

