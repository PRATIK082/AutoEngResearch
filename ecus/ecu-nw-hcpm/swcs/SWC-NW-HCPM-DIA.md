# SWC-NW-HCPM-DIA

**Parent ECU:** `ECU-NW-HCPM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-hcpm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-hcpm.md).

### 6.5 `SWC-NW-HCPM-DIA` — Supervisor Diagnostics, Authentication and Update Gate

**Responsibility:** dispatch UDS services over DoIP through `ECU-NW-DIAG`, gate manifest and policy writes with `0x29` Authentication (preferred) or `0x27` SecurityAccess (legacy), enforce UN R156 01 series RXSWIN and A/B rollback preconditions, and keep diagnostic sessions from muting the safety-island channel. **Partitioning:** AP `ara::diag` with CP `Dcm`/`Dem` bridge on the safety island. **Contract:** consumes `UdsRequest`, `Rxswin`, `DemEvent`; produces `PolicyWrite_Gate`, `RidResult`, `Rxswin_Read`, `SecurityEvent`.

#### Block architecture

```mermaid
flowchart LR
    TST["Authorised tester or OEM backend"]
    DIAG["ECU-NW-DIAG DoIP router"]
    DCM["UDS dispatcher 0x10 0x14 0x19 0x22 0x27 0x28 0x29 0x2E 0x31 0x3E 0x85"]
    AUTH["0x29 Authentication preferred with 0x27 fallback"]
    GATE["Standstill power RXSWIN and A B slot gate"]
    DEM["Dem local supervisor events"]
    PART["SWC-NW-HCPM-PART policy store"]
    ISL["SWC-NW-HCPM-ISL safety plane"]
    TST -->|"TLS DoIP"| DIAG
    DIAG --> DCM
    DCM --> AUTH
    AUTH -->|"Authenticated"| GATE
    AUTH -->|"Failed"| DEM
    GATE -->|"Preconditions met"| PART
    GATE -->|"Preconditions failed"| DEM
    DCM -->|"Read only"| DEM
    DCM -.->|"Never gates or mutes"| ISL
```

#### Decision flowchart with explicit fail-safe branch

```mermaid
flowchart TD
    REQ["UDS write or RID request received"] --> SVC{"Service class"}
    SVC -->|"Read 0x19 0x22 or 0x3E"| READ["Serve read only DID and DTC data"]
    SVC -->|"Write 0x2E or RID 0x31"| AUTH["Require 0x29 Authentication or 0x27 SecurityAccess"]
    AUTH -->|"Authentication failed"| DENY["Deny request and log SecurityEvent"]
    AUTH -->|"Authenticated"| PRE{"Standstill updatable state power and RXSWIN valid"}
    PRE -->|"No"| DENY
    PRE -->|"Yes"| EXEC["Execute with A B rollback and island confirmation"]
    EXEC -->|"Deadline miss or abort"| ROLL["Restore last known good manifest and keep journal"]
    EXEC -->|"Success"| OK["Report positive response and updated RXSWIN"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant TST as "Authorised Tester"
    participant DIA as "ECU-NW-DIAG"
    participant SUP as "Supervisor DIA"
    participant HSM as "HSM and PKI Verification"
    participant UCM as "ECU-SY-UCM"
    participant ISL as "Safety Island ISL"
    TST->>DIA: "UDS 0x29 Authentication request over DoIP"
    DIA->>SUP: "Route certificate or challenge response"
    SUP->>HSM: "Verify certificate chain and freshness"
    HSM-->>SUP: "Authenticated with session key"
    TST->>SUP: "0x2E partition policy or 0x31 self test"
    SUP->>ISL: "Request standstill and updatable state confirmation"
    ISL-->>SUP: "Standstill confirmed and safety plane unaffected"
    alt RXSWIN and power valid
        SUP->>UCM: "Stage to inactive A B slot with rollback guard"
        UCM-->>SUP: "Activation verified and RXSWIN reported"
    else Precondition failed
        SUP-->>TST: "Negative response and SecurityEvent logged"
    end
```

#### State view

```mermaid
stateDiagram-v2
    state "DIAGNOSTIC IDLE" as IDLE
    state "AUTHENTICATING" as AUTH
    state "PRECONDITION CHECK" as CHECK
    state "SERVICE EXECUTION" as EXEC
    state "ROLLBACK RESTORE" as ROLLBACK
    state "SESSION CLOSED SAFE" as CLOSED
    IDLE --> AUTH : Write or RID request
    AUTH --> CHECK : 0x29 or 0x27 passed
    AUTH --> CLOSED : Authentication failed
    CHECK --> EXEC : Standstill power and RXSWIN valid
    CHECK --> CLOSED : Precondition failed
    EXEC --> CLOSED : Positive response
    EXEC --> ROLLBACK : Activation or self test aborted
    ROLLBACK --> IDLE : Last known good manifest restored
```

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC / local event | Condition | Detection owner | Safe state | Regulatory / UDS handling |
|---|---|---|---|---|
| `BootPartitionFault` (local Dem) | Manifest signature invalid, variant mismatch, anti-rollback trip or register readback mismatch | `SWC-NW-HCPM-PART` | Abort guest launch; hold host in reset; island safe handshake | UDS `0x19` local Dem; DID `0xF6A0` *(illustrative)*; `0x29` Authentication or `0x27` for policy recovery |
| `BudgetViolation` (local Dem) | QM CPU, GPU/NPU, DMA, memory-bandwidth or cache ceiling exceeded for calibrated window *(illustrative)* | `SWC-NW-HCPM-BUDG` | Throttle or quarantine QM guest; preserve safety reservation; island handover if violated | UDS `0x19`; DID `0xF6A1` *(illustrative)*; RID `0x0311` standstill interference self-test |
| `IslandArbitrationFault` (local Dem) | Heartbeat debounce exhausted, lockstep alarm, supply/clock fault or dual-inverted word mismatch | `SWC-NW-HCPM-ISL` | Assert bounded minimum-risk safe state via `ECU-SY-SAFE` and zone safety islands; independent host reset | UDS `0x19` read-only; island channel never gated by `0x28`/`0x85`; RID `0x0312` standstill self-test |
| `FfiEvidenceIntegrity` (local Dem) | StbM skew, sequence gap, CRC or HSM signing failure in interference journal | `SWC-NW-HCPM-FFI` | Withhold affected evidence window; never claim FFI compliance from missing data | UDS `0x19`; DID `0xF6A2` *(illustrative)*; export read-only under `0x29`/`0x27` |
| `SupervisorAuthDenied` (security event) | Failed `0x29` Authentication or `0x27` SecurityAccess on manifest write, RID or journal erase | `SWC-NW-HCPM-DIA` | Deny write; preserve last known-good manifest and append-only journal | UDS negative response; security event mirrored to `ECU-SY-SEC` and IDS |
| `RxswinMismatch` (local Dem) | Missing or inconsistent RXSWIN for hypervisor or safety-island update | `SWC-NW-HCPM-DIA` | Refuse activation; retain previous version or safe state under UN R156 01 series | UDS `0x22` DID `0xF6A3` *(illustrative)*; RXSWIN readable via OBD/DoIP |
| `SyncStatusInvalid` (interface event) | `ECU-NW-TSYNC` reports holdover/free-running beyond calibrated skew *(illustrative)* | `SWC-NW-HCPM-FFI` / `BUDG` | Reject cross-HPC evidence window; safety island maintains arbitration | UDS `0x19`; `REQ-NW-HCPM-IF-003` |

---

## Reality Cross-Check

1. **Discovery anchor and canonical status.** [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 row 16 classifies `ECU-NW-HCPM` as `P2`, `Forward-looking`, `D7`, `DERIVED` from D7 gaps `G8`/`G9` and D5 `GAP-D5-16`; §2.2 explicitly states that additional physical HCPs are covered parametrically by `HPC-CENTRAL` / `HPC-ADAS` / `HPC-COCKPIT` **plus** this supervisor. The dossier therefore does not invent a fourth metal HPC; it allocates the 5 SWCs to a Type-1 host partition plus companion lockstep safety island on each physical HCP. Cross-references: [hpc-central.md](./hpc-central.md), [hpc-adas.md](./hpc-adas.md), [hpc-cockpit.md](./hpc-cockpit.md), [ecu-sy-safe.md](./ecu-sy-safe.md).
2. **AUTOSAR R26-11 and AP platform design.** AUTOSAR's [R26-11 release announcement](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (accessed 2026-12-26) confirms updates to both Classic and Adaptive Platforms, communication, security and software integration for SDVs; the [AUTOSAR AP EXP Platform Design R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf) (accessed 2026-12-26) documents platform partitioning and execution/state management context. Exact R26-11 clause-level hypervisor API bindings and PSE51 restrictions remain an OEM toolchain calibration item *(assumption)*.
3. **ISO 26262-9:2018 FFI/DFA and the `G9` prohibition.** [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) (accessed 2026-12-26) provides Clause 5.4.9 / Table 1 ASIL decomposition rules, Clause 6 dependent-failure analysis and Clause 7 evaluation; [07-zonal-gateways-and-hpc.md](../web-evidence/07-zonal-gateways-and-hpc.md) `G9` and [08-safety-cyber-ota-diagnostics.md](../web-evidence/08-safety-cyber-ota-diagnostics.md) `G-D8-08` record that **safety requirements only, never safety goals, may be decomposed**, hardware metric targets stay at the parent ASIL, and sufficient independence plus DFA must be evidenced. No ASIL-D is claimed from hypervisor certification alone; a commercial Type-1 hypervisor safety brief is a component input, not a vehicle safety case.
4. **Type-1 isolation mechanisms and shared-resource gap.** The 2026-12-26 corpus ([central-hpc.md](../../01-vehicle-ee-architecture/central-hpc.md) §3.1–§3.2 and [07-zonal-gateways-and-hpc.md](../web-evidence/07-zonal-gateways-and-hpc.md) §2.2) confirms static core pinning, MMU/IOMMU/SMMU spatial isolation, bounded temporal scheduling and controlled inter-VM communication, and explicitly flags shared GPU/NPU/DMA interference as needing IOMMU and bandwidth analysis. Consequently `SWC-NW-HCPM-BUDG` and `SWC-NW-HCPM-FFI` make cache way partitioning, interconnect QoS and WCET interference measurement first-class requirements rather than assumed properties.
5. **Safety-island architecture.** [central-hpc.md](../../01-vehicle-ee-architecture/central-hpc.md) §4 documents the independent lockstep MCU / in-SoC safety island pattern with independent power, reset and clock supervising the application SoC and retaining authority over safety-critical outputs; the dossier maps this to `SWC-NW-HCPM-ISL` and the `G1` boundary firewall (`ECU-SY-SAFE` plus ZCU safety islands).
6. **Diagnostic security separation (`0x27` vs `0x29`) and OTA.** [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) (accessed 2026-12-26) retains `0x27` SecurityAccess (symmetric seed-key) and `0x29` Authentication (PKI APCE or challenge-response ACR) as distinct services; `REQ-NW-HCPM-SEC-003` selects `0x29` preferred with `0x27` legacy fallback. [UN R155 [2025/5]](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng) and UN R156 01 series (in force 2026-06-04) bound CSMS/SUMS, signed manifests, safe-state/rollback, sufficient power and dedicated RXSWIN per type approval; `REQ-NW-HCPM-DIA-004` and `REQ-NW-HCPM-SEC-004` implement those gates.
7. **SOTIF applicability.** ISO 21448:2022 is **not** the primary hazard basis for a platform FFI supervisor, but informs systematic shared-resource interference and inadequate temporal-isolation specification where QM workload variation can violate safety timing without a single diagnosed fault *(assumption)*.
8. **Web verification limitation and calibration ledger.** Three `websearch` calls returned HTTP 429 in this session; per the brief the fallback used `ctx_index` URL fetches (AUTOSAR R26-11 release, AUTOSAR AP EXP Platform Design R25-11, hypervisor safety brief, ASIL decomposition whitepaper) plus the repository's 2026-12-26 web-verified primary-source corpus. The ISO 26262-9 page returned HTTP 403 on direct fetch and is cited from the audited corpus. Open calibration ledger: parent safety goal ASIL and FTTI, decomposed-requirement ASIL split, CPU reservation 20 percent, cache way mask, DMA and memory-bandwidth ceilings, 10 ms isolation tick, 100 ms FFI cage, 3-miss / 60 ms heartbeat debounce, thermal throttle thresholds, DID `0xF6A0`..`0xF6A3` and RID `0x0311`/`0x0312` allocation, and SEooC-FFI assumption set *(all illustrative or assumption)* require OEM HARA/TARA, silicon interference measurement and safety assessor sign-off before production release.

---

## References

All sources accessed **2026-12-26**:

1. AUTOSAR, AUTOSAR Release R26-11 Now Available (CP and AP updates, communication, security, SDV/CAPI) — https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available (accessed 2026-12-26)
2. AUTOSAR, AP R25-11 Explanation of Platform Design (partitioning, execution and platform services) — https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf (accessed 2026-12-26)
3. AUTOSAR, Adaptive Platform overview — https://www.autosar.org/standards/adaptive-platform (accessed 2026-12-26)
4. ISO 26262-9:2018 — Road vehicles, Functional safety, Part 9: ASIL-oriented and safety-oriented analyses (Clause 5.4.9 / Table 1, Clause 6 DFA, Clause 7) — https://www.iso.org/standard/68391.html (accessed 2026-12-26)
5. ISO 26262-3:2018 — Concept phase — https://www.iso.org/standard/68385.html (accessed 2026-12-26)
6. ISO 26262-4:2018 — Product development at the system level — https://www.iso.org/standard/68386.html (accessed 2026-12-26)
7. ISO 26262-8:2018 — Supporting processes (SEooC and dependent-failure evidence context) — https://www.iso.org/standard/68389.html (accessed 2026-12-26)
8. ISO 21448:2022 — Safety of the intended functionality (SOTIF) — https://www.iso.org/standard/77490.html (accessed 2026-12-26)
9. ISO/SAE 21434:2021 — Road vehicles, Cybersecurity engineering — https://www.iso.org/standard/70918.html (accessed 2026-12-26)
10. ISO 14229-1:2026 — Unified diagnostic services, Part 1: Application layer (`0x27` SecurityAccess and `0x29` Authentication) — https://www.iso.org/standard/87962.html (accessed 2026-12-26)
11. ISO 13400-2:2025 — Diagnostics over Internet Protocol (DoIP) — https://www.iso.org/fr/standard/13400-2?browse=ics (accessed 2026-12-26)
12. ISO 16750-2:2023 — Environmental conditions and tests for electrical/electronic equipment, Part 2: Electrical loads — https://www.iso.org/standard/76119.html (accessed 2026-12-26)
13. UN Regulation No. 155 [2025/5] — Cybersecurity and Cybersecurity Management System — https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng (accessed 2026-12-26)
14. UN Regulation No. 156 01 series — Software Updates and Software Update Management System (in force 2026-06-04) — https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf (accessed 2026-12-26); ECE/TRANS/WP.29/GRVA/2025/28 RXSWIN justification — https://unece.org/sites/default/files/2025-05/ECE-TRANS-WP.29-GRVA-2025-28e.pdf (accessed 2026-12-26)
15. UN Regulation No. 10, 07 series amendment 4 — Electromagnetic compatibility — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf (accessed 2026-12-26)
16. IEEE Std 802.1AS-2025 (gPTP) — https://standards.ieee.org/standard/802_1AS-2025.html (accessed 2026-12-26); IEEE Std 802.1DG-2025 Automotive TSN Profile — https://standards.ieee.org/ieee/802.1DG/7480/ (accessed 2026-12-26)
17. QNX Hypervisor for Safety 8.0 product brief (Type-1 hypervisor partitioning and safety-island context) — https://qnx.software/content/dam/qnx-xwalk/pdf/product-briefs/qnx-hypervisor-for-safety-8-product-brief.pdf (accessed 2026-12-26); QNX for Automotive mixed-criticality brief — https://qnx.software/content/dam/qnx-xwalk/pdf/industry-briefs/qnx-automotive-solutions-short.pdf (accessed 2026-12-26)
18. Texas Instruments, ASIL decomposition summary (ISO 26262-9:2018 Table 1) — https://ti.com/lit/wp/sway028/sway028.pdf (accessed 2026-12-26)
19. Infineon, ASIL decomposition knowledge base (ISO 26262-9:2018 Table 1 discussion) — https://community.infineon.com/t5/Knowledge-Base-Articles/ASIL-decomposition-ISO-26262/ta-p/852405 (accessed 2026-12-26)
20. UDS `0x27` vs `0x29` authentication analysis (ISO 14229-1:2020/2026) — https://simmasoftware.com/uds-security-access-authentication (accessed 2026-12-26); ISO 14229-1:2026 edition changes — https://diadrom.com/insights/iso-14229-1-2026-what-changed (accessed 2026-12-26)
