# ECU-NW-BGW ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-bgw.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-bgw.md).

# ECU-NW-BGW — Backbone / Service Gateway vECU: Per-ECU V-Model Dossier

**Canonical ID:** `ECU-NW-BGW` (DERIVED, [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §8, domain D7)  
**Layer:** `01d` living engineering handbook — per-ECU deep dossier  
**Baseline:** [D7 domain derivation](../domains/07-zonal-gateways-and-hpc.md) · [D7 web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) · [SDV V-Model Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)  
**Status:** Approved V-Model chain (`DOM` → `SYS.1` → `SYS.2` → `HWE` → `SWE.1`..`SWE.4`)  
**Research date / access date:** 2026-12-26  

---

## 1. ECU Working Concept, Placement and Envelope

### 1.1 Working concept (SYS.1 / SYS.2)

`ECU-NW-BGW` is the **service-oriented discovery and cross-middleware arbitration vECU** of the SDV backbone. It arbitrates SOME/IP Service Discovery (`OfferService`, `SubscribeEvent`, eventgroups) and DDS participant discovery between `HPC-CENTRAL`, `HPC-ADAS`, `HPC-COCKPIT`, `ECU-NW-CGW` and service clients on zone uplinks, and — where variant configuration requires interoperability — performs an **allowlisted SOME/IP ↔ DDS service bridge**. Its governing rule is *standard-boundary honesty*: AUTOSAR R24-11 separately standardises SOME/IP-SD and DDS Service Discovery Protocol, but defines **no standard cross-protocol bridge service**, so the bridge is an OEM/Tier-1 integration *(assumption)* requiring conformance, latency, QoS-mapping and security-boundary verification ([web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §2.4, §6 G6).

Four cooperating software components realise the working concept:

| SWC ID | Name | Primary standards | Safety / security target *(illustrative)* |
|---|---|---|---|
| `SWC-NW-BGW-SD` | SOME/IP-SD Arbitration & Offer Allowlist | AUTOSAR FO R24-11 SOME/IP-SD, AP `ara::com` | ASIL-B / SEC |
| `SWC-NW-BGW-DDS` | DDS Participant Discovery & QoS Compatibility | AUTOSAR AP R24-11 DDS Protocols, DDS Security Integration TR | ASIL-B / SEC |
| `SWC-NW-BGW-MAP` | OEM SOME/IP ↔ DDS Service Mapping Bridge | OEM integration *(assumption)*, SOME/IP big-endian, DDS XTypes/CDR | ASIL-B *(assumption)* / TLS + E2E |
| `SWC-NW-BGW-HEALTH` | Endpoint Liveness, Auth & Security Event Reporting | AUTOSAR AP R24-11 IdsM, StbM, TLS 1.3 | ASIL-B / SEC |

Operating principle: on authenticated wake (`UC-BGW-001`, traced to `UC-NW-001` and `UC-NW-009`), the gateway loads its signed service allowlist from HSM-backed storage and enables discovery on authorised service VLANs. `SWC-NW-BGW-SD` validates every `OfferService`, `SubscribeEvent` and eventgroup against the allowlist and service-instance map; `SWC-NW-BGW-DDS` validates DDS participants, domain/QoS compatibility and DDS Security credentials; `SWC-NW-BGW-MAP` maps only explicitly paired SOME/IP service-events and DDS topics with byte-order/payload transformation and E2E boundary supervision; `SWC-NW-BGW-HEALTH` monitors liveness, enforces `0x29` Authentication for allowlist writes, and emits StbM-timestamped SEv/QSEv to `ECU-NW-FW` IdsM. On unlisted offer, QoS incompatibility, liveness timeout or TLS auth failure, the affected endpoint is quarantined and a safe service-absence flag is published; safety-critical vehicle control stays on local G1/G4 paths and never depends on service bridging.

```mermaid
flowchart LR
  CP["AUTOSAR CP zones and ECU-NW-CGW SOME-IP"]
  AP["HPC-CENTRAL HPC-ADAS HPC-COCKPIT ara-com"]
  BGW["ECU-NW-BGW service discovery and bridge"]
  FW["ECU-NW-FW MACsec ACL and IdsM"]
  SW["ECU-NW-SW TSN backbone"]
  SAFE["G1 G4 local safety islands"]
  CP -->|"SOME-IP SD OfferService SubscribeEvent"| SW
  AP -->|"SOME-IP or DDS participants"| SW
  SW --> FW
  FW -->|"Allowlisted service VLANs"| BGW
  BGW -->|"Validated offers subscriptions and DDS topics"| FW
  BGW -->|"Service health and absence flags"| AP
  CP -->|"Supervision only not actuator loop"| SAFE
  BGW -->|"StbM stamped SEv"| FW
```

Traces `DOM-NW-001`, `SYS1-NW-001`, `UC-NW-009`, `REQ-NW-IF-002`, `REQ-NW-SEC-004`.

### 1.2 Placement gate decision G1–G5

Placement gates follow [sdv-architecture-overview.md](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) §4 and [D7 domain derivation](../domains/07-zonal-gateways-and-hpc.md) §1. `ECU-NW-BGW` resolves to **G3 (`HPC` virtual partition)** with G4 health-supervision support and a strict G1 boundary.

| Gate | Criterion | Application to `ECU-NW-BGW` |
|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms *(illustrative)*, fail-safe actuator loop | **Boundary only.** No actuator algorithm or direct control path traverses the service bridge. |
| `G2` | Regional I/O, LIN/CAN FD rim, local power switching | Served by `ZCU-*`; BGW sees only service-level representations. |
| `G3` | Cross-zone fusion, service discovery, middleware arbitration | **Primary.** SOME/IP-SD and DDS discovery, allowlist and OEM mapping execute in an `HPC-CENTRAL` partition. |
| `G4` | Safety redundancy / variant portability | **Supporting.** Signed allowlist with LKG, endpoint health and service-absence flags; no ASIL-D timebase authority. |
| `G5` | Legacy certified black-box algorithm | **Boundary only.** Legacy services are exposed via allowlisted SOME/IP wrappers at `ECU-NW-CGW`. |

```mermaid
flowchart TD
  START["New service or middleware domain"]
  G1{"ASIL-D actuator loop under 20 ms"}
  G2{"Regional rim I-O"}
  G3{"Service discovery or cross middleware path"}
  G4{"Redundancy and variant portability"}
  G5{"Legacy certified black box"}
  EDGE["G1 keep on local safety island"]
  ZONE["G2 allocate to ZCU"]
  BGW["G3 arbitrate at ECU-NW-BGW HPC partition"]
  SEC["G5 wrap via secured CGW allowlist"]
  START --> G1
  G1 -->|"Yes"| EDGE
  G1 -->|"No"| G2
  G2 -->|"Yes"| ZONE
  G2 -->|"No"| G3
  G3 -->|"Yes"| G4
  G4 -->|"Yes or No"| BGW
  G3 -->|"No"| G5
  G5 -->|"Yes"| SEC
```

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation | Evidence / status |
|---|---|---|
| Host | `HPC-CENTRAL` hardened virtual partition (vECU), HSM-backed configuration | Catalogue §8; [D7 domain derivation](../domains/07-zonal-gateways-and-hpc.md) §8 |
| SoC class | HPC application processor partition with `ara::com` SOME/IP + DDS bindings, TLS/HSM crypto acceleration, hypervisor isolation from QM guests; host `HPC-CENTRAL` dual SoC + safety MCU class | AUTOSAR AP R24-11 Release Overview; [web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §2.2 *(illustrative partition)* |
| OS / stack | AUTOSAR AP R24-11 `ara::com` (SOME/IP, SOME/IP-SD, DDS protocols), DDS Security Integration TR, `ara::crypto`, StbM, IdsM, UCM/Dcm/Dem | AUTOSAR AP R24-11, accessed 2026-12-26 |
| Bus / PHY | 100/1000BASE-T1 service VLANs over `ECU-NW-SW`, TLS 1.3 on external/cross-domain bridges *(assumption)*, MACsec link protection via `ECU-NW-FW` | IEEE 802.3bw/bp; ISO/SAE 21434 TARA |
| Electrical / power | Shares `HPC-CENTRAL` 25–45 W active envelope *(illustrative)*; vECU partition allocation <= 3–6 W *(illustrative)*; <= 30 mA whole-vehicle parked target *(illustrative)* | `REQ-NW-ENV-001`, `REQ-NW-ENV-002`; *(illustrative)* |
| Thermal / memory | Partition CPU <= 25 %, ECC DDR budget <= 256 MB *(illustrative)*; inherits `HPC-CENTRAL` cold plate and FFI budget | `HWE-SDV-003`; *(illustrative)* |

### 1.4 Variant applicability

| Variant | Applicability of `ECU-NW-BGW` |
|---|---|
| `VAR-CEV-001` (battery electric) | SOME/IP-SD arbitration plus DDS participant bridge for `HPC-ADAS` fusion services; TLS bridge enabled; signed service allowlist. |
| `VAR-PSUV-001` (premium ICE / PHEV) | Full discovery arbitration; SOME/IP-only service plane for powertrain/body with optional DDS bridging for ADAS *(assumption)*. |
| `VAR-CVAN-001` (commercial van) | SOME/IP-SD arbitration only; SOME/IP ↔ DDS bridge disabled *(assumption)*; reduced service catalogue and fleet-service VLAN. |

All variants share one signed service-allowlist schema and one service-absence safe-state convention; variants select parameter sets at boot from the active A/B slot with last-known-good fallback (`REQ-BGW-CFG-001`).

---

## 2. Use Cases and Mandatory Requirement Catalogue

### 2.1 Use cases (`UC-BGW-*`)

| UC ID | Use case | Actors | Trigger | Main flow | Postcondition | Trace |
|---|---|---|---|---|---|---|
| `UC-BGW-001` | Secure boot and service allowlist activation | `ECU-BGW`, HSM, `HPC-CENTRAL` | Wake and rails stable | Verify signed service allowlist and DDS Security credentials → enable discovery VLANs → publish service-health baseline | Only authorised offers/participants admitted | `UC-NW-001`, `REQ-NW-SEC-004` |
| `UC-BGW-002` | SOME/IP-SD offer and subscription arbitration | Service server, `SWC-NW-BGW-SD`, client | `OfferService` / `SubscribeEvent` / eventgroup request | Allowlist lookup → service-instance and major/minor version check → TTL supervision → forward or reject + SEv | Unlisted or stale offers never propagated | `UC-NW-009`, `REQ-NW-IF-002` |
| `UC-BGW-003` | DDS participant discovery and QoS compatibility check | DDS participant, `SWC-NW-BGW-DDS` | Participant discovery / endpoint announcement | Domain/partition allowlist → DDS Security auth → QoS policy compatibility → publish valid participant set | Incompatible QoS or unauthenticated participant excluded | `REQ-NW-SEC-004`, `UC-NW-009` |
| `UC-BGW-004` | Allowlisted SOME/IP ↔ DDS service bridging | `SWC-NW-BGW-MAP`, AP services | Paired service-event / DDS topic publication | Allowlist pair check → big-endian/CDR payload transform → E2E boundary check → TLS/authenticated publish | Semantically valid mapped event with bounded latency | `REQ-NW-IF-002`, `REQ-NW-SEC-004` |
| `UC-BGW-005` | Endpoint liveness loss and service-absence handling | `SWC-NW-BGW-HEALTH`, `HPC-ADAS`, `HPC-COCKPIT` | SD TTL expiry / DDS liveliness loss / TLS auth failure | Debounce *(illustrative: 3 misses / 60 ms)* → quarantine endpoint → publish service-absence flag → StbM-timestamped SEv | Consumers degrade to safe absence; no stale service use | `UC-NW-009`, `REQ-NW-SF-004` |
| `UC-BGW-006` | Authenticated allowlist update and OTA staging | `HPC-CENTRAL`, `ECU-SY-UCM`, `SWC-NW-BGW-HEALTH` | Signed campaign manifest | `0x29` Authentication → stage inactive allowlist → CRC/signature verify → atomic activation or rollback | Signed service map active or LKG retained | `NFR-SDV-004`, `REQ-NW-CFG-001` |

### 2.2 Mandatory requirement types (30 rows)

All eight mandatory types from [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) §3 are covered. Every unsourced numeric value is marked *(illustrative)* or *(assumption)*.

#### 2.2.1 Functional requirements

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-BGW-FR-001` | `ECU-NW-BGW` shall validate SOME/IP-SD `OfferService`, `SubscribeEvent`, `SubscribeEventgroup` and `OfferService` TTL against a signed service allowlist with service-ID/instance and major/minor version matching. | AUTOSAR FO R24-11 SOME/IP-SD baseline | ASIL-B *(illustrative)* / P1 | `REQ-NW-IF-002`, `UC-NW-009` | `ITP-BGW-001` SD conformance + negative offers |
| `REQ-BGW-FR-002` | The gateway shall validate DDS participant discovery and endpoint announcements against a signed domain/participant allowlist and check QoS compatibility before exposing endpoints. | AUTOSAR AP R24-11 DDS Protocols; `REQ-NW-SEC-004` | ASIL-B *(illustrative)* / P1 | `REQ-NW-SEC-004`, AUTOSAR AP R24-11 DDS | `ITP-BGW-002` participant/QoS matrix |
| `REQ-BGW-FR-003` | Where variant configuration enables bridging, the gateway shall map only explicitly paired SOME/IP service-events and DDS topics with declared payload transformation, byte-order conversion and service-absence semantics. | No standard cross-protocol bridge service in R24-11 | ASIL-B *(assumption)* / P2 | [web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §2.4, §6 G6 | `ITP-BGW-002` paired publish/subscribe test |
| `REQ-BGW-FR-004` | The gateway shall publish service-health status (available / absent / quarantined) and forward StbM-timestamped security events to `ECU-NW-FW` IdsM. | Endpoint liveness and forensics | ASIL-B / SEC / P2 | `REQ-NW-SEC-004`, `REQ-NW-IF-004` | `ITP-BGW-002` health flag test |

#### 2.2.2 Performance and timing requirements

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-BGW-PERF-001` | SOME/IP-SD offer/subscribe arbitration shall add <= 5 ms *(illustrative)* processing delay and DDS participant discovery convergence shall complete <= 500 ms *(illustrative)* on the service VLAN. | Bounded service availability after wake | ASIL-B *(illustrative)* / P2 | `REQ-NW-PERF-003`, `REQ-NW-IF-002` | `STP-BGW-001` timestamped discovery bench |
| `REQ-BGW-PERF-002` | Where enabled, SOME/IP ↔ DDS bridge payload forwarding shall add <= 10 ms *(illustrative)* one-way latency without blocking class-A TSN windows. | QoS isolation from scheduled traffic | ASIL-B *(assumption)* / P2 | `REQ-NW-PERF-002`, `REQ-NW-SEC-004` | `STP-BGW-002` bridge latency HIL |
| `REQ-BGW-PERF-003` | Endpoint liveness debounce shall be 3 consecutive misses / 60 ms *(illustrative)* with service-absence propagation <= 20 ms *(illustrative)* after detection. | Fail-fast service absence | ASIL-B *(illustrative)* / P1 | `REQ-NW-PERF-003`, `REQ-NW-SF-004` | `STP-BGW-002` endpoint kill test |
| `REQ-BGW-PERF-004` | Signed service allowlist reload and QoS compatibility check shall complete <= 100 ms *(illustrative)* without disrupting already-established authorised sessions. | OTA continuity | ASIL-B *(illustrative)* / P2 | `REQ-NW-CFG-001`, `NFR-SDV-004` | `STP-BGW-002` reload HIL |

#### 2.2.3 Safety requirements (ISO 26262:2018)

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-BGW-SF-001` | No `ECU-NW-BGW` fault, missing service or bridge latency spike shall remove braking, steering, airbag, HV contactor or propulsion-inhibition paths; those remain on G1/G4 local islands. | Service layer is not a control path | ASIL-D *(illustrative)* / P1 | `REQ-NW-SF-001`, `SF-SDV-001` | FMEA/FTA + `ATP-BGW-003` |
| `REQ-BGW-SF-002` | On signed allowlist CRC mismatch, discovery cache corruption or service-instance ambiguity, discovery and bridging for affected endpoints shall be inhibited and safe service-absence published; last-known-good allowlist shall be loaded. | Fail-silent on config corruption | ASIL-D *(illustrative)* / P1 | `REQ-NW-SF-004`, `REQ-NW-CFG-003` | `UTP-BGW-001` CRC fault injection |
| `REQ-BGW-SF-003` | Service-health state and endpoint quarantine bitmap shall be dual-inverted with independent CRC and isolated from QM guest workloads by hypervisor partition and CPU/memory budgets. | Freedom from interference | ASIL-B(D) *(illustrative)* / P1 | `REQ-NW-SF-004`, `HWE-SDV-003` | `UTP-BGW-003` FFI stress + MC/DC |

#### 2.2.4 Security requirements (ISO/SAE 21434, UN R155/R156)

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-BGW-SEC-001` | All SOME/IP-SD offers, subscriptions and DDS participants shall be authenticated against a signed allowlist and HSM-backed credentials; unlisted or tampered endpoints shall be rejected and reported as SEv. | `REQ-NW-SEC-004`; UN R155 CSMS | SEC / P1 | `REQ-NW-SEC-004`, `SEC-NET-105` | `ITP-BGW-002` rogue endpoint test |
| `REQ-BGW-SEC-002` | Cross-domain bridged traffic shall use TLS 1.3 *(assumption)* and/or DDS Security authentication/encryption per TARA; MACsec protects the underlying link via `ECU-NW-FW`. | Do not assume implicit transport security | SEC / P1 | `REQ-NW-SEC-002`, AUTOSAR AP R24-11 DDS Security TR | TLS/DDS Security capture |
| `REQ-BGW-SEC-003` | Allowlist and QoS-profile writes shall require UDS `0x29` Authentication (with `0x27` only for legacy workshop compatibility) and CSMS change control; discovery-flood bursts shall be rate-limited *(illustrative: 100 offers/s, burst 20)*. | Prevent unauthorised service injection and flooding | SEC / P1 | `REQ-NW-SEC-003`, `REQ-NW-SEC-004` | `STP-BGW-002` auth bypass + flood |
| `REQ-BGW-SEC-004` | QoS mismatch, authentication failure and stale SD offers shall generate StbM-timestamped QSEv to `ECU-NW-FW` IdsM without fabricating target-ECU DTCs. | Forensic traceability | SEC / P2 | `REQ-NW-SEC-004`, `REQ-NW-DIAG-003` | `ITP-BGW-002` QSEv assertion |

#### 2.2.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-BGW-DIAG-001` | `ECU-NW-BGW` shall report only its own Dem DFCs — `BGW_SD_ALLOWLIST_CRC`, `BGW_DDS_AUTH_FAIL`, `BGW_QOS_MISMATCH`, `BGW_ENDPOINT_TIMEOUT`, `BGW_BRIDGE_LATENCY`, `BGW_LKG_ALLOWLIST_ACTIVE` — via `0x19` through `ECU-NW-DIAG`/`ECU-NW-CGW`. | Proxy paths never fabricate target DTCs | ASIL-B *(illustrative)* / P1 | `REQ-NW-DIAG-003`, `SF-SDV-003` | `STP-BGW-003` DFC sweep |
| `REQ-BGW-DIAG-002` | The gateway shall support `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31`, `0x3E` and DID/RID readouts for active service-allowlist version, endpoint table, bridge counters and DDS participant count *(numbers at variant freeze)*. | Field diagnosability | ASIL-B *(illustrative)* / P2 | `REQ-NW-DIAG-002` | `STP-BGW-003` UDS sweep |
| `REQ-BGW-DIAG-003` | During OTA campaign staging the gateway shall suspend affected service offers via `0x28`, stage an inactive signed allowlist, and restore communication within <= 5 s *(illustrative)* on abort or timeout. | UN R156 safe update | ASIL-B *(illustrative)* / P1 | `REQ-NW-DIAG-004`, `NFR-SDV-004` | OTA abort/rollback test |
| `REQ-BGW-DIAG-004` | Service-absence diagnostics shall be logged as BGW DFCs and consumer-side missing-service DTCs only; no false remote-endpoint DTC shall be generated by bridging. | Fault attribution discipline | ASIL-B *(illustrative)* / P2 | `REQ-NW-DIAG-003` | `STP-BGW-003` endpoint disconnect |

#### 2.2.6 Configuration and variant requirements

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-BGW-CFG-001` | `ECU-NW-BGW` shall select one signed service allowlist for `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` at boot from the active A/B slot with last-known-good fallback. | Variant portability | ASIL-B *(illustrative)* / P1 | `REQ-NW-CFG-001`, `DOM-SDV-003` | `ATP-BGW-001` variant matrix |
| `REQ-BGW-CFG-002` | SOME/IP-SD TTL, offer rate limits, DDS domain/partition map, QoS compatibility policy and explicit SOME/IP ↔ DDS topic-pair table shall be signed configuration and variant-gated. | No standard bridge implies explicit OEM mapping | ASIL-B *(illustrative)* / P1 | [web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §2.4, §6 G6 | Signed config diff + `ITP-BGW-002` |
| `REQ-BGW-CFG-003` | Bridge activation shall be disabled by default in `VAR-CVAN-001` and enabled only after QoS, latency and security-conformance sign-off for `VAR-CEV-001`/`VAR-PSUV-001` *(assumption)*. | Risk-controlled middleware boundary | SEC / P2 | `REQ-BGW-CFG-002` | Build-matrix review |

#### 2.2.7 Interface requirements

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-BGW-IF-001` | SOME/IP and SOME/IP-SD wire serialisation shall be big-endian with OfferService/SubscribeEvent/eventgroup handling per AUTOSAR FO R24-11 SOME/IP-SD; service discovery coexists with, but is not identical to, DDS Service Discovery. | Standard boundary accuracy | ASIL-B *(illustrative)* / P1 | `REQ-NW-IF-002`, AUTOSAR FO R24-11 SOME/IP-SD | SD wire conformance |
| `REQ-BGW-IF-002` | DDS participants shall expose domain/partition, Topic, QoS policy set and DDS Security identity; AUTOSAR AP R24-11 DDS protocols and DDS Service Discovery Protocol are separate specifications. | Avoid assuming one unified discovery protocol | ASIL-B *(illustrative)* / P1 | AUTOSAR AP R24-11 DDS Protocols; FO R24-11 DDS-SD | DDS participant conformance |
| `REQ-BGW-IF-003` | Bridged payloads shall convert SOME/IP big-endian serialized events to DDS CDR/XTypes representation (and reverse) with explicit DataID/E2E termination and recomputation where safety-related. | Byte-layout changes invalidate E2E | ASIL-B *(assumption)* / P1 | `REQ-NW-IF-003`, AUTOSAR E2E | `UTP-BGW-002` CRC/layout test |
| `REQ-BGW-IF-004` | BGW shall consume `StbM` sync status and publish service-health flags and `SEv` to `ECU-NW-FW` IdsM over the IDS protocol. | Time-correlated forensics | SEC / P2 | `REQ-NW-IF-004`, `REQ-NW-SEC-004` | `ITP-BGW-002` sync-status injection |

#### 2.2.8 Environmental, EMC, thermal and power requirements

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-BGW-ENV-001` | Host `HPC-CENTRAL` hardware shall meet UN R10 EMC, ISO 16750 electrical/environmental loads and LV 124 qualification *(variant-specific test plan pending)*. | Regulatory baseline | ASIL-D *(supporting, illustrative)* / P1 | `REQ-NW-ENV-003` | `STP-BGW-003` EMC/LV 124 |
| `REQ-BGW-ENV-002` | Partition CPU and memory budgets shall stay within `HPC-CENTRAL` worst-case ambient thermal envelope *(illustrative)*; QM guest starvation shall not delay service-health flags. | FFI and thermal protection | ASIL-B(D) *(illustrative)* / P1 | `REQ-NW-ENV-004`, `HWE-SDV-003` | `STP-BGW-003` thermal + stress |
| `REQ-BGW-ENV-003` | Whole-vehicle parked quiescent <= 30 mA *(illustrative)* with TC10 sleep; cold-crank from 6 V *(illustrative)* shall not corrupt signed service allowlist. | Standby and transient robustness | QM / P2 | `REQ-NW-ENV-002`, `REQ-NW-ENV-004` | `STP-BGW-003` power cycling |

### 2.3 Hardware / Partition Architecture (HWE)

```mermaid
flowchart LR
  subgraph HOST["HPC-CENTRAL hardened partition"]
    VCPU["Pinned real-time vCPU and ECC DDR quota"]
    HSM["HSM signed allowlist and credential store"]
    CRYP["TLS 1.3 and DDS Security crypto acceleration"]
    XRDC["Hypervisor IOMMU and DMA isolation"]
    STB["StbM sync status"]
  end
  subgraph SWC["ECU-NW-BGW vECU"]
    SD["SWC-NW-BGW-SD"]
    DDS["SWC-NW-BGW-DDS"]
    MAP["SWC-NW-BGW-MAP"]
    HLT["SWC-NW-BGW-HEALTH"]
  end
  subgraph NET["External network"]
    FW["ECU-NW-FW MACsec and ACL"]
    SW["ECU-NW-SW TSN switch"]
    SAFE["ECU-SY-SAFE independent safety gate"]
  end
  VCPU --> SD
  VCPU --> DDS
  VCPU --> MAP
  VCPU --> HLT
  HSM --> SD
  HSM --> DDS
  HSM --> HLT
  CRYP --> MAP
  CRYP --> DDS
  XRDC --> VCPU
  STB --> HLT
  SD --> FW
  DDS --> FW
  MAP --> FW
  HLT --> FW
  FW --> SW
  HLT -->|"Service absence flags only"| SAFE
```

Traces `HWE-NW-001`, `REQ-BGW-SF-003`, `HWE-SDV-003`.

---

## 3. V-Model Chain with Paired ATP / STP / ITP / UTP

`**Status**: Approved`. Level labels follow [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §1.1; IDs follow the `spec-kit-v-model` v0.7.2 schema (`REQ`, `ATP`, `SYS`, `STP`, `HAZ`, `ARCH`, `ITP`, `MOD`, `UTP`). No `Implements`-directive guard bypass is used.

| Level | Development ID | Artefact / design statement | Paired test ID | Test level and verification focus | Trace to requirements / canonical IDs | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-BGW-001` | G3 HPC partition, SOME/IP-SD vs DDS discovery boundary, variants `VAR-CEV-001`/`VAR-PSUV-001`/`VAR-CVAN-001` | `ATP-BGW-001` | Acceptance: service catalogue and variant BOM review | `REQ-BGW-CFG-001`, `REQ-BGW-CFG-003`, `DOM-NW-001`, `ECU-NW-BGW` | **Approved** |
| `SYS.1` | `SYS1-BGW-001` | Use cases `UC-BGW-001`..`006`, service-availability and security goals | `ATP-BGW-002` | Acceptance: vehicle HIL service-discovery scenarios | `REQ-BGW-FR-001`..`004`, `REQ-BGW-PERF-001`..`004`, `UC-NW-009` | **Approved** |
| `SYS.1` / HARA | `HAZ-BGW-001` | HARA for allowlist corruption, stale service use, bridge latency; TARA for rogue offers/participants; ASIL/SEC *(illustrative)* | `ATP-BGW-003` | Acceptance: HARA/FTA/FMEA + TARA sign-off and safety-goal coverage | `REQ-BGW-SF-001`..`003`, `REQ-BGW-SEC-001`..`004`, `SF-SDV-001` | **Approved** |
| `SYS.2` | `SYS2-BGW-001` | Allocation to `ECU-NW-BGW` SWCs, service-absence semantics, endpoint health, FFI budget | `STP-BGW-001` | System test: discovery convergence, liveness, absence propagation | `REQ-BGW-SF-001`..`003`, `REQ-BGW-PERF-001`..`003`, `SYS2-NW-001` | **Approved** |
| `SYS.2` | `SYS2-BGW-002` | SOME/IP ↔ DDS mapping boundary, TLS/DDS Security, QoS compatibility, StbM-timestamped SEv | `STP-BGW-002` | System test: bridge latency, QoS rejection, auth bypass, flood | `REQ-BGW-SEC-001`..`004`, `REQ-BGW-PERF-002`, `REQ-BGW-IF-003` | **Approved** |
| `HWE` | `HWE-BGW-001` | HPC partition CPU/memory/IOMMU quota, HSM, crypto acceleration, thermal/power | `STP-BGW-003` | Hardware/system test: EMC/ISO 16750/LV 124, thermal, UDS sweep, power cycle | `REQ-BGW-ENV-001`..`003`, `REQ-BGW-DIAG-001`..`004`, `HWE-NW-001` | **Approved** |
| `SWE.1` | `SWE1-BGW-001` | Software requirements and SSR: offer allowlist, DDS QoS check, E2E recompute, `0x29` auth, absence flags | `STP-BGW-004` | System test of SSR, DFC/DID and StbM-timestamped QSEv with fault injection | `REQ-BGW-IF-001`..`004`, `REQ-BGW-DIAG-001`..`004`, `SWE1-NW-001` | **Approved** |
| `SWE.2` | `ARCH-BGW-001` (`SWE2-BGW-001`) | AUTOSAR AP architecture: four SWCs, `ara::com` SOME/IP + DDS bindings, crypto, StbM, IdsM, UCM | `ITP-BGW-001` | Integration test: SD offer/subscribe conformance and allowlist enforcement | `REQ-BGW-FR-001`, `REQ-BGW-IF-001`..`002`, `ARCH-NW-001` | **Approved** |
| `SWE.2` | `SWE2-BGW-002` | DDS participant validation, OEM topic-pair bridge, endpoint-health / quarantine partitioning | `ITP-BGW-002` | Integration test: QoS matrix, payload/E2E transform, QSEv, liveness loss | `REQ-BGW-FR-002`..`004`, `REQ-BGW-SEC-001`..`004`, `REQ-BGW-IF-003` | **Approved** |
| `SWE.3` | `MOD-BGW-001` (`SWE3-BGW-001`) | Module design: dual-inverted allowlist CRC, bounded SD cache, atomic activation, safe absence state | `UTP-BGW-001` | Unit test: CRC fail-closed, LKG fallback, TTL expiry, version mismatch | `REQ-BGW-SF-002`, `REQ-BGW-CFG-001`, `MOD-NW-001` | **Approved** |
| `SWE.3` | `MOD-BGW-002` (`SWE3-BGW-002`) | Module design: DDS QoS comparator, CDR/big-endian transformer, E2E recompute, token bucket | `UTP-BGW-002` | Unit test: QoS incompatibility, byte-order/E2E CRC, flood limiting | `REQ-BGW-FR-003`, `REQ-BGW-IF-003`, `REQ-BGW-SEC-003` | **Approved** |
| `SWE.4` | `SWE4-BGW-001` | Code-level design: static endpoint tables, MISRA C:2025 / CERT C guards, no dynamic memory in health path | `UTP-BGW-003` | Unit test + static analysis: MC/DC on safety guards, bounds, no UB | `REQ-BGW-SF-001`..`003`, SWE.4 rules of the standard | **Approved** |

Paired chain summary: `DOM/SYS.1 -> ATP`, `SYS.2/HWE/SWE.1 -> STP`, `SWE.2 -> ITP`, `SWE.3/SWE.4 -> UTP`.

**Implements directives:** `SWE1-BGW-001` **Implements**: `SYS2-BGW-001`, `SYS2-BGW-002`; `ARCH-BGW-001` **Implements**: `SWE1-BGW-001`; `MOD-BGW-001` **Implements**: `ARCH-BGW-001`; `SWE4-BGW-001` **Implements**: `MOD-BGW-001`, `MOD-BGW-002`. **Status**: Approved *(pending OEM service-catalogue, TARA and QoS-conformance sign-off)*.

```mermaid
flowchart LR
  subgraph AP["AUTOSAR Adaptive Platform HPC-CENTRAL"]
    SD["SWC-NW-BGW-SD SOME-IP-SD arbitration"]
    DDS["SWC-NW-BGW-DDS participant and QoS"]
    MAP["SWC-NW-BGW-MAP OEM topic bridge"]
    HLT["SWC-NW-BGW-HEALTH liveness and SEv"]
    ACOM["ara-com SOME-IP and DDS bindings"]
    CRY["ara-crypto TLS and DDS Security"]
    STB["StbM"]
    IDSM["IdsM QSEv reporter"]
    UCM["UCM signed allowlist campaign"]
  end
  ACOM --> SD
  ACOM --> DDS
  ACOM --> MAP
  SD --> HLT
  DDS --> HLT
  MAP --> HLT
  CRY --> DDS
  CRY --> MAP
  STB --> HLT
  UCM --> HLT
  HLT --> IDSM
  SD -->|"Validated offers and subscriptions"| ACOM
  DDS -->|"Validated participants"| ACOM
  MAP -->|"Paired service events and DDS topics"| ACOM
```

Traces `ARCH-BGW-001`, `REQ-BGW-FR-001`..`003`, `REQ-BGW-IF-001`..`002`.

---

## 4. Per-SWC Design

### 4.1 `SWC-NW-BGW-SD` — SOME/IP-SD Arbitration & Offer Allowlist

**Role:** Validates SOME/IP-SD `OfferService`, `SubscribeEvent`, `SubscribeEventgroup` and TTL entries against a signed service allowlist with service-ID/instance and major/minor version matching. **Safety/security:** ASIL-B / SEC. **Status**: Approved · `**Implements**: REQ-BGW-FR-001, REQ-BGW-SF-002, REQ-BGW-IF-001, REQ-BGW-SEC-001`.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Discovery | UDP SOME/IP-SD OfferService / SubscribeEvent / eventgroup entries | Authorised SD entries, TTL tracking table | Big-endian per AUTOSAR FO R24-11 SOME/IP-SD |
| Config | Signed service allowlist, variant service catalogue | Service-instance / version decision | HSM CRC + signature; dual-inverted cache |
| Status | TTL expiry, duplicate-instance conflict, offer flood | Validated offer set, SEv, `Dem` DFC | Bounded cache <= 1024 entries *(illustrative)* |

**Scheduling:** `Runnable_SdRx` event-driven on SD datagram; `Runnable_SdTtlSweep` 100 ms *(illustrative)*; WCET <= 0.5 ms per burst *(illustrative)*.

```mermaid
flowchart TD
  subgraph IN["Discovery inputs"]
    SD["SOME-IP-SD OfferService and SubscribeEvent"]
    ALLOW["Signed service allowlist and version map"]
    TTL["SD TTL and cache state"]
  end
  subgraph CORE["SWC-NW-BGW-SD"]
    CRC["Allowlist CRC and signature check"]
    MATCH["Service ID instance major minor match"]
    DUP["Duplicate instance and TTL check"]
    RATE["Offer rate limiter"]
    DECAdmit["Admit or reject decision"]
    SEV["SEv and Dem report"]
  end
  subgraph OUT["Outputs"]
    FWD["Forward authorised SD entry"]
    DROP["Drop unlisted stale or duplicate offer"]
  end
  SD --> CRC
  ALLOW --> CRC
  CRC --> MATCH
  TTL --> DUP
  MATCH --> DUP
  DUP --> RATE
  RATE --> DECAdmit
  DECAdmit -->|"Admit"| FWD
  DECAdmit -->|"Reject"| DROP
  DECAdmit --> SEV
  CRC -->|"CRC invalid"| DROP
```

```mermaid
flowchart TD
  START["SOME-IP-SD entry received"]
  CRC{"Signed allowlist CRC valid"}
  ID{"Service ID instance and version allowed"}
  TTL{"TTL valid and no conflicting instance"}
  RATE{"Offer burst within token budget"}
  ADMIT["Cache and forward authorised entry"]
  LKG["Load last-known-good allowlist"]
  REJECT["Drop entry emit SEv BGW_UNLISTED_OFFER"]
  START --> CRC
  CRC -->|"No"| LKG
  LKG -->|"Valid"| ID
  LKG -->|"Invalid"| REJECT
  CRC -->|"Yes"| ID
  ID -->|"No"| REJECT
  ID -->|"Yes"| TTL
  TTL -->|"No"| REJECT
  TTL -->|"Yes"| RATE
  RATE -->|"No"| REJECT
  RATE -->|"Yes"| ADMIT
```

```mermaid
sequenceDiagram
  participant SRV as "Authorised SOME-IP service server"
  participant SD as "SWC-NW-BGW-SD"
  participant ALL as "HSM signed allowlist"
  participant CLT as "Service client HPC-COCKPIT"
  participant IDSM as "ECU-NW-FW IdsM"
  ALL->>SD: "Verified service allowlist with TTL policy"
  SRV->>SD: "OfferService service ID instance version"
  SD->>SD: "Allowlist instance and version match"
  SD->>CLT: "Forward authorised OfferService"
  CLT->>SD: "SubscribeEventgroup"
  SD->>SRV: "Forward authorised SubscribeEventgroup"
  Note over SD,IDSM: "Fault injection: unlisted service ID offer"
  SRV->>SD: "OfferService unlisted ID"
  SD--xCLT: "Drop offer"
  SD->>IDSM: "SEv BGW_UNLISTED_OFFER with service ID context"
```

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> ARBITRATING: "Signed allowlist verified"
  INIT --> LKG_ACTIVE: "Allowlist CRC mismatch"
  LKG_ACTIVE --> ARBITRATING: "LKG verified and loaded"
  LKG_ACTIVE --> INHIBITED: "No valid allowlist"
  ARBITRATING --> SUBSCRIBED: "Authorised offer and subscribe active"
  SUBSCRIBED --> ARBITRATING: "TTL renewed"
  ARBITRATING --> QUARANTINED: "Unlisted offer or rate violation"
  QUARANTINED --> ARBITRATING: "Endpoint requalified"
  INHIBITED --> INIT: "Recovery and reinit"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| Allowlist CRC / signature mismatch | Boot + 100 ms CRC *(illustrative)* | Load LKG; else inhibit discovery | `BGW_SD_ALLOWLIST_CRC`, `BGW_LKG_ALLOWLIST_ACTIVE` |
| Unlisted service ID or version conflict | Allowlist + version match | Drop offer, SEv/QSEv | `BGW_UNLISTED_OFFER` SEv |
| SD offer flood | Token bucket *(illustrative: 100 offers/s, burst 20)* | Rate-limit source, emit QSEv | `BGW_SD_FLOOD` |
| TTL expiry without refresh | 100 ms TTL sweep | Withdraw offer, publish service absence | `BGW_ENDPOINT_TIMEOUT` |

---

### 4.2 `SWC-NW-BGW-DDS` — DDS Participant Discovery & QoS Compatibility

**Role:** Validates DDS participant discovery and endpoint announcements against a signed domain/participant allowlist, DDS Security credentials and QoS compatibility rules (reliability, durability, liveliness, deadline, history) before exposing endpoints. **Safety/security:** ASIL-B / SEC. **Status**: Approved · `**Implements**: REQ-BGW-FR-002, REQ-BGW-SEC-001, REQ-BGW-SEC-002, REQ-BGW-IF-002`.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Discovery | DDS participant / endpoint discovery messages, domain ID, partition, Topic, QoS set | Validated participant/endpoint set | AUTOSAR AP R24-11 DDS Protocols; DDS Security |
| Credentials | Identity certificate / permissions from HSM, TLS/DDS Security session | Authentication verdict | `ara::crypto` + DDS Security Integration TR |
| Status | QoS mismatch, identity failure, liveliness loss | Service-absence flag, SEv, `Dem` DFC | StbM-timestamped QSEv |

**Scheduling:** `Runnable_DdsDiscovery` event-driven; `Runnable_DdsLiveliness` 50 ms *(illustrative)*; bounded participant cache <= 512 *(illustrative)*.

```mermaid
flowchart LR
  subgraph IN["DDS discovery inputs"]
    PART["DDS participant and endpoint announcements"]
    ALLOW["Signed domain partition and Topic allowlist"]
    CRED["DDS Security identity and permissions"]
  end
  subgraph CORE["SWC-NW-BGW-DDS"]
    AUTH["Identity and permissions verification"]
    QOS["QoS compatibility comparator"]
    LIVE["Liveliness and lease monitor"]
    PUB["Validated participant publisher"]
    SEV["QSEv and Dem reporting"]
  end
  subgraph OUT["Outputs"]
    CLIENTS["HPC-ADAS and HPC-COCKPIT DDS domain"]
    HLT["SWC-NW-BGW-HEALTH"]
  end
  PART --> AUTH
  ALLOW --> AUTH
  CRED --> AUTH
  AUTH --> QOS
  QOS --> LIVE
  LIVE --> PUB
  PUB --> CLIENTS
  AUTH --> SEV
  QOS --> SEV
  LIVE --> SEV
  LIVE --> HLT
```

```mermaid
flowchart TD
  START["DDS participant or endpoint discovered"]
  ALLOW{"Domain partition Topic in signed allowlist"}
  AUTH{"DDS Security identity and permissions valid"}
  QOS{"Publisher subscriber QoS compatible"}
  LIVE{"Liveliness lease active"}
  PUB["Expose endpoint to authorised DDS clients"]
  REJECT["Quarantine participant and emit QSEv BGW_DDS_AUTH_FAIL or BGW_QOS_MISMATCH"]
  ABSENT["Publish service absence and withdraw endpoint"]
  START --> ALLOW
  ALLOW -->|"No"| REJECT
  ALLOW -->|"Yes"| AUTH
  AUTH -->|"No"| REJECT
  AUTH -->|"Yes"| QOS
  QOS -->|"No"| REJECT
  QOS -->|"Yes"| LIVE
  LIVE -->|"Yes"| PUB
  LIVE -->|"No"| ABSENT
```

```mermaid
sequenceDiagram
  participant P as "DDS participant HPC-ADAS"
  participant DDS as "SWC-NW-BGW-DDS"
  participant SEC as "ara-crypto and DDS Security"
  participant C as "DDS client HPC-COCKPIT"
  participant IDSM as "ECU-NW-FW IdsM"
  P->>DDS: "Participant discovery with QoS and identity token"
  DDS->>SEC: "Verify identity and permissions"
  SEC-->>DDS: "Authenticated"
  DDS->>DDS: "Compare reliability durability deadline and liveliness QoS"
  DDS->>C: "Expose compatible endpoint"
  Note over DDS,IDSM: "Fault injection: incompatible deadline QoS"
  P->>DDS: "Participant discovery with incompatible QoS"
  DDS--xC: "Withhold endpoint and publish absence"
  DDS->>IDSM: "SEv BGW_QOS_MISMATCH with StbM timestamp"
```

```mermaid
stateDiagram-v2
  [*] --> DISCOVERING
  DISCOVERING --> AUTHENTICATING: "Participant in allowlist"
  DISCOVERING --> REJECTED: "Unlisted domain or Topic"
  AUTHENTICATING --> QOS_CHECK: "DDS Security identity valid"
  AUTHENTICATING --> REJECTED: "Identity or permissions invalid"
  QOS_CHECK --> ACTIVE: "QoS compatible and liveliness OK"
  QOS_CHECK --> REJECTED: "QoS mismatch"
  ACTIVE --> LEASE_EXPIRED: "Liveliness lease not renewed"
  LEASE_EXPIRED --> DISCOVERING: "Participant rediscovered"
  REJECTED --> DISCOVERING: "Quarantine expired and credentials updated"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| DDS Security authentication failure | Identity/permissions verification | Quarantine participant, publish absence | `BGW_DDS_AUTH_FAIL` + QSEv |
| QoS incompatibility | Reliability/durability/deadline comparator | Withhold endpoint; no silent QoS downgrade | `BGW_QOS_MISMATCH` + QSEv |
| Liveliness lease expiry | Lease monitor 50 ms *(illustrative)* | Withdraw endpoint, publish absence | `BGW_ENDPOINT_TIMEOUT` |

---

### 4.3 `SWC-NW-BGW-MAP` — OEM SOME/IP ↔ DDS Service Mapping Bridge

**Role:** Explicitly allowlisted, typed payload mapping between SOME/IP service-events (big-endian serialized) and DDS topics (CDR/XTypes) for variants that require cross-middleware interoperability. **Standard caveat:** no AUTOSAR R24-11 standard cross-protocol bridge service exists; this SWC is an OEM/Tier-1 integration *(assumption)* with full conformance, latency, QoS-mapping and security verification. **Safety/security:** ASIL-B *(assumption)* / TLS + E2E. **Status**: Approved · `**Implements**: REQ-BGW-FR-003, REQ-BGW-PERF-002, REQ-BGW-IF-003, REQ-BGW-SEC-002`.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| SOME/IP → DDS | SOME/IP serialized event, paired Topic/QoS profile | DDS CDR/XTypes sample | Big-endian → CDR; E2E CRC/DataID terminated and recomputed |
| DDS → SOME/IP | DDS sample, paired service-ID/eventgroup | SOME/IP serialized event | CDR → big-endian; E2E recomputed, SecOC boundary where classified |
| Transport | TLS 1.3 *(assumption)* / DDS Security session | Authenticated publish | HSM-backed key material |
| Fault | Conversion bounds failure, E2E mismatch, latency overrun | Drop sample, publish service absence | `Dem` DFC + QSEv |

**Scheduling:** `Runnable_MapEvent` event-driven, WCET <= 0.5 ms per mapped sample *(illustrative)*, one-way latency <= 10 ms *(illustrative)*.

```mermaid
flowchart TD
  subgraph IN["Paired endpoints"]
    SI["SOME-IP serialized event"]
    DD["DDS CDR sample"]
    TBL["Signed topic pair and QoS map"]
  end
  subgraph CORE["SWC-NW-BGW-MAP"]
    AUTH["TLS and DDS Security session check"]
    PAIR["Explicit service-to-topic pair lookup"]
    XLAT["Big-endian and CDR payload transform"]
    E2E["E2E CRC DataID termination and recompute"]
    LAT["Bounds and latency budget guard"]
    SEV["Drop and Dem QSEv"]
  end
  subgraph OUT["Outputs"]
    DDOUT["DDS sample publish"]
    SIOUT["SOME-IP event publish"]
  end
  SI --> AUTH
  DD --> AUTH
  TBL --> PAIR
  AUTH --> PAIR
  PAIR --> XLAT
  XLAT --> E2E
  E2E --> LAT
  LAT -->|"Valid"| DDOUT
  LAT -->|"Valid"| SIOUT
  LAT -->|"Bounds or E2E or latency fault"| SEV
  PAIR -->|"No signed pair"| SEV
```

```mermaid
flowchart TD
  START["Bridged sample received"]
  SEC{"TLS or DDS Security authenticated"}
  PAIR{"Explicit signed service topic pair exists"}
  QOS{"Target QoS profile compatible"}
  BOUND{"Payload length and schema within bounds"}
  E2E{"Source E2E CRC DataID valid"}
  XMIT["Transform byte order recompute E2E and publish"]
  DROP["Drop sample publish service absence emit QSEv"]
  START --> SEC
  SEC -->|"No"| DROP
  SEC -->|"Yes"| PAIR
  PAIR -->|"No"| DROP
  PAIR -->|"Yes"| QOS
  QOS -->|"No"| DROP
  QOS -->|"Yes"| BOUND
  BOUND -->|"No"| DROP
  BOUND -->|"Yes"| E2E
  E2E -->|"No"| DROP
  E2E -->|"Yes"| XMIT
```

```mermaid
sequenceDiagram
  participant CP as "ECU-NW-CGW SOME-IP publisher"
  participant MAP as "SWC-NW-BGW-MAP"
  participant TBL as "Signed topic pair table"
  participant DDS as "HPC-ADAS DDS subscriber"
  participant DEM as "Dem and IdsM"
  TBL->>MAP: "Authorised SOME-IP event to DDS Topic pair"
  CP->>MAP: "SOME-IP big-endian event with E2E"
  MAP->>MAP: "Verify TLS E2E schema and bounds"
  MAP->>MAP: "Transform to CDR and recompute E2E CRC"
  MAP->>DDS: "Publish DDS sample within latency budget"
  Note over MAP,DEM: "Fault injection: payload length exceeds schema bound"
  CP->>MAP: "Malformed oversized event"
  MAP--xDDS: "Drop sample"
  MAP->>DEM: "Report BGW_BRIDGE_LATENCY or schema QSEv"
```

```mermaid
stateDiagram-v2
  [*] --> BRIDGE_DISABLED
  BRIDGE_DISABLED --> ACTIVE: "Variant enables bridge and signed pairs verified"
  ACTIVE --> MAPPING: "Authorised sample in flight"
  MAPPING --> ACTIVE: "Transform and E2E recompute complete"
  ACTIVE --> QUARANTINED: "Auth schema bounds or E2E failure"
  QUARANTINED --> ACTIVE: "Endpoint requalified and counters cleared"
  ACTIVE --> BRIDGE_DISABLED: "0x28 CommunicationControl or OTA staging"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| No signed service/topic pair | Pair-table lookup | Drop sample; publish service absence | `BGW_UNMAPPED_SAMPLE` QSEv |
| Schema bounds / byte-order mismatch | Bounds check + conformance test | Drop sample; do not forward corrupt payload | `BGW_BRIDGE_SCHEMA` |
| Source E2E CRC/DataID failure | E2E Transformer | Drop sample; recompute only after valid transform | `BGW_BRIDGE_E2E` |
| Bridge latency overrun | One-way timestamp budget <= 10 ms *(illustrative)* | Shed QM bridge samples; never block class-A | `BGW_BRIDGE_LATENCY` |

---

### 4.4 `SWC-NW-BGW-HEALTH` — Endpoint Liveness, Auth & Security Event Reporting

**Role:** Supervises SOME/IP-SD TTL, DDS liveliness and TLS session health; enforces `0x29` Authentication for allowlist and QoS writes; manages staged signed allowlist updates; emits StbM-timestamped SEv/QSEv to `ECU-NW-FW` IdsM and publishes service-health flags. **Safety/security:** ASIL-B / SEC. **Status**: Approved · `**Implements**: REQ-BGW-FR-004, REQ-BGW-SEC-003, REQ-BGW-DIAG-001, REQ-BGW-CFG-001`.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Health | SD TTL, DDS liveliness, TLS session state, `StbM` sync status | Service-health state (available / absent / quarantined), absence flags | Dual-inverted CRC state |
| Auth | Dcm `0x29` Authentication result, signed UCM campaign | Allow-list activation / rollback | `0x27` legacy only; HSM signature verify |
| Reporting | SEv from SD/DDS/Map SWCs | StbM-timestamped QSEv to IdsM, own Dem DFCs | IDS protocol; no fabricated target DTCs |

**Scheduling:** `Runnable_HealthSweep` 20 ms *(illustrative)*; `Runnable_AllowlistStage` event-driven on UCM; 3-miss / 60 ms debounce *(illustrative)*.

```mermaid
flowchart TD
  subgraph IN["Health and authority inputs"]
    SDH["SOME-IP-SD TTL events"]
    DDSH["DDS liveliness events"]
    TLS["TLS and DDS Security session state"]
    UCM["Signed UCM allowlist campaign and 0x29 auth"]
    STB["StbM sync status"]
  end
  subgraph CORE["SWC-NW-BGW-HEALTH"]
    DEB["3 miss 60 ms debounce"]
    STATE["Dual-inverted service-health state"]
    ACT["Atomic inactive to active allowlist switch"]
    SEV["StbM stamped SEv to QSEv"]
    DEM["Own Dem DFC reporting"]
  end
  subgraph OUT["Outputs"]
    FLAG["Service absence and quarantine flags"]
    IDSM["ECU-NW-FW IdsM"]
    DCM["Dcm 0x19 0x22 0x29 0x2E"]
  end
  SDH --> DEB
  DDSH --> DEB
  TLS --> DEB
  DEB --> STATE
  UCM --> ACT
  ACT --> STATE
  STATE --> FLAG
  STATE --> DEM
  DEM --> DCM
  STB --> SEV
  STATE --> SEV
  SEV --> IDSM
```

```mermaid
flowchart TD
  START["Health event or allowlist update"]
  CRC{"Signed allowlist CRC and 0x29 auth valid"}
  DEB{"3 consecutive misses or auth failure"}
  ABSENT["Quarantine endpoint publish service absence"]
  STAGE["Stage inactive allowlist and verify at epoch"]
  LKG["Rollback last-known-good allowlist"]
  OK["Requalify endpoint publish available"]
  START --> CRC
  CRC -->|"No"| LKG
  CRC -->|"Yes"| DEB
  DEB -->|"Yes"| ABSENT
  DEB -->|"No"| STAGE
  STAGE -->|"Verified"| OK
  STAGE -->|"Failed"| LKG
  ABSENT -->|"Liveness and auth restored"| OK
  LKG --> ABSENT
```

```mermaid
sequenceDiagram
  participant UCM as "ECU-SY-UCM and Dcm 0x29"
  participant HLT as "SWC-NW-BGW-HEALTH"
  participant SD as "SWC-NW-BGW-SD"
  participant DDS as "SWC-NW-BGW-DDS"
  participant IDSM as "ECU-NW-FW IdsM"
  UCM->>HLT: "0x29 Authentication and staged signed allowlist"
  HLT->>HLT: "Verify HSM signature and dual CRC"
  HLT->>SD: "Atomically activate at service epoch"
  HLT->>DDS: "Activate DDS domain and QoS map"
  Note over SD,DDS: "Fault injection: endpoint liveness loss"
  SD->>HLT: "3 TTL misses"
  DDS->>HLT: "Liveliness lease expired"
  HLT->>HLT: "Quarantine endpoint publish service absence"
  HLT->>IDSM: "StbM stamped QSEv BGW_ENDPOINT_TIMEOUT"
```

```mermaid
stateDiagram-v2
  [*] --> BOOT_VERIFY
  BOOT_VERIFY --> AVAILABLE: "Signed allowlist CRC OK"
  BOOT_VERIFY --> LKG_ACTIVE: "CRC mismatch load LKG"
  LKG_ACTIVE --> AVAILABLE: "Signed replacement verified"
  LKG_ACTIVE --> INHIBITED: "No valid allowlist"
  AVAILABLE --> DEGRADED: "3 miss debounce or auth failure"
  DEGRADED --> AVAILABLE: "Endpoint liveness and auth restored"
  AVAILABLE --> STAGING: "Authenticated UCM campaign"
  STAGING --> AVAILABLE: "Atomic activation or rollback"
  INHIBITED --> BOOT_VERIFY: "Recovery and reinit"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| Endpoint TTL / liveliness loss | 20 ms health sweep, 3-miss debounce *(illustrative)* | Quarantine endpoint, publish service absence | `BGW_ENDPOINT_TIMEOUT` DFC + QSEv |
| Unauthenticated allowlist write | Dcm `0x29` gate | Reject NRC `0x34` *(illustrative)*, SEv | `BGW_AUTH_DENIED` |
| `StbM` sync invalid | `syncStatus` flag | Timestamp QSEv with local clock and mark unsynchronised | `BGW_TIME_INVALID` QSEv |

---

## 5. Cross-Cutting Failure, DTC and Timing Summary

| Fault class | Detection mechanism | Safe state | DTC / UDS handling |
|---|---|---|---|
| Allowlist CRC / signature failure | Boot + 100 ms dual-inverted CRC | Load LKG; else inhibit discovery/bridging | `BGW_SD_ALLOWLIST_CRC`, `BGW_LKG_ALLOWLIST_ACTIVE` |
| Rogue offer / DDS participant | Signed allowlist + DDS Security auth | Reject and quarantine endpoint, SEv/QSEv | `BGW_UNLISTED_OFFER`, `BGW_DDS_AUTH_FAIL` |
| QoS incompatibility | QoS compatibility comparator | Withhold endpoint; no silent downgrade | `BGW_QOS_MISMATCH` |
| Payload / E2E / latency fault | Schema bounds, E2E recompute, one-way timer | Drop sample, publish service absence | `BGW_BRIDGE_SCHEMA`, `BGW_BRIDGE_E2E`, `BGW_BRIDGE_LATENCY` |
| Endpoint liveness loss | SD TTL + DDS liveliness 3-miss debounce | Service-absence flag, no stale use | `BGW_ENDPOINT_TIMEOUT` |
| Discovery flood | Token bucket *(illustrative: 100 offers/s, burst 20)* | Rate-limit source, retain authorised sessions | `BGW_SD_FLOOD` QSEv |

Engineering latency budget *(illustrative)*: SD arbitration <= 5 ms + policy allowlist check <= 0.2 ms + SOME/IP↔CDR transform <= 0.5 ms + TLS/DDS Security <= 1 ms + transport <= 3 ms = **<= 9.7 ms** inside the <= 10 ms one-way bridge target; service control never enters the <= 20 ms ASIL-D actuator FTTI.

---

## Reality Cross-Check

1. **SOME/IP-SD and DDS Service Discovery are separately standardised — no standard bridge exists.** AUTOSAR FO R24-11 publishes `PRS_SOMEIPServiceDiscoveryProtocol` and `PRS_DDSServiceDiscoveryProtocol` as distinct specifications; AUTOSAR AP R24-11 separately standardises DDS protocols and DDS Security integration. There is **no** R24-11 standard cross-protocol SOME/IP↔DDS bridge service, so `SWC-NW-BGW-MAP` is explicitly an OEM/Tier-1 integration *(assumption)* whose latency, QoS mapping, E2E boundary and security conformance must be verified before series use ([web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §2.4, §6 G6).
2. **S2S is a CP↔SOME/IP mechanism, not a SOME/IP↔DDS mechanism.** AUTOSAR CP R24-11 realises signal-to-service translation in a Translation Software Component over SOME/IP (`ECU-NW-CGW`); AP R24-11 `RS_CM_00004` and `RS_CM_00006` (IEEE 1722 ACF) are labelled DRAFT in R24-11. `ECU-NW-BGW` must therefore not claim standardised S2S or ACF bridging into DDS; E2E CRC/DataID is terminated and recomputed at any payload-layout change.
3. **TLS and DoIP firewall are optional in base standards.** ISO 13400-2:2025 lists TLS (port 3496), DoIP entity status monitoring and DoIP firewall as optional; `REQ-BGW-SEC-002` makes TLS 1.3 / DDS Security an OEM TARA-driven decision rather than a claimed ISO mandate, complementing UDS `0x29` Authentication (distinct from `0x27` SecurityAccess per ISO 14229-1:2026).
4. **MACsec is a link property, not an end-to-end service property.** AUTOSAR AP R24-11 `EXP_MACsec` specifies point-to-point IEEE 802.1AE protection with MKA; `ECU-NW-FW` terminates MACsec per hop, while `ECU-NW-BGW` applies TLS/DDS Security for cross-domain sessions where configured.
5. **10GBASE-T1 and CAN XL caveats do not alter the service bridge.** Multi-gig 802.3ch links are ADS-premium *(assumption)*, and CAN XL (ISO 11898-1:2024, 2048 byte, AUTOSAR `CanXlProps`) remains evaluation/FPGA-stage; neither is assumed as a volume BGW transport.
6. **Open calibration gaps.** The <= 3–6 W partition budget, <= 256 MB DDR, 1024 SD / 512 DDS cache entries, 5 ms SD arbitration, 500 ms DDS convergence, 10 ms bridge latency, 3-miss/60 ms debounce, 100 offers/s rate limit and 9.7 ms path budget are *(illustrative)* or *(assumption)* and require signed service catalogue, QoS conformance, TARA and HIL verification for `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001`.

---

## References

All sources accessed **2026-12-26**. Standards-body and public-documentation URLs only; local-only toolchain and internal playbooks are referenced in plain code, not linked.

1. AUTOSAR FO R24-11 — SOME/IP Protocol Specification — <https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf> ; SOME/IP Service Discovery Protocol Specification — <https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf> — accessed 2026-12-26.
2. AUTOSAR FO R24-11 — DDS Service Discovery Protocol Specification — <https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_DDSServiceDiscoveryProtocol.pdf> — accessed 2026-12-26.
3. AUTOSAR AP R24-11 — Release Overview (2.1.1.4 DDS Protocols, 2.1.1.5 Deterministic Communication with TSN) — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf> — accessed 2026-12-26.
4. AUTOSAR AP R24-11 — Specification of Communication Management — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf> — accessed 2026-12-26.
5. AUTOSAR AP R24-11 — Technical Report on DDS Security Integration — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TR_DDSSecurityIntegration.pdf> — accessed 2026-12-26.
6. AUTOSAR AP R24-11 — Requirements on Communication Management (`RS_CM_00004`, `RS_CM_00006` labelled DRAFT) — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_RS_CommunicationManagement.pdf> — accessed 2026-12-26.
7. AUTOSAR AP R24-11 — Specification of Intrusion Detection System Manager — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_IntrusionDetectionSystemManager.pdf> ; Explanation of MACsec and MKA Protocols — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_MACsec.pdf> — accessed 2026-12-26.
8. AUTOSAR CP R24-11 — Explanation of Layered Software Architecture (Signal-Service-Translation, Translation Software Component) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf> — accessed 2026-12-26.
9. ISO — ISO 13400-2:2025, DoIP (optional TLS port 3496 and DoIP firewall) — <https://www.iso.org/standard/87961.html> — accessed 2026-12-26.
10. ISO — ISO 14229-1:2026, Unified diagnostic services (`0x27` SecurityAccess distinct from `0x29` Authentication) — <https://www.iso.org/standard/87227.html> — accessed 2026-12-26.
11. ISO — ISO/SAE 21434:2021 — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26; ISO — ISO 26262:2018 — <https://www.iso.org/standard/68383.html> — accessed 2026-12-26.
12. IEEE SA — IEEE Std 802.3ch-2020 (2.5/5/10GBASE-T1) — <https://standards.ieee.org/beyond-standards/time-sensitive-networking-for-automotive-in-vehicle-communications> — accessed 2026-12-26; ISO — ISO 11898-1:2024 (CAN XL) — <https://www.iso.org/standard/86384.html> — accessed 2026-12-26.

---

*End of ECU-NW-BGW dossier. Governing local references (plain code, not linked): `docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md`, `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md`, `scripts/validate-mermaid.mjs`, `scripts/check_repo.mjs`.*

