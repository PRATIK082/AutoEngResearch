# HPC-ADAS Level Chain

> Canonical package generated from 01d dossier. Source of truth: [hpc-adas.md](../../book/01d-domain-ecu-vmodel/ecus/hpc-adas.md).

## 4. V-Model Level Chain with Paired ATP / STP / ITP / UTP

The chain follows ASPICE 4.1 `DOM`/`SYS.1`/`SYS.2`/`HWE`/`SWE.1`-`SWE.4` and the [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §1.1, preserving the `REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP` ID schema of the v-model extension. Each row carries a `**Status**: Approved` gate and an explicit `**Implements**:` directive.

| Level | Development artefact ID and content | Paired test artefact ID and content | `Implements` directive | Trace to baseline ID | Verification method | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-HADA-001` — Three-HPC plus four-zone placement policy, CSMS/SUMS scope and variant applicability | `ATP-HADA-001` — placement, regulatory and OTA acceptance review | **Implements**: `REQ-HADA-CFG-001` | `DOM-SDV-001`, `DOM-SDV-003` | Review with OEM system engineering and safety assessor | **Status**: Approved |
| `SYS.1` | `SYS1-HADA-001` — Customer-visible perception, fusion, planning, ADS supervision and MRM functions, safety goals and FTTI for sensor disagreement, invalid dual-domain timebase or compute failure; ASIL D *(illustrative)* | `ATP-HADA-002` — vehicle HIL acceptance of safe state, warnings and OTA | **Implements**: `SF-SDV-001` | `REQ-HADA-SF-001` | Vehicle HIL and fault-injection campaign | **Status**: Approved |
| `HAZ` | `HAZ-HADA-001` — HARA and DFA for sensor disagreement, invalid dual-domain timebase or compute failure, shared GPU/DMA/clock and dual-domain gPTP timebase | `STP-HADA-001` — hazard and dependent-failure fault-injection test | **Implements**: `HAZ-SDV-001` | ISO 26262-3/-9 | HARA/FTA workshop and independence audit | **Status**: Approved |
| `SYS.2` | `SYS2-HADA-001` — TSR and allocation to hypervisor partitions, independent safety island, AP/CP split, TSN plane A/B | `STP-HADA-001` — system FFI, timebase skew and safe-state test | **Implements**: `REQ-HADA-SF-002`, `REQ-HADA-PERF-001` | `REQ-NW-SF-004` | Integration bench with four ZCU simulators | **Status**: Approved |
| `HWE` | `HWE-HADA-001` — Dual compute SoC, lockstep safety island, ECC DDR, HSM, A/B flash, liquid or forced-air cold plate, redundant supplies | `STP-HADA-002` — power-cut, ECC, clock and thermal fault injection | **Implements**: `REQ-HADA-ENV-001`, `REQ-HADA-ENV-003` | `HWE-SDV-003` | HIL electrical, EMC and thermal stress | **Status**: Approved |
| `SWE.1` | `SWE1-HADA-001` — SSR for E2E/SecOC, time-integrity check, SEooC-FFI assumptions and Dem/EDR reporting | `ITP-HADA-001` — software requirements integration test on target | **Implements**: `REQ-HADA-FR-001`, `REQ-HADA-SF-003` | `SWE1-SDV-001` | Automated target-bench tests | **Status**: Approved |
| `SWE.2` | `SWE2-HADA-001` — Partitions, 3 primary SWCs, `ara::com`/DDS/SOME/IP service ports, scheduling and hypervisor budgets | `ITP-HADA-002` — FFI, S2S, UCM and UDS routing integration | **Implements**: `ARCH-HADA-001`, `REQ-HADA-CFG-002` | `ARCH-HPC-001` | FFI stress and protocol conformance | **Status**: Approved |
| `SWE.3` | `SWE3-HADA-001` — Runnables, state machines, dual-inverted safety state, watchdog and safe-state transitions | `UTP-HADA-001` — module unit tests with fault injection and boundary values | **Implements**: `MOD-HADA-001`, `REQ-HADA-DIAG-002` | `MOD-HPC-001` | Unit harness with code coverage | **Status**: Approved |
| `SWE.4` | `SWE4-HADA-001` — PSE51-conformant C/C++ constructs, static allocation in safety partition, MISRA/CERT guards | `UTP-HADA-002` — static analysis, MISRA/CERT compliance, Dem checks | **Implements**: `REQ-HADA-SF-003` | Requirement Decomposition Standard §7 | Static analysis plus unit verification | **Status**: Approved |

**Safety analysis link:** `HAZ-HADA-001` (HARA for loss of `HPC-ADAS` fusion/planning, sensor disagreement, invalid gPTP timebase and unintended constrained actuator request) feeds `SYS1-HADA-001`, `SYS2-HADA-001`, `SWE1-HADA-001` and `HWE-HADA-001`; ASIL decomposition `D(D) + QM(D)` or `B(D) + B(D)` across hypervisor partitions and the independent safety island shall be justified by DFA per [ISO 26262-9:2018 Clause 5.4.9 / Table 1](https://www.iso.org/standard/68391.html) — accessed 2026-12-26 *(decomposition scheme is an assumption pending safety case; hardware metric targets stay at parent ASIL; steering execution stays on `ECU-CH-EPS` on `SAFETY-ISLAND`)*.

### 4.1 Paired ATP / STP / ITP / UTP matrix

| Test ID | Paired with | Scope | Pass criterion |
|---|---|---|---|
| `ATP-HADA-001` / `ATP-HADA-002` | `DOM` / `SYS.1` | G1-G5 placement, dual-domain gPTP time integrity, constrained MRM request path and hypervisor FFI, variant and regulatory acceptance | Zero G1 actuator paths routed solely through this ECU; safe state reached within FTTI *(illustrative)* |
| `STP-HADA-001` / `STP-HADA-002` | `SYS.2` / `HAZ` / `HWE` | Allocation, FFI, dual-domain timebase, supply/clock cut, ECC and thermal fault injection | Supervisor tick overrun = 0; independent G1/G4 path intact; invalid timebase rejected |
| `ITP-HADA-001` / `ITP-HADA-002` | `SWE.1` / `SWE.2` | E2E/SecOC, S2S translation, UDS/DoIP routing, partition isolation and heartbeat | Corrupted PDUs substituted; unauthenticated writes return NRC 0x34 |
| `UTP-HADA-001` / `UTP-HADA-002` | `SWE.3` / `SWE.4` | Runnable logic, state guards, static analysis, MISRA/CERT and Dem reporting | 100 percent branch coverage on ASIL module *(illustrative target)*; zero MISRA violations |

```mermaid
flowchart LR
    DOM["DOM HPC-ADAS placement and regulatory intent"]
    SYS1["SYS.1 HPC-ADAS vehicle goals and FTTI"]
    HAZ["HAZ HPC-ADAS HARA and DFA"]
    SYS2["SYS.2 HPC-ADAS TSR allocation and FFI"]
    HWE["HWE HPC-ADAS SoC safety island and PHYs"]
    SWE1["SWE.1 HPC-ADAS SSR and E2E checks"]
    SWE2["SWE.2 HPC-ADAS SWCs partitions and services"]
    SWE3["SWE.3 HPC-ADAS runnables and state machines"]
    SWE4["SWE.4 HPC-ADAS MISRA CERT code guards"]
    ATP["ATP-HADA acceptance verification"]
    STP["STP-HADA system and hardware verification"]
    ITP["ITP-HADA software integration verification"]
    UTP["UTP-HADA module and unit verification"]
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
