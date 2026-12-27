# ECU-PT-SCR Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-scr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-scr.md).

## 1. ECU Working Concept, Placement and Envelope

`ECU-PT-SCR` is the zonal-hosted selective catalytic reduction (SCR) dosing and aftertreatment controller on `ZCU-RR` for diesel and NOx-controlled hybrid variants. It drives the diesel exhaust fluid (DEF) dosing module and DEF tank heater/pump, reads upstream and downstream NOx sensors, SCR catalyst and exhaust temperatures, DEF level/quality/temperature, and closes the **local dosing and thermal loop** within the zonal auxiliary window *(illustrative 50–300 ms per `REQ-PT-PERF-005`)*. Following web-evidence gap `G-03`, **legal OBD/OBM monitoring ownership, MIL logic, IUPR numerators/denominators, NOx/PM OBM status, driver warnings and inducement remain with the homologated emissions controller `ECU-PT-ECM` / `ECU-PT-PCM`**; `ECU-PT-SCR` supplies raw, time-resolved NOx, dosing and DEF evidence to `ECM` for UN R180 §7.8 OBM (`G-12`) and never generates regulated OBD DTCs or publishes unencrypted OBD/OBM data on the OBD port.

**Working concept in one paragraph.** After HSM-backed authenticated secure boot and signed variant binding, `ZCU-RR` verifies CAN FD heartbeat from `ECU-PT-ECM` and E2E/SecOC-protected `ECM_DefDoseReq` (target DEF mass flow or NH3/NOx ratio). The SCR controller computes bounded dosing duty from exhaust mass flow, catalyst temperature and NOx sensor feedback, enforces a low-temperature dosing inhibit to prevent DEF crystallisation and ammonia slip, and returns `SCR_ActualDose_gps`, `SCR_NoxUpstream_ppm`, `SCR_NoxDownstream_ppm`, `SCR_CatTemp_degC` and `DEF_Level_Pct` with E2E protection. On ZCU heartbeat loss, NOx sensor fault, DEF empty/frozen, dosing-line blockage or supply fault, the dosing valve is **de-energised closed (passive-safe)**, DEF heaters default off unless needed for freeze protection, and raw fault evidence is sent to `ECM`, which alone matures OBD/OBM status, sets the MIL, increments IUPR and applies torque derate or UN R180 Annex 5 driver warning/inducement. No SOME/IP service may carry dosing or torque signals (`G-11`).

### 1.1 Placement gate G1–G5 decision for `ECU-PT-SCR`

| Gate | Criterion (from [architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md), applied in [D1 domain](../domains/01-powertrain-propulsion.md)) | Assessment for `ECU-PT-SCR` | Placement consequence |
|---|---|---|---|
| `G1` | Hard real-time / ASIL-D loop with sub-20 ms FTTI *(illustrative)* or HV isolation consequence | **Not triggered.** SCR conversion dynamics are seconds-scale catalyst kinetics; no torque or HVIL loop closes here | No `EDGE-LOCAL` dedicated box required |
| `G2` | Regional I/O with 50–300 ms tolerance *(illustrative)*, QM/ASIL-B | **Triggered.** DEF dosing valve, tank heater, NOx sensors and exhaust temperature sensors sit in rear underbody served by `ZCU-RR` | Host local dosing loop and sensor conditioning on `ZCU-RR` `S32K3`-class MCU with passive-safe closed dosing |
| `G3` | Cross-domain optimisation needing vehicle-wide state | **Not triggered** for dosing; NOx/PM/thermal trade-off and regulatory compliance stay with `ECM`/`PCM` | `HPC-CENTRAL` not granted dosing or OBD authority |
| `G4` | Shared / split logic with supervisor | **Triggered.** Split between zonal dosing actuator closure and homologated emissions/OBM supervision in `ECM` | Explicit ownership split: `ZCU-RR` = dosing + raw evidence; `ECM` = OBD/OBM/IUPR/MIL/inducement |
| `G5` | Certified algorithm or supplier IP reuse requiring stable MCU and toolchain | **Partially triggered.** NOx sensor control and DEF dosing characterisation are supplier-certified datasets bound at boot | Signed dataset on `ZCU-RR` checksummed by `ECM` at start-up |

### 1.2 Host, SoC class, stack and envelopes

| Attribute | Baseline / derivation | Notes |
|---|---|---|
| Host | `ZCU-RR` rear zonal controller, shared with rear lighting/body I/O | Baseline catalogue `WEB-B`; no separate series aftertreatment ECU assumed |
| SoC class | `S32K3` class 32-bit automotive MCU with lockstep option, ADC, LIN 2.2A and CAN FD *(illustrative selection from catalogue)* | ASIL-B *(illustrative)* partition with MPU-guarded QM diagnostic and body tasks |
| Stack | AUTOSAR Classic Platform R24-11, CAN FD PT-CAN with E2E Profile 4 (extended NOx evidence PDU) / Profile 11 (short control PDU) and SecOC, LIN 2.2A / ISO 17987 for DEF dosing/heater slaves, UDS on DoCAN via `ECU-NW-CGW` | Profile chosen per PDU per [AUTOSAR_FO_PRS_E2EProtocol.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26 |
| Power / thermal envelope | 12 V nominal, 9–16 V functional range *(illustrative)*; 2–5 W steady plus DEF heater load switched externally *(assumption)*; rear underbody -40..+85 deg C board *(illustrative)*; standby <= 100 uA zonal channel share *(assumption, cf. G-14)* | Must survive `PWR-LV-CRITICAL` dip with dosing valve de-energised closed |
| Memory / CPU budget | 0.5–1 MB Flash, 64–128 KB RAM *(assumption)*; SCR task set <= 30 percent zonal CPU at 50 ms cycle *(assumption)*; FFI from rear body LIN | Static allocation in ASIL-B partition |
| Safety target | ASIL-B *(illustrative pending OEM HARA)* for uncontrolled DEF dosing / ammonia slip / exhaust-overtemperature interaction; QM for regulatory evidence relay | ISO 26262-3 goal-derived ASIL (G-01); paired with UN R154/UN R83/UN R180 legal emissions compliance |

### 1.3 Variant applicability

| Variant | `ECU-PT-SCR` configuration *(assumption)* | Active SWC set and calibration |
|---|---|---|
| `VAR-CEV-001` (Compact EV) | **Not instantiated.** No combustion exhaust aftertreatment | All 4 SWCs inactive; variant dataset disables `ECU-PT-SCR` |
| `VAR-PSUV-001` (Premium SUV) | Diesel or NOx-controlled hybrid with SCR + DPF, upstream/downstream NOx sensors and DEF heating *(illustrative)* | All 4 SWCs active; high NOx conversion map, ammonia-slip limiter, OBM raw evidence relay |
| `VAR-CVAN-001` (Commercial van) | Heavy-duty diesel SCR with fleet depot DEF refill, high idle duty cycle and UN R180 OBM data log *(illustrative)* | All 4 SWCs active; DEF freeze/thaw calendar, long-duration NOx/OBM evidence buffering, durability counters |

**Trace:** `REQ-PT-SCR-CFG-001`..`003`, `REQ-PT-CFG-003`, `REQ-PT-DIA-004`, `UC-PT-10`, `UC-PT-12`.

---
