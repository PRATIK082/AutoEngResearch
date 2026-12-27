# ECU-NW-BGW Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-bgw.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-bgw.md).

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
