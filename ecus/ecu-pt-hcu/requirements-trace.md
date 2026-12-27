# ECU-PT-HCU Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-hcu.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-hcu.md).

## 3. Mandatory Requirement Types (8 Groups, 30 Rows)

All numeric thresholds without a cited standard clause are *(illustrative)* or *(assumption)*. Every row traces to canonical D1 IDs in [01-powertrain-propulsion.md](../domains/01-powertrain-propulsion.md).

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-HCU-FUN-001` | `SYS.2` / `SWE.1` | `ECU-PT-HCU` shall compute engine, ISG and traction-motor torque setpoints whose sum respects the `ECU-PT-VCU` torque cap, `ECU-PT-BMS` power limits and `ECU-CH-ESC` stability truncation | Single split authority prevents conflicting propulsion requests | ASIL-D *(illustrative)* / P0 | `REQ-PT-FUN-006`; `ECU-PT-HCU`; `ECU-PT-VCU`; `ECU-PT-BMS` | `UTP-HCU-001`, `ITP-HCU-001` | `UC-HCU-01` |
| `REQ-PT-HCU-FUN-002` | `SWE.1` | `ECU-PT-HCU` shall supervise hybrid engine start/restart with neutral/clutch interlock, SOC and 12 V crank guards, and abort unstarted cranks within calibrated timeout *(illustrative)* | Prevents crank stall, starter overheat and unintended launch | ASIL-D *(illustrative)* / P0 | `REQ-PT-FUN-006`; `ECU-PT-HCU`; `ECU-PT-ISG`; `ECU-PT-SSS` | `UTP-HCU-002`, `ITP-HCU-001` | `UC-HCU-02` |
| `REQ-PT-HCU-FUN-003` | `SWE.1` | `ECU-PT-HCU` shall command engine fuel cut and stop when torque demand is zero or EV-only mode is active, respecting catalyst and driveline constraints | Fuel economy and emissions without driveline shock | ASIL-B *(illustrative)* / P1 | `REQ-PT-FUN-006`; `ECU-PT-HCU`; `ECU-PT-ECM`/`PCM` | `UTP-HCU-002` | `UC-HCU-03` |
| `REQ-PT-HCU-FUN-004` | `SWE.1` | `ECU-PT-HCU` shall allocate regenerative torque to ISG and traction drive within `ECU-PT-BMS` charge limit and ESC stability margin, reporting friction-blend demand to D2 | Prevents battery overcharge and rear-axle instability | ASIL-D *(illustrative)* / P0 | `REQ-PT-FUN-002`; `ECU-PT-HCU`; `ECU-CH-ESC` | `ITP-HCU-002`, `STP-HCU-001` | `UC-HCU-04` |

### 3.2 Performance / timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-HCU-PERF-001` | `SYS.2` | Torque-split setpoints shall cycle every 10 ms *(illustrative)* with maximum jitter 2 ms *(illustrative)* over CAN FD | Bounds staleness of engine/ISG/MCU commands | ASIL-D *(illustrative)* / P0 | `REQ-PT-PERF-002`; `ECU-PT-HCU` | `STP-HCU-001`, `ITP-HCU-001` | `UC-HCU-01` |
| `REQ-PT-HCU-PERF-002` | `SYS.2` | Independent total-torque monitor shall detect split divergence and command zero setpoints within 60 ms FTTI *(illustrative; compare sourced 60 ms unwanted-torque example)* | Aligns with published unwanted propelled-wheel torque bound | ASIL-D *(illustrative)* / P0 | `REQ-PT-PERF-001`; `ECU-PT-HCU` | `ATP-HCU-002`, `STP-HCU-002` | `UC-HCU-01`, `UC-HCU-05` |
| `REQ-PT-HCU-PERF-003` | `SWE.3` | Restart abort shall remove ISG cranking torque and fuel enable within 100 ms *(illustrative)* of interlock loss or crank timeout | Protects starter/ISG and driveline during aborted start | ASIL-D *(illustrative)* / P0 | `REQ-PT-FUN-006`; `ECU-PT-HCU`; `ECU-PT-ISG` | `ITP-HCU-001`, `UTP-HCU-002` | `UC-HCU-02` |
| `REQ-PT-HCU-PERF-004` | `SYS.2` | Advisory `PT.EnergyPolicy` SOME/IP messages shall have a 50 ms *(illustrative)* freshness counter; on timeout HCU shall hold last valid local policy and never lose propulsion | HPC outage must not disable hybrid split | ASIL-B *(illustrative)* / P1 | `REQ-PT-IF-006`; `ECU-PT-HCU`; `HPC-CENTRAL` | `STP-HCU-003`, `ITP-HCU-002` | `UC-HCU-01` |

### 3.3 Safety requirements (ISO 26262 ASIL / FTTI / safe state)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-HCU-SAF-001` | `SYS.1` | Safety Goal `SG-PT-HCU-001`: total driveline torque commanded by the hybrid supervisor shall not exceed driver demand or produce unintended acceleration/deceleration | ISO 26262-3 HARA for hybrid torque blend and restart | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-001`; `ECU-PT-HCU`; `ECU-PT-VCU` | `ATP-HCU-002`, `STP-HCU-002` | `UC-HCU-01`, `UC-HCU-05` |
| `REQ-PT-HCU-SAF-002` | `SYS.2` | TSR `TSR-PT-HCU-01`: engine restart shall be inhibited unless transmission neutral/clutch-disengaged, SOC above crank guard and vehicle speed below calibrated gate *(illustrative)* | Prevents unintended launch during e-start/crank | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-001`; `ECU-PT-HCU`; `ECU-PT-TCM`/`PCM` | `STP-HCU-002`, `ITP-HCU-001` | `UC-HCU-02` |
| `REQ-PT-HCU-SAF-003` | `SYS.1` | SOTIF (ISO 21448:2022): intended-functionality split policy shall not produce inappropriate torque on low adhesion, low SOC or thermal derate without E/E fault | Hazards of intended functionality are outside ISO 26262 fault assumptions | SOTIF / ASIL-D *(illustrative)* / P0 | `REQ-PT-FUN-002`; `ECU-PT-HCU`; `ECU-PT-VCU` | `ATP-HCU-003`, `ITP-HCU-002` | `UC-HCU-05` |
| `REQ-PT-HCU-SAF-004` | `SWE.1` | SSR `SSR-PT-HCU-01`: E2E CRC, live counter and timeout shall be checked on `PT_VCU_TorqueCmd`, `PT_BMS_PowerLimits`, `PT_HCU_SplitReq`, `PT_ISG_TorqueCmd` and `CH_ESC_StabilityTorqueLimit` before use | Bounded staleness on all hybrid energy actors | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-005`; `ECU-PT-HCU` | `UTP-HCU-003`, `ITP-HCU-002` | `UC-HCU-01`, `UC-HCU-04` |
| `REQ-PT-HCU-SAF-005` | `SYS.1` | On any ASIL-D HCU fault the defined safe state shall be total torque zero, fuel cut, engine stop, ISG/MCU zero command and propulsion-unavailable flag to `ECU-PT-VCU` and ESC | Preserves friction-brake handover and avoids split-source torque | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-008`; `ECU-PT-HCU`; `ECU-PT-VCU` | `ATP-HCU-002`, `STP-HCU-002` | `UC-HCU-01`, `UC-HCU-02` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156 / SecOC)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-HCU-SEC-001` | `SYS.2` | HCU shall perform authenticated secure boot with HSM keys and reject unsigned split maps, restart thresholds or OTA images | UN R156 SUMS and ISO/SAE 21434 supply-chain integrity | SEC P0 | `REQ-PT-SEC-001`; `ECU-PT-HCU` | `STP-HCU-004`, `ITP-HCU-003` | `UC-HCU-06` |
| `REQ-PT-HCU-SEC-002` | `SWE.2` | Safety-related CAN FD split/restart frames shall carry SecOC MAC and freshness; advisory SOME/IP policy shall use application freshness counters | Prevents spoofed split or restart commands | SEC P0 | `REQ-PT-SEC-002`; `ECU-PT-HCU` | `ITP-HCU-003` | `UC-HCU-01` |
| `REQ-PT-HCU-SEC-003` | `SWE.1` | Diagnostic write (`0x2E`) and routine (`0x31`) services shall require `0x27` SecurityAccess; where PKI-equipped, `0x29` Authentication per ISO 14229-1:2026 with security-event logging | Distinct seed-and-key vs certificate/challenge authentication | SEC P0 | `REQ-PT-SEC-003`; `ECU-PT-HCU` | `ITP-HCU-003`, `UTP-HCU-003` | `UC-HCU-06` |
| `REQ-PT-HCU-SEC-004` | `SYS.2` | Split/restart calibration shall not be flashable in `READY`; failed signature or A/B activation shall roll back to last known-good slot with anti-rollback counter | UN R156 safe state and rollback | SEC P0 | `REQ-PT-SEC-005`; `ECU-PT-HCU` | `STP-HCU-004`, `ITP-HCU-003` | `UC-HCU-06` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-HCU-DIA-001` | `SWE.1` | HCU shall implement UDS `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E` over DoIP via `ECU-NW-DIAG` or CAN FD for legacy benches per [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), accessed 2026-12-26 | Standard workshop and end-of-line access | QM / P0 | `REQ-PT-DIA-001`; `ECU-PT-HCU` | `ITP-HCU-003` | `UC-HCU-06` |
| `REQ-PT-HCU-DIA-002` | `SWE.1` | HCU shall expose DID `0xF190` VIN, `0xF195` ECU serial, `0xF18C` boot SW ID and `0xF40D` torque split, hybrid mode and SOC *(illustrative DID allocation)* | Traceable calibration and hybrid state readout | QM / P1 | `REQ-PT-DIA-002`; `ECU-PT-HCU` | `ITP-HCU-003` | `UC-HCU-06` |
| `REQ-PT-HCU-DIA-003` | `SWE.1` | RoutineIdentifier `0x0306` e-start/ISG crank test shall execute only in `SERVICE` with HV de-energised, engine stopped and wheels immobilised *(illustrative RID allocation)* | Prevents workshop actuation of live cranking torque | ASIL-D interlock / P0 | `REQ-PT-DIA-003`; `ECU-PT-HCU`; `ECU-PT-ISG` | `ITP-HCU-003`, `STP-HCU-002` | `UC-HCU-06` |
| `REQ-PT-HCU-DIA-004` | `SYS.2` | DTCs `P1A41` torque split divergence, `P1A42` restart abort, `P0A93` thermal derate follow-on, `U0100`, `U0293`, `U0141` shall store freeze frame with pedal, SOC, split setpoints and E2E counter state | Field diagnosability and safety-case evidence | ASIL-D *(illustrative)* / P0 | `REQ-PT-DIA-005`; `ECU-PT-HCU` | `ITP-HCU-003`, `ATP-HCU-002` | `UC-HCU-02`, `UC-HCU-06` |

### 3.6 Configuration / variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-HCU-CFG-001` | `DOM` / `SYS.1` | `VAR-PSUV-001` shall activate P2/P3 hybrid split and e-start; `VAR-CVAN-001` shall activate mild-hybrid stop-start; `VAR-CEV-001` shall disable HCU | Variant-specific hybrid topology | ASIL-D *(illustrative)* / P0 | `REQ-PT-CFG-002`; `ECU-PT-HCU` | `ATP-HCU-003`, `STP-HCU-003` | `UC-HCU-01` |
| `REQ-PT-HCU-CFG-002` | `SYS.2` | Signed configuration shall bind hybrid architecture (P0/P2/P3/power-split), ISG voltage class, starter authority and BMS SOC limits at secure boot | Prevents mismatched crank and split calibration | ASIL-D *(illustrative)* / P0 | `REQ-PT-CFG-006`; `ECU-PT-HCU`; `ECU-PT-BMS` | `STP-HCU-003`, `ITP-HCU-003` | `UC-HCU-01`, `UC-HCU-06` |
| `REQ-PT-HCU-CFG-003` | `SYS.2` | Standalone `ECU-PT-SSS` and HCU restart functions shall be mutually exclusive by signed variant binding per `REQ-PT-CFG-005`; both shall never command crank/starter concurrently | Eliminates duplicated start authority | ASIL-D *(illustrative)* / P0 | `REQ-PT-CFG-005`; `ECU-PT-HCU`; `ECU-PT-SSS` | `STP-HCU-003`, `ITP-HCU-003` | `UC-HCU-02` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-HCU-IF-001` | `SWE.2` | `PT_HCU_SplitReq` shall carry engine, ISG and traction-motor torque in Nm, mode state and fuel-cut flag, little-endian, E2E Profile 4 on CAN FD with CRC and live counter *(illustrative layout)* | Deterministic split publication to local subsystem controllers | ASIL-D *(illustrative)* / P0 | `REQ-PT-IF-001`; `ECU-PT-HCU`; `ECU-PT-ISG`; `ECU-PT-MCU` | `ITP-HCU-001`, `UTP-HCU-003` | `UC-HCU-01` |
| `REQ-PT-HCU-IF-002` | `SWE.2` | `PT_BMS_PowerLimits` charge/discharge kW and SOC shall be consumed with E2E Profile 4/11 and 20 ms *(illustrative)* timeout before split or regen allocation | Prevents overcharge and discharge beyond cell envelope | ASIL-D *(illustrative)* / P0 | `REQ-PT-IF-002`; `ECU-PT-HCU`; `ECU-PT-BMS` | `ITP-HCU-002` | `UC-HCU-01`, `UC-HCU-04` |
| `REQ-PT-HCU-IF-003` | `SWE.2` | Gear/neutral state from `ECU-PT-TCM`/`ECU-PT-PCM` and ESC stability truncation from `ECU-CH-ESC` shall be E2E-protected on CAN FD; no SOME/IP message may close the restart or torque loop | Stability and interlock authority over hybrid split | ASIL-D *(illustrative)* / P0 | `REQ-PT-IF-003`; `ECU-PT-HCU`; `ECU-CH-ESC` | `STP-HCU-001`, `ITP-HCU-002` | `UC-HCU-02`, `UC-HCU-04` |
| `REQ-PT-HCU-IF-004` | `SYS.2` | `PT.EnergyPolicy` SOME/IP advisory service from `HPC-CENTRAL` shall carry an application freshness counter and rate limit; on timeout HCU holds last valid local policy | Central outage must not remove propulsion (web-evidence G-11/G-15) | ASIL-B *(illustrative)* / P1 | `REQ-PT-IF-006`; `ECU-PT-HCU`; `HPC-CENTRAL` | `STP-HCU-003`, `ITP-HCU-002` | `UC-HCU-01` |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-HCU-ENV-001` | `HWE` | HCU shall withstand 105 deg C ambient class *(illustrative)* and under-hood thermal soak where mounted near powertrain | Engine-bay thermal environment | ASIL-D *(illustrative)* / P1 | `REQ-PT-ENV-001`; `ECU-PT-HCU` | `STP-HCU-005`, `ATP-HCU-003` | `UC-HCU-01` |
| `REQ-PT-HCU-ENV-002` | `HWE` | HCU shall satisfy UN R10 EMC and ISO 7637-2 / ISO 16750-2 electrical transients including load-dump and reverse polarity *(standard scope; levels per OEM)* | Ignition and ISG/traction switching EMI | QM / P0 | `REQ-PT-ENV-002`; `ECU-PT-HCU` | `STP-HCU-005` | `UC-HCU-02` |
| `REQ-PT-HCU-ENV-003` | `HWE` | HCU control electronics shall remain operational during `PWR-LV-CRITICAL` cold-crank dip with hold-up capacitance and auxiliary shedding | Restart supervision survives the crank dip it controls | ASIL-D *(illustrative)* / P0 | `REQ-PT-ENV-005`; `ECU-PT-HCU` | `STP-HCU-005`, `ITP-HCU-001` | `UC-HCU-02` |
| `REQ-PT-HCU-ENV-004` | `HWE` | HCU shall meet LV 124 electrical environmental classes and standby-current target aligned with 25 mA aggregate D1 budget *(illustrative)* | Fleet parked-energy budget | QM / P2 | `REQ-PT-ENV-003`, `REQ-PT-ENV-004`; `ECU-PT-HCU` | `STP-HCU-005` | `UC-HCU-06` |

---
