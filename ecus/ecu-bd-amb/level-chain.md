# ECU-BD-AMB Level Chain

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-amb.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-amb.md).

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Development chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

| Level | ID | Work product / design statement | Paired test artifact | Verification focus | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-AMB-001` | Cabin ambience, theme personalisation and drive-mode synchronisation intent across variants | `ATP-AMB-001` (Acceptance Test Plan) | User comfort acceptance, variant coverage, no safety interface violation | `REQ-BD-AMB-THEME`, `REQ-BD-THEME-SYNC` | **Status**: Approved |
| `SYS.1` | `SYS1-AMB-001` | QM classification record and FFI envelope toward `ZCU-FL` ASIL B partitions *(assumption)* | `ATP-AMB-002` (Integration Acceptance Plan) | FFI evidence, crash-off behaviour, power isolation | `REQ-AMB-SF-001`, [Ref 6, Ref 12] | **Status**: Approved |
| `SYS.2` | `SYS2-AMB-001` | Allocation to `ZCU-FL`, LIN RGB responder nodes, eFuse group and QM/ASIL partition boundary | `STP-AMB-001` (System Integration Test Plan) | Bus fault injection, shed failover, timing budget | `REQ-AMB-SF-002`, `REQ-AMB-PT-001` | **Status**: Approved |
| `HWE` | `HWE-AMB-001` | RGB constant-current driver, LED strips, eFuse, LIN transceiver, thermal sensor | `STP-AMB-002` (Hardware Integration Test Plan) | ISO 16750-2, thermal derate, short circuit, LV 124 E-19 | `REQ-AMB-EN-001`, `REQ-AMB-EN-002` | **Status**: Approved |
| `SWE.1` | `SWE1-AMB-001` | Software requirements and QM FFI constraints: theme gating, fade limits, no ASIL writes | `ITP-AMB-001` (SW Requirements Verification / Integration Plan) | Requirements review, E2E gating, call-boundary audit | `REQ-AMB-FN-002`, `REQ-AMB-SF-003`, [Ref 5] | **Status**: Approved |
| `SWE.2` | `SWE2-AMB-001` | AUTOSAR CP SWC partition, RTE/VFB ports, OS tasks, LIN schedule | `ITP-AMB-002` (Software Integration Test Plan) | Timing partition test, RTE integration, bus trace | `REQ-AMB-IF-001`, `REQ-AMB-IF-002` | **Status**: Approved |
| `SWE.3` | `SWE3-AMB-001` | Module detailed design: runnables, fade state machine, gamma map, return codes | `UTP-AMB-001` (Unit Test Plan) | Branch/MC/DC coverage, fault injection, boundary values | `REQ-AMB-PT-003`, `REQ-AMB-DI-003` | **Status**: Approved |
| `SWE.4` | `SWE4-AMB-001` | MISRA C:2025 / CERT C constructs: static allocation, bounded loops, E2E guard before LIN write | `UTP-AMB-002` (Unit Verification Report) | Static analysis, compiler checks, unit fault injection | `REQ-AMB-SF-003`, [Ref 5] | **Status**: Approved |

### 4.2 Spec Kit + v-model artifact gate map

Plain-code tool references only: `specify`, `spec-kit-v-model` v0.7.2, `REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP`, `Implements`-directive guard.

| Artifact ID | Content | Gate / bidirectional link | Verification | Status |
|---|---|---|---|---|
| `HAZ-AMB-001` | QM classification rationale, FFI and dependent-failure analysis with ASIL B `ZCU-FL` partitions; no ISO 26262 safety goal allocated *(assumption)* | Feeds `SYS1-AMB-001` FFI envelope and `SYS2-AMB-001` TSR-equivalent interface constraints | FFI review with zone safety architect | **Status**: Approved |
| `SYS-AMB-001` | System requirements and integration constraints for `ECU-BD-AMB` | Traces `DOM-AMB-001` → `HWE-AMB-001` / `SWE1-AMB-001` | System review plus `STP-AMB-001` | **Status**: Approved |
| `ARCH-AMB-001` | AUTOSAR CP SWC architecture and HSI | Realises `SWE2-AMB-001`; `**Implements**: REQ-AMB-IF-001, REQ-AMB-IF-002` | `ITP-AMB-002` | **Status**: Approved |
| `MOD-AMB-001`..`004` | Module design per SWC in Section 6 | Realises `SWE3-AMB-001`; `**Implements**: REQ-AMB-FN-001..003, REQ-AMB-DI-002..003` | `UTP-AMB-001` | **Status**: Approved |
| `TRACE-AMB-001` | Bidirectional traceability matrix DOM ↔ SYS.1 ↔ SYS.2 ↔ HWE ↔ SWE.1..SWE.4 | Covers all 24 requirement rows and all 8 paired test plans | Coverage check at every gate | **Status**: Approved |

### 4.3 Functional / safety / non-functional chain summary

| Chain | Level progression | Verification anchor |
|---|---|---|
| Functional / algorithmic | `SYS.1` theme availability → `SYS.2` RGB zone arbitration → `SWE.1` fade and event predicates → `SWE.3` runnable state machines → `SWE.4` guarded LIN writes | `ATP-AMB-001`, `ITP-AMB-001`, `UTP-AMB-001` |
| FFI / safety interface | `SYS.1` QM + FFI envelope → `SYS.2` eFuse and partition isolation → `SWE.1` non-ASIL timing bounds → `SWE.3` watchdog and buffer guards → `SWE.4` defensive checks | `ATP-AMB-002`, `HAZ-AMB-001`, `UTP-AMB-002` |
| Non-functional / interface | `SYS.1` µA sleep and crank shed → `SYS.2` CAN FD/LIN checksum+counter → `SWE.1` 50/150/200 ms budgets *(illustrative)* → `SWE.3` static buffers → `SWE.4` MISRA checks | `STP-AMB-001`, `ITP-AMB-002` |
| Hardware and domain | `DOM` cabin ambience → `SYS.1` QM FFI policy → `SYS.2` `ZCU-FL` placement G2 → `HWE` RGB driver/eFuse/thermal HSI | `STP-AMB-002`, [Ref 9, Ref 10, Ref 13] |

---
