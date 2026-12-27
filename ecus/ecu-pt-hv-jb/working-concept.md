# ECU-PT-HV-JB Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-hv-jb.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-hv-jb.md).

## 1. ECU Working Concept, Placement and Envelope

`ECU-PT-HV-JB` is the high-voltage junction box / power distribution unit controller of the electrified powertrain. It hosts the main positive/negative HV contactors, the DC charge contactors, the precharge contactor and resistor, the active-discharge path, HVIL loop termination and supervision electronics, current shunts and a pyrofuse driver. It executes contactor commands from [ECU-PT-BMS](./ecu-pt-bms.md) over a hard-wired dual-channel safety interface with independent read-back, mirrors contactor state and fault evidence over CAN FD, and enforces an independent hardware HVIL and weld-containment path so that a software fault or bus outage cannot keep the HV bus energised.

**Working concept in one paragraph.** After secure boot and contactor self-test in `HV_DEENERGISED`, the HV-JB validates the HVIL send/return window and redundant shunt current, insulation-resistance status from the BMS/IMD, and the dual-channel command pair from the BMS. On `IG_ON` or plug-in charge it closes the precharge contactor, monitors DC-link voltage convergence against pack voltage, and only then permits main or charge contactor closure; a convergence timeout aborts precharge and opens all contactors. While energised, the HV-JB continuously monitors HVIL continuity, contactor coil current and post-command contactor voltage decay. If a commanded-open contactor remains at near DC-link voltage beyond the calibrated weld window *(illustrative 100 ms)*, or if HVIL opens, shunts disagree or insulation drops below the regulatory floor, it asserts hardware contactor open, requests active discharge of the DC link to a safe voltage in **<1 s** *(sourced [S-11])*, fires the pyrofuse on a weld or crash-isolation path where equipped, and reports DTC/freeze-frame evidence. Charging and drive contactor states are published on E2E-protected CAN FD to `ECU-PT-BMS`, `ECU-PT-MCU` and the charge-port controller; no Ethernet or SOME/IP message can close or hold a contactor.

### 1.1 Placement gate G1–G5 decision for `ECU-PT-HV-JB`

| Gate | Criterion (from [architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md), applied in [D1 domain](../domains/01-powertrain-propulsion.md)) | Assessment for `ECU-PT-HV-JB` | Placement consequence |
|---|---|---|---|
| `G1` | Hard real-time / ASIL-D loop with short FTTI or HV isolation consequence | **Triggered.** HVIL open, contactor weld and isolation fault have direct electric-shock and arc consequence; HVIL and coil-disable must be hardware-driven, not bus-scheduled | Retain on `EDGE-LOCAL` safety MCU with lockstep core, independent window comparators, shunt sense, external watchdog and hold-up supply |
| `G2` | Regional I/O with 50–300 ms tolerance *(illustrative)*, QM/ASIL-B | **Not triggered** for contactor/HVIL core; applies to cabin service-disconnect tell-tale routed through `ZCU-RL` | No migration of contactor drive or HVIL to a zone controller |
| `G3` | Cross-domain optimisation needing vehicle-wide state | **Partially triggered** for charge handoff with D6 `ECU-EN-OBC` / `ECU-EN-CCM` | `HPC-CENTRAL` may request charge scheduling; HV-JB retains local interlock authority and last-safe fallback |
| `G4` | Shared / split logic with supervisor | **Triggered.** `ECU-PT-BMS` owns HVIL source, IMD and power limits while HV-JB owns contactor actuators, precharge and weld detection | Explicit BMS↔HV-JB contract: BMS source and logic, HV-JB dual independent supervision and pyrofuse; FFI by hardware separation |
| `G5` | Certified algorithm or supplier IP reuse requiring stable MCU and toolchain | **Triggered.** Contactor driver ASIC, pyrofuse firing qualification and window-comparator analogue front end are fixed-platform certified items | Keep stable AUTOSAR CP R24-11 `EDGE-LOCAL` toolchain; isolate diagnostic/EVCC gateway from the ASIL-D contactor partition |

### 1.2 Host, SoC class, stack and envelopes

| Attribute | Baseline / derivation | Notes |
|---|---|---|
| Host | `EDGE-LOCAL`, pack- or PDU-mounted HV enclosure with LV/HV galvanic barrier | Baseline catalogue; directly connected to BMS hard-wired safety interface, HV pack, DC link and `ECU-PT-MCU` |
| SoC class | `S32K3` 32-bit lockstep automotive MCU + HV contactor driver + HSM *(illustrative selection from catalogue)* | Independent analogue window comparators and shunt amplifier outside MCU software control; pyrofuse driver on dedicated supply |
| Stack | AUTOSAR Classic Platform R24-11, CAN FD (PT-CAN) with E2E Profile 4/11 and SecOC, UDS on DoCAN/DoIP, HVIL hard-wired loop | CP E2E Library and SecOC per [AUTOSAR_CP_SWS_E2ELibrary.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) and [AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf), accessed 2026-12-26 |
| HVIL electrical envelope *(sourced [S-08])* | 12 V LV input stepped to 5 V loop LDO; ~10 mA constant loop current; 200 Ω load for four HV connectors; modified window comparators with 1.67 V lower / 3.33 V upper reference in the reference design; redundant shunt current sense; break-before-make HVIL pins | Reference-design values are for a 4-connector 200 Ω loop; production thresholds are OEM-calibrated to connector count and harness resistance *(illustrative)* |
| Power / thermal envelope | 12 V nominal LV supply, 9–16 V functional range *(illustrative)*; coil and control 6–18 W steady, 45–70 W peak during coil inrush *(assumption)*; operating -40..+85 deg C board, contactor ambient up to +105 deg C *(illustrative)* | Cold-crank hold-up per `PWR-LV-CRITICAL`; standby current aligned with ~100 µA buck class [S-48]; HV-LV isolation per UN R100 [S-09] and FMVSS 305 [S-10] |
| Memory / CPU budget | 2–4 MB Flash, 256–512 KB RAM *(assumption)*; ASIL-D task set <= 60 percent CPU load at 2 ms safety cycle *(assumption)*; A/B OTA slot headroom 10–30 percent *(assumption)* | Static allocation only; pyrofuse and contactor-disable latch outside scheduler |

### 1.3 Variant applicability

Variants follow [01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md) and D1 allocation:

| Variant | `ECU-PT-HV-JB` configuration *(assumption)* | Active SWC set and calibration |
|---|---|---|
| `VAR-CEV-001` (Compact EV) | 400 V class single HV pack, 2 main contactors + precharge, 1 DC charge pair, no pyrofuse *(illustrative)* | `ContactorDrv_SW`, `PrechargeSup_SW`, `HvilGuard_SW`; `PyroGuard_SW` limited to weld detection and active-discharge request |
| `VAR-PSUV-001` (Premium SUV) | 800 V class HV bus, dual main + charge contactors, pyrofuse, 6–8 HVIL loop connectors *(illustrative)* | All 4 SWCs active; higher HI-pot and creepage, dual redundant shunt channels, bidirectional DC charge handoff |
| `VAR-CVAN-001` (Commercial van) | Fleet high-cycle duty, depot DC charging, reinforced precharge resistor thermal model and 24 V LV option *(illustrative)* | All 4 SWCs active; extended weld-cycle counter and contactor endurance logging for service diagnostics |

**Trace:** `REQ-PT-FUN-003`, `REQ-PT-SAF-004`, `REQ-PT-PERF-004`, `REQ-PT-ENV-006`, `UC-PT-02`, `UC-PT-07`, `UC-PT-13`; gap `G-09`.

---
