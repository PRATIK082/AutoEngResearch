# ECU-BD-CLIM-Z Level Chain

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-clim-z.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-clim-z.md).

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Development chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

| Level | ID | Work product / design statement | Paired test artifact | Verification focus | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-CLIMZ-001` | Multi-zone comfort, air distribution and windscreen defrost/demist intent across variants | `ATP-CLIMZ-001` (Acceptance Test Plan) | Climate chamber acceptance, defrost priority, variant coverage | `REQ-BD-HVAC`, `REQ-BD-DEFROST`, [Ref 13] | **Status**: Approved |
| `SYS.1` | `SYS1-CLIMZ-001` | Vehicle safety goal: preserve defrost/demist visibility under single-point faults, ASIL B *(illustrative)* | `ATP-CLIMZ-002` (Safety Acceptance Plan) | HARA, FTA, FMEDA, DFA with load-shed and power domain | `REQ-CLIMZ-SF-001`, [Ref 8] | **Status**: Approved |
| `SYS.2` | `SYS2-CLIMZ-001` | Allocation to `ZCU-FL`, rear-zone ZCU bridge, LIN flap master, eFuse groups and TSR | `STP-CLIMZ-001` (System Integration Test Plan) | Bus fault injection, peer defrost failover, timing budget | `REQ-CLIMZ-SF-002`, `REQ-CLIMZ-PT-002` | **Status**: Approved |
| `HWE` | `HWE-CLIMZ-001` | Blend/flap stepper motors, blower power stage, eFuse, LIN transceivers, cabin/rear sensors | `STP-CLIMZ-002` (Hardware Integration Test Plan) | ISO 16750-2, stall cut-off, I2t trip, LV 124 E-19 | `REQ-CLIMZ-EN-001`, `REQ-CLIMZ-EN-002` | **Status**: Approved |
| `SWE.1` | `SWE1-CLIMZ-001` | Software requirements and SSR: defrost priority, dual-inverted enable, recirculation inhibit, FFI | `ITP-CLIMZ-001` (SW Requirements Verification / Integration Plan) | Requirements review, E2E gating, FFI | `REQ-CLIMZ-FN-001`, `REQ-CLIMZ-SF-003`, [Ref 5] | **Status**: Approved |
| `SWE.2` | `SWE2-CLIMZ-001` | AUTOSAR CP SWC partition, RTE/VFB ports, OS tasks, LIN schedule and SOME-IP gateway | `ITP-CLIMZ-002` (Software Integration Test Plan) | Timing partition test, RTE integration, bus trace | `REQ-CLIMZ-IF-001`, `REQ-CLIMZ-IF-002` | **Status**: Approved |
| `SWE.3` | `SWE3-CLIMZ-001` | Module detailed design: runnables, state machines, stall debounce, return codes, limp defrost | `UTP-CLIMZ-001` (Unit Test Plan) | Branch/MC/DC coverage, fault injection, boundary values | `REQ-CLIMZ-PT-003`, `REQ-CLIMZ-DI-003` | **Status**: Approved |
| `SWE.4` | `SWE4-CLIMZ-001` | MISRA C:2025 / CERT C constructs: static allocation, bounded loops, dual-inverted enable, E2E guard before actuation | `UTP-CLIMZ-002` (Unit Verification Report) | Static analysis, compiler checks, unit fault injection | `REQ-CLIMZ-SF-003`, [Ref 5] | **Status**: Approved |

### 4.2 Spec Kit + v-model artifact gate map

Plain-code tool references only: `specify`, `spec-kit-v-model` v0.7.2, `REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP`, `Implements`-directive guard.

| Artifact ID | Content | Gate / bidirectional link | Verification | Status |
|---|---|---|---|---|
| `HAZ-CLIMZ-001` | HARA, FTA, FMEDA and DFA for defrost loss, recirculation latch, blower eFuse and shared crank-shed causes | Feeds `SYS1-CLIMZ-001` Goal and `SYS2-CLIMZ-001` TSR | ISO 26262 safety review | **Status**: Approved |
| `SYS-CLIMZ-001` | System requirements and technical safety concept for `ECU-BD-CLIM-Z` | Traces `DOM-CLIMZ-001` → `HWE-CLIMZ-001` / `SWE1-CLIMZ-001` | System review plus `STP-CLIMZ-001` | **Status**: Approved |
| `ARCH-CLIMZ-001` | AUTOSAR CP SWC architecture and HSI | Realises `SWE2-CLIMZ-001`; `**Implements**: REQ-CLIMZ-IF-001, REQ-CLIMZ-IF-002` | `ITP-CLIMZ-002` | **Status**: Approved |
| `MOD-CLIMZ-001`..`004` | Module design per SWC in Section 6 | Realises `SWE3-CLIMZ-001`; `**Implements**: REQ-CLIMZ-FN-001..003, REQ-CLIMZ-DI-002..003` | `UTP-CLIMZ-001` | **Status**: Approved |
| `TRACE-CLIMZ-001` | Bidirectional traceability matrix DOM ↔ SYS.1 ↔ SYS.2 ↔ HWE ↔ SWE.1..SWE.4 | Covers all 24 requirement rows and all 8 paired test plans | Coverage check at every gate | **Status**: Approved |

### 4.3 Functional / safety / non-functional chain summary

| Chain | Level progression | Verification anchor |
|---|---|---|
| Functional / algorithmic | `SYS.1` defrost availability → `SYS.2` zone arbitration → `SWE.1` flap/blower predicates → `SWE.3` runnable state machines → `SWE.4` guarded LIN writes | `ATP-CLIMZ-001`, `ITP-CLIMZ-001`, `UTP-CLIMZ-001` |
| Safety (ISO 26262) | `SYS.1` Safety Goal ASIL B → `SYS.2` TSR and FTTI → `SWE.1` SSR dual-inverted enable → `SWE.3` stall and E2E state machine → `SWE.4` defensive guards | `ATP-CLIMZ-002`, `HAZ-CLIMZ-001`, `UTP-CLIMZ-002` |
| Non-functional / interface | `SYS.1` µA sleep and crank shed → `SYS.2` CAN FD/LIN E2E + SecOC + SOME-IP gateway → `SWE.1` 20–150 ms budgets *(illustrative)* → `SWE.3` static buffers → `SWE.4` MISRA checks | `STP-CLIMZ-001`, `ITP-CLIMZ-002` |
| Hardware and domain | `DOM` cabin climate → `SYS.1` defrost visibility → `SYS.2` `ZCU-FL` placement G2+G3 client → `HWE` flap/blower/eFuse HSI | `STP-CLIMZ-002`, [Ref 9, Ref 10, Ref 13] |

---
