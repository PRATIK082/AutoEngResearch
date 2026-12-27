# ECU-CH-BBW-RED Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-bbw-red.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-bbw-red.md).

## 2. Use Cases and Requirements

### 2.1 Use cases

| ID | Use case | Actor / trigger | End-to-end outcome | Trace |
|---|---|---|---|---|
| `UC-CH-BBR-001` | Primary-to-backup takeover | `BBW` supply, compute or clamp fault | Primary fail-silent; backup delivers secondary `>= 2.44 m/s²` [R2]; `C1A01` and driver warning | `REQ-BBR-SAF-001`, `REQ-BBR-FUN-002` |
| `UC-CH-BBR-002` | ETBS 8+1 endurance | Repeated full service actuations + single transmission failure | Eight full actuations then ninth secondary braking `>= 2.44 m/s²` [R1][R3] | `REQ-BBR-PERF-003` |
| `UC-CH-BBR-003` | Low-reserve warning ladder | EMS reserve below red threshold | Red tell-tale, acoustic `<= 60 s`, progressive reduction to `<= 20 km/h` within 60 s [R3] | `REQ-BBR-FUN-003`, `REQ-BBR-DIA-003` |
| `UC-CH-BBR-004` | ADS/MRM stop on primary loss | `ECU-CH-VDC` / `ECU-CH-CA` | MRM aim `<= 4.0 m/s²`, standstill, `EPB` hold, hazard lights, no drive-away [R5] | `REQ-BBR-FUN-004`, `REQ-BBR-SAF-004` |
| `UC-CH-BBR-005` | Hydraulic fallback on total electrical loss | `VAR-CVAN-001` total power loss | Driver pedal force reaches hydraulic wheels; backup ECU goes fail-silent [R9] | `REQ-BBR-FUN-005` |
| `UC-CH-BBR-006` | Authenticated diagnostics and calibration | Workshop tester / OTA orchestrator | UDS `0x22`/`0x31` under `0x27`/`0x29`; signed calibration with rollback | `REQ-BBR-DIA-001`, `REQ-BBR-SEC-002` |

### 2.2 Mandatory requirement types (all 8, 28 rows)

Reference tags `[R1]`–`[R11]` resolve in `## References`; canonical traces point to D2 domain baseline IDs.

| ID | Type | Requirement statement | ASIL / Priority | Source / Trace | Verification | Linked UCs |
|---|---|---|---|---|---|---|
| `REQ-BBR-FUN-001` | Functional | Supervise primary heartbeat, achieved clamp deviation, supply state and reserve state on an independent CAN FD channel without actuating the primary path | ASIL D / P0 | `UC-CH-004`; `REQ-CH-SAF-002` | HIL primary-fault injection + STP | 001 |
| `REQ-BBR-FUN-002` | Functional | On confirmed primary fail-silent, enable the independent backup actuator/hydraulic path and deliver secondary braking `>= 2.44 m/s²` [R2] | ASIL D / P0 | `UC-CH-004`; `REQ-CH-PERF-002`; [R2] | ATP secondary-braking dyno/track | 001 |
| `REQ-BBR-FUN-003` | Functional | Implement ETBS low-energy emergency function: red warning, acoustic `<= 60 s` after red, progressive speed reduction to `<= 20 km/h` within 60 s after acoustic [R3] | ASIL D / P0 | `UC-CH-BBR-003`; [R1][R3] | HIL energy-depletion ATP | 003 |
| `REQ-BBR-FUN-004` | Functional | Accept ADS/MRM deceleration only via `ECU-CH-VDC` authority gate with aim `<= 4.0 m/s²` unless severe failure, terminate at standstill with `EPB` hold and drive-away inhibit [R5] | ASIL D / P0 | `UC-CH-005`; [R5] | SIL/HIL MRM scenario campaign | 004 |
| `REQ-BBR-FUN-005` | Functional | For hydraulic-fallback variants, preserve driver mechanical/hydraulic braking after total electrical loss and inhibit electronic backup drive | ASIL D / P0 | `UC-CH-BBR-005`; [R9] | Vehicle power-cut ATP | 005 |
| `REQ-BBR-PERF-001` | Performance / timing | Backup takeover FTTI 20 ms *(illustrative)* with dual-inverted enable gate; separate emergency-operation tolerance interval for supply-dependent safe state [R4] | ASIL D / P0 | `REQ-CH-SAF-002`; [R4] | HIL WCET + timing trace | 001, 004 |
| `REQ-BBR-PERF-002` | Performance / timing | Pressure build `0–10 MPa` within 200 ms *(assumption from [R12])*; static regulation error `+/-0.1 MPa` *(assumption)*; response to prescribed braking `<= 0.6 s` worst axle [R2] | ASIL D / P0 | `REQ-CH-PERF-001`; [R2][R12] | Actuator rig + track ATP | 001, 002 |
| `REQ-BBR-PERF-003` | Performance / timing | ETBS storage: first actuation Type-0 capability, then eight full actuations `>= 8.0 s`, `>= 5.0 s` interval, `<= 8.0 m/s²` demand, ninth meets secondary `>= 2.44 m/s²`; supply capacity 20 actuations [R1][R3] | ASIL D / P0 | `REQ-CH-PERF-004`; [R1][R3] | ETBS bench + vehicle ATP | 002, 003 |
| `REQ-BBR-PERF-004` | Performance / timing | Supervision cycle 10 ms *(illustrative)*; EMS reserve estimator update 20 ms *(illustrative)*; heartbeat timeout 2 cycles *(illustrative)* | ASIL D / P0 | `SYS2-CH-HW-003`; *(illustrative)* | HIL timing trace + ITP | 001, 003 |
| `REQ-BBR-SAF-001` | Safety (ISO 26262) | Safety Goal `SG-CH-01` prevent loss of braking: backup ASIL D, PMHF target `< 10 FIT` (`10^-8 /h` class) and SPFM `>= 99 %` / LFM `>= 90 %` *(ISO 26262-5:2018 reference targets)* [R13] | ASIL D / P0 | `SF-CH-001`; [R13][R14] | HARA/FTA/FMEDA + STP | 001, 002 |
| `REQ-BBR-SAF-002` | Safety (ISO 26262) | `B(D)+B(D)` decomposition of the stop-within-distance safety requirement only after DFA proves independent supply, clock, bus, sensor and actuator paths; safety goal never decomposed; integration verification stays at ASIL D [R4] | ASIL D / P0 | `REQ-CH-SAF-002`; [R4] | DFA + functional safety assessment | 001 |
| `REQ-BBR-SAF-003` | Safety (ISO 26262) | Dual-inverted backup enable, independent hardware watchdog and lockstep/compare monitor; no single-point fault may command unintended clamp or block release | ASIL D / P0 | `HWE-CH-001`; [R13] | Fault injection + UTP | 001, 005 |
| `REQ-BBR-SAF-004` | Safety (ISO 26262 / SOTIF) | Detect transverse demand/clamp asymmetry `> 25 %` of the higher value at decelerations `>= 2 m/s²` [R3]; handle functional insufficiency without E/E fault (low-friction over-brake, false-positive MRM) via plausibility and triggering-condition log [R15] | ASIL D / P0 | `REQ-CH-SAF-003`; [R3][R15] | HIL asymmetry injection + SOTIF scenario test | 001, 004 |
| `REQ-BBR-SEC-001` | Security (ISO/SAE 21434) | Authenticate primary health, handover and VDC demand PDUs with SecOC MAC + freshness value (`16-bit SecOCDataId`, big-endian `DataToAuthenticator` = Data ID | Authentic I-PDU | Freshness Value) [R7] | ASIL D / SEC / P0 | `REQ-CH-SEC-005`; [R7] | STP fuzz + replay test | 001, 004 |
| `REQ-BBR-SEC-002` | Security (ISO/SAE 21434) | Gate calibration, variant and reserve self-test routines behind UDS `0x27` SecurityAccess / `0x29` Authentication per ISO 14229-1:2026; sign OTA images and reject rollback under UN R156 01 series [R16] | SEC / P1 | `REQ-CH-SEC-002`; UN R155/R156 | Penetration + secure-boot test | 006 |
| `REQ-BBR-SEC-003` | Security (ISO/SAE 21434) | Store keys and verify MAC in HSM; log authentication failures and freshness rollback to security event memory without blocking secondary braking | SEC / P1 | `REQ-CH-SEC-004`; [R7] | Fault-injection + log audit | 001, 006 |
| `REQ-BBR-DIA-001` | Diagnostics (ISO 14229) | Support UDS `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E` over CAN FD and DoIP (`ISO 13400`) via diagnostics gateway | P1 | `REQ-CH-DIA-001`; `Dem`/`Dcm` | UDS conformance test | 006 |
| `REQ-BBR-DIA-002` | Diagnostics (ISO 14229) | Store DTC `C1A01` (backup path activated / primary loss) and `U0121` (lost communication with brake control module) *(canonical D2 codes)* with freeze-frame DID on first confirmed fault | ASIL D / P1 | `C1A01`, `U0121`; `REQ-CH-DIA-002` | Dem fault injection + STP | 001 |
| `REQ-BBR-DIA-003` | Diagnostics (ISO 14229) | Latch ETBS warning ladder state (yellow ageing warning, red two-circuit loss, acoustic `<= 60 s` after red, low-energy emergency) and actuation counter; expose reserve SOC and warning elapsed time via DID and `0x19 0x02` records [R1][R3] | ASIL D / P0 | `UC-CH-BBR-003`; [R1][R3] | HIL energy-depletion ATP | 002, 003 |
| `REQ-BBR-CFG-001` | Configuration / variant | Resolve `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` at `LV_INIT` from signed `NvM` variant block and board straps; CRC mismatch inhibits backup enable (`C1A07` *(illustrative)*) | ASIL D / P0 | `REQ-CH-CFG-001`; `VAR-*` baseline | Variant matrix ITP | 001–006 |
| `REQ-BBR-CFG-002` | Configuration / variant | Select dry redundant actuator, integrated redundant brake unit or hydraulic-fallback map from variant DID; no run-time variant switching while vehicle is moving | ASIL D / P0 | `REQ-CH-CFG-002`; [R8][R9] | DID write/verify ITP | 001, 005 |
| `REQ-BBR-CFG-003` | Configuration / variant | Gate ADS/MRM acceptance by variant feature bit and authenticated channel flag; `VAR-CVAN-001` inhibits MRM lane-change support [R5] | ASIL D / P1 | `REQ-CH-CFG-003`; [R5] | Variant + security ITP | 004 |
| `REQ-BBR-IF-001` | Interface | Primary health, mirror demand and backup status PDUs use AUTOSAR E2E Profile 5: CRC-16 `0x1021`, 8-bit counter, 16-bit Data ID, 3-byte header, `MaxDeltaCounter` per sender cycle [R6] | ASIL D / P0 | `REQ-CH-IF-001`; [R6] | E2E verdict-matrix ITP | 001, 003 |
| `REQ-BBR-IF-002` | Interface | `ECU-CH-VDC` secondary/MRM commands use E2E Profile 4: CRC-32P4 `0xF4ACFB13`, 16-bit counter, 32-bit Data ID, 12-byte header [R6]; SI units and big-endian order | ASIL D / P0 | `REQ-CH-IF-001`; [R6] | ITP CRC/counter fault injection | 004 |
| `REQ-BBR-IF-003` | Interface | Publish `CH_BBR_Cmd` (kN), `CH_BBR_ClampAct` (kN), `CH_BBR_SupplyOK`, `CH_BBR_ReserveSoc`, `CH_BBR_EMSState`; timeout 2 cycles *(illustrative)* with fail-silent reaction | ASIL D / P0 | `REQ-CH-IF-002`; `ECU-CH-VDC` | Network trace + ITP | 001–004 |
| `REQ-BBR-ENV-001` | Environmental / EMC / thermal / power | Comply with UN R10 EMC, ISO 16750 and LV 124 stress; no clamp-force excursion during conducted transient test | ASIL D / P0 | `REQ-CH-ENV-001`; [R3] | EMC / environmental ATP | 001–005 |
| `REQ-BBR-ENV-002` | Environmental / EMC / thermal / power | Dedicated `PWR-LV-BACKUP` feed and monitored energy reserve such that one eFuse trip cannot remove both braking paths; reserve ageing and cold derate are included in EMS threshold margin [R3] | ASIL D / P0 | `REQ-CH-ENV-002`; `HWE-CH-003`; [R3] | Supply fault injection + STP | 001–003 |
| `REQ-BBR-ENV-003` | Environmental / EMC / thermal / power | Thermal derate above +105 °C junction *(assumption)* with graduated clamp ceiling; ambient -40 to +85 °C *(assumption)*; preserve ETBS ninth-actuation capability | ASIL D / P1 | `REQ-CH-ENV-003`; [R3] | Thermal chamber + ATP | 002, 003 |

---
