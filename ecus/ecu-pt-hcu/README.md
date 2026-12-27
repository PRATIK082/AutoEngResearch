# ECU-PT-HCU ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-hcu.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-hcu.md).

# ECU-PT-HCU — Hybrid Control Unit Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-PT-HCU` · **Canonical name:** Hybrid Control Unit · **Domain:** `D1 — Powertrain & Propulsion` · **Layer:** `01d` living engineering handbook
**Baseline:** [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) row `USER-04` — `EDGE-LOCAL` / `AURIX TC3x` / `CAN FD, AUTOSAR CP` / `ASIL-D` / `EDGE`
**Parent derivation:** [01-powertrain-propulsion.md](../domains/01-powertrain-propulsion.md) · [web-evidence/01-powertrain-propulsion.md](../web-evidence/01-powertrain-propulsion.md) · [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md)
**Diagram standard:** [ADR-005-mermaid-and-sysml-v2-diagram-standard.md](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) (`flowchart`, `sequenceDiagram`, `stateDiagram-v2`, quoted ASCII labels)
**Date / evidence access:** 2026-12-26 · **Gate status:** `**Status**: Approved` for `DOM`..`SWE.4` chains subject to OEM HARA, hybrid-topology calibration and SOTIF analysis sign-off *(assumption)*

---

## 1. ECU Working Concept, Placement and Envelope

`ECU-PT-HCU` is the `EDGE-LOCAL` ASIL-D *(illustrative pending OEM HARA)* hybrid supervisory controller that arbitrates torque split between the combustion path (`ECU-PT-ECM`/`ECU-PT-PCM`), the integrated starter generator (`ECU-PT-ISG`) and the traction drive (`ECU-PT-MCU`/`ECU-PT-EAXLE`), supervises engine start/stop and e-start, enforces fuel-cut and energy limits, and allocates regenerative braking bounded by `ECU-PT-BMS` charge power limits. It is the deterministic CAN FD supervisor; `HPC-CENTRAL` energy policy is advisory and never closes the torque or restart loop.

**Working concept in one paragraph.** After authenticated boot and signed hybrid-topology binding (P0/P2/P3 or power-split), `ECU-PT-HCU` verifies E2E/SecOC freshness of pedal/VCU torque demand, BMS power limits, engine indicated torque, ISG/MCU actual torque and 12 V/HV state. In `READY_EV` and `READY_HEV`, a 10 ms *(illustrative)* split task computes combustion/electric allocation from SOC, catalyst-light-off, efficiency map, driver demand and thermal derate; a 5 ms *(illustrative)* independent torque-monitor checks total delivered torque against driver-allowed torque; a restart state machine gates e-start/crank on neutral or disengaged clutch, adequate SOC and 12 V crank guard. On split divergence, restart abort with driveline engaged, loss of BMS limits or bus staleness, the safe state is total torque zero, fuel cut, engine-stop request, ISG/MCU zero-torque command and propulsion-unavailable flag to `ECU-PT-VCU` and D2 brake control. ISO 21448:2022 SOTIF analysis covers hazards without E/E fault (inappropriate split on low adhesion or low SOC).

### 1.1 Placement gate G1–G5 decision

| Gate | Criterion ([architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md), applied in [D1 domain](../domains/01-powertrain-propulsion.md)) | Assessment for `ECU-PT-HCU` | Placement consequence |
|---|---|---|---|
| `G1` | Hard real-time / ASIL-D loop with sub-20 ms FTTI *(illustrative)* or unintended propulsion consequence | **Triggered.** Torque split and engine restart directly influence total wheel torque and driveline safety | Retain `EDGE-LOCAL` `AURIX TC3x` with lockstep, external watchdog and CAN FD E2E/SecOC |
| `G2` | Regional I/O with 50–300 ms tolerance *(illustrative)*, QM/ASIL-B | **Not triggered** for split/restart; auxiliary coolant/valve I/O stays zonal | No ZCU hosting of HCU supervisory logic |
| `G3` | Cross-domain optimisation needing vehicle-wide state | **Partially triggered.** Route-based energy and predictive SOC policy may run on `HPC-CENTRAL` | SOME/IP policy advisory with freshness counter; local last-valid policy fallback; no Ethernet in torque loop |
| `G4` | Shared / split logic with supervisor | **Triggered.** `ECU-PT-VCU` owns vehicle torque arbitration; `ECU-PT-HCU` splits combustion/electric within VCU cap; ESC truncation has priority | CAN FD E2E fast/slow torque semantics; explicit authority matrix vs `ECU-PT-SSS` and `ECU-PT-VCU` |
| `G5` | Certified algorithm or supplier IP reuse requiring stable MCU and toolchain | **Triggered.** Hybrid energy-management and restart algorithms are certified on fixed CP toolchain | Stable AUTOSAR CP R24-11 `EDGE-LOCAL` platform with signed calibration dataset |

### 1.2 Host, SoC class, stack and envelopes

| Attribute | Baseline / derivation | Notes |
|---|---|---|
| Host | `EDGE-LOCAL` supervisory powertrain ECU | Coordinates setpoints to local subsystem controllers, each of which enforces its own constraints *(production supervisory architecture)* |
| SoC class | `AURIX TC3x` 32-bit lockstep automotive MCU + HSM *(illustrative selection from catalogue)* | Lockstep core + external watchdog for ASIL-D; HSM for secure boot, SecOC and signed calibration |
| Stack | AUTOSAR Classic Platform R24-11, CAN FD PT-CAN with E2E Profile 4/11 and SecOC, UDS on DoCAN/DoIP, SOME/IP advisory only ([AUTOSAR_CP_EXP_AIPowertrain.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf), [AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf), accessed 2026-12-26) | CP Powertrain is the AUTOSAR host for propulsion; AP Signal-to-Service bridges advisory HPC services only |
| Power / thermal envelope | 9–16 V functional LV range *(illustrative)*; 6–12 W steady *(assumption)*; -40..+105 deg C ambient class *(illustrative)* | Cold-crank hold-up on `PWR-LV-CRITICAL` to supervise restart voting; 6 V hold-up floor *(illustrative)* |
| Memory / CPU budget | 2–4 MB Flash, 256–512 KB RAM *(assumption)*; ASIL-D tasks <= 60 percent CPU load *(assumption)* | Static allocation only; 10–30 percent headroom for signed A/B calibration |
| Safety target | ASIL-D for unintended total driveline torque and unsafe restart goals *(illustrative pending OEM HARA)*; ASIL-B / QM for efficiency policy | ISO 26262-9 ASIL decomposition between split function and independent torque monitor; ISO 21448:2022 SOTIF for intended-functionality hazards |

### 1.3 Variant applicability

Variants follow [01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md) and D1 allocation:

| Variant | `ECU-PT-HCU` configuration *(assumption)* | Active SWC set and calibration |
|---|---|---|
| `VAR-CEV-001` (Compact EV) | Not fitted (pure BEV); HCU functions disabled by signed variant data | No active HCU SWCs; `ECU-PT-VCU` + `ECU-PT-MCU`/`ECU-PT-EAXLE` own split |
| `VAR-PSUV-001` (Premium SUV) | P2/P3 plug-in hybrid with e-start ISG, dual-motor eAxle, engine/ISG/MCU split, V2G-aware SOC policy | All 5 SWCs active; three-level torque monitor, P2/P3 restart interlocks, MACsec-protected HPC advisory link |
| `VAR-CVAN-001` (Commercial van) | Mild hybrid / diesel-electric fleet duty cycle with stop-start fuel savings and UN R83/R154 OBD coordination | All 5 SWCs active; extended catalyst-thermal restart inhibit, 12 V crank-guard emphasis, fleet service diagnostics |

**Trace:** `REQ-PT-CFG-002`, `REQ-PT-CFG-005`, `REQ-PT-DIA-004`, `UC-PT-04`, `UC-PT-08`, `UC-PT-12`.

---

## 2. Use-Case Catalogue (`UC-HCU-01..06`)

| Use case | Actor | Trigger | Precondition | Postcondition | Safe state | Trace |
|---|---|---|---|---|---|---|
| `UC-HCU-01` Driver torque split across engine and electric drive | Driver, `ECU-PT-VCU`, `ECU-PT-BMS` | Pedal demand in `READY_HEV` | E2E/SecOC fresh, BMS discharge limit valid, SOC and thermal state plausible | Engine, ISG and MCU setpoints sum to VCU cap; ESC truncation honoured | Total torque zero, fuel cut, propulsion unavailable | `UC-PT-01`; `REQ-PT-HCU-FUN-001` |
| `UC-HCU-02` Electric start and engine restart | Driver, `ECU-PT-ISG`, `ECU-PT-ECM`/`PCM` | Restart demand after stop or EV-to-HEV transition | Neutral or clutch disengaged, SOC above crank guard, 12 V above dip floor | Engine cranked to speed and fuel/ignition enabled; torque blend restored | Restart aborted, ISG torque zero, engine stop, `LIMP_HOME` | `UC-PT-04`; `REQ-PT-HCU-FUN-002` |
| `UC-HCU-03` Fuel cut and engine stop | `FuelCutSup_SW`, `ECU-PT-ECM`/`PCM` | Deceleration, EV-only mode or fault | Engine speed/torque plausible, catalyst and ATF constraints checked | Fuel cut and engine stop with no driveline torque interruption | Fuel cut latched on safety fault, torque zero | `UC-PT-04`; `REQ-PT-HCU-FUN-003` |
| `UC-HCU-04` Regenerative allocation bounded by BMS and ESC | Driver, `ECU-PT-BMS`, `ECU-CH-ESC` | Deceleration with positive BMS charge limit | BMS charge limit E2E fresh, ESC stability margin valid | Regen split to ISG/MCU with friction blend via D2 | Regen inhibited, friction-only braking | `UC-PT-03`; `REQ-PT-HCU-FUN-004` |
| `UC-HCU-05` Torch/SOTIF inappropriate split detection | `TorqueMonitor_SW` | Intended-functionality mismatch on low adhesion or low SOC | No E/E fault; sensor plausibility pass | Split constrained to driver-allowed envelope and traction margin | Torque zero and propulsion unavailable if envelope violated | `UC-PT-01`; `REQ-PT-HCU-SAF-003` |
| `UC-HCU-06` Workshop service and signed hybrid calibration | Authorised tester, OTA backend | UDS `0x10 0x03` + `0x27`/`0x29` or signed update | Engine stopped, HV de-energised, wheels immobilised | DID/RID readout, e-start test, A/B activation with anti-rollback | Rollback to last known-good calibration, start inhibited | `UC-PT-12`; `REQ-PT-HCU-DIA-003` |

---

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

## 4. V-Model Chain (`DOM` → `SWE.4`) with Paired `ATP` / `STP` / `ITP` / `UTP`

Status gates follow [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md); local toolchain file paths remain plain code only.

| Level | Artifact / ID | Requirement or design statement | Traced REQ IDs | Paired test artifact | Verification focus | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-HCU-001` | Hybrid powertrain shall deliver driver torque with no unintended acceleration/deceleration, safe restart and bounded regen across ICE/HEV/PHEV variants | `REQ-PT-HCU-SAF-001`, `REQ-PT-HCU-SAF-003` | `ATP-HCU-003` | Domain-goal and SOTIF completeness | **Status**: Approved |
| `SYS.1` | `SYS1-HCU-001` | Safety Goals `SG-PT-HCU-001` (total driveline torque) and `SG-PT-HCU-002` (safe restart interlock) with FTTI and safe state | `REQ-PT-HCU-SAF-001`, `REQ-PT-HCU-SAF-005` | `ATP-HCU-002` | HARA coverage, ASIL decomposition, FTTI | **Status**: Approved |
| `HAZ` | `HAZ-PT-HCU-001` | Hazards: excess combined combustion+electric torque on split fault; engine restart with driveline engaged; inappropriate split without E/E fault (SOTIF) | `REQ-PT-HCU-SAF-001`, `REQ-PT-HCU-SAF-002`, `REQ-PT-HCU-SAF-003` | `ATP-HCU-002`, `ATP-HCU-003` | HARA + ISO 21448:2022 SOTIF trace | **Status**: Approved |
| `SYS.2` | `SYS2-HCU-001` | Allocate 10 ms split task, 5 ms independent torque monitor, restart state machine and CAN FD E2E/SecOC to `ECU-PT-HCU` | `REQ-PT-HCU-FUN-001`, `REQ-PT-HCU-PERF-001`, `REQ-PT-HCU-IF-001` | `STP-HCU-001` | TSR allocation, timing budget, ESC precedence | **Status**: Approved |
| `SYS.2` | `SYS2-HCU-002` | Allocate restart interlocks, total-torque-zero safe state and independent fuel/ISG/MCU shut-off handshake | `REQ-PT-HCU-FUN-002`, `REQ-PT-HCU-SAF-002`, `REQ-PT-HCU-PERF-002` | `STP-HCU-002` | Fault injection on split, restart and BMS limits | **Status**: Approved |
| `SYS.2` | `SYS2-HCU-003` | Bind signed hybrid topology and mutual exclusion vs `ECU-PT-SSS`; SOME/IP advisory policy with freshness and last-valid fallback | `REQ-PT-HCU-CFG-001`..`003`, `REQ-PT-HCU-IF-004` | `STP-HCU-003` | Variant matrix and HPC outage tests | **Status**: Approved |
| `SYS.2` | `SYS2-HCU-004` | Terminate `0x29` authentication in QM diagnostics partition; SecOC on CAN FD; HSM key storage and signed A/B rollback | `REQ-PT-HCU-SEC-001`..`004` | `STP-HCU-004` | TARA, SecOC freshness, UDS access tests | **Status**: Approved |
| `HWE` | `HWE-HCU-001` | Lockstep `AURIX TC3x`, HSM, external watchdog, dual-channel 12 V/SOC sense inputs, CAN FD transceivers and crank hold-up supply | `REQ-PT-HCU-PERF-003`, `REQ-PT-HCU-ENV-001`..`004` | `STP-HCU-005` | FMEDA, EMC, LV 124/ISO 16750, crank dip | **Status**: Approved |
| `SWE.1` | `SWE1-HCU-001` | Software safety requirements: E2E checks on all split/restart inputs, driver-allowed torque envelope, restart interlocks and Dem reporting | `REQ-PT-HCU-FUN-001`, `REQ-PT-HCU-SAF-004`, `REQ-PT-HCU-DIA-004` | `ITP-HCU-001`, `UTP-HCU-001` | SSR bidirectional trace, fault injection | **Status**: Approved |
| `SWE.2` | `SWE2-HCU-001` / `ARCH-HCU-001` | Partition 5 SWCs on AUTOSAR CP R24-11: `TorqueSplit_SW`, `RestartState_SW`, `FuelCutSup_SW`, `EnergyArb_SW`, `TorqueMonitor_SW`; RTE/VFB, E2E, SecOC, WdgM, Dem/DCM | `REQ-PT-HCU-SAF-005`, `REQ-PT-HCU-IF-004`, `REQ-PT-HCU-SEC-002` | `ITP-HCU-003` | FFI, WCET budget, WdgM supervision | **Status**: Approved |
| `SWE.3` | `SWE3-HCU-001` / `MOD-HCU-001` | Module design: `SplitCalc_Run`, `RestartState_Run`, `FuelCut_Run`, `RegenAlloc_Run`, `TotalTorqueMon_Run`, `PolicyFallback_Run`, `HcuDiag_Run` | `REQ-PT-HCU-PERF-002`, `REQ-PT-HCU-DIA-003` | `UTP-HCU-002`, `UTP-HCU-003` | Control-flow, debounce, boundary values | **Status**: Approved |
| `SWE.4` | `SWE4-HCU-001` | Code-level patterns: static allocation, bounded loops, MISRA C:2025 / CERT C, dual-inverted cut words, E2E check before use, Dem reporting | `REQ-PT-HCU-SAF-004`, `REQ-PT-HCU-SEC-004` | `UTP-HCU-003` | Unit MC/DC, static analysis, compiler warnings | **Status**: Approved |

**Implements directives:** `SWE1-HCU-001` **Implements**: `SYS2-HCU-001`, `SYS2-HCU-002`; `ARCH-HCU-001` **Implements**: `SWE1-HCU-001`; `MOD-HCU-001` **Implements**: `ARCH-HCU-001`; `SWE4-HCU-001` **Implements**: `MOD-HCU-001`. **Status**: Approved *(pending OEM HARA and SOTIF sign-off)*.

```mermaid
flowchart LR
    DOM["DOM HCU 001"] --> SYS1["SYS1 HCU 001"]
    SYS1 --> HAZ["HAZ PT HCU 001"]
    HAZ --> SYS2["SYS2 HCU 001 to 004"]
    SYS2 --> HWE["HWE HCU 001"]
    SYS2 --> SWE1["SWE1 HCU 001"]
    SWE1 --> ARCH["ARCH HCU 001"]
    ARCH --> MOD["MOD HCU 001"]
    MOD --> SWE4["SWE4 HCU 001"]
    ATP["ATP HCU 001 to 003"] -. verifies .-> SYS1
    STP["STP HCU 001 to 005"] -. verifies .-> HWE
    ITP["ITP HCU 001 to 003"] -. verifies .-> ARCH
    UTP["UTP HCU 001 to 003"] -. verifies .-> SWE4
```

---

## 5. ECU Context and Software Architecture

```mermaid
flowchart TD
    DRV["Driver pedal and drive mode"] --> VCU["ECU PT VCU"]
    VCU --> HCU["ECU PT HCU ASIL D supervisor"]
    BMS["ECU PT BMS power limits"] --> HCU
    ESC["ECU CH ESC stability truncation"] --> HCU
    HCU --> ECM["ECU PT ECM or PCM"]
    HCU --> ISG["ECU PT ISG"]
    HCU --> MCU["ECU PT MCU or EAXLE"]
    TCM["ECU PT TCM or PCM gear state"] --> HCU
    SSS["ECU PT SSS mutually exclusive"] <-->|"variant authority"| HCU
    HPC["HPC CENTRAL advisory PT.EnergyPolicy"] --> HCU
    HCU --> DCM["Dem DCM UDS DoIP"]
    DCM --> TEST["Authorised workshop tester"]
```

```mermaid
flowchart LR
    subgraph APP["AUTOSAR CP R24-11 Application Layer"]
        SWC1["TorqueSplit_SW ASIL D"]
        SWC2["RestartState_SW ASIL D"]
        SWC3["FuelCutSup_SW ASIL B D"]
        SWC4["EnergyArb_SW ASIL B"]
        SWC5["TorqueMonitor_SW ASIL D"]
    end
    subgraph RTE["RTE and VFB with E2E Transformer"]
        E2E["E2E Profile 4 and 11"]
        SECOC["SecOC MAC and freshness"]
        S2S["Signal to Service advisory bridge"]
    end
    subgraph BSW["Basic Software"]
        WDGM["WdgM alive and logical"]
        DEM["Dem and DCM"]
        COM["CAN FD COM and PduR"]
        HSM["HSM secure boot and keys"]
    end
    subgraph HW["Hardware"]
        SUP["12 V and SOC sense inputs"]
        CUT["Dual inverted cut and restart inhibit"]
        WDG["External watchdog"]
    end
    SWC1 --> E2E
    SWC2 --> CUT
    SWC3 --> CUT
    SWC4 --> S2S
    SWC5 --> WDGM
    SUP --> SWC2
    E2E --> COM
    SECOC --> COM
    WDGM --> WDG
    DEM --> COM
    HSM --> SECOC
```

```mermaid
stateDiagram-v2
    [*] --> LV_BOOT
    LV_BOOT --> INIT_CHECK : secure_boot_and_hybrid_variant_ok
    LV_BOOT --> SAFE_STATE : boot_or_signature_fail
    INIT_CHECK --> READY_EV : bms_limits_and_isg_plausible
    INIT_CHECK --> SAFE_STATE : sensor_or_bus_fault
    READY_EV --> E_START : restart_interlocks_ok
    E_START --> READY_HEV : engine_fired_and_torque_blend_ok
    E_START --> SAFE_STATE : restart_timeout_or_interlock_lost
    READY_HEV --> ENGINE_ONLY : electric_derate_or_soc_low
    ENGINE_ONLY --> READY_HEV : electric_limits_recovered
    READY_HEV --> REGEN : deceleration_and_bms_charge_limit_positive
    REGEN --> READY_HEV : accelerator_demand_positive
    READY_EV --> LIMP_HOME : advisory_policy_loss_or_thermal_derate
    READY_HEV --> SAFE_STATE : split_divergence_or_bms_timeout
    ENGINE_ONLY --> SAFE_STATE : total_torque_monitor_trip
    LIMP_HOME --> SAFE_STATE : fault_escalation
    SAFE_STATE --> INIT_CHECK : fault_cleared_and_service_reset
    SAFE_STATE --> [*]
```

**Trace:** `REQ-PT-HCU-SAF-001`, `REQ-PT-HCU-SAF-002`, `REQ-PT-HCU-IF-001`, `UC-HCU-01`..`UC-HCU-06`.

---

## 6. Per-SWC Design (5 SWCs)

Each SWC specifies block architecture, decision flowchart with explicit fail-safe branch, interaction sequence, state/timing view, interface/calibration/failure/DTC contract, and `**Implements**:` / `**Status**: Approved` directives.

### 6.1 `SWC-PT-HCU-SPLIT` — `TorqueSplit_SW` — Combustion/Electric Torque Allocation

**ASIL:** D *(illustrative)* · **Responsibility:** allocate driver-allowed torque between engine, ISG and traction drive within VCU cap, BMS power limits and ESC truncation; output E2E-protected `PT_HCU_SplitReq`. · **Partition:** ASIL-D 10 ms *(illustrative)* task.

#### Block architecture

```mermaid
flowchart LR
    subgraph IN["Inputs"]
        PEDAL["Driver and VCU demand"]
        ENVELOPE["BMS and thermal limits"]
        STATE["Hybrid mode and SOC"]
    end
    subgraph OPT["Split allocation"]
        CAP["Minimum limit cap"]
        EFF["Efficiency and catalyst map"]
        ALLOC["Engine ISG MCU split"]
    end
    subgraph OUT["Outputs"]
        E2E["E2E Profile 4 protect"]
        MON["Total torque estimate"]
    end
    PEDAL --> CAP
    ENVELOPE --> CAP
    STATE --> EFF --> ALLOC
    CAP --> ALLOC --> E2E
    ALLOC --> MON
```

#### Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
    TICK["SplitCalc_Run 10 ms"] --> E2E["VCU BMS ESC and mode E2E valid"]
    E2E -->|no| SAFE["Zero engine ISG and MCU split requests"]
    E2E -->|yes| CAP["Compute minimum of VCU BMS ESC and thermal caps"]
    CAP --> SOC["SOC and 12 V envelope permits electric assist"]
    SOC -->|no| ENG["Assign demand to engine within cap"]
    SOC -->|yes| OPT["Optimise split over efficiency and catalyst map"]
    ENG --> SUM["Check sum of setpoints equals capped demand"]
    OPT --> SUM
    SUM -->|mismatch| SAFE
    SUM -->|match| PUB["Publish E2E protected PT_HCU_SplitReq"]
    SAFE --> DEM["Report P1A41 and freeze frame"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant VCU as "ECU PT VCU"
    participant BMS as "ECU PT BMS"
    participant ESC as "ECU CH ESC"
    participant SPLIT as "TorqueSplit_SW"
    participant ACT as "ECM ISG and MCU"
    VCU->>SPLIT: "Vehicle torque demand with E2E"
    BMS->>SPLIT: "Discharge and charge kW limits SOC"
    ESC->>SPLIT: "Stability torque truncation"
    alt any E2E or envelope invalid
        SPLIT->>ACT: "Zero split requests"
        SPLIT->>DEM: "P1A41 torque split divergence"
    else valid envelope
        SPLIT->>ACT: "E2E protected engine ISG and motor setpoints"
        ACT-->>SPLIT: "Actual torque and speed feedback"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> EV_ASSIST : soc_above_threshold_and_cold_catalyst
    EV_ASSIST --> BLEND : catalyst_warm_and_demand_high
    BLEND --> EV_ASSIST : soc_low_or_efficiency_optimum
    BLEND --> ENGINE_ONLY : electric_derate_or_fault
    EV_ASSIST --> SAFE : bms_or_vcu_e2e_fault
    BLEND --> SAFE : split_sum_mismatch
    ENGINE_ONLY --> SAFE : total_torque_divergence
    SAFE --> [*]
```

| Aspect | Specification |
|---|---|
| Inputs | `PT_VCU_TorqueCmd`, `PT_BMS_PowerLimits`, `CH_ESC_StabilityTorqueLimit`, SOC, catalyst temperature, hybrid mode, thermal derate flags |
| Outputs | `PT_HCU_SplitReq` (engine/ISG/MCU Nm), mode request, total expected torque for `TorqueMonitor_SW` |
| Scheduling | 10 ms *(illustrative)* ASIL-D cyclic; WCET 2 ms *(assumption)*; WdgM alive supervision 10 ms *(illustrative)* |
| Calibration | SOC assist/charge thresholds, catalyst light-off boost strategy, efficiency map weights, electric derate curves — all *(illustrative)* |
| Failure modes | Stale BMS limits, conflicting VCU/HPC policy, SOC estimator bias, split-sum rounding error, motor thermal derate mismatch |
| DTC / UDS | `P1A41` Torque split divergence *(illustrative)*, `P0A93` thermal performance, `U0100`, `U0293`; DID `0xF40D` |

**Implements:** `SWE1-HCU-001`, `REQ-PT-HCU-FUN-001`, `REQ-PT-HCU-SAF-001`. **Status**: Approved *(pending calibration sign-off)*.

### 6.2 `SWC-PT-HCU-RESTART` — `RestartState_SW` — Engine Start/Stop and E-Start Interlock

**ASIL:** D *(illustrative)* · **Responsibility:** sequence automatic stop and electric/crank restart with neutral/clutch, SOC, 12 V and speed interlocks and bounded crank abort. · **Partition:** ASIL-D 10 ms *(illustrative)* state machine.

#### Block architecture

```mermaid
flowchart LR
    subgraph COND["Interlocks"]
        GEAR["Neutral and clutch state"]
        GUARD["SOC and 12 V crank guard"]
        SPEED["Vehicle speed gate"]
    end
    subgraph SEQ["Restart sequencer"]
        STOPREQ["Stop request"]
        CRANK["ISG or starter crank"]
        FIRE["Fuel and ignition enable"]
        ABORT["Crank timeout abort"]
    end
    subgraph OUT["Outputs"]
        INH["Restart inhibit word"]
        DEM["Dem restart events"]
    end
    GEAR --> CRANK
    GUARD --> CRANK
    SPEED --> CRANK
    STOPREQ --> CRANK --> FIRE --> INH
    CRANK --> ABORT --> INH
    ABORT --> DEM
```

#### Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
    REQ["Restart or stop request"] --> VAL["Gear neutral clutch and speed E2E valid"]
    VAL -->|no| SAFE["Inhibit restart and hold fuel cut"]
    VAL -->|yes| GUARD["SOC and 12 V above crank guard"]
    GUARD -->|no| SAFE
    GUARD -->|yes| CRANK["Command ISG or starter crank with timeout"]
    CRANK --> FIRE["Engine speed above fire threshold"]
    FIRE -->|no| TIMEOUT["Crank timeout"]
    TIMEOUT --> SAFE
    FIRE -->|yes| RUN["Enable fuel ignition and blend torque"]
    RUN --> MON["Track engine speed stabilization"]
    MON -->|stall| SAFE
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant DRV as "Driver and stop start demand"
    participant REST as "RestartState_SW"
    participant TCM as "ECU PT TCM or PCM"
    participant BMS as "ECU PT BMS"
    participant ISG as "ECU PT ISG"
    participant ECM as "ECU PT ECM or PCM"
    DRV->>REST: "Restart demand"
    REST->>TCM: "Neutral or clutch disengaged status"
    REST->>BMS: "SOC and discharge limit"
    alt interlock failed or crank timeout
        REST->>ISG: "Crank torque zero"
        REST->>ECM: "Fuel cut and engine stop"
    else interlocks valid
        REST->>ISG: "E start crank torque request"
        ISG-->>REST: "Engine speed feedback"
        REST->>ECM: "Fuel and ignition enable"
        ECM-->>REST: "Indicated torque confirmed"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> ENGINE_RUNNING
    ENGINE_RUNNING --> STOPPED : stop_conditions_met
    STOPPED --> INTERLOCK_CHECK : restart_demand
    INTERLOCK_CHECK --> ABORTED : neutral_or_soc_or_12v_fail
    INTERLOCK_CHECK --> CRANKING : interlocks_ok
    CRANKING --> ABORTED : crank_timeout
    CRANKING --> FIRING : speed_above_fire_threshold
    FIRING --> ENGINE_RUNNING : indicated_torque_plausible
    FIRING --> ABORTED : stall_detected
    ABORTED --> STOPPED : abort_latched
```

| Aspect | Specification |
|---|---|
| Inputs | Stop/restart demand, neutral/clutch state, vehicle speed, SOC, 12 V supply voltage, engine speed, `ECU-PT-SSS` authority flag |
| Outputs | ISG/starter crank request, fuel/ignition enable, `RestartInhibit_Word`, `P1A42` Dem events |
| Scheduling | 10 ms *(illustrative)* ASIL-D state machine; abort within 100 ms *(illustrative)*; WCET 1 ms *(assumption)* |
| Calibration | Stop speed/accessory thresholds, crank guard SOC and 12 V floor, crank timeout, fire threshold, post-start stabilization timer — all *(illustrative)* |
| Failure modes | Crank stall, starter relay welded, SOC underestimate, neutral switch stuck, correlated 12 V dip, SSS/HCU command collision |
| DTC / UDS | `P1A42` Hybrid restart abort *(illustrative)*, `P0A93` thermal derate, `U0100`, `U0293`; RID `0x0306` e-start test in `SERVICE` only |

**Implements:** `SWE1-HCU-001`, `REQ-PT-HCU-FUN-002`, `REQ-PT-HCU-SAF-002`. **Status**: Approved *(pending calibration sign-off)*.

### 6.3 `SWC-PT-HCU-FUELCUT` — `FuelCutSup_SW` — Fuel-Cut and Engine-Stop Supervision

**ASIL:** D for safety cut, ASIL-B for economy stop *(illustrative decomposition)* · **Responsibility:** issue and verify fuel/ignition cut on overrun, EV-only mode or ASIL-D fault; supervise engine stop completion and crash/rollover cut requests. · **Partition:** ASIL-D 5 ms *(illustrative)* task.

#### Block architecture

```mermaid
flowchart LR
    subgraph TRIG["Cut triggers"]
        OVERRUN["Overrun and EV mode"]
        SAFETY["ASIL D safe state"]
        CRASH["Crash and rollover input"]
    end
    subgraph SUP["Cut supervision"]
        ARB["Cut priority arbiter"]
        DUAL["Dual inverted cut words"]
        RDBK["Fuel and ignition read-back"]
    end
    subgraph OUT["Outputs"]
        ENGINE["ECU PT ECM or PCM"]
        DEM["Dem cut events"]
    end
    OVERRUN --> ARB
    SAFETY --> ARB
    CRASH --> ARB
    ARB --> DUAL --> ENGINE
    ENGINE --> RDBK --> ARB
    ARB --> DEM
```

#### Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
    TICK["FuelCut_Run 5 ms"] --> PRIO["Resolve cut request priority"]
    PRIO -->|safety or crash| HARD["Assert dual inverted hard cut"]
    PRIO -->|economy| SOFT["Assert economy fuel cut"]
    PRIO -->|none| ENABLE["Enable fuel and ignition"]
    HARD --> RDBK["Read-back confirms injectors disabled"]
    RDBK -->|no| SAFE["Escalate to engine stop and torque zero"]
    SOFT --> VERIFY["Engine torque decays to zero"]
    VERIFY -->|no| SAFE
    ENABLE --> DONE["Fuel enable valid"]
    SAFE --> DEM["Report cut verification DTC"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant SUP as "FuelCutSup_SW"
    participant ECM as "ECU PT ECM or PCM"
    participant CRASH as "ECU CH CRASH or ECU SY SAFE"
    participant MON as "TorqueMonitor_SW"
    participant DEM as "Dem and DCM"
    CRASH->>SUP: "Hard fuel cut request"
    SUP->>ECM: "Dual inverted fuel and ignition cut"
    ECM-->>SUP: "Injector enable read-back and indicated torque"
    alt cut read-back mismatch
        SUP->>MON: "Escalate to total torque zero"
        SUP->>DEM: "Log cut path fault"
    else cut verified
        SUP->>ECM: "Engine stop request after deceleration"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> FUEL_ON
    FUEL_ON --> ECONOMY_CUT : overrun_or_ev_mode
    ECONOMY_CUT --> FUEL_ON : driver_demand_positive
    FUEL_ON --> HARD_CUT : safety_or_crash_request
    ECONOMY_CUT --> HARD_CUT : fault_escalation
    HARD_CUT --> ENGINE_STOPPED : speed_zero_and_cut_verified
    HARD_CUT --> FUEL_ON : service_reset_and_diagnostics_ok
    ENGINE_STOPPED --> FUEL_ON : restart_authorized
```

| Aspect | Specification |
|---|---|
| Inputs | Overrun/EV state, ASIL-D safe-state flag, crash/rollover hard-cut request, injector enable read-back, engine speed/torque |
| Outputs | Dual-inverted fuel/ignition cut words, economy cut request, engine stop request, cut-verification Dem events |
| Scheduling | 5 ms *(illustrative)* ASIL-D cyclic; WCET 0.8 ms *(assumption)* |
| Calibration | Economy cut resume hysteresis, hard-cut verification debounce, post-cut engine stop delay — all *(illustrative)* |
| Failure modes | Stuck injector enable, ECM cut acknowledgement stale, crash signal false positive, engine stop while driveline engaged |
| DTC / UDS | `P1A43` Fuel cut verification fault *(illustrative)*, `P0300` misfire follow-on, `U0100`; freeze frame with cut word and engine speed |

**Implements:** `SWE1-HCU-001`, `REQ-PT-HCU-FUN-003`, `REQ-PT-HCU-SAF-005`. **Status**: Approved *(pending calibration sign-off)*.

### 6.4 `SWC-PT-HCU-ARB` — `EnergyArb_SW` — Regen, Thermal and Advisory Policy Arbitration

**ASIL:** B with ASIL-D regen-cap forwarding to `TorqueSplit_SW` *(illustrative decomposition)* · **Responsibility:** allocate regen within BMS charge/ESC limits, arbitrate thermal derate from `ECU-PT-TMS`/`HPC-CENTRAL` advisory, and provide last-valid-policy fallback. · **Partition:** ASIL-B/QM partition with MPU separation from ASIL-D core.

#### Block architecture

```mermaid
flowchart LR
    subgraph SRC["Policy sources"]
        BMS["BMS charge limit"]
        ESC["ESC stability margin"]
        TMS["Thermal derate"]
        HPC["HPC SOME/IP policy"]
    end
    subgraph ARB["Arbitration"]
        FRESH["Advisory freshness check"]
        FALL["Last valid local policy"]
        REGEN["Regen cap solver"]
    end
    subgraph OUT["Outputs"]
        E2E["E2E protected regen cap"]
        BLEND["Friction blend demand to D2"]
    end
    BMS --> REGEN
    ESC --> REGEN
    TMS --> REGEN
    HPC --> FRESH --> REGEN
    FRESH -->|timeout| FALL --> REGEN
    REGEN --> E2E
    REGEN --> BLEND
```

#### Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
    TICK["RegenAlloc_Run 10 ms"] --> FRESH["BMS and ESC inputs E2E valid"]
    FRESH -->|no| SAFE["Regen cap zero and friction only"]
    FRESH -->|yes| HPCCHK["HPC advisory policy fresh"]
    HPCCHK -->|no| FALLBACK["Hold last valid local policy and emit advisory timeout DTC"]
    HPCCHK -->|yes| USEPOL["Apply admissible advisory weight"]
    FALLBACK --> CAP["Cap regen by BMS charge and ESC stability"]
    USEPOL --> CAP
    CAP --> THERM["Thermal derate active"]
    THERM -->|yes| REDUCE["Reduce regen and request friction blend"]
    THERM -->|no| PUB["Publish regen cap and friction blend demand"]
    SAFE --> DEM["Log U0100 or U0293"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant BMS as "ECU PT BMS"
    participant ESC as "ECU CH ESC"
    participant HPC as "HPC CENTRAL"
    participant ARB as "EnergyArb_SW"
    participant SPLIT as "TorqueSplit_SW"
    BMS->>ARB: "Charge power limit and SOC with E2E"
    ESC->>ARB: "Stability margin with E2E"
    HPC->>ARB: "PT.EnergyPolicy SOME/IP advisory"
    alt BMS or ESC stale
        ARB->>SPLIT: "Regen cap zero friction only"
    else advisory timeout
        ARB->>ARB: "Hold last valid local policy"
        ARB->>SPLIT: "Bounded regen cap"
    else all fresh
        ARB->>SPLIT: "Regen cap and friction blend demand"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> NORMAL
    NORMAL --> ADVISORY_FALLBACK : hpc_policy_timeout
    ADVISORY_FALLBACK --> NORMAL : hpc_policy_resumed
    NORMAL --> THERMAL_DERATE : battery_or_motor_thermal_cap
    THERMAL_DERATE --> NORMAL : thermal_recovered
    NORMAL --> REGEN_INHIBIT : bms_charge_limit_zero_or_esc_intervention
    THERMAL_DERATE --> REGEN_INHIBIT : charge_limit_zero
    REGEN_INHIBIT --> NORMAL : conditions_recovered
```

| Aspect | Specification |
|---|---|
| Inputs | `PT_BMS_PowerLimits`, ESC stability margin, `ECU-PT-TMS` thermal setpoints, HPC `PT.EnergyPolicy`, vehicle speed |
| Outputs | Regen torque cap to `TorqueSplit_SW`, friction-blend demand to D2, advisory timeout Dem events |
| Scheduling | 10 ms *(illustrative)* ASIL-B/QM cyclic; advisory freshness timer 50 ms *(illustrative)*; WCET 1.5 ms *(assumption)* |
| Calibration | Regen low-speed taper, low-temperature charge derate, advisory fallback aging time, friction-blend ramp — all *(illustrative)* |
| Failure modes | HPC outage, BMS charge limit staleness, ESC low-adhesion intervention, coolant overtemperature, policy oscillation |
| DTC / UDS | `U0100`, `U0293`, `P0A93` thermal performance, `B1A02` advisory policy timeout *(illustrative)*; DID `0xF40D` |

**Implements:** `SWE1-HCU-001`, `REQ-PT-HCU-FUN-004`, `REQ-PT-HCU-IF-004`. **Status**: Approved *(pending calibration sign-off)*.

### 6.5 `SWC-PT-HCU-MON` — `TorqueMonitor_SW` — Independent Total Torque and SOTIF Monitor

**ASIL:** D *(illustrative)* · **Responsibility:** independently verify that commanded and delivered total driveline torque stay within the driver-allowed envelope, including intended-functionality (SOTIF) mismatches; command safe state without relying on `TorqueSplit_SW`. · **Partition:** ASIL-D independent 5 ms *(illustrative)* monitor core.

#### Block architecture

```mermaid
flowchart LR
    subgraph MEAS["Independent path"]
        PED["Dual pedal channels"]
        ACTTQ["Engine ISG MCU actual torque"]
        VEH["Vehicle speed and accel"]
    end
    subgraph CHK["Monitors"]
        DIV["Pedal divergence check"]
        ENV["Driver allowed envelope"]
        SUM["Total torque sum check"]
    end
    subgraph SAFE["Safe reaction"]
        ZERO["Total torque zero and fuel cut"]
        DEM["Dem and freeze frame"]
    end
    PED --> DIV --> ENV
    ACTTQ --> SUM
    VEH --> ENV
    ENV --> SUM
    DIV --> ZERO
    SUM --> ZERO
    ZERO --> DEM
```

#### Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
    TICK["TotalTorqueMon_Run 5 ms"] --> E2E["All E2E and SecOC statuses valid"]
    E2E -->|no| SAFE["Total torque zero and fuel cut"]
    E2E -->|yes| PEDCHK["Dual pedal divergence below limit"]
    PEDCHK -->|no| SAFE
    PEDCHK -->|yes| ENVL["Actual total torque within driver allowed envelope"]
    ENVL -->|no| SAFE
    ENVL -->|yes| ADH["Low adhesion and SOTIF torque margin respected"]
    ADH -->|no| DERATE["Cap torque to stability margin"]
    ADH -->|yes| OK["Service WdgM logical supervision"]
    DERATE --> DEM["Log SOTIF limit event"]
    SAFE --> DEM
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant PED as "Dual pedal sensors"
    participant ACT as "ECM ISG and MCU"
    participant MON as "TorqueMonitor_SW"
    participant VCU as "ECU PT VCU"
    participant DEM as "Dem and DCM"
    PED->>MON: "Independent dual pedal channels"
    ACT->>MON: "Actual engine ISG motor torque"
    alt divergence or envelope violation
        MON->>ACT: "Total torque zero and fuel cut"
        MON->>VCU: "Propulsion unavailable"
        MON->>DEM: "P1A41 or P2138 with freeze frame"
    else within envelope
        MON->>MON: "Update WdgM logical supervision"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> MONITOR
    MONITOR --> SOTIF_CAP : adhesion_or_soc_margin_reduced
    SOTIF_CAP --> MONITOR : margin_recovered
    MONITOR --> SAFE_STATE : pedal_divergence_or_torque_excess
    SOTIF_CAP --> SAFE_STATE : cap_not_honoured
    SAFE_STATE --> [*]
```

| Aspect | Specification |
|---|---|
| Inputs | Independent dual pedal channels, actual engine/ISG/MCU torque, vehicle speed/acceleration, adhesion estimate, E2E status |
| Outputs | Independent total-torque-zero request, fuel/ignition cut escalation, `PropulsionUnavailable_Flag`, Dem freeze frame |
| Scheduling | 5 ms *(illustrative)* ASIL-D cyclic; 60 ms FTTI *(illustrative)* reaction budget; WCET 1.2 ms *(assumption)* |
| Calibration | Pedal divergence *(illustrative 5 percent / 20 ms)*, driver-allowed torque envelope, adhesion margin, SOTIF cap hysteresis |
| Failure modes | Correlated pedal fault, torque reporting bias, low-adhesion false positive, actuator lag beyond FTTI |
| DTC / UDS | `P1A41` Torque split divergence *(illustrative)*, `P2138` Pedal correlation *(illustrative)*, `P0606`, `U0100`; freeze frame with all three torque contributions |

**Implements:** `SWE1-HCU-001`, `REQ-PT-HCU-SAF-001`, `REQ-PT-HCU-SAF-003`. **Status**: Approved *(pending HARA and SOTIF sign-off)*.

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC | Condition | Detection SWC | Safe state | UDS service / DID / RID |
|---|---|---|---|---|
| `P1A41` | Total torque or split divergence beyond driver-allowed envelope *(illustrative)* | `TorqueSplit_SW`, `TorqueMonitor_SW` | Total torque zero, fuel cut, propulsion unavailable | `0x19`, freeze frame |
| `P1A42` | Hybrid restart abort or crank timeout *(illustrative)* | `RestartState_SW` | ISG/starter torque zero, engine stop, start inhibited | `0x19`, RID `0x0306` in `SERVICE` |
| `P1A43` | Fuel-cut read-back mismatch *(illustrative)* | `FuelCutSup_SW` | Hard cut escalation, torque zero | `0x19`, `0x22` |
| `P0A93` | Thermal derate performance insufficient | `EnergyArb_SW`, `TorqueSplit_SW` | Battery-first power cap, regen reduction | `0x19`, `0x22` |
| `P2138` | Dual pedal position correlation *(illustrative)* | `TorqueMonitor_SW` | Torque zero, inhibit start | `0x19`, freeze frame |
| `U0100` | Lost communication with `ECU-PT-VCU` / `ECM` | `TorqueSplit_SW`, `FuelCutSup_SW` | Hold last valid local cap then torque zero on timeout | `0x19`, `0x14` |
| `U0293` | Lost communication with `ECU-PT-BMS` | `EnergyArb_SW`, `TorqueSplit_SW` | Discharge/regen cap zero, propulsion unavailable | `0x19` |
| `B1A02` | HPC advisory policy freshness timeout *(illustrative)* | `EnergyArb_SW` | Last valid local policy, no propulsion loss | `0x19`, security/audit log |

---

## Reality Cross-Check

- **HVIL / active-discharge handoff failure point (`VLP-016`):** `ECU-PT-HCU` splits combustion and electric torque only while `ECU-PT-HV-JB` / `ECU-PT-BMS` report HVIL closed and active discharge confirmed; HVIL open, contactor weld, pyrofuse firing or active-discharge failure shall force electric split torque to zero, request engine-only limp where permitted, and inhibit `READY_HEV` restart. The hard-wired crash/HV-inhibit path from `ECU-CH-SRS` / `ECU-CH-CRASH` to `ECU-PT-HV-JB` bypasses HCU software and survives 12 V eFuse loss (`P0-5` in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md)).
- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **E2E profile payload budget (`G-09` alignment):** per [AUTOSAR E2E Protocol Specification](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), Profile 4 carries a **12-byte header** (16-bit length, 16-bit counter, 32-bit CRC `0xF4ACFB13`, 32-bit explicit Data ID), so a 64-byte CAN FD PDU leaves at most 52 bytes of user data before SecOC MAC/freshness and never fits an 8-byte Classic CAN or LIN frame; Profile 11 carries **2 bytes** (8-bit CRC-8-SAE J1850 plus 4-bit counter and 4-bit Data ID nibble in NIBBLE/BOTH mode), leaving 6 user bytes in an 8-byte frame; Profile 5 carries **3 bytes** (16-bit CRC `0x1021`, 8-bit counter, implicit 16-bit Data ID), leaving 5 user bytes in an 8-byte frame. Profile selection by PDU length is therefore mandatory; E2E is detection-only and requires consumer-side `MaxDeltaCounter` and timeout supervision (`VLP-012`).
1. **Supervisory controllers issue setpoints; local controllers enforce their own limits.** [Hybrid truck control system development](https://grizzle.robotics.umich.edu/files/03TB-451.pdf) documents supervisory powertrain controllers sending setpoints at each sampling time to local subsystem controllers that enforce their own constraints. `TorqueSplit_SW` therefore issues setpoints rather than directly actuating injectors or inverter gates, and each local ECU (`ECM`/`PCM`, `ISG`, `MCU`) retains its own safety monitors.
2. **Three-level monitoring and ASIL decomposition are established hybrid safety patterns.** Public [P2 hybrid e-motor drive functional safety work](https://doi.org/10.4271/2015-01-0261) applies ASIL decomposition between main functionality and monitoring, adopting a three-level monitoring 1oo1D architecture with torque monitoring as the functional-level example; [SAE 2012-01-0032](https://doi.org/10.4271/2012-01-0032) and [SAE 2025-01-8579](https://doi.org/10.4271/2025-01-8579) describe torque-monitoring and driver-allowable-torque design for hybrid/electric powertrains. `TorqueMonitor_SW` follows this pattern, with FTTI still OEM-specific.
3. **FTTI values differ by an order of magnitude across public examples.** [AURIX TC3xx functional safety documentation](https://documentation.infineon.com/aurixtc3xx/docs/owq1745576218449) cites FTTI <= 60 ms for unwanted propelled-wheel torque, while [traction-inverter safety analysis](https://www.ti.com/lit/an/sdaa370/sdaa370.pdf) gives an example 750 ms SG1 FTTI and [inverter safety concept](https://my.avnet.com/wcm/connect/92417d33-6cd6-430b-a1f1-ed57de62c17a/nxp-whitepaper-High-VoltageInverterSafetySystemConceptforISO26262.pdf?MOD=AJPERES) gives 200 ms FSR examples. HCU's illustrative 60 ms budget is therefore a *design placeholder* requiring reconciliation with `ECU-PT-VCU`, `ECU-PT-MCU` and `ECU-PT-BMS` in the OEM HARA and worst-case timing analysis (web-evidence item 1 and G-10).
4. **ISO 21448:2022 covers intended-functionality hazards.** [ISO 21448:2022](https://www.iso.org/standard/81748.html) addresses hazards arising from intended functionality without E/E malfunction; low-adhesion or low-SOC split decisions are therefore analysed under `REQ-PT-HCU-SAF-003` and `ATP-HCU-003` separately from ISO 26262 fault assumptions.
5. **AUTOSAR powertrain interfaces are CP; SOME/IP is supervisory.** [AUTOSAR FO TR Features](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_TR_Features.pdf) classifies Powertrain as a Classic Platform feature and [AP Communication Management requirements](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_RS_CommunicationManagement.pdf) require SOME/IP, SOME/IP-SD and E2E as independent layers. `REQ-PT-HCU-IF-004` and `REQ-PT-HCU-IF-003` enforce that no SOME/IP message closes the torque or restart loop (web-evidence G-11/G-15).
6. **UDS `0x27` vs `0x29` distinction.** [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) keeps `0x27` SecurityAccess (§9.4) and `0x29` Authentication (§9.6, APCE/ACR) as separate services; `REQ-PT-HCU-SEC-003` maps them accordingly.
7. **Contradictions and open calibration ledger.** The catalogue lists `ECU-PT-HCU` as `USER-04` / `EDGE-LOCAL` / `AURIX TC3x` / `ASIL-D` / `EDGE`, consistent with `G1`/`G4`, but does not allocate: (a) the mutual-exclusion authority contract with standalone `ECU-PT-SSS` and `ECU-PT-VCU`; (b) crash/rollover hard-cut interface to `ECU-CH-CRASH`/`ECU-SY-SAFE`; (c) an adhesion estimator source for SOTIF split limits; (d) OBD/MIL ownership split in hybrid variants. Open calibration items requiring signed OEM data: hybrid topology (P0/P2/P3/power-split), SOC assist/charge thresholds, pedal divergence and driver-allowed torque envelope, 60 ms vs 200/750 ms FTTI reconciliation, crank guard SOC/12 V floors and timeout, regen low-speed/low-temperature taper, advisory fallback timer and standby/quiescent target — all *(illustrative)* before production `**Status**: Approved` sign-off.

---

## References

All sources accessed **2026-12-26**:

1. ISO 26262-3:2018, Road vehicles — Functional safety — Part 3: Concept phase — https://www.iso.org/standard/68385.html (accessed 2026-12-26)
2. ISO 26262-9:2018, ASIL-oriented and safety-oriented analyses — https://www.iso.org/standard/68391.html (accessed 2026-12-26)
3. ISO 21448:2022, Road vehicles — Safety of the intended functionality (SOTIF) — https://www.iso.org/standard/81748.html (accessed 2026-12-26)
4. ISO 14229-1:2026, Unified diagnostic services (UDS) — Part 1: Application layer — https://www.iso.org/standard/87962.html (accessed 2026-12-26)
5. ISO/SAE 21434:2021, Road vehicles — Cybersecurity engineering — https://www.iso.org/standard/70918.html (accessed 2026-12-26)
6. AUTOSAR CP R24-11, Explanation of Application Interfaces of the Powertrain Engine Domain — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf (accessed 2026-12-26)
7. AUTOSAR FO R24-11, Technical Report on AUTOSAR Features — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_TR_Features.pdf (accessed 2026-12-26)
8. AUTOSAR AP R24-11, Requirements on Communication Management — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_RS_CommunicationManagement.pdf (accessed 2026-12-26)
9. AUTOSAR CP R24-11, Specification of Secure Onboard Communication — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
10. SAE 2015-01-0261, Functional Safety Development of E-motor Drive System for PHEV — https://doi.org/10.4271/2015-01-0261 (accessed 2026-12-26)
11. SAE 2012-01-0032, Functional Safety for Hybrid and Electric Vehicles — https://doi.org/10.4271/2012-01-0032 (accessed 2026-12-26)
12. SAE 2025-01-8579, Research on Torque Management Safety Monitoring Control for Hybrid Vehicles — https://doi.org/10.4271/2025-01-8579 (accessed 2026-12-26)
13. University of Michigan, Control System Development for an Advanced-Technology Medium-Duty Hybrid Electric Truck — https://grizzle.robotics.umich.edu/files/03TB-451.pdf (accessed 2026-12-26)
14. Infineon, AN0001 AURIX TC3xx functional safety in a nutshell — https://documentation.infineon.com/aurixtc3xx/docs/owq1745576218449 (accessed 2026-12-26)
15. Texas Instruments, Towards Functional Safety in Traction Inverters (sdaa370) — https://www.ti.com/lit/an/sdaa370/sdaa370.pdf (accessed 2026-12-26)
16. NXP, High-Voltage Safety Concept for Inverter System whitepaper — https://my.avnet.com/wcm/connect/92417d33-6cd6-430b-a1f1-ed57de62c17a/nxp-whitepaper-High-VoltageInverterSafetySystemConceptforISO26262.pdf?MOD=AJPERES (accessed 2026-12-26)
17. UNECE, UN R156 software updates and SUMS — https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf (accessed 2026-12-26)

