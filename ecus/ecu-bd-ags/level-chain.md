# ECU-BD-AGS Level Chain

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-ags.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-ags.md).

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Development chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

| Level | ID | Work product / design statement | Paired test artifact | Verification focus | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-AGS-001` | Front active grille shutter and active aero flap intent: drag/CO2 benefit vs cooling margin, fail-open default and pedestrian-protection non-interference across variants | `ATP-AGS-001` (Acceptance Test Plan) | WLTP/CO2-relevant drag correlation, cooling acceptance, pedestrian non-interference, variant coverage | `D4 G-02`, [Ref 1, Ref 17] | **Status**: Approved |
| `SYS.1` | `SYS1-AGS-001` | QM classification, FFI envelope toward `ZCU-FL` ASIL-B/D pedestrian and crash partitions, passive fail-open safety claim *(assumption pending OEM HARA)* | `ATP-AGS-002` (Integration Acceptance Plan) | FFI/DFA evidence, crash-open behaviour, independent power isolation | `REQ-AGS-SF-001`, [Ref 8, Ref 9] | **Status**: Approved |
| `HAZ` | `HAZ-AGS-001` | Hazard, trigger-condition and dependent-failure analysis: unintended closure blocking cooling or trapping a limb; SOTIF icing/debris/towing insufficiencies without E/E fault; FFI to active-hood deploy [Ref 8, Ref 10] | `ATP-AGS-003` (Hazard / SOTIF Scenario Acceptance Plan) | Scenario-based SOTIF validation, DFA over shared KL30/LIN, crash-veto coverage | `REQ-AGS-SF-001`..`004`, [Ref 8, Ref 9, Ref 10] | **Status**: Approved |
| `SYS.2` | `SYS2-AGS-001` | Allocation to `ZCU-FL`, LIN/CAN FD smart actuator node, eFuse group, discrete crash veto and QM/ASIL partition boundary | `STP-AGS-001` (System Integration Test Plan) | Bus fault injection, fail-open travel, thermal override, timing budget | `REQ-AGS-SF-002`, `REQ-AGS-PT-001` | **Status**: Approved |
| `HWE` | `SYS2-AGS-H01` / `HWE-AGS-001` | H-bridge, Hall/potentiometer position sensing, current sense, eFuse, LIN transceiver, return spring, front-fascia sealing | `STP-AGS-002` (Hardware Integration Test Plan) | ISO 16750-2, UN R10 EMC, stall current, thermal cut-off, spring travel | `REQ-AGS-EN-001`, `REQ-AGS-EN-002` | **Status**: Approved |
| `SWE.1` | `SWE1-AGS-001` | Software requirements and QM FFI constraints: cooling priority, obstruction reversal, crash lock-open, no MIL/IUPR publication | `ITP-AGS-001` (SW Requirements Verification / Integration Plan) | Requirements review, E2E/SecOC gating, authority-boundary audit | `REQ-AGS-FN-002`, `REQ-AGS-SF-003`, `REQ-AGS-SF-004` | **Status**: Approved |
| `SWE.2` | `SWE2-AGS-001` | AUTOSAR CP SWC partition, RTE/VFB ports, OS tasks, LIN schedule, UDSonLIN gateway | `ITP-AGS-002` (Software Integration Test Plan) | Timing partition test, RTE integration, bus trace, NAD routing | `REQ-AGS-IF-001`..`003` | **Status**: Approved |
| `SWE.3` | `SWE3-AGS-001` | Module detailed design: runnables, arbitration state machine, current-signature detector, calibration CRC and diagnostic routines | `UTP-AGS-001` (Unit Test Plan) | Branch/MC/DC coverage, fault injection, boundary values | `REQ-AGS-PT-002`, `REQ-AGS-DI-002`..`003` | **Status**: Approved |
| `SWE.4` | `SWE4-AGS-001` | MISRA C:2025 / CERT C constructs: static allocation, bounded loops, dual-inverted enable and E2E guard before H-bridge enable | `UTP-AGS-002` (Unit Verification Report) | Static analysis, compiler checks, unit fault injection | `REQ-AGS-SF-002`, `REQ-AGS-SE-001` | **Status**: Approved |

### 4.2 Spec Kit + v-model artifact gate map

Plain-code tool references only: `specify`, `spec-kit-v-model` v0.7.2, `REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP`, `Implements`-directive guard.

| Artifact ID | Content | Gate / bidirectional link | Verification | Status |
|---|---|---|---|---|
| `HAZ-AGS-001` | QM classification rationale, FFI/DFA with ASIL-B/D `ZCU-FL` partitions and ISO 21448:2022 SOTIF trigger catalogue *(assumption)* | Feeds `SYS1-AGS-001` FFI envelope and `SYS2-AGS-001` interface constraints | FFI/DFA review with zone safety architect | **Status**: Approved |
| `SYS-AGS-001` | System requirements and integration constraints for `ECU-BD-AGS` | Traces `DOM-AGS-001` → `HWE-AGS-001` / `SWE1-AGS-001`; `**Implements**: DOM-AGS-001, HAZ-AGS-001` | System review plus `STP-AGS-001` | **Status**: Approved |
| `ARCH-AGS-001` | AUTOSAR CP SWC architecture and HSI | Realises `SWE2-AGS-001`; `**Implements**: REQ-AGS-IF-001, REQ-AGS-IF-002, REQ-AGS-SF-004` | `ITP-AGS-002` | **Status**: Approved |
| `MOD-AGS-001`..`004` | Module design per SWC in Section 6 | Realises `SWE3-AGS-001`; `**Implements**: REQ-AGS-FN-001..003, REQ-AGS-DI-001..003, REQ-AGS-SE-002` | `UTP-AGS-001` | **Status**: Approved |
| `TRACE-AGS-001` | Bidirectional traceability matrix DOM ↔ SYS.1 ↔ HAZ ↔ SYS.2 ↔ HWE ↔ SWE.1..SWE.4 | Covers all 24 requirement rows and all 8 paired test plans | Coverage check at every gate | **Status**: Approved |

### 4.3 Functional / safety / non-functional chain summary

| Chain | Level progression | Verification anchor |
|---|---|---|
| Functional / aero-thermal | `SYS.1` drag vs cooling intent → `SYS.2` `ZCU-FL` + LIN smart actuator → `SWE.1` cooling priority and obstruction reversal → `SWE.3` bounded arbitration state machine → `SWE.4` guarded H-bridge enable | `ATP-AGS-001`, `ITP-AGS-001`, `UTP-AGS-001` |
| FFI / pedestrian / crash | `SYS.1` QM + FFI envelope → `HAZ` DFA and SOTIF triggers → `SYS.2` eFuse + discrete hardwired veto → `SWE.1` lock-open on crash confidence → `SWE.4` dual-inverted enable guard | `ATP-AGS-002`, `ATP-AGS-003`, `HAZ-AGS-001`, `UTP-AGS-002` |
| Non-functional / interface | `SYS.1` µA sleep and crank shed → `SYS.2` CAN FD E2E/SecOC + LIN checksum/counter → `SWE.1` 100/150/300 ms budgets *(illustrative)* → `SWE.3` static buffers → `SWE.4` MISRA checks | `STP-AGS-001`, `ITP-AGS-002` |
| Hardware and domain | `DOM` aero CO2 benefit → `SYS.1` QM FFI policy → `SYS.2` `G2` + `G5` placement → `HWE` spring-return, H-bridge, current/position sense | `STP-AGS-002`, [Ref 1, Ref 14, Ref 16] |

---
