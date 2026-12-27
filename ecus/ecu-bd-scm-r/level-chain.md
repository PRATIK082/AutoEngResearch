# ECU-BD-SCM-R Level Chain

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-scm-r.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-scm-r.md).

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Development chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

| Level | ID | Work product / design statement | Paired test artifact | Verification focus | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-SCMR-001` | Rear seat comfort, fold trap protection, heater thermal safety and occupancy reporting intent across variants | `ATP-SCMR-001` (Acceptance Test Plan) | Occupant safety, comfort acceptance, variant coverage | `REQ-BD-SCM-R`, `REQ-BD-SEAT-HEAT`, [Ref 4] | **Status**: Approved |
| `SYS.1` | `SYS1-SCMR-001` | Vehicle safety goal: prevent unintended rear fold/trap and thermal injury under single-point faults, ASIL B *(illustrative)* | `ATP-SCMR-002` (Safety Acceptance Plan) | HARA, FTA, FMEDA, DFA with SRS and power domain | `REQ-SCMR-SF-001`, [Ref 4, Ref 12] | **Status**: Approved |
| `SYS.2` | `SYS2-SCMR-001` | Allocation to `ZCU-RL`/`ZCU-RR`, LIN smart nodes, eFuse groups, TSR and safe states | `STP-SCMR-001` (System Integration Test Plan) | Bus fault injection, peer shed failover, timing budget | `REQ-SCMR-SF-002`, `REQ-SCMR-PT-001` | **Status**: Approved |
| `HWE` | `HWE-SCMR-001` | Smart eFuse, H-bridge, Hall/latch sensors, heater mat NTC, LIN transceiver, local comparator | `STP-SCMR-002` (Hardware Integration Test Plan) | ISO 16750-2, I2t trip, stall cut-off, LV 124 E-19 | `REQ-SCMR-EN-001`, `REQ-SCMR-EN-002` | **Status**: Approved |
| `SWE.1` | `SWE1-SCMR-001` | Software requirements and SSR: fold enable interlocks, heater derate, occupancy validity, dual-inverted storage | `ITP-SCMR-001` (SW Requirements Verification / Integration Plan) | Requirements review, E2E gating, FFI | `REQ-SCMR-FN-001`, `REQ-SCMR-SF-003`, [Ref 5] | **Status**: Approved |
| `SWE.2` | `SWE2-SCMR-001` | AUTOSAR CP SWC partition, RTE/VFB ports, OS tasks, LIN schedule and calibration interfaces | `ITP-SCMR-002` (Software Integration Test Plan) | Timing partition test, RTE integration, bus trace | `REQ-SCMR-IF-001`, `REQ-SCMR-IF-002` | **Status**: Approved |
| `SWE.3` | `SWE3-SCMR-001` | Module detailed design: runnables, state machines, debounce, trap discriminator, return codes | `UTP-SCMR-001` (Unit Test Plan) | Branch/MC/DC coverage, fault injection, boundary values | `REQ-SCMR-PT-002`, `REQ-SCMR-DI-003` | **Status**: Approved |
| `SWE.4` | `SWE4-SCMR-001` | MISRA C:2025 / CERT C constructs: static allocation, bounded loops, dual-inverted enable, E2E guard before H-bridge write | `UTP-SCMR-002` (Unit Verification Report) | Static analysis, compiler checks, unit fault injection | `REQ-SCMR-SF-003`, [Ref 5] | **Status**: Approved |

### 4.2 Spec Kit + v-model artifact gate map

Plain-code tool references only: `specify`, `spec-kit-v-model` v0.7.2, `REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP`, `Implements`-directive guard.

| Artifact ID | Content | Gate / bidirectional link | Verification | Status |
|---|---|---|---|---|
| `HAZ-SCMR-001` | HARA, FTA, FMEDA and DFA for fold trap, heater burn, false occupancy and common power/eFuse causes | Feeds `SYS1-SCMR-001` Safety Goal and `SYS2-SCMR-001` TSR | ISO 26262 safety review | **Status**: Approved |
| `SYS-SCMR-001` | System requirements and technical safety concept for `ECU-BD-SCM-R` | Traces `DOM-SCMR-001` → `HWE-SCMR-001` / `SWE1-SCMR-001` | System review plus `STP-SCMR-001` | **Status**: Approved |
| `ARCH-SCMR-001` | AUTOSAR CP SWC architecture and HSI | Realises `SWE2-SCMR-001`; `**Implements**: REQ-SCMR-IF-001, REQ-SCMR-IF-002` | `ITP-SCMR-002` | **Status**: Approved |
| `MOD-SCMR-001`..`004` | Module design per SWC in Section 6 | Realises `SWE3-SCMR-001`; `**Implements**: REQ-SCMR-FN-001..003, REQ-SCMR-DI-002..003` | `UTP-SCMR-001` | **Status**: Approved |
| `TRACE-SCMR-001` | Bidirectional traceability matrix DOM ↔ SYS.1 ↔ SYS.2 ↔ HWE ↔ SWE.1..SWE.4 | Covers all 24 requirement rows and all 8 paired test plans | Coverage check at every gate | **Status**: Approved |

### 4.3 Functional / safety / non-functional chain summary

| Chain | Level progression | Verification anchor |
|---|---|---|
| Functional / algorithmic | `SYS.1` fold and heater availability → `SYS.2` command arbitration → `SWE.1` trap and NTC predicates → `SWE.3` runnable state machines → `SWE.4` guarded H-bridge writes | `ATP-SCMR-001`, `ITP-SCMR-001`, `UTP-SCMR-001` |
| Safety (ISO 26262) | `SYS.1` Safety Goal ASIL B → `SYS.2` TSR and FTTI → `SWE.1` SSR dual-inverted enable → `SWE.3` comparator and E2E state machine → `SWE.4` defensive guards | `ATP-SCMR-002`, `HAZ-SCMR-001`, `UTP-SCMR-002` |
| Non-functional / interface | `SYS.1` µA sleep and crank shed → `SYS.2` CAN FD/LIN E2E + SecOC → `SWE.1` 20/150/300 ms budgets *(illustrative)* → `SWE.3` static buffers → `SWE.4` MISRA checks | `STP-SCMR-001`, `ITP-SCMR-002` |
| Hardware and domain | `DOM` rear comfort → `SYS.1` trap/thermal safety → `SYS.2` `ZCU-RL/RR` placement G2+G1 → `HWE` eFuse/Hall/NTC HSI | `STP-SCMR-002`, [Ref 11, Ref 12, Ref 13] |

---
