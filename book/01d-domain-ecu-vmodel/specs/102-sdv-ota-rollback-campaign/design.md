# Module and Code-Level Design: 102 — SDV OTA Software Campaign, A/B Rollback and RXSWIN Gate

**Feature Branch**: `research/domain-ecu-vmodel-deep-research`  
**Feature ID**: `102-sdv-ota-rollback-campaign`  
**Created**: 2026-12-26  
**Status**: Approved  
**V-Model Levels**: SWE.2 (SWC architecture) · SWE.3 (module design) · SWE.4 (code-level design)  
**Upstream**: [specification.md](specification.md) · [plan.md](plan.md) · [tasks.md](tasks.md) · [traceability-matrix.md](traceability-matrix.md) · [level-chain.md](level-chain.md)  
**Canonical baseline**: [ecu-master-catalogue.md](../../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) (153 entries)

---

## 1. Design Scope and Invariants

This document realises `ARCH-OTA-001..010` and `MOD-OTA-001..010` for the nine primary canonical entries (`ECU-SY-OTA`, `ECU-SY-SEC`, `ECU-NW-CGW`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `HPC-CENTRAL`, `ECU-IF-TEL`) and their supporting D8/D7/D5 partners.

**Invariant 1 — RXSWIN before bytes.** No package chunk may be transferred to a registered 01-series vehicle unless `SWC-OTA-RXSWIN` has verified a dedicated RXSWIN for every Regulation X type approval assessed by the SUMS process (UN R156 01 series `7.1.1.3` and `7.1.4`, in force 2026-06-04). This is enforced in `MOD-OTA-006` and re-checked in `MOD-OTA-009` before any activation commit.

**Invariant 2 — Active slot immutable during staging.** All writes target the inactive A/B slot; the active slot, immutable bootloader and HSM monotonic counter region are write-protected by MPU/MMU and flash lock bits.

**Invariant 3 — Safety-plane independence.** `SWC-OTA-WATCHDOG` may only **request** a safe state from `ECU-SY-SAFE`; the safety island owns actuator inhibit via independent supply, clock and hard-wired I/O. No OTA, gateway, diagnostic or IDS software writes safety-plane outputs (ISO 26262-9 Clause 7).

**Invariant 4 — Defence in depth with explicit authentication.** AUTOSAR UCM does not authenticate its `ara::com` client (R24-11 §7.10); authentication is provided at the backend tunnel (TLS 1.3 mTLS), at the PDU/hop layer (SecOC, MACsec), at the diagnostic boundary (`0x29` APCE / `0xE0` secured routing activation with calibrated `0x27` fallback *(assumption)*), and at the package layer (HSM signature, digest and monotonic counter).

---

## 2. SWE.2 SWC Partitioning (7 Concrete Components)

| SWC | Host Canonical ID(s) | Trigger / Runnable | Inputs | Outputs | ASIL / CAL | Implements |
|---|---|---|---|---|---|---|
| `SWC-OTA-CAMPAIGN` | `ECU-SY-OTA` on `HPC-CENTRAL` | `CampaignGate_Run` on signed offer event; `VehicleChecking_Run` on activation | Signed manifest, RXSWIN verdict, VSM/energy/thermal E2E vote, HSM verdict, UCM status | Precondition verdict, distribution request, `kCancelling`/`kRollingBackFailed` command, HMI/backend notice | ASIL-B(D) decomposed *(assumption)* / CAL4 | `ARCH-OTA-005`, `MOD-OTA-004` |
| `SWC-OTA-SLOTMGR` | `ECU-SY-UCM` / `ECU-SY-BOOT` on `HPC-CENTRAL`, `ZCU-FL/FR/RL/RR`, `ECU-IF-TEL` | `ProcessSwPackage`, `Activate`, `Finish`, `Rollback`, `VerifyUpdate` | Chunk stream, signed digest, HSM counter, dual-inverted slot metadata | Inactive-slot write, active/pending marker, boot attempt counter, rollback result | ASIL-B(D) / ASIL-D fallback *(assumption)* | `ARCH-OTA-006`, `MOD-OTA-005` |
| `SWC-OTA-RXSWIN` | `ECU-SY-OTA`, `ECU-SY-PKI`, `ECU-SY-DCM` | `RxswinPrecheck_Run` on offer; `DidRead_Run` on UDS `0x22`/SOVD | SUMS-signed RXSWIN-to-approval register, VIN/variant, PKI trust anchor, authenticity flag | RXSWIN presence verdict, DID/SOVD payload, tamper QSEv | QM regulatory / CAL3 *(assumption)* | `ARCH-OTA-007`, `MOD-OTA-006` |
| `SWC-OTA-GWDIST` | `ECU-NW-CGW`, `ECU-NW-DIAG`, `ECU-NW-SW` | `DoIPRoute_Run` on `0x0005`/`0x8001`; `SomeIpForward_Run` on service offer | Consistency-set target list, `DoIPTesterSA` allowlist, UDS/ISO-TP frames, SOME/IP S2S mapping | Authenticated routing response, rate-limited frames, non-target suppression, drop counters | ASIL-D gateway *(illustrative)* / CAL3 | `ARCH-OTA-008`, `MOD-OTA-007` |
| `SWC-OTA-WATCHDOG` | `ECU-SY-SAFE`, `HPC-CENTRAL` safety MCU, zone safety islands | `Supervise_Run` 20 ms cyclic *(illustrative)* | Activation heartbeat, boot confirmation status, energy vote, E2E CRC/counter | Safe-state request to `ECU-SY-SAFE`, rollback escalation, Dem/EDR latch | ASIL-D *(illustrative)* | `ARCH-OTA-009`, `MOD-OTA-008` |
| `SWC-OTA-SECURITY` | `ECU-SY-SEC`, `ECU-NW-FW` | `FilterChain_Run` on tap/mirror event; `IdsM_Run` on SEv | SecOC MAC/freshness, MACsec SA state, switch mirror, firewall rejects, `0x29`/`0x27` results | Token-bucket drop, VLAN quarantine, QSEv to `Sem`/`IdsR`/`ECU-SY-SOC`, rollback-path bypass allow | SEC / CAL3–CAL4 *(assumption)* | `ARCH-OTA-010` |
| `SWC-OTA-TUNNEL` | `ECU-IF-TEL` | `TlsTunnel_Run` on backend socket event | Backend certificate chain, revocation list, chunk range requests | Certificate-pinned TLS 1.3 mTLS session, resumable chunk stream, link-quality status | QM + SEC / CAL4 | `ARCH-OTA-010` |

---

## 3. Diagram 1 — Block Architecture and Plane Separation (`flowchart TB`)

Traces `SYS-OTA-001`..`SYS-OTA-010`, `ARCH-OTA-001`..`ARCH-OTA-010` and the 9 primary canonical IDs.

```mermaid
flowchart TB
  subgraph CLOUD["Backend and SUMS Plane"]
    SUMS["SUMS backend and RXSWIN register"]
    SIGN["Signing trust anchor and PKI"]
  end
  subgraph CONNECT["Connectivity and Security Plane"]
    TEL["ECU-IF-TEL SWC OTA TUNNEL TLS 1.3"]
    FW["ECU-NW-FW Firewall DPI and MACsec"]
    IDS["ECU-SY-SEC IdsM correlator"]
    SOC["ECU-SY-SOC QSEv and SIEM upload"]
  end
  subgraph ORCH["Vehicle Orchestration Plane"]
    OTA["ECU-SY-OTA V-UCM CAMPAIGN"]
    RX["SWC-OTA-RXSWIN DID store"]
    CGW["ECU-NW-CGW GWDIST and DoIP router"]
    HSM["ECU-SY-HSM root of trust and counters"]
  end
  subgraph TARGETS["A/B Update Targets"]
    HPC["HPC-CENTRAL UCM and SLOTMGR"]
    ZFL["ZCU-FL UCM and SLOTMGR"]
    ZFR["ZCU-FR UCM and SLOTMGR"]
    ZRL["ZCU-RL UCM and SLOTMGR"]
    ZRR["ZCU-RR UCM and SLOTMGR"]
  end
  subgraph SAFETY["Independent ISO 26262 Safety Plane"]
    SAFE["ECU-SY-SAFE WD watchdog and inhibit"]
    IBS["ECU-EN-IBS and ECU-EN-EFUSE energy vote"]
  end
  SUMS -->|"signed offer and per-approval RXSWIN"| TEL
  SIGN -->|"trust anchor"| RX
  SIGN -->|"signature verify"| HSM
  TEL -->|"mTLS chunks through firewall"| FW
  FW -->|"SEv mirror"| IDS
  IDS -->|"QSEv"| SOC
  FW -->|"authenticated chunks"| OTA
  OTA -->|"RXSWIN precondition query"| RX
  OTA -->|"consistency set distribution"| CGW
  CGW -->|"SOME/IP and DoIP UDS"| HPC
  CGW -->|"SOME/IP and DoIP UDS"| ZFL
  CGW -->|"SOME/IP and DoIP UDS"| ZFR
  CGW -->|"SOME/IP and DoIP UDS"| ZRL
  CGW -->|"SOME/IP and DoIP UDS"| ZRR
  HSM -->|"monotonic counter and signature"| HPC
  HSM -->|"monotonic counter and signature"| ZFL
  HSM -->|"monotonic counter and signature"| ZFR
  HSM -->|"monotonic counter and signature"| ZRL
  HSM -->|"monotonic counter and signature"| ZRR
  IBS -->|"E2E energy and voltage vote"| OTA
  SAFE -->|"E2E safe state vote"| OTA
  OTA -->|"activation heartbeat"| SAFE
  SAFE -->|"hard wired inhibit request only"| HPC
  SAFE -->|"hard wired inhibit request only"| ZFL
  IDS -.->|"no actuator write path"| SAFE
```

---

## 4. Interface Contract (SWE.2 / SWE.3)

| Interface | Provider -> Consumer | Protocol / Payload | Protection | Implements |
|---|---|---|---|---|
| `IF-CAM-RXSWIN` | `SWC-OTA-RXSWIN` -> `SWC-OTA-CAMPAIGN` | `ara::com` event with per-approval RXSWIN map, variant ID, SUMS signature digest | HSM signature + DID integrity CRC | `REQ-OTA-FUN-001`, `REQ-OTA-SEC-003` |
| `IF-CAM-PRECOND` | `ECU-SY-SAFE`, `ECU-EN-IBS`, `ECU-SY-VHM` -> `SWC-OTA-CAMPAIGN` | E2E signal group: standstill, parking brake, SoC, voltage, thermal, active safety fault | AUTOSAR E2E CRC + counter + DataID; freshness *(illustrative: 100 ms)* | `REQ-OTA-IF-002`, `REQ-OTA-ENV-001` |
| `IF-CAM-DIST` | `SWC-OTA-CAMPAIGN` -> `SWC-OTA-GWDIST` | Consistency-set target list, signed software package chunks | TLS 1.3 mTLS preceding hop; SecOC on CAN FD legs | `REQ-OTA-FUN-005`, `REQ-OTA-IF-001` |
| `IF-GW-TARGET` | `SWC-OTA-GWDIST` -> `SWC-OTA-SLOTMGR` | SOME/IP `ara::ucm::PackageManagement`, DoIP `0x8001` + UDS `0x34`/`0x36`/`0x37`/`0x31` | MACsec GCM-AES-128/256 (>= 2 SAs), `0x29` APCE / `0xE0` gate | `REQ-OTA-IF-004`, `REQ-OTA-DIAG-002` |
| `IF-SLOT-HSM` | `ECU-SY-HSM` -> `SWC-OTA-SLOTMGR` | PKCS#11-like `VerifySignature`, `Hash`, `CounterRead`, `CounterIncrement`, `BootMeasure` | HSM key non-exportability, monotonic counter atomicity | `REQ-OTA-IF-003`, `REQ-OTA-SEC-002` |
| `IF-WD-SAFE` | `SWC-OTA-WATCHDOG` -> `ECU-SY-SAFE` | Read-only safe-state request with activation heartbeat and boot-confirmation timer | Independent safety-plane supply/clock, E2E CRC/counter | `REQ-OTA-SAFE-003`, `REQ-OTA-PERF-004` |
| `IF-SEC-QSEV` | `SWC-OTA-SECURITY` -> `ECU-SY-SOC` / `ECU-SY-DEM` | AUTOSAR FO IDS R25-11 SEv-to-QSEv filter chain (8-byte Event Frame; recommended max 16 kByte per QSEv) | IdsM authenticator, gPTP timestamp sync status | `REQ-OTA-SEC-005`, `REQ-OTA-DIAG-004` |
| `IF-DIAG-DID` | `SWC-OTA-RXSWIN` -> `ECU-SY-DCM` / SOVD | UDS `0x22` DID payload: per-approval RXSWIN, versions, integrity data, campaign history | `0x29` APCE over TLS DoIP / SOVD authorization | `REQ-OTA-DIAG-001`, `REQ-OTA-IF-005` |

---

## 5. Diagram 2 — Campaign Sequence (`sequenceDiagram`)

Traces `UC-OTA-001`..`UC-OTA-007`, `UC-OTA-011`, `ATP-OTA-FUN-001`..`ATP-OTA-FUN-005`.

```mermaid
sequenceDiagram
  autonumber
  participant BE as "SUMS backend"
  participant TEL as "ECU-IF-TEL TUNNEL"
  participant FW as "ECU-NW-FW and ECU-SY-SEC"
  participant VU as "ECU-SY-OTA CAMPAIGN"
  participant RX as "SWC-OTA-RXSWIN"
  participant CGW as "ECU-NW-CGW GWDIST"
  participant SM as "SWC-OTA-SLOTMGR and ECU-SY-BOOT"
  participant HSM as "ECU-SY-HSM"
  participant SAFE as "ECU-SY-SAFE WD"
  BE->>TEL: "Signed offer, variant ID, RXSWIN-to-approval map"
  TEL->>FW: "TLS 1.3 mTLS authenticated offer"
  FW->>VU: "SEv checked offer and firewall verdict"
  VU->>RX: "RXSWIN 01 series 7.1.1.3 and 7.1.4 precheck"
  RX->>HSM: "Verify SUMS signature and integrity flag"
  HSM-->>RX: "Trust anchor and signature verdict"
  alt "RXSWIN missing for any assessed approval"
    RX-->>VU: "Precheck denied"
    VU->>FW: "QSEv and Dem event, zero bytes transferred"
    VU-->>BE: "Campaign deferred with RXSWIN reason"
  else "RXSWIN complete"
    RX-->>VU: "Precheck granted"
    VU->>SAFE: "Request E2E safe state and energy vote"
    SAFE-->>VU: "Standstill, parking brake, SoC, thermal all pass"
    VU->>BE: "User notice and approval completed"
    BE->>TEL: "Resumable signed package chunks"
    TEL->>FW: "Chunk stream under SecOC and MACsec policy"
    FW->>CGW: "Rate limited chunks"
    CGW->>VU: "Consistency-set package handover"
    VU->>HSM: "Verify manifest, image digest and monotonic counter"
    HSM-->>VU: "Two stage verification passed"
    CGW->>SM: "Stage into inactive B slot on HPC and four ZCUs"
    SM-->>VU: "Dual inverted slot metadata written"
    VU->>SAFE: "Activation heartbeat and drive inhibit request"
    VU->>SM: "Activate and PrepareUpdate then VerifyUpdate"
    SM->>HSM: "Boot signature and counter check"
    HSM-->>SM: "Boot image verified"
    SM-->>VU: "Health checks pass across consistency set"
    VU->>SM: "Finish commit and report versions"
    VU-->>BE: "Outcome and new RXSWIN reported"
  end
```

---

## 6. Diagram 3 — A/B Partition State Machine (`stateDiagram-v2`)

Traces `MOD-OTA-005`, `REQ-OTA-FUN-006`, `REQ-OTA-SAFE-004`, `REQ-OTA-DIAG-003` and AUTOSAR AP UCM R24-11 / V-UCM states.

```mermaid
stateDiagram-v2
  [*] --> kIdle
  kIdle --> kSyncing: "signed offer and RXSWIN precheck passed"
  kSyncing --> kVehiclePackageTransferring: "manifest authenticated"
  kVehiclePackageTransferring --> kSoftwarePackage_Transferring: "chunks and chunk hashes verified"
  kSoftwarePackage_Transferring --> kProcessing: "ProcessSwPackage into inactive B slot"
  kProcessing --> kActivating: "Activate after unanimous precondition vote"
  kProcessing --> kDeferred: "energy or safe state gate lost"
  kDeferred --> kProcessing: "preconditions satisfied again"
  kActivating --> kVerifying: "PrepareUpdate and secure boot check"
  kVerifying --> kActivated: "VerifyUpdate passed on all targets"
  kVerifying --> kRollingBack: "VerifyUpdate failed or boot retries exhausted"
  kActivated --> kVehicleChecking: "Finish swaps A and B and clones inactive slot"
  kVehicleChecking --> kCommitted: "health checks passed and boot success marker written"
  kCommitted --> kIdle: "report versions and RXSWIN to backend"
  kActivated --> kCancelling: "one target failed consistency set health"
  kActivating --> kCancelling: "power loss or watchdog timeout"
  kCancelling --> kRollingBack: "PrepareRollback on activated targets"
  kRollingBack --> kRolledBack: "previous known good slot selected"
  kRolledBack --> kIdle: "Dem EDR and QSEv evidence latched"
  kRollingBack --> kRollingBackFailed: "UCM ROLLBACK FAILED production error"
  kRollingBackFailed --> SafeState: "drive inhibit and service escalation"
  SafeState --> kIdle: "service recovery confirmed"
  kVehiclePackageTransferring --> kIdle: "RXSWIN or configuration rejected"
  kCommitted --> [*]
  SafeState --> [*]
```

---

## 7. Diagram 4 — Safe Rollback Sequence (`sequenceDiagram`)

Traces `UC-OTA-008`, `HAZ-OTA-003`, `REQ-OTA-FUN-006`, `REQ-OTA-SAFE-004`, `REQ-OTA-PERF-004`, `ATP-OTA-FUN-006`, `ATP-OTA-DIAG-004`.

```mermaid
sequenceDiagram
  autonumber
  participant WD as "SWC-OTA-WATCHDOG"
  participant SAFE as "ECU-SY-SAFE"
  participant VU as "ECU-SY-OTA CAMPAIGN"
  participant UCM as "SWC-OTA-SLOTMGR"
  participant BOOT as "ECU-SY-BOOT"
  participant DEM as "ECU-SY-DEM and ECU-SY-EDR"
  participant IDS as "ECU-SY-SEC IdsM"
  participant BE_HMI as "Backend and HMI notice"
  WD->>WD: "Activation heartbeat timeout or boot retry exhausted"
  WD->>SAFE: "Safe state request within supervision window"
  SAFE->>SAFE: "Hard wired drive inhibit independent of update plane"
  WD->>VU: "Rollback escalation with E2E status"
  VU->>UCM: "kCancelling and PrepareRollback across consistency set"
  alt "Power loss during inactive B slot write"
    BOOT->>BOOT: "Dual inverted metadata invalid or torn write detected"
    BOOT->>UCM: "Select previous known good A slot"
    UCM-->>VU: "Previous version bootable within one power cycle"
  else "VerifyUpdate or health failure after swap"
    UCM->>BOOT: "ResetMachine and select A slot"
    BOOT-->>UCM: "A slot signature and counter verified"
    UCM-->>VU: "Rollback completed"
  else "Rollback failure"
    UCM-->>VU: "UCM ROLLBACK FAILED production error"
    VU->>SAFE: "Hold safe state and request service recovery"
  end
  VU->>DEM: "Latch DTC freeze frame and EDR rollback evidence"
  VU->>IDS: "Emit QSEv with gPTP sync status"
  IDS->>IDS: "Store and forward to ECU-SY-SOC"
  VU->>VU: "Restore 0x28 01 and 0x85 01 diagnostic session"
  VU-->>BE_HMI: "Report failure and safe state to backend and driver"
```

---

## 8. Diagram 5 — Diagnostic and DoIP Routing (`flowchart TD`)

Traces `REQ-OTA-DIAG-001`..`004`, `REQ-OTA-SEC-006`, `REQ-OTA-IF-005`, `ISO 13400-2:2025`, `ISO 14229-1:2026` and AUTOSAR AP Diagnostics SOVD.

```mermaid
flowchart TD
  TST["Workshop tester or SOVD client"] -->|"UDP 13400 discovery and vehicle announcement"| DIA["ECU-NW-DIAG DoIP gateway"]
  DIA -->|"TCP 13400 unsecured or TLS 3496 secured"| FW["ECU-NW-FW DoIP firewall"]
  FW -->|"0x0005 routing activation and 0xE0 secured gate"| AUTH["Allowlist and rate limit DoIPTesterSA"]
  AUTH -->|"deny"| DROP["Drop and emit SEv to ECU-SY-SEC"]
  AUTH -->|"accept"| DCM["ECU-SY-DCM UDS 0x29 APCE or 0x27 fallback"]
  DCM -->|"auth denied"| NRC["NRC 0x34 and QSEv forensic event"]
  DCM -->|"0x22 DID and 0x19 DTC"| RX["SWC-OTA-RXSWIN per-approval RXSWIN and versions"]
  DCM -->|"0x10 0x28 0x85 and 0x34 0x36 0x37 0x31"| CGW["ECU-NW-CGW GWDIST and S2S translation"]
  RX -->|"read only"| DEM["ECU-SY-DEM and ECU-SY-EDR evidence"]
  CGW -->|"UDSonCAN ISO-TP and SecOC"| ZCU["ZCU-FL FR RL RR SLOTMGR"]
  CGW -->|"SOME/IP and ara::ucm"| HPC["HPC-CENTRAL SLOTMGR"]
  CGW -->|"non target suppression"| BLOCK["No programming frames to other ECUs"]
  SOVD["SOVD Gateway"] -->|"SOVD data faults and software update"| DCM
  DCM -->|"restore 0x28 01 and 0x85 01"| NORMAL["Normal communication and DTC setting restored"]
```

---

## 9. Diagram 6 — Security Trust Chain (`flowchart LR`)

Traces `REQ-OTA-SEC-001`..`006`, `REQ-OTA-IF-003`..`004`, UN R155 [2025/5] Annex 5 M16/M11 and ISO/SAE 21434:2021.

```mermaid
flowchart LR
  ROOT["Immutable ROM root of trust and HSM key store"] --> SIGN["SUMS signing key and backend PKI"]
  SIGN -->|"signed Vehicle Package manifest"| TUN["ECU-IF-TEL certificate pinned TLS 1.3 mTLS"]
  TUN -->|"channel authenticated chunks"| FIRE["ECU-NW-FW stateless stateful DPI"]
  FIRE -->|"MACsec GCM AES 128 or 256 and 2 SAs"| NET["ECU-NW-CGW and ECU-NW-SW backbone"]
  NET -->|"SecOC Profile 1 24Bit CMAC 8Bit FV on CAN FD"| ZCU["ZCU-FL FR RL RR verified boot"]
  NET -->|"SOME/IP and UDS 0x29 APCE"| HPC["HPC-CENTRAL UCM and verified boot"]
  ROOT -->|"monotonic anti rollback counter and signature verify"| HPC
  ROOT -->|"monotonic anti rollback counter and signature verify"| ZCU
  TAP["Switch mirror and firewall rejects"] --> IDSM["ECU-SY-SEC IdsM filter chain"]
  IDSM -->|"SEv to QSEv with authenticator"| SEM["Sem and IdsR"]
  SEM -->|"certificate pinned mTLS store and forward"| SOC["ECU-SY-SOC SIEM upload"]
  IDSM -->|"token bucket drop and VLAN quarantine"| FIRE
```

---

## 10. Diagram 7 — IDS and Firewall Gating Decision Flow (`flowchart TD`)

Traces `REQ-OTA-PERF-002`, `REQ-OTA-SEC-005`, `HAZ-OTA-006`, `ATP-OTA-PERF-002`.

```mermaid
flowchart TD
  PKT["Campaign packet or PDU at firewall and IDS sensor"] --> RATE{"Token bucket within burst and refill"}
  RATE -->|"no"| DROP["Drop and raise SEv flood anomaly"]
  RATE -->|"yes"| SEC{"SecOC MAC and freshness or MACsec SA valid"}
  SEC -->|"no"| QUAR["Quarantine VLAN and raise SEv replay or spoof"]
  SEC -->|"yes"| DPI{"Firewall DPI rule match for SOME/IP DoIP UDS"}
  DPI -->|"deny"| BLOCK["Deny by default and log QSEv"]
  DPI -->|"allow"| GATE{"Campaign phase allows this target and service"}
  GATE -->|"no"| BLOCK
  GATE -->|"yes"| PASS["Forward on rollback safe allow path"]
  DROP --> IDSM["IdsM SEv to QSEv filter chain"]
  QUAR --> IDSM
  BLOCK --> IDSM
  IDSM --> SOC["Store and forward to ECU-SY-SOC"]
  PASS --> IDSM
```

---

## 11. Diagram 8 — Working Concept 7-Step Flow (`flowchart TD`)

Traces `UC-OTA-001`..`UC-OTA-014` and the seven steps of [specification.md](specification.md) §8.

```mermaid
flowchart TD
  S1["Step 1 Signed offer and per approval RXSWIN precheck under R156 01 7.1.1.3 and 7.1.4"] --> S2["Step 2 Unanimous E2E safe state energy thermal and storage precondition vote"]
  S2 -->|"gate failed"| DEF["Defer campaign and log Dem event"]
  S2 -->|"gate passed"| S3["Step 3 Resumable TLS 1.3 download through firewall IDS and CGW distribution"]
  S3 --> S4["Step 4 Two stage HSM signature digest and monotonic counter check then inactive A B slot staging"]
  S4 -->|"verification failed"| RB["Step 6 Watchdog and UCM rollback to previous slot or safe state with Dem EDR QSEv"]
  S4 -->|"verification passed"| S5["Step 5 Atomic activation and boot confirmation across consistency set"]
  S5 -->|"health failed or power lost"| RB
  S5 -->|"all confirmed"| S7["Step 7 Report outcome and expose RXSWIN versions DTC and history via UDS DID and SOVD"]
  RB --> S7
```

---

## 12. SWE.3 Module Contracts and Fail-Safe Logic

### 12.1 `MOD-OTA-004` `CampaignOrchestrator`

- **Scheduling (illustrative):** 20 ms cyclic `CampaignGate_Run`, WCET <= 15 ms per verification slice, RAM <= 8 KiB, static allocation only.
- **Fail-safe:** any E2E CRC/counter/DataID failure, RXSWIN denial, or unanimous precondition loss transitions to `kDeferred` or `kCancelling` before writing a boot flag; active slot unchanged; Dem and QSEv evidence latched.
- **Error codes:** `OTA_OK`, `OTA_ERR_RXSWIN`, `OTA_ERR_SIGNATURE`, `OTA_ERR_HASH`, `OTA_ERR_COUNTER`, `OTA_ERR_POWER_GATE`, `OTA_ERR_SLOT_STATE`, `OTA_ERR_ROLLBACK`.

### 12.2 `MOD-OTA-005` `SlotManager`

- **Storage:** dual-inverted primary/complement 16-bit slot state per slot, active/pending markers, bounded boot-attempt counter *(illustrative: 3 retries)*, immutable bootloader partition.
- **Fail-safe:** on torn metadata (primary XOR complement invalid), exhausted retries, or power loss during inactive-slot write, select previous known-good slot within one power cycle *(illustrative: <= 120 s per host)* and latch `ECU-SY-EDR` evidence.

### 12.3 `MOD-OTA-006` `RxswinDidStore`

- **Data:** signed map `{VIN, variant, Regulation X approval ID, RXSWIN, integrity validation data, SUMS signature digest}`, plus monotonic RXSWIN generation counter.
- **Fail-safe:** absent or unverified entry for any assessed approval blocks campaign (`7.1.4`); DID write attempts from non-SUMS actors are denied and raise QSEv (UN R156 01 Annex 1 manipulation protection).

### 12.4 `MOD-OTA-007` `GatewayDistributor`

- **Rules:** `DoIPTesterSA` allowlist, `0x0005`/`0xE0` secured routing activation, token-bucket rate limiting, DPI of SOME/IP, SOME/IP-SD and DoIP, consistency-set target filtering.
- **Fail-safe:** flood or spoof drops the offending flow while preserving a dedicated rollback safe allow path so an IDS event can never block vehicle recovery.

### 12.5 `MOD-OTA-008` `RollbackWatchdog`

- **Supervision (illustrative):** activation heartbeat and boot confirmation timer with drive-inhibit reaction FTTI <= 500 ms; 20 ms cyclic window.
- **Fail-safe:** watchdog timeout requests safe state from `ECU-SY-SAFE` (read-only request; safety plane owns inhibit) and escalates `kCancelling`/`PrepareRollback`; `UCM_ROLLBACK_FAILED` holds safe state and requests service recovery.

---

## 13. SWE.4 Code-Level Guard Snippet (MISRA C / CERT C Oriented, *illustrative*)

The following static-allocation, bounded-loop, no-early-exit guard realises `MOD-OTA-009` and traces `REQ-OTA-FUN-001`, `REQ-OTA-FUN-006`, `REQ-OTA-SAFE-004` and `REQ-OTA-SEC-001`. *(illustrative thresholds; Dem event numbers are illustrative pending OEM DTC allocation)*

```c
#include <stdint.h>
#include <stdbool.h>
#include <stddef.h>

#define OTA_HASH_LEN           32U
#define OTA_MAX_RXSWIN_ENTRIES 16U
#define OTA_MAX_BOOT_RETRIES   3U
#define OTA_SLOT_COUNT         2U
#define OTA_SLOT_A             0U
#define OTA_SLOT_B             1U
#define OTA_SLOT_PRIMARY       0U
#define OTA_SLOT_INVERSE       1U
#define OTA_SUPPLY_MIN_MV      11500U

#define OTA_DEM_RXSWIN_MISSING 0x0001U
#define OTA_DEM_SIGNATURE_FAIL 0x0002U
#define OTA_DEM_HASH_FAIL      0x0003U
#define OTA_DEM_ROLLBACK_REQ   0x0004U

typedef enum {
    OTA_OK = 0,
    OTA_ERR_RXSWIN = 1,
    OTA_ERR_SIGNATURE = 2,
    OTA_ERR_HASH = 3,
    OTA_ERR_POWER_GATE = 4,
    OTA_ERR_SLOT_STATE = 5,
    OTA_ERR_ROLLBACK = 6
} OtaResult_t;

typedef struct {
    uint32_t u32ApprovalId;
    uint32_t u32Rxswin;
    uint8_t  au8IntegrityTag[OTA_HASH_LEN];
    bool     bSigned;
} OtaRxswinEntry_t;

extern void Dem_SetEventStatus(uint32_t u32EventId, uint8_t u8Status);

static OtaRxswinEntry_t s_astRxswin[OTA_MAX_RXSWIN_ENTRIES] = {{0U, 0U, {0U}, false}};
static uint8_t s_au8ExpectedHash[OTA_HASH_LEN] = {0U};
static uint8_t s_au8StagedHash[OTA_HASH_LEN] = {0U};
static uint16_t s_au16SlotState[OTA_SLOT_COUNT][2U] = {{0U, 0U}, {0U, 0U}};
static uint32_t s_u32BootAttemptCnt = 0U;
static uint32_t s_u32RequiredApprovalCnt = 0U;

/* Full fixed-length comparison with no early exit; reduces timing side channel. */
static bool Ota_HashEqual(const uint8_t *pu8Expected, const uint8_t *pu8Actual)
{
    bool bEqual = true;
    uint32_t u32Idx;

    for (u32Idx = 0U; u32Idx < OTA_HASH_LEN; ++u32Idx)
    {
        if ((pu8Expected == NULL) || (pu8Actual == NULL))
        {
            bEqual = false;
        }
        else if (pu8Expected[u32Idx] != pu8Actual[u32Idx])
        {
            bEqual = false;
        }
        else
        {
            /* Continue over the full digest. */
        }
    }
    return bEqual;
}

/* UN R156 01 series 7.1.1.3 / 7.1.4: one dedicated RXSWIN per assessed approval. */
static bool Ota_RxswinComplete(uint32_t u32ApprovalCnt)
{
    bool bComplete = (u32ApprovalCnt <= OTA_MAX_RXSWIN_ENTRIES);
    uint32_t u32Idx;

    for (u32Idx = 0U; (u32Idx < OTA_MAX_RXSWIN_ENTRIES) && (u32Idx < u32ApprovalCnt); ++u32Idx)
    {
        if ((!s_astRxswin[u32Idx].bSigned) || (s_astRxswin[u32Idx].u32Rxswin == 0U))
        {
            bComplete = false;
        }
    }
    return bComplete;
}

static bool Ota_SlotStateValid(uint16_t u16Primary, uint16_t u16Inverse)
{
    return ((uint16_t)(u16Primary ^ 0xFFFFU) == u16Inverse);
}

static void Ota_WriteDualSlotState(uint8_t u8Slot, uint16_t u16Value)
{
    if (u8Slot < OTA_SLOT_COUNT)
    {
        s_au16SlotState[u8Slot][OTA_SLOT_PRIMARY] = u16Value;
        s_au16SlotState[u8Slot][OTA_SLOT_INVERSE] = (uint16_t)(u16Value ^ 0xFFFFU);
    }
}

static OtaResult_t Ota_GuardActivate(uint32_t u32SupplyMv,
                                     bool bSignatureOk,
                                     bool bSafeStateOk,
                                     uint8_t u8ActiveSlot)
{
    OtaResult_t eResult = OTA_ERR_SLOT_STATE;
    uint8_t u8TargetSlot = OTA_SLOT_A;

    if ((u8ActiveSlot == OTA_SLOT_A) || (u8ActiveSlot == OTA_SLOT_B))
    {
        u8TargetSlot = (u8ActiveSlot == OTA_SLOT_A) ? OTA_SLOT_B : OTA_SLOT_A;

        if (!Ota_RxswinComplete(s_u32RequiredApprovalCnt))
        {
            eResult = OTA_ERR_RXSWIN;
            (void)Dem_SetEventStatus(OTA_DEM_RXSWIN_MISSING, 1U);
        }
        else if (!bSignatureOk)
        {
            eResult = OTA_ERR_SIGNATURE;
            (void)Dem_SetEventStatus(OTA_DEM_SIGNATURE_FAIL, 1U);
        }
        else if (!Ota_HashEqual(s_au8ExpectedHash, s_au8StagedHash))
        {
            eResult = OTA_ERR_HASH;
            (void)Dem_SetEventStatus(OTA_DEM_HASH_FAIL, 1U);
        }
        else if ((u32SupplyMv < OTA_SUPPLY_MIN_MV) || (!bSafeStateOk))
        {
            eResult = OTA_ERR_POWER_GATE;
        }
        else if (Ota_SlotStateValid(s_au16SlotState[u8TargetSlot][OTA_SLOT_PRIMARY],
                                    s_au16SlotState[u8TargetSlot][OTA_SLOT_INVERSE]) &&
                 (s_u32BootAttemptCnt < OTA_MAX_BOOT_RETRIES))
        {
            Ota_WriteDualSlotState(u8TargetSlot,
                                   (uint16_t)(s_au16SlotState[u8TargetSlot][OTA_SLOT_PRIMARY] + 1U));
            s_u32BootAttemptCnt = 0U;
            eResult = OTA_OK;
        }
        else
        {
            eResult = OTA_ERR_ROLLBACK;
        }
    }

    if (eResult != OTA_OK)
    {
        /* Never commit the inactive slot; restore known-good active slot state. */
        Ota_WriteDualSlotState(u8ActiveSlot, s_au16SlotState[u8ActiveSlot][OTA_SLOT_PRIMARY]);
        (void)Dem_SetEventStatus(OTA_DEM_ROLLBACK_REQ, 1U);
    }

    return eResult;
}
```

**MISRA / CERT-oriented notes:** all objects have static storage duration; no dynamic allocation; every loop has a compile-time upper bound; pointer arguments are checked before dereference; digest comparison has no early exit; ` Dem_SetEventStatus` return is explicitly discarded with `(void)`; every error path leaves the active slot unchanged and reports a Dem event for `ECU-SY-DEM`/`ECU-SY-EDR`.

---

## Reality Cross-Check

| Design decision | Primary-source reality | Status / calibration action |
|---|---|---|
| V-UCM orchestrator vs per-host UCM | AUTOSAR AP R24-11 SWS UCM (document 888) and SWS V-UCM (document 1090); split since R23-11 | Supported; `kCancelling`/`kRollingBackFailed` states modelled in Diagram 3 |
| UCM has no client authentication and excludes calibration/variant coding | AUTOSAR AP R24-11 SWS UCM §1 and §7.10 | Supported; authentication allocated to `SWC-OTA-TUNNEL`, `SWC-OTA-SECURITY`, `ECU-SY-HSM` and `ECU-SY-DCM` |
| RXSWIN `7.1.1.3`/`7.1.4` precondition and Annex 1 manipulation protection | ECE/TRANS/WP.29/2025/142; C.N.237.2026 (in force 2026-06-04); GRVA-23-26e interpretation | Supported; `MOD-OTA-006`/`MOD-OTA-009` gate on complete signed per-approval map; OEM SUMS register remains open |
| SecOC Profile 1, MACsec GCM-AES-128/256 with >= 2 SAs, distributed IdsM | AUTOSAR CP SecOC R24-11, FO MACsec R25-11, FO RS IDS R25-11, AP SWS IdsM R24-11 (document 978) | Supported; Profile 1 selection, IDS filter chains and QSEv authenticator policy are *(assumption)* pending TARA |
| DoIP TLS 3496 and DoIP entity firewall are optional | ISO 13400-2:2025 | Explicit variant gate in `SWC-OTA-GWDIST`; not assumed active by default |
| `0x29` APCE over TLS DoIP plus hardened `0x27` fallback | ISO 14229-1:2026 Edition 4 (`0x29` introduced 2020), AUTOSAR AP Diagnostics R24-11 SOVD | Coexistence policy *(assumption)*; auth suite selection pending OEM CSMS |
| `ASIL-B(D)`, FTTI <= 500 ms, 20 ms task, <= 15 ms WCET, 8 KiB RAM, 3 boot retries, 11.5 V floor, <= 120 s rollback | ISO 26262-9 Table 1 (decomposition of safety requirements only) and engineering estimates | All values *(illustrative)* / *(assumption)*; replace with HARA/DFA and measured WCET/rollback data |
| Safety-plane freedom from interference | ISO 26262-9 Clause 7 and dependent failure analysis | Read-only safe-state vote and hard-wired inhibit only; MPU/MMU map and DFA evidence required before release |

---

## References

1. [specification.md](specification.md), [plan.md](plan.md), [tasks.md](tasks.md), [traceability-matrix.md](traceability-matrix.md), [level-chain.md](level-chain.md) — accessed 2026-12-26.
2. [ecu-master-catalogue.md](../../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [08-safety-cyber-ota-diagnostics.md](../../domains/08-safety-cyber-ota-diagnostics.md), [08-safety-cyber-ota-diagnostics.md](../../web-evidence/08-safety-cyber-ota-diagnostics.md) — accessed 2026-12-26.
3. [UNECE ECE/TRANS/WP.29/2025/142](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf), [C.N.237.2026](https://treaties.un.org/doc/Publication/CN/2026/CN.237.2026-Eng.pdf), [GRVA-23-26e](https://unece.org/sites/default/files/2025-09/GRVA-23-26e.pdf), accessed 2026-12-26.
4. [EUR-Lex UN R155 [2025/5]](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng), [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [ISO 24089:2023](https://www.iso.org/standard/77796.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), accessed 2026-12-26.
5. [AUTOSAR AP R24-11 SWS UCM](https://autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf), [AUTOSAR AP R24-11 SWS V-UCM](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf), [AUTOSAR AP R24-11 SWS Diagnostics](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf), [AUTOSAR AP R24-11 SWS IdsM](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_IntrusionDetectionSystemManager.pdf), accessed 2026-12-26.
6. [AUTOSAR CP R24-11 SWS SecOC](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf), [AUTOSAR FO R25-11 RS MACsec](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_MACsec.pdf), [AUTOSAR FO R25-11 RS IDS](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_IntrusionDetectionSystem.pdf), accessed 2026-12-26.
7. [ISO 13400-2:2025](https://www.iso.org/standard/13400-2), [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [MISRA C](https://www.misra.org.uk/), [SEI CERT C](https://wiki.sei.cmu.edu/confluence/display/c/SEI+CERT+C+Coding+Standard), accessed 2026-12-26.
