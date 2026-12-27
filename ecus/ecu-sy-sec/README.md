# ECU-SY-SEC ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-sec.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-sec.md).

# ECU-SY-SEC Deep Dossier — Vehicle Security Operations / IDS and Firewall ECU

**Canonical ID:** `ECU-SY-SEC` · **Domain:** `D8` Safety, Cybersecurity, OTA, Diagnostics & Health · **Branch:** `research/domain-ecu-vmodel-deep-research` · **Date:** 2026-12-26  
**Levels:** `DOM` / `SYS.1` / `SYS.2` / `HWE` / `SWE.1` / `SWE.2` / `SWE.3` / `SWE.4`  
**Baseline:** [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [`01d` README](../README.md) · [Canonical 153-ID catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D8 domain V-Model specification](../domains/08-safety-cyber-ota-diagnostics.md)  
**Toolchain contract:** Spec Kit + `spec-kit-v-model` v0.7.2 ID schema (`REQ`, `ATP`, `SYS`, `STP`, `HAZ`, `ARCH`, `ITP`, `MOD`, `UTP`), `**Status**: Approved` gates and `Implements`-directive guard. Local-only tooling is referenced in plain code, never linked.  
**Diagram standard:** Only `flowchart`, `sequenceDiagram` and `stateDiagram-v2` with quoted ASCII labels and no `<br/>`.

---

## 1. ECU Working Concept, Placement and Envelope

`ECU-SY-SEC` is the canonical **Security / TARA and Intrusion Detection ECU**, realised as a virtualised security-operations function on `HPC-CENTRAL` rather than a separate physical box. It fuses three sensor classes — Ethernet switch mirror taps and port counters, firewall rule-match and reject events, and SecOC/MACsec verification and freshness counters — into an anomaly score, enforces deny-by-default packet policy and rate limiting, and emits timestamped security events to `ECU-SY-SOC` for certificate-pinned mTLS upload to the CSMS/SIEM. It is the in-vehicle realisation of UN R155 [2025/5] paragraph 7.3.7(a)-(c) (detect and prevent attacks, support continual monitoring, provide forensic data) and of the defence-in-depth concept in ISO/SAE 21434:2021 Clause 4.

**Central design invariant (freedom from interference):** `ECU-SY-SEC` has **no actuator output and no write access to safety-plane state**. Its strongest countermeasure is a *request* to `ECU-SY-SAFE` or to the zone gateway for a diagnostic lock, token-bucket drop or VLAN quarantine; the independent safety island retains authority over the safe-state inhibit. Conversely, tampering with IDS rules, HSM key handles or event storage must never degrade safety-plane heartbeat jitter. This implements `REQ-SY-SAFE-004`, `SEC-NET-106` and ISO 26262-9 Clause 7 dependent failure analysis.

### 1.1 Placement Gates G1-G5

| Gate | Baseline meaning | `ECU-SY-SEC` relation | Allowed interaction |
|---|---|---|---|
| `G1` | Safety-critical edge / island | **Not hosted here**; `ECU-SY-SAFE` and `ECU-SY-EDR` reside on `SAFETY-ISLAND` | Request-only quarantine / lock channel; read-only heartbeat status |
| `G2` | Zone-local edge | **Not hosted here**; ZCU and switch provide mirror taps and local firewall rule instances | Ingest tap counters and reject events; push activated rule IDs |
| `G3` | Central HPC | **Primary host** of `ECU-SY-SEC` (`HPC-CENTRAL`) | IDS correlation, policy orchestration, rule manifest verification |
| `G4` | Shared trust / safety link | **Paired gate** with `ECU-SY-HSM`, `ECU-SY-PKI`, `ECU-SY-DCM` | HSM-backed SecOC/MACsec key handles, monotonic counters, UDS authentication proof |
| `G5` | External / cloud interface | **Indirect only** through `ECU-SY-SOC` | Forward timestamped security events; never accept untrusted direct backend commands |

```mermaid
flowchart LR
  subgraph G2["G2 zone local edge"]
    SW["Switch mirror and port counters"]
    ZCU["ZCU SecOC and firewall sensors"]
  end
  subgraph G3["G3 central HPC primary host"]
    IDS["SWC-SEC-IDS anomaly scoring"]
    FW["SWC-SEC-FW policy enforcement"]
    LOG["SWC-SEC-LOG incident reporting"]
  end
  subgraph G4["G4 shared trust and safety link"]
    HSM["ECU-SY-HSM key handles"]
    PKI["ECU-SY-PKI identity and rotation"]
    DCM["ECU-SY-DCM UDS and 0x29"]
  end
  subgraph G1["G1 independent safety island"]
    SAFE["ECU-SY-SAFE supervisor"]
    EDR["ECU-SY-EDR write once recorder"]
  end
  subgraph G5["G5 external and cloud boundary"]
    SOC["ECU-SY-SOC SIEM client"]
    CSMS["CSMS and SIEM backend"]
  end
  SW --> IDS
  ZCU --> IDS
  IDS --> FW
  IDS --> LOG
  FW --> LOG
  HSM --> FW
  PKI --> FW
  DCM --> FW
  LOG --> SOC
  SOC --> CSMS
  IDS -. "quarantine request only" .-> SAFE
  LOG -. "forensic latch request only" .-> EDR
  SAFE --> EDR
```

### 1.2 Host, SoC Class, Stack and Envelope

| Attribute | Value | Basis / trace |
|---|---|---|
| Host | `HPC-CENTRAL` | [Canonical catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), line for `ECU-SY-SEC` |
| SoC class | `S32G3 + HSM` *(illustrative selection from catalogue)* | Catalogue SoC class; automotive gateway SoC class with integrated hardware security module |
| Stack | AUTOSAR AP `FC Firewall` and `IdsM`, AUTOSAR CP SecOC BSW on gateway partitions, `IEEE 802.1AE` MACsec, switch mirror, SOME/IP, DoIP/UDS via `ECU-SY-DCM`, mTLS via `ECU-SY-SOC` | [Firewall RS](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_Firewall.pdf), [SecOC SWS](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf), accessed 2026-12-26; `REQ-SY-IF-001`..`004` |
| Active power | 3.5-7.0 W *(illustrative)* | Allocation budget pending HPC partition power measurement |
| Sleep / quiescent current | <= 0.3 W equivalent *(illustrative)*; supply domain retained while motion or HV is possible *(assumption)* | `REQ-SY-ENV-002` analogue for G3 security partition |
| Ambient / junction | -40 to +85 C ambient and <= 105 C junction *(illustrative)* | ISO 16750 / LV 124 qualification class *(assumption)* |
| CPU / memory | <= 12 percent of one A-core equivalent; 24 MiB RAM and 8 MiB NVM event ring *(illustrative)* | Ruleset table and store-and-forward queue sizing pending TARA |
| Packet budget | Line-rate 1 Gbps Ethernet mirroring with bounded copy *(assumption)*; no added jitter on safety heartbeats | `REQ-SY-PERF-004`, `ATP-SY-009` |
| Safety / security classification | SEC primary; ASIL-B(D) decomposition context for FFI only *(assumption pending HARA)* | `REQ-SY-SAFE-004`, ISO 26262-9 Table 1 |

### 1.3 Variant Applicability

| Variant | `ECU-SY-SEC` deployment | IDS ruleset | MACsec / SecOC scope | Trace |
|---|---|---|---|---|
| `VAR-CEV-001` | Included on `HPC-CENTRAL` | Reduced ruleset *(assumption)* | Backbone MACsec plus critical CAN FD SecOC *(assumption)* | D8 Section 8 ledger |
| `VAR-PSUV-001` | Included, full instance | Full IDS/SIEM correlation | Full MACsec on backbone, SecOC on safety-relevant PDUs *(assumption)* | `REQ-SY-CFG-001`, `ATP-SY-012` |
| `VAR-CVAN-001` | Included, fleet-logging profile | Fleet anomaly ruleset with remote rule manifest updates *(assumption)* | Backbone MACsec and diagnostic SecOC *(assumption)* | `REQ-SY-SEC-004`, `REQ-SY-CFG-004` |

---

## 2. Use Cases

| Use-case ID | Name | Actor / trigger | Participants | Observable outcome | Trace |
|---|---|---|---|---|---|
| `UC-SEC-001` | Ethernet and CAN FD anomaly detection | Spoof, replay, topology change or abnormal PDU cadence | `SWC-SEC-IDS`, `ECU-NW-CGW`, `ECU-SY-HSM` | Anomaly score exceeds threshold, security event raised, affected PDU rejected | `UC-SY-009`, `REQ-SY-SEC-002` |
| `UC-SEC-002` | Deny-by-default zone firewalling | Unauthorised DoIP, SOME/IP or DDS packet crossing zone boundary | `SWC-SEC-FW`, `ECU-NW-FW`, `ECU-SY-DCM` | Packet silently dropped, SEv emitted to IDS, allowlisted safety traffic unaffected | `UC-SY-009`, `REQ-SY-DIAG-002` |
| `UC-SEC-003` | SecOC MAC and freshness verification | Secured I-PDU received on CAN FD or Ethernet | `SWC-SEC-FW`, `ECU-SY-HSM`, `ECU-NW-CGW` | Authenticator and freshness checked via HSM; verify-attempt threshold drops PDU | `REQ-SY-SEC-002`, `ITP-SY-002` |
| `UC-SEC-004` | MACsec secure channel supervision | MACsec SecTAG, packet number or SAK rotation anomaly | `SWC-SEC-FW`, `ECU-SY-PKI`, `ECU-SY-HSM` | Replay window violation or SAK mismatch logged; segment re-key requested | `REQ-SY-SEC-002`, `REQ-SY-SEC-003` |
| `UC-SEC-005` | Diagnostic routing-activation and DoIP flood mitigation | Tester flood or unallowlisted logical address | `SWC-SEC-IDS`, `SWC-SEC-FW`, `ECU-SY-DCM` | Token-bucket drop and temporary rule activation; UDS P2/P2* preserved for legitimate tester | `UC-SY-007`, `REQ-SY-PERF-004` |
| `UC-SEC-006` | VLAN quarantine request with safety FFI | Confirmed high-severity intrusion | `SWC-SEC-IDS`, `ECU-SY-SAFE`, `ECU-NW-FW` | Quarantine request only; safety island confirms allowlist and inhibit unchanged | `UC-SY-009`, `REQ-SY-SAFE-004` |
| `UC-SEC-007` | Security incident logging and CSMS/SIEM reporting | Detected attack, rule fault or vulnerability response trigger | `SWC-SEC-LOG`, `ECU-SY-SOC`, `ECU-SY-EDR`, `ECU-SY-PKI` | Timestamped, integrity-tagged event queued and uploaded via mTLS with sync status | `UC-SY-011`, `REQ-SY-SEC-004`, `ATP-SY-011` |

---

## 3. Mandatory Requirement Catalogue (8 Types, 25 Rows)

All numeric thresholds, timers, capacities and budgets are *(illustrative)* or *(assumption)* unless directly attributable to a cited standard in `## References`. DTC labels are symbolic placeholders pending OEM diagnostics authority allocation.

### 3.1 Functional Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-SECSW-FUN-001` | `ECU-SY-SEC` shall ingest switch mirror, firewall reject and SecOC/MACsec counter feeds, compute a bounded anomaly score per zone, and emit a security event when the calibrated threshold is exceeded. | `SWE.1` / `ECU-SY-SEC` · `REQ-SY-SEC-002`, `SEC-SDV-002` | SEC · P1 | `ATP-SECSW-001`, replay/flood bench | `UC-SEC-001`, `UC-SEC-005` |
| `REQ-SECSW-FUN-002` | `SWC-SEC-FW` shall enforce ordered allowlist or blocklist rules with a deny-by-default fallback, stateless and stateful header checks, and application-layer inspection for DoIP, SOME/IP and DDS. | `SYS.2` / `ECU-SY-SEC`, `ECU-NW-FW` · `REQ-SY-DIAG-002` | SEC · P1 | `ATP-SECSW-002`, negative protocol fuzz | `UC-SEC-002` |
| `REQ-SECSW-FUN-003` | `SWC-SEC-LOG` shall assemble timestamped security events with anomaly class, rule ID, zone, sync status and integrity tag, and hand them to `ECU-SY-SOC` without blocking the packet path. | `SWE.1` / `ECU-SY-SEC`, `ECU-SY-SOC` · `REQ-SY-SEC-004` | SEC · P1 | `ATP-SECSW-003`, event schema conformance | `UC-SEC-007` |

### 3.2 Performance and Timing Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-SECSW-PERF-001` | Mirror-tap classification shall complete within *(illustrative: 250 us per 1 Gbps frame)* and firewall verdict within *(illustrative: 100 us p99)* so line-rate traffic is not stalled. | `SYS.2` / `ECU-SY-SEC` · `REQ-SY-PERF-004` | SEC · P2 | `ITP-SECSW-002`, traffic-generator latency trace | `UC-SEC-001`, `UC-SEC-002` |
| `REQ-SECSW-PERF-002` | Under a routing-activation or SecOC freshness flood *(illustrative: 5000 frames/s burst)*, token-bucket enforcement shall activate within *(illustrative: 20 ms)* without increasing safety-plane heartbeat jitter *(illustrative: <= 100 us delta)*. | `SYS.2` / `ECU-SY-SEC` · `REQ-SY-PERF-004`, `ATP-SY-009` | SEC · P1 | `ATP-SY-009`, flooded-bench FFI measurement | `UC-SEC-005` |
| `REQ-SECSW-PERF-003` | Event queue ingest shall be non-blocking with *(illustrative: <= 50 us)* worst-case enqueue and *(illustrative: 8 MiB)* bounded ring capacity before store-and-forward spillover to `ECU-SY-SOC`. | `SWE.1` / `ECU-SY-SEC` · `REQ-SY-SEC-004` | SEC · P2 | `UTP-SECSW-002`, queue saturation unit test | `UC-SEC-007` |

### 3.3 Safety Requirements (ISO 26262)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-SECSW-SAFE-001` | Freedom from interference: `ECU-SY-SEC` shall never assert an actuator output, write safety-plane state, or starve `ECU-SY-SAFE` heartbeat supervision; every quarantine or lock action shall be a request validated by the safety supervisor. | `DOM` / `SYS.2` · `REQ-SY-SAFE-004`, `SEC-NET-106`, ISO 26262-9 Cl. 7 | ASIL-B(D) · P1 | `STP-SECSW-002`, `ATP-SY-009`, DFA report | `UC-SEC-006` |
| `REQ-SECSW-SAFE-002` | On IDS self-check failure, ruleset CRC error or sensor tap loss, `SWC-SEC-FW` shall fall back to the last known-good signed ruleset with deny-by-default on unmatched external traffic, while preserving safety allowlist rules. | `SYS.2` / `SWE.3` · `REQ-SY-SAFE-004`, `REQ-SY-CFG-004` | ASIL-B(D) · P1 | `ITP-SECSW-003`, CRC corruption fault injection | `UC-SEC-006` |
| `REQ-SECSW-SAFE-003` | Dependent failure analysis shall cover shared power, clock, switch fabric, HSM key material and software image between `ECU-SY-SEC` and `ECU-SY-SAFE`, with evidence recorded for joint safety and CSMS sign-off. | `SYS.1` / `SYS.2` · `HAZ-SY-001`, `REQ-SY-SAFE-004` | ASIL-B(D) · P1 | `STP-SECSW-002`, FTA/DFA review | `UC-SEC-006` |

### 3.4 Security Requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-SECSW-SEC-001` | `SWC-SEC-FW` shall verify SecOC Authenticator and Freshness Value for protected PDUs through HSM-backed cryptographic services, discarding after the configured verify-attempt threshold and incrementing the IDS counter. | `SYS.2` / `SWE.1` · `REQ-SY-SEC-002`, `PRS_SecOc_00309` | SEC · P1 | `ITP-SY-002`, spoof/replay negative test | `UC-SEC-003` |
| `REQ-SECSW-SEC-002` | Ethernet segments shall be protected by `IEEE 802.1AE` MACsec for connectionless confidentiality, frame integrity and data origin authenticity, with SAK and packet-number replay-window supervision at each terminated segment. | `SYS.2` / `HWE` · `REQ-SY-SEC-002`, IEEE 802.1AE-2018 | SEC · P1 | `ATP-SECSW-002`, replay-window fault test | `UC-SEC-004` |
| `REQ-SECSW-SEC-003` | IDS rulesets, firewall manifests and rate-limit profiles shall be integrity-protected and signed; runtime API activation may only select pre-defined rules, and new rules shall enter exclusively through signed manifest deployment. | `SWE.2` / `SYS.2` · `REQ-SY-SEC-002`, `FO_RS_Fw_00009` | SEC · P1 | `ITP-SECSW-003`, unsigned rule rejection | `UC-SEC-002`, `UC-SEC-006` |
| `REQ-SECSW-SEC-004` | `SWC-SEC-LOG` shall timestamp events with synchronisation status, protect event records with an integrity tag and forward them for certificate-pinned mTLS upload supporting UN R155 [2025/5] continual monitoring and forensic capability. | `DOM` / `SWE.1` · `REQ-SY-SEC-004`, UN R155 7.2.2.4, 7.3.7 | SEC · P1 | `ATP-SY-011`, `ATP-SECSW-003` | `UC-SEC-007` |

### 3.5 Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-SECSW-DIAG-001` | `ECU-SY-SEC` shall report security faults to `ECU-SY-DEM` with symbolic DFC/DTC placeholders *(illustrative: `SY_SEC_IDS_SELFFAULT`, `SY_SEC_FW_RULECRC`, `SY_SEC_SECOC_FLOOD`)* and freeze-frame containing zone, rule ID and StbM sync status. | `SWE.1` / `ECU-SY-SEC` · `REQ-SY-DIAG-004`, D8 Section 7 | ASIL-B / SEC · P1 | `ITP-SECSW-004`, Dem maturity test | `UC-SEC-001`, `UC-SEC-007` |
| `REQ-SECSW-DIAG-002` | Event-log readout and ruleset diagnostics shall be accessible only through `ECU-SY-DCM` in a secured diagnostic session with `0x29` Authentication preferred over `0x27`; denial returns NRC `0x33` or `0x34` and no rule modification occurs. | `SWE.1` / `ECU-SY-DCM` · `REQ-SY-DIAG-001`, `UC-SY-008` | SEC · P1 | `ATP-SY-008`, negative UDS suite | `UC-SEC-007` |
| `REQ-SECSW-DIAG-003` | Diagnostic routing-activation flood shall be counted and rate-limited without disturbing legitimate UDS P2 *(illustrative: <= 50 ms)* and P2* *(illustrative: <= 5000 ms after NRC 0x78)* budgets. | `SYS.2` / `ECU-SY-SEC` · `REQ-SY-PERF-003`, `REQ-SY-DIAG-002` | SEC · P2 | `ATP-SECSW-002`, DoIP tester timing trace | `UC-SEC-005` |

### 3.6 Configuration and Variant Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-SECSW-CFG-001` | The three SWCs shall be instantiated per variant superset `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001`, with variant-specific IDS rule manifests bound to VIN and type-approval identity. | `DOM` / `SYS.2` · `REQ-SY-CFG-001`, D8 Section 8 | SEC · P1 | `ATP-SY-012`, variant configuration audit | `UC-SEC-002` |
| `REQ-SECSW-CFG-002` | Firewall rule order, token-bucket burst/refill, anomaly-score thresholds, SecOC verify-attempt threshold and MACsec replay window shall be calibrated constants held in a CRC-protected signed configuration with last-known-good fallback. | `SWE.3` / `ECU-SY-SEC` · `REQ-SY-CFG-004` | SEC · P2 | `ITP-SECSW-003`, NVM corruption test | `UC-SEC-001`, `UC-SEC-005` |
| `REQ-SECSW-CFG-003` | Ruleset and key-rotation schedules shall be updated only by signed manifest or `ECU-SY-PKI` rotation order using HSM monotonic counters; revoked or downgraded rulesets shall be rejected. | `SYS.2` / `ECU-SY-PKI` · `REQ-SY-SEC-003`, `REQ-SY-SEC-004` | SEC · P1 | `ATP-SY-010`, downgrade and revocation test | `UC-SEC-004` |

### 3.7 Interface Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-SECSW-IF-001` | IDS shall consume switch mirror taps, firewall SEvs, SecOC verify-attempt counters and MACsec packet-number counters; all internal SEv payloads use ASCII event codes, zone ID, rule ID and StbM timestamp with sync flag. | `SWE.2` / `ECU-SY-SEC` · `REQ-SY-SEC-002`, `FO_RS_Fw_00011` | SEC · P1 | `ITP-SECSW-001`, SEv schema check | `UC-SEC-001`, `UC-SEC-002` |
| `REQ-SECSW-IF-002` | `SWC-SEC-FW` shall call the `ECU-SY-HSM` PKCS#11-like API for MAC verify, freshness counter read and SAK handling without exporting private key material, and expose rule (de-)activation to the IDS. | `SWE.2` / `ECU-SY-HSM` · `REQ-SY-IF-004`, `ITP-SY-003` | SEC · P1 | `ITP-SY-003`, key-extraction negative test | `UC-SEC-003`, `UC-SEC-004` |
| `REQ-SECSW-IF-003` | `SWC-SEC-LOG` shall publish security events to `ECU-SY-SOC` over an authenticated internal channel and provide a read-only diagnostic DID for secured-session readout; no direct external socket is exposed. | `SWE.2` / `ECU-SY-SOC` · `REQ-SY-IF-002`, `REQ-SY-SEC-004` | SEC · P1 | `ITP-SECSW-004`, socket and DID probe | `UC-SEC-007` |

### 3.8 Environmental, EMC, Thermal and Power Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-SECSW-ENV-001` | `ECU-SY-SEC` hosting hardware shall meet UN R10 EMC and ISO 16750 / LV 124 transient, load-dump and temperature requirements without resetting `ECU-SY-SAFE` or `ECU-SY-EDR`. | `HWE` / `HPC-CENTRAL` · `REQ-SY-ENV-001` | ASIL-D context / SEC · P1 | `ATP-SY-002`, EMC and environmental qualification | `UC-SEC-006` |
| `REQ-SECSW-ENV-002` | Active and sleep power shall remain within the allocated envelope *(illustrative: 3.5-7.0 W active, <= 0.3 W sleep)* and thermal throttling shall not disable deny-by-default firewalling or event logging. | `HWE` / `SYS.2` · Section 1.2, `REQ-SY-ENV-003` | SEC · P2 | Thermal chamber soak with flood load | `UC-SEC-005`, `UC-SEC-007` |
| `REQ-SECSW-ENV-003` | Ruleset, event-ring and SecOC/MACsec counter state shall survive power-loss during write through CRC-checked atomic updates and last-known-good fallback. | `HWE` / `SWE.4` · `REQ-SY-ENV-004` | ASIL-B / SEC · P1 | `ITP-SY-006`, power-cut during NVM write | `UC-SEC-007` |

---

## 4. V-Model Level Chain and Paired Test Artifacts

The `Implements`-directive guard applies: no `MOD` or `SWE.3` artifact may claim `Implements: SYS1-SECSW-001` directly; every level must be Approved and paired with its verification artifact.

```mermaid
flowchart TD
  DOM["DOM REQ-SECSW-DOM-001"] --> S1["SYS.1 SYS1-SECSW-001"]
  S1 --> S2["SYS.2 SYS2-SECSW-001"]
  S2 --> HWE["HWE ARCH-SECSW-HWE-001"]
  S2 --> SW1["SWE.1 REQ-SECSW-SWE-001"]
  SW1 --> SW2["SWE.2 ARCH-SECSW-SWC-001"]
  SW2 --> SW3["SWE.3 MOD-SECSW-001"]
  SW3 --> SW4["SWE.4 MOD-SECSW-002"]
  DOM -. "paired" .-> ATP["ATP-SECSW-001"]
  S1 -. "paired" .-> STP["STP-SECSW-001"]
  S2 -. "paired" .-> STP2["STP-SECSW-002"]
  HWE -. "paired" .-> ITP["ITP-SECSW-001"]
  SW1 -. "paired" .-> ITP2["ITP-SECSW-002"]
  SW2 -. "paired" .-> ITP3["ITP-SECSW-003"]
  SW3 -. "paired" .-> UTP["UTP-SECSW-001"]
  SW4 -. "paired" .-> UTP2["UTP-SECSW-002"]
```

### 4.1 Level Chain (DOM to SWE.4)

| Level | Development artifact | Paired test artifact | Normative statement | ASIL / Focus | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `REQ-SECSW-DOM-001` | `ATP-SECSW-001` | Vehicle regulatory scope: UN R155 [2025/5] CSMS and post-production monitoring, ISO/SAE 21434:2021 TARA and defence-in-depth across all variants. | SEC | `REQ-SY-DOM-001`, `UC-SEC-001`..`007` | **Status**: Approved |
| `SYS.1` | `SYS1-SECSW-001` | `STP-SECSW-001` | Vehicle cybersecurity goal: detect and prevent in-vehicle attacks, support continual fleet monitoring and preserve forensic evidence without impairing safe stop. | SEC / ASIL-B(D) context | `REQ-SY-SAFE-001`, `REQ-SY-SEC-002`..`004` | **Status**: Approved |
| `HAZ` | `HAZ-SECSW-001` | `STP-SECSW-002` | Joint HARA/TARA: spoofed SecOC MAC, MACsec replay, DoIP flood, ruleset tampering and shared-resource dependent failures; ASIL decomposition and FFI criteria. | ASIL-D context / SEC | `HAZ-SY-001`, `REQ-SY-SAFE-004` | **Status**: Approved |
| `SYS.2` | `SYS2-SECSW-001` | `STP-SECSW-002` | Allocation of IDS, policy enforcement and event log to `ECU-SY-SEC` on `HPC-CENTRAL` with G3/G4 gates, HSM handles and request-only safety boundary. | SEC / ASIL-B(D) | `SYS-SY-002`, `SYS2-SDV-003` | **Status**: Approved |
| `HWE` | `ARCH-SECSW-HWE-001` | `ITP-SECSW-001` | MACsec-capable Ethernet MAC, switch mirror tap, HSM isolated keystore, tamper-evident NVM and independent supply/clock separation from safety island. | ASIL-D context / SEC | `HWE-SDV-002`, `HWE-SDV-003` | **Status**: Approved |
| `SWE.1` | `REQ-SECSW-SWE-001` | `ITP-SECSW-002` | Software requirements and SSR: anomaly scoring, ordered rule evaluation, SecOC/MACsec verification, rate limiting, event integrity and Dem reporting. | SEC / ASIL-B(D) | `REQ-SECSW-FUN-001`..`003`, `REQ-SECSW-SEC-001`..`004` | **Status**: Approved |
| `SWE.2` | `ARCH-SECSW-SWC-001` | `ITP-SECSW-003` | SWC partitioning `SWC-SEC-IDS`, `SWC-SEC-FW`, `SWC-SEC-LOG` over AP Firewall/IdsM and CP SecOC, RTE/VFB ports, HSM API and runnable scheduling. | SEC / ASIL-B(D) | `SWE2-SDV-001`, `ARCH-SY-SWC-001` | **Status**: Approved |
| `SWE.3` | `MOD-SECSW-001` | `UTP-SECSW-001` | Module design: token-bucket state, anomaly-score hysteresis, ordered ACL matcher, dual-inverted quarantine enable, event ring and error codes. | SEC / ASIL-B(D) | `SWE3-SDV-001`..`003`, `MOD-SY-001` | **Status**: Approved |
| `SWE.4` | `MOD-SECSW-002` | `UTP-SECSW-002` | Code-level design: static allocation, bounded loops, explicit initialisation, MISRA C:2025 / CERT C guards, CRC check before rule activation and Dem fault reporting. | SEC / ASIL-B(D) | `SWE4-SDV-001`, `MOD-SY-002` | **Status**: Approved |

### 4.2 Paired ATP / STP / ITP / UTP Verification Specifications

| Test ID | Level | Paired dev ID | Objective | Pass criteria | Method / fixture | Status |
|---|---|---|---|---|---|---|
| `ATP-SECSW-001` | Acceptance | `REQ-SECSW-DOM-001`, `REQ-SECSW-FUN-001` | Attack detection coverage | Spoof, replay, flood and topology anomalies raise timestamped events with correct zone and class | Traffic generator + vehicle HIL | **Status**: Approved |
| `ATP-SECSW-002` | Acceptance | `REQ-SECSW-FUN-002`, `REQ-SECSW-DIAG-003` | Deny-by-default and DoIP/SOME/IP fuzz | Unmatched packets silently dropped, SEv emitted, P2/P2* preserved for allowlisted tester | Protocol fuzzer + DoIP tester | **Status**: Approved |
| `ATP-SECSW-003` | Acceptance | `REQ-SECSW-FUN-003`, `REQ-SECSW-SEC-004` | Event integrity and upload handoff | Integrity tag valid, sync status present, `ECU-SY-SOC` queue receives every event | mTLS SIEM emulator with link drop | **Status**: Approved |
| `STP-SECSW-001` | System | `SYS1-SECSW-001` | Vehicle security goal coverage | Every TARA high-risk path has IDS or firewall control; forensic fields complete | Traceability + penetration test | **Status**: Approved |
| `STP-SECSW-002` | System | `HAZ-SECSW-001`, `SYS2-SECSW-001` | FFI and DFA closure | Safety-plane heartbeat unaffected under IDS/flood self-fault; shared power/clock/bus/key DFA closed | Integrated network + power fault bench | **Status**: Approved |
| `ITP-SECSW-001` | Integration | `ARCH-SECSW-HWE-001` | Mirror tap and MACsec hardware path | Line-rate mirror intact; MACsec replay window rejects duplicate packet number | Board-level fault injection | **Status**: Approved |
| `ITP-SECSW-002` | Integration | `REQ-SECSW-SWE-001`, `REQ-SECSW-SEC-001` | SecOC and firewall interaction | Authenticator/freshness failure increments verify-attempt counter and drops PDU at threshold | Bus fault injector + HSM probe | **Status**: Approved |
| `ITP-SECSW-003` | Integration | `ARCH-SECSW-SWC-001`, `REQ-SECSW-SEC-003` | Signed manifest and runtime rule activation | Unsigned or downgraded manifest rejected; runtime API only toggles pre-defined rules | Manifest test authority | **Status**: Approved |
| `ITP-SECSW-004` | Integration | `REQ-SECSW-DIAG-001`, `REQ-SECSW-IF-003` | Dem, DCM and SOC integration | Symbolic DFC/DTC matured with freeze frame; secured-session DID read denied without `0x29` | UDS tester + Dem trace | **Status**: Approved |
| `UTP-SECSW-001` | Unit | `MOD-SECSW-001` | Algorithm and state contracts | Token bucket, hysteresis, ACL ordering and dual-inverted quarantine enable match module spec | C/C++ unit harness | **Status**: Approved |
| `UTP-SECSW-002` | Unit | `MOD-SECSW-002` | Code-level guards and boundaries | Zero dynamic allocation, bounded loops, CRC fallback, *(assumption: 100 percent MC/DC for FFI guards)* | Static analysis + unit tests | **Status**: Approved |

---

## 5. SWC Partitioning Overview (SWE.2)

| SWC ID | Name | Primary runnable / trigger | Inputs | Outputs | Scheduling *(illustrative)* | ASIL / SEC |
|---|---|---|---|---|---|---|
| `SWC-SEC-IDS` | Network IDS & Anomaly Detection | `AnomalyScore_Run` on tap event and 10 ms periodic timer | Switch mirror, firewall SEvs, SecOC/MACsec counters, StbM time | Anomaly score, severity class, quarantine request, alert SEv | Event-driven plus 10 ms cyclic, WCET <= 1.5 ms | SEC / ASIL-B(D) FFI context |
| `SWC-SEC-FW` | Firewall / SecOC / MACsec Policy Enforcement | `PolicyEnforce_Run` on packet ingress and PDU routing | Ethernet frame, secured I-PDU, signed rule manifest, HSM verdict, vehicle state | Allow/drop verdict, rate-limit decision, SecOC check result, MACsec violation counter | Interrupt-triggered, WCET <= 100 us p99 | SEC / ASIL-B(D) FFI context |
| `SWC-SEC-LOG` | Incident Logging & CSMS/SIEM Reporting | `IncidentReport_Run` on alert event and 1000 ms flush timer | Alerts, firewall SEvs, StbM sync status, certificate status | Integrity-tagged event records, SOC handoff, Dem fault report | Event-driven plus 1000 ms cyclic, WCET <= 2 ms | SEC |

The IDS SWC refines `SWC-SY-IDS` from the D8 domain; the logging SWC is the `ECU-SY-SEC` producer side feeding `SWC-SY-SOCUPL` in `ECU-SY-SOC`. The firewall SWC realises the AUTOSAR `FC Firewall` host firewall and CP SecOC BSW integration described in the AUTOSAR Firewall and SecOC specifications.

```mermaid
flowchart LR
  subgraph APP["AUTOSAR application layer"]
    IDS["SWC-SEC-IDS AnomalyScore_Run"]
    FW["SWC-SEC-FW PolicyEnforce_Run"]
    LOG["SWC-SEC-LOG IncidentReport_Run"]
  end
  subgraph RTE["RTE and VFB"]
    PORTS["SEv and rule activation ports"]
  end
  subgraph APBSW["AUTOSAR AP foundation"]
    FCFW["FC Firewall"]
    IDSM["IdsM security event monitor"]
    STBM["StbM time sync"]
  end
  subgraph CPBSW["AUTOSAR CP basic software"]
    PDUR["PduR"]
    SECOC["SecOC BSW"]
    CSM["Crypto Service Manager"]
    DEM["Dem"]
  end
  subgraph HW["HPC-CENTRAL hardware"]
    MACSEC["Ethernet MACsec MAC"]
    MIRROR["Switch mirror tap"]
    HSM["HSM isolated keystore"]
  end
  MIRROR --> IDS
  MACSEC --> FCFW
  FCFW --> PDUR
  PDUR --> SECOC
  SECOC --> CSM
  CSM --> HSM
  FCFW --> IDSM
  IDSM --> PORTS
  PORTS --> IDS
  IDS --> PORTS
  PORTS --> LOG
  LOG --> DEM
  LOG --> STBM
```

---

## 6. Per-SWC Design

### 6.1 `SWC-SEC-IDS` — Network IDS & Anomaly Detection

**Block architecture (SWE.2).**

```mermaid
flowchart LR
  subgraph IN["Sensor inputs"]
    TAP["Switch mirror tap"]
    SEV["Firewall SEv stream"]
    SOC_M["SecOC verify counters"]
    MKS["MACsec packet number counters"]
    CLK["StbM synchronized clock"]
  end
  subgraph MOD["SWC-SEC-IDS internals"]
    NORM["Feature normalization"]
    SCORE["Bounded anomaly score"]
    HYST["Hysteresis and debounce"]
    CLASS["Severity classifier"]
    REQ["Quarantine request builder"]
  end
  subgraph OUT["Outputs"]
    ALERT["Security event to SWC-SEC-LOG"]
    ACT["Rule activation to SWC-SEC-FW"]
    SAFEREQ["Request only to ECU-SY-SAFE"]
  end
  TAP --> NORM
  SEV --> NORM
  SOC_M --> NORM
  MKS --> NORM
  CLK --> SCORE
  NORM --> SCORE
  SCORE --> HYST
  HYST --> CLASS
  CLASS --> ALERT
  CLASS --> ACT
  CLASS --> REQ
  REQ --> SAFEREQ
```

**Decision flowchart (SWE.3).**

```mermaid
flowchart TD
  START["Tap event or calibrated cyclic trigger"] --> SELF["Ruleset CRC and tap liveness OK"]
  SELF -->|"No"| FALL["Use last known good ruleset and report SY_SEC_IDS_SELFFAULT"]
  SELF -->|"Yes"| FEAT["Normalize rate freshness and topology features"]
  FEAT --> THR["Score above calibrated threshold"]
  THR -->|"No"| CLEAR["Decrement debounce and remain in monitoring"]
  THR -->|"Yes"| DEB["Debounce reaches calibrated count"]
  DEB -->|"No"| CLEAR
  DEB -->|"Yes"| SEVCLASS["Classify severity low medium high"]
  SEVCLASS -->|"Low"| LOGONLY["Emit alert to SWC-SEC-LOG"]
  SEVCLASS -->|"Medium"| RATE["Request rate limit activation"]
  SEVCLASS -->|"High"| QUAR["Request VLAN quarantine from ECU-SY-SAFE"]
  RATE --> LOGONLY
  QUAR --> LOGONLY
  FALL --> LOGONLY
```

**Interaction sequence (SWE.2 / SWE.3).**

```mermaid
sequenceDiagram
  participant SW as "Switch mirror"
  participant FW as "SWC-SEC-FW"
  participant IDS as "SWC-SEC-IDS"
  participant HSM as "ECU-SY-HSM"
  participant SAFE as "ECU-SY-SAFE"
  participant LOG as "SWC-SEC-LOG"
  SW->>IDS: "Mirrored Ethernet frames and SecOC reject counters"
  FW->>IDS: "Firewall SEv on deny by default match"
  IDS->>HSM: "Verify signed IDS ruleset manifest"
  HSM-->>IDS: "Signature verdict and monotonic counter"
  IDS->>IDS: "Normalize features and apply anomaly hysteresis"
  IDS->>FW: "Rule activation request for rate limit"
  FW-->>IDS: "Pre-defined rule activated or rejected"
  IDS->>SAFE: "Quarantine request only no actuator authority"
  SAFE-->>IDS: "Safety allowlist and inhibit confirmed unchanged"
  IDS->>LOG: "Timestamped alert with zone rule ID and sync status"
```

**State machine (SWE.3).**

```mermaid
stateDiagram-v2
  state "Initializing" as INIT
  state "Monitoring" as MON
  state "Debouncing" as DEB
  state "Mitigating" as MIT
  state "Degraded fallback" as DEG
  [*] --> INIT
  INIT --> MON: "Ruleset signature and tap liveness pass"
  INIT --> DEG: "Ruleset CRC or signature fail"
  MON --> DEB: "Score above threshold"
  DEB --> MON: "Debounce not reached or score clears"
  DEB --> MIT: "Debounce reached and severity classified"
  MIT --> MON: "Quarantine acknowledged and rate restored"
  MIT --> DEG: "Activation rejected or self check fault"
  DEG --> MON: "Last known good ruleset verified and tap restored"
  DEG --> DEG: "Emit SY_SEC_IDS_SELFFAULT"
```

**Contract, scheduling, calibration and failure modes.**

| Aspect | Specification |
|---|---|
| Ports / I-O | Inputs: `MirrorTap_IF`, `SEv_IF`, `SecOCStats_IF`, `MACsecStats_IF`, `StbM_Time`. Outputs: `Alert_IF`, `RuleActivation_IF`, `QuarantineRequest_IF` (request only). |
| Scheduling | `AnomalyScore_Run` event-driven on tap batch plus 10 ms cyclic *(illustrative)*, WCET <= 1.5 ms *(illustrative)*, CPU <= 5 percent of one A-core equivalent *(illustrative)*. |
| Calibration | Threshold, debounce count, hysteresis margin, burst window, per-zone feature weights *(all illustrative; pending TARA and fleet baseline)*; CRC-protected signed ruleset with last-known-good fallback. |
| Failure modes | Tap loss, ruleset CRC fault, feature overflow, counter wrap, false-positive storm, monotonic counter regression. |
| DTC / UDS | Symbolic `SY_SEC_IDS_SELFFAULT`, `SY_SEC_TAP_LOSS`, `SY_SEC_RULE_CRC` *(illustrative)* via `ECU-SY-DEM` and UDS `0x19`; secured-session DID read only with `0x29` Authentication, NRC `0x33`/`0x34` on denial. |
| SWE.3 / SWE.4 guards | Static feature table, bounded loop over <= *(illustrative: 64)* rules, saturating arithmetic, dual-inverted quarantine-request enable, CRC check before activation, Dem report on every self-fault. |

### 6.2 `SWC-SEC-FW` — Firewall / SecOC / MACsec Policy Enforcement

**Block architecture (SWE.2).**

```mermaid
flowchart LR
  subgraph PKT["Packet and PDU ingress"]
    ETH["Ethernet frame from MAC"]
    SDU["Secured I-PDU from PduR"]
    STATE["Vehicle state and diagnostic session"]
  end
  subgraph ENG["SWC-SEC-FW internals"]
    ACL["Ordered ACL matcher"]
    SPI["Stateful connection table"]
    DPI["DoIP SOME/IP DPI parser"]
    TB["Token bucket rate limiter"]
    SECOC["SecOC MAC and freshness check"]
    MKS["MACsec SecTAG and PN check"]
    ACT["Rule activation gate"]
  end
  subgraph CRYPTO["Trust services"]
    HSM["ECU-SY-HSM MAC verify and SAK"]
    MAN["Signed firewall rule manifest"]
  end
  subgraph ACT_OUT["Verdict outputs"]
    PASS["Allow to PduR or upper layer"]
    DROP["Silent drop and SEv"]
    VIOL["Violation counters to IDS and LOG"]
  end
  ETH --> MKS
  MKS --> ACL
  ACL --> SPI
  SPI --> DPI
  DPI --> TB
  SDU --> SECOC
  SECOC --> HSM
  SECOC --> TB
  MAN --> ACT
  ACT --> ACL
  STATE --> ACT
  TB --> PASS
  TB --> DROP
  DROP --> VIOL
  SECOC --> VIOL
  MKS --> VIOL
```

**Decision flowchart (SWE.3).**

```mermaid
flowchart TD
  RX["Ingress frame or secured I-PDU"] --> MACSEC["MACsec SecTAG and replay window valid"]
  MACSEC -->|"No"| DROP1["Silent drop and emit MACsec violation SEv"]
  MACSEC -->|"Yes"| SECOC["SecOC protected PDU"]
  SECOC -->|"Yes"| AUTH["HSM MAC verify and freshness within window"]
  AUTH -->|"Fail"| CNT["Increment verify attempt counter"]
  CNT --> THRESH{"Counter at threshold"}
  THRESH -->|"No"| BUF["Buffer authentic and crypto PDU for retry"]
  THRESH -->|"Yes"| DROP2["Discard PDU and emit SecOC SEv"]
  SECOC -->|"No"| ACL["Ordered ACL match with vehicle state"]
  AUTH -->|"Pass"| ACL
  ACL -->|"No match"| DEFAULT["Default block and emit no-match SEv"]
  ACL -->|"Allow"| RATE["Token bucket within burst and refill"]
  RATE -->|"No"| DROP3["Rate limit drop and emit DoS SEv"]
  RATE -->|"Yes"| FWD["Forward to upper layer"]
  BUF --> RX
```

**Interaction sequence (SWE.2 / SWE.3).**

```mermaid
sequenceDiagram
  participant NET as "Ethernet MAC or PduR"
  participant FW as "SWC-SEC-FW"
  participant HSM as "ECU-SY-HSM"
  participant IDS as "SWC-SEC-IDS"
  participant LOG as "SWC-SEC-LOG"
  NET->>FW: "Ingress frame or Secured I-PDU"
  FW->>FW: "Check MACsec SecTAG and packet number replay window"
  FW->>HSM: "Request MAC verify with DataId payload and freshness"
  HSM-->>FW: "Authenticator verdict"
  alt "Verification fails"
    FW->>FW: "Increment verify attempt counter and drop at threshold"
    FW->>IDS: "Emit SecOC failure SEv"
  else "Verification passes"
    FW->>FW: "Evaluate ordered ACL stateful table DPI and token bucket"
    FW->>NET: "Allow to upper layer or silently drop"
  end
  FW->>IDS: "Firewall SEv with rule ID and vehicle state"
  IDS->>FW: "Activate pre-defined restrictive rule"
  FW->>LOG: "Forward policy violation counters"
```

**State machine (SWE.3).**

```mermaid
stateDiagram-v2
  state "Enforcing allowlist" as ALLOW
  state "Enforcing restrictive rules" as RESTRICT
  state "Rate limiting active" as LIMIT
  state "Degraded deny by default" as DEG
  [*] --> ALLOW
  ALLOW --> RESTRICT: "High severity IDS rule activation"
  ALLOW --> LIMIT: "Token bucket exhaustion"
  LIMIT --> ALLOW: "Bucket refilled"
  RESTRICT --> ALLOW: "Quarantine lifted and rules verified"
  RESTRICT --> DEG: "Signed manifest CRC failure"
  ALLOW --> DEG: "Ruleset CRC failure or HSM unavailable"
  DEG --> ALLOW: "Last known good signed ruleset restored"
  DEG --> DEG: "Unmatched external traffic blocked"
```

**Contract, scheduling, calibration and failure modes.**

| Aspect | Specification |
|---|---|
| Ports / I-O | Inputs: `EthFrame_IF`, `SecuredIPDU_IF`, `RuleManifest_IF`, `HSM_Crypto_IF`, `VehicleState_IF`, `RuleActivation_IF`. Outputs: `AllowDrop_IF`, `SecOCVerifyResult_IF`, `MACsecViolation_IF`, `SEv_IF`. |
| Scheduling | Packet-triggered on ingress with bounded per-frame budget *(illustrative: 100 us p99)*; manifest load deferred to 100 ms background task; no dynamic allocation on packet path. |
| Calibration | Ordered ACL table, default action block for external zones, token-bucket burst/refill, TCP parallel-session and timeout checks, SecOC `SecOCAuthenticationVerifyAttempts` threshold and MACsec replay window *(all illustrative/assumption pending TARA and switch silicon)*. |
| Failure modes | Ruleset CRC fault, HSM timeout, MACsec PN wrap, SecOC freshness desync, ACL table overflow, state-table exhaustion, DPI parser malformed packet. |
| DTC / UDS | Symbolic `SY_SEC_FW_RULECRC`, `SY_SEC_SECOC_FLOOD`, `SY_SEC_MACSEC_REPLAY` *(illustrative)* via `ECU-SY-DEM` and UDS `0x19`; rule activation status read-only in secured session; runtime rule toggle via pre-defined API only, no new rules over UDS. |
| SWE.3 / SWE.4 guards | Static const ACL array, first-match-wins loop with compile-time upper bound, dual-inverted default-block flag, saturating token counter, atomic manifest CRC check before swap, Dem report on fallback. |

### 6.3 `SWC-SEC-LOG` — Incident Logging & CSMS/SIEM Reporting

**Block architecture (SWE.2).**

```mermaid
flowchart LR
  subgraph SRC["Event sources"]
    IDS["Alerts from SWC-SEC-IDS"]
    FW["SEvs from SWC-SEC-FW"]
    DEM["Dem and EDR status"]
    CLK["StbM sync status"]
    PKI["ECU-SY-PKI certificate status"]
  end
  subgraph ENG["SWC-SEC-LOG internals"]
    TRI["Severity triage and deduplication"]
    ENR["Integrity tag and timestamp stamping"]
    RING["Bounded NVM event ring"]
    Q["Store and forward queue"]
  end
  subgraph OUT["Reporting paths"]
    SOC["ECU-SY-SOC mTLS upload"]
    DID["Secured UDS DID readout"]
    EDRREQ["Forensic latch request to ECU-SY-EDR"]
  end
  IDS --> TRI
  FW --> TRI
  DEM --> TRI
  CLK --> ENR
  PKI --> Q
  TRI --> ENR
  ENR --> RING
  RING --> Q
  Q --> SOC
  RING --> DID
  TRI --> EDRREQ
```

**Decision flowchart (SWE.3).**

```mermaid
flowchart TD
  EV["Security event received"] --> DUP["Duplicate within suppression window"]
  DUP -->|"Yes"| AGG["Aggregate counter on existing event"]
  DUP -->|"No"| SYNC["StbM time sync valid"]
  SYNC -->|"No"| MARK["Stamp sync false and monotonic sequence"]
  SYNC -->|"Yes"| MARK
  MARK --> SEV["Assign severity and event schema code"]
  SEV --> HASH["Compute CRC integrity tag"]
  HASH --> RING["Atomic write to bounded NVM ring"]
  RING --> WRITE{"Write verified"}
  WRITE -->|"No"| FALL["Flag SY_SEC_LOG_NVM and retain last known good record"]
  WRITE -->|"Yes"| HIGH{"High severity"}
  HIGH -->|"Yes"| LATCH["Request forensic latch from ECU-SY-EDR"]
  HIGH -->|"No"| QUEUE["Enqueue for ECU-SY-SOC store and forward"]
  LATCH --> QUEUE
  FALL --> QUEUE
```

**Interaction sequence (SWE.2 / SWE.3).**

```mermaid
sequenceDiagram
  participant IDS as "SWC-SEC-IDS"
  participant FW as "SWC-SEC-FW"
  participant LOG as "SWC-SEC-LOG"
  participant EDR as "ECU-SY-EDR"
  participant SOC as "ECU-SY-SOC"
  participant DEM as "ECU-SY-DEM"
  IDS->>LOG: "High severity alert with zone rule ID"
  FW->>LOG: "Firewall SEv and violation counters"
  LOG->>LOG: "Stamp StbM time sync status and integrity tag"
  LOG->>EDR: "Forensic latch request only"
  EDR-->>LOG: "Latch acknowledged or storage degraded"
  LOG->>SOC: "Timestamped event record for mTLS upload"
  alt "Backend link available"
    SOC-->>LOG: "Upload acknowledgement"
    LOG->>LOG: "Mark event delivered and release queue slot"
  else "Link loss or certificate revoked"
    SOC-->>LOG: "Deferred with reason code"
    LOG->>DEM: "Report SY_SOC_TLS_FAIL equivalent queue warning"
    LOG->>LOG: "Retain bounded queue for store and forward"
  end
```

**State machine (SWE.3).**

```mermaid
stateDiagram-v2
  state "Idle" as IDLE
  state "Recording" as REC
  state "Forwarding" as FWD
  state "Backpressured" as BP
  state "Degraded evidence" as DEG
  [*] --> IDLE
  IDLE --> REC: "Security event or SEv received"
  REC --> FWD: "Integrity tagged record committed"
  REC --> DEG: "NVM write verification failure"
  FWD --> IDLE: "Queue empty and all records acknowledged"
  FWD --> BP: "Queue at calibrated high watermark"
  BP --> FWD: "Acknowledgement frees queue slots"
  DEG --> REC: "Last known good ring recovered"
  BP --> DEG: "Queue overflow drops lowest severity event"
```

**Contract, scheduling, calibration and failure modes.**

| Aspect | Specification |
|---|---|
| Ports / I-O | Inputs: `Alert_IF`, `SEv_IF`, `StbM_Sync_IF`, `CertStatus_IF`. Outputs: `SOCUpload_IF`, `SecuredDID_IF`, `ForensicLatchRequest_IF`, `DemReport_IF`. |
| Scheduling | `IncidentReport_Run` event-driven on alert plus 1000 ms flush *(illustrative)*, bounded enqueue <= 50 us *(illustrative)*, NVM writes deferred from packet path. |
| Calibration | Ring capacity *(illustrative: 8 MiB)*, deduplication window, high severity threshold, queue high watermark, retention duration and SIEM event schema *(all illustrative/assumption pending CSMS/SIEM agreement)*. |
| Failure modes | NVM write failure, StbM unsynchronised timestamp, queue overflow, backend link loss, expired or revoked certificate, forensic latch denial. |
| DTC / UDS | Symbolic `SY_SEC_LOG_NVM`, `SY_SEC_LOG_QOVF`, `SY_SEC_LOG_TS_UNSYNC` *(illustrative)* via `ECU-SY-DEM` and UDS `0x19`; read-only DID exposed only in `0x29` authenticated session. |
| SWE.3 / SWE.4 guards | Static event record struct, fixed-size ring with bounded loops, CRC tag verified on read, atomic head/tail update with last-known-good fallback, priority-based drop policy, Dem report on every storage fault. |

---

## 7. End-to-End Attack-to-Response Traceability

```mermaid
sequenceDiagram
  participant ATK as "Adversary on diagnostic Ethernet"
  participant FW as "SWC-SEC-FW"
  participant IDS as "SWC-SEC-IDS"
  participant LOG as "SWC-SEC-LOG"
  participant SAFE as "ECU-SY-SAFE"
  participant SOC as "ECU-SY-SOC"
  ATK->>FW: "DoIP routing activation flood with spoofed source"
  FW->>FW: "Stateless and stateful ACL plus token bucket drop"
  FW->>IDS: "Emit deny and no-match SEvs"
  IDS->>IDS: "Score exceeds threshold and debounce completes"
  IDS->>FW: "Activate pre-defined restrictive rule"
  IDS->>SAFE: "Request zone quarantine only"
  SAFE-->>IDS: "Safety allowlist and inhibit unchanged"
  IDS->>LOG: "High severity timestamped event"
  LOG->>LOG: "Atomic ring write with integrity tag"
  LOG->>SOC: "Store and forward event handoff"
  SOC->>SOC: "Certificate pinned mTLS upload to CSMS SIEM"
```

| Failure mode | Detection | Safe / security state | ASIL / FTTI *(illustrative)* | DTC / UDS | Trace |
|---|---|---|---|---|---|
| Spoofed SecOC MAC | Verify-attempt threshold | Drop PDU, emit SEv, key health check via HSM | SEC · <= 20 ms *(illustrative)* | `SY_SEC_SECOC_FLOOD` *(illustrative)*, `0x19` | `REQ-SECSW-SEC-001` |
| MACsec replay or SAK mismatch | Packet-number and SecTAG check | Drop frame, require segment re-key | SEC · <= 20 ms *(illustrative)* | `SY_SEC_MACSEC_REPLAY` *(illustrative)*, `0x19` | `REQ-SECSW-SEC-002` |
| Ruleset CRC / signature fault | Boot-time and periodic HSM check | Last known good signed ruleset, deny-by-default external | ASIL-B(D) · <= 60 ms *(illustrative)* | `SY_SEC_FW_RULECRC`, `SY_SEC_IDS_SELFFAULT` *(illustrative)*, `0x19` | `REQ-SECSW-SAFE-002` |
| Sensor tap loss | Liveness counter watchdog | Degraded IDS, firewall still enforcing signed rules | SEC · <= 100 ms *(illustrative)* | `SY_SEC_TAP_LOSS` *(illustrative)*, `0x19` | `REQ-SECSW-FUN-001` |
| Event ring or NVM write fault | CRC verify on commit | Last known good record, flag evidence degradation to Dem and VHM | SEC · P2 | `SY_SEC_LOG_NVM` *(illustrative)*, `0x19` | `REQ-SECSW-ENV-003` |

---

## 8. Variant and Calibration Ledger

| Calibration item | `VAR-CEV-001` | `VAR-PSUV-001` | `VAR-CVAN-001` | Status |
|---|---|---|---|---|
| IDS ruleset count *(illustrative)* | Reduced set *(assumption)* | Full set *(assumption)* | Fleet set *(assumption)* | Pending TARA freeze |
| Token-bucket burst and refill *(illustrative)* | Pending TARA | Pending TARA | Pending TARA | Open |
| Anomaly threshold and debounce *(illustrative)* | Pending fleet baseline | Pending fleet baseline | Pending fleet baseline | Open |
| SecOC verify-attempt threshold | Pending OEM SecOC parameter | Pending OEM SecOC parameter | Pending OEM SecOC parameter | Open |
| MACsec replay window and SAK rotation | Pending switch silicon selection | Pending switch silicon selection | Pending switch silicon selection | Open |
| Event ring size and retention *(illustrative)* | 8 MiB / pending policy | 8 MiB / pending policy | 8 MiB / pending policy | Open |
| DFC/DTC numeric allocation and DID/RID map | Symbolic only | Symbolic only | Symbolic only | Pending diagnostics authority |

---

## Reality Cross-Check

- **UN R155 [2025/5] (consolidated, Supplement 3 in force 10 January 2025):** paragraph 7.3.7 requires vehicle measures to detect and prevent cyber-attacks, support manufacturer monitoring, and provide data forensic capability; paragraph 7.2.2.4 requires continual post-registration monitoring from vehicle data and logs while respecting privacy and consent; paragraph 7.3.8 requires cryptographic modules in line with consensus standards. `SWC-SEC-IDS`, `SWC-SEC-FW` and `SWC-SEC-LOG` map directly to these obligations, but the regulation does not mandate a specific in-vehicle ECU topology — hence the virtualised `HPC-CENTRAL` realisation is an architectural *(assumption)* consistent with the canonical catalogue.
- **ISO/SAE 21434:2021 (Edition 1, 2021-08):** Clause 15 defines TARA (damage scenarios, attack feasibility, impact and risk treatment), Clause 4 promotes defence in depth, and Clauses 8 and 13 address continual cybersecurity activities and incident response. The standard explicitly does not prescribe specific technologies; SecOC, MACsec and firewall ACLs are the chosen treatment of TARA-derived risks, not standard mandates.
- **AUTOSAR SecOC and Firewall:** the SecOC specification (Document ID 654, R25-11) integrates at `PduR` with CSM/HSM and adds Authenticator plus optional Freshness Value to an Authentic I-PDU; the SecOC Protocol (Document ID 969) requires the authenticator to be generated before the freshness counter is incremented, and discards a PDU when `SecOCAuthenticationVerifyAttempts` is reached. The Firewall RS (Document ID 1062) defines stateless, stateful and deep packet inspection, allowlist/blocklist with configurable default action, rate limiting, vehicle-state-dependent rule activation, runtime (de-)activation of pre-defined rules only, and security event reporting to `IdsM` for SOC correlation. These exactly ground the `SWC-SEC-FW` and `SWC-SEC-IDS` contracts.
- **IEEE 802.1AE-2018 MACsec:** specifies connectionless user-data confidentiality, frame data integrity and data origin authenticity transparent to MAC clients; key agreement is handled by MKA under IEEE 802.1X. Because MACsec is Layer-2 hop-by-hop, the gateway terminates and re-originates secure channels segment by segment; `ECU-SY-SEC` supervises each segment rather than assuming one end-to-end tunnel.
- **Contradictions and deployment reality:** the 153-ID catalogue marks `ECU-SY-SEC` as `DERIVED` with a single `SWC-SY-IDS`; production practice frequently places stateless filtering in switches and host firewalls in ZCUs, so this dossier expands the canonical ID into a three-SWC orchestrating vECU with distributed sensors and request-only actuators. ISO 13400-2:2025 makes DoIP TLS optional, so certificate-pinned mTLS upload via `ECU-SY-SOC` remains an explicit *(assumption)* to be confirmed at vehicle type level.
- **Unresolved gaps:** OEM HARA/TARA, CSMS/SUMS certification evidence, switch silicon MACsec offload capacity, SecOC freshness synchronisation, exact FTTI/WCET/power budgets, numeric DTC/DID/RID allocation, ruleset calibration and SIEM event schema are open. Every numeric value in this dossier not directly attributed to a cited standard is *(illustrative)* or *(assumption)*.

## References

1. UN Regulation No. 155 [2025/5] — Uniform provisions concerning the approval of vehicles with regard to cyber security and CSMS, consolidated incorporating Supplement 3, entry into force 10 January 2025, EUR-Lex — <https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng> — accessed 2026-12-26.
2. ISO/SAE 21434:2021 — Road vehicles, cybersecurity engineering, Edition 1 2021-08 — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26.
3. AUTOSAR CP R25-11 — Specification of Secure Onboard Communication, Document ID 654 — <https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf> — accessed 2026-12-26.
4. AUTOSAR FO R25-11 — Specification of Secure Onboard Communication Protocol, Document ID 969 — <https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SecOCProtocol.pdf> — accessed 2026-12-26.
5. AUTOSAR FO R25-11 — Requirements on Firewall, Document ID 1062 — <https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_Firewall.pdf> — accessed 2026-12-26.
6. AUTOSAR AP R25-11 — Specification of Firewall for Adaptive Platform, Document ID 1063 — <https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_Firewall.pdf> — accessed 2026-12-26.
7. IEEE Std 802.1AE-2018 — IEEE Standard for Local and metropolitan area networks, Media Access Control Security (MACsec), published 2018-12-26 — <https://standards.ieee.org/ieee/802.1AE/7154/> — accessed 2026-12-26.
8. IEEE 802.1AE overview — MACsec, MKA and SAK key agreement — <https://1.ieee802.org/security/802-1ae/> — accessed 2026-12-26.
9. ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses, coexistence criteria and dependent failure analysis — <https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf> — accessed 2026-12-26.
10. ISO 14229-1:2020 — Unified diagnostic services, application layer (including `0x29` Authentication) — <https://www.iso.org/standard/72439.html> — accessed 2026-12-26.
11. ISO 13400-2:2025 — Diagnostic communication over Internet Protocol, optional TLS and firewall capabilities — <https://iso.org/standard/13400-2> — accessed 2026-12-26.

