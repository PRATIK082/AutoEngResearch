# ECU-D8-SOVD Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-d8-sovd.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-d8-sovd.md).

## 1. Working Concept, Placement and Envelope

### 1.1 Working concept (SYS.1 / SYS.2)

`ECU-D8-SOVD` is the **self-describing, service-oriented diagnostic endpoint** of the SDV vehicle. It exposes an ISO 17978-1:2026 / ISO 17978-3:2026 HTTP/REST + JSON API secured by TLS and OAuth 2.0 authorisation, advertises itself over DNS-SD/mDNS (RFC 6763 / RFC 6762), and serves both native HPC diagnostic resources and legacy UDS ECUs through a SOVD-to-UDS translation block acting as an on-board test client. UDS is a subset of the SOVD API; unlike UDS/DoIP, SOVD requires no ODX file on the client side for interpretation because the server delivers self-describing JSON derived from DEXT `DiagnosticDataElements` and `compuMethod` definitions ([AUTOSAR AP R25-11 Explanation of SOVD](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SOVD.pdf), accessed 2026-12-26).

Governing rules inherited from [D8 domain derivation](../domains/08-safety-cyber-ota-diagnostics.md) and [D8 web evidence](../web-evidence/08-safety-cyber-ota-diagnostics.md) §`G-D8-05`:

1. **No actuator authority, no FTTI participation.** `ECU-D8-SOVD` is a QM/SEC diagnostic service; it translates requests into authorisation-scoped UDS primitives and never closes a control loop. All safety actuation remains on `ECU-SY-SAFE` / G1–G4 islands. SOVD traffic must never increase safety-plane heartbeat jitter or starve `ECU-SY-EDR` capture.
2. **TLS and proximity are explicit policy gates, not implicit stack properties.** Per AUTOSAR `SWS_DM_01371`, HTTP connections are secured using TLS according to `SovdModuleInstantiation.securePropsForTcp`; OAuth bearer tokens are resolved through `SovdAuthorization` into DEXT `DiagnosticAuthRoles` originally defined for UDS `0x29` Authentication, and privileged operations require `SovdProximityChallenge` proof of physical proximity.
3. **Own-event DTC discipline.** The SOVD server publishes its own `Dem`/security DFCs (discovery abuse, TLS handshake failure, token denial, translation timeout, SOVD lock contention); it never fabricates target-ECU DTCs. Classic target faults originate in `ECU-SY-DEM` and are reached only via the translation path.

Five cooperating software components realise the working concept:

| SWC ID | Name | AUTOSAR partition | Primary standards | Safety / security target *(illustrative)* |
|---|---|---|---|---|
| `SWC-SOVD-GW-DISCOVERY` | SOVD Gateway, URI Entity Reverse Proxy & DNS-SD/mDNS Discovery | AP R25-11 `SovdGatewayInstantiation`, hardened POSIX HTTP reverse proxy | ISO 17978-1:2026, ISO 17978-3:2026, RFC 6762, RFC 6763, AUTOSAR AP EXP SOVD §2.1 | QM / SEC |
| `SWC-SOVD-API-SERVER` | Self-Describing REST/JSON Capability, Data, Fault, Operation & Mode Server | AP R25-11 `ara::diag` DM SOVD Server, `SovdServerInstantiation` | `SWS_DM_01369`, `01372`–`01376`, ASAM SOVD 1.0/1.1, ISO 17978-3:2026, DEXT/TPS_Manifest | QM / SEC |
| `SWC-SOVD-AUTH-TLS` | TLS, OAuth 2.0 Role Resolution & Proximity Challenge Gate | AP R25-11 DM `SovdAuthorization` / `SovdProximityChallenge` + `ECU-SY-PKI`/`HSM` client | `SWS_DM_01371`, RFC 6749, ISO 14229-1:2026 `0x29`, ISO/SAE 21434:2021, UN R155 [2025/5] | QM / SEC |
| `SWC-SOVD-UDS-CDA` | SOVD-to-UDS Translation & Classic Diagnostic Adapter | AP R25-11 DM translation block, on-board test client toward `ECU-SY-DCM` | ASAM SOVD / ODX-defined mapping, ISO 14229-1:2026, ISO 17978-3:2026, ISO 15765-2:2024 | QM / SEC |
| `SWC-SOVD-LOCK-LEDGER` | Software-Cluster SOVD Lock, Rate-Limit & Security-Event Ledger | AP R25-11 DM session/lock supervisor + `ECU-SY-SEC` IDS mirror | `SWS_DM_01375`, ISO/SAE 21434:2021, UN R155 [2025/5], ISO 26262-9:2018 Cl. 5.4.9/Table 1 | QM / SEC; ASIL-B(D) FFI boundary *(illustrative)* |

```mermaid
flowchart LR
  CLI["Proximity workshop client or remote backend"]
  VLAN["Trusted diagnostic VLAN and ECU-NW-FW"]
  GW["SWC-SOVD-GW-DISCOVERY DNS-SD and mDNS"]
  AUTH["SWC-SOVD-AUTH-TLS OAuth and proximity"]
  API["SWC-SOVD-API-SERVER REST JSON"]
  LOCK["SWC-SOVD-LOCK-LEDGER"]
  CDA["SWC-SOVD-UDS-CDA translation"]
  DCM["ECU-SY-DCM UDS 0x22 0x2E 0x29"]
  NW["ECU-NW-DIAG DoIP router"]
  DEM["ECU-SY-DEM and UCM"]
  IDS["ECU-SY-SEC IDS and SOC"]
  CLI -->|"HTTPS REST OAuth and mDNS query"| VLAN
  VLAN --> GW
  GW --> AUTH
  AUTH --> API
  AUTH -->|"Proximity proof required"| CLI
  API --> LOCK
  API -->|"Native HPC resource"| DEM
  API -->|"Classic ECU resource"| CDA
  CDA -->|"On-board UDS test client"| DCM
  DCM -->|"UDSonCAN and UDSonIP"| NW
  LOCK -->|"Timestamped security event"| IDS
  GW -->|"Discovery abuse event"| IDS
```

Traces `DOM-SOVD-001`, `SYS1-SOVD-001`, `UC-SOVD-001`, `REQ-SOVD-FR-001`, `REQ-SOVD-SEC-001`, `G-D8-05`, `GAP-D5-13`.

### 1.2 Boundary context — why a separate canonical ID is required

[Discovery audit §3](../audits/missing-ecu-discovery.md) requires a separate dossier because the three diagnostic roles differ in transport, discovery model, API semantics and trust context. The table below fixes the ownership seams so no dossier claims duplicate authority.

| Dimension | `ECU-D8-SOVD` (this dossier) | `ECU-SY-DCM` | `ECU-NW-DIAG` |
|---|---|---|---|
| Primary role | SOVD Server, self-describing HTTP/REST + JSON endpoint | UDS Diagnostic Communication Manager and session/P2/P2*/S3 authority | DoIP ISO 13400-2:2025 router, activation line and logical-address gateway |
| Discovery | DNS-SD/mDNS (`_sovd._tcp` service type *(assumption)*), static or dynamic internal endpoints | None beyond UDS functional/physical addressing | UDP 13400 vehicle discovery, vehicle announcement with VIN/EID/GID |
| Transport / ports | HTTPS over TCP 443 *(assumption)*, TLS secured per `SWS_DM_01371`; mDNS UDP 5353 (RFC 6762) | UDSonCAN ISO 15765-2, UDSonLIN, UDSonIP ISO 14229-5 | UDP 13400, TCP 13400 unsecured, optional TLS TCP 3496 |
| Authorisation | OAuth 2.0 bearer token via `SovdAuthorization` + `SovdProximityChallenge`, mapped onto `0x29` DEXT roles | UDS `0x29` Authentication (APCE/ACR) preferred, `0x27` SecurityAccess legacy fallback | DoIP routing activation `0x0005` incl. `0xE0` central security, `0x07` secure socket required |
| Data interpretation | Server-side JSON with DEXT `compuMethod`; no client ODX dependency | Client-side ODX interpretation of byte-stream DID/DTC payloads | Transparent `0x8001`/`0x8002`/`0x8003` payload routing |
| Target reach | Native HPC Software Clusters + Classic UDS via SOVD-to-UDS translation | Dispatches UDS services to local/zone SWCs and `ECU-SY-DEM` | Routes DoIP/UDSonIP to zone/rim buses via logical-address map |

**Seam rule:** `ECU-D8-SOVD` **delegates** privileged Classic operations to `ECU-SY-DCM` and transport routing to `ECU-NW-DIAG`; it does not include a second DoIP gateway (AUTOSAR AP DM explicitly does not support the DoIP gateway, [SWS Diagnostics R25-11 §4.1.2](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf)).

### 1.3 Placement gate decision G1–G5

Placement gates follow [sdv-architecture-overview.md](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) §4 and [D8 domain derivation](../domains/08-safety-cyber-ota-diagnostics.md). `ECU-D8-SOVD` resolves to **G3**, paired with **G4** trust services and **G5** external boundary controls; G1/G2 are excluded from direct authority.

| Gate | Criterion | Application to `ECU-D8-SOVD` |
|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms *(illustrative)*, fail-safe actuator loop | **Excluded.** No actuator loop and no FTTI path; `ECU-SY-SAFE` retains independent veto on any diagnostic-influenced action |
| `G2` | Regional I/O, LIN/CAN FD rim, local power switching | **Boundary only.** Rim ECUs are reached solely via `ECU-SY-DCM` / `ECU-NW-DIAG` translation, never by direct bus writes |
| `G3` | Cross-zone orchestration, service discovery, OTA campaign, diagnostics | **Primary.** SOVD Gateway, DM SOVD Server, mDNS/DNS-SD and REST resources execute on `HPC-CENTRAL` |
| `G4` | Safety redundancy / variant portability | **Shared.** Signed SOVD capability catalogue, last-known-good DEXT mapping, `ECU-SY-HSM`/`PKI` proof, `ECU-SY-DEM` own-event separation |
| `G5` | External / cloud interface and legacy certified black boxes | **Boundary only.** `ECU-NW-FW`/`ECU-SY-SEC` terminate untrusted remote traffic; G5 legacy ECUs remain behind allowlisted UDS translation |

```mermaid
flowchart TD
  START["New diagnostic or service path"]
  G1{"ASIL-D actuator loop with illustrative FTTI target"}
  G2{"Regional rim I-O or local power switching"}
  G3{"Self-describing SOVD endpoint or cross-zone diagnostics"}
  G4{"Trust services or signed capability mapping"}
  EDGE["G1 keep on ECU-SY-SAFE island"]
  ZONE["G2 allocate to ZCU and ECU-SY-DCM"]
  SOVD["G3 plus G4 host on ECU-D8-SOVD"]
  EXT["G5 firewall and legacy UDS translation only"]
  START --> G1
  G1 -->|"Yes"| EDGE
  G1 -->|"No"| G2
  G2 -->|"Yes"| ZONE
  G2 -->|"No"| G3
  G3 -->|"Yes"| G4
  G4 -->|"Yes or No"| SOVD
  G3 -->|"No"| EXT
  SOVD -->|"Classic target"| EXT
```

### 1.4 Host, SoC class, stack, power/signal path and redundancy topology

| Attribute | Derivation | Evidence / status |
|---|---|---|
| Host | `HPC-CENTRAL` vECU partition alongside `ECU-SY-DCM` and `ECU-SY-UCM` | [Discovery audit](../audits/missing-ecu-discovery.md) §2 row 8; *not a separate hardware box* *(assumption)* |
| SoC class | Automotive HPC application processor with multi-core POSIX/AP execution, hardware security module, 100/1000BASE-T1 Ethernet MAC and time-sensitive networking support *(illustrative class)* | [AUTOSAR AP EXP SOVD](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SOVD.pdf) §1 "feasible on HPC machines due to required technologies such as HTTPS" — accessed 2026-12-26 |
| OS / stack | AUTOSAR AP R25-11 `ara::diag` Diagnostic Management (SOVD Server per `SWS_DM_01369`), `SovdGatewayInstantiation`, `SovdServerInstantiation`, DEXT/TPS_Manifest, `ara::ucm`/`ara::vucm`, POSIX HTTPS stack; ISO 17978-1/-2/-3:2026; ASAM SOVD 1.0.0 and 1.1; ISO 20077 ExVe | [SWS Diagnostics R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf) §4.1.3, §7.2 — accessed 2026-12-26 |
| External interfaces | HTTPS/REST + JSON over TLS *(TCP 443 assumed)*; DNS-SD over mDNS UDP 5353 (RFC 6762/6763); remote backend HTTP forwarding via `Backend Connectivity` functional block | [EXP SOVD](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SOVD.pdf) §2.1, §2.4 — accessed 2026-12-26 |
| Internal interfaces | 100/1000BASE-T1 automotive Ethernet with TSN / gPTP time base, SOME/IP service discovery for health/status, DoIP/UDSonIP via `ECU-NW-DIAG` and `ECU-SY-DCM`, CAN FD / LIN reached by translation only | [D7 derivation](../domains/07-zonal-gateways-and-hpc.md), [D8 derivation](../domains/08-safety-cyber-ota-diagnostics.md) — accessed 2026-12-26 |
| Electrical | 9–16 V nominal operating, 6 V cold-crank recovery *(illustrative)*; parked quiescent contribution of the SOVD partition <= 10 mA *(illustrative)*; ISO 16750 / LV 124 transients, UN R10 EMC | Variant-specific test plan pending *(assumption)* |
| Thermal / power | Typical 1–3 W SOVD service share, peak <= 5 W *(illustrative)*; ambient -40 to 105 °C, junction <= 125 °C *(illustrative pending HPC BOM sign-off)* | Engineering envelope; calibrate on selected `HPC-CENTRAL` BOM |
| Memory / timing | <= 4 % HPC RAM share, <= 8 concurrent HTTPS sessions, <= 16 384 B JSON response buffer *(illustrative)*; HTTP request-to-dispatch <= 250 ms excluding target UDS time *(illustrative)* | `REQ-SOVD-PERF-001`, `REQ-SOVD-PERF-003` |

```mermaid
flowchart TB
  PWR["HPC-CENTRAL redundant supply domain A and domain B"]
  SOC["HPC SoC partitioning hypervisor"]
  AP["AP SOVD partition SWC-SOVD-GW-DISCOVERY and API-SERVER"]
  HSM["HSM and ECU-SY-PKI TLS keys and OAuth trust anchors"]
  ETH1["Primary 1000BASE-T1 diagnostic VLAN"]
  ETH2["Secondary 100BASE-T1 failover VLAN"]
  FW["ECU-NW-FW and ECU-SY-SEC policy engine"]
  DCM["ECU-SY-DCM and ECU-NW-DIAG UDS DoIP path"]
  SAFE["ECU-SY-SAFE independent safety island"]
  PWR --> SOC
  SOC --> AP
  SOC --> HSM
  AP --> ETH1
  AP -->|"Failover on primary link loss"| ETH2
  ETH1 --> FW
  ETH2 --> FW
  FW --> DCM
  AP -. "Read-only status DID only" .-> SAFE
  AP -. "Own Dem DFC and IDS event" .-> FW
```

**Redundancy and minimum-risk behaviour:** `VAR-PSUV-001` may expose the SOVD endpoint on both gateway planes with one active logical diagnostic session at a time; session state is not mirrored blindly to avoid split-brain reprogramming *(assumption)*. On TLS/PKI failure, loss of `SovdAuthorization` backend, DEXT CRC mismatch or discovery flood, `ECU-D8-SOVD` fails closed to **no privileged SOVD operation**: read-only locally cached capability metadata may remain available, while OAuth-protected and proximity-gated methods return HTTP 401/503 and any in-flight UDS translation session is cancelled with `0x85 01`/`0x28 01` restoration delegated through `ECU-SY-DCM`. G1/G4 safety islands remain unaffected; this is diagnostic fail-silent, not vehicle limp-home, because no actuation authority is held.

### 1.5 Variant applicability

| Variant | Applicability of `ECU-D8-SOVD` |
|---|---|
| `VAR-CEV-001` (battery electric) | Full SOVD Server with DNS-SD/mDNS proximity discovery, TLS, OAuth + proximity challenge, native HPC data/operations/faults, CDA translation for HV/battery/charging ECUs, component update via UCM *(assumption)* |
| `VAR-PSUV-001` (premium ICE / PHEV) | Full SOVD feature set plus fleet backend remote access via `Backend Connectivity` and documented `0x29` role mapping to G5 legacy powertrain UDS targets *(assumption)* |
| `VAR-CVAN-001` (commercial van) | Reduced resource catalogue focused on fleet readout, RXSWIN DID exposure via translation, and workshop proximity diagnostics; remote backend path optional *(assumption)* |

All three variants share one signed SOVD capability-description file and one CRC-protected DEXT-to-JSON mapping set; variants select parameter sets at boot with last-known-good fallback (`REQ-SOVD-CFG-002`).

---
