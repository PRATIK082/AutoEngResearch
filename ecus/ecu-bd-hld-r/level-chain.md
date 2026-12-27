# ECU-BD-HLD-R Level Chain

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-hld-r.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-hld-r.md).

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Development chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

| Level | ID | Work product / design statement | Paired test artifact | Verification focus | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-HLDR-001` | Legal right-front lighting, anti-glare and visibility intent across variants and markets | `ATP-HLDR-001` (Acceptance Test Plan) | UN R48/R123/R149 compliance, symmetry acceptance | `REQ-BODY-EXT-011`, `REQ-BD-FN-003`, [Ref 1, Ref 14] | **Status**: Approved |
| `SYS.1` | `SYS1-HLDR-001` | Vehicle safety goal: preserve legal right-front illumination and prevent glare, ASIL B *(illustrative)*, FTTI under 200 ms *(illustrative)* | `ATP-HLDR-002` (Safety Acceptance Plan) | HARA, FTA, FMEDA, type-approval test drive | `REQ-HLDR-SF-001`, [Ref 1, Ref 4] | **Status**: Approved |
| `SYS.2` | `SYS2-HLDR-001` | Allocation to `ZCU-FR`, `HPC-ADAS` producer, `ECU-BD-HLD-L` peer mirror, TSR and safe state | `STP-HLDR-001` (System Integration Test Plan) | Bus fault injection, peer symmetry failover, timing budget | `REQ-HLDR-SF-002`, `REQ-HLDR-PT-001` | **Status**: Approved |
| `HWE` | `HWE-HLDR-001` | LED matrix driver, constant-current channels, thermal sensor, eFuse, LIN transceiver, HSI | `STP-HLDR-002` (Hardware Integration Test Plan) | ISO 16750-2, thermal derate curve, short circuit, EMC | `REQ-HLDR-EN-001`, `REQ-HLDR-EN-002` | **Status**: Approved |
| `SWE.1` | `SWE1-HLDR-001` | Software requirements and SSR: AFS predicates, E2E/SecOC gating, dual-inverted enables, Dem reporting | `ITP-HLDR-001` (SW Requirements Verification / Integration Plan) | Requirements review, E2E state-machine checks, FFI | `REQ-HLDR-FN-002`, `REQ-HLDR-SF-003`, [Ref 5] | **Status**: Approved |
| `SWE.2` | `SWE2-HLDR-001` | AUTOSAR CP SWC partition, RTE/VFB ports, OS tasks, scheduling and calibration interfaces | `ITP-HLDR-002` (Software Integration Test Plan) | Timing partition test, RTE integration, bus trace | `REQ-HLDR-IF-001`, `REQ-HLDR-IF-002` | **Status**: Approved |
| `SWE.3` | `SWE3-HLDR-001` | Module detailed design: runnables, state machines, debounce/hysteresis, return codes, limp-home | `UTP-HLDR-001` (Unit Test Plan) | Branch/MC/DC coverage, fault injection, boundary values | `REQ-HLDR-PT-002`, `REQ-HLDR-DI-003` | **Status**: Approved |
| `SWE.4` | `SWE4-HLDR-001` | MISRA C:2025 / CERT C constructs: static allocation, bounded loops, dual-inverted storage, E2E guard before actuation | `UTP-HLDR-002` (Unit Verification Report) | Static analysis, compiler checks, unit fault injection | `REQ-HLDR-SF-003`, [Ref 5] | **Status**: Approved |

### 4.2 Spec Kit + v-model artifact gate map

Plain-code tool references only: `specify`, `spec-kit-v-model` v0.7.2, `REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP`, `Implements`-directive guard.

| Artifact ID | Content | Gate / bidirectional link | Verification | Status |
|---|---|---|---|---|
| `HAZ-HLDR-001` | HARA, FTA, FMEDA for glare, darkness, asymmetric shading and thermal runaway | Feeds `SYS1-HLDR-001` Goal and `SYS2-HLDR-001` TSR | ISO 26262 safety review | **Status**: Approved |
| `SYS-HLDR-001` | System requirements and technical safety concept for `ECU-BD-HLD-R` | Traces `DOM-HLDR-001` → `HWE-HLDR-001` / `SWE1-HLDR-001` | System review plus `STP-HLDR-001` | **Status**: Approved |
| `ARCH-HLDR-001` | AUTOSAR CP SWC architecture and HSI | Realises `SWE2-HLDR-001`; `**Implements**: REQ-HLDR-IF-001, REQ-HLDR-IF-002` | `ITP-HLDR-002` | **Status**: Approved |
| `MOD-HLDR-001`..`004` | Module design per SWC in Section 6 | Realises `SWE3-HLDR-001`; `**Implements**: REQ-HLDR-FN-001..003, REQ-HLDR-DI-002..003` | `UTP-HLDR-001` | **Status**: Approved |
| `TRACE-HLDR-001` | Bidirectional traceability matrix DOM ↔ SYS.1 ↔ SYS.2 ↔ HWE ↔ SWE.1..SWE.4 | Covers all 24 requirement rows and all 8 paired test plans | Coverage check at every gate | **Status**: Approved |

### 4.3 Functional / safety / non-functional chain summary

| Chain | Level progression | Verification anchor |
|---|---|---|
| Functional / algorithmic | `SYS.1` beam availability → `SYS.2` AFS/ADB command arbitration → `SWE.1` V/E/W/T predicates and shading mask → `SWE.3` runnable state machines → `SWE.4` guarded mask application | `ATP-HLDR-001`, `ITP-HLDR-001`, `UTP-HLDR-001` |
| Safety (ISO 26262) | `SYS.1` Safety Goal ASIL B → `SYS.2` TSR and FTTI under 200 ms → `SWE.1` SSR dual-inverted enable → `SWE.3` comparator and E2E state machine → `SWE.4` defensive guards | `ATP-HLDR-002`, `HAZ-HLDR-001`, `UTP-HLDR-002` |
| Non-functional / interface | `SYS.1` UN R48 timing → `SYS.2` CAN FD/LIN E2E + SecOC → `SWE.1` 20 ms / 100 ms budgets *(illustrative)* → `SWE.3` bounded loops → `SWE.4` MISRA checks | `STP-HLDR-001`, `ITP-HLDR-002` |
| Hardware and domain | `DOM` regulatory lighting → `SYS.1` market predicates → `SYS.2` `ZCU-FR` placement G2+G4 → `HWE` driver/eFuse/thermal HSI | `STP-HLDR-002`, [Ref 1, Ref 3, Ref 11, Ref 14] |

---
