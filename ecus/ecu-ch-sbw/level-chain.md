# ECU-CH-SBW Level Chain

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-sbw.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-sbw.md).

## 4. Full V-Model Level Chain with Paired ATP / STP / ITP / UTP

Pairing rule: every `REQ-SBW-*` has an `ATP-SBW-*` acceptance criterion at SYS.1; every `SYS-SBW-*` / `HAZ-SBW-*` has an `STP-SBW-*` system or fault-injection test; every `ARCH-SBW-*` has an `ITP-SBW-*` target-bus integration test; every `MOD-SBW-*` has a `UTP-SBW-*` unit test. All gates are *target* `**Status**: Approved` pending OEM HARA, FMEDA/DFA and HIL sign-off *(assumption)*. `**Implements**:` directives bind each artefact to the requirement or safety goal it satisfies.

| Level | ASPICE 4.1 / ISO 26262 work product | Development artifact ID | Paired test plan ID | **Implements**: / objective and pass gate | Status |
|---|---|---|---|---|---|
| `DOM` | SYS.1 extraction context; stakeholder and regulatory requirements | `DOM-SBW-001` | `ATP-SBW-DOM-001` | `**Implements**:` UN R79 04 series 5.3.1–5.4.3 / Annex 4, UN R155/R156, D2 `DOM-CH-001` | **Status**: Approved *(target)* |
| `SYS.1` | SYS.1 Extract System Requirements; item definition and HARA | `SYS1-SBW-001` | `ATP-SBW-SYS1-001` | `**Implements**:` `REQ-SBW-FUN-001`, `REQ-SBW-PERF-004`, `REQ-SBW-PERF-005`; effort 15/30 daN, 24/25 reserve loops | **Status**: Approved *(target)* |
| `HAZ` | ISO 26262-3 HARA, safety goals `SG-CH-SBW-01/02`, FTTI allocation | `HAZ-SBW-001`, `HAZ-SBW-002` | `STP-SBW-HAZ-001` | `**Implements**:` `REQ-SBW-SAF-001`; ASIL-D per NHTSA generic SBW FSA; FTTI 10–20 / 20–50 ms *(illustrative)* | **Status**: Approved *(target)* |
| `SYS.2` | SYS.2 Analyze / SYS.3 Allocate; TSR, FTTI, safe state, FFI, DFA | `SYS2-SBW-001` | `STP-SBW-SYS2-001` | `**Implements**:` `REQ-SBW-SAF-002`, `REQ-SBW-SAF-005`; allocation to four SWCs + `ECU-CH-EPS` fallback | **Status**: Approved *(target)* |
| `HWE` | HWE.1–HWE.3 hardware safety mechanisms, dual supply/inverter | `HWE-SBW-001` | `STP-SBW-HWE-001` | `**Implements**:` `REQ-SBW-ENV-001..004`, `REQ-SBW-SAF-002`; lockstep, dual resolver, desat, UN R10 / LV 124 | **Status**: Approved *(target)* |
| `SWE.1` | SWE.1 Specify Software Requirements; SSR | `REQ-SBW-SWE1-001` | `ITP-SBW-SWE1-001` | `**Implements**:` `REQ-SBW-FUN-001..005`, `REQ-SBW-SAF-003`, `REQ-SBW-DIA-001..004` | **Status**: Approved *(target)* |
| `SWE.2` | SWE.2 Design Software Architecture; SWC/RTE/VFB | `ARCH-SBW-002` | `ITP-SBW-SWE2-001` | `**Implements**:` `REQ-SBW-IF-001..005`, `REQ-SBW-PERF-002`; 4-SWC partition, E2E/SecOC, CP layers | **Status**: Approved *(target)* |
| `SWE.3` | SWE.3 Detail Software Design (repository convention) | `MOD-SBW-003` | `UTP-SBW-SWE3-001` | `**Implements**:` `REQ-SBW-PERF-003`, `REQ-SBW-SAF-003`; dual-loop runnables, angle-limit state machines, dual-inverted enable | **Status**: Approved *(target)* |
| `SWE.4` | SWE.3 construction + SWE.4 Verify Software Units | `MOD-SBW-CODE-004` | `UTP-SBW-SWE4-001` | `**Implements**:` `REQ-SBW-SAF-003`, `REQ-SBW-SEC-003`; MISRA C:2025 / CERT C, static allocation, guarded PWM | **Status**: Approved *(target)* |

```mermaid
flowchart LR
  DOM["DOM DOM SBW 001"] -->|"ATP SBW DOM 001"| S1["SYS 1 SYS1 SBW 001"]
  S1 -->|"ATP SBW SYS1 001"| HAZ["HAZ HAZ SBW 001 and 002"]
  HAZ -->|"STP SBW HAZ 001"| S2["SYS 2 SYS2 SBW 001"]
  S2 -->|"STP SBW SYS2 001"| HW["HWE HWE SBW 001"]
  HW -->|"STP SBW HWE 001"| SW1["SWE 1 REQ SBW SWE1 001"]
  SW1 -->|"ITP SBW SWE1 001"| SW2["SWE 2 ARCH SBW 002"]
  SW2 -->|"ITP SBW SWE2 001"| SW3["SWE 3 MOD SBW 003"]
  SW3 -->|"UTP SBW SWE3 001"| SW4["SWE 4 MOD SBW CODE 004"]
  SW4 -->|"UTP SBW SWE4 001"| REL["Release gate and trace closure"]
```

### 4.1 HARA and Safety Goal Chain (HAZ)

| Level | ID | Hazard / safety goal / TSR | ASIL / FTTI | **Implements**: / Trace | Verification |
|---|---|---|---|---|---|
| `HAZ` | `HAZ-SBW-001` | Unintended self-steering or uncommanded road-wheel angle step (lane departure, loss of controllability); safety goal `SG-CH-SBW-01` prevent unintended self-steering | ASIL-D *(illustrative pending OEM HARA)* / 10–20 ms *(illustrative)* | `REQ-SBW-SAF-001`; [NHTSA DOT HS 812 576](https://www.nhtsa.gov/sites/nhtsa.gov/files/documents/13502_812576_steerbywire.pdf), accessed 2026-12-26 | `STP-SBW-HAZ-001`, `STP-SBW-003` |
| `HAZ` | `HAZ-SBW-002` | Loss of lateral motion control or intermittent response to driver steering input; safety goal `SG-CH-SBW-02` prevent loss of lateral motion control | ASIL-D *(illustrative pending OEM HARA)* / 20–50 ms *(illustrative)* | `REQ-SBW-SAF-001`, `REQ-SBW-PERF-004` | `STP-SBW-HAZ-001`, `ATP-SBW-004` |
| `SYS.1` | `SYS1-SBW-SAF-001` | Maintain driver command authority and no immediate steering-angle change on supply or transmission failure; regulated red/yellow warnings | ASIL-D | `REQ-SBW-SAF-001`, `REQ-SBW-PERF-003`; [EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng) 5.3.2.1 / 5.4.2.1, accessed 2026-12-26 | `ATP-SBW-SYS1-001` |
| `SYS.2` | `SYS2-SBW-SAF-001` | TSR: independent monitor core, dual rails, dual resolvers, channel isolation, `B(D)+B(D)` only with DFA, fallback to `ECU-CH-EPS` or energy reserve | ASIL-D / 10–20 ms *(illustrative)* | `REQ-SBW-SAF-002`, `REQ-SBW-SAF-005` | `STP-SBW-SYS2-001`, `STP-SBW-005` |
| `SWE.1` | `SWE1-SBW-SAF-001` | SSR: E2E P04/P05, SecOC, dual demand divergence, dual resolver agreement, phase-current window and yaw plausibility before any PWM enable | ASIL-D / 5 ms *(illustrative)* | `REQ-SBW-SAF-003`, `REQ-SBW-SEC-002` | `ITP-SBW-SWE1-001` |
| `SWE.3` | `SWE3-SBW-SAF-001` | Dual-inverted `EnableA/EnableInvA` and `EnableB/EnableInvB`, independent monitor task, Dem report, red/yellow lamp drive, fallback handshake | ASIL-D / 5 ms *(illustrative)* | `MOD-SBW-003`, `REQ-SBW-SAF-003` | `UTP-SBW-MON-001` |
| `SWE.4` | `SWE4-SBW-SAF-001` | Guarded actuation `if ((EnableA == MAGIC_A) && (EnableInvA == INV_A) && E2E_OK)` before each bridge PWM write | ASIL-D | `REQ-SBW-SAF-003` | `UTP-SBW-SWE4-001` |

### 4.2 Functional / Algorithmic Chain

| Level | ID | Requirement / design statement | **Implements**: / Trace | Verification |
|---|---|---|---|---|
| `SYS.1` | `SYS1-SBW-001` | Provide driver-commanded road-wheel steering across the full speed envelope with variable ratio, force feedback and UN R79 effort limits | `REQ-CH-FUN-003`, `REQ-SBW-FUN-001` | `ATP-SBW-SYS1-001` |
| `SYS.2` | `SYS2-SBW-001` | Allocate demand plausibility to `SWC-CH-SBW-DEM`, dual control loops to `SWC-CH-SBW-CTRL`, safety gate to `SWC-CH-SBW-MON`, diagnostics to `SWC-CH-SBW-DIA` | `REQ-CH-FUN-004`, `REQ-SBW-FUN-002` | `STP-SBW-SYS2-001` |
| `SWE.1` | `SWE1-SBW-001` | Compute road-wheel angle target, Ackermann split, speed-dependent angle ceiling and torque feed-forward from dual hand channels | `REQ-SBW-FUN-001`, `REQ-SBW-FUN-002` | `ITP-SBW-SWE1-001` |
| `SWE.3` | `SWE3-SBW-001` | Dual PI angle loops with resolver redundancy, rack-force observer, rate limiter and anti-windup saturation | `MOD-SBW-003` | `UTP-SBW-CTRL-001` |
| `SWE.4` | `SWE4-SBW-001` | Static fixed-point arrays, bounded loops, saturated arithmetic, dual-inverted enable words, no dynamic allocation | `REQ-SBW-SAF-003` | `UTP-SBW-SWE4-001` |

### 4.3 Non-Functional / Interface Chain

| Level | ID | Timing / interface / resource requirement | **Implements**: / Trace | Verification |
|---|---|---|---|---|
| `SYS.1` | `SYS1-SBW-NFR-001` | UN R79 15/30 daN effort, 24/25 figure-of-eight reserve, no immediate angle change | `REQ-SBW-PERF-003`, `REQ-SBW-PERF-004`, `REQ-SBW-PERF-005` | `ATP-SBW-004`, `ATP-SBW-005` |
| `SYS.2` | `SYS2-SBW-IF-001` | Dual CAN FD / point-to-point channels E2E P04/P05, SecOC on ADAS path, independent supply feeds | `REQ-SBW-IF-001`, `REQ-SBW-SEC-002`, `REQ-SBW-ENV-003` | `STP-SBW-006`, `ITP-SBW-006` |
| `SWE.1` | `SWE1-SBW-NFR-001` | 2–5 ms dual-loop task, <= 5 ms demand task, 30–40 % CPU load *(illustrative)* | `REQ-SBW-PERF-002` | `ITP-SBW-SWE2-001` |
| `SWE.3` | `SWE3-SBW-IF-001` | RTE/VFB port scaling, little-endian byte order, E2E state and timeout per PDU | `REQ-SBW-IF-003` | `UTP-SBW-DIA-001` |
| `SWE.4` | `SWE4-SBW-IF-001` | Static const ratio and angle-limit maps, bounded CRC loop, no heap | `REQ-SBW-IF-001` | `UTP-SBW-SWE4-001` |

### 4.4 Hardware and Domain Chain

| Level | ID | Statement | **Implements**: / Trace | Verification |
|---|---|---|---|---|
| `DOM` | `DOM-SBW-001` | UN R79 04 series steering-equipment approval, UN R10 EMC, UN R155/R156 governance | `REQ-CH-FUN-003`, Protocol §2 | `ATP-SBW-DOM-001` |
| `SYS.1` | `SYS1-SBW-HW-001` | Dedicated `SAFETY-ISLAND` actuator ECU with dual winding, dual resolver, dual supply and optional backup-column handover to `ECU-CH-EPS` | `G1`, `G4`, `G5`, `G11` | `ATP-SBW-SYS1-001` |
| `SYS.2` | `SYS2-SBW-HW-001` | HW/SW allocation: dual MOSFET bridges, current shunts, resolver/SENT interface, HSM, lockstep MCU, independent watchdog, energy-storage supervisor | `REQ-SBW-SAF-002`, `REQ-SBW-ENV-003` | `STP-SBW-HWE-001` |
| `HWE.1` | `HWE1-SBW-001` | Dual resolver/SENT inputs with open/short detection; phase current sense with desat and flyback clamp | `REQ-SBW-IF-005`, `REQ-SBW-ENV-001` | `STP-SBW-003`, `STP-SBW-009` |
| `HWE.2` | `HWE2-SBW-001` | Dual-rail eFuse power, load-dump clamp, separate clock domains or monitored independent clock, lockstep core pair, hardware watchdog | `REQ-SBW-SAF-002`, `REQ-SBW-ENV-002` | `STP-SBW-010`, `STP-SBW-005` |
| `HWE.3` | `HWE3-SBW-001` | UN R10 EMC layout, physically separated channel-A/B connectors and cooling paths, thermal derate sensor, packaging-independence DFA | `REQ-SBW-SAF-005`, `REQ-SBW-ENV-004` | `ATP-SBW-009`, `STP-SBW-005` |

---
