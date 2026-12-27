# ECU-PT-TCM Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-tcm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-tcm.md).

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
