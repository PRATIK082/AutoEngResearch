# ECU-BD-HLD-L Level Chain

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-hld-l.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-hld-l.md).

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Development chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

| Level | ID | Work product / design statement | Paired test artifact | Verification focus | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-HLD-001` | Legal front lighting, anti-glare and visibility intent across variants and markets | `ATP-HLD-001` (Acceptance Test Plan) | Regulatory compliance, customer visibility and glare acceptance | `REQ-BODY-EXT-011`, `REQ-BD-FN-003`, [Ref 1] | **Status**: Approved |
| `SYS.1` | `SYS1-HLD-001` | Vehicle safety goal: preserve legal front illumination and prevent glare under single-point faults, ASIL B *(illustrative)*, FTTI under 200 ms *(illustrative)* | `ATP-HLD-002` (Safety Acceptance Plan) | HARA, FTA, FMEDA, type-approval test drive | `REQ-HLD-SF-001`, [Ref 1, Ref 4] | **Status**: Approved |
| `SYS.2` | `SYS2-HLD-001` | Allocation to `ZCU-FL`, `HPC-ADAS` producer, `ECU-BD-HLD-R` mirror, TSR and safe state | `STP-HLD-001` (System Integration Test Plan) | Bus fault injection, peer failover, timing budget | `REQ-HLD-SF-002`, `REQ-HLD-PT-001` | **Status**: Approved |
| `HWE` | `HWE-HLD-001` | LED matrix driver ASIC, constant-current channels, thermal sensor, eFuse, LIN transceiver, HSI | `STP-HLD-002` (Hardware Integration Test Plan) | ISO 16750-2, thermal derate curve, short circuit, EMC | `REQ-HLD-EN-001`, `REQ-HLD-EN-002` | **Status**: Approved |
| `SWE.1` | `SWE1-HLD-001` | Software requirements and SSR: AFS predicates, E2E/SecOC gating, dual-inverted enables, Dem reporting | `ITP-HLD-001` (Software Requirements Verification / SW Integration Plan) | Requirements review, E2E state-machine checks, FFI | `REQ-HLD-FN-002`, `REQ-HLD-SF-003`, [Ref 5] | **Status**: Approved |
| `SWE.2` | `SWE2-HLD-001` | AUTOSAR CP SWC partition, RTE/VFB ports, OS tasks, scheduling and calibration interfaces | `ITP-HLD-002` (Software Integration Test Plan) | Timing partition test, RTE integration, bus trace | `REQ-HLD-IF-001`, `REQ-HLD-IF-002` | **Status**: Approved |
| `SWE.3` | `SWE3-HLD-001` | Module detailed design: runnables, state machines, debounce/hysteresis, return codes, limp-home | `UTP-HLD-001` (Unit Test Plan) | Branch/MC/DC coverage, fault injection, boundary values | `REQ-HLD-PT-002`, `REQ-HLD-DI-003` | **Status**: Approved |
| `SWE.4` | `SWE4-HLD-001` | MISRA C:2025 / CERT C code constructs: static allocation, bounded loops, dual-inverted safety storage, E2E guard before actuation | `UTP-HLD-002` (Unit Verification Report) | Static analysis, compiler checks, unit fault injection | `REQ-HLD-SF-003`, [Ref 5] | **Status**: Approved |

### 4.2 Spec Kit + v-model artifact gate map

Plain-code tool references only: `specify`, `spec-kit-v-model` v0.7.2, `REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP`, `Implements`-directive guard.

| Artifact ID | Content | Gate / bidirectional link | Verification | Status |
|---|---|---|---|---|
| `HAZ-HLD-001` | HARA, FTA, FMEDA for glare, darkness, asymmetric shading and thermal runaway | Feeds `SYS1-HLD-001` Safety Goal and `SYS2-HLD-001` TSR | ISO 26262 safety review | **Status**: Approved |
| `SYS-HLD-001` | System requirements and technical safety concept for `ECU-BD-HLD-L` | Traces `DOM-HLD-001` → `HWE-HLD-001` / `SWE1-HLD-001` | System review plus `STP-HLD-001` | **Status**: Approved |
| `ARCH-HLD-001` | AUTOSAR CP SWC architecture and HSI | Realises `SWE2-HLD-001` | `ITP-HLD-002` | **Status**: Approved |
| `MOD-HLD-001`..`004` | Module design per SWC in Section 6 | Realises `SWE3-HLD-001` | `UTP-HLD-001` | **Status**: Approved |
| `TRACE-HLD-001` | Bidirectional traceability matrix DOM ↔ SYS.1 ↔ SYS.2 ↔ HWE ↔ SWE.1..SWE.4 | Covers all 24 requirement rows and all 8 paired test plans | Coverage check at every gate | **Status**: Approved |

### 4.3 Functional / safety / non-functional chain summary

| Chain | Level progression | Verification anchor |
|---|---|---|
| Functional / algorithmic | `SYS.1` beam availability → `SYS.2` AFS/ADB command arbitration → `SWE.1` V/E/W/T predicates and shading mask → `SWE.3` runnable state machines → `SWE.4` guarded mask application | `ATP-HLD-001`, `ITP-HLD-001`, `UTP-HLD-001` |
| Safety (ISO 26262) | `SYS.1` Safety Goal ASIL B → `SYS.2` TSR and FTTI under 200 ms *(illustrative)* → `SWE.1` SSR dual-inverted enable → `SWE.3` comparator and E2E state machine → `SWE.4` defensive guards | `ATP-HLD-002`, `HAZ-HLD-001`, `UTP-HLD-002` |
| Non-functional / interface | `SYS.1` UN R48 timing → `SYS.2` CAN FD/LIN E2E + SecOC → `SWE.1` 20 ms / 100 ms budgets *(illustrative)* → `SWE.3` bounded loops and static buffers → `SWE.4` MISRA checks | `STP-HLD-001`, `ITP-HLD-002` |
| Hardware and domain | `DOM` regulatory lighting → `SYS.1` market predicates → `SYS.2` `ZCU-FL` placement G2+G4 → `HWE` driver/eFuse/thermal HSI | `STP-HLD-002`, [Ref 1, Ref 3, Ref 10] |

---
