# ECU-D8-SOVD ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-d8-sovd.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-d8-sovd.md).

# ECU-D8-SOVD — Service-Oriented Vehicle Diagnostics (SOVD) Server vECU: Per-ECU V-Model Dossier

**Canonical ID:** `ECU-D8-SOVD` — Service-Oriented Vehicle Diagnostics (SOVD) Server vECU (P0, production-emerging, [19-entry discovery table](../audits/missing-ecu-discovery.md) §2 row 8; D8 gap `G-D8-05`, D5 gap `GAP-D5-13`)
**Layer:** `01d` living engineering handbook — per-ECU deep dossier
**Baseline:** [D8 domain derivation](../domains/08-safety-cyber-ota-diagnostics.md) · [D8 web evidence](../web-evidence/08-safety-cyber-ota-diagnostics.md) · [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · sibling [`ECU-SY-DCM`](./ecu-sy-dcm.md) and [`ECU-NW-DIAG`](./ecu-nw-diag.md)
**Host / SoC class:** `HPC-CENTRAL` Adaptive vECU partition sharing the central compute SoC; no separate physical diagnostic box *(assumption)*; automotive HPC SoC with multi-core POSIX/AP environment, HSM/PKI accelerator and 100/1000BASE-T1 Ethernet MAC *(illustrative class)*
**Stack / safety / placement:** AUTOSAR AP R25-11 `ara::diag` Diagnostic Management as SOVD Server (`SWS_DM_01369`–`SWS_DM_01376`) + SOVD Gateway + SOVD-to-UDS translation; ISO 17978-1:2026 / -2:2026 / -3:2026; ASAM SOVD 1.0.0 / 1.1; ISO 20077 ExVe methodology; QM / SEC with ASIL-B(D) FFI decomposition boundary *(illustrative, pending OEM HARA/TARA)*; G3 primary with G4 shared trust and G5 external boundary
**Input provenance:** `DERIVED` from `USER-##` architecture baselines, `WEB-A##`/`WEB-B##` D5/D7/D8 evidence corpus, and primary standards accessed 2026-12-26
**Status:** `**Status**: Approved` V-Model chain (`DOM` → `SYS.1` → `HAZ` → `SYS.2` → `HWE` → `SWE.1` → `SWE.2` → `SWE.3` → `SWE.4`)
**Research date / access date:** 2026-12-26

---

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

## 2. Use Cases and Mandatory Requirement Catalogue

### 2.1 Use cases (`UC-SOVD-001`..`006`)

| UC ID | Use case | Actors | Trigger | Main flow | Postcondition | Trace |
|---|---|---|---|---|---|---|
| `UC-SOVD-001` | Proximity discovery and TLS session establishment | Workshop SOVD client, `SWC-SOVD-GW-DISCOVERY`, `SWC-SOVD-AUTH-TLS` | Client on trusted diagnostic VLAN queries DNS-SD/mDNS | mDNS response with SOVD endpoint hostname/port → HTTPS/TLS handshake → OAuth bearer token in request header → `SovdAuthorization` role resolution | Authenticated TLS session with scoped role and no privileged access yet | `SWS_DM_01370`, `SWS_DM_01371`, `REQ-SOVD-FR-001` |
| `UC-SOVD-002` | Self-describing capability, data and fault readout | SOVD client, `SWC-SOVD-API-SERVER` | `GET /capabilities`, `/components`, `/data`, `/faults` | Resolve component entity in URI → check SOVD lock → read DEXT/DEM metadata → convert `compuMethod` bytes to JSON → return self-describing payload | Client interprets data without ODX; no actuator state altered | `SWS_DM_01372`–`01374`, `REQ-SOVD-FR-002` |
| `UC-SOVD-003` | Proximity-gated privileged operation on HPC | Proximity tester, `SWC-SOVD-AUTH-TLS`, `SWC-SOVD-API-SERVER` | `POST /operations` invoking privileged routine | OAuth scope check → `SovdProximityChallenge` proof → role-to-operation permission check → dispatch to AP application via `ara::diag` → JSON result | Operation executed once with proof bound to session; event logged | `EXP SOVD` §3.2.1, `REQ-SOVD-SEC-002` |
| `UC-SOVD-004` | Classic ECU diagnosis via SOVD-to-UDS translation | SOVD client, `SWC-SOVD-UDS-CDA`, `ECU-SY-DCM` | Client requests `/faults` or `/data` of a Classic subcomponent | ODX-defined SOVD-to-UDS mapping → on-board test client sends `0x19`/`0x22` via `ECU-SY-DCM` → UDS response mapped back to SOVD JSON | Target-origin DTC preserved; adapter logs only own DFCs | `EXP SOVD` §2.3, `REQ-SOVD-FR-003` |
| `UC-SOVD-005` | SOVD-mediated component software update and RXSWIN read | Remote backend, `SWC-SOVD-API-SERVER`, `ECU-SY-UCM` | Automated update REST request or RXSWIN read | Gateway routes to OTA client / `ara::ucm::PackageManagement` (component update) or backend-driven vehicle update → UN R156 01-series rollback and RXSWIN DID verification | Active A/B slot or last-known-good; RXSWIN readable via UDS translation | `EXP SOVD` §3.2.2, UN R156 01 series |
| `UC-SOVD-006` | Discovery flood, token denial and SOVD lock contention defence | `SWC-SOVD-GW-DISCOVERY`, `SWC-SOVD-LOCK-LEDGER`, `ECU-SY-SEC` | mDNS storm, expired token, or locked Software Cluster | mDNS answer rate-limit *(illustrative)*; HTTP 401 `insufficient-access-rights` or NRC `0x21` on SOVD lock → timestamped IDS event → fail-closed read-only | Availability preserved; G1/G2 safety traffic unaffected | `SWS_DM_01375`, `SWS_DM_01376`, `REQ-SOVD-SEC-004` |

### 2.2 Mandatory requirement types (30 rows)

All eight mandatory types from [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) §3 are covered. **Status**: Approved for the requirement baseline; pending OEM HARA/TARA and CSMS sign-off on all *(illustrative)* / *(assumption)* values.

#### 2.2.1 Functional requirements

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-SOVD-FR-001` | `ECU-D8-SOVD` shall act as an SOVD Server per `SWS_DM_01369` and support DNS-SD/mDNS per `SWS_DM_01370`, with an SOVD Gateway HTTP reverse proxy routing by URI entity to statically configured or mDNS-discovered internal endpoints. | SOVD conformance bench: mDNS discovery, entity URI routing, HTTPS reverse-proxy forwarding. | QM / SEC / P1 | `UC-SOVD-001`; `SWS_DM_01369`, `01370` | [SWS Diagnostics R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf); [EXP SOVD §2.1](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SOVD.pdf) — accessed 2026-12-26 |
| `REQ-SOVD-FR-002` | The DM SOVD Server shall represent itself as an SOVD component and each Diagnostic Server instance as a subcomponent derived from `SoftwareClusterSovdAddress` (`SWS_DM_01372`/`01373`), dispatching by SOVD path (`01374`) and converting DEXT `DiagnosticDataElements` via `compuMethod` into self-describing JSON. | Resource tree test of `/capabilities`, `/components`, `/data`, `/faults`, `/operations`, `/modes`; JSON schema and unit conversion check. | QM / P1 | `UC-SOVD-002`; `ECU-SY-DEM` | [SWS Diagnostics R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf); [EXP SOVD §3.1](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SOVD.pdf) — accessed 2026-12-26 |
| `REQ-SOVD-FR-003` | The SOVD-to-UDS translation block shall map SOVD requests to UDS using the predefined ODX SOVD-to-UDS mapping, act as an on-board test client toward `ECU-SY-DCM` and translate UDS responses back to SOVD JSON without fabricating target DTCs. | Equivalence test of `/faults` vs `0x19 0x02` and `/data` vs `0x22` on Classic target ECUs. | QM / SEC / P1 | `UC-SOVD-004` | [EXP SOVD §2.3](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SOVD.pdf); ISO 17978-3:2026 — accessed 2026-12-26 |
| `REQ-SOVD-FR-004` | Only standardised SOVD modes `communication_control` (mapped to `0x28`) and `control_dtc_settings` (mapped to `0x85`) shall be exposed, with mandatory restoration on session end, abort or timeout; custom modes and custom capabilities are disabled. | Mode lifecycle test with forced abort; verify `0x85 01`/`0x28 01` restoration via `ECU-SY-DCM`. | QM / P1 | `UC-SOVD-005`; `REQ-SOVD-FR-003` | [SWS Diagnostics R25-11 §4.1.3, §7.6.3.5.7–.8](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf) — accessed 2026-12-26 |
| `REQ-SOVD-FR-005` | Component software update requests shall integrate with `ara::ucm::PackageManagement` via the UCM Diagnostic Application, while vehicle campaign update requests shall be routed by the SOVD Gateway to the OTA client via `Backend Connectivity`. | UCM component update and backend vehicle-update integration test with rollback. | QM / P2 | `UC-SOVD-005`; `ECU-SY-UCM`, `ECU-SY-VHM` | [EXP SOVD §3.2.2](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SOVD.pdf); UN R156 01 series — accessed 2026-12-26 |

#### 2.2.2 Performance and timing requirements

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-SOVD-PERF-001` | SOVD HTTP request-to-UDS dispatch latency shall be <= 250 ms *(illustrative)* excluding target-ECU processing time, and JSON serialisation of a 16 384 B response shall complete <= 20 ms *(illustrative)*. | Timestamped HIL trace under concurrent SOME/IP and diagnostic load. | QM / P2 | `UC-SOVD-002`, `UC-SOVD-004` | Engineering budget *(illustrative)* |
| `REQ-SOVD-PERF-002` | mDNS announcer and responder shall limit answer bursts to <= 4 replies/s per interface *(illustrative)* and suppress responses on non-diagnostic VLANs. | Packet-capture rate check and VLAN isolation test. | QM / P2 | `UC-SOVD-001`, `UC-SOVD-006` | RFC 6762 baseline; rate cap *(illustrative)* |
| `REQ-SOVD-PERF-003` | TLS handshake setup shall complete within <= 2 s *(assumption)* before data transfer; SOVD operations shall never be scheduled in an FTTI-critical task and shall be bounded to <= 5 % AP CPU share *(illustrative)*. | TLS timing trace and AP CPU/WCET measurement under diagnostic stress. | QM / P2 | `REQ-SOVD-SF-001` | Engineering budget *(assumption / illustrative)* |
| `REQ-SOVD-PERF-004` | SOVD lock acquisition shall be exclusive per Software Cluster subcomponent; a contending operation shall return NRC `0x21 (BusyRepeatRequest)` per `SWS_DM_01375` without blocking the DM dispatcher. | Parallel-operation contention test across two clients. | QM / P2 | `UC-SOVD-006` | [SWS Diagnostics R25-11 `SWS_DM_01375`](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf) — accessed 2026-12-26 |

#### 2.2.3 Safety requirements (ISO 26262:2018)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-SOVD-SF-001` | `ECU-D8-SOVD` shall have no direct actuator output; any diagnostic request influencing a safety-relevant function shall be issued only as a privilege-bounded request through `ECU-SY-DCM` and independently inhibited by `ECU-SY-SAFE` on standstill/voltage/safe-state checks. | FFI audit and HIL fault injection during SOVD operation; verify G1/G2 safety paths intact. | ASIL-B(D) *(illustrative)* / P1 | `REQ-SOVD-FR-004`; `ECU-SY-SAFE` | [ISO 26262-9:2018](https://www.iso.org/standard/68383.html) Clause 5.4.9/Table 1 — accessed 2026-12-26 |
| `REQ-SOVD-SF-002` | SOVD traffic, discovery floods and JSON serialisation shall not increase safety-plane heartbeat jitter or starve `ECU-SY-EDR` evidence capture; CPU, memory and socket quotas shall be statically bounded *(illustrative: <= 5 % CPU, <= 8 sessions)*. | Resource-starvation stress test with heartbeat jitter and EDR capture measurement. | ASIL-B(D) *(illustrative)* / P1 | `HAZ-SOVD-001` | ISO 26262-9:2018 Cl. 5.4.9/Table 1; ISO 26262:2018 — accessed 2026-12-26 |
| `REQ-SOVD-SF-003` | Where SOVD diagnostics interact with automated-driving supervision, SOVD shall not remove SOTIF-relevant fallback monitoring; ISO 21448:2022 arguments remain on the ADS safety case. | SOTIF review and diagnostic-during-ADS HIL test. | ASIL-B(D) *(assumption)* / P2 | `ISO 21448:2022`; `HPC-ADAS` | [ISO 21448:2022](https://www.iso.org/standard/69801.html) — accessed 2026-12-26 |
| `REQ-SOVD-SF-004` | Loss of SOVD availability shall be fail-silent with minimum-risk diagnostic behaviour: no privileged operation executed, no target DTC fabricated, and `0x85 01`/`0x28 01` restoration delegated on abort. | Power-cycle, VLAN loss and TLS key expiry fault injection. | ASIL-B(D) *(illustrative)* / P1 | `UC-SOVD-006`; `HAZ-SOVD-001` | ISO 26262:2018; [EXP SOVD §2.3](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SOVD.pdf) — accessed 2026-12-26 |

#### 2.2.4 Security requirements (ISO/SAE 21434, UN R155/R156)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-SOVD-SEC-001` | `ECU-D8-SOVD` shall secure all HTTP connections using TLS per `SWS_DM_01371` (`SovdModuleInstantiation.securePropsForTcp`) and reject plaintext HTTP on external interfaces; TLS profile and certificate pinning are OEM CSMS/TARA calibration *(assumption)*. | TLS negative test: plaintext request dropped, invalid certificate chain rejected, TLS version/cipher profile audit. | SEC / P1 | `REQ-SOVD-FR-001` | [SWS Diagnostics R25-11 `SWS_DM_01371`](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf); [EXP SOVD §1](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SOVD.pdf) — accessed 2026-12-26 |
| `REQ-SOVD-SEC-002` | OAuth 2.0 bearer tokens shall be resolved via `SovdAuthorization` into DEXT `DiagnosticAuthRoles` associated with `DiagnosticAccessPermission` for UDS `0x29` Authentication; privileged methods shall additionally require `SovdProximityChallenge` success. | Token scope-escalation and proximity-challenge bypass tests. | SEC / P1 | `UC-SOVD-003`; `ECU-SY-PKI` | [EXP SOVD §3.2.1](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SOVD.pdf); RFC 6749 — accessed 2026-12-26 |
| `REQ-SOVD-SEC-003` | Failed access-right verification on an SOVD request shall return HTTP 401 with `error_code` `insufficient-access-rights` per `SWS_DM_01376`; UDS `0x27` SecurityAccess shall never be accepted directly at the SOVD API and remains bounded to legacy `ECU-SY-DCM` targets under CSMS risk acceptance. | Negative authorisation matrix across all SOVD methods; `0x27` direct-invocation rejection test. | SEC / P1 | `REQ-SOVD-FR-003`; `ECU-SY-DCM` | [SWS Diagnostics R25-11 `SWS_DM_01376`](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf); ISO 14229-1:2026 — accessed 2026-12-26 |
| `REQ-SOVD-SEC-004` | mDNS/DNS-SD responses shall be restricted to trusted diagnostic VLANs and rate-limited *(illustrative: <= 4 replies/s)*; discovery floods, TLS failures and token abuse shall be mirrored with `StbM` timestamps to `ECU-SY-SEC` without embedding secrets. | VLAN fuzzer and IDS event-integrity check. | SEC / P1 | `UC-SOVD-006`; `ECU-SY-SEC` | UN R155 [2025/5]; RFC 6762/6763; ISO/SAE 21434:2021 — accessed 2026-12-26 |
| `REQ-SOVD-SEC-005` | Remote backend access shall traverse `Backend Connectivity` and `ECU-NW-FW` allowlists; no remote client may reach a proximity-gated operation without a fresh proximity proof bound to the vehicle access zone. | Remote-vs-proximity role matrix and firewall policy verification. | SEC / P1 | `UC-SOVD-001`, `UC-SOVD-005` | [EXP SOVD §2.4](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SOVD.pdf); UN R155 [2025/5] — accessed 2026-12-26 |

#### 2.2.5 Diagnostics requirements (DTC / UDS / SOVD resources / DIDs)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-SOVD-DIA-001` | The translation adapter shall support SOVD mappings onto UDS `0x19` (ReadDTCInformation), `0x22` (ReadDataByIdentifier), `0x2E` (WriteDataByIdentifier), `0x2F` (InputOutputControlByIdentifier), `0x31` (RoutineControl), `0x28` and `0x85`, plus RXSWIN DID readout for UN R156 01-series `7.2.1.2`. | DID/SID equivalence matrix against direct UDS tester on bench. | QM / SEC / P1 | `UC-SOVD-004`, `UC-SOVD-005` | ISO 14229-1:2026; UN R156 01 series; ISO 17978-3:2026 — accessed 2026-12-26 |
| `REQ-SOVD-DIA-002` | UDS `0x29` Authentication (APCE/ACR) and `0x27` SecurityAccess shall remain distinct: SOVD roles derive from `0x29` DEXT `DiagnosticAuthRoles`, while `0x27` attempt counters and NRC `0x36`/`0x37` apply only to legacy targets reached through `ECU-SY-DCM`. | Conformance matrix confirming no role mixing and correct NRCs on legacy path. | SEC / P1 | `REQ-SOVD-SEC-003` | ISO 14229-1:2026 — accessed 2026-12-26 |
| `REQ-SOVD-DIA-003` | The server shall emit only its own `Dem` DFCs (`SOVD_DISCOVERY_FLOOD`, `SOVD_TLS_FAIL`, `SOVD_AUTH_DENIED`, `SOVD_PROXIMITY_FAIL`, `SOVD_CDA_TIMEOUT`, `SOVD_LOCK_BUSY`, `SOVD_DEXT_CRC`, `SOVD_MODE_RESTORE_FAIL`) *(illustrative OEM DFC names)* and never fabricate Classic target DTCs. | Disconnect Classic branch; verify receiver-side DTC only plus own SOVD DFC. | QM / P2 | `REQ-SOVD-FR-003`; `ECU-SY-DEM` | [EXP SOVD §2.3](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SOVD.pdf); [D8 derivation](../domains/08-safety-cyber-ota-diagnostics.md) |
| `REQ-SOVD-DIA-004` | SOVD error responses shall use applicable ISO 17978-3 / ASAM SOVD error codes and HTTP statuses; `SWS_DM_01376` HTTP 401 `insufficient-access-rights` and `SWS_DM_01375` NRC `0x21` on SOVD lock shall be verified. | Negative conformance suite across error-code domain. | QM / P2 | `UC-SOVD-006` | [SWS Diagnostics R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf) — accessed 2026-12-26 |

#### 2.2.6 Configuration and variant requirements

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-SOVD-CFG-001` | `ECU-D8-SOVD` is an AP vECU partition on `HPC-CENTRAL` for `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001`; no separate physical SOVD ECU is created *(assumption)*. | Variant BOM and partition manifest review. | QM / P2 | `REQ-SOVD-CFG-003` | [Discovery audit](../audits/missing-ecu-discovery.md) §2 row 8 |
| `REQ-SOVD-CFG-002` | `SovdGatewayInstantiation`, `SovdServerInstantiation`, `SoftwareClusterSovdAddress`, DNS-SD service instance name, TLS `securePropsForTcp`, OAuth issuer/JWKS pins and DEXT-to-JSON `compuMethod` mapping shall be CRC-protected and variant-bound with last-known-good fallback. | Signed configuration diff and NVM CRC corruption test. | SEC / P1 | `REQ-SOVD-FR-002`, `REQ-SOVD-SEC-001` | [SWS Diagnostics R25-11 Appendix A](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf) — accessed 2026-12-26 |
| `REQ-SOVD-CFG-003` | SOVD capability-description file and resource catalogue shall be bound to the signed variant manifest; variant or VIN mismatch shall inhibit privileged operations and proxied writes. | Variant-swap bench test. | QM / P2 | `REQ-SOVD-CFG-002`; `ECU-SY-VHM` | [Discovery audit §6 row 8](../audits/missing-ecu-discovery.md); UN R156 01 series |

#### 2.2.7 Interface requirements

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-SOVD-IF-001` | External interface shall provide HTTPS/REST + JSON over TLS *(TCP 443 assumed)* and DNS-SD over mDNS UDP 5353 (RFC 6762/6763) on trusted diagnostic VLANs only. | Wire capture of mDNS query/answer and TLS/HTTP exchange. | QM / SEC / P1 | `REQ-SOVD-FR-001` | RFC 6762; RFC 6763; ISO 17978-1:2026; ISO 17978-3:2026 — accessed 2026-12-26 |
| `REQ-SOVD-IF-002` | Internal SOVD endpoint discovery shall support static configuration and dynamic mDNS, with HTTP reverse-proxy forwarding based on the entity segment of the request URI. | Multi-endpoint routing test with static and mDNS-discovered subcomponents. | QM / P2 | `REQ-SOVD-FR-001` | [EXP SOVD §2.1](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SOVD.pdf) — accessed 2026-12-26 |
| `REQ-SOVD-IF-003` | In-vehicle service and time interfaces shall use 100/1000BASE-T1 with TSN/gPTP (`ECU-NW-TSYNC`), SOME/IP service status, and UDS transport via `ECU-SY-DCM` / `ECU-NW-DIAG` toward CAN FD and LIN targets. | Multi-bus translation capture and sync-status check. | QM / P2 | `REQ-SOVD-FR-003`; `ECU-NW-TSYNC` | [D7 derivation](../domains/07-zonal-gateways-and-hpc.md); ISO 11898-1:2024 — accessed 2026-12-26 |
| `REQ-SOVD-IF-004` | Security events and own `Dem` freeze frames shall carry `StbM`-synchronised timestamps with sync-status flag (synced / holdover / free-running) and never include bearer tokens, private keys or proximity secrets. | Log capture inspection and secret-leak scan. | SEC / P2 | `REQ-SOVD-SEC-004` | ISO/SAE 21434:2021; [D8 web evidence](../web-evidence/08-safety-cyber-ota-diagnostics.md) |

#### 2.2.8 Environmental, EMC, thermal and power requirements

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-SOVD-ENV-001` | The SOVD partition shall meet the `HPC-CENTRAL` power and thermal envelope *(illustrative: 1–3 W typical, <= 5 W peak)* and shed non-safety SOVD workers before safety-plane degradation. | Bench power and thermal soak under diagnostic stress. | QM / P2 | `REQ-SOVD-SF-002` | [D8 derivation](../domains/08-safety-cyber-ota-diagnostics.md) §8 |
| `REQ-SOVD-ENV-002` | Hosted SOVD network and crypto functions shall survive ISO 16750 / LV 124 transients, load-dump and ESD without false mDNS announcement or spurious TLS key erase; UN R10 EMC compliance *(variant test plan pending)*. | EMC chamber, transient generator and ESD test. | QM / P2 | `REQ-SOVD-CFG-002` | UN R10; ISO 16750; LV 124 — accessed 2026-12-26 |
| `REQ-SOVD-ENV-003` | Parked quiescent contribution of the SOVD partition shall be <= 10 mA *(illustrative)*, with mDNS responder suspended except during configured workshop wake windows. | Quiescent-current measurement after sleep timer expiry. | QM / P2 | `REQ-SOVD-PERF-002` | `NFR-SDV-003` *(illustrative)* |

---

## 3. V-Model Chain with Paired ATP / STP / ITP / UTP

`**Status**: Approved`. Level labels follow [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §1.1 and Spec Kit + `spec-kit-v-model` v0.7.2 ID schema (`REQ`, `ATP`, `SYS`, `STP`, `HAZ`, `ARCH`, `ITP`, `MOD`, `UTP`). Local-only toolchain paths are referenced in plain code only. Every development artefact carries `**Status**: Approved` before its paired test plan executes, and every paired test artefact carries an explicit `**Implements**:` directive.

| Level | Artifact / ID | Requirement or design statement | Traced REQ IDs | Paired test | Gate | `**Implements**:` |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-SOVD-001` | Vehicle diagnostic boundary on `HPC-CENTRAL`: ISO 17978-1/-2/-3:2026, ASAM SOVD, ISO 20077 ExVe, AUTOSAR AP R25-11 SOVD Server/Gateway, UN R155/R156 and variants `VAR-*` | `REQ-SOVD-CFG-001`, `REQ-SOVD-IF-001` | `ATP-SOVD-001` | **Status**: Approved | `REQ-NW-DIAG-001`, `REQ-SY-DIAG-001`, `G-D8-05`, `GAP-D5-13` |
| `SYS.1` | `SYS1-SOVD-001` | Use cases `UC-SOVD-001`..`006`, proximity/remote/in-vehicle diagnostic availability, G3 primary placement and G4/G5 trust seams | `REQ-SOVD-FR-001`..`005`, `REQ-SOVD-PERF-001`..`004` | `ATP-SOVD-002` | **Status**: Approved | `DOM-SOVD-001`, `UC-SY-007`, `UC-NW-010` |
| `HAZ` | `HAZ-SOVD-001` | Joint HARA/TARA: no actuator authority, FFI with G1/G2 safety islands, mDNS flood, TLS/OAuth bypass, proximity bypass, SOVD lock starvation, translation session restore failure; ASIL/SEC targets *(illustrative)* | `REQ-SOVD-SF-001`..`004`, `REQ-SOVD-SEC-001`..`005` | `ATP-SOVD-003` | **Status**: Approved | `SYS1-SOVD-001`, `HAZ-SY-001` |
| `SYS.2` | `SYS2-SOVD-001` | Allocation to 5 SWCs, SOVD Gateway reverse proxy, DM SOVD Server component/subcomponent tree, TLS/OAuth/proximity roles, `Backend Connectivity` boundary | `REQ-SOVD-FR-001`..`003`, `REQ-SOVD-SEC-001`..`002`, `REQ-SOVD-IF-001`..`002` | `STP-SOVD-001` | **Status**: Approved | `SYS1-SOVD-001`, `SYS2-SY-004` |
| `SYS.2` | `SYS2-SOVD-002` | Standardised SOVD modes, SOVD-to-UDS translation delegation, UCM/V-UCM update seam, lock contention and own-`Dem` discipline | `REQ-SOVD-FR-004`..`005`, `REQ-SOVD-DIA-001`..`004`, `REQ-SOVD-SF-002` | `STP-SOVD-002` | **Status**: Approved | `HAZ-SOVD-001`, `SYS2-SY-004` |
| `HWE` | `HWE-SOVD-001` | `HPC-CENTRAL` AP compute partition, HSM/PKI key storage, dual 100/1000BASE-T1 diagnostic VLAN links, `StbM` time base, independent supply supervision | `REQ-SOVD-ENV-001`..`003`, `REQ-SOVD-IF-003`..`004`, `REQ-SOVD-SF-001` | `STP-SOVD-003` | **Status**: Approved | `SYS2-SOVD-001`, `HWE-SY-001` |
| `SWE.1` | `SWE1-SOVD-001` | SSR: DNS-SD/mDNS answer gating, URI entity allowlist, TLS mandatory, OAuth scope and proximity checks, `0x29` role derivation, own-`Dem` separation, restore delegation | `REQ-SOVD-DIA-001`..`004`, `REQ-SOVD-SEC-001`..`005`, `REQ-SOVD-CFG-002` | `ITP-SOVD-001` | **Status**: Approved | `SYS2-SOVD-001`, `SYS2-SOVD-002` |
| `SWE.2` | `ARCH-SOVD-001` (`SWE2-SOVD-001`) | AUTOSAR AP/CP partitioning: 5 SWCs, `ara::diag` DM SOVD Server, `SovdGatewayInstantiation`, `SovdAuthorization`, `SovdProximityChallenge`, CDA to `ECU-SY-DCM`, HSM/PKI and IDS interfaces | `REQ-SOVD-FR-001`..`005`, `REQ-SOVD-IF-001`..`004` | `ITP-SOVD-002` | **Status**: Approved | `SWE1-SOVD-001` |
| `SWE.3` | `MOD-SOVD-001` (`SWE3-SOVD-001`) | Module design: URI entity routing table, mDNS rate limiter, DEXT-to-JSON `compuMethod` mapper, OAuth role cache, proximity nonce state machine, SOVD lock table, dual-inverted config CRC | `REQ-SOVD-PERF-001`..`004`, `REQ-SOVD-SF-002`, `REQ-SOVD-SEC-004` | `UTP-SOVD-001` | **Status**: Approved | `ARCH-SOVD-001`, `HAZ-SOVD-001` |
| `SWE.4` | `SWE4-SOVD-001` | Code-level design: static allocation, bounded JSON/mDNS loops, MISRA C:2025 / CERT C guards, explicit initialisation, fail-closed default on TLS/auth/CRC failure, no secret logging | `REQ-SOVD-SF-001`..`004`, `REQ-SOVD-SEC-001`..`005` | `UTP-SOVD-002` | **Status**: Approved | `MOD-SOVD-001` |

**Bidirectional closure:** `ATP` verifies `DOM`/`SYS.1`/`HAZ` intent against ISO 17978-1/-2/-3:2026, AUTOSAR AP R25-11 SOVD requirements, UN R155/R156 and HARA/TARA; `STP` verifies `SYS.2`/`HWE` allocation, network segmentation and HSM mechanisms; `ITP` verifies `SWE.1`/`SWE.2` SOVD Gateway-to-DM wiring, OAuth/proximity and CDA-to-UDS translation; `UTP` verifies `SWE.3`/`SWE.4` defensive code and state machines.

| Paired test ID | Level | `**Implements**:` | Verification focus | Method | Gate |
|---|---|---|---|---|---|
| `ATP-SOVD-001` | Acceptance | `DOM-SOVD-001` | ISO 17978 / ASAM SOVD scope, variant coverage, G3/G4/G5 seams | Standards conformance review | **Status**: Approved |
| `ATP-SOVD-002` | Acceptance | `SYS1-SOVD-001` | mDNS discovery, TLS, self-describing JSON, CDA equivalence | SOVD client + UDS tester on HIL | **Status**: Approved |
| `ATP-SOVD-003` | Acceptance | `HAZ-SOVD-001` | HARA/TARA closure, FFI, proximity bypass, fail-closed read-only | Attack + fault-injection HIL | **Status**: Approved |
| `STP-SOVD-001` | System | `SYS2-SOVD-001` | `SWS_DM_01369`–`01374`, entity routing, OAuth role mapping | AP DM system bench | **Status**: Approved |
| `STP-SOVD-002` | System | `SYS2-SOVD-002` | Standardised modes, `0x85 01`/`0x28 01` restore, UCM update, lock NRC `0x21` | Integrated SOVD + OTA + UDS bench | **Status**: Approved |
| `STP-SOVD-003` | System | `HWE-SOVD-001` | HSM key storage, dual VLAN failover, thermal/quiescent, EMC | EMC/LV 124/thermal/failover bench | **Status**: Approved |
| `ITP-SOVD-001` | Integration | `SWE1-SOVD-001` | Gateway, DM, HSM, `ECU-SY-SEC`, own-`Dem` separation | Integration HIL with Classic branch disconnect | **Status**: Approved |
| `ITP-SOVD-002` | Integration | `ARCH-SOVD-001` | 5-SWC wiring, CDA mapping to `ECU-SY-DCM`, `SovdAuthorization`/`SovdProximityChallenge` | SWC integration bench | **Status**: Approved |
| `UTP-SOVD-001` | Unit | `MOD-SOVD-001` | URI allowlist, mDNS rate limiter, compuMethod mapper, lock table, dual CRC | C/C++ unit harness, MC/DC | **Status**: Approved |
| `UTP-SOVD-002` | Unit | `SWE4-SOVD-001` | Bounded loops, static allocation, TLS/auth fallback, zero secret leakage | Static analysis + unit tests | **Status**: Approved |

```mermaid
flowchart LR
  DOM["DOM SOVD 001"] --> SYS1["SYS1 SOVD 001"]
  SYS1 --> HAZ["HAZ SOVD 001"]
  HAZ --> SYS2["SYS2 SOVD 001 and 002"]
  SYS2 --> HWE["HWE SOVD 001"]
  SYS2 --> SWE1["SWE1 SOVD 001"]
  SWE1 --> ARCH["ARCH SOVD 001"]
  ARCH --> MOD["MOD SOVD 001"]
  MOD --> SWE4["SWE4 SOVD 001"]
  DOM -.-> ATP1["ATP SOVD 001"]
  SYS1 -.-> ATP2["ATP SOVD 002"]
  HAZ -.-> ATP3["ATP SOVD 003"]
  SYS2 -.-> STP1["STP SOVD 001 and 002"]
  HWE -.-> STP2["STP SOVD 003"]
  SWE1 -.-> ITP1["ITP SOVD 001"]
  ARCH -.-> ITP2["ITP SOVD 002"]
  MOD -.-> UTP1["UTP SOVD 001"]
  SWE4 -.-> UTP2["UTP SOVD 002"]
```

```mermaid
flowchart LR
  subgraph AP["AUTOSAR AP R25-11 HPC-CENTRAL"]
    GW["SWC-SOVD-GW-DISCOVERY"]
    AUTH["SWC-SOVD-AUTH-TLS"]
    API["SWC-SOVD-API-SERVER"]
    LOCK["SWC-SOVD-LOCK-LEDGER"]
    CDA["SWC-SOVD-UDS-CDA"]
    DM["ara::diag DM SOVD Server"]
    UCM["ara::ucm and ara::vucm"]
    HSM["ECU-SY-PKI and HSM client"]
  end
  subgraph CP["AUTOSAR CP or AP peer"]
    DCM["ECU-SY-DCM UDS Dcm Dem"]
    NW["ECU-NW-DIAG DoIP router"]
  end
  GW --> AUTH
  AUTH --> API
  API --> DM
  API --> LOCK
  API --> UCM
  API --> CDA
  AUTH --> HSM
  CDA -->|"On-board UDS test client"| DCM
  DCM --> NW
  DM -->|"Diagnostic Server instances"| API
  LOCK -->|"IDS mirror and own Dem"| DM
```

```mermaid
sequenceDiagram
  participant C as "Proximity SOVD client"
  participant G as "SWC-SOVD-GW-DISCOVERY"
  participant A as "SWC-SOVD-AUTH-TLS"
  participant P as "SWC-SOVD-API-SERVER"
  participant D as "SWC-SOVD-UDS-CDA"
  participant M as "ECU-SY-DCM"
  C->>G: "mDNS query for SOVD service"
  G-->>C: "SOVD endpoint hostname and port"
  C->>A: "HTTPS TLS client hello and OAuth bearer token"
  A->>A: "Verify TLS chain and resolve SovdAuthorization role"
  A->>C: "Proximity challenge required for operation"
  C->>A: "Proximity proof response"
  A->>P: "Scoped role and proximity verified"
  P->>D: "Mapped Classic component request"
  D->>M: "UDS 0x19 or 0x22 with role gate"
  M-->>D: "UDS positive response"
  D-->>P: "Mapped SOVD JSON result"
  P-->>C: "200 OK self-describing JSON"
```

---

## 4. Per-SWC Design

Each SWC declares its CP/AP partitioning, interface/signal/service contract, scheduling and calibration, architecture flowchart, decision flowchart with explicit fail-safe branch, sequence diagram and failure-mode/DTC contract. `**Status**: Approved` and `**Implements**:` directives apply per SWC to `ARCH-SOVD-001` and `SWE1-SOVD-001`.

### 4.1 `SWC-SOVD-GW-DISCOVERY` — SOVD Gateway, URI Entity Reverse Proxy & DNS-SD/mDNS Discovery

**Role:** Implements the AUTOSAR SOVD reference-architecture edge node (`EXP SOVD` §2.1) configured by `SovdGatewayInstantiation` in `TPS_Manifest`. Extracts the entity segment of the SOVD request URI and forwards on the application layer as an HTTP reverse proxy to statically configured or dynamically mDNS-discovered internal SOVD endpoints; advertises the SOVD service on trusted diagnostic VLANs using DNS-SD/mDNS per `SWS_DM_01370`. **Partitioning / safety:** AP R25-11 `SovdGatewayInstantiation`, QM / SEC.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| External | mDNS/DNS-SD query on UDP 5353; HTTPS request with URI entity segment | DNS-SD answer with local hostname (`SovdServerInstantiation` / `nodeIdentifier`), HTTP reverse-proxy forward | RFC 6762/6763; VLAN allowlist; mDNS answer rate-limit <= 4 replies/s *(illustrative)* |
| Internal | Static internal target table + mDNS-discovered endpoints | Forwarded HTTP request to DM SOVD Server or OTA client; backend connectivity forwarding | `SovdGatewayInstantiation` manifest; TLS to internal endpoint *(assumption)* |
| Boundary | Discovery storm, unknown entity, non-diagnostic VLAN | Drop or HTTP 404, mDNS suppression, timestamped IDS event | `SOVD_DISCOVERY_FLOOD`; no secret in event |

**Scheduling / calibration:** Event-driven proxy handler with bounded worker pool *(illustrative: 4 workers)*; mDNS responder event-driven with <= 4 replies/s *(illustrative)*; HTTP connect timeout <= 2 s *(assumption)*. Calibration: `_sovd._tcp` service instance naming *(assumption)*, trusted VLAN IDs, static vs dynamic endpoint table, answer rate cap, maximum URI entity length *(illustrative: 128 chars)*.

```mermaid
flowchart TD
  subgraph EXT["External and backend boundary"]
    CLI["Proximity client or backend connectivity"]
    VLAN["Trusted diagnostic VLAN and ECU-NW-FW"]
  end
  subgraph CORE["SWC-SOVD-GW-DISCOVERY"]
    MDNS["DNS-SD mDNS announcer and responder"]
    URI["Entity URI extractor and allowlist"]
    PROXY["HTTP reverse proxy forwarder"]
    RATE["mDNS and request rate limiter"]
    EV["Security-event emitter"]
  end
  subgraph INT["Internal SOVD endpoints"]
    DM["DM SOVD Server"]
    OTA["OTA client for vehicle update"]
  end
  CLI --> VLAN
  VLAN --> MDNS
  VLAN --> URI
  MDNS --> RATE
  URI --> RATE
  RATE --> PROXY
  PROXY -->|"Software Cluster entity"| DM
  PROXY -->|"Vehicle update entity"| OTA
  MDNS -->|"Discovered endpoint"| PROXY
  RATE -->|"Flood detected"| EV
  URI -->|"Unknown entity"| EV
```

```mermaid
flowchart TD
  START["Incoming mDNS or HTTPS request"]
  VLAN{"Source on trusted diagnostic VLAN"}
  RATE{"Rate limiter permits request"}
  ENT{"URI entity in signed endpoint catalogue"}
  RES{"Target endpoint reachable"}
  TLS{"Upstream HTTPS TLS valid"}
  FWD["Forward on application layer and log correlation id"]
  FAIL["Drop or HTTP 404 and emit SOVD_DISCOVERY_FLOOD or SOVD_ROUTE_FAIL"]
  START --> VLAN
  VLAN -->|"No"| FAIL
  VLAN -->|"Yes"| RATE
  RATE -->|"No"| FAIL
  RATE -->|"Yes"| ENT
  ENT -->|"No"| FAIL
  ENT -->|"Yes"| RES
  RES -->|"No"| FAIL
  RES -->|"Yes"| TLS
  TLS -->|"No"| FAIL
  TLS -->|"Yes"| FWD
```

```mermaid
sequenceDiagram
  participant C as "Proximity SOVD client"
  participant G as "SWC-SOVD-GW-DISCOVERY"
  participant F as "ECU-NW-FW"
  participant D as "DM SOVD Server"
  C->>G: "mDNS DNS-SD query on trusted VLAN"
  G->>F: "VLAN and rate policy check"
  F-->>G: "Allow"
  G-->>C: "SOVD service instance and hostname"
  C->>G: "GET /components with OAuth bearer token"
  G->>G: "Extract entity and match signed catalogue"
  G->>D: "Forward HTTPS request to internal endpoint"
  D-->>G: "JSON component tree"
  G-->>C: "HTTP 200 JSON response"
  Note over C,D: "Fault injection: mDNS storm from non-diagnostic VLAN"
  G->>F: "Suppress answers and report flood"
  G->>C: "No mDNS answer and IDS event SOVD_DISCOVERY_FLOOD"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| mDNS/DNS-SD flood | Rate limiter > 4 replies/s *(illustrative)* | Suppress answers on affected VLAN, IDS event | `SOVD_DISCOVERY_FLOOD` |
| Unknown URI entity or backend route | Signed endpoint catalogue | HTTP 404, no internal socket opened | `SOVD_ROUTE_FAIL` |
| Internal endpoint mDNS spoof | `SovdGatewayInstantiation` allowlist + TLS chain | Reject discovered endpoint, keep static table | `SOVD_ENDPOINT_UNTRUSTED` |

`**Implements**:` `SWE1-SOVD-001`, `REQ-SOVD-FR-001`, `REQ-SOVD-SEC-004`, `REQ-SOVD-IF-002`. **Status**: Approved.

### 4.2 `SWC-SOVD-API-SERVER` — Self-Describing REST/JSON Capability, Data, Fault, Operation & Mode Server

**Role:** Implements the `ara::diag` Diagnostic Management SOVD Server role (`SWS_DM_01369`), representing the DM as an SOVD component (`01372`) and each Diagnostic Server instance/Software Cluster as an SOVD subcomponent (`01373`), dispatching by SOVD path (`01374`). Converts application byte streams to valid SOVD JSON using DEXT `compuMethod` definitions, delivers self-describing capability metadata and enforces standardised modes `communication_control` and `control_dtc_settings`. **Partitioning / safety:** AP R25-11 `ara::diag` DM + `SovdServerInstantiation`, QM / SEC.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Egress to client | Authorised REST request | `/capabilities`, `/components`, `/data`, `/faults`, `/operations`, `/modes` JSON responses | ISO 17978-3:2026 / ASAM SOVD error codes; DEXT `compuMethod` |
| Ingress from AP SWCs | Application DID/DTC/operation data via `ara::diag` ports | Typed JSON with semantic unit and scaling per DEXT | Reuses UDS port instance where semantics match (`EXP SOVD` §3.1) |
| Mode control | `communication_control`, `control_dtc_settings` get/set | Mapped `0x28` / `0x85` behaviour via `SWC-SOVD-UDS-CDA` or local DM | Bounded timeout and forced restore |

**Scheduling / calibration:** Event-driven DM request handler with bounded JSON buffer *(illustrative: 16 384 B)*; serialisation WCET <= 20 ms *(illustrative)*. Calibration: `SovdServerInstantiation` component identifier, `SoftwareClusterSovdAddress` mapping, DEXT `DiagnosticSovdProps`, enabled resource set, mode restore timeout *(illustrative: <= 5 s)*.

```mermaid
flowchart TD
  subgraph IN["Authorised SOVD request"]
    REQ["REST request and URI path"]
    AUTH["Scoped role and proximity proof"]
  end
  subgraph CORE["SWC-SOVD-API-SERVER"]
    COMP["Component and subcomponent tree"]
    CAP["Capability description and metadata"]
    DATA["Data and fault mapper"]
    CONV["DEXT compuMethod to JSON converter"]
    OP["Operation dispatcher"]
    MODE["Standardised modes communication_control and control_dtc_settings"]
    RESTORE["Forced mode restore guard"]
  end
  subgraph OUT["Backing services"]
    DM["ara::diag DM and ECU-SY-DEM"]
    CDA["SWC-SOVD-UDS-CDA"]
    UCM["ara::ucm and UCM Diagnostic Application"]
  end
  REQ --> AUTH
  AUTH --> COMP
  COMP --> CAP
  COMP --> DATA
  DATA --> CONV
  AUTH --> OP
  AUTH --> MODE
  CONV --> DM
  OP --> UCM
  OP --> CDA
  MODE --> CDA
  MODE --> RESTORE
  RESTORE -->|"Restore timeout"| CDA
```

```mermaid
flowchart TD
  START["Authorised SOVD request"]
  DEXT{"DEXT component and compuMethod CRC valid"}
  ROLE{"Scoped role permits method"}
  LOCK{"Software Cluster SOVD lock available"}
  CACHE{"Capability catalogue matches signed variant"}
  OK["Dispatch and return self-describing JSON"]
  DENY["HTTP 401 insufficient-access-rights or NRC 0x21 on lock"]
  FALL["HTTP 404 or ISO 17978-3 error_code and emit own DFC"]
  START --> DEXT
  DEXT -->|"No"| FALL
  DEXT -->|"Yes"| ROLE
  ROLE -->|"No"| DENY
  ROLE -->|"Yes"| LOCK
  LOCK -->|"No"| DENY
  LOCK -->|"Yes"| CACHE
  CACHE -->|"No"| FALL
  CACHE -->|"Yes"| OK
```

```mermaid
sequenceDiagram
  participant C as "SOVD client"
  participant A as "SWC-SOVD-AUTH-TLS"
  participant S as "SWC-SOVD-API-SERVER"
  participant D as "ECU-SY-DEM and AP SWC"
  C->>A: "GET /data with OAuth token"
  A-->>S: "Scoped read role approved"
  S->>S: "Resolve DiagnosticDataIdentifier and compuMethod"
  S->>D: "Read DID raw byte stream via ara::diag"
  D-->>S: "Raw bytes and status"
  S-->>C: "200 OK self-describing JSON with unit and scaling"
  Note over C,D: "Fault injection: unsupported SOVD 1.1 entity or custom mode"
  C->>S: "GET /area or custom mode request"
  S-->>C: "HTTP 404 and SOVD_MODE_UNSUPPORTED own DFC"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| DEXT `compuMethod` or capability CRC mismatch | Boot and periodic CRC | Disable affected resource, return error, last-known-good mapping | `SOVD_DEXT_CRC` |
| Unsupported SOVD 1.1 entity or custom mode | Capability catalogue check | HTTP 404 / error_code; no UDS dispatch | `SOVD_MODE_UNSUPPORTED` |
| Mode restore timeout | `RESTORE` guard | Force `0x85 01`/`0x28 01` via CDA, cancel operation | `SOVD_MODE_RESTORE_FAIL` |
| JSON buffer overflow risk | Static buffer length guard | Truncate with error status, no heap allocation | `SOVD_JSON_OVERFLOW` |

`**Implements**:` `SWE1-SOVD-001`, `REQ-SOVD-FR-002`, `REQ-SOVD-FR-004`, `REQ-SOVD-DIA-004`. **Status**: Approved.

### 4.3 `SWC-SOVD-AUTH-TLS` — TLS, OAuth 2.0 Role Resolution & Proximity Challenge Gate

**Role:** Secures HTTP connections with TLS per `SWS_DM_01371`, resolves OAuth bearer tokens through `SovdAuthorization` into DEXT `DiagnosticAuthRoles` derived for UDS `0x29` Authentication, and enforces `SovdProximityChallenge` proof before privileged operations (`EXP SOVD` §3.2.1). UDS `0x27` SecurityAccess is **never** exposed as a direct SOVD mechanism; it remains inside `ECU-SY-DCM` for legacy seeded targets only. **Partitioning / safety:** AP R25-11 DM security port + `ECU-SY-PKI`/`ECU-SY-HSM` client, QM / SEC.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Ingress | TLS client hello, OAuth 2.0 bearer token, proximity proof | TLS session with scoped role handle or HTTP 401 `insufficient-access-rights` (`SWS_DM_01376`) | `securePropsForTcp`, pinned issuer/JWKS, HSM-backed private key |
| Context | `VehicleSpeed`, standstill/voltage, `ECU-SY-SAFE` state, `StbM` timestamp | Gate open/closed for privileged SOVD operations | Standstill < 5 km/h *(illustrative)*, voltage > 11 V *(illustrative)* |
| Egress | Scoped role + proximity-verified flag | Authorised request to `SWC-SOVD-API-SERVER` and `SWC-SOVD-UDS-CDA` | Per-session revocable role; zero secret logging |

**Scheduling / calibration:** TLS handshake <= 2 s *(assumption)*; certificate/token validation delegated to HSM with bounded WCET <= 3 ms *(illustrative)*; proximity nonce TTL <= 30 s *(illustrative)*. Calibration: TLS version/cipher profile *(assumption)*, OAuth issuer/JWKS pins, `DiagnosticAccessPermission` matrix, proximity-exempt methods per DEXT special data group, attempt counter and back-off *(illustrative: 5 failures per 60 s)*.

```mermaid
flowchart TD
  subgraph IN["Client proofs"]
    TLS["TLS handshake and certificate chain"]
    TOK["OAuth 2.0 bearer token"]
    PROX["SovdProximityChallenge proof"]
  end
  subgraph CORE["SWC-SOVD-AUTH-TLS"]
    HSM["HSM and ECU-SY-PKI verification"]
    ROLE["SovdAuthorization to DiagnosticAuthRoles"]
    NONCE["Proximity nonce and TTL check"]
    COND["Standstill voltage and safe-state gate"]
    DENY["HTTP 401 insufficient-access-rights and event"]
  end
  subgraph OUT["Authorised path"]
    API["SWC-SOVD-API-SERVER"]
    CDA["SWC-SOVD-UDS-CDA"]
  end
  TLS --> HSM
  TOK --> ROLE
  HSM --> ROLE
  ROLE --> NONCE
  PROX --> NONCE
  NONCE --> COND
  COND -->|"Pass"| API
  COND -->|"Pass"| CDA
  ROLE -->|"Expired or over-scoped"| DENY
  NONCE -->|"Proof missing or stale"| DENY
  COND -->|"Moving or low voltage"| DENY
```

```mermaid
flowchart TD
  START["Incoming HTTPS SOVD request"]
  TLS{"TLS chain and securePropsForTcp valid"}
  TOK{"OAuth token issuer signature and scope valid"}
  PROX{"Proximity challenge required and satisfied"}
  ROLE{"DEXT DiagnosticAccessPermission allows method"}
  COND{"Standstill voltage and safe state OK"}
  GRANT["Issue scoped role and forward request"]
  DENY["HTTP 401 insufficient-access-rights and SOVD_AUTH_DENIED"]
  START --> TLS
  TLS -->|"No"| DENY
  TLS -->|"Yes"| TOK
  TOK -->|"No"| DENY
  TOK -->|"Yes"| PROX
  PROX -->|"No"| DENY
  PROX -->|"Yes"| ROLE
  ROLE -->|"No"| DENY
  ROLE -->|"Yes"| COND
  COND -->|"No"| DENY
  COND -->|"Yes"| GRANT
```

```mermaid
sequenceDiagram
  participant C as "SOVD client"
  participant A as "SWC-SOVD-AUTH-TLS"
  participant P as "ECU-SY-PKI and HSM"
  participant S as "SWC-SOVD-API-SERVER"
  C->>A: "HTTPS TLS and OAuth bearer token for privileged operation"
  A->>P: "Verify TLS chain and token issuer signature"
  P-->>A: "Valid role diagnostic_writer"
  A->>C: "Proximity challenge nonce"
  C->>A: "Proximity proof response"
  A->>A: "Check nonce TTL and standstill conditions"
  A->>S: "Scoped role and proximity verified"
  S-->>A: "Operation result JSON"
  A-->>C: "200 OK"
  Note over C,S: "Fault injection: expired token or direct 0x27 attempt"
  C->>A: "Request with expired token and 0x27 seed request"
  A-->>C: "HTTP 401 insufficient-access-rights and no 0x27 bridge"
  A->>A: "Increment SOVD_AUTH_DENIED and mirror to IDS"
```

**MISRA C:2025 / CERT C-oriented SWE.4 snippet (defensive authorisation gate):**

```c
/* SWE4-SOVD-001: bounded, statically allocated SOVD authorisation condition check */
#include <stdint.h>
#include <stdbool.h>

#define SOVD_AUTH_MAX_FAILURES  5U
#define SOVD_STANDSTILL_KMH     5U
#define SOVD_MIN_VOLTAGE_MV     11000U
#define SOVD_PROXIMITY_TTL_S    30U

typedef struct {
    uint16_t speed_kmh;
    uint16_t supply_mv;
    uint8_t  failed_attempts;
    uint16_t proximity_age_s;
    bool     tls_verified;
    bool     oauth_scope_valid;
    bool     proximity_verified;
    bool     safety_critical_active;
} SovdAuthContext;

bool SovdAuth_PrivilegedAllowed(const SovdAuthContext *const ctx)
{
    bool allowed = false;

    if (ctx == NULL) {
        allowed = false;
    } else if ((ctx->tls_verified == true) &&
               (ctx->oauth_scope_valid == true) &&
               (ctx->proximity_verified == true) &&
               (ctx->proximity_age_s <= SOVD_PROXIMITY_TTL_S) &&
               (ctx->failed_attempts < SOVD_AUTH_MAX_FAILURES) &&
               (ctx->safety_critical_active == false) &&
               (ctx->speed_kmh < SOVD_STANDSTILL_KMH) &&
               (ctx->supply_mv >= SOVD_MIN_VOLTAGE_MV)) {
        allowed = true;
    } else {
        allowed = false; /* fail-closed; caller emits SOVD_AUTH_DENIED */
    }
    return allowed;
}
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| TLS handshake or certificate chain failure | HSM/PKI verify | Drop connection, no resource dispatch | `SOVD_TLS_FAIL` |
| Expired/over-scoped OAuth token | `SovdAuthorization` + pinned JWKS | HTTP 401 `insufficient-access-rights` per `SWS_DM_01376`; no UDS mapping | `SOVD_AUTH_DENIED` |
| Missing or stale proximity proof | `SovdProximityChallenge` nonce age | Deny privileged operation, read-only remains | `SOVD_PROXIMITY_FAIL` |
| `0x27` injection at SOVD API | Method allowlist | No bridge to `0x27`; return HTTP 401/404 | `SOVD_AUTH_DENIED` + IDS event |

`**Implements**:` `SWE1-SOVD-001`, `REQ-SOVD-SEC-001`, `REQ-SOVD-SEC-002`, `REQ-SOVD-SEC-003`, `REQ-SOVD-DIA-002`. **Status**: Approved.

### 4.4 `SWC-SOVD-UDS-CDA` — SOVD-to-UDS Translation & Classic Diagnostic Adapter

**Role:** Functional block that translates SOVD commands into UDS requests based on the predefined ODX SOVD-to-UDS mapping and behaves as an **on-board test client** toward Classic diagnostic addresses via `ECU-SY-DCM`/`ECU-NW-DIAG`, returning translated UDS responses to SOVD clients (`EXP SOVD` §2.3). Modelled SOVD modes `communication_control` and `control_dtc_settings` map to UDS `0x28` and `0x85` with a forced-restore guard. **Partitioning / safety:** AP R25-11 translation block + CP `ECU-SY-DCM` peer, QM / SEC; never fabricates target DTCs.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Ingress | Authorised SOVD operation/data/fault/mode request + scoped `0x29`-derived role | UDS `0x19`/`0x22`/`0x2E`/`0x2F`/`0x31`/`0x28`/`0x85` request | ODX-defined SOVD-to-UDS mapping; CRC-protected static table |
| Egress | UDS positive response or NRC | SOVD JSON payload or ISO 17978-3 error_code | Role check and target response pass-through; no DTC invention |
| Restore | `0x85 02` / `0x28` session active | Forced `0x85 01`/`0x28 01` on end, abort or <= 5 s timeout *(illustrative)* | Dual-inverted restore-arm word via `ECU-SY-DCM` |

**Scheduling / calibration:** Event-driven CDA handler on SOVD request indication; translation WCET <= 2 ms *(illustrative)* excluding UDS network time; restore guard tick 100 ms *(illustrative)*. Calibration: ODX mapping version, target allowlist, ISO-TP block size/separation time, P2/P2* budgets, restore timeout, RXSWIN DID mapping.

```mermaid
flowchart TD
  subgraph IN["Authorised SOVD layer"]
    API["SWC-SOVD-API-SERVER request"]
    ROLE["Scoped role and standstill condition"]
  end
  subgraph CORE["SWC-SOVD-UDS-CDA"]
    MAP["ODX-defined SOVD-to-UDS mapping table"]
    MODE["Standardised modes to 0x28 and 0x85"]
    TST["On-board UDS test client"]
    GUARD["Dual-inverted restore guard"]
    OWN["Own Dem DFC reporter"]
  end
  subgraph TGT["Classic and AP diagnostic peers"]
    DCM["ECU-SY-DCM"]
    NW["ECU-NW-DIAG and UDSonCAN LIN"]
    UDS["Target ECUs and ECU-SY-DEM"]
  end
  API --> ROLE
  ROLE --> MAP
  MAP --> MODE
  MAP --> TST
  MODE --> TST
  TST --> DCM
  DCM --> NW
  NW --> UDS
  GUARD --> MODE
  MAP -->|"CRC mismatch or unmapped"| OWN
  TST -->|"P2 timeout or NRC"| OWN
  GUARD -->|"Restore timeout"| OWN
```

```mermaid
flowchart TD
  START["Authorised SOVD Classic target request"]
  CRC{"ODX mapping table CRC valid"}
  ALLOW{"Target diagnostic address in allowlist"}
  ROLE{"Scoped role permits mapped UDS SID"}
  MODE{"0x85 02 or 0x28 active"}
  FWD["Forward as on-board UDS test client and arm restore guard"]
  REST["Force 0x85 01 and 0x28 01 on end or timeout"]
  SAFE["Fail closed read-only and emit own DFC"]
  START --> CRC
  CRC -->|"No"| SAFE
  CRC -->|"Yes"| ALLOW
  ALLOW -->|"No"| SAFE
  ALLOW -->|"Yes"| ROLE
  ROLE -->|"No"| SAFE
  ROLE -->|"Yes"| MODE
  MODE -->|"Yes"| FWD
  MODE -->|"No"| FWD
  FWD --> REST
  REST -->|"Confirmed"| FWD
  REST -->|"Timeout"| SAFE
```

```mermaid
sequenceDiagram
  participant C as "SOVD client"
  participant S as "SWC-SOVD-API-SERVER"
  participant X as "SWC-SOVD-UDS-CDA"
  participant M as "ECU-SY-DCM"
  participant E as "Classic target ECU"
  C->>S: "GET /faults for Classic subcomponent"
  S->>X: "Mapped fault-read request"
  X->>X: "Check ODX mapping CRC and role"
  X->>M: "On-board test client UDS 0x19 0x02"
  M->>E: "UDSonCAN ISO-TP request"
  E-->>M: "DTC status and snapshot"
  M-->>X: "UDS positive response"
  X-->>S: "SOVD JSON faults with unchanged DTC origin"
  S-->>C: "200 OK"
  Note over C,E: "Fault injection: session aborted with 0x85 02 active"
  X->>M: "Forced 0x85 01 and 0x28 01 before restore timeout"
  M-->>X: "Restore confirmed"
  X->>X: "Log SOVD_MODE_RESTORE_FAIL if timeout"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| ODX mapping CRC mismatch | Boot and periodic CRC | Inhibit translation, load last-known-good | `SOVD_CDA_MAP_CRC` |
| P2/P2* timeout or target bus-off | ISO 14229-2 timer / `CanSM` | Return SOVD error_code, force mode restore | `SOVD_CDA_TIMEOUT`; receiver logs own `U0140-87` *(illustrative)* |
| `0x85 02` restore failure | Restore guard timeout | Forced `0x85 01`/`0x28 01`, abort campaign | `SOVD_MODE_RESTORE_FAIL` |
| Unmapped Classic operation | Signed mapping catalogue | HTTP 404, no UDS frame emitted | `SOVD_CDA_UNMAPPED` |

`**Implements**:` `SWE1-SOVD-001`, `REQ-SOVD-FR-003`, `REQ-SOVD-FR-004`, `REQ-SOVD-DIA-001`, `REQ-SOVD-DIA-003`. **Status**: Approved.

### 4.5 `SWC-SOVD-LOCK-LEDGER` — Software-Cluster SOVD Lock, Rate-Limit & Security-Event Ledger

**Role:** Enforces SOVD locks at Software Cluster subcomponent level (not Machine/component level per `SWS Diagnostics R25-11 §4.1.3`), returning NRC `0x21 (BusyRepeatRequest)` via `SWS_DM_01375` when a session change or service cannot proceed under lock, and applies CPU/socket/mDNS quotas with `StbM`-timestamped IDS event mirroring. **Partitioning / safety:** AP R25-11 DM lock supervisor + `ECU-SY-SEC` IDS client; QM / SEC with ASIL-B(D) FFI boundary *(illustrative)*.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Ingress | Concurrent SOVD requests, session lock state, resource quotas | Exclusive lock grant or NRC `0x21` / HTTP 409 *(illustrative)* | Lock table keyed by `SoftwareClusterSovdAddress` |
| Egress | Auth denials, rate-limit trips, lock contention, own `Dem` DFCs | Timestamped security events to `ECU-SY-SEC`; own `Dem` events | `StbM` sync-status flag; zero bearer-token or key material |
| Boundary | Resource starvation | Shed SOVD workers before safety-plane degradation | Static quota <= 5 % AP CPU, <= 8 sessions *(illustrative)* |

**Scheduling / calibration:** Lock supervisor event-driven on request and timeout; ledger flush 100 ms *(illustrative)*. Calibration: lock lease TTL *(illustrative: 30 s)*, rate-limit burst, worker/socket quota, IDS event severity map.

```mermaid
flowchart TD
  subgraph IN["Concurrent operations"]
    OP["SOVD operation requests"]
    TOK["Auth and proximity context"]
  end
  subgraph CORE["SWC-SOVD-LOCK-LEDGER"]
    LOCK["Software Cluster lock table"]
    QUOTA["CPU socket and mDNS quotas"]
    TIMER["Lock lease TTL and watchdog"]
    LEDGER["StbM-stamped own DFC and IDS event ledger"]
  end
  subgraph OUT["Feedback"]
    DM["DM SOVD Server NRC 0x21"]
    IDS["ECU-SY-SEC"]
    DEM["ECU-SY-DEM"]
  end
  OP --> LOCK
  TOK --> LOCK
  OP --> QUOTA
  LOCK --> TIMER
  QUOTA --> LEDGER
  TIMER --> LEDGER
  LOCK -->|"Lock held by other client"| DM
  LEDGER --> IDS
  LEDGER --> DEM
```

```mermaid
flowchart TD
  START["SOVD operation at Software Cluster"]
  QUOTA{"Quota and rate limit available"}
  LOCK{"Subcomponent lock free or lease expired"}
  LEASE{"Lease renewal or release valid"}
  OK["Grant exclusive lock and log correlation id"]
  BUSY["Return NRC 0x21 BusyRepeatRequest"]
  SHED["Shed SOVD worker and emit SOVD_QUOTA_SHED"]
  START --> QUOTA
  QUOTA -->|"No"| SHED
  QUOTA -->|"Yes"| LOCK
  LOCK -->|"No"| BUSY
  LOCK -->|"Yes"| LEASE
  LEASE -->|"No"| BUSY
  LEASE -->|"Yes"| OK
  BUSY --> SHED
```

```mermaid
sequenceDiagram
  participant C1 as "SOVD client A"
  participant C2 as "SOVD client B"
  participant L as "SWC-SOVD-LOCK-LEDGER"
  participant I as "ECU-SY-SEC"
  C1->>L: "Acquire lock on subcomponent SC-1"
  L-->>C1: "Exclusive lock granted"
  C2->>L: "Acquire lock on subcomponent SC-1"
  L-->>C2: "NRC 0x21 BusyRepeatRequest"
  L->>I: "StbM-stamped SOVD_LOCK_BUSY event"
  Note over C1,I: "Fault injection: client A session dies before release"
  L->>L: "Lock lease TTL expires and release lock"
  L->>I: "SOVD_LOCK_TIMEOUT event"
  C2->>L: "Retry lock on SC-1"
  L-->>C2: "Exclusive lock granted"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| Lock contention on Software Cluster | Lock table state | NRC `0x21` per `SWS_DM_01375`; no deadlock | `SOVD_LOCK_BUSY` |
| Lock lease expiry or client disconnect | Lease timer | Release lock, cancel in-flight operation, force mode restore | `SOVD_LOCK_TIMEOUT` |
| Quota exhaustion or IDS mirror failure | Quota monitor / IDS heartbeat | Shed non-safety SOVD workers, keep G1/G2 unaffected | `SOVD_QUOTA_SHED` |

`**Implements**:` `SWE1-SOVD-001`, `REQ-SOVD-SF-002`, `REQ-SOVD-PERF-004`, `REQ-SOVD-IF-004`. **Status**: Approved.

---

## 5. Operating Modes, DTC/UDS Discipline and Timing Summary

```mermaid
stateDiagram-v2
  [*] --> NOT_READY
  NOT_READY --> DISCOVERABLE: "TLS keys loaded and DEXT CRC valid"
  DISCOVERABLE --> TLS_ESTABLISHED: "mDNS answer and TLS handshake"
  TLS_ESTABLISHED --> READ_ONLY: "OAuth role resolved read_only"
  READ_ONLY --> PROXIMITY_PENDING: "Privileged method requested"
  PROXIMITY_PENDING --> AUTHORIZED: "SovdProximityChallenge proof accepted"
  PROXIMITY_PENDING --> READ_ONLY: "Proof missing or stale HTTP 401"
  AUTHORIZED --> OPERATION_ACTIVE: "Subcomponent lock granted"
  OPERATION_ACTIVE --> RESTORING: "Operation end abort or restore timeout"
  RESTORING --> READ_ONLY: "0x85 01 and 0x28 01 confirmed"
  OPERATION_ACTIVE --> FAIL_CLOSED: "DEXT CRC TLS or IDS fault"
  DISCOVERABLE --> FAIL_CLOSED: "mDNS flood or VLAN violation"
  FAIL_CLOSED --> READ_ONLY: "Last-known-good config and rate limit cleared"
  TLS_ESTABLISHED --> IDLE: "Session inactivity timeout"
  IDLE --> DISCOVERABLE: "New client request"
```

**Distinct `0x27` vs `0x29` discipline (ISO 14229-1:2026):** `0x29` Authentication (APCE certificate exchange or ACR challenge-response) establishes a revocable, role-scoped authorisation per connection and is the role model for SOVD OAuth scopes via DEXT `DiagnosticAuthRoles`/`DiagnosticAccessPermission`. `0x27` SecurityAccess is the legacy symmetric seed-and-key gate with attempt counters and NRC `0x36`/`0x37`; it is **not** exposed at the SOVD HTTP API and exists only on G5 legacy targets behind `ECU-SY-DCM` with documented CSMS risk acceptance.

| SOVD resource / mode | UDS equivalent | Handling in `ECU-D8-SOVD` |
|---|---|---|
| `/capabilities` and `/components` | DEXT / `SovdServerInstantiation` metadata | Self-describing JSON; no client ODX needed; `SWS_DM_01372`/`01373` |
| `/data` | `0x22` ReadDataByIdentifier / `0x2E` WriteDataByIdentifier | DEXT `compuMethod` conversion; write requires OAuth scope + proximity |
| `/faults` | `0x19` ReadDTCInformation / `0x14` ClearDiagnosticInformation | Target DTC origin preserved through CDA; own `Dem` DFCs separate |
| `/operations` | `0x31` RoutineControl / `0x2F` InputOutputControl | Request-only through `ECU-SY-DCM`; `ECU-SY-SAFE` independent inhibit |
| `communication_control` | `0x28` CommunicationControl | Standardised SOVD mode only; forced restore via CDA |
| `control_dtc_settings` | `0x85` ControlDTCSetting | Standardised SOVD mode only; safety DTC reporting never suppressed |
| Software update | `0x10 0x02`, `0x34`–`0x37` via `ECU-SY-UCM` | `ara::ucm::PackageManagement` component update; OTA client vehicle update; UN R156 01 series RXSWIN |
| `0x27` vs `0x29` | Separate ISO 14229-1:2026 services | SOVD OAuth roles derive from `0x29` DEXT roles; `0x27` legacy only behind `ECU-SY-DCM` |

**Fault class summary:**

| Fault class | Detection | Minimum-risk / fail-silent state | DFC / UDS handling |
|---|---|---|---|
| mDNS storm or non-diagnostic VLAN | Rate limiter + VLAN allowlist | Suppress answers, no internal forward | `SOVD_DISCOVERY_FLOOD`, IDS event |
| TLS failure or OAuth denial | HSM/PKI + `SovdAuthorization` | HTTP 401 `insufficient-access-rights` (`SWS_DM_01376`) | `SOVD_TLS_FAIL`, `SOVD_AUTH_DENIED` |
| Proximity bypass attempt | `SovdProximityChallenge` | Deny privileged method, read-only retained | `SOVD_PROXIMITY_FAIL` |
| Lock contention | Subcomponent lock table | NRC `0x21` (`SWS_DM_01375`) | `SOVD_LOCK_BUSY` |
| CDA timeout or mapping CRC loss | P2/P2* timer + dual CRC | Fail-closed read-only, force `0x85 01`/`0x28 01` | `SOVD_CDA_TIMEOUT`, `SOVD_CDA_MAP_CRC` |
| Thermal / low-voltage | Supply and temperature monitor | Shed SOVD workers, preserve safety plane | `SOVD_QUOTA_SHED` |

End-to-end worst-case budget *(illustrative)*: mDNS/TLS setup <= 2 s *(assumption)* + OAuth/proximity check <= 3 ms + URI entity routing <= 1 ms + DEXT-to-JSON serialisation <= 20 ms + CDA translation <= 2 ms + `ECU-SY-DCM`/UDSonCAN target time (excluded) = **<= 26 ms** SOVD-side processing after TLS setup, within the <= 250 ms `REQ-SOVD-PERF-001` dispatch budget. These are engineering budgets, not measured production values; SOVD never participates in an FTTI path.

---

## Reality Cross-Check

1. **ISO 17978 parts 1–3 became the SOVD ISO series in 2026.** ISO 17978-1:2026 (general information, definitions, rules and basic principles), ISO 17978-2:2026 (use cases definition) and ISO 17978-3:2026 (API) were published March–May 2026 and align with the ISO 20077 ExVe methodology; ASAM SOVD 1.0.0 (2022-07) is the predecessor API and ASAM SOVD 1.1 (2026-01) introduced ISO-guideline-compliant wording changes such as "Terminate the execution of an operation" ([network topology addenda](../../03b-networks/topology-addenda-2026.md) §10; ISO catalogue pages accessed 2026-12-26). ISO catalogue pages returned HTTP 403 to automated retrieval during this run; ISO titles, part numbers and dates are anchored through the repository's 2026-12-26 evidence corpus and the AUTOSAR R25-11 primary PDFs actually retrieved.
2. **AUTOSAR AP R25-11 makes the Diagnostic Manager an SOVD Server and mandates DNS-SD/mDNS + TLS.** `SWS_DM_01369` requires the DM to act as SOVD Server; `SWS_DM_01370` requires DNS-SD and mDNS; `SWS_DM_01371` requires TLS via `SovdModuleInstantiation.securePropsForTcp`; `SWS_DM_01372`/`01373` map the DM to an SOVD component and each Diagnostic Server instance to a subcomponent using `SoftwareClusterSovdAddress`; `SWS_DM_01374` dispatches by SOVD path; `SWS_DM_01375` returns NRC `0x21` on SOVD lock; `SWS_DM_01376` returns HTTP 401 with `error_code` `insufficient-access-rights` on failed access-right verification. These requirements are normative in the retrieved R25-11 PDF, not inferred.
3. **Material standards-version calibration gap: AUTOSAR AP R25-11 does not yet fully support ASAM SOVD 1.1 / ISO 17978-3:2026.** §4.1.3 of the retrieved SWS Diagnostics explicitly states that the SOVD API based on 1.1 / ISO 17978-3:2026 is "not yet (fully) supported", that SOVD entities `area`, `app` and `function` are unsupported, custom SOVD modes and custom capabilities are unsupported, SOVD locks are only available on Software Cluster subcomponent level, and the `symptom` attribute of a SOVD fault is unsupported. `ECU-D8-SOVD` therefore restricts the baseline to supported resources/modes and records the 1.1 feature delta as an open calibration gap pending AP R26-11 conformance evidence.
4. **AUTOSAR AP DM explicitly does not implement the DoIP gateway.** §4.1.2 of SWS Diagnostics R25-11 states that the DoIP gateway is not supported by the DM and no routing to underlying sub-networks is foreseen; `0x00` EID/GID/VIN default and DoIP payload type `0x9001` are also unsupported. This confirms the architectural separation: `ECU-NW-DIAG` owns ISO 13400-2 gateway routing, `ECU-SY-DCM` owns UDS service dispatch, and `ECU-D8-SOVD` owns the HTTP/TLS/DNS-SD SOVD endpoint plus SOVD-to-UDS translation acting as an on-board test client.
5. **OAuth and proximity are SOVD-native roles built on the UDS `0x29` role model.** EXP SOVD §3.2.1 states that `SovdAuthorization` resolves OAuth tokens using the DEXT model for UDS `0x29` (`DiagnosticAuthRoles`, `DiagnosticAccessPermission`), and `SovdProximityChallenge` delegates proof of proximity to the application. UDS `0x27` SecurityAccess remains a distinct legacy seed-key mechanism in ISO 14229-1:2026; no SOVD-to-`0x27` bridge is standardised.
6. **Open calibration gaps (all engineering assumptions, not verified production values):** HTTPS TCP 443 and `_sovd._tcp` mDNS service naming; TLS version/cipher profile and certificate pinning; OAuth issuer/JWKS pinning and proximity-exempt method list; trusted diagnostic VLAN IDs and rate cap <= 4 mDNS replies/s; OAuth role-to-`0x29` permission matrix; ODX SOVD-to-UDS mapping version and RXSWIN DID mapping; 1–3 W typical / <= 5 W peak power and <= 10 mA quiescent; <= 5 % AP CPU, <= 8 concurrent sessions, <= 16 384 B JSON buffer, <= 250 ms dispatch and <= 5 s mode restore; ASIL-B(D) FFI decomposition and standstill 5 km/h / voltage 11 V gates; ISO 21448:2022 SOTIF interaction. All require OEM HARA/TARA, CSMS/TARA, HIL timing/thermal and SOVD conformance sign-off.

---

## References

All sources accessed **2026-12-26**. Standards-body, RFC and public-documentation URLs only; local-only toolchain and internal playbooks are referenced in plain code, never linked.

1. ISO — ISO 17978-1:2026, Road vehicles — Service-oriented vehicle diagnostics (SOVD), Part 1: General information, definitions, rules and basic principles — <https://www.iso.org/standard/85133.html> — accessed 2026-12-26.
2. ISO — ISO 17978-2:2026, Road vehicles — Service-oriented vehicle diagnostics (SOVD), Part 2: Use cases definition — <https://www.iso.org/standard/86586.html> — accessed 2026-12-26.
3. ISO — ISO 17978-3:2026, Road vehicles — Service-oriented vehicle diagnostics (SOVD), Part 3: Application programming interface (API) — <https://www.iso.org/standard/86587.html> — accessed 2026-12-26.
4. ASAM — ASAM SOVD, Service-Oriented Vehicle Diagnostics (self-describing HTTP/REST + JSON, OAuth, UDS as a subset, proximity/remote/in-vehicle) — <https://www.asam.net/standards/detail/sovd> — accessed 2026-12-26.
5. AUTOSAR AP R25-11 — Explanation of Service-Oriented Vehicle Diagnostics (SOVD Gateway reverse proxy, mDNS, Diagnostic Manager as SOVD server, SOVD-to-UDS translation, OAuth authorization, proximity challenge, UCM integration) — <https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SOVD.pdf> — accessed 2026-12-26.
6. AUTOSAR AP R25-11 — Specification of Diagnostics (`SWS_DM_01369`–`SWS_DM_01376`, `SovdGatewayInstantiation`, `SovdServerInstantiation`, `SoftwareClusterSovdAddress`, `securePropsForTcp`, SOVD 1.1 / ISO 17978-3:2026 limitations, DoIP gateway unsupported by DM) — <https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf> — accessed 2026-12-26.
7. IETF — RFC 6762, Multicast DNS — <https://www.rfc-editor.org/rfc/rfc6762> — accessed 2026-12-26; IETF — RFC 6763, DNS-Based Service Discovery — <https://www.rfc-editor.org/rfc/rfc6763> — accessed 2026-12-26; IETF — RFC 6749, The OAuth 2.0 Authorization Framework — <https://www.rfc-editor.org/rfc/rfc6749> — accessed 2026-12-26.
8. ISO — ISO 14229-1:2026, Road vehicles — Unified diagnostic services (UDS), Part 1: Application layer (`0x27` SecurityAccess vs `0x29` Authentication, `0x19`, `0x22`, `0x28`, `0x2E`, `0x2F`, `0x31`, `0x85`) — <https://www.iso.org/standard/87962.html> — accessed 2026-12-26.
9. ISO — ISO 13400-2:2025, Road vehicles — Diagnostic communication over Internet Protocol (DoIP), Part 2: Transport protocol and network layer services (optional TLS on TCP 3496, `0xE0` secured routing activation) — <https://www.iso.org/standard/87961.html> — accessed 2026-12-26.
10. ISO — ISO 26262:2018 (Parts 2–9), Road vehicles — Functional safety — <https://www.iso.org/standard/68383.html> — accessed 2026-12-26; ISO — ISO 21448:2022, Road vehicles — Safety of the intended functionality — <https://www.iso.org/standard/69801.html> — accessed 2026-12-26.
11. ISO — ISO/SAE 21434:2021, Road vehicles — Cybersecurity engineering — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26; UNECE — UN Regulation No. 155, Cyber security and cyber security management system — <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security> — accessed 2026-12-26.
12. UNECE — UN Regulation No. 156, 01 series (Software updates and Software Update Management System, RXSWIN, in force 2026-06-04) — <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update> — accessed 2026-12-26.
13. [Discovery audit §2 row 8, §3, §6 row 8](../audits/missing-ecu-discovery.md); [network topology addenda §10 `NET-TOPO-026`](../../03b-networks/topology-addenda-2026.md); [D8 domain derivation](../domains/08-safety-cyber-ota-diagnostics.md) §8; [D8 web evidence](../web-evidence/08-safety-cyber-ota-diagnostics.md) §`G-D8-05`; [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md) §`GAP-D5-13` — accessed 2026-12-26.

