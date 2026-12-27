# ECU-PT-TC Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-tc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-tc.md).

## 1. ECU Working Concept, Placement and Envelope

`ECU-PT-TC` is the `ZCU-FR`-hosted ASIL-B *(illustrative pending OEM HARA)* controller for boost pressure actuation: electronic wastegate or variable-nozzle turbine (VNT) vane position, compressor speed limiting, surge/choke avoidance and actuator diagnostics. It commands a LIN 2.2A or CAN FD actuator driver in the front zone, receives boost pressure, compressor speed and turbine inlet temperature inputs, and exchanges boost targets and actual position with the homologated emissions controller `ECU-PT-ECM`/`ECU-PT-PCM`. **It holds no torque authority**: if boost deviates beyond limits, the emissions controller performs torque derate and owns OBD/MIL logic and IUPR counters per UN R154 Annex C5.

**Working concept in one paragraph.** After secure boot and signed variant binding (wastegate vs VNT, actuator type), `ECU-PT-TC` verifies ZCU heartbeat, LIN/CAN FD frame counters, boost/position sensor ranges and actuator current read-back. In `ACTIVE`, a 20 ms *(illustrative)* boost loop closes position and pressure control with feed-forward mapping for exhaust enthalpy; a 50 ms *(illustrative)* protection task enforces compressor overspeed and turbine overtemperature limits and drives the passive-safe default (wastegate spring-open or VNT vanes to open position) on breach or heartbeat loss. Diagnostic state, `P0299`/`P0234`/`P0243` faults and freeze frame are reported to `ECU-PT-ECM`/`ECU-PT-PCM` and `ECU-SY-DCM`; DTC debounce and MIL logic remain with the homologated emissions ECU.

### 1.1 Placement gate G1–G5 decision

| Gate | Criterion ([architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md), applied in [D1 domain](../domains/01-powertrain-propulsion.md)) | Assessment for `ECU-PT-TC` | Placement consequence |
|---|---|---|---|
| `G1` | Hard real-time / ASIL-D loop with sub-20 ms FTTI *(illustrative)* or HV/unintended torque consequence | **Not triggered.** Boost actuator has 50–300 ms *(illustrative)* tolerance and no direct torque authority | Not retained on `EDGE-LOCAL` ASIL-D MCU |
| `G2` | Regional actuator/sensor I/O with 50–300 ms tolerance *(illustrative)*, QM/ASIL-B | **Triggered.** Wastegate/VNT actuator and boost sensor are front-of-vehicle regional I/O | Host on `ZCU-FR` `S32K3` with heartbeat supervision and passive-safe actuator output |
| `G3` | Cross-domain optimisation needing vehicle-wide state | **Not triggered** for boost loop; predictive boost pre-control from `HPC-CENTRAL` is advisory only | No Ethernet in the actuator loop |
| `G4` | Shared / split logic with supervisor | **Triggered.** `ECU-PT-ECM`/`ECU-PT-PCM` sets boost target, owns OBD/MIL and torque derate; `ECU-PT-TC` owns local position loop | CAN FD E2E/SecOC target and status exchange; no ZCU torque command |
| `G5` | Certified algorithm or supplier IP reuse requiring stable MCU and toolchain | **Partially triggered** for actuator position controller certified on S32K3 | Stable CP R24-11 on `ZCU-FR` with signed calibration partition |

### 1.2 Host, SoC class, stack and envelopes

| Attribute | Baseline / derivation | Notes |
|---|---|---|
| Host | `ZCU-FR` zonal controller partition, driving local LIN/CAN FD actuator electronics | ZCU hosts actuator drivers and LIN slave supervision; OBD monitoring stays in homologated `ECU-PT-ECM`/`ECU-PT-PCM` (web-evidence G-03) |
| SoC class | `S32K3` 32-bit automotive MCU *(illustrative selection from catalogue)* | Lockstep or safety island where ASIL-B partition requires; HSM for secure boot and SecOC |
| Stack | AUTOSAR Classic Platform R24-11, LIN 2.2A actuator link, CAN FD backhaul to `ECU-PT-ECM`/`ECU-PT-PCM` and `ZCU-FR`, E2E Profile 11 on 8-byte CAN / Profile 4 on CAN FD, UDS over gateway ([AUTOSAR_FO_PRS_E2EProtocol.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26) | LIN checksum plus frame counter and ZCU heartbeat supervision per `REQ-PT-IF-005` |
| Power / thermal envelope | 9–16 V functional LV range *(illustrative)*; 2–5 W partition draw *(assumption)*; electronics -40..+105 deg C board class, turbine-proximity sensor -40..+150 deg C *(illustrative)* | Under-hood hot-side soak and exhaust vibration; cold-crank dip tolerance via `ZCU-FR` supply |
| Memory / CPU budget | 1–2 MB Flash, 128–256 KB RAM shared ZCU partition *(assumption)*; ASIL-B tasks <= 40 percent partition CPU *(assumption)* | MPU-separated from QM zonal body I/O; static allocation only |
| Safety target | ASIL-B for overboost / compressor overspeed mechanical containment *(illustrative pending OEM HARA)*; QM for comfort boost shaping | Goal-derived ASIL per ISO 26262-3; no ASIL-D torque or propulsion authority granted to `ZCU-FR` |

### 1.3 Variant applicability

Variants follow [01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md) and D1 allocation:

| Variant | `ECU-PT-TC` configuration *(assumption)* | Active SWC set and calibration |
|---|---|---|
| `VAR-CEV-001` (Compact EV) | Not fitted (naturally aspirated or BEV); TC SWCs disabled by signed variant data | No active TC SWCs |
| `VAR-PSUV-001` (Premium SUV) | Twin-scroll or VNT turbocharger with electronic wastegate, LIN 2.2A actuator, boost target from hybrid PCM | All 4 SWCs active; fast spool map, anti-surge and compressor speed protection, OBD readiness mirrored to PCM |
| `VAR-CVAN-001` (Commercial van) | Heavy-duty diesel VNT with high exhaust enthalpy, UN R83/R154 boost monitoring and UN R180 OBM time-resolved data | All 4 SWCs active; conservative VNT thermal protection, extended actuator diagnostics, IUPR/OBM mirror to PCM |

**Trace:** `REQ-PT-CFG-003`, `REQ-PT-DIA-004`, `UC-PT-10`, `UC-PT-12`.

---
