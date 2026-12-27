# ECU-PT-EGR Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-egr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-egr.md).

## 1. ECU Working Concept, Placement and Envelope

`ECU-PT-EGR` is the zonal-hosted exhaust gas recirculation (EGR) actuator and monitoring controller for ICE and hybrid derivatives. It commands the EGR valve (electric or pneumatic vacuum solenoid), the EGR cooler bypass flap where fitted, and reads differential pressure across the EGR orifice, EGR temperature and valve position feedback. It executes **actuator-level closed-loop control and raw sensor conditioning on `ZCU-FR`**, while **legal OBD/OBM monitoring ownership, MIL logic, IUPR numerators/denominators and unencrypted regulatory data publication remain with the homologated emissions controller `ECU-PT-ECM` / `ECU-PT-PCM`** (web-evidence gap `G-03`). This resolves the catalogue's zonal allocation against UN R154 §5.10, UN R83 §4.10 and UN R180 §7.8 without weakening emissions compliance.

**Working concept in one paragraph.** After secure boot and signed variant binding, `ZCU-FR` verifies heartbeat freshness from `ECU-PT-ECM` and E2E-protected `ECM_EgrRateReq` (target recirculated gas fraction or valve position). The EGR controller converts the request into a valve-position or duty-cycle command, closes the local position/differential-pressure loop within the zonal response window *(illustrative 50–300 ms per `REQ-PT-PERF-005`)*, and returns `EGR_ActualPos`, `EGR_DiffPress`, `EGR_Temp` and actuator fault flags over CAN FD with E2E protection. On ZCU heartbeat loss, supply fault, stalled valve or E2E corruption, the spring-return valve is de-energised to the **passive-safe closed position** (no EGR flow), `ECU-PT-ECM` receives a raw fault indication and independently applies smoke/NOx-consistent torque derate and OBD monitoring maturity. `ECU-PT-EGR` never creates OBD DTCs, never drives the MIL, never increments IUPR counters and never publishes regulated unencrypted OBD/OBM data on the OBD port; it only supplies raw evidence and diagnostic readiness to `ECU-PT-ECM` (UN R180 OBM status and IUPR objects relayed under `G-12`).

### 1.1 Placement gate G1–G5 decision for `ECU-PT-EGR`

| Gate | Criterion (from [architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md), applied in [D1 domain](../domains/01-powertrain-propulsion.md)) | Assessment for `ECU-PT-EGR` | Placement consequence |
|---|---|---|---|
| `G1` | Hard real-time / ASIL-D loop with sub-20 ms FTTI *(illustrative)* or HV isolation consequence | **Not triggered.** EGR flow dynamics are intake-manifold and exhaust-plenum dominated; actuator response tolerance is 50–300 ms *(illustrative)*; no torque or HV safety loop closes here | No dedicated `EDGE-LOCAL` ECU required |
| `G2` | Regional I/O with 50–300 ms tolerance *(illustrative)*, QM/ASIL-B | **Triggered.** Valve solenoid, cooler-bypass actuator and differential-pressure sensor sit in the front powertrain bay served by `ZCU-FR` | Host actuator drivers and local position loop on `ZCU-FR` `S32K3`-class MCU with passive-safe output defaults |
| `G3` | Cross-domain optimisation needing vehicle-wide state | **Not triggered** for valve control. NOx/soot/thermal trade-off and aftertreatment coordination stay with `ECU-PT-ECM`/`ECU-PT-PCM` | `HPC-CENTRAL` not granted EGR authority |
| `G4` | Shared / split logic with supervisor | **Triggered.** Split between zonal actuator closure and homologated emissions supervision in `ECU-PT-ECM` | Explicit ownership split: `ZCU-FR` = actuator + raw evidence; `ECM` = OBD/OBM/IUPR/MIL/torque derate |
| `G5` | Certified algorithm or supplier IP reuse requiring stable MCU and toolchain | **Partially triggered.** Valve characterisation map and coking compensation are supplier-calibrated data bound at boot | Signed calibration dataset stored on `ZCU-FR`, checksummed by `ECU-PT-ECM` at start-up |

### 1.2 Host, SoC class, stack and envelopes

| Attribute | Baseline / derivation | Notes |
|---|---|---|
| Host | `ZCU-FR` front zonal controller, shared with other G2 auxiliary functions | Baseline catalogue `USER-08`; no separate physical box in series passenger-car derivatives |
| SoC class | `S32K3` class 32-bit automotive MCU with lockstep option, ADC, LIN 2.2A and CAN FD *(illustrative selection from catalogue)* | ASIL-B *(illustrative)* partition with MPU-guarded QM diagnostic tasks |
| Stack | AUTOSAR Classic Platform R24-11, LIN 2.2A / ISO 17987 actuator bus, CAN FD PT-CAN with E2E Profile 11 for short PDU and Profile 4 for longer diagnostic/evidence PDU, UDS on DoCAN routed via `ECU-NW-CGW` | E2E profile selected per PDU length per [AUTOSAR_FO_PRS_E2EProtocol.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26 |
| Power / thermal envelope | 12 V nominal, 9–16 V functional range *(illustrative)*; 1.5–4 W steady *(assumption)*; under-hood 105 deg C ambient class *(illustrative)*; standby <= 100 uA per zonal channel share *(assumption, cf. G-14)* | Must survive cold-crank dip on `PWR-LV-CRITICAL` without leaving EGR valve latched open |
| Memory / CPU budget | 0.5–1 MB Flash, 64–128 KB RAM *(assumption)*; EGR task set <= 30 percent zonal CPU load at 20 ms cycle *(assumption)*; FFI from comfort LIN traffic | No dynamic memory in the ASIL-B actuator partition |
| Safety target | ASIL-B *(illustrative pending OEM HARA)* for unintended EGR valve opening / stuck-open causing driveability or emissions hazard; QM for diagnostic relay | ISO 26262-3 assigns ASIL to safety goals, not to the product label (G-01); paired with UN R154/UN R83/UN R180 for legal emissions safety |

### 1.3 Variant applicability

Variants follow [01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md) and D1 allocation:

| Variant | `ECU-PT-EGR` configuration *(assumption)* | Active SWC set and calibration |
|---|---|---|
| `VAR-CEV-001` (Compact EV) | **Not instantiated.** Battery-electric powertrain has no exhaust gas recirculation | All 4 SWCs inactive; variant dataset disables `ECU-PT-EGR` |
| `VAR-PSUV-001` (Premium SUV) | Hybrid ICE with cooled EGR, electric EGR valve and cooler-bypass flap *(illustrative)* | All 4 SWCs active; high EGR-rate map, cooler-bypass hysteresis, OBM evidence relay to `ECU-PT-ECM` |
| `VAR-CVAN-001` (Commercial van) | Diesel EGR with VNT turbo, high EGR fraction and DPF interaction; fleet durability focus *(illustrative)* | All 4 SWCs active; coking-adaptation map, low-temperature EGR disable guard, UN R154/UN R180 evidence path |

**Trace:** `REQ-PT-EGR-CFG-001`..`003`, `REQ-PT-CFG-003`, `REQ-PT-DIA-004`, `UC-EGR-01`..`06`, `UC-PT-10`.

---
