# ZCU-RL Level Chain

> Canonical package generated from 01d dossier. Source of truth: [zcu-rl.md](../../book/01d-domain-ecu-vmodel/ecus/zcu-rl.md).

## 4. V-Model Level Chain with Paired ATP / STP / ITP / UTP

The chain follows ASPICE 4.1 `DOM`/`SYS.1`/`SYS.2`/`HWE`/`SWE.1`-`SWE.4` and the [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §1.1, preserving the `REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP` ID schema of the v-model extension. Each row carries a `**Status**: Approved` gate and an explicit `**Implements**:` directive.

| Level | Development artefact ID and content | Paired test artefact ID and content | `Implements` directive | Trace to baseline ID | Verification method | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-ZRL-001` — Four-zone plus three-HPC superset, G1-G5 placement policy and `VAR-CEV-001`/`VAR-PSUV-001`/`VAR-CVAN-001` scope | `ATP-ZRL-001` — OEM feature policy, variant coverage and placement review | **Implements**: `REQ-ZRL-CFG-001` | `DOM-SDV-003`, `REQ-NW-CFG-001` | Acceptance review of variant matrix and placement gates | **Status**: Approved |
| `SYS.1` | `SYS1-ZRL-001` — Customer-visible rear-left rim I/O, EPB and suspension safety gateway functions and safety goal: no single ZCU-RL fault violates G1 braking, steering, airbag, HV or pyro paths; ASIL D *(illustrative)* | `ATP-ZRL-002` — vehicle-level HIL power-cut and safety-goal validation | **Implements**: `SF-SDV-001` | `REQ-ZRL-SF-001` | HARA/FTA and vehicle HIL safety validation | **Status**: Approved |
| `HAZ` | `HAZ-ZRL-001` — HARA for loss of ZCU-RL supervision, EPB gateway timeout or local clamp-hold fault and corrupted zone signals; DFA over shared supply, clock and gPTP timebase | `STP-ZRL-001` — hazard fault-injection and dependent-failure verification | **Implements**: `HAZ-SDV-001` | ISO 26262-3/-9 | HARA workshop, FTA and DFA independence audit | **Status**: Approved |
| `SYS.2` | `SYS2-ZRL-001` — TSR: FTTI <= 20 ms, heartbeat 20 ms / 3-miss debounce, safe state = comfort rails off + safety island hold *(illustrative)* | `STP-ZRL-001` — system timing and safe-state fault injection | **Implements**: `REQ-ZRL-PERF-003`, `REQ-ZRL-SF-002` | `REQ-NW-SF-002`, `REQ-NW-PERF-003` | System integration HIL with timestamped fault injection | **Status**: Approved |
| `SYS.2` | `SYS2-ZRL-002` — Allocation to `ZCU-RL` host, rim LIN/CAN FD, dual TSN plane, independent safety island and G1/G4 boundaries | `STP-ZRL-002` — network topology, dual-domain failover and FFI system test | **Implements**: `REQ-ZRL-IF-001`, `REQ-ZRL-SF-004` | `REQ-NW-SF-004` | Topology audit, plane A/B failover and FFI stress test | **Status**: Approved |
| `HWE` | `HWE-ZRL-001` — Lockstep safety island, independent supply/clock, HSM, smart power switches, TC10 PHY, ISO 16750 / UN R10 | `STP-ZRL-002` — hardware-in-loop electrical, EMC and fault-injection test | **Implements**: `REQ-ZRL-ENV-001`, `REQ-ZRL-ENV-003` | `HWE-SDV-002` | Bench electrical qualification, EMC chamber, lockstep injection | **Status**: Approved |
| `SWE.1` | `SWE1-ZRL-001` — SSR: E2E/SecOC checks before actuation or forwarding, safe-default substitution, Dem reporting, `safeTranslation` | `ITP-ZRL-001` — SWC integration conformance and corrupted-PDU injection | **Implements**: `REQ-ZRL-FR-001`, `REQ-ZRL-SEC-002` | `REQ-NW-IF-001` | Integration test on target with corrupted PDU/MAC injection | **Status**: Approved |
| `SWE.2` | `SWE2-ZRL-001` — Software architecture: 3 primary SWCs, RTE/VFB, CP BSW stack, partition mapping and dual-domain gPTP client | `ITP-ZRL-002` — RTE integration, scheduling and resource headroom test | **Implements**: `ARCH-ZRL-001`, `REQ-ZRL-CFG-003` | `ARCH-SDV-002` | RTE trace, WCET/CPU-load measurement, partition audit | **Status**: Approved |
| `SWE.3` | `SWE3-ZRL-001` — Module design: runnables, state machines, dual-inverted safety storage, bounded loops, DTC/Dem contracts ``U1002-68` / `U10B1-87`` | `UTP-ZRL-001` — module unit tests and state-transition coverage | **Implements**: `MOD-ZRL-001`, `REQ-ZRL-DIAG-002` | `MOD-SDV-001` | Unit test with branch/MC-DC coverage *(ASIL-D target per ISO 26262-6)* | **Status**: Approved |
| `SWE.4` | `SWE4-ZRL-001` — Code-level design: static allocation, MISRA C:2025 / CERT C guards, CRC/counter/MAC check before actuation | `UTP-ZRL-002` — code-level unit verification and static analysis | **Implements**: `REQ-ZRL-SF-003` | Requirement Decomposition Standard §7 | Static analysis, unit fault injection and code review | **Status**: Approved |

**Safety analysis link:** `HAZ-RL-001` (HARA for loss of `ZCU-RL` zone supervision, EPB gateway command corruption, unintended EPB release and corrupted RL wheel-speed signals) feeds `SYS1-RL-001`, `SYS2-RL-001`, `SWE1-RL-001` and `HWE-RL-001`; ASIL decomposition and `ECU-CH-EPB` independence over shared supply and clock shall be justified by DFA per [ISO 26262-9:2018 Clause 5](https://www.iso.org/standard/68391.html) — accessed 2026-12-26 *(decomposition scheme is an assumption pending safety case; `ECU-CH-EPB` clamp execution stays on its local ASIL-D partition)*.

### 4.1 Paired ATP / STP / ITP / UTP matrix

| Test ID | Paired with | Scope | Pass criterion |
|---|---|---|---|
| `ATP-ZRL-001` / `ATP-ZRL-002` | `DOM` / `SYS.1` | G1-G5 placement, EPB/suspension safety gateway, rear-left rim I/O and local `ECU-CH-EPB` clamp-hold path, variant and regulatory acceptance | Zero G1 actuator paths routed solely through this ECU; safe state reached within FTTI *(illustrative)* |
| `STP-ZRL-001` / `STP-ZRL-002` | `SYS.2` / `HAZ` / `HWE` | Allocation, FFI, dual-domain timebase, supply/clock cut, ECC and thermal fault injection | Supervisor tick overrun = 0; independent G1/G4 path intact; invalid timebase rejected |
| `ITP-ZRL-001` / `ITP-ZRL-002` | `SWE.1` / `SWE.2` | E2E/SecOC, S2S translation, UDS/DoIP routing, partition isolation and heartbeat | Corrupted PDUs substituted; unauthenticated writes return NRC 0x34 |
| `UTP-ZRL-001` / `UTP-ZRL-002` | `SWE.3` / `SWE.4` | Runnable logic, state guards, static analysis, MISRA/CERT and Dem reporting | 100 percent branch coverage on ASIL module *(illustrative target)*; zero MISRA violations |

```mermaid
flowchart LR
    DOM["DOM ZRL placement and regulatory intent"]
    SYS1["SYS.1 ZRL vehicle goals and FTTI"]
    HAZ["HAZ ZRL HARA and DFA"]
    SYS2["SYS.2 ZRL TSR allocation and FFI"]
    HWE["HWE ZRL SoC safety island and PHYs"]
    SWE1["SWE.1 ZRL SSR and E2E checks"]
    SWE2["SWE.2 ZRL SWCs partitions and services"]
    SWE3["SWE.3 ZRL runnables and state machines"]
    SWE4["SWE.4 ZRL MISRA CERT code guards"]
    ATP["ATP-ZRL acceptance verification"]
    STP["STP-ZRL system and hardware verification"]
    ITP["ITP-ZRL software integration verification"]
    UTP["UTP-ZRL module and unit verification"]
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

*V-chain basis:* ASPICE 4.1 SYS.1/SYS.2/HWE/SWE.1-SWE.4, ISO 26262-3/-9 HARA/DFA link and Requirement Decomposition Standard §3.

---
