# ECU-SY-OTA ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-ota.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-ota.md).

# ECU-SY-OTA — OTA Update Manager / UCM Master Deep Per-ECU Dossier

**Canonical ID:** `ECU-SY-OTA` (OTA Update ECU / Campaign Orchestrator; role: UCM Master)  
**Domain:** D8 — Safety, Cybersecurity, OTA, Diagnostics & Health  
**Layer:** `SYS.1` / `SYS.2` / `HWE` / `SWE.1` / `SWE.2` / `SWE.3` / `SWE.4`  
**Status:** Active derivation, **Status**: Approved (aligned to [D8 domain specification](../domains/08-safety-cyber-ota-diagnostics.md))  
**Baseline:** [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) (entry `ECU-SY-OTA`, `USER-57`), [placement gates G1-G5](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md), [protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [requirement decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [01d handbook](../README.md).  
**Toolchain reference (local-only; plain-code reference, no link):** GitHub Spec Kit + `spec-kit-v-model` v0.7.2 (`REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP`).

---

## 1. ECU Working Concept, Placement and Envelope

### 1.1 Working Concept

`ECU-SY-OTA` is the **vehicle-level campaign orchestrator and UCM Master** for software updates. It receives a signed campaign manifest and encrypted package chunks from the backend through the connectivity gateway, verifies authenticity and integrity through `ECU-SY-HSM`, evaluates vehicle preconditions via `ECU-SY-VHM` and zone/HPC status, stages the image into the inactive A/B slot through `ECU-SY-UCM` (AUTOSAR Adaptive Platform `ara::com` Update and Configuration Management functional cluster), and coordinates controlled reboot, boot confirmation, rollback and RXSWIN/evidence reporting via `ECU-SY-BOOT`, `ECU-SY-SAFE`, `ECU-SY-EDR`, `ECU-SY-DEM` and `ECU-SY-DCM`.

A critical standard-aligned boundary: **AUTOSAR AP `ara::com` UCM is not the initiator of an update, does not manage the backend download, does not expose diagnostic services, and does not enforce authentication, access control, confidentiality or DoS protection** ([AUTOSAR AP R24-11 UCM SWS](https://autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf), accessed 2026-12-26). Therefore `ECU-SY-OTA` implements the **UCM Client / Master role** around the `ara::com` UCM service; signature verification, anti-rollback, diagnostic gating and safety-plane inhibition are explicit orchestrator responsibilities, not assumed UCM features.

**Design invariant (freedom from interference, ISO 26262-9 Clause 7 / dependent failure analysis):** the update plane (`ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-SY-BOOT`, `ECU-SY-DCM`) has **no direct actuator output path**. The safety plane (`ECU-SY-SAFE`, `ECU-SY-EDR`, independent supply, clock and hard-wired gates) remains powered and authoritative throughout download, programming, reboot and rollback. A campaign may be deferred or aborted, but it can never inhibit a safe stop or minimal-risk manoeuvre.

### 1.2 Placement Gate Walkthrough G1-G5

| Gate | Decision question | Verdict for `ECU-SY-OTA` | Rationale and gate consequence |
|---|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms *(illustrative)*, or fail-safe actuator loop? | **Not primary** | `ECU-SY-OTA` is ASIL-B(D) / SEC; the ASIL-D hard-wired safe-state loop is owned by `ECU-SY-SAFE` on `SAFETY-ISLAND` |
| `G2` | Regional I/O, LIN/CAN FD local bus, high channel count, local power switching? | **Not primary** | No direct regional loads; programming transport to ZCU/edge targets is routed through `ECU-SY-DCM` and `ECU-NW-CGW` |
| `G3` | Cross-zone fusion, optimisation, cloud/PKI, OTA campaign? | **Yes — primary** | OTA campaign orchestration, backend TLS session and RXSWIN/type-approval compatibility are central HPC functions; allocates to `HPC-CENTRAL` |
| `G4` | Safety redundancy or OEM variant portability required? | **Yes — secondary (SHARED)** | Primary update logic on `HPC-CENTRAL`; independent supervision on `ECU-SY-SAFE` plus rollback authority in `ECU-SY-BOOT` on each A/B host; heartbeat and state mirroring required |
| `G5` | Legacy certified supplier black box retained? | **No** | No certified legacy algorithm is hosted here; A/B bootloader on each target may itself be G5-retained and is integrated through signed, secured interfaces |

**Committed gate path:** `G3 + G4`, matching the D8 domain derivation row for `ECU-SY-OTA`. Secondary `G1` and `G4` obligations are discharged by `ECU-SY-SAFE` and `ECU-SY-BOOT`, not by this ECU.

### 1.3 Host, SoC Class, Stack and Envelope

| Attribute | Derivation |
|---|---|
| Canonical ID / input | `ECU-SY-OTA`, `USER-57` ([master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md)) |
| Host | `HPC-CENTRAL`, virtualised HPC partition with dedicated HSM partition; paired with `SAFETY-ISLAND` supervisor via `G4` |
| SoC class | Dual high-performance HPC SoC + safety MCU + S32G3-class gateway MCU; `HPC partition + HSM` per canonical catalogue *(illustrative selection)* |
| OS / middleware | Adaptive AUTOSAR POSIX OS; `ara::com` (SOME/IP + SOME/IP-SD), State Management (SM), Execution Management (EM), StbM, Dem/DCM bridge, UCM functional cluster (R24-11) |
| Update transport | TLS 1.3 chunk stream from connectivity gateway; `TransferStart` / `TransferData` / `TransferExit` over `ara::com`; `blockCounter` starts at `0x01` and increments per block (sourced: AUTOSAR R24-11 UCM `[SWS_UCM_00145]`) |
| Diagnostics | DoIP ISO 13400-2 over Ethernet, UDS ISO 14229-1 (`0x10 0x02`, `0x29` Authentication, `0x28` CommunicationControl, `0x85 02/01`, `0x34/0x36/0x37`, `0x19`, `0x2E`) via `ECU-SY-DCM`; UDSonCAN ISO 14229-3 / UDSonLIN ISO 14229-7 via ZCU gateway |
| In-vehicle protection | SecOC freshness/MAC on CAN FD, MACsec or equivalent on Ethernet, deny-by-default firewall, gPTP timebase, HSM-backed PKCS#11-like sign/verify and monotonic counters |
| Power / thermal | Base partition share *(illustrative: 4-8 W of the 25-45 W HPC-CENTRAL envelope, peak 65 W)*; campaign incremental draw *(illustrative: 5-15 W across active HPC and ZCU targets, per D8 `REQ-SY-ENV-003`)*; 12 V state-of-charge floor *(assumption: 30 percent)*; junction limit *(illustrative: 105 degC)* with thermal throttling inhibit; sleep contribution *(assumption: less than 1.0 W for the HPC host)* |
| Environmental / EMC | UN R10 EMC; ISO 16750 / LV 124 load-dump, transient and temperature qualification; campaign ambient window *(illustrative: -20 to +65 degC)* |
| Storage | Dual independently verifiable A/B slots on every updated host with unlocked margin *(assumption: at least 2x active image size per A/B host, per D8 `REQ-SY-CFG-003`)*; atomic CRC-checked commit record and RXSWIN register |

### 1.4 Variant Applicability

| Variant | `ECU-SY-OTA` scope | RXSWIN / A&B policy | Trace |
|---|---|---|---|
| `VAR-CEV-001` | Included, full campaign orchestration | A/B slots and rollback mandatory; RXSWIN per affected UN Regulation type approval | D8 Section 8; 01 series R156 |
| `VAR-PSUV-001` | Included, full campaign scope | Full campaign scope with predictive-health precondition checks | D8 Section 8 |
| `VAR-CVAN-001` | Reduced fleet scope *(assumption)* | A/B slots and rollback still mandatory; reduced campaign cadence *(assumption)*; RXSWIN obligations per market | D8 Section 8 |

### 1.5 Plane Separation and Working Context

```mermaid
flowchart LR
  BACKEND["OEM backend signed manifest and encrypted chunks"] --> GW["Connectivity gateway over TLS 1.3"]
  GW --> OTA["ECU-SY-OTA UCM Master"]
  VHM["ECU-SY-VHM health precondition record"] --> OTA
  HSM["ECU-SY-HSM signature and counter verdict"] --> OTA
  PKI["ECU-SY-PKI X.509 revocation status"] --> OTA
  OTA --> UCM["ECU-SY-UCM ARA-UCM functional cluster"]
  UCM --> SLOT["Inactive A/B slot on HPC and ZCU targets"]
  OTA --> DCM["ECU-SY-DCM UDS and DoIP session gate"]
  DCM --> ZCU["ZCU and edge target programming agents"]
  OTA --> BOOT["ECU-SY-BOOT commit flag and rollback"]
  BOOT --> SAFE["ECU-SY-SAFE independent safety plane"]
  SAFE --> EDR["ECU-SY-EDR write-once evidence"]
  OTA --> DEM["ECU-SY-DEM DTC and DFC maturity"]
  OTA --> SOC["ECU-SY-SOC timestamped security event"]
  SAFE -- "Hard-wired safe-state gate only" --> ACT["Actuator safe state"]
  OTA -. "FFI barrier ISO 26262-9 Clause 7 no actuator path" .-> ACT
```

Diagram 1 traces `REQ-SY-SAFE-003`, `REQ-SY-SAFE-004`, `REQ-SY-IF-002` and the domain invariant.

---

## 2. Use Cases

| Use-case ID | Name | Actor / Trigger | Observable outcome | Trace to baseline |
|---|---|---|---|---|
| `UC-OTA-001` | Signed manifest reception and rollout policy gate | Backend signed campaign notification via gateway | Manifest signature, anti-rollback counter, certificate status and variant compatibility checked before any download | `UC-SY-004`, `REQ-SY-FUN-003`, `REQ-SY-SEC-001` |
| `UC-OTA-002` | Encrypted chunk download and staged verification | UCM Master accepts campaign | Chunks transferred via `ara::com` `TransferData`, CRC/hash verified, inactive A/B slot staged, active slot untouched | `UC-SY-004`, `REQ-SY-IF-002`, `SWS_UCM_00145` |
| `UC-OTA-003` | User information, defer and retry scheduling | Precondition fail, thermal window, user consent window | User informed before and after update; campaign deferred with retry timer and progress status over SOME/IP | UN R156 Annex 1 item 9.4.2, `REQ-SY-FUN-003` |
| `UC-OTA-004` | A/B activation, controlled reboot and boot confirmation | All gates satisfied and programming complete | UCM Activation phase with State Management update session; commit flag written; secure boot and safety heartbeats confirm within window | `UC-SY-005`, `REQ-SY-DIAG-003`, `SWS_UCM_00257` |
| `UC-OTA-005` | Automatic rollback and campaign failure reporting | Boot confirmation timeout, E2E/heartbeat loss, safety fault | Known-good slot restored within one power cycle; Dem/EDR evidence latched; `ECU-SY-VHM` marks campaign failed without workshop tool | `UC-SY-006`, `REQ-SY-PERF-002`, `REQ-SY-SAFE-003` |
| `UC-OTA-006` | RXSWIN compatibility check and register update | Campaign affects type-approval relevant software | Dedicated RXSWIN per affected Regulation No. X verified; integrity-validated software version set updated in the auditable register | UN R156 01 series 7.1.1.3 / 7.1.4, ECE/TRANS/WP.29/2026/46 |
| `UC-OTA-007` | Certificate revocation and key rotation handling | Revoked certificate, expired identity or key-age limit | Signing identity rejected before flash erase; security event uploaded via mTLS; rotated key active with incremented counter | `UC-SY-010`, `REQ-SY-SEC-003` |
| `UC-OTA-008` | Workshop-assisted diagnostic programming recovery | Tester requests `0x10 0x02` and `0x29` Authentication | Privileged programming gated by authentication plus standstill/voltage; denial returns NRC `0x33`/`0x34`; `0x85 01`/`0x28 01` restored on exit | `UC-SY-008`, `REQ-SY-DIAG-001`, `REQ-SY-DIAG-003` |

### 2.1 Campaign Decision Flowchart

```mermaid
flowchart TD
  START["Signed manifest received"] --> SIG{"HSM signature and monotonic counter valid"}
  SIG -- "No" --> REJECT["Reject campaign and log security event"]
  SIG -- "Yes" --> CERT{"Certificate valid and not revoked"}
  CERT -- "No" --> REJECT
  CERT -- "Yes" --> RX{"RXSWIN and variant compatibility pass"}
  RX -- "No" --> REJECT
  RX -- "Yes" --> GATES{"Vehicle preconditions pass"}
  GATES --> CHK1{"Standstill parking brake and 12 V SoC above floor"}
  CHK1 -- "No" --> DEFER["Defer with retry timer and inform user"]
  CHK1 -- "Yes" --> CHK2{"Thermal window and no active safety fault"}
  CHK2 -- "No" --> DEFER
  CHK2 -- "Yes" --> CHK3{"Inactive A/B slot available"}
  CHK3 -- "No" --> DEFER
  CHK3 -- "Yes" --> STAGE["TransferData into inactive slot"]
  STAGE --> INTEG{"Chunk CRC and image hash pass"}
  INTEG -- "No" --> REVERT["RevertProcessedSwPackages and report DTC"]
  INTEG -- "Yes" --> SESS["SM RequestUpdateSession and programming session"]
  SESS --> ACT["Activate slot and write atomic commit record"]
  ACT --> REBOOT["Controlled Machine reset into new slot"]
  REBOOT --> CONF{"Secure boot and safety heartbeats confirm in window"}
  CONF -- "Yes" --> CLEAN["Cleanup phase and publish new RXSWIN status"]
  CONF -- "No" --> ROLL["Rollback to known-good slot and latch Dem EDR"]
  ROLL --> REPORT["Mark campaign failed in VHM"]
  CLEAN --> DONE["Campaign complete"]
```

Diagram 2 realises `UC-OTA-001` through `UC-OTA-008` and cites `REQ-SY-FUN-003`, `REQ-SY-SAFE-003`, `REQ-SY-CFG-002` and `REQ-SY-CFG-003`.

---

## 3. Mandatory Requirements (8 Types, 23 Rows)

All rows inherit the D8 domain requirement catalogue as single source of truth; ECU-local IDs refine rather than renumber canonical IDs. Unsourced numeric values are explicitly marked *(illustrative)* or *(assumption)*.

### 3.1 Functional Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-OTA-FUN-001` | `ECU-SY-OTA` shall gate every campaign on HSM-verified manifest signature, monotonic anti-rollback counter, non-revoked signing certificate and variant/RXSWIN compatibility before transferring any package block. | `SYS.2` / `REQ-SY-FUN-003`, `REQ-SY-SEC-001` | ASIL-B(D) / SEC · P1 | `ATP-OTA-001`, signed/unsigned/downgrade/revoked matrix HIL | `UC-OTA-001`, `UC-OTA-007` |
| `REQ-OTA-FUN-002` | The UCM Master shall stage encrypted chunks into the inactive A/B slot through `ara::com` `TransferStart`/`TransferData`/`TransferExit` with sequential `blockCounter` from `0x01` (sourced: AUTOSAR R24-11 `[SWS_UCM_00145]`) without modifying the active slot. | `SWE.1` / `REQ-SY-IF-002`, `SWS_UCM_00008` | ASIL-B / SEC · P1 | `ITP-OTA-003`, SOA interface conformance and active-slot hash comparison | `UC-OTA-002` |
| `REQ-OTA-FUN-003` | On any failed precondition the orchestrator shall defer, publish defer reason and retry schedule over SOME/IP, and inform the vehicle user before and after update execution as described in UN R156 Annex 1 item 9.4.2. | `SYS.1` / `UC-SY-004`, `REQ-SY-FUN-003` | QM / ASIL-B · P2 | `ATP-OTA-002`, battery/thermal/standstill sweep | `UC-OTA-003` |

### 3.2 Performance and Timing Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-OTA-PERF-001` | Manifest signature and certificate status verdict shall be produced within *(illustrative: 200 ms)* of receipt; campaign precondition record shall be evaluated within *(illustrative: 500 ms)*. | `SWE.1` / `REQ-SY-PERF-003`, `NFR-SDV-004` | ASIL-B / SEC · P2 | `ITP-OTA-002`, WCET analysis plus HSM latency trace | `UC-OTA-001` |
| `REQ-OTA-PERF-002` | Failed boot confirmation after activation shall restore the known-good slot within one power cycle *(illustrative: 120 s including boot, per D8 `REQ-SY-PERF-002`)* without workshop intervention. | `SYS.1` / `REQ-SY-PERF-002` | ASIL-B · P1 | `ATP-OTA-004`, power-cycle rollback bench | `UC-OTA-005` |
| `REQ-OTA-PERF-003` | `ECU-SY-OTA` shall preserve UDS response budgets *(illustrative: P2 less than 50 ms, P2* less than 5000 ms after NRC `0x78`, per D8 `REQ-SY-PERF-003`)* while a download is active; download throughput shall be capped *(assumption: below 60 percent of available Ethernet bandwidth)*. | `SWE.1` / `REQ-SY-PERF-003` | ASIL-B · P2 | `ATP-OTA-005`, concurrent download and UDS tester timing trace | `UC-OTA-002`, `UC-OTA-008` |

### 3.3 Safety Requirements (ISO 26262)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-OTA-SAFE-001` | OTA programming, reboot and rollback shall never remove the ability to perform a safe stop; whenever the safety plane loses heartbeat or detects a fault during a campaign, `ECU-SY-OTA` shall abort and request safe slot restoration. | `SYS.2` / `REQ-SY-SAFE-003` | ASIL-B(D) · P1 | `ATP-OTA-004`, `ITP-OTA-004`, safety-fault injection mid-campaign | `UC-OTA-005` |
| `REQ-OTA-SAFE-002` | Freedom from interference: `ECU-SY-OTA` shall have no direct actuator output, shall not write safety-plane state, and shall be isolated from `ECU-SY-SAFE` supply, clock and hard-wired gates; dependent failure analysis shall cover shared power, bus, thermal and key material. | `DOM` / `SYS.2` / `REQ-SY-SAFE-004` | ASIL-B(D) · P1 | `STP-OTA-003`, DFA report and FFI bench | `UC-OTA-004`, `UC-OTA-005` |
| `REQ-OTA-SAFE-003` | Any integrity, anti-rollback, boot-confirmation or commit-record failure shall select the signed known-good slot and latch timestamped evidence in `ECU-SY-EDR` and `ECU-SY-DEM`. | `SYS.2` / `REQ-SY-SAFE-003`, `REQ-SY-ENV-004` | ASIL-B(D) · P1 | `ATP-OTA-004`, `ITP-OTA-005`, power-cut during commit write | `UC-OTA-005` |

### 3.4 Security Requirements (ISO/SAE 21434 / UN R155 / UN R156)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-OTA-SEC-001` | Every manifest, Software Package and authentication tag shall be verified by `ECU-SY-HSM` using non-exportable keys and monotonic counters; tampered, replayed, downgraded or revoked packages shall be rejected before any flash erase. | `SYS.1` / `REQ-SY-SEC-001`, `REQ-SY-SEC-003` | SEC · P1 | `ATP-OTA-001`, HSM negative test suite | `UC-OTA-001`, `UC-OTA-007` |
| `REQ-OTA-SEC-002` | Backend transport shall use certificate-pinned TLS 1.3 through the connectivity gateway and in-vehicle package transfer shall be integrity-protected; `ECU-SY-OTA` shall emit timestamped security events with sync status to `ECU-SY-SOC`. | `SYS.2` / `REQ-SY-SEC-002`, `REQ-SY-SEC-004` | SEC · P1 | `ITP-OTA-003`, MITM/replay and SIEM upload test | `UC-OTA-002`, `UC-OTA-007` |
| `REQ-OTA-SEC-003` | RXSWIN integrity validation data and the set of permissible software versions per RXSWIN shall be protected against unauthorised manipulation and traced to the manufacturer auditable register (UN R156 01 series Annex 1 items 9.3.2 and 9.5). | `SYS.2` / `REQ-SY-CFG-002`, `REQ-SY-CFG-003` | SEC · P1 | `ATP-OTA-006`, register and on-vehicle RXSWIN integrity audit | `UC-OTA-006` |

### 3.5 Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-OTA-DIAG-001` | Diagnostic programming shall enter `0x10 0x02` only after `0x29` Authentication and standstill/voltage gates, apply `0x28` CommunicationControl and `0x85 02` DTC suspension on affected targets, and restore `0x85 01` / `0x28 01` on commit or rollback while preserving safety-relevant fault reporting. | `SWE.1` / `REQ-SY-DIAG-001`, `REQ-SY-DIAG-003` | ASIL-B / SEC · P1 | `ATP-OTA-005`, UDS conformance and session-restore check | `UC-OTA-004`, `UC-OTA-008` |
| `REQ-OTA-DIAG-002` | Campaign progress, active/inactive slot, confirmed RXSWIN and failure reason shall be readable through named DIDs/RIDs via `ECU-SY-DCM`; unauthenticated privileged writes shall return NRC `0x33`/`0x34`. | `SWE.1` / `REQ-SY-DIAG-001` | ASIL-B / SEC · P1 | `ATP-OTA-005`, DID/RID read and negative-response suite | `UC-OTA-003`, `UC-OTA-008` |
| `REQ-OTA-DIAG-003` | DoIP routing activation shall enforce logical-address allowlist and, where TLS is explicitly enabled *(assumption: ISO 13400-2:2025 optional TLS activated at vehicle type level)*, certificate validation before UDS dispatch. | `SYS.2` / `REQ-SY-DIAG-002` | SEC · P1 | `ATP-OTA-005`, routing-activation flood and unauthorised-address test | `UC-OTA-008` |

### 3.6 Configuration and Variant Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-OTA-CFG-001` | Campaign scope shall be selected per `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001` with A/B slots and rollback present in every variant; reduced fleet scope for `VAR-CVAN-001` is *(assumption)*. | `DOM` / `REQ-SY-CFG-001` | ASIL-B / SEC · P1 | `ATP-OTA-007`, variant configuration audit | `UC-OTA-001` |
| `REQ-OTA-CFG-002` | VIN, type-approval identity, variant coding and manifest compatibility record shall be integrity-protected and verified by `ECU-SY-UCM` and `ECU-SY-PKI` before slot activation; mismatched configuration shall block installation. | `SYS.2` / `REQ-SY-CFG-002` | ASIL-B / SEC · P1 | `ATP-OTA-001`, cross-variant image rejection test | `UC-OTA-001`, `UC-OTA-006` |
| `REQ-OTA-CFG-003` | Campaign thresholds (SoC floor, ambient window, retry cadence, boot-confirmation window, A/B margin) shall be CRC-protected calibration with last-known-good fallback; all values in this dossier are *(illustrative)* or *(assumption)* pending OEM freeze. | `DOM` / `REQ-SY-CFG-004` | QM / SEC · P2 | `ATP-OTA-007`, NVM CRC corruption and fallback test | `UC-OTA-003` |

### 3.7 Interface Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-OTA-IF-001` | `ECU-SY-OTA` shall expose campaign status, progress and verdict over SOME/IP service interfaces and consume precondition/health summaries from `ECU-SY-VHM` over SOME/IP/DDS with E2E CRC, counter and DataID protection. | `SYS.2` / `REQ-SY-IF-002` | ASIL-B · P2 | `ITP-OTA-003`, SOA conformance and E2E fault injection | `UC-OTA-002`, `UC-OTA-003` |
| `REQ-OTA-IF-002` | Package transfer to UCM shall use `ara::com` UCM service methods `TransferStart`, `TransferData`, `TransferExit`, `ProcessSwPackage`, `Activate`, `Rollback`, `RevertProcessedSwPackages`, `Cancel`, `Finish` and optional `Suspend`/`Resume` (R24-11). | `SWE.2` / `REQ-SY-IF-002`, `SWS_UCM_00385` | ASIL-B / SEC · P1 | `ITP-OTA-003`, UCM service state conformance bench | `UC-OTA-002`, `UC-OTA-004`, `UC-OTA-005` |
| `REQ-OTA-IF-003` | Safety heartbeat and safe-state status from `ECU-SY-SAFE` shall be CAN FD with E2E CRC/counter/DataID and, where configured, SecOC MAC/freshness; E2E failure shall force safe default substitution before any DCM action. | `SYS.2` / `REQ-SY-IF-001` | ASIL-D · P1 | `ITP-OTA-004`, bus fault injector | `UC-OTA-004`, `UC-OTA-005` |

### 3.8 Environmental, EMC, Thermal and Power Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-OTA-ENV-001` | The host partition shall meet UN R10 EMC and ISO 16750 / LV 124 transient, load-dump and temperature requirements; during programming, additional host power *(illustrative: 5-15 W across active targets)* and thermal headroom shall prevent thermal throttling from interrupting a session. | `HWE` / `REQ-SY-ENV-001`, `REQ-SY-ENV-003` | ASIL-B · P2 | `ATP-OTA-008`, EMC and thermal chamber campaign run | `UC-OTA-002`, `UC-OTA-004` |
| `REQ-OTA-ENV-002` | Commit records, monotonic counters and RXSWIN evidence shall survive power loss during NVM write through CRC-checked atomic double-buffered updates and last-known-good fallback; `ECU-SY-SAFE` remains powered on an independent supply domain. | `HWE` / `REQ-SY-ENV-002`, `REQ-SY-ENV-004` | ASIL-D / SEC · P1 | `ITP-OTA-005`, power-cut-at-write integration rig | `UC-OTA-005`, `UC-OTA-006` |

---

## 4. V-Model Chain (DOM → SWE.4) with Paired ATP / STP / ITP / UTP

### 4.1 Level Chain and Status Gates

| Level | Development artifact ID | Paired test artifact ID | Normative statement | ASIL / Focus | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `REQ-OTA-DOM-001` | `ATP-OTA-007` | Regulatory and OEM policy scope: UN R156 (+ 01 series), UN R155 [2025/5], ISO 24089:2023, ISO/SAE 21434:2021, ISO 26262 across `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001`. | ASIL-B(D) / SEC | `REQ-SY-DOM-001`, `REQ-SY-CFG-001` | **Status**: Approved |
| `SYS.1` | `SYS-OTA-001` | `STP-OTA-001` | Vehicle-level update goal: only authentic, compatible and safety-compatible software becomes active; safe stop preserved across every update state; user informed before and after execution. | ASIL-D / SEC | `SYS-SY-001`, `UC-OTA-001`..`008` | **Status**: Approved |
| `HAZ` | `HAZ-OTA-001` | `STP-OTA-002` | Joint HARA/TARA: hazardous loss of braking/steering during programming or reboot; tampered/downgraded image; spoofed diagnostic session; RXSWIN manipulation; ASIL allocation and TARA treatment decisions. | ASIL-D / SEC | `HAZ-SY-001`, `REQ-OTA-SAFE-001` | **Status**: Approved |
| `SYS.2` | `SYS-OTA-002` | `STP-OTA-003` | Allocation to `HPC-CENTRAL` update plane, `ECU-SY-UCM` A/B slots, `ECU-SY-HSM` trust anchor, `ECU-SY-BOOT` rollback, `ECU-SY-SAFE` independent supervisor; FTTI and FFI criteria. | ASIL-B(D) / SEC | `SYS-SY-002`, `REQ-SY-SAFE-003` | **Status**: Approved |
| `HWE` | `ARCH-OTA-HWE-001` | `ITP-OTA-001` | HPC partition plus HSM, independent safety-island supply and clock, dual A/B flash banks with unlocked margin, tamper-evident evidence storage, power-fail atomic commit support. | ASIL-D / SEC | `ARCH-SY-HWE-001`, `REQ-OTA-ENV-001` | **Status**: Approved |
| `SWE.1` | `REQ-OTA-SWE-001` | `ITP-OTA-002` | Software and SSR: signed manifest gate, precondition record, E2E checks, UCM package verification, boot confirmation, RXSWIN compatibility, Dem/EDR/SOC reporting. | ASIL-B(D) / SEC | `REQ-SY-SWE-001`, `REQ-OTA-FUN-001`..`003` | **Status**: Approved |
| `SWE.2` | `ARCH-OTA-SWC-001` | `ITP-OTA-003` | Four SWCs on AUTOSAR AP, `ara::com` ports, runnable scheduling, HSM/SM/EM/DCM/Dem interfaces and separation from safety-plane SWCs. | ASIL-B(D) / SEC | `ARCH-SY-SWC-001`, `REQ-OTA-IF-001`..`003` | **Status**: Approved |
| `SWE.3` | `MOD-OTA-001` | `UTP-OTA-001` | Module contracts: campaign gate matrix, CRC/E2E verifiers, ARA-UCM phase FSM, atomic dual-inverted commit record, RXSWIN ledger, rollback decision logic, error codes. | ASIL-B(D) / SEC | `MOD-SY-001`, `MOD-SY-002` | **Status**: Approved |
| `SWE.4` | `MOD-OTA-002` | `UTP-OTA-002` | Code-level constructs: static allocation, bounded loops, explicit initialisation, MISRA C:2025 / CERT C guards, dual-inverted commit invariant, power-fail atomic NVM update, MC/DC evidence *(assumption: 100 percent MC/DC on ASIL-B(D) safety gates)*. | ASIL-B(D) / SEC | `MOD-SY-002`, `REQ-OTA-ENV-002` | **Status**: Approved |

### 4.2 Paired Verification Specifications

| Test ID | Level | Paired dev ID | Objective | Pass criteria | Fixture | Status |
|---|---|---|---|---|---|---|
| `ATP-OTA-001` | Acceptance | `REQ-OTA-FUN-001`, `REQ-OTA-SEC-001` | Signature, anti-rollback, certificate and variant gate | Valid campaign accepted; tampered, replayed, downgraded, revoked and cross-variant packages rejected with no flash erase | HIL + signed/downgraded package set | **Status**: Approved |
| `ATP-OTA-002` | Acceptance | `REQ-OTA-FUN-003`, `REQ-OTA-IF-001` | Defer and user-information matrix | Every failed precondition defers with reason, retry timer and status broadcast; active slot unchanged | Battery/thermal/standstill HIL | **Status**: Approved |
| `ATP-OTA-003` | Acceptance | `REQ-OTA-SEC-002` | mTLS integrity and security-event reporting | Intercepted or replayed chunks rejected; timestamped event delivered to `ECU-SY-SOC` with sync status | TLS proxy + SIEM emulator | **Status**: Approved |
| `ATP-OTA-004` | Acceptance | `REQ-OTA-PERF-002`, `REQ-OTA-SAFE-001`, `REQ-OTA-SAFE-003` | Rollback and safe-stop preservation | Known-good slot active within one power cycle *(illustrative: 120 s)*; Dem/EDR evidence latched; safe-stop available throughout | Power-cycle rollback bench + safety-fault injector | **Status**: Approved |
| `ATP-OTA-005` | Acceptance | `REQ-OTA-DIAG-001`..`003`, `REQ-OTA-PERF-003` | UDS/DoIP programming gates and timing | `0x29` auth and voltage gates enforced; NRC `0x33`/`0x34` on denial; `0x85 01`/`0x28 01` restored; P2/P2* met under download load | DoIP/UDS conformance tester | **Status**: Approved |
| `ATP-OTA-006` | Acceptance | `REQ-OTA-SEC-003`, `REQ-OTA-CFG-002` | RXSWIN protection and register trace | Dedicated RXSWIN per affected Regulation verified; manipulation detected; auditable version set consistent | RXSWIN register audit rig | **Status**: Approved |
| `ATP-OTA-007` | Acceptance | `REQ-OTA-DOM-001`, `REQ-OTA-CFG-001`, `REQ-OTA-CFG-003` | Variant and calibration fallback | Correct campaign scope per variant; CRC-corrupt calibration falls back to last-known-good | Variant matrix + NVM corruption test | **Status**: Approved |
| `ATP-OTA-008` | Acceptance | `REQ-OTA-ENV-001` | Thermal and EMC campaign immunity | No thermal-throttling abort or EMC-induced commit corruption within qualified envelope | Thermal chamber + UN R10 bench | **Status**: Approved |
| `STP-OTA-001` | System | `SYS-OTA-001` | Vehicle update and user-information goals | Authentic-only activation, safe stop preserved, pre/post user notice verified | Full vehicle HIL / SIL | **Status**: Approved |
| `STP-OTA-002` | System | `HAZ-OTA-001` | HARA/TARA coverage consistency | Every ASIL-D or TARA-high hazard has TSR and control allocation | Traceability and DFA review | **Status**: Approved |
| `STP-OTA-003` | System | `SYS-OTA-002` | Cross-ECU allocation and FFI | Safety plane unaffected by OTA, IDS or DCM faults; shared-resource DFA closed | Integrated network + power fault bench | **Status**: Approved |
| `ITP-OTA-001` | Integration | `ARCH-OTA-HWE-001` | HPC/HSM/safety-island hardware boundary | Independent supply and clock, A/B bank isolation, atomic commit under power cut | Board-level fault injection | **Status**: Approved |
| `ITP-OTA-002` | Integration | `REQ-OTA-SWE-001` | E2E, SecOC and SSR interaction | CRC/counter/DataID and SecOC MAC/freshness independently enforced | Bus fault injector | **Status**: Approved |
| `ITP-OTA-003` | Integration | `ARCH-OTA-SWC-001`, `REQ-OTA-IF-001`..`002` | `ara::com` UCM service integration | Transfer sequence, dependency check, `RequestUpdateSession`, `Suspend`/`Resume` and SOA status consistent | AP integration bench | **Status**: Approved |
| `ITP-OTA-004` | Integration | `REQ-OTA-IF-003`, `REQ-OTA-SAFE-001` | Safety heartbeat interaction during programming | Missed heartbeat or E2E loss aborts campaign and preserves safe gate | Network + supervisor co-sim | **Status**: Approved |
| `ITP-OTA-005` | Integration | `REQ-OTA-ENV-002`, `REQ-OTA-SAFE-003` | Atomic NVM and rollback metadata | Commit record, counter and RXSWIN remain CRC-valid after write interruption | Power-cut integration rig | **Status**: Approved |
| `UTP-OTA-001` | Unit | `MOD-OTA-001` | Module contracts and defensive guards | Gate matrix, CRC/E2E, dual-inverted commit and error codes match module spec | C/C++ unit harness | **Status**: Approved |
| `UTP-OTA-002` | Unit | `MOD-OTA-002` | MISRA/CERT and boundary tests | Zero dynamic allocation, bounded loops, static analysis clean, branch coverage target met | Static analysis + unit tests | **Status**: Approved |

### 4.3 Status Gates and Implements-Directive Guard

1. `**Status**: Approved` on every `REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP` artifact is the promotion gate; no draft artifact may be traced as closed.
2. `Implements`-directive guard: a lower-level artifact may claim `Implements: <parent-ID>` only when the parent is Approved, the derived ID appears in the bidirectional traceability matrix below, and its paired test artifact has a pass criterion. Direct jumps from `DOM`/`SYS.1` to `MOD` without `SYS.2`/`SWE.1`/`SWE.2` are rejected.
3. Every `REQ-OTA-*` maps to at least one `ATP-OTA-*`; every `SYS-OTA-*` to `STP-OTA-*`; every `ARCH-OTA-*` to `ITP-OTA-*`; every `MOD-OTA-*` to `UTP-OTA-*`.
4. Joint functional-safety and CSMS/TARA sign-off is required for `HAZ-OTA-001`, `STP-OTA-003` and `ATP-OTA-004` because the update plane and safety plane share power, thermal and key-management resources.

### 4.4 Bidirectional Traceability Excerpt

| Use case | REQ | ATP | SYS / HAZ | STP | ARCH | ITP | MOD | UTP |
|---|---|---|---|---|---|---|---|---|
| `UC-OTA-001`, `UC-OTA-007` | `REQ-OTA-FUN-001`, `REQ-OTA-SEC-001` | `ATP-OTA-001` | `SYS-OTA-001`, `HAZ-OTA-001` | `STP-OTA-001`, `STP-OTA-002` | `ARCH-OTA-SWC-001`, `ARCH-OTA-HWE-001` | `ITP-OTA-001`, `ITP-OTA-002` | `MOD-OTA-001`, `MOD-OTA-002` | `UTP-OTA-001`, `UTP-OTA-002` |
| `UC-OTA-002`, `UC-OTA-003` | `REQ-OTA-FUN-002`, `REQ-OTA-FUN-003`, `REQ-OTA-IF-001`..`002` | `ATP-OTA-002`, `ATP-OTA-003` | `SYS-OTA-002` | `STP-OTA-003` | `ARCH-OTA-SWC-001` | `ITP-OTA-003` | `MOD-OTA-001`, `MOD-OTA-002` | `UTP-OTA-001`, `UTP-OTA-002` |
| `UC-OTA-004`, `UC-OTA-005` | `REQ-OTA-PERF-002`, `REQ-OTA-SAFE-001`..`003`, `REQ-OTA-DIAG-001` | `ATP-OTA-004`, `ATP-OTA-005` | `SYS-OTA-001`, `SYS-OTA-002`, `HAZ-OTA-001` | `STP-OTA-001`, `STP-OTA-003` | `ARCH-OTA-HWE-001`, `ARCH-OTA-SWC-001` | `ITP-OTA-004`, `ITP-OTA-005` | `MOD-OTA-001`, `MOD-OTA-002` | `UTP-OTA-001`, `UTP-OTA-002` |
| `UC-OTA-006`, `UC-OTA-008` | `REQ-OTA-SEC-003`, `REQ-OTA-CFG-001`..`003`, `REQ-OTA-DIAG-002`..`003` | `ATP-OTA-006`, `ATP-OTA-007` | `SYS-OTA-002`, `HAZ-OTA-001` | `STP-OTA-002`, `STP-OTA-003` | `ARCH-OTA-SWC-001` | `ITP-OTA-003`, `ITP-OTA-005` | `MOD-OTA-001`, `MOD-OTA-002` | `UTP-OTA-001`, `UTP-OTA-002` |

### 4.5 V-Model Development and Verification Arms

```mermaid
flowchart LR
  DOM["DOM REQ-OTA-DOM-001"] --> SYS1["SYS.1 SYS-OTA-001"]
  SYS1 --> HAZ["HAZ HAZ-OTA-001"]
  HAZ --> SYS2["SYS.2 SYS-OTA-002"]
  SYS2 --> HWE["HWE ARCH-OTA-HWE-001"]
  SYS2 --> SWE1["SWE.1 REQ-OTA-SWE-001"]
  SWE1 --> SWE2["SWE.2 ARCH-OTA-SWC-001"]
  SWE2 --> SWE3["SWE.3 MOD-OTA-001"]
  SWE3 --> SWE4["SWE.4 MOD-OTA-002"]
  DOM -. "paired" .-> A1["ATP-OTA-007"]
  SYS1 -. "paired" .-> S1["STP-OTA-001"]
  HAZ -. "paired" .-> S2["STP-OTA-002"]
  SYS2 -. "paired" .-> S3["STP-OTA-003"]
  HWE -. "paired" .-> I1["ITP-OTA-001"]
  SWE1 -. "paired" .-> I2["ITP-OTA-002"]
  SWE2 -. "paired" .-> I3["ITP-OTA-003"]
  SWE3 -. "paired" .-> U1["UTP-OTA-001"]
  SWE4 -. "paired" .-> U2["UTP-OTA-002"]
```

Diagram 3 shows bidirectional pairing for `REQ-OTA-DOM-001` through `MOD-OTA-002`.

---

## 5. SWC Partitioning and Software Architecture (SWE.2)

| Dossier SWC ID | Baseline D8 SWC refinement | Primary runnable / trigger | ASIL / SEC |
|---|---|---|---|
| `SWC-OTA-CAMP` | Refines `SWC-SY-CAMPAIGN` | `CampaignGate_Run` on manifest event; `ChunkVerify_Run` on TransferData indication | ASIL-B(D) / SEC |
| `SWC-OTA-UCMFSM` | Refines `SWC-SY-UCMACT` | `PackageProcess_Run` on verified package; `Activation_Run` on Activate call | ASIL-B(D) / SEC |
| `SWC-OTA-RBSUP` | Combines `SWC-SY-BOOTVER` interface with campaign-level `RollbackSupervise_Run` | `BootConfirm_Run` after Machine reset; `RxswinCheck_Run` on manifest and commit | ASIL-B(D) / SEC |
| `SWC-OTA-SECIF` | Refines `SWC-SY-HSMAPI` client and `SWC-SY-DCMFSM` adapter for OTA | `CryptoVerify_Run` on crypto response; `DcmAdapter_Run` on UDS indication | SEC / ASIL-B |

```mermaid
flowchart LR
  subgraph AP["AUTOSAR Adaptive Platform on HPC-CENTRAL"]
    CAMP["SWC-OTA-CAMP Campaign and Verification"]
    UCMFSM["SWC-OTA-UCMFSM A/B and ARA-UCM FSM"]
    RBSUP["SWC-OTA-RBSUP Rollback RXSWIN Safety Gate"]
    SECIF["SWC-OTA-SECIF HSM and UDS Adaptor"]
    ACOM["ara::com SOME/IP and UCM service"]
    SM["State Management and Execution Management"]
    DEM["Dem and StbM"]
  end
  subgraph SAFE["Independent Safety Plane G4"]
    SAFEG["ECU-SY-SAFE ASIL-D supervisor"]
    EDR["ECU-SY-EDR write-once evidence"]
  end
  GW["Connectivity gateway TLS 1.3"] --> CAMP
  VHM["ECU-SY-VHM precondition record"] --> CAMP
  CAMP --> SECIF
  SECIF --> HSM["ECU-SY-HSM sign verify counters"]
  CAMP --> UCMFSM
  UCMFSM --> ACOM
  UCMFSM --> SM
  UCMFSM --> RBSUP
  SECIF --> DCM["ECU-SY-DCM UDS and DoIP"]
  DCM --> DEM
  RBSUP --> BOOT["ECU-SY-BOOT A/B bootloader"]
  RBSUP --> DEM
  RBSUP --> EDR
  SAFEG -- "E2E heartbeat and abort request only" --> RBSUP
  RBSUP -- "No actuator command or safety-plane write" --> SAFE
```

Diagram 4 realises `ARCH-OTA-SWC-001` and `REQ-OTA-IF-001`..`003`.

---

## 6. Per-SWC Design (SWE.3 / SWE.4)

### 6.1 `SWC-OTA-CAMP` — Campaign & Rollout Policy / Download Verification

**Block architecture (SWE.2/SWE.3):** receives `ManifestSig`, `CertStatus`, `PreconditionVector`, `RxswinCompatibility` and `ChunkBlock` ports; runs `CampaignGate_Run` and `ChunkVerify_Run`; outputs `CampaignVerdict`, `DeferReason`, `RetryTimer`, `VerifiedPackageRef` and `SecurityEventRef`.

```mermaid
flowchart LR
  MAN["Signed manifest and certificate status"] --> GATE["CampaignGate_Run policy matrix"]
  VHM["PreconditionVector from VHM"] --> GATE
  RX["RXSWIN and variant record"] --> GATE
  HSMV["HSM signature and counter verdict"] --> GATE
  GATE --> VERD["CampaignVerdict and DeferReason"]
  VERD --> STORE["Campaign context store CRC protected"]
  CHUNK["Encrypted chunk block"] --> DECRYPT["TLS gateway decryption boundary"]
  DECRYPT --> CHK["ChunkVerify_Run CRC hash and blockCounter order"]
  STORE --> CHK
  CHK --> PASS["VerifiedPackageRef to UCM FSM"]
  CHK --> FAIL["Abort request and SecurityEventRef"]
```

Diagram 5 cites `REQ-OTA-FUN-001`..`003`, `REQ-OTA-SEC-001` and `REQ-OTA-CFG-002`.

**Download and verification sequence:**

```mermaid
sequenceDiagram
  participant BE as OEM backend
  participant GW as Connectivity gateway
  participant CAMP as SWC-OTA-CAMP
  participant SEC as SWC-OTA-SECIF
  participant HSM as ECU-SY-HSM
  participant VHM as ECU-SY-VHM
  participant UCM as SWC-OTA-UCMFSM
  BE->>GW: Signed manifest and campaign metadata over TLS 1.3
  GW->>CAMP: Manifest and certificate chain status
  CAMP->>SEC: Request signature and monotonic counter verification
  SEC->>HSM: Verify manifest signature and counter
  HSM-->>SEC: Verdict pass or reject
  SEC-->>CAMP: Verified or rejected identity
  CAMP->>VHM: Query standstill parking brake 12 V thermal health
  VHM-->>CAMP: PreconditionVector
  CAMP->>CAMP: Evaluate RXSWIN and variant compatibility
  alt All gates pass
    CAMP->>GW: Request chunk stream
    loop Each package block
      GW->>CAMP: Encrypted chunk over TLS 1.3
      CAMP->>CAMP: Check CRC hash and sequential blockCounter
      CAMP->>UCM: Forward verified block via ara::com TransferData
    end
    CAMP->>GW: Transfer complete and progress status SOME/IP
  else Gate or chunk failure
    CAMP->>UCM: Abort and RevertProcessedSwPackages
    CAMP->>SEC: Emit timestamped security or defer event
  end
```

Diagram 6 cites `UC-OTA-001`, `UC-OTA-002`, `UC-OTA-003`, `REQ-OTA-FUN-001`..`003`.

**Campaign policy state machine:**

```mermaid
stateDiagram-v2
  [*] --> IDLE
  IDLE --> MANIFEST_CHECK: Signed manifest received
  MANIFEST_CHECK --> REJECTED: Signature counter or certificate invalid
  MANIFEST_CHECK --> POLICY_CHECK: HSM verdict pass
  POLICY_CHECK --> REJECTED: RXSWIN or variant mismatch
  POLICY_CHECK --> DEFERRED: Precondition or thermal gate fail
  DEFERRED --> POLICY_CHECK: Retry timer elapsed
  POLICY_CHECK --> DOWNLOADING: All gates pass and user informed
  DOWNLOADING --> VERIFYING: TransferExit received
  VERIFYING --> REJECTED: Chunk CRC or image hash fail
  VERIFYING --> READY: Image integrity tag verified
  READY --> IDLE: Package handed to SWC-OTA-UCMFSM
  REJECTED --> IDLE: Evidence latched and campaign closed
```

Diagram 7 cites `REQ-OTA-FUN-001`..`003`, `REQ-OTA-SEC-003`.

**Inputs / outputs, scheduling, calibration:**

| Interface | Name | Type / protection | Notes |
|---|---|---|---|
| Input | `ManifestSig`, `CertStatus`, `MonotonicCounter` | HSM verdict struct, SEC | Consumed only via `SWC-OTA-SECIF` |
| Input | `PreconditionVector` | SOME/IP + E2E CRC/counter/DataID | Standstill, parking brake, 12 V SoC, thermal, health |
| Input | `RxswinCompatibility` | Signed record | Per affected Regulation No. X |
| Input | `ChunkBlock` | TLS 1.3 protected stream | `blockCounter` from `0x01` (sourced: R24-11) |
| Output | `CampaignVerdict`, `DeferReason`, `VerifiedPackageRef`, `SecurityEventRef` | `ara::com` / Dem / SOC | No actuator path |

- **Scheduling:** `CampaignGate_Run` event-triggered on manifest/retry with WCET *(illustrative: 20 ms)*; `ChunkVerify_Run` event-triggered per block with WCET *(illustrative: 8 ms per 64 KiB block)*; periodic `PreconditionPoll_Run` *(illustrative: 1000 ms)* on AP task with lower priority than safety heartbeat consumers.
- **Calibration (all *(illustrative)* / *(assumption)*):** 12 V SoC floor 30 percent *(assumption)*; ambient window -20 to +65 degC *(illustrative)*; retry cadence 15 min with maximum 12 retries *(illustrative)*; downlink cap below 60 percent Ethernet bandwidth *(assumption)*; campaign timeout 30 min *(illustrative)*; failed-authentication threshold 3 attempts *(illustrative)*. All constants CRC-protected with last-known-good fallback per `REQ-OTA-CFG-003`.

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* / UDS |
|---|---|---|---|
| Manifest signature or counter invalid | HSM verdict `SY_E_SIG` / `SY_E_ROLLBACK` | Reject before download; emit security event | `U3001-87` *(illustrative)*; `0x19` readout; no privileged session |
| Revoked or expired signing certificate | PKI status check `SY_E_CERT` | Reject campaign; key-rotation alert to `ECU-SY-SOC` | `U3002-87` *(illustrative)*; `0x29` auth denial NRC `0x34` |
| Precondition fail | Gate matrix `SY_E_PRECOND` | Defer with reason and retry timer; active slot untouched | Informational DID *(illustrative: 0xF19A)*; no DTC maturity |
| Chunk CRC / hash / `blockCounter` ordering fault | `ChunkVerify_Run` `SY_E_CHUNK` | Abort transfer; `RevertProcessedSwPackages`; Dem event | `U3003-87` *(illustrative)*; NRC `0x78` then `0x31` on failed routine |
| Lost upstream frames from gateway | E2E / TLS session timeout | Generic loss report rather than attributing absence to an ECU | `U0140-87` (FTB 0x87) per D8 `REQ-SY-DIAG-004` |

### 6.2 `SWC-OTA-UCMFSM` — A/B Slot & ARA-UCM State Machine

**Block architecture:** wraps AUTOSAR AP R24-11 UCM three phases — Preparation, Activation, Cleanup — and A/B inactive-slot bookkeeping. Inputs: `VerifiedPackageRef`, `SlotHeader[A/B]`, `DependencyModel`, `SMUpdateSessionVerdict`. Outputs: `TransferStart/Data/Exit`, `ProcessSwPackage`, `Activate`, `RevertProcessedSwPackages`, `Rollback`, `Cancel`, `Finish`, `CommitFlag` (dual-inverted), `ProgressStatus`.

```mermaid
flowchart LR
  PKG["VerifiedPackageRef"] --> PREP["Preparation phase ProcessSwPackage"]
  SLOT["SlotHeader A and B plus free margin"] --> PREP
  DEP["Runtime dependency model"] --> PREP
  PREP --> RES["Resource check and inactive slot write"]
  RES --> ACT["Activation phase dependency check"]
  ACT --> SM["State Management RequestUpdateSession"]
  SM --> VER["EM Verify state and installation validation"]
  VER --> COMMIT["Atomic dual-inverted commit record"]
  VER --> REVERT["RevertProcessedSwPackages or Rollback"]
  COMMIT --> CLEAN["Cleanup phase Finish and package delete"]
  REVERT --> CLEAN
  CLEAN --> STATUS["ProgressStatus over SOME/IP"]
```

Diagram 8 cites `REQ-OTA-FUN-002`, `REQ-OTA-IF-002`, `REQ-OTA-ENV-002` and AUTOSAR R24-11 UCM 7.2.2/7.2.3.

**Activation sequence with State Management and rollback:**

```mermaid
sequenceDiagram
  participant CAMP as SWC-OTA-CAMP
  participant UCM as SWC-OTA-UCMFSM
  participant ARA as ARA-UCM Functional Cluster
  participant SM as State Management
  participant EM as Execution Management
  participant BOOT as ECU-SY-BOOT
  participant DEM as ECU-SY-DEM
  CAMP->>UCM: VerifiedPackageRef and activation request
  UCM->>ARA: TransferStart and TransferData blocks
  ARA-->>UCM: transferState kTransferred after TransferExit
  UCM->>ARA: ProcessSwPackage
  ARA-->>UCM: kProcessing or kProcessingFailed
  UCM->>ARA: Activate
  ARA->>ARA: Check SoftwareCluster runtime dependencies
  ARA->>SM: RequestUpdateSession
  SM-->>ARA: Accepted or kRejected
  alt Session accepted
    SM->>EM: Change FunctionGroup states and Verify
    EM-->>SM: Dependencies satisfied or error
    alt Verification pass
      UCM->>BOOT: Write CRC-checked dual-inverted commit flag
      UCM->>ARA: Finish and delete activated package
      ARA-->>UCM: updateState kPreparing
    else Verification error or session rejected
      ARA-->>UCM: Rollback triggered
      UCM->>DEM: Report activation failure DFC
    end
  else Session rejected
    ARA-->>UCM: ApplicationError kUpdateSessionRejected
    UCM->>ARA: RevertProcessedSwPackages
  end
```

Diagram 9 cites `UC-OTA-004`, `REQ-OTA-IF-002`, `SWS_UCM_00257`, `SWS_UCM_00258`, `SWS_UCM_00024`.

**ARA-UCM and A/B slot state machine:**

```mermaid
stateDiagram-v2
  [*] --> kPreparing
  kPreparing --> kTransferring: TransferStart
  kTransferring --> kTransferred: TransferExit
  kTransferred --> kProcessing: ProcessSwPackage
  kProcessing --> kProcessingFailed: Cancel or CRC fault
  kProcessingFailed --> kPreparing: RevertProcessedSwPackages
  kProcessing --> kActivating: Activate and dependency check pass
  kActivating --> kPreparing: RequestUpdateSession kRejected
  kActivating --> kActivated: EM Verify pass and commit flag written
  kActivating --> kRollback: EM Verify error
  kActivated --> kCleaningUp: Finish
  kRollback --> kCleaningUp: Known-good slot restored
  kCleaningUp --> kPreparing: Cleanup complete
```

Diagram 10 maps directly to AUTOSAR AP R24-11 UCM update states and `REQ-OTA-IF-002`.

**Inputs / outputs, scheduling, calibration:**

| Interface | Name | Type / protection | Notes |
|---|---|---|---|
| Input | `VerifiedPackageRef`, `DependencyModel` | Signed manifest + SoftwareCluster metadata | UCM cannot protect against out-of-band downgrade (R24-11 4.1) |
| Input | `SMUpdateSessionVerdict` | `ara::com` SM `UpdateRequest` result | `kRejected` forces return to `kPreparing` |
| Output | `CommitFlag` | Dual-inverted CRC-checked pair | Power-fail atomic; paired with monotonic counter |
| Output | `ProgressStatus`, `RollbackRequest` | SOME/IP / BOOT interface | Reported to `ECU-SY-VHM` and `ECU-SY-BOOT` |

- **Scheduling:** `PackageProcess_Run` event-triggered with WCET *(illustrative: 50 ms per activation step, excluding flash write)*; `Suspend`/`Resume` supported for `kPreparing` and `kCleaningUp` per R24-11 `[SWS_UCM_00387]`; flash programming executed in bounded chunks *(illustrative: 64 KiB per task slice)* to protect UDS P2/P2*.
- **Calibration (all *(illustrative)* / *(assumption)*):** A/B slot size at least 2x active image *(assumption)*; unlocked free margin 20 percent *(assumption)*; commit-record write retry 3 *(illustrative)*; activation state timeout 600 s *(illustrative)*; erase-slice yield 5 ms *(illustrative)*.

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* / UDS |
|---|---|---|---|
| Runtime dependency conflict | SoftwareCluster dependency check / EM Verify error | `Rollback`, report `FAILED` to `UCM_UPDATE_SESSION_REJECTED` production error | `U3004-87` *(illustrative)*; NRC `0x31` on `0x31` routine |
| Update session rejected | `RequestUpdateSession` `kRejected` | Transition `kActivating` to `kPreparing`; `RevertProcessedSwPackages` | `U3005-87` *(illustrative)*; `0x19` readout |
| `cannotBeRemoved` cluster removal attempt | `[SWS_UCM_00245]` | Reject with `ApplicationError kSwclRemovalDenied` | Reject with NRC `0x22` / `0x31` *(illustrative)* |
| Power loss during commit write | Dual-inverted pair or CRC mismatch | Select known-good slot via `ECU-SY-BOOT` | `U3006-87` *(illustrative)*; EDR latch |
| Storage exhaustion during programming | Resource check before `ProcessSwPackage` | Abort with active slot untouched | `U3007-87` *(illustrative)*; NRC `0x31` |

### 6.3 `SWC-OTA-RBSUP` — Rollback / RXSWIN & Safety Gate Supervision

**Block architecture:** supervises boot confirmation after activation, evaluates `ECU-SY-SAFE` heartbeats and E2E status, checks RXSWIN assignment and integrity validation data for affected type approvals (UN R156 01 series), and drives rollback requests plus Dem/EDR evidence latching. It never writes safety-plane state or asserts an actuator.

```mermaid
flowchart LR
  BOOT["ECU-SY-BOOT slot header and measured boot"] --> CONF["BootConfirm_Run"]
  SAFE["ECU-SY-SAFE E2E heartbeat and abort"] --> CONF
  CONF --> WIN{"Confirm within boot window"}
  WIN -- "Yes" --> RX["RxswinCheck_Run register and version set"]
  WIN -- "No" --> RB["Rollback request to known-good slot"]
  RX --> VAL{"RXSWIN valid for all affected approvals"}
  VAL -- "No" --> RB
  VAL -- "Yes" --> COMMIT["Confirm active slot and update VHM status"]
  RB --> EDR["EdrLatchReq and Dem_ReportErrorStatus"]
  COMMIT --> EDR
  EDR --> VHM["Campaign result over SOME/IP"]
```

Diagram 11 cites `REQ-OTA-SAFE-001`..`003`, `REQ-OTA-SEC-003`, `REQ-OTA-PERF-002`.

**Rollback and evidence sequence:**

```mermaid
sequenceDiagram
  participant SAFE as ECU-SY-SAFE
  participant BOOT as ECU-SY-BOOT
  participant RB as SWC-OTA-RBSUP
  participant UCM as SWC-OTA-UCMFSM
  participant DEM as ECU-SY-DEM
  participant EDR as ECU-SY-EDR
  participant VHM as ECU-SY-VHM
  BOOT->>RB: Measured boot result and active slot ID
  loop Boot confirmation window
    SAFE->>RB: E2E protected heartbeat and safe-state status
  end
  alt Heartbeats and safety checks pass
    RB->>RB: Verify RXSWIN for every affected Regulation
    RB->>UCM: Confirm activation and publish success
    RB->>EDR: Latch normal confirmation evidence
  else Heartbeat loss E2E fault or boot failure
    SAFE->>RB: Abort campaign request with FTTI bound
    RB->>BOOT: Select signed known-good slot
    RB->>UCM: Rollback request
    RB->>DEM: Report failure DFC with freeze frame
    RB->>EDR: Latch write-once authenticated snapshot
    RB->>VHM: Mark campaign failed
  end
```

Diagram 12 cites `UC-OTA-005`, `UC-OTA-006`, `REQ-SY-SAFE-003`, `REQ-SY-IF-001`.

**Boot-confirmation and RXSWIN state machine:**

```mermaid
stateDiagram-v2
  [*] --> AWAIT_BOOT
  AWAIT_BOOT --> VERIFY_BOOT: Secure boot signature pass
  AWAIT_BOOT --> ROLLBACK: Secure boot or counter fail
  VERIFY_BOOT --> CONFIRM_WINDOW: Heartbeats E2E valid
  VERIFY_BOOT --> ROLLBACK: Safety plane abort or E2E loss
  CONFIRM_WINDOW --> RXSWIN_CHECK: Boot confirmation within window
  CONFIRM_WINDOW --> ROLLBACK: Confirmation timeout
  RXSWIN_CHECK --> ACTIVE_CONFIRMED: All affected RXSWINs valid
  RXSWIN_CHECK --> ROLLBACK: Missing or manipulated RXSWIN
  ROLLBACK --> EVIDENCE_LATCHED: Known-good slot restored and Dem EDR updated
  ACTIVE_CONFIRMED --> EVIDENCE_LATCHED: Confirmation evidence latched
  EVIDENCE_LATCHED --> [*]
```

Diagram 13 realises `REQ-OTA-SAFE-003`, `REQ-OTA-SEC-003`, `REQ-OTA-PERF-002`.

**Inputs / outputs, scheduling, calibration:**

| Interface | Name | Type / protection | Notes |
|---|---|---|---|
| Input | `SlotHeader[A/B]`, `MeasuredBootResult` | HSM-verified bootloader output | From `ECU-SY-BOOT` |
| Input | `ZoneHeartbeat[4]`, `E2EStatus` | CAN FD E2E CRC/counter/DataID + SecOC | Domain heartbeat period *(illustrative: 20 ms, three-miss window)* |
| Input | `RxswinRegister` | Integrity-protected signed record | Manufacturer auditable register per UN R156 01 series |
| Output | `RollbackRequest`, `ConfirmVerdict`, `EdrLatchReq`, `DemEventRef` | BOOT / UCM / EDR / Dem | Safety evidence only; no actuator command |

- **Scheduling:** `BootConfirm_Run` triggered on reset and every *(illustrative: 100 ms)* until confirmed; `RxswinCheck_Run` triggered on manifest, pre-activation and post-boot; WCET *(illustrative: 10 ms)*.
- **Calibration (all *(illustrative)* / *(assumption)*):** boot-confirmation window 120 s including boot *(illustrative, per D8 `REQ-SY-PERF-002`)*; supervised heartbeat period 20 ms, three-miss limit, gate assertion 20 ms *(illustrative, per D8 `REQ-SY-PERF-001`)*; RXSWIN cache TTL 24 h *(assumption)*; rollback attempt limit 2 *(illustrative)*.

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* / UDS |
|---|---|---|---|
| Boot confirmation timeout | `CONFIRM_WINDOW` expiry | `Rollback`, latch Dem/EDR, report VHM | `U3008-87` *(illustrative)*; `0x19` freeze frame |
| Safety heartbeat loss or E2E failure during campaign | Three-miss window or CRC/counter/DataID fault | Abort campaign, known-good slot, safety plane asserts independent gate | `U3009-87` *(illustrative)*; safety DFC per `REQ-SY-SAFE-002` |
| RXSWIN missing or integrity mismatch | `RxswinCheck_Run` `SY_E_RXSWIN` | Block activation or roll back; security event to `ECU-SY-SOC` | `U3010-87` *(illustrative)*; `0x29` auth gate for any read of protected register |
| Flash bit-rot / slot header CRC fault | `ECU-SY-BOOT` header check | Select known-good signed slot | `U3011-87` *(illustrative)*; EDR latch |

### 6.4 `SWC-OTA-SECIF` — HSM Verification & Diagnostic Interface Adaptor

**Responsibility:** sole gateway to `ECU-SY-HSM` sign/verify, monotonic counter and certificate status APIs (private keys never exported) and to `ECU-SY-DCM` for UDS programming-session gating, `0x29` Authentication, DID/RID campaign status and security-event reporting.

**HSM and diagnostic programming sequence:**

```mermaid
sequenceDiagram
  participant TST as External tester
  participant DCM as ECU-SY-DCM
  participant SEC as SWC-OTA-SECIF
  participant HSM as ECU-SY-HSM
  participant PKI as ECU-SY-PKI
  participant CAMP as SWC-OTA-CAMP
  TST->>DCM: DoIP routing activation and UDS 0x10 0x02
  DCM->>SEC: Request programming gate check
  SEC->>HSM: Verify 0x29 Authentication challenge proof
  SEC->>PKI: Query certificate revocation status
  alt Auth pass and certificate valid
    SEC->>DCM: Standstill and voltage pass programming allowed
    DCM->>CAMP: Grant programming session with 0x28 and 0x85 02
    CAMP->>SEC: Verify staged package signature and counter
    SEC->>HSM: Verify package integrity tag and counter increment
    HSM-->>SEC: Verified and counter updated
    SEC-->>CAMP: Package release token
    DCM->>TST: Restore 0x85 01 and 0x28 01 on commit or rollback
  else Auth denied or certificate revoked
    DCM-->>TST: NRC 0x33 or 0x34
    SEC->>SEC: Emit timestamped security event
  end
```

Diagram 14 cites `UC-OTA-007`, `UC-OTA-008`, `REQ-OTA-DIAG-001`..`003`, `REQ-OTA-SEC-001`..`002`.

**Diagnostic authentication and session state machine:**

```mermaid
stateDiagram-v2
  [*] --> DEFAULT_SESSION
  DEFAULT_SESSION --> AUTH_PENDING: UDS 0x10 0x02 or 0x29 challenge
  AUTH_PENDING --> AUTHENTICATED: HSM proof pass and certificate valid
  AUTH_PENDING --> DENIED: Invalid proof or revoked certificate
  DENIED --> DEFAULT_SESSION: NRC 0x33 or 0x34 and security event
  AUTHENTICATED --> PROGRAMMING: Standstill and voltage gates pass
  AUTHENTICATED --> DEFAULT_SESSION: Gate fail with NRC 0x22
  PROGRAMMING --> SUSPENDED_COM: UDS 0x28 and 0x85 02 applied
  SUSPENDED_COM --> RESTORING: Commit or rollback complete
  RESTORING --> DEFAULT_SESSION: UDS 0x85 01 and 0x28 01 restored
  DEFAULT_SESSION --> DEFAULT_SESSION: P2 or S3 timeout
```

Diagram 15 cites `REQ-SY-DIAG-001`, `REQ-SY-DIAG-003`, `REQ-OTA-DIAG-001`, `REQ-OTA-IF-003`.

**Inputs / outputs, scheduling, calibration:**

| Interface | Name | Type / protection | Notes |
|---|---|---|---|
| Input | `SignVerifyReq`, `MonotonicCounterRead` | Internal HSM API | HSM key handles only; no private key export |
| Input | `AuthChallenge`, `AuthResponse`, `SessionLevel` | UDS `0x29` over `ECU-SY-DCM` | `0x27` legacy only where explicitly configured *(assumption)* |
| Output | `VerifyVerdict`, `CounterValue`, `SecurityEventRef`, `NrcCode` | `ara::com` / Dem / `ECU-SY-SOC` | Timestamped with StbM sync status |

- **Scheduling:** `CryptoVerify_Run` event-triggered with WCET *(illustrative: 30 ms for signature verification, HSM-dependent)*; `DcmAdapter_Run` event-triggered on UDS indication with P2/P2* budget *(illustrative: 50 ms / 5000 ms)*.
- **Calibration (all *(illustrative)* / *(assumption)*):** failed-auth lockout threshold 3 attempts *(illustrative)*; lockout duration 15 min *(illustrative)*; `0x29` certificate validity leeway 0 s *(assumption)*; security-event retention 180 days *(assumption)*; P2 timeout 50 ms and P2* 5000 ms *(illustrative)*.

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* / UDS |
|---|---|---|---|
| Private key extraction attempt or HSM error | HSM API error `SY_E_HSM` | Deny verification; lock privileged services; SOC alert | `U3012-87` *(illustrative)*; NRC `0x34` |
| Replay or revoked certificate | Counter regression / PKI revocation list | Reject package and session; increment failed-auth counter | `U3002-87` *(illustrative)*; NRC `0x33`/`0x34` |
| DoIP routing activation flood | Allowlist and rate limit | Token-bucket drop; safety allowlist untouched | Security event to `ECU-SY-SOC`; NRC `0x33` *(illustrative)* |
| Missing timestamp synchronisation | StbM sync status invalid | Buffer event with sync status flag; store-and-forward upload | Diagnostic DID *(illustrative: 0xF19B)* |

### 6.5 SWE.3 Module Contract and SWE.4 Code-Level Pattern (`MOD-OTA-001` / `MOD-OTA-002`)

**`MOD-OTA-001` module contract (campaign gate and atomic commit):**
- Ports: `ManifestSig`, `CertStatus`, `MonotonicCounter`, `PreconditionVector`, `RxswinValid`, `SlotHeader[A/B]`, `CommitFlagPos`, `CommitFlagInv`, `CommitCrc`, `DemEventRef`, `EdrLatchReq`.
- Internal data: static campaign FSM state, double-buffered commit record with CRC, monotonic counter shadow, static precondition bitmask, bounded chunk counter, dual-inverted commit invariant `CommitFlagPos == (uint32)~CommitFlagInv`.
- Return codes: `SY_OK`, `SY_E_SIG`, `SY_E_ROLLBACK`, `SY_E_CERT`, `SY_E_PRECOND`, `SY_E_RXSWIN`, `SY_E_CHUNK`, `SY_E_SLOT_CRC`, `SY_E_AUTH_DENIED`, `SY_E_TIMEOUT`. Every non-`SY_OK` path leaves the active slot untouched, restores `0x85 01` / `0x28 01` where a programming session was active, reports a Dem/DFC entry and emits a timestamped security event.

**`MOD-OTA-002` SWE.4 illustrative defensive guard (static allocation, bounded loops, dual-inverted commit, MISRA C:2025 / CERT C aligned):**

```c
/* SWE.4 illustrative ASIL-B(D) commit guard: static allocation, bounded loops */
#define OTA_SLOT_COUNT 2U
#define OTA_COMMIT_ASSERT 0xA5A55A5AU

typedef struct {
    uint32 commit_pos;
    uint32 commit_inv;
    uint32 commit_crc;
    uint32 counter_shadow;
    uint8  active_slot;
    uint8  precond_mask;
} OtaCommitState;

static OtaCommitState ota_state; /* explicit zero-init at boot */

uint8 Ota_CheckAndArmCommit(const OtaCommitRecord *rec, uint32 hsm_counter) {
    uint8 slot;
    uint8 crc_ok = 0U;

    if ((rec == NULL) || (hsm_counter <= ota_state.counter_shadow)) {
        return SY_E_ROLLBACK;
    }
    for (slot = 0U; slot < OTA_SLOT_COUNT; ++slot) {
        if (rec->slot_crc[slot] == Ota_Crc32Calc(&rec->slot_meta[slot])) {
            crc_ok = 1U;
        }
    }
    if ((crc_ok == 0U) ||
        (rec->commit_pos != (uint32)(~rec->commit_inv)) ||
        (rec->commit_pos != OTA_COMMIT_ASSERT)) {
        (void)Dem_ReportErrorStatus(OTA_DFC_SLOT_CRC, DEM_EVENT_STATUS_FAILED);
        (void)Edr_LatchRequest();
        return SY_E_SLOT_CRC;
    }
    ota_state.commit_pos = rec->commit_pos;
    ota_state.commit_inv = (uint32)(~OTA_COMMIT_ASSERT);
    ota_state.commit_crc = Ota_Crc32Calc(&ota_state.commit_pos);
    ota_state.counter_shadow = hsm_counter;
    ota_state.active_slot = rec->inactive_slot;
    return SY_OK;
}
```

Code-level rules: no dynamic allocation; bounded `for` loops over compile-time constant `OTA_SLOT_COUNT`; explicit initialisation; CRC and HSM monotonic counter verified before any flash erase or commit; dual-inverted storage checked before state transition; no security-plane crypto call inside the safety-plane abort path; no direct actuator output; unit verification `UTP-OTA-002`.

---

## 7. Cross-Cutting Matrix: FFI, Diagnostics and Calibration Ledger

| Concern | Control | Verification | Trace |
|---|---|---|---|
| Freedom from interference | No actuator path from update plane; independent supply/clock on `ECU-SY-SAFE`; E2E + SecOC on heartbeat; no safety-plane writes | `STP-OTA-003`, `ITP-OTA-004` | `REQ-OTA-SAFE-002`, `REQ-SY-SAFE-004` |
| Anti-rollback and downgrade protection | HSM monotonic counters plus UCM downgrade protection `[SWS_UCM_00103]`; out-of-band cluster update excluded by configuration policy | `ATP-OTA-001`, `ITP-OTA-003` | `REQ-OTA-SEC-001`, `REQ-OTA-CFG-002` |
| RXSWIN integrity | Dedicated RXSWIN per affected Regulation No. X; protected on vehicle; auditable manufacturer register; only affected RXSWINs change | `ATP-OTA-006` | `REQ-OTA-SEC-003`, `REQ-OTA-CFG-002` |
| Diagnostic restoration | `0x10 0x02` -> `0x28` / `0x85 02` -> commit or rollback -> `0x85 01` / `0x28 01`; safety-relevant fault reporting never suppressed | `ATP-OTA-005` | `REQ-OTA-DIAG-001`, `REQ-SY-DIAG-003` |
| Power-fail atomicity | CRC-checked double-buffered commit record and dual-inverted flags; known-good slot fallback | `ITP-OTA-005` | `REQ-OTA-ENV-002`, `REQ-OTA-SAFE-003` |
| Open calibration ledger | SoC floor, ambient window, retry cadence, boot window, A/B margin, heartbeat FTTI, DTC numbering, freeze-frame content, SIEM schema, HSM family and key-rotation interval | Pending OEM CSMS/SUMS and HARA/TARA freeze | `REQ-OTA-CFG-003`; all figures *(illustrative)* or *(assumption)* |

---

## Reality Cross-Check

- **UN R156 and the 01 series of amendments:** UN R156 requires a certified Software Update Management System (SUMS), secure and safe update execution, user information before and after an update (Annex 1 item 9.4.2), and protection of RXSWIN against unauthorised manipulation (01 series Annex 1 item 9.3.2). The 01 series inserts paragraph 7.1.1.3 requiring a dedicated RXSWIN for every Regulation No. X type approval affected by a software update, and paragraph 7.1.4 forbidding updates to registered 01-series vehicles unless every assessed approval has an RXSWIN ([ECE/TRANS/WP.29/2025/142](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf), accessed 2026-12-26). The depositary notification confirms the amendments became binding as of 4 June 2026 ([C.N.237.2026.TREATIES-XI.B.16.156](https://treaties.un.org/doc/Publication/CN/2026/CN.237.2026-Eng.pdf), accessed 2026-12-26); transitional provisions in paragraph 13 set 1 September 2028 and 1 September 2030 milestones. The 2026 interpretation guidance clarifies that RXSWIN information is stored at the manufacturer, that only affected RXSWINs change, and that ISO 24089:2023 is supportive rather than mandatory ([ECE/TRANS/WP.29/2026/46](https://unece.org/sites/default/files/2026-06/ECE-TRANS-WP.29-2026-46e.pdf), accessed 2026-12-26). `SWC-OTA-RBSUP` therefore performs compatibility verification against a signed RXSWIN record rather than assuming an on-vehicle RXSWIN is universally mandated.
- **ISO 24089:2023 (+ Amd 1:2024):** specifies software update engineering requirements and recommendations at organisational and project level for vehicles, vehicle systems, ECUs, infrastructure and the assembly/deployment of update packages; it does not prescribe specific technologies ([ISO 24089:2023](https://www.iso.org/standard/77796.html), accessed 2026-12-26). This explains why `ECU-SY-OTA` carries campaign policy, compatibility and evidence artifacts in addition to transport security.
- **AUTOSAR AP R24-11 UCM:** the UCM functional cluster is responsible for version reporting, receiving and buffering updates, resource checks, installation, outcome validation and rollback, exposing its functionality via `ara::com` service interfaces ([SWS UCM](https://autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf), accessed 2026-12-26). Its documented limitations are decisive: UCM does **not** initiate the update process, does **not** manage the backend download, does **not** expose diagnostic services, and does **not** enforce authentication, access control, confidentiality or DoS protection; it also cannot protect against downgrading if alternative update paths exist. Thus treating `ECU-SY-OTA` as "UCM Master" means the orchestrator/Campaign layer supplies those missing controls, while ARA-UCM supplies Preparation/Activation/Cleanup phases, `RequestUpdateSession` with State Management, `RevertProcessedSwPackages` (pre-activation) versus `Rollback` (post-activation), and R24-11 `Suspend`/`Resume`.
- **ISO/SAE 21434:2021:** provides technology-agnostic cybersecurity risk management across concept, product development, production, operations and maintenance (including updates) and decommissioning, with TARA methods in Clause 15 and a normative reference to ISO 26262-3:2018; it is complementary to functional safety rather than a substitute ([ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), accessed 2026-12-26). The standard entered systematic review in 2026 with a revision in development, so TARA treatment decisions should be re-checked against the revision when published.
- **UDS / DoIP boundary:** `0x29` Authentication was added in ISO 14229-1:2020; DoIP ISO 13400-2:2025 defines **optional** TLS, so TLS activation on the diagnostic transport remains an explicit *(assumption)* at vehicle type level, consistent with D8 `REQ-SY-DIAG-002`.
- **Contradictions and unresolved gaps:** no single ECU or firewall rule is itself UN R156/R155 certified — approval applies to the vehicle type and manufacturer SUMS/CSMS. `ECU-SY-OTA` and `ECU-SY-UCM` are architectural functions on `HPC-CENTRAL` rather than necessarily discrete physical boxes. OEM HARA/TARA, SUMS certification evidence, HSM silicon selection, exact FTTI/WCET budgets, DTC allocation, EDR thresholds, RXSWIN register contents, A/B partition sizes, campaign power/SoC floor and SIEM event schema remain open; all numeric values in this dossier except standard-sourced citations are *(illustrative)* or *(assumption)*.
`ECU-SY-OTA` A/B activation, anti-rollback and campaign gates are anchored in `W6-003`, `W6-005`, `W6-006`, `W6-026`, `G3-017`, `G3-018` and `W4-016`.

## References

1. UNECE, *Proposal for a new 01 series of amendments to UN Regulation No. 156 (Software Update and Software Update Management System)*, ECE/TRANS/WP.29/2025/142 — <https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf> — accessed 2026-12-26.
2. United Nations Depositary, *C.N.237.2026.TREATIES-XI.B.16.156 — Amendments to UN Regulation No. 156 (entry into force 4 June 2026)* — <https://treaties.un.org/doc/Publication/CN/2026/CN.237.2026-Eng.pdf> — accessed 2026-12-26.
3. UNECE, *Proposal for amendments to the Interpretation Document for UN Regulation No. 156*, ECE/TRANS/WP.29/2026/46 — <https://unece.org/sites/default/files/2026-06/ECE-TRANS-WP.29-2026-46e.pdf> — accessed 2026-12-26.
4. UNECE, *UN Regulation No. 156 — Software update and software update management system* — <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update> — accessed 2026-12-26.
5. ISO, *ISO 24089:2023 — Road vehicles — Software update engineering* (including Amd 1:2024) — <https://www.iso.org/standard/77796.html> — accessed 2026-12-26.
6. AUTOSAR, *Specification of Update and Configuration Management*, AUTOSAR AP R24-11 — <https://autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf> — accessed 2026-12-26.
7. AUTOSAR, *Requirements on Update and Configuration Management*, AUTOSAR AP R24-11 — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_RS_UpdateAndConfigurationManagement.pdf> — accessed 2026-12-26.
8. ISO/SAE, *ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering* — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26.
9. ISO, *ISO 14229-1:2020 — Unified diagnostic services (UDS), application layer* — <https://www.iso.org/standard/72439.html> — accessed 2026-12-26.
10. AUTOSAR, *Classic and Adaptive Platform specifications (DCM, Dem, SecOC, UCM)* — <https://www.autosar.org/standards/> — accessed 2026-12-26.
[Frozen research evidence index](../../../research/KNOWLEDGE_INDEX.md)

