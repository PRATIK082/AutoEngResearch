# HPC-COCKPIT Level Chain

> Canonical package generated from 01d dossier. Source of truth: [hpc-cockpit.md](../../book/01d-domain-ecu-vmodel/ecus/hpc-cockpit.md).

## 4. V-Model Level Chain with Paired ATP / STP / ITP / UTP

The chain follows ASPICE 4.1 `DOM`/`SYS.1`/`SYS.2`/`HWE`/`SWE.1`-`SWE.4` and the [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §1.1, preserving the `REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP` ID schema of the v-model extension. Each row carries a `**Status**: Approved` gate and an explicit `**Implements**:` directive.

| Level | Development artefact ID and content | Paired test artefact ID and content | `Implements` directive | Trace to baseline ID | Verification method | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-HCKP-001` — Three-HPC plus four-zone placement policy, CSMS/SUMS scope and variant applicability | `ATP-HCKP-001` — placement, regulatory and OTA acceptance review | **Implements**: `REQ-HCKP-CFG-001` | `DOM-SDV-001`, `DOM-SDV-003` | Review with OEM system engineering and safety assessor | **Status**: Approved |
| `SYS.1` | `SYS1-HCKP-001` — Customer-visible safety HMI, cluster tell-tales, DMS and QM infotainment functions, safety goals and FTTI for QM compositor hang, display link loss or DMS warning fault; ASIL D *(illustrative)* | `ATP-HCKP-002` — vehicle HIL acceptance of safe state, warnings and OTA | **Implements**: `SF-SDV-001` | `REQ-HCKP-SF-001` | Vehicle HIL and fault-injection campaign | **Status**: Approved |
| `HAZ` | `HAZ-HCKP-001` — HARA and DFA for QM compositor hang, display link loss or DMS warning fault, shared GPU/DMA/clock and dual-domain gPTP timebase | `STP-HCKP-001` — hazard and dependent-failure fault-injection test | **Implements**: `HAZ-SDV-001` | ISO 26262-3/-9 | HARA/FTA workshop and independence audit | **Status**: Approved |
| `SYS.2` | `SYS2-HCKP-001` — TSR and allocation to hypervisor partitions, independent safety island, AP/CP split, TSN plane A/B | `STP-HCKP-001` — system FFI, timebase skew and safe-state test | **Implements**: `REQ-HCKP-SF-002`, `REQ-HCKP-PERF-001` | `REQ-NW-SF-004` | Integration bench with four ZCU simulators | **Status**: Approved |
| `HWE` | `HWE-HCKP-001` — Dual compute SoC, lockstep safety island, ECC DDR, HSM, A/B flash, liquid or forced-air cold plate, redundant supplies | `STP-HCKP-002` — power-cut, ECC, clock and thermal fault injection | **Implements**: `REQ-HCKP-ENV-001`, `REQ-HCKP-ENV-003` | `HWE-SDV-003` | HIL electrical, EMC and thermal stress | **Status**: Approved |
| `SWE.1` | `SWE1-HCKP-001` — SSR for E2E/SecOC, time-integrity check, SEooC-FFI assumptions and Dem/EDR reporting | `ITP-HCKP-001` — software requirements integration test on target | **Implements**: `REQ-HCKP-FR-001`, `REQ-HCKP-SF-003` | `SWE1-SDV-001` | Automated target-bench tests | **Status**: Approved |
| `SWE.2` | `SWE2-HCKP-001` — Partitions, 3 primary SWCs, `ara::com`/DDS/SOME/IP service ports, scheduling and hypervisor budgets | `ITP-HCKP-002` — FFI, S2S, UCM and UDS routing integration | **Implements**: `ARCH-HCKP-001`, `REQ-HCKP-CFG-002` | `ARCH-HPC-001` | FFI stress and protocol conformance | **Status**: Approved |
| `SWE.3` | `SWE3-HCKP-001` — Runnables, state machines, dual-inverted safety state, watchdog and safe-state transitions | `UTP-HCKP-001` — module unit tests with fault injection and boundary values | **Implements**: `MOD-HCKP-001`, `REQ-HCKP-DIAG-002` | `MOD-HPC-001` | Unit harness with code coverage | **Status**: Approved |
| `SWE.4` | `SWE4-HCKP-001` — PSE51-conformant C/C++ constructs, static allocation in safety partition, MISRA/CERT guards | `UTP-HCKP-002` — static analysis, MISRA/CERT compliance, Dem checks | **Implements**: `REQ-HCKP-SF-003` | Requirement Decomposition Standard §7 | Static analysis plus unit verification | **Status**: Approved |

**Safety analysis link:** `HAZ-HCKP-001` (HARA for loss of ASIL-B safety HMI/tell-tale display, misleading warning overlay, DMS warning failure and QM-to-safety interference over shared GPU/display) feeds `SYS1-HCKP-001`, `SYS2-HCKP-001`, `SWE1-HCKP-001` and `HWE-HCKP-001`; ASIL-B(D) decomposition and SEooC-FFI independence over shared supply, clock, display link and GPU bandwidth shall be justified by DFA per [ISO 26262-9:2018 Clause 5.4.9 / Table 1](https://www.iso.org/standard/68391.html) — accessed 2026-12-26 *(decomposition scheme is an assumption pending safety case; hardware metric targets stay at parent ASIL)*.

### 4.1 Paired ATP / STP / ITP / UTP matrix

| Test ID | Paired with | Scope | Pass criterion |
|---|---|---|---|
| `ATP-HCKP-001` / `ATP-HCKP-002` | `DOM` / `SYS.1` | G1-G5 placement, ASIL-B safety HMI isolation, dual-domain time sync and per-partition A/B OTA, variant and regulatory acceptance | Zero G1 actuator paths routed solely through this ECU; safe state reached within FTTI *(illustrative)* |
| `STP-HCKP-001` / `STP-HCKP-002` | `SYS.2` / `HAZ` / `HWE` | Allocation, FFI, dual-domain timebase, supply/clock cut, ECC and thermal fault injection | Supervisor tick overrun = 0; independent G1/G4 path intact; invalid timebase rejected |
| `ITP-HCKP-001` / `ITP-HCKP-002` | `SWE.1` / `SWE.2` | E2E/SecOC, S2S translation, UDS/DoIP routing, partition isolation and heartbeat | Corrupted PDUs substituted; unauthenticated writes return NRC 0x34 |
| `UTP-HCKP-001` / `UTP-HCKP-002` | `SWE.3` / `SWE.4` | Runnable logic, state guards, static analysis, MISRA/CERT and Dem reporting | 100 percent branch coverage on ASIL module *(illustrative target)*; zero MISRA violations |

```mermaid
flowchart LR
    DOM["DOM HPC-COCKPIT placement and regulatory intent"]
    SYS1["SYS.1 HPC-COCKPIT vehicle goals and FTTI"]
    HAZ["HAZ HPC-COCKPIT HARA and DFA"]
    SYS2["SYS.2 HPC-COCKPIT TSR allocation and FFI"]
    HWE["HWE HPC-COCKPIT SoC safety island and PHYs"]
    SWE1["SWE.1 HPC-COCKPIT SSR and E2E checks"]
    SWE2["SWE.2 HPC-COCKPIT SWCs partitions and services"]
    SWE3["SWE.3 HPC-COCKPIT runnables and state machines"]
    SWE4["SWE.4 HPC-COCKPIT MISRA CERT code guards"]
    ATP["ATP-HCKP acceptance verification"]
    STP["STP-HCKP system and hardware verification"]
    ITP["ITP-HCKP software integration verification"]
    UTP["UTP-HCKP module and unit verification"]
    DOM --> SYS1 --> SYS2 --> HWE
    SYS1 --> HAZ --> SYS2
    SYS2 --> SWE1 --> SWE2 --> SWE3 --> SWE4
    DOM -.-> ATP
    SYS1 -.-> ATP
    HAZ -.-> STP
    SYS2 -.-> STP
    HWE -.-> STP
    SWE1 -.-> ITP
    SWE2 -.-> ITP
    SWE3 -.-> UTP
    SWE4 -.-> UTP
    ATP -.-> UTP
    STP -.-> ITP
    ITP -.-> UTP
```

*V-chain basis:* ASPICE 4.1 SYS.1/SYS.2/HWE/SWE.1-SWE.4, ISO 26262-9 DFA link and Requirement Decomposition Standard §3.

---
