# ECU-PT-TCM ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-tcm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-tcm.md).

# ECU-PT-TCM — Transmission Control Module Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-PT-TCM` · **Canonical name:** Transmission Control Module · **Domain:** `D1 — Powertrain & Propulsion` · **Layer:** `01d` living engineering handbook
**Baseline:** [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) row `USER-02` — `EDGE-LOCAL` / `AURIX TC3x` / `CAN FD, AUTOSAR CP` / `ASIL-D` / `EDGE`
**Parent derivation:** [01-powertrain-propulsion.md](../domains/01-powertrain-propulsion.md) · [web-evidence/01-powertrain-propulsion.md](../web-evidence/01-powertrain-propulsion.md) · [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md)
**Diagram standard:** [ADR-005-mermaid-and-sysml-v2-diagram-standard.md](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) (`flowchart`, `sequenceDiagram`, `stateDiagram-v2`, quoted ASCII labels)
**Date / evidence access:** 2026-12-26 · **Gate status:** `**Status**: Approved` for `DOM`..`SWE.4` chains subject to OEM HARA and transmission-supplier calibration sign-off *(assumption)*

---

## 1. ECU Working Concept, Placement and Envelope

`ECU-PT-TCM` is the `EDGE-LOCAL` ASIL-D *(illustrative pending OEM HARA)* controller of the automatic or dual-clutch transmission. It acquires input-shaft, turbine/output-shaft and intermediate-shaft speeds, selector position and automatic transmission fluid (ATF) temperature and pressure; computes shift schedule, clutch fill pressure and solenoid currents; and negotiates temporary engine-torque intervention with `ECU-PT-ECM` or merged `ECU-PT-PCM` over CAN FD using AUTOSAR powertrain fast/slow torque interfaces. An independent supervisory path checks gear-ratio plausibility and clutch tie-up and commands the safe state of both clutches open (neutral) plus torque-zero request when a safety goal is violated.

**Working concept in one paragraph.** After authenticated boot and signed variant binding, `ECU-PT-TCM` verifies speed-sensor plausibility, pressure-sensor offset and solenoid current read-back. In `READY`, a 10 ms *(illustrative)* shift task evaluates the shift map and requests torque intervention from `ECU-PT-ECM`/`ECU-PT-PCM`; a 2 ms *(illustrative)* clutch-pressure task closes the hydraulic current loop with fill-time adaptation; an independent 5 ms *(illustrative)* gear-supervision task compares measured ratio against the commanded gear and detects simultaneous closure of both clutches (tie-up). On any ratio implausibility, unintended creep torque, tie-up or hydraulic loss, the hardware/inverter-style dual-inverted solenoid enable is driven low, neutral is commanded, and a torque-zero request plus optional fixed-gear limp home is issued. Diagnostics and OBD MIL request (`P0700`) are forwarded to the homologated emissions controller per UN R154 Annex C5 *(source-quoted regulatory ownership)*.

### 1.1 Placement gate G1–G5 decision

| Gate | Criterion ([architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md), applied in [D1 domain](../domains/01-powertrain-propulsion.md)) | Assessment for `ECU-PT-TCM` | Placement consequence |
|---|---|---|---|
| `G1` | Hard real-time / ASIL-D loop with sub-20 ms FTTI *(illustrative)* or unintended propulsion consequence | **Triggered.** Clutch tie-up and unintended creep torque can produce uncontrolled vehicle motion; pressure and ratio supervision must not depend on zone scheduling | Retain on `EDGE-LOCAL` `AURIX TC3x` with external watchdog, dual-inverted solenoid enable and direct speed-sensor inputs |
| `G2` | Regional I/O with 50–300 ms tolerance *(illustrative)*, QM/ASIL-B | **Not triggered** for core shift/pressure loops; applies to auxiliary cooler valve or park-lock I/O delegated to `ZCU-FR` | No migration of TCM core to `ZCU-FR` |
| `G3` | Cross-domain optimisation needing vehicle-wide state | **Partially triggered** for predictive shift and route-based thermal policy only | `HPC-CENTRAL` may advise shift points over SOME/IP advisory channel; TCM retains final ratio and clutch authority |
| `G4` | Shared / split logic with supervisor | **Triggered.** Torque intervention is split with `ECU-PT-ECM`/`ECU-PT-PCM`; stability truncation from `ECU-CH-ESC` has priority | CAN FD E2E-protected handshake; no Ethernet in the shift/torque-intervention loop |
| `G5` | Certified algorithm or supplier IP reuse requiring stable MCU and toolchain | **Triggered.** Mechatronic transmission control software is certified on a fixed CP toolchain across gearbox derivatives | Keep on stable AUTOSAR CP R24-11 `EDGE-LOCAL` platform; isolate OBD/diagnostic tasks by MPU partition |

### 1.2 Host, SoC class, stack and envelopes

| Attribute | Baseline / derivation | Notes |
|---|---|---|
| Host | `EDGE-LOCAL`, transmission-mounted or oil-immersed mechatronic TCU assembly *(production packaging; see §8)* | Combines TCU electronics, hydraulic control unit and speed sensors in one housing [production TCU packaging](https://www.bosch-mobility.com/en/solutions/control-units/transmission-control-unit/) and [8HP mechatronic integration](https://www.zf.com/products/en/cars/stories/8hpgen4.html), accessed 2026-12-26 |
| SoC class | `AURIX TC3x` 32-bit lockstep automotive MCU + HSM *(illustrative selection from catalogue)* | Lockstep core + external watchdog for ASIL-D; HSM for secure boot, SecOC and signed calibration |
| Stack | AUTOSAR Classic Platform R24-11, CAN FD PT-CAN with E2E Profile 4/11 and SecOC, UDS on DoCAN/DoIP, CP `EXP_AIPowertrain` fast/slow torque objects ([AUTOSAR_CP_EXP_AIPowertrain.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf), [AUTOSAR_FO_PRS_E2EProtocol.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26) | AUTOSAR explicitly does **not** standardise the internal powertrain torque-arbitration behaviour; TCM implements OEM-specific arbitration |
| Power / thermal envelope | 9–16 V functional LV range *(illustrative)*; 8–16 W steady, 25 W peak including solenoid drivers *(assumption)*; ATF -40..+150 deg C, electronics -40..+105 deg C board class *(illustrative)* | Oil-immersed iTCU variants quote up to 145 deg C *(source-quoted product data)*; cold-crank dip hold-up on `PWR-LV-CRITICAL` per `REQ-PT-TCM-ENV-003` |
| Memory / CPU budget | 2–4 MB Flash, 256–512 KB RAM *(assumption)*; ASIL-D task set <= 60 percent CPU load at 10 ms *(assumption)* | Static allocation only; no dynamic memory in ASIL-D partition; 10–30 percent headroom for signed A/B calibration |
| Safety target | ASIL-D for unintended clutch engagement / tie-up goals *(illustrative pending OEM HARA)*; ASIL-B / QM for thermal derate and workshop routines *(illustrative)* | ASIL is a property of a safety goal, not of the product; published DCT clutch tie-up HARA example rates ASIL-C with 300 ms process safety time *(source-quoted)* |

### 1.3 Variant applicability

Variants follow [01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md) and D1 allocation:

| Variant | `ECU-PT-TCM` configuration *(assumption)* | Active SWC set and calibration |
|---|---|---|
| `VAR-CEV-001` (Compact EV) | Not fitted (single-speed reducer); TCM functions disabled by signed variant configuration | No active TCM SWCs; `ECU-PT-VCU` and `ECU-PT-EAXLE` own ratio supervision where a 2/3-speed eAxle is optioned |
| `VAR-PSUV-001` (Premium SUV) | 8-speed automatic or dual-clutch mechatronic TCU with torque-converter lock-up and PHEV torque-intervention handshake | All 4 SWCs active; adaptive clutch fill, creep supervision, `TrsmTqCluMaxFastReqforShiftIntv` interface, MACsec-protected HPC advisory channel |
| `VAR-CVAN-001` (Commercial van) | Heavy-duty automatic / automated manual transmission with fleet thermal and service diagnostics, UN R154 / UN R83 OBD compliance | All 4 SWCs active; extended ATF thermal-derate table, conservative shift hysteresis, MIL request via `P0700` to homologated `ECU-PT-ECM`/`ECU-PT-PCM` |

**Trace:** `REQ-PT-CFG-003`, `REQ-PT-CFG-004`, `REQ-PT-DIA-004`, `UC-PT-05`, `UC-PT-10`, `UC-PT-12`.

---

## 2. Use-Case Catalogue (`UC-TCM-01..06`)

| Use case | Actor | Trigger | Precondition | Postcondition | Safe state | Trace |
|---|---|---|---|---|---|---|
| `UC-TCM-01` Upshift / downshift with torque intervention | Driver, `ECU-PT-ECM`/`ECU-PT-PCM`, `ECU-PT-VCU` | Shift-map threshold or manual selector request | `READY`, input/output speed and ATF pressure plausible, E2E counters aligned | Gear engaged, clutch slip inside calibrated envelope *(illustrative)*, engine torque restored after shift | Clutches open to neutral, torque-zero request, fixed-gear limp | `UC-PT-05`; `REQ-PT-TCM-FUN-001`, `REQ-PT-TCM-IF-001` |
| `UC-TCM-02` Launch creep and clutch fill adaptation | Driver, brake pedal, `ECU-CH-ESC` | Creep active at low speed | Selector D/R, brake status fresh, ATF temperature inside fill window | Clutch fill pressure adapted; creep torque bounded below safety threshold *(illustrative)* | Clutch open, creep inhibited, `P0741` | `UC-PT-05`; `REQ-PT-TCM-SAF-002` |
| `UC-TCM-03` Clutch tie-up and gear-ratio implausibility containment | `GearSuperv_SW`, hydraulic pressure sensors | Both clutches commanded or measured engaged, or ratio outside gear band | Vehicle speed above calibrated threshold *(illustrative)* | Independent dual-inverted enable low; neutral; `P0730`/`P1A31` with freeze frame | Both clutches open, torque zero, propulsion unavailable | `UC-PT-05`; `REQ-PT-TCM-SAF-001`, `REQ-PT-TCM-PERF-003` |
| `UC-TCM-04` ATF overtemperature and clutch thermal protection | `ThermProt_SW`, `ECU-PT-TMS` | ATF temperature or clutch slip-energy integral above threshold *(illustrative)* | ATF sensor plausible; coolant circuit feedback available | Shift map restricted, torque cap issued, coolant demand to `ECU-PT-TMS` | Fixed gear / neutral, `P0711`/`P1A32`, limp home | `UC-PT-05`, `UC-PT-08`; `REQ-PT-TCM-ENV-001` |
| `UC-TCM-05` Workshop diagnostics, solenoid sweep and signed calibration | Authorised tester, OTA backend | UDS `0x10 0x03` or signed update package | Wheels immobilised, engine stopped, `0x27`/`0x29` access passed | DID/RID readout, solenoid adaptation, A/B activation with anti-rollback | Roll back to last known-good calibration; inhibit drive | `UC-PT-12`; `REQ-PT-TCM-DIA-003`, `REQ-PT-TCM-SEC-004` |
| `UC-TCM-06` CAN FD/SecOC loss and ESC priority arbitration | `ECU-NW-FW`, `ECU-CH-ESC` | E2E/SecOC freshness failure or bus-off | HSM keys provisioned; freshness counters synchronised | Fail-silent rejection of stale torque messages; ESC truncation honoured | Fixed gear / neutral, `U0100`/`U0121`, security DTC | `UC-PT-13`; `REQ-PT-TCM-SEC-002`, `REQ-PT-TCM-IF-003` |

---

## 3. Mandatory Requirement Types (8 Groups, 30 Rows)

All numeric thresholds without a cited standard clause are *(illustrative)* or *(assumption)*. Every row traces to canonical D1 IDs in [01-powertrain-propulsion.md](../domains/01-powertrain-propulsion.md).

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-TCM-FUN-001` | `SWE.1` | `ECU-PT-TCM` shall compute target gear from selector, vehicle speed, pedal demand and shift map, and request torque intervention from `ECU-PT-ECM`/`ECU-PT-PCM` per AUTOSAR fast/slow path semantics | Coordinated shift avoids clutch slip and driveline shock | ASIL-D *(illustrative)* / P0 | `REQ-PT-FUN-007`; `ECU-PT-TCM`; `ECU-PT-ECM`; `ECU-PT-PCM` | `UTP-TCM-001`, `ITP-TCM-001` | `UC-TCM-01` |
| `REQ-PT-TCM-FUN-002` | `SWE.1` | `ECU-PT-TCM` shall regulate clutch pressure by closed-loop solenoid current control with fill-time adaptation over ATF temperature and ageing | Maintains repeatable shift time and creep torque | ASIL-D *(illustrative)* / P0 | `REQ-PT-FUN-007`; `ECU-PT-TCM` | `UTP-TCM-002`, `ITP-TCM-001` | `UC-TCM-01`, `UC-TCM-02` |
| `REQ-PT-TCM-FUN-003` | `SYS.2` | `ECU-PT-TCM` shall supervise actual gear ratio from input/output speed sensors against commanded gear and inhibit engagement on implausibility | Prevents wrong-gear or simultaneous-clutch torque path | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-001`; `ECU-PT-TCM` | `ITP-TCM-002`, `STP-TCM-002` | `UC-TCM-03` |
| `REQ-PT-TCM-FUN-004` | `SWE.1` | `ECU-PT-TCM` shall detect solenoid open/short, pressure-sensor offset and speed-sensor drop-out and report standardised DTCs with freeze frame | Field diagnosability and OBD compliance | ASIL-B *(illustrative)* / P1 | `REQ-PT-DIA-004`; `ECU-PT-TCM`; `ECU-SY-DCM` | `ITP-TCM-003`, `UTP-TCM-003` | `UC-TCM-05` |

### 3.2 Performance / timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-TCM-PERF-001` | `SYS.2` | Shift decision and torque-intervention request shall execute every 10 ms *(illustrative)* with maximum jitter 1 ms *(illustrative)* | Bounds staleness of engine-torque intervention during shift | ASIL-D *(illustrative)* / P0 | `REQ-PT-PERF-002`; `ECU-PT-TCM`; `ECU-PT-ECM` | `STP-TCM-001`, `ITP-TCM-001` | `UC-TCM-01` |
| `REQ-PT-TCM-PERF-002` | `HWE` / `SWE.3` | Clutch-pressure current loop shall execute every 2 ms *(illustrative)* with solenoid-current read-back within 1 ms *(illustrative)* | Hydraulic fill dynamics require fast inner loop | ASIL-D *(illustrative)* / P0 | `REQ-PT-PERF-006`; `ECU-PT-TCM` | `ITP-TCM-001`, `UTP-TCM-002` | `UC-TCM-01`, `UC-TCM-02` |
| `REQ-PT-TCM-PERF-003` | `SYS.2` | Clutch tie-up or ratio implausibility shall reach both-clutches-open safe state within 100 ms FTTI *(illustrative)*; FTTI shall be reconciled with published 300 ms DCT process-safety-time example | Bounds unintended driveline torque or blocking | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-001`; `ECU-PT-TCM` | `STP-TCM-002`, `ATP-TCM-002` | `UC-TCM-03` |
| `REQ-PT-TCM-PERF-004` | `SYS.2` | `PT_TCM_GearActual` shall cycle at 10 ms *(illustrative)* with 20 ms *(illustrative)* message-age timeout before torque-intervention withdrawal | Prevents actuation on obsolete gear state | ASIL-D *(illustrative)* / P1 | `REQ-PT-IF-001`; `ECU-PT-TCM`; `ECU-PT-VCU` | `ITP-TCM-002` | `UC-TCM-06` |

### 3.3 Safety requirements (ISO 26262 ASIL / FTTI / safe state)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-TCM-SAF-001` | `SYS.1` | Safety Goal `SG-PT-TCM-001`: the transmission shall not block the output shaft by simultaneous engagement of two clutches or produce unintended drive torque above driver demand | ISO 26262-3 HARA for DCT clutch tie-up and unintended creep; ASIL is goal-derived *(published ASIL-C / 300 ms example)* | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-001`; `ECU-PT-TCM`; `ECU-PT-ECM` | `ATP-TCM-002`, `STP-TCM-002` | `UC-TCM-03` |
| `REQ-PT-TCM-SAF-002` | `SYS.2` | TSR `TSR-PT-TCM-01`: creep torque shall be bounded by comparing engine torque contribution, input speed and vehicle speed; excess creep torque within FTTI shall command neutral and torque zero | Prevents low-speed unintended acceleration during creep | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-001`; `ECU-PT-TCM`; `ECU-CH-ESC` | `STP-TCM-002`, `ITP-TCM-002` | `UC-TCM-02`, `UC-TCM-03` |
| `REQ-PT-TCM-SAF-003` | `SWE.1` | SSR `SSR-PT-TCM-01`: every safety-related signal (`PT_TCM_GearActual`, `PT_TCM_ClutchPress`, `TrsmTqCluMaxFastReqforShiftIntv`, `ZCU_Heartbeat`) shall pass E2E CRC, live counter and timeout validation before use | AUTOSAR E2E Library alone is insufficient without profile and network analysis | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-005`; `ECU-PT-TCM` | `UTP-TCM-004`, `ITP-TCM-002` | `UC-TCM-01`, `UC-TCM-06` |
| `REQ-PT-TCM-SAF-004` | `SWE.3` / `SWE.4` | Solenoid safety enables shall use dual-inverted storage with independent read-back and WdgM alive/logical supervision in ASIL-D runnables | Detects stuck-at and single-point faults in clutch actuation path | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-006`; `ECU-PT-TCM` | `UTP-TCM-004`, `ITP-TCM-003` | `UC-TCM-02`, `UC-TCM-03` |
| `REQ-PT-TCM-SAF-005` | `SYS.1` | On any ASIL-D TCM fault the defined safe state shall be both clutches open, engine torque intervention to zero, propulsion-unavailable flag to `ECU-PT-VCU` and ESC friction-brake handover | Matches D1 safe state and preserves brake-system arbitration | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-008`; `ECU-PT-TCM`; `ECU-PT-VCU` | `ATP-TCM-002`, `STP-TCM-002` | `UC-TCM-03` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156 / SecOC)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-TCM-SEC-001` | `SYS.2` | TCM shall perform authenticated secure boot with HSM-stored keys and reject unsigned shift maps, clutch fill tables or OTA images | UN R156 SUMS and ISO/SAE 21434 supply-chain integrity | SEC P0 | `REQ-PT-SEC-001`; `ECU-PT-TCM` | `STP-TCM-004`, `ITP-TCM-003` | `UC-TCM-05` |
| `REQ-PT-TCM-SEC-002` | `SWE.2` | Safety-related CAN FD frames shall carry SecOC MAC and freshness; E2E CRC shall be distinct from the CAN FD link CRC | Prevents spoofed gear or torque-intervention frames | SEC P0 | `REQ-PT-SEC-002`; `ECU-PT-TCM`; `ECU-PT-ECM` | `ITP-TCM-003` | `UC-TCM-06` |
| `REQ-PT-TCM-SEC-003` | `SWE.1` | Diagnostic write (`0x2E`) and routine (`0x31`) services shall require `0x27` SecurityAccess; where PKI-equipped, `0x29` Authentication (APCE/ACR) per ISO 14229-1:2026 shall be used with security-event logging | Distinguishes `0x27` seed-and-key from `0x29` certificate/challenge authentication | SEC P0 | `REQ-PT-SEC-003`; `ECU-PT-TCM` | `ITP-TCM-003`, `UTP-TCM-003` | `UC-TCM-05` |
| `REQ-PT-TCM-SEC-004` | `SYS.2` | Calibration shall not be flashable in `READY`; failed signature or A/B activation shall roll back to last known-good slot with anti-rollback counter | UN R156 safe state and rollback | SEC P0 | `REQ-PT-SEC-005`; `ECU-PT-TCM` | `STP-TCM-004`, `ITP-TCM-003` | `UC-TCM-05` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-TCM-DIA-001` | `SWE.1` | TCM shall implement UDS `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x3E` over DoIP via `ECU-NW-DIAG` or CAN FD for legacy benches per [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), accessed 2026-12-26 | Standard workshop and end-of-line access | QM / P0 | `REQ-PT-DIA-001`; `ECU-PT-TCM` | `ITP-TCM-003` | `UC-TCM-05` |
| `REQ-PT-TCM-DIA-002` | `SWE.1` | TCM shall expose DID `0xF190` VIN, `0xF195` ECU serial, `0xF18C` boot SW ID and `0xF40C` actual gear, ATF temperature and clutch pressure *(illustrative DID allocation)* | Traceable calibration and workshop readout | QM / P1 | `REQ-PT-DIA-002`; `ECU-PT-TCM` | `ITP-TCM-003` | `UC-TCM-05` |
| `REQ-PT-TCM-DIA-003` | `SWE.1` | RoutineIdentifier `0x0304` solenoid sweep and clutch adaptation shall execute only in `SERVICE` with wheels immobilised and engine stopped *(illustrative RID allocation)* | Prevents diagnostic actuation of live driveline | ASIL-D interlock / P0 | `REQ-PT-DIA-003`; `ECU-PT-TCM` | `ITP-TCM-003`, `STP-TCM-002` | `UC-TCM-05` |
| `REQ-PT-TCM-DIA-004` | `SYS.2` | DTCs `P0700`, `P0730`, `P0741`, `P0750`, `P0711`, `P0299` follow-on, `U0100`, `U0121` and `P1A31` shall store freeze frame with input/output speed, ATF temperature, gear and E2E counter state | UN R154 / UN R83 OBD and safety-case evidence; `P0700` is a MIL request pointer whose root cause resides in TCM | QM / ASIL-D *(illustrative)* / P0 | `REQ-PT-DIA-004`, `REQ-PT-DIA-005`; `ECU-PT-TCM`; `ECU-PT-ECM` | `ATP-TCM-003`, `ITP-TCM-003` | `UC-TCM-03`, `UC-TCM-05` |

### 3.6 Configuration / variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-TCM-CFG-001` | `DOM` / `SYS.1` | `VAR-CVAN-001` shall activate TCM shift/clutch SWCs with UN R83/R154 OBD calibration; `VAR-CEV-001` shall disable TCM by signed variant data | Variant-specific propulsion topology | ASIL-D *(illustrative)* / P0 | `REQ-PT-CFG-003`; `ECU-PT-TCM` | `ATP-TCM-003`, `STP-TCM-003` | `UC-TCM-01` |
| `REQ-PT-TCM-CFG-002` | `SYS.2` | Signed configuration data shall bind gear-count, clutch topology, solenoid current map and final-drive ratio at secure boot | Prevents cross-gearbox calibration mixture | ASIL-D *(illustrative)* / P0 | `REQ-PT-CFG-006`; `ECU-PT-TCM` | `STP-TCM-003`, `ITP-TCM-003` | `UC-TCM-01`, `UC-TCM-05` |
| `REQ-PT-TCM-CFG-003` | `SYS.2` | When merged `ECU-PT-PCM` is selected per `REQ-PT-CFG-004`, standalone `ECU-PT-TCM` shall be disabled by variant binding; both shall never own clutch/torque authority concurrently | Eliminates duplicate torque and clutch authority | ASIL-D *(illustrative)* / P0 | `REQ-PT-CFG-004`; `ECU-PT-TCM`; `ECU-PT-PCM` | `STP-TCM-003`, `ITP-TCM-003` | `UC-TCM-01`, `UC-TCM-05` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-TCM-IF-001` | `SWE.2` | `PT_TCM_GearActual` and `PT_TCM_ClutchPress` shall carry gear state, input/output speed in rpm, clutch pressure in bar and torque-intervention request, little-endian, E2E Profile 4 on CAN FD with CRC, live counter and Data ID *(illustrative layout)* | Deterministic shared interpretation and corruption detection | ASIL-D *(illustrative)* / P0 | `REQ-PT-IF-001`; `ECU-PT-TCM`; `ECU-PT-ECM`; `ECU-PT-VCU` | `ITP-TCM-001`, `UTP-TCM-004` | `UC-TCM-01` |
| `REQ-PT-TCM-IF-002` | `SWE.2` | Input/output/turbine speed sensors and ATF pressure/temperature shall be acquired as dual-channel or plausibility-paired signals with range and rate-of-change checks | Primary gear-ratio and hydraulic state inputs | ASIL-D *(illustrative)* / P0 | `REQ-PT-IF-004`; `ECU-PT-TCM` | `ITP-TCM-002`, `UTP-TCM-001` | `UC-TCM-03` |
| `REQ-PT-TCM-IF-003` | `SWE.2` | Fast torque intervention (`TrsmTqCluMaxFastReqforShiftIntv`) and ESC priority truncation (`EscTqCluPtMaxFast`) shall use AUTOSAR powertrain AI semantics over CAN FD; ESC truncation shall take precedence over shift requests | Stability authority overrides comfort shifting | ASIL-D *(illustrative)* / P0 | `REQ-PT-IF-003`; `ECU-PT-TCM`; `ECU-CH-ESC` | `STP-TCM-001`, `ITP-TCM-002` | `UC-TCM-01`, `UC-TCM-06` |
| `REQ-PT-TCM-IF-004` | `SYS.2` | Advisory shift-point services from `HPC-CENTRAL` shall use SOME/IP with freshness counters and no write path to clutch solenoid enables | FFI between central policy and ASIL-D mechatronic loop | ASIL-D / QM *(illustrative)* / P1 | `REQ-PT-IF-006`; `ECU-PT-TCM`; `HPC-CENTRAL` | `ITP-TCM-003` | `UC-TCM-01` |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-TCM-ENV-001` | `HWE` | Oil-immersed or transmission-mounted TCM electronics shall withstand 105 deg C ambient class and ATF immersion up to 150 deg C *(illustrative)* with sealed connector rating >= IP6K9K *(assumption)* | Transmission thermal soak and fluid exposure | ASIL-D *(illustrative)* / P1 | `REQ-PT-ENV-001`; `ECU-PT-TCM` | `STP-TCM-005`, `ATP-TCM-003` | `UC-TCM-04` |
| `REQ-PT-TCM-ENV-002` | `HWE` | TCM shall satisfy UN R10 EMC immunity/emissions and ISO 7637-2 / ISO 16750-2 electrical transients including load-dump and reverse polarity *(standard scope; levels per OEM)* | Ignition and solenoid switching EMI environment | QM / P0 | `REQ-PT-ENV-002`; `ECU-PT-TCM` | `STP-TCM-005` | `UC-TCM-01`, `UC-TCM-06` |
| `REQ-PT-TCM-ENV-003` | `HWE` | TCM control electronics shall remain operational during `PWR-LV-CRITICAL` cold-crank dip with hold-up capacitance and auxiliary shedding | No unintended clutch engagement or solenoid chatter during crank | ASIL-D *(illustrative)* / P0 | `REQ-PT-ENV-005`; `ECU-PT-TCM` | `STP-TCM-005`, `ITP-TCM-002` | `UC-TCM-02` |
| `REQ-PT-TCM-ENV-004` | `HWE` | TCM shall meet LV 124 electrical environmental classes and quiescent-current budget aligned with production SBC standby class *(60–140 microamp source-quoted example)* | Fleet parked-energy and component robustness | QM / P2 | `REQ-PT-ENV-003`, `REQ-PT-ENV-004`; `ECU-PT-TCM` | `STP-TCM-005` | `UC-TCM-05` |

---

## 4. V-Model Chain (`DOM` → `SWE.4`) with Paired `ATP` / `STP` / `ITP` / `UTP`

Status gates follow [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) (`REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP`, `**Status**: Approved`, `**Implements**:` directives); local toolchain paths remain plain code only.

| Level | Artifact / ID | Requirement or design statement | Traced REQ IDs | Paired test artifact | Verification focus | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-TCM-001` | Automatic and dual-clutch transmissions shall prevent unintended drive torque, clutch tie-up and excessive creep while preserving UN R154 / UN R83 OBD conformance | `REQ-PT-TCM-SAF-001`, `REQ-PT-TCM-DIA-004` | `ATP-TCM-003` | Regulatory and domain-goal completeness | **Status**: Approved |
| `SYS.1` | `SYS1-TCM-001` | Item definition and safety goals `SG-PT-TCM-001` (tie-up / unintended torque) and `SG-PT-TCM-002` (unintended creep) with FTTI and safe state | `REQ-PT-TCM-SAF-001`, `REQ-PT-TCM-SAF-005` | `ATP-TCM-002` | HARA coverage (S/E/C), FTTI, safe state | **Status**: Approved |
| `HAZ` | `HAZ-PT-TCM-001` | Hazard: both clutches engaged above calibrated vehicle speed causes driveline lock or unintended acceleration; example public DCT HARA rates ASIL-C / 300 ms process safety time *(source-quoted)* | `REQ-PT-TCM-SAF-001`, `REQ-PT-TCM-PERF-003` | `ATP-TCM-002` | Hazard-to-goal trace and FTTI reconciliation | **Status**: Approved |
| `SYS.2` | `SYS2-TCM-001` | Allocate 10 ms shift task, 2 ms clutch-pressure loop, independent 5 ms ratio/clutch tie-up supervisor and CAN FD E2E/SecOC to `ECU-PT-TCM` | `REQ-PT-TCM-FUN-001`, `REQ-PT-TCM-PERF-001`, `REQ-PT-TCM-IF-001` | `STP-TCM-001` | TSR allocation, timing budget, ESC precedence | **Status**: Approved |
| `SYS.2` | `SYS2-TCM-002` | Allocate dual-inverted solenoid safety enable, neutral safe state and torque-zero handshake with `ECU-PT-ECM`/`ECU-PT-PCM` and `ECU-PT-VCU` | `REQ-PT-TCM-SAF-002`, `REQ-PT-TCM-SAF-004`, `REQ-PT-TCM-PERF-003` | `STP-TCM-002` | Fault injection on ratio, pressure and solenoid drivers | **Status**: Approved |
| `SYS.2` | `SYS2-TCM-003` | Bind signed gear-count, clutch topology and solenoid map at boot; inhibit `READY` on mismatch with `ECU-PT-PCM` variant | `REQ-PT-TCM-CFG-001`..`003` | `STP-TCM-003` | Variant matrix and configuration-signature tests | **Status**: Approved |
| `SYS.2` | `SYS2-TCM-004` | Terminate UDS `0x29` authentication in isolated diagnostics partition; SecOC on CAN FD; HSM key storage and signed A/B rollback | `REQ-PT-TCM-SEC-001`..`004` | `STP-TCM-004` | TARA, SecOC freshness, UDS access tests | **Status**: Approved |
| `HWE` | `HWE-TCM-001` | Dual-channel solenoid drivers with current read-back, VRS/Hall speed inputs, ATF pressure/temperature AFE, lockstep MCU, external watchdog and crank hold-up supply | `REQ-PT-TCM-PERF-002`, `REQ-PT-TCM-IF-002`, `REQ-PT-TCM-ENV-001`..`004` | `STP-TCM-005` | FMEDA, EMC, thermal immersion, load-dump | **Status**: Approved |
| `SWE.1` | `SWE1-TCM-001` | Software safety requirements: E2E CRC/counter/timeout checks, creep-torque monitor, tie-up detector, dual-inverted enable and Dem reporting | `REQ-PT-TCM-FUN-003`, `REQ-PT-TCM-SAF-003`, `REQ-PT-TCM-DIA-004` | `ITP-TCM-001`, `UTP-TCM-001` | SSR bidirectional trace, E2E fault injection | **Status**: Approved |
| `SWE.2` | `SWE2-TCM-001` / `ARCH-TCM-001` | Partition 4 SWCs on AUTOSAR CP R24-11: `ShiftCtl_SW`, `ClutchPress_SW`, `GearSuperv_SW`, `ThermProt_SW`; RTE/VFB, E2E Transformer, SecOC, WdgM, Dem/DCM | `REQ-PT-TCM-SAF-004`, `REQ-PT-TCM-SEC-002`, `REQ-PT-TCM-IF-004` | `ITP-TCM-003` | FFI, WCET budget, WdgM supervision | **Status**: Approved |
| `SWE.3` | `SWE3-TCM-001` / `MOD-TCM-001` | Module design: `ShiftDecide_Run`, `ClutchPress_Run`, `RatioCheck_Run`, `CreepMon_Run`, `ThermalDerate_Run`, `TcmDiag_Run` with state machines and error codes | `REQ-PT-TCM-FUN-002`, `REQ-PT-TCM-PERF-003`, `REQ-PT-TCM-DIA-003` | `UTP-TCM-002`, `UTP-TCM-003` | Control-flow, debounce, boundary values | **Status**: Approved |
| `SWE.4` | `SWE4-TCM-001` | Code-level patterns: static allocation, bounded loops, MISRA C:2025 / CERT C, dual-inverted enable words, E2E check before use, Dem reporting, no dynamic memory in ASIL-D | `REQ-PT-TCM-SAF-003`, `REQ-PT-TCM-SAF-004` | `UTP-TCM-004` | Unit MC/DC, static analysis, compiler warnings | **Status**: Approved |

**Implements directives:** `SWE1-TCM-001` **Implements**: `SYS2-TCM-001`, `SYS2-TCM-002`; `ARCH-TCM-001` **Implements**: `SWE1-TCM-001`; `MOD-TCM-001` **Implements**: `ARCH-TCM-001`; `SWE4-TCM-001` **Implements**: `MOD-TCM-001`. **Status**: Approved *(pending OEM HARA and supplier calibration sign-off)*.

**Bidirectional closure:** `ATP` verifies `DOM`/`SYS.1`/`HAZ` intent against regulation and HARA; `STP` verifies `SYS.2`/`HWE` allocation and hardware mechanisms; `ITP` verifies `SWE.1`/`SWE.2` integration, E2E, SecOC and UDS; `UTP` verifies `SWE.3`/`SWE.4` runnables and defensive code.

```mermaid
flowchart LR
    DOM["DOM TCM 001"] --> SYS1["SYS1 TCM 001"]
    SYS1 --> HAZ["HAZ PT TCM 001"]
    HAZ --> SYS2["SYS2 TCM 001 to 004"]
    SYS2 --> HWE["HWE TCM 001"]
    SYS2 --> SWE1["SWE1 TCM 001"]
    SWE1 --> ARCH["ARCH TCM 001"]
    ARCH --> MOD["MOD TCM 001"]
    MOD --> SWE4["SWE4 TCM 001"]
    ATP["ATP TCM 001 to 003"] -. verifies .-> SYS1
    STP["STP TCM 001 to 005"] -. verifies .-> HWE
    ITP["ITP TCM 001 to 003"] -. verifies .-> ARCH
    UTP["UTP TCM 001 to 004"] -. verifies .-> SWE4
```

---

## 5. ECU Context and Software Architecture

```mermaid
flowchart TD
    DRV["Driver selector and pedal"] --> VCU["ECU PT VCU"]
    VCU --> TCM["ECU PT TCM ASIL D"]
    ECM["ECU PT ECM or PCM"] <-->|"torque intervention"| TCM
    ESC["ECU CH ESC"] -->|"stability truncation"| TCM
    TCM --> SOL["Hydraulic solenoid block and clutches"]
    SOL --> WHEEL["Driveline and wheels"]
    SENS["Input output turbine speed and ATF sensors"] --> TCM
    TMS["ECU PT TMS"] <-->|"ATF cooling demand"| TCM
    HPC["HPC CENTRAL advisory shift policy"] --> TCM
    TCM --> DCM["Dem DCM UDS DoIP"]
    DCM --> TEST["Authorised workshop tester"]
```

```mermaid
flowchart LR
    subgraph APP["AUTOSAR CP R24-11 Application Layer"]
        SWC1["ShiftCtl_SW ASIL D"]
        SWC2["ClutchPress_SW ASIL D"]
        SWC3["GearSuperv_SW ASIL D"]
        SWC4["ThermProt_SW ASIL B QM"]
    end
    subgraph RTE["RTE and VFB with E2E Transformer"]
        E2E["E2E Profile 4 and 11"]
        SECOC["SecOC MAC and freshness"]
    end
    subgraph BSW["Basic Software"]
        WDGM["WdgM alive and logical"]
        DEM["Dem and DCM"]
        COM["CAN FD COM and PduR"]
        HSM["HSM secure boot and keys"]
    end
    subgraph HW["Hardware"]
        VRS["VRS and Hall speed inputs"]
        ATF["ATF pressure and temp AFE"]
        DRV["Dual solenoid driver and read-back"]
        WDG["External watchdog"]
    end
    SWC1 --> E2E
    SWC2 --> DRV
    SWC3 --> DRV
    SWC3 --> WDGM
    SWC4 --> DEM
    VRS --> SWC3
    ATF --> SWC2
    E2E --> COM
    SECOC --> COM
    WDGM --> WDG
    DEM --> COM
    HSM --> SECOC
```

```mermaid
stateDiagram-v2
    [*] --> LV_BOOT
    LV_BOOT --> INIT_CHECK : secure_boot_and_variant_ok
    LV_BOOT --> SAFE_STATE : boot_or_signature_fail
    INIT_CHECK --> READY : sensors_and_pressure_plausible
    INIT_CHECK --> SAFE_STATE : sensor_or_solenoid_fault
    READY --> SHIFT_ACTIVE : shift_request_and_torque_intervention
    READY --> CREEP : creep_request_and_brake_release
    SHIFT_ACTIVE --> READY : gear_engaged_and_torque_restored
    CREEP --> READY : creep_exit
    READY --> LIMP_HOME : thermal_or_noncritical_hydraulic_fault
    SHIFT_ACTIVE --> SAFE_STATE : tie_up_or_ratio_implausible
    CREEP --> SAFE_STATE : creep_torque_exceeded
    READY --> SAFE_STATE : asil_d_fault_or_bus_loss
    LIMP_HOME --> SAFE_STATE : fault_escalation
    SAFE_STATE --> INIT_CHECK : fault_cleared_and_service_reset
    SAFE_STATE --> [*]
```

**Trace:** `REQ-PT-TCM-SAF-001`, `REQ-PT-TCM-SAF-005`, `REQ-PT-TCM-IF-001`, `UC-TCM-01`..`UC-TCM-06`.

---

## 6. Per-SWC Design (4 SWCs)

Each SWC specifies block architecture, decision flowchart with explicit fail-safe branch, sequence diagram, state/timing view, interface/scheduling/calibration/failure-mode/DTC contract, and `**Implements**:` / `**Status**: Approved` directives.

### 6.1 `SWC-PT-TCM-SHIFT` — `ShiftCtl_SW` — Shift Scheduling and Torque Intervention

**ASIL:** D *(illustrative)* · **Responsibility:** compute target gear, negotiate fast/slow torque intervention with `ECU-PT-ECM`/`ECU-PT-PCM`, command shift phases and solenoid targets to `ClutchPress_SW`. · **Partition:** AUTOSAR CP ASIL-D core, 10 ms *(illustrative)* task.

#### Block architecture

```mermaid
flowchart LR
    subgraph IN["Inputs"]
        MAP["Shift map and selector"]
        SPEED["Vehicle and shaft speed"]
        ESCIN["ESC torque truncation"]
    end
    subgraph CTL["Shift control"]
        TARG["Target gear selection"]
        PHASE["Shift phase state machine"]
        REQ["Torque intervention request"]
    end
    subgraph OUT["Outputs"]
        E2E["E2E Profile 4 protect"]
        PRESS["Clutch pressure setpoint"]
        DEM["Dem shift events"]
    end
    MAP --> TARG
    SPEED --> TARG
    ESCIN --> PHASE
    TARG --> PHASE
    PHASE --> REQ --> E2E
    PHASE --> PRESS
    TARG --> DEM
```

#### Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
    START["ShiftCtl_Run 10 ms"] --> VAL["Selector and speed E2E and range valid"]
    VAL -->|no| SAFE["Cancel shift and neutral safe state"]
    VAL -->|yes| ESCCHK["ESC truncation permits shift"]
    ESCCHK -->|no| HOLD["Hold current gear and honour ESC limit"]
    ESCCHK -->|yes| MAPCHK["Target gear inside ratio and speed envelope"]
    MAPCHK -->|no| SAFE
    MAPCHK -->|yes| REQ["Request torque intervention and shift phase"]
    REQ --> ACK["ECM torque acknowledgement fresh"]
    ACK -->|no| ABORT["Abort shift and restore torque"]
    ACK -->|yes| PRESS["Command clutch pressure setpoint"]
    ABORT --> DEM["Report DTC and freeze frame"]
    SAFE --> DEM
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant DRV as "Driver selector"
    participant SHIFT as "ShiftCtl_SW"
    participant ECM as "ECU PT ECM or PCM"
    participant PRESS as "ClutchPress_SW"
    participant ESC as "ECU CH ESC"
    DRV->>SHIFT: "Selector and pedal demand"
    SHIFT->>ESC: "Read stability torque truncation"
    alt ESC truncation active
        ESC->>SHIFT: "EscTqCluPtMaxFast limit"
        SHIFT->>PRESS: "Hold current gear and inhibit shift"
    else shift permitted
        SHIFT->>ECM: "TrsmTqCluMaxFastReqforShiftIntv with E2E"
        ECM-->>SHIFT: "Torque intervention acknowledgement"
        SHIFT->>PRESS: "Off-going and on-coming pressure setpoints"
        PRESS-->>SHIFT: "Clutch slip and pressure feedback"
        SHIFT->>ECM: "Restore engine torque after shift"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> PREPARE : shift_threshold_reached
    PREPARE --> TORQUE_PHASE : ecm_acknowledgement_ok
    PREPARE --> IDLE : ecm_acknowledgement_timeout
    TORQUE_PHASE --> INERTIA_PHASE : offgoing_clutch_released
    INERTIA_PHASE --> ENGAGE_PHASE : speed_synchronised
    ENGAGE_PHASE --> IDLE : oncoming_clutch_locked
    IDLE --> SAFE : ratio_or_esc_fault
    TORQUE_PHASE --> SAFE : torque_ack_lost
    ENGAGE_PHASE --> SAFE : tie_up_detected
    SAFE --> [*]
```

| Aspect | Specification |
|---|---|
| Inputs | Selector position (dual channel), vehicle speed, input/output/turbine speed, pedal demand, `EscTqCluPtMaxFast`, `PT_VCU_TorqueCmd`, ATF temperature |
| Outputs | `PT_TCM_GearActual`, target gear, `TrsmTqCluMaxFastReqforShiftIntv`, shift-phase state, `ClutchPress_Setpoint` |
| Scheduling | 10 ms *(illustrative)* ASIL-D cyclic; WCET 2.5 ms *(assumption)*; WdgM alive supervision 10 ms *(illustrative)* |
| Calibration | Shift up/down speed hysteresis *(illustrative)*, torque-intervention timeout *(illustrative)*, shift-phase timers *(illustrative)*, kickdown map — bound to signed variant dataset `REQ-PT-TCM-CFG-002` |
| Failure modes | Selector divergence, speed-sensor drop-out, stale ESC truncation, ECM torque-ack timeout, excessive shift time, stuck shift solenoid |
| DTC / UDS | `P0700` MIL request pointer, `P0730` Incorrect Gear Ratio, `P0750` Shift Solenoid A, `U0100`, `U0121`; services `0x10`, `0x19`, `0x22`, `0x27`, `0x29`; DID `0xF40C` |

**Implements:** `SWE1-TCM-001`, `REQ-PT-TCM-FUN-001`, `REQ-PT-TCM-IF-003`. **Status**: Approved *(pending calibration sign-off)*.

### 6.2 `SWC-PT-TCM-CLUTCH` — `ClutchPress_SW` — Clutch Pressure and Solenoid Current Control

**ASIL:** D *(illustrative)* · **Responsibility:** regulate feed-forward plus feedback clutch pressure via proportional solenoid current, adapt fill time over ATF temperature and ageing, verify solenoid current read-back and pressure plausibility. · **Partition:** AUTOSAR CP ASIL-D core, 2 ms *(illustrative)* task.

#### Block architecture

```mermaid
flowchart LR
    subgraph SENS["Hydraulic sensing"]
        PSENS["Clutch pressure sensor"]
        CUR["Solenoid current read-back"]
        ATF["ATF temperature"]
    end
    subgraph LOOP["Inner control"]
        FILL["Fill time adaptation"]
        PI["Pressure PI controller"]
        INV["Current to pressure map"]
    end
    subgraph SAFE["Enable path"]
        DUAL["Dual inverted solenoid enable"]
        RDBK["Independent read-back"]
    end
    PSENS --> PI
    ATF --> FILL --> PI
    PI --> INV --> DUAL --> RDBK
    CUR --> PI
    RDBK --> FAULT["Fail-safe open clutch"]
```

#### Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
    TICK["ClutchPress_Run 2 ms"] --> EN["Dual enable words inverted and read-back match"]
    EN -->|no| SAFE["Disable both solenoid enables and neutral"]
    EN -->|yes| SENS["Pressure and current within calibrated bounds"]
    SENS -->|no| SAFE
    SENS -->|yes| TRACK["Measured pressure tracks setpoint within band"]
    TRACK -->|no| ADAPT["Update fill adaptation and cap slip energy"]
    TRACK -->|yes| CMD["Apply solenoid current with slew limiting"]
    ADAPT --> DEM["Report hydraulic DTC if persistent"]
    SAFE --> DEM
    CMD --> DONE["Return pressure status"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant SHIFT as "ShiftCtl_SW"
    participant PRESS as "ClutchPress_SW"
    participant DRV as "Solenoid driver hardware"
    participant SENS as "Pressure and current sensors"
    participant DEM as "Dem and DCM"
    SHIFT->>PRESS: "On-coming and off-going pressure setpoints"
    PRESS->>SENS: "Read clutch pressure ATF temp and solenoid current"
    alt enable mismatch or pressure implausible
        PRESS->>DRV: "Dual inverted enables low"
        PRESS->>SHIFT: "Clutch open and shift abort"
        PRESS->>DEM: "P0750 or hydraulic DTC and freeze frame"
    else pressure tracking valid
        PRESS->>DRV: "Peak-and-hold solenoid current command"
        DRV-->>PRESS: "Current read-back"
        SENS-->>PRESS: "Clutch pressure feedback"
        PRESS-->>SHIFT: "Slip and pressure status"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> OPEN
    OPEN --> FILL : shift_phase_requested
    FILL --> SLIP_CTRL : fill_pressure_reached
    SLIP_CTRL --> LOCKED : slip_below_threshold
    LOCKED --> OPEN : shift_complete_or_neutral
    FILL --> SAFE : enable_mismatch_or_sensor_fault
    SLIP_CTRL --> SAFE : pressure_divergence_persistent
    LOCKED --> SAFE : solenoid_stuck_detected
    SAFE --> [*]
```

| Aspect | Specification |
|---|---|
| Inputs | Pressure setpoint from `ShiftCtl_SW`, clutch pressure sensor, solenoid current read-back, ATF temperature, dual-channel enable request |
| Outputs | Solenoid peak-and-hold current command, `Enable_A`/`Enable_B`, `PT_TCM_ClutchPress`, fill-adaptation state, hydraulic DTC events |
| Scheduling | 2 ms *(illustrative)* ASIL-D cyclic; WCET 1 ms *(assumption)*; current read-back within 1 ms *(illustrative)* |
| Calibration | Fill pressure vs ATF temperature, fill adaptation gain, slip-energy limit, pressure tolerance band, solenoid offset trim — all *(illustrative)* |
| Failure modes | Solenoid open or short, spool valve sticking, pressure-sensor drift, ATF aeration, low pump pressure, dual-enable stuck-at |
| DTC / UDS | `P0741` Torque Converter Clutch Performance, `P0750` Shift Solenoid A, `P0755` Shift Solenoid B *(illustrative)*, `P1A32` Clutch pressure implausible *(illustrative)*; RID `0x0304` solenoid sweep in `SERVICE` only |

**Implements:** `SWE1-TCM-001`, `REQ-PT-TCM-FUN-002`, `REQ-PT-TCM-SAF-004`. **Status**: Approved *(pending calibration sign-off)*.

### 6.3 `SWC-PT-TCM-SUPERV` — `GearSuperv_SW` — Independent Gear Ratio, Creep and Tie-Up Monitor

**ASIL:** D *(illustrative)* · **Responsibility:** independently verify gear ratio, detect simultaneous clutch engagement (tie-up) and excessive creep torque, and arbitrate the neutral/torque-zero safe state without relying on `ShiftCtl_SW` or `ClutchPress_SW` outputs. · **Partition:** AUTOSAR CP ASIL-D independent partition and watchdog-supervised core.

#### Block architecture

```mermaid
flowchart LR
    subgraph SENS["Independent sensor path"]
        INSPD["Input speed"]
        OUTSPD["Output speed"]
        VSPD["Vehicle speed"]
        ENG["Engine torque estimate"]
    end
    subgraph MON["Safety monitors"]
        RATIO["Gear ratio plausibility"]
        TIE["Dual clutch tie-up detector"]
        CREEP["Creep torque bound check"]
        ARB["Safe state arbiter"]
    end
    subgraph ACT["Safe action"]
        DIS["Dual solenoid disable"]
        TZ["Torque zero request"]
        DEM["Dem and freeze frame"]
    end
    INSPD --> RATIO
    OUTSPD --> RATIO
    INSPD --> CREEP
    ENG --> CREEP
    VSPD --> CREEP
    RATIO --> ARB
    TIE --> ARB
    CREEP --> ARB
    ARB --> DIS
    ARB --> TZ
    ARB --> DEM
```

#### Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
    TICK["RatioCheck_Run 5 ms"] --> E2E["Speed and torque signals E2E valid"]
    E2E -->|no| SAFE["Safe state neutral and torque zero"]
    E2E -->|yes| RATIO["Measured ratio matches plausible gear band"]
    RATIO -->|no| SAFE
    RATIO -->|yes| TIE["Both clutch pressures above tie-up threshold"]
    TIE -->|yes| SAFE
    TIE -->|no| CREEP["Creep torque below calibrated bound"]
    CREEP -->|no| SAFE
    CREEP -->|yes| WDGM["Service WdgM logical supervision"]
    SAFE --> DEM["Report P0730 or P1A31 and freeze frame"]
    WDGM --> DONE["Monitor pass"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant SENS as "Speed and pressure sensors"
    participant SUP as "GearSuperv_SW"
    participant PRESS as "ClutchPress_SW"
    participant ECM as "ECU PT ECM or PCM"
    participant VCU as "ECU PT VCU"
    participant DEM as "Dem and DCM"
    SENS->>SUP: "Input output vehicle speed and clutch pressure"
    alt tie-up or ratio implausibility
        SUP->>PRESS: "Override dual solenoid enable low"
        SUP->>ECM: "Immediate torque zero request"
        SUP->>VCU: "Propulsion unavailable flag"
        SUP->>DEM: "P0730 or P1A31 with freeze frame"
    else monitored values plausible
        SUP->>SUP: "Update ratio tie-up and creep monitors"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> MONITOR
    MONITOR --> TIE_UP_SUSPECT : both_clutch_pressures_high
    TIE_UP_SUSPECT --> SAFE_STATE : confirmed_within_debounce
    MONITOR --> RATIO_FAULT : ratio_outside_band
    MONITOR --> CREEP_FAULT : creep_torque_above_bound
    RATIO_FAULT --> SAFE_STATE : confirmed_within_debounce
    CREEP_FAULT --> SAFE_STATE : confirmed_within_debounce
    SAFE_STATE --> MONITOR : fault_cleared_and_service_reset
    SAFE_STATE --> [*]
```

| Aspect | Specification |
|---|---|
| Inputs | Input/output/turbine speed (independent acquisition), vehicle speed, clutch pressure sensors, engine torque estimate, selector state, E2E status |
| Outputs | Independent dual-inverted solenoid-disable override, torque-zero request, `PropulsionUnavailable_Flag`, `P0730`/`P1A31` Dem events |
| Scheduling | 5 ms *(illustrative)* ASIL-D cyclic; tie-up debounce and reaction inside 100 ms FTTI *(illustrative)*; WCET 1.2 ms *(assumption)* |
| Calibration | Gear-ratio tolerance bands per gear, tie-up pressure threshold and debounce *(illustrative; reconcile with 300 ms published DCT example)*, creep torque bound, minimum speed gate |
| Failure modes | Correlated speed-sensor failure, pressure-sensor common-cause bias, tie-up false positive on rough road, stale engine-torque estimate |
| DTC / UDS | `P0730` Incorrect Gear Ratio, `P1A31` Clutch tie-up *(illustrative)*, `P0741` TCC performance, `U0100`; freeze frame with both clutch pressures and shaft speeds |

**MISRA C:2025 / CERT C oriented snippet (tie-up-safe independent override):**

```c
#include <stdint.h>
#include "GearSuperv_SW.h"

/* Dual-inverted safety enable; independent read-back before actuation. */
#define TCM_ENABLE_A_ACTIVE (0xA5U)
#define TCM_ENABLE_B_ACTIVE (0x5AU)
#define TCM_DISABLE_A       (0x00U)
#define TCM_DISABLE_B       (0xFFU)

static uint16_t s_tieup_debounce_ms = 0U;

void GearSuperv_Run(const TcmInput_T *in, TcmSafeOut_T *out)
{
    uint16_t debounce_limit;
    uint8_t  both_high;

    if ((in == NULL) || (out == NULL)) {
        return;
    }
    if ((in->e2e_status != E2E_OK) || (!Tcm_RangeOk(in->in_rpm, in->out_rpm))) {
        out->enable_a = TCM_DISABLE_A;
        out->enable_b = TCM_DISABLE_B;
        out->torque_zero_req = 1U;
        return; /* Fail-safe on invalid or stale inputs. */
    }

    debounce_limit = Tcm_Cal_GetTieUpDebounceMs();
    both_high = ((in->clutch_a_press_bar > Tcm_Cal_GetTieUpBar()) &&
                 (in->clutch_b_press_bar > Tcm_Cal_GetTieUpBar())) ? 1U : 0U;

    if ((both_high != 0U) && (in->veh_speed_kph > Tcm_Cal_GetTieUpMinSpeedKph())) {
        if (s_tieup_debounce_ms < 0xFFFFU) {
            s_tieup_debounce_ms += TCM_SUPERV_CYCLE_MS; /* bounded increment */
        }
    } else {
        s_tieup_debounce_ms = 0U;
    }

    if (s_tieup_debounce_ms >= debounce_limit) {
        out->enable_a = TCM_DISABLE_A;
        out->enable_b = TCM_DISABLE_B;
        out->torque_zero_req = 1U;
        Tcm_Dem_Report(TCM_DTC_TIEUP);
    } else {
        out->enable_a = TCM_ENABLE_A_ACTIVE;
        out->enable_b = TCM_ENABLE_B_ACTIVE;
        out->torque_zero_req = 0U;
    }
}
```

**Implements:** `SWE1-TCM-001`, `SWE4-TCM-001`, `REQ-PT-TCM-SAF-001`, `REQ-PT-TCM-SAF-002`. **Status**: Approved *(pending calibration sign-off)*.

### 6.4 `SWC-PT-TCM-THERM` — `ThermProt_SW` — ATF Thermal Protection, Diagnostics and OBD Gateway

**ASIL:** B with ASIL-D thermal-trip forwarding to `GearSuperv_SW` *(illustrative decomposition per ISO 26262-9)* · **Partition:** AUTOSAR CP ASIL-B/QM partition separated from ASIL-D control by MPU and FiM masking.

#### Block architecture

```mermaid
flowchart LR
    subgraph THERM["Thermal model"]
        ATF["ATF temp and slip energy"]
        DERATE["Clutch torque derate"]
        COOL["Coolant demand"]
    end
    subgraph DIAG["Diagnostics and OBD"]
        FIM["FiM masking"]
        DEM["Dem event and freeze frame"]
        DCM["DCM UDS handler"]
        MIL["P0700 MIL request relay"]
    end
    ATF --> DERATE --> FIM
    DERATE --> COOL
    FIM --> DEM --> MIL
    DCM --> DEM
    DCM --> DERATE
    DERATE -->|"thermal trip"| SUP["GearSuperv_SW"]
```

#### Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
    TICK["Thermal task 20 ms"] --> SENS["ATF temperature and slip energy valid"]
    SENS -->|no| SAFE["Inhibit adaptation and forward sensor DTC"]
    SENS -->|yes| WARN["ATF above derate threshold"]
    WARN -->|yes| COOL["Request cooling and cap shift torque"]
    WARN -->|no| MON["Check OBD monitor readiness"]
    COOL --> TRIP["ATF above trip threshold"]
    TRIP -->|yes| TRIPSIG["Forward ASIL D thermal trip to GearSuperv_SW"]
    TRIP -->|no| MON
    MON --> DCM["Service UDS DID RID and DTC requests"]
    SAFE --> DEM["Report P0711 and freeze frame"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant TMS as "ECU PT TMS"
    participant THERM as "ThermProt_SW"
    participant SUP as "GearSuperv_SW"
    participant ECM as "ECU PT ECM or PCM"
    participant TEST as "Workshop tester"
    THERM->>TMS: "ATF cooler flow setpoint request"
    TMS-->>THERM: "Coolant temperature and flow feedback"
    alt ATF trip threshold exceeded
        THERM->>SUP: "ASIL D thermal trip to neutral"
        THERM->>DEM: "Store P0711 thermal DTC and freeze frame"
        THERM->>ECM: "P0700 MIL request relay"
    else normal derate
        THERM->>ECM: "Torque cap request"
    end
    TEST->>DEM: "UDS 0x22 DID 0xF40C read ATF temp and gear"
    DEM-->>TEST: "ATF temperature gear and DTC status"
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> NORMAL
    NORMAL --> DERATING : atf_above_derate
    DERATING --> NORMAL : atf_recovered
    NORMAL --> LIMP_FIXED_GEAR : slip_energy_limit_exceeded
    DERATING --> LIMP_FIXED_GEAR : thermal_margin_exhausted
    LIMP_FIXED_GEAR --> NORMAL : service_reset_and_cooled
    DERATING --> THERMAL_TRIP : atf_above_trip
    THERMAL_TRIP --> NORMAL : service_reset_and_hv_or_engine_off
```

| Aspect | Specification |
|---|---|
| Inputs | ATF temperature, clutch slip speed and pressure, coolant feedback, `HV_State`, UDS request from DCM, OBD readiness flags |
| Outputs | Coolant demand to `ECU-PT-TMS`, torque cap, `ThermalTrip_Req` to `GearSuperv_SW`, `P0700` MIL request to `ECU-PT-ECM`/`ECU-PT-PCM`, Dem events, DID/RID responses |
| Scheduling | 20 ms thermal task *(illustrative)*, 5 ms *(illustrative)* DCM main-function polling; WCET 2 ms *(assumption)* |
| Calibration | ATF derate start/trip temperature, clutch slip-energy integral limit, OBD monitor debounce and readiness criteria — all *(illustrative)* pending OEM/powertrain homologation |
| Failure modes | ATF sensor bias, cooler flow loss, FiM masking conflict with ASIL-D reaction, DTC memory full, UDS session timeout, MIL ownership mismatch |
| DTC / UDS | `P0700` Transmission Control System MIL Request, `P0711` ATF Temp Sensor Performance, `P0730`, `P0741`; services `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x31`, `0x3E`; RID `0x0304` in `SERVICE` only |

**Implements:** `SWE1-TCM-001`, `REQ-PT-TCM-DIA-004`, `REQ-PT-TCM-ENV-001`. **Status**: Approved *(pending calibration sign-off)*.

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC | Condition | Detection SWC | Safe state | UDS service / DID / RID |
|---|---|---|---|---|
| `P0700` | Transmission fault requesting emissions MIL via homologated ECM/PCM *(SAE J2012 pointer code)* | `ThermProt_SW` | MIL on; root-cause DTC in TCM | `0x19`, `0x22`; OBD mode via gateway |
| `P0730` | Measured gear ratio outside commanded-gear band | `GearSuperv_SW`, `ShiftCtl_SW` | Both clutches open, torque zero | `0x19`, freeze frame |
| `P0741` | Torque converter clutch or lock-up slip excessive | `ClutchPress_SW`, `GearSuperv_SW` | Lock-up inhibited, torque cap | `0x19`, RID `0x0304` blocked in `READY` |
| `P0750` | Shift solenoid A circuit open/short or current mismatch | `ClutchPress_SW` | Affected clutch open, limp fixed gear | `0x19`, RID `0x0304` in `SERVICE` |
| `P0711` | ATF temperature sensor rational/performance fault | `ThermProt_SW` | Derate, forward trip on thermal escalation | `0x19`, `0x22` DID `0xF40C` |
| `P1A31` | Dual-clutch tie-up confirmed beyond debounce *(illustrative)* | `GearSuperv_SW` | Both clutches open, torque zero, propulsion unavailable | `0x19`, freeze frame |
| `U0100` | Lost communication with `ECU-PT-ECM`/`ECU-PT-PCM` | `ShiftCtl_SW`, `GearSuperv_SW` | Abort shift, neutral, torque zero | `0x19`, `0x14` |
| `U0121` | Lost communication with `ECU-CH-ESC` stability limit | `ShiftCtl_SW` | Inhibit shift, hold ESC-last-valid limit | `0x19` |

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **E2E profile payload budget (`G-09` alignment):** per [AUTOSAR E2E Protocol Specification](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), Profile 4 carries a **12-byte header** (16-bit length, 16-bit counter, 32-bit CRC `0xF4ACFB13`, 32-bit explicit Data ID), so a 64-byte CAN FD PDU leaves at most 52 bytes of user data before SecOC MAC/freshness and never fits an 8-byte Classic CAN or LIN frame; Profile 11 carries **2 bytes** (8-bit CRC-8-SAE J1850 plus 4-bit counter and 4-bit Data ID nibble in NIBBLE/BOTH mode), leaving 6 user bytes in an 8-byte frame; Profile 5 carries **3 bytes** (16-bit CRC `0x1021`, 8-bit counter, implicit 16-bit Data ID), leaving 5 user bytes in an 8-byte frame. Profile selection by PDU length is therefore mandatory; E2E is detection-only and requires consumer-side `MaxDeltaCounter` and timeout supervision (`VLP-012`).
1. **Goal-derived ASIL, not a product attribute.** [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) and [ISO 26262-4:2018](https://files.infocentre.io/files/docs_clients/126_2008096319_4226752_docu_nt_doga_ISO_26262-4.pdf) assign ASIL to safety goals; ISO 26262-4 §6.4.2.2 requires fault handling time interval and state transitions to be specified per safety mechanism, and §6.4.6.4 requires coexistence/FFI evidence for mixed-ASIL elements. Public DCT HARA material reports clutch tie-up at ASIL-C with 300 ms process safety time for a front-driven vehicle, while automatic-transmission creep-monitoring work derives ASIL-D for excess creep torque. The catalogue `ASIL-D` label for `ECU-PT-TCM` is therefore retained as *(illustrative)* and `REQ-PT-TCM-PERF-003` requires OEM HARA reconciliation of the illustrative 100 ms FTTI against the 300 ms example.
2. **Mechatronic packaging is production reality.** [Production TCU descriptions](https://www.bosch-mobility.com/en/solutions/control-units/transmission-control-unit/) list iTCU (integrated), aTCU (attached) and stand-alone variants with AUTOSAR 4.0, CAN FD and ISO 26262 up to ASIL D, including a metal-cased iTCU-S rated to 145 deg C; [8-speed transmission documentation](https://www.zf.com/products/en/cars/stories/8hpgen4.html) describes the TCU and hydraulic control unit as one oil-immersed mechatronic assembly with pressure-control valves and input/output speed sensors. This confirms `G1` `EDGE-LOCAL` placement and the §1.2 ATF immersion envelope, while showing that `ECU-PT-PCM` merge requires transmission-sourced TCU hardware (web-evidence gap G-08).
3. **Standardised torque arbitration exists only at the interface level.** [AUTOSAR_CP_EXP_AIPowertrain.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf) defines fast/slow engine torque paths and arbitration objects such as `EngTqCrksftMaxFast`, `TrsmTqCluMaxFastReqforShiftIntv` and `EscTqCluPtMaxFast` but explicitly does not standardise the powertrain coordinator's internal arbitration. `REQ-PT-TCM-IF-003` therefore binds the interface semantics and leaves policy to OEM calibration.
4. **OBD ownership cannot be delegated to a zonal node.** [UN R154 [2026/1130] Annex C5](https://unece.org/sites/default/files/2025-02/R154r3am1E_0.pdf) §3.10.3 defines the emission control system as the electronic engine management controller plus emission-related components, §3.3.4(d) requires boost and intake manifold pressure monitoring, and §3.6.1 requires pending/confirmed fault codes and readiness status. [SAE J2012_202509](https://www.sae.org/standards/j2012_202509-diagnostic-trouble-code-definitions) standardises `P0700` as "Transmission Control System (MIL Request)" — a pointer code. `ThermProt_SW` therefore relays a MIL request to the homologated `ECM`/`PCM` rather than asserting an independent OBD MI, addressing web-evidence gap G-03 for TCM. UN R180 Annex 5 EEEDWS vehicle-user warnings and inducement ([Supplement 1 ECE/TRANS/WP.29/2026/157](https://unece.org/sites/default/files/2026-06/ECE-TRANS-WP.29-2026-157e.pdf)) are likewise owned by `ECM`/`PCM`; `ECU-PT-TCM` reports transmission DTC and readiness evidence only.
5. **E2E and SecOC are optional, profile-selected mechanisms.** [AUTOSAR_FO_PRS_E2EProtocol.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) specifies Profile 4 (16-bit counter, 32-bit CRC, 32-bit Data ID, 16-bit length) and Profile 11 (4-bit counter, 8-bit CRC) with an E2E CRC distinct from the link CRC; [AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) provides PDU MAC and freshness. Selection is a design decision per PDU, not a standard mandate (web-evidence G-13).
6. **UDS `0x27` and `0x29` are distinct services in the 2026 edition.** [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) (published 2026-06, Edition 4) retains `0x27` SecurityAccess (§9.4, seed-and-key) and `0x29` Authentication (§9.6, APCE certificate exchange and ACR challenge-response); they are not interchangeable. `REQ-PT-TCM-SEC-003` therefore assigns `0x27` for routine seed-and-key protection and optional `0x29` for PKI-equipped workshop access.
7. **Contradictions and open calibration ledger.** The 153-ID catalogue allocates `ECU-PT-TCM` as `EDGE-LOCAL` / `AURIX TC3x` / `ASIL-D` / `EDGE`, consistent with `G1`, but does not allocate: (a) the homologated OBD/MIL ownership split with `ECU-PT-ECM`/`ECU-PT-PCM`; (b) variant exclusivity between `TCM` and `PCM` enforced at secure boot; (c) oil-immersed iTCU thermal/immersion qualification; (d) a dedicated independent tie-up monitor power supply during crank dip. Open calibration items requiring signed OEM/supplier data: shift hysteresis map, clutch fill pressure and adaptation gains vs ATF viscosity, tie-up pressure threshold and debounce, 100 ms vs 300 ms FTTI reconciliation, creep torque bound, solenoid current offsets, ATF derate/trip temperatures, OBD readiness maturity and `0x29` PKI profile selection — all *(illustrative)* before production `**Status**: Approved` sign-off.

---

## References

All sources accessed **2026-12-26**:

1. ISO 26262-3:2018, Road vehicles — Functional safety — Part 3: Concept phase — https://www.iso.org/standard/68385.html (accessed 2026-12-26)
2. ISO 26262-4:2018, Road vehicles — Functional safety — Part 4: Product development at the system level — https://files.infocentre.io/files/docs_clients/126_2008096319_4226752_docu_nt_doga_ISO_26262-4.pdf (accessed 2026-12-26)
3. ISO 26262-9:2018, ASIL-oriented and safety-oriented analyses — https://www.iso.org/standard/68391.html (accessed 2026-12-26)
4. AUTOSAR CP R24-11, Explanation of Application Interfaces of the Powertrain Engine Domain — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf (accessed 2026-12-26)
5. AUTOSAR FO R24-11, E2E Protocol Specification — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf (accessed 2026-12-26)
6. AUTOSAR CP R24-11, Specification of Secure Onboard Communication — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
7. AUTOSAR FO R24-11, Safety Requirements for Classic and Adaptive Platform — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf (accessed 2026-12-26)
8. ISO 14229-1:2026, Unified diagnostic services (UDS) — Part 1: Application layer — https://www.iso.org/standard/87962.html (accessed 2026-12-26)
9. UNECE, UN Regulation No. 154 [2026/1130], Annex C5 OBD — https://unece.org/sites/default/files/2025-02/R154r3am1E_0.pdf (accessed 2026-12-26)
10. SAE J2012_202509, Diagnostic Trouble Code Definitions — https://www.sae.org/standards/j2012_202509-diagnostic-trouble-code-definitions (accessed 2026-12-26)
11. SAE 2022-01-7126, The Functional Safety Development of DCT Equipped P2 Hybrid System — https://doi.org/10.4271/2022-01-7126 (accessed 2026-12-26)
12. ISO/SAE 21434:2021, Road vehicles — Cybersecurity engineering — https://www.iso.org/standard/70918.html (accessed 2026-12-26)
13. UNECE, UN R155 / UN R156 (cybersecurity and software updates) — https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf (accessed 2026-12-26)
14. Production TCU integration overview (iTCU/aTCU/stand-alone, AUTOSAR, ISO 26262 up to ASIL D) — https://www.bosch-mobility.com/en/solutions/control-units/transmission-control-unit/ (accessed 2026-12-26)
15. 8-speed automatic transmission fourth-generation mechatronic integration — https://www.zf.com/products/en/cars/stories/8hpgen4.html (accessed 2026-12-26)
16. Power Supply Platform and Functional Safety Concept Proposals for a Powertrain Transmission Electronic Control Unit, Electronics 2020, 9(10), 1580 — https://www.mdpi.com/2079-9292/9/10/1580 (accessed 2026-12-26)
17. Functional safety mechanism development of creep monitoring in automatic transmission — https://polen.itu.edu.tr/items/57ec8584-033e-4b5f-9f91-4fdaf0b791f2 (accessed 2026-12-26)

