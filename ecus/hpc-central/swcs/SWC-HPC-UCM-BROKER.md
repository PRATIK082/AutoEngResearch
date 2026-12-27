# SWC-HPC-UCM-BROKER

**Parent ECU:** `HPC-CENTRAL`  
> Canonical package generated from 01d dossier. Source of truth: [hpc-central.md](../../book/01d-domain-ecu-vmodel/ecus/hpc-central.md).

### 5.3 `SWC-HPC-UCM-BROKER` — OTA/UCM and Cross-HPC Service Broker

Implements the vehicle-level campaign controller (`ara::vucm`) and local update client (`ara::ucm`) on `HPC-CENTRAL`, plus the allowlisted `ECU-NW-BGW` service broker. UCM is specified as an `ara::com` service (not direct APIs and not diagnostic services), exposes `PackageManagement` with transfer, process, activate, rollback, finish and history operations, and explicitly does **not** enforce client authentication or initiate the update itself; those duties are assigned to this SWC together with `ara::iam`, HSM signature verification and `ECU-SY-OTA`.

#### 5.3.1 Block architecture

```mermaid
flowchart LR
    BACK["OEM backend signed vehicle package"]
    TLS["TLS 1.3 and mutual PKI"]
    IAM["ara::iam and HSM signature verification"]
    TARA["TARA policy and updatable-state gate"]
    VUCM["ara::vucm campaign coordinator"]
    UCM["ara::ucm PackageManagement daemon"]
    SM["ara::sm State Management"]
    AB["A/B inactive slot and UFS"]
    BRK["ECU-NW-BGW allowlisted SOME/IP and DDS broker"]
    FW["ECU-NW-FW policy and IDS mirror"]
    DCM["ECU-SY-DCM Dcm and Dem"]
    BACK --> TLS --> IAM --> TARA --> VUCM
    VUCM --> UCM --> SM --> AB
    VUCM <-->|"Campaign state and consent"| DCM
    VUCM --> BRK --> FW
    BRK <-->|"Authorised offers"| SVC["HPC-ADAS and HPC-COCKPIT services"]
```

#### 5.3.2 Decision flowchart

```mermaid
flowchart TD
    Recv["Receive signed vehicle package or service offer"]
    Auth{"HSM signature and ara::iam authorisation OK?"}
    Deny["Deny and log timestamped security event"]
    State{"Vehicle in updatable state and variant compatible?"}
    Defer["Defer campaign and report vehicle condition"]
    Transfer["TransferStart TransferData TransferExit to inactive A/B slot"]
    CRC{"Package CRC and dependency check OK?"}
    Revert["RevertProcessedSwPackages and report Dem"]
    Activate["Activate via ara::sm Verify function groups"]
    Verify{"Activation verification OK?"}
    Rollback["Rollback to known functional state and retain RXSWIN"]
    Finish["Finish cleanup and publish GetHistory GetProgress"]
    Recv --> Auth
    Auth -->|"No"| Deny
    Auth -->|"Yes"| State
    State -->|"No"| Defer
    State -->|"Yes"| Transfer --> CRC
    CRC -->|"No"| Revert
    CRC -->|"Yes"| Activate --> Verify
    Verify -->|"No"| Rollback
    Verify -->|"Yes"| Finish
```

#### 5.3.3 Interaction sequence

```mermaid
sequenceDiagram
    participant BACK as "OEM backend"
    participant VUCM as "ara::vucm campaign"
    participant UCM as "ara::ucm PackageManagement"
    participant SM as "ara::sm State Management"
    participant DCM as "ECU-SY-DCM"
    participant TGT as "ZCU-FL target ECU"
    BACK->>VUCM: "Authenticated vehicle package and campaign consent"
    VUCM->>VUCM: "Verify signature variant applicability and dependencies"
    VUCM->>DCM: "Request updatable state 0x10 0x02 0x28 0x85 02"
    DCM-->>VUCM: "Standstill and voltage conditions satisfied"
    VUCM->>UCM: "TransferStart TransferData TransferExit"
    UCM->>UCM: "ProcessSwPackage into inactive A/B slot"
    VUCM->>UCM: "Activate with GetProgress monitoring"
    UCM->>SM: "Request update session and stop outdated processes"
    SM-->>UCM: "Function groups set to Verify"
    alt Verification positive
        UCM-->>VUCM: "Activate confirmed"
        VUCM->>BACK: "Confirmation and RXSWIN 0xF195 illustrative"
    else Verification failure
        UCM->>SM: "Rollback to previous Software Clusters"
        UCM-->>VUCM: "Rollback complete and Dem event reported"
    end
    VUCM->>TGT: "Dispatch signed target package over secured gateway"
    VUCM->>UCM: "Finish cleanup and GetHistory"
```

#### 5.3.4 State machine

```mermaid
stateDiagram-v2
    state "Idle and Version Reporting" as IDLE
    state "Package Authenticated and Buffered" as BUFFER
    state "Preparation Transfer and Process" as PREP
    state "Activation and Verify" as ACT
    state "Cleanup and Confirmation" as CLEAN
    state "Revert Processed Packages" as REVERT
    state "Rollback to Known Good" as ROLL
    state "Service Broker Active" as BROKER
    [*] --> IDLE
    IDLE --> BUFFER : "HSM signature and IAM authorisation OK"
    BUFFER --> PREP : "Updatable state granted and resources sufficient"
    BUFFER --> IDLE : "Campaign deferred or cancelled"
    PREP --> ACT : "Activate called after dependency checks"
    PREP --> REVERT : "Transfer or CRC error"
    REVERT --> IDLE : "RevertProcessedSwPackages complete"
    ACT --> CLEAN : "State Management Verify positive"
    ACT --> ROLL : "Verify failure or timeout illustrative"
    ROLL --> IDLE : "Previous known functional state restored"
    CLEAN --> IDLE : "Finish cleanup and history recorded"
    IDLE --> BROKER : "Allowlisted SOME/IP-SD or DDS participant"
    BROKER --> IDLE : "Subscription cancelled or policy revoked"
```

#### 5.3.5 Inputs and outputs

| Direction | Port / signal | Protocol / encoding | Unit / timing | E2E / protection | Source / sink |
|---|---|---|---|---|---|
| IN | `VehiclePackage` | TLS 1.3 + signed manifest | bytes, campaign ID | X.509 mTLS + HSM signature | OEM backend |
| IN/OUT | `PackageManagement` | `ara::com` service interface | `TransferData` blocks, `GetProgress` | `ara::iam` access control *(added by this SWC)* | `ECU-SY-OTA`, diagnostic client |
| OUT | `UpdateSessionRequest` | UDS `0x10 0x02`, `0x28`, `0x85 02` | gated on standstill | `0x29` Authentication | `ECU-SY-DCM`, `ZCU-*` |
| IN/OUT | `ServiceOffer` / `SubscribeEvent` | SOME/IP-SD and DDS discovery | event-driven | Signed allowlist + MACsec | `ECU-NW-BGW`, `HPC-ADAS` |
| OUT | `SecurityEvent` | StbM-timestamped log | on rejection | HSM-backed integrity | `ECU-SY-SEC`, `ECU-SY-SOC` |
| OUT | `RXSWIN` | UDS `DID 0xF195` *(illustrative)* | on read | Read-only after confirmation | Workshop tester / R156 audit |

#### 5.3.6 Scheduling and FFI budget

| Attribute | Value | Marking |
|---|---|---|
| Execution context | AP adaptive application in QM VM with controlled access to `ara::vucm`/`ara::ucm` daemons *(assumption)* | *(assumption)* |
| Campaign progress tick | 100 ms *(illustrative)*; UCM transfer bounded by available storage | *(illustrative)* |
| Broker offer processing | <= 20 ms per discovery burst *(illustrative)* | `REQ-NW-PERF-002` |
| FFI rule | Broker has no actuator service IDs; safety-related mode updates never depend on campaign progress | `REQ-HPC-SF-003` |

#### 5.3.7 Calibration

| Parameter | Default | Range | Variant | Safety class |
|---|---|---|---|---|
| `CAMPAIGN_CONSENT_REQUIRED` | true | true/false | CEV/PSUV; fleet policy CVAN | SEC |
| `ACTIVATION_TIMEOUT_MS` | 30000 *(illustrative)* | 10000–60000 *(illustrative)* | All | ASIL-B / SEC |
| `MAX_CONCURRENT_TRANSFERS` | 2 *(assumption)* | 1–4 *(assumption)* | All | QM |
| `BROKER_ALLOWLIST_REVISION` | signed hash | HSM-managed | All | SEC |

#### 5.3.8 Failure modes and DTC / UDS

| Failure mode | Detection | FTTI | Safe state | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|---|
| Tampered or replayed package | HSM signature and monotonic campaign counter | At transfer start | Reject package; log security event | `U0300-56` *(illustrative)* | `0x27`/`0x29` required; NRC `0x34` on writes |
| Activation verification failure | `ara::sm` Verify negative response | `ACTIVATION_TIMEOUT_MS` *(illustrative)* | `Rollback()` to known functional state; keep RXSWIN | `U0300-56` / `B1D00-49` *(illustrative)* | `0x19`, `0x22 0xF195`, `0x31 0x0202` |
| Unlisted SOME/IP-SD or DDS offer | Signed service allowlist in `ECU-NW-BGW` | <= 20 ms *(illustrative)* | Drop offer, rate-limit source, IDS mirror | `U0101-87` *(illustrative)* | `0x22` security-event DID |
| UDS write attempted while moving | Standstill check < 5 km/h *(illustrative)* | Immediate | Reject with NRC `0x22` / `0x34` | No DTC (security event logged) | `0x2E`/`0x31`/`0x34` gated by `0x29` |

---

## 6. Cross-SWC Failure, Safe-State and Diagnostics Orchestration

The sequence below integrates G1–G5 placement with ISO 26262 safe-state handover and ISO/SAE 21434 forensic logging. `HPC-CENTRAL` freezes orchestration and holds the last authoritative mode; `ECU-SY-SAFE` and local G1/G4 islands carry the vehicle to a safe state, while OTA and diagnostic writes are blocked.

```mermaid
sequenceDiagram
    participant ZCU as "ZCU-FL"
    participant ORCH as "SWC-HPC-VSTATE-ORCH"
    participant HYP as "SWC-HPC-HYP-PRM"
    participant SAF as "ECU-SY-SAFE"
    participant EDGE as "G1 local brake and steer ECU"
    participant UCM as "SWC-HPC-UCM-BROKER"
    participant TST as "Diagnostic tester"
    ZCU->>ORCH: "ZoneHeartbeat with sequence counter"
    ORCH->>HYP: "Mode digest and partition liveness"
    HYP->>SAF: "Supervisor heartbeat"
    Note over HYP,SAF: Fault injection: compute SoC power cut
    SAF->>SAF: "Three-miss debounce and 60 ms timer illustrative"
    SAF->>EDGE: "Assert safe-state request on independent channel"
    EDGE->>EDGE: "Controlled deceleration and HV inhibition"
    SAF->>UCM: "Block campaign activation and diagnostic writes"
    TST->>UCM: "UDS 0x2E write attempt"
    UCM-->>TST: "NRC 0x22 conditions not correct"
    SAF->>SAF: "Latch EDR evidence and timestamped security log"
```

### 6.1 Consolidated DTC and UDS discipline

| DTC *(illustrative)* | Condition | Owner SWC | Primary UDS services |
|---|---|---|---|
| `U3000-49` | Supervisor heartbeat loss or internal control module failure | `SWC-HPC-HYP-PRM` | `0x19`, `0x22`, `0x14` |
| `B1D00-49` *(illustrative)* | Partition overrun or UCM activation failure | `SWC-HPC-HYP-PRM`, `SWC-HPC-UCM-BROKER` | `0x19`, `0x31 0x0201`, `0x14` |
| `U0140-87` | Lost communication with zonal/body controller | `SWC-HPC-VSTATE-ORCH` | `0x19`, `0x22` |
| `U0401-87` | Implausible powertrain/BMS data | `SWC-HPC-VSTATE-ORCH` | `0x19`, `0x22` |
| `U0300-56` *(illustrative)* | Incompatible or unverified software / variant mismatch | `SWC-HPC-UCM-BROKER` | `0x22 0xF195`, `0x31 0x0202` |
| `U3003-16` *(illustrative)* | Supply voltage out of range | `SWC-HPC-HYP-PRM` | `0x19`, `0x22` |

**Diagnostic gate:** `0x29` Authentication (preferred over `0x27`) plus standstill < 5 km/h *(illustrative)* and voltage checks precede `0x2E`, `0x2F`, `0x31`, `0x34`–`0x37`; `0x85 02` suppresses cascade DTCs during update sessions; DoIP terminates at `ECU-NW-DIAG` with TLS on port 3496 *(assumption)*.

---

## 7. Open Calibration Ledger and Gaps

- Confirm partition CPU/memory/DMA budgets and thermal thresholds against the selected silicon and cooling solution; all power, thermal and timing figures above are *(illustrative)* or *(assumption)*.
- Close the DFA for ASIL decomposition between `HPC-CENTRAL` safety MCU and `ECU-SY-SAFE`, including common-cause supply, clock and software update dependencies (ISO 26262-9 Clause 5).
- Select the E2E profile, TSN 802.1DG profile, DoIP TLS enablement and gPTP grandmaster/backup role for each variant; record the decision in the variant manifest.
- Allocate `ECU-NW-*` vECU instances between `HPC-CENTRAL` and `ZCU-*` per `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` (D7 baseline §10).
- Confirm SOTIF ODD assumptions for orchestrated comfort/thermal features where no functional-safety ASIL applies.

---

## Reality Cross-Check

- **Derived reference architecture:** the four-zone plus three-HPC topology and the three SWCs of this dossier are an engineering derivation from the 153-entry [canonical catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) and the [D7 domain derivation](../domains/07-zonal-gateways-and-hpc.md), not a bill of materials of one production vehicle.
- **Standard-defined facts checked against primary sources:** AUTOSAR AP R24-11 `ara::ucm` exposes `PackageManagement` via `ara::com` with `TransferStart`/`TransferData`/`TransferExit`, `ProcessSwPackage`, `Activate`, `Rollback`, `Finish`, `GetProgress`, `GetHistory` and `GetSwClusterInfo`; UCM does **not** initiate the update, does **not** expose diagnostic services, and explicitly does **not** enforce client authentication, access control or confidentiality, which are assigned here to `ECU-SY-OTA`, `ara::iam`, HSM verification and TLS; `ara::vucm` coordinates vehicle-wide campaigns, vehicle state, driver consent and recovery; activation requests an update session from State Management and verifies function groups in `Verify` mode; AP adaptive applications are restricted to POSIX PSE51 for freedom from interference; MACsec is a Layer 2 IEEE 802.1AE mechanism with an MKA daemon (IEEE 802.1X-2020), transparent to `ara::com`, with configurable bypass rules; AP R24-11 adds MACsec cryptographic protection and IEEE 1722 signal-service-translation support in Communication Management.
- **ASIL decomposition checked:** ISO 26262-9:2018 Clause 5 permits decomposition of safety *requirements* (not safety goals) to sufficiently independent elements per Table 1, requires dependent failure analysis to justify independence (homogeneous redundancy alone is insufficient), and leaves random hardware failure metrics at the original ASIL. This dossier therefore caps `HPC-CENTRAL` with an independent safety MCU plus `ECU-SY-SAFE` and never places G1 ASIL-D actuation solely on the central HPC.
- **Cybersecurity and update regulation checked:** ISO/SAE 21434:2021 is a technology-agnostic risk-management framework covering concept through decommissioning and supports UNECE WP.29 compliance; UN R155 governs CSMS and UN R156 governs SUMS, software identification (RXSWIN), authenticated updates and recovery. Because neither standard prescribes concrete cryptography, TLS 1.3, MACsec, SecOC, `0x29` Authentication and HSM-backed signing are recorded as explicit engineering decisions *(assumption)*.
- **Contradictions resolved:** (1) DoIP base transport offers no authentication or encryption by itself, so TLS on port 3496 *(assumption)* and `0x29` Authentication are mandatory engineering gates; (2) UCM provides no client authentication, so campaign authorization and signature verification sit above UCM in `SWC-HPC-UCM-BROKER`; (3) DDS and SOME/IP-SD are distinct middleware bindings, so `ECU-NW-BGW` performs allowlisted service bridging rather than treating them as one protocol; (4) S2S translation in R24-11 is specified for CP↔AP interoperability, so the gateway translation SWC is the single conversion point.

---
`HPC-CENTRAL` consolidation, interference and storage-lifetime controls map to `G5-029`, `G5-030`, `G5-031`, `W2-009`, `G1-037`, `G1-044` and `G8-009` on SOA deployment, hypervisor qualification, accelerator determinism and thermal/storage wear.

## References

1. AUTOSAR — *Specification of Update and Configuration Management (AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf)*, R24-11 — <https://autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf> — accessed 2026-12-26.
2. AUTOSAR — *Requirements on Update and Configuration Management (AUTOSAR_AP_RS_UpdateAndConfigurationManagement.pdf)*, R24-11 — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_RS_UpdateAndConfigurationManagement.pdf> — accessed 2026-12-26.
3. AUTOSAR — *Explanation of Adaptive Platform Design (PSE51, Machine, OS)*, R24-11 — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf> — accessed 2026-12-26.
4. AUTOSAR — *Adaptive Platform Release Overview (Communication Management changes)*, R24-11 — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf> — accessed 2026-12-26.
5. AUTOSAR — *Explanation of MACsec and MKA Protocols implementation and configuration guidelines*, R24-11 — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_MACsec.pdf> — accessed 2026-12-26.
6. AUTOSAR — *Adaptive Platform overview (`ara::ucm`, `ara::vucm`, POSIX OS)* — <https://www.autosar.org/standards/adaptive-platform> — accessed 2026-12-26.
7. ISO — *ISO 26262-9:2018, Road vehicles — Functional safety — Part 9: ASIL-oriented and safety-oriented analyses* — <https://www.iso.org/standard/68391.html> — accessed 2026-12-26.
8. ISO/SAE — *ISO/SAE 21434:2021, Road vehicles — Cybersecurity engineering* — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26.
9. UNECE — *UN Regulation No. 155 — Cyber security and cyber security management system* — <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security> — accessed 2026-12-26.
10. UNECE — *UN Regulation No. 156 — Software update and software update management system* — <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update> — accessed 2026-12-26.
11. ISO — *ISO 14229-1:2020, Road vehicles — Unified diagnostic services (UDS)* — <https://www.iso.org/standard/72439.html> — accessed 2026-12-26.
12. ISO — *ISO 13400-2:2025, Road vehicles — Diagnostic communication over Internet Protocol (DoIP)* — <https://www.iso.org/standard/87961.html> — accessed 2026-12-26.
[Frozen research evidence index](../../../research/KNOWLEDGE_INDEX.md)
