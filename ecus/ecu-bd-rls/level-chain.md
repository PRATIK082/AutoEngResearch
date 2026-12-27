# ECU-BD-RLS Level Chain

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-rls.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-rls.md).

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Development chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

| Level | ID | Work product / design statement | Paired test artifact | Verification focus | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-RLS-001` | Automatic lighting and wiping sensing intent, UN R48 Annex 13 boundary and sensor/decision split | `ATP-RLS-001` (Acceptance Test Plan) | Lux-chamber and spray-bench acceptance, variant coverage | `REQ-BODY-EXT-011`, `REQ-BODY-WIP-002`, [Ref 1, Ref 2] | **Status**: Approved |
| `SYS.1` | `SYS1-RLS-001` | Vehicle safety goal allocated to `ZCU-FL` decision path for visibility under corrupted sensor data, QM/ASIL-A sensor per G-07 *(illustrative)* | `ATP-RLS-002` (Safety Acceptance Plan) | HARA, FTA, FMEDA plus sensor-to-zone fault injection | `REQ-RLS-SF-001`, [Ref 4, Ref 13] | **Status**: Approved |
| `SYS.2` | `SYS2-RLS-001` | Allocation to `ZCU-FL` LIN commander, windscreen optical node, timing-profile selection and INVALID sentinel | `STP-RLS-001` (System Integration Test Plan) | Both timing profiles, bus fault injection, fallback timing | `REQ-RLS-SF-002`, `REQ-RLS-PT-001` | **Status**: Approved |
| `HWE` | `HWE-RLS-001` | Modulated IR emitter, rain/ambient photodiodes, AFE, MCU, LIN transceiver, low-Iq PMIC | `STP-RLS-002` (Hardware Integration Test Plan) | ISO 16750-2, optical self-test, LV 124 E-19, EMC | `REQ-RLS-EN-001`, `REQ-RLS-EN-002` | **Status**: Approved |
| `SWE.1` | `SWE1-RLS-001` | Software requirements and sensor integrity constraints: validity gating, plausibility, INVALID sentinel, no actuation | `ITP-RLS-001` (SW Requirements Verification / Integration Plan) | Requirements review, self-test gating, FFI | `REQ-RLS-FN-001`, `REQ-RLS-SF-003`, [Ref 5] | **Status**: Approved |
| `SWE.2` | `SWE2-RLS-001` | AUTOSAR CP SWC partition, RTE/VFB ports, LIN schedule and `ZCU-FL` E2E republication interface | `ITP-RLS-002` (Software Integration Test Plan) | Timing partition test, LIN schedule and bus trace | `REQ-RLS-IF-001`, `REQ-RLS-IF-002` | **Status**: Approved |
| `SWE.3` | `SWE3-RLS-001` | Module detailed design: runnables, self-test, demodulation, debounce, plausibility, return codes | `UTP-RLS-001` (Unit Test Plan) | Branch/MC/DC coverage, fault injection, boundary values | `REQ-RLS-PT-003`, `REQ-RLS-DI-003` | **Status**: Approved |
| `SWE.4` | `SWE4-RLS-001` | MISRA C:2025 / CERT C constructs: static allocation, bounded loops, explicit initialization, validity guard before publication | `UTP-RLS-002` (Unit Verification Report) | Static analysis, compiler checks, unit fault injection | `REQ-RLS-SF-003`, [Ref 5] | **Status**: Approved |

### 4.2 Spec Kit + v-model artifact gate map

Plain-code tool references only: `specify`, `spec-kit-v-model` v0.7.2, `REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP`, `Implements`-directive guard.

| Artifact ID | Content | Gate / bidirectional link | Verification | Status |
|---|---|---|---|---|
| `HAZ-RLS-001` | HARA, FTA, FMEDA and DFA for sensor PL-usability loss, wrong lux, false rain and shared LIN/KL30 causes with `ZCU-FL` decision | Feeds `SYS1-RLS-001` Goal and `SYS2-RLS-001` TSR | ISO 26262 safety review | **Status**: Approved |
| `SYS-RLS-001` | System requirements and technical concept for `ECU-BD-RLS` and G-07 split | Traces `DOM-RLS-001` → `HWE-RLS-001` / `SWE1-RLS-001` | System review plus `STP-RLS-001` | **Status**: Approved |
| `ARCH-RLS-001` | AUTOSAR CP SWC architecture and HSI | Realises `SWE2-RLS-001`; `**Implements**: REQ-RLS-IF-001, REQ-RLS-IF-002` | `ITP-RLS-002` | **Status**: Approved |
| `MOD-RLS-001`..`004` | Module design per SWC in Section 6 | Realises `SWE3-RLS-001`; `**Implements**: REQ-RLS-FN-001..003, REQ-RLS-DI-002..003` | `UTP-RLS-001` | **Status**: Approved |
| `TRACE-RLS-001` | Bidirectional traceability matrix DOM ↔ SYS.1 ↔ SYS.2 ↔ HWE ↔ SWE.1..SWE.4 | Covers all 24 requirement rows and all 8 paired test plans | Coverage check at every gate | **Status**: Approved |

### 4.3 Functional / safety / non-functional chain summary

| Chain | Level progression | Verification anchor |
|---|---|---|
| Functional / algorithmic | `SYS.1` sensing availability → `SYS.2` self-test and profile arbitration → `SWE.1` lux/rain plausibility → `SWE.3` demodulation and debounce → `SWE.4` guarded frame publication | `ATP-RLS-001`, `ITP-RLS-001`, `UTP-RLS-001` |
| Safety (ISO 26262, G-07 split) | `SYS.1` `ZCU-FL` visibility Goal → `SYS.2` INVALID sentinel TSR → `SWE.1` SSR validity gating → `SWE.3` plausibility state machine → `SWE.4` defensive guards | `ATP-RLS-002`, `HAZ-RLS-001`, `UTP-RLS-002` |
| Non-functional / interface | `SYS.1` µA sleep → `SYS.2` LIN checksum + CAN FD E2E → `SWE.1` 60/100 ms vs 1 s open profile → `SWE.3` static buffers → `SWE.4` MISRA checks | `STP-RLS-001`, `ITP-RLS-002` |
| Hardware and domain | `DOM` auto light/wiper → `SYS.1` UN R48 Annex 13 boundary → `SYS.2` `ZCU-FL` placement G2+G4 → `HWE` IR/optical/AFE/LIN HSI | `STP-RLS-002`, [Ref 1, Ref 2, Ref 8, Ref 13] |

---
