# ECU-PT-AWD Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-awd.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-awd.md).

## 1. ECU Working Concept, Placement and Envelope

`ECU-PT-AWD` controls the rear/front hang-on coupling and the left/right torque-vectoring differential clutches to distribute `ECU-PT-VCU` powertrain wheel torque across axles and wheels. Its **governing architectural constraint (`G-16`)** is that stability truncation authority belongs to `ECU-CH-ESC` / `ECU-CH-VDC`, not to the AWD controller: every coupling and differential-torque request is clamped by ESC fast/slow path limits (`EscTqWhlPtMaxFast`, `EscTqWhlPtMaxSlow`, `EscTqWhlPtMinFast`, `EscTqWhlPtMinSlow`, `EscTqCluPtMaxFast`) and velocity-limiter limits (`VlcTqWhlPtMax`, `VlcTqWhlPtMin`) coordinated by the `ECU-PT-VCU` powertrain coordinator (PTC). AUTOSAR CP R24-11 `AUTOSAR_CP_EXP_AIPowertrain.pdf` §6.3.5 explicitly illustrates PTC arbitration but states that arbitration behaviour is **not standardised**; `AUTOSAR_CP_EXP_AIChassis.pdf` §4.12 assigns drivetrain torque distribution (`DtTqDistbn`) to hang-on couplings, active differentials and torque vectoring devices, while excluding actuator control and distribution setpoint calculation. `ECU-PT-AWD` therefore implements the local actuator control and deterministic ESC-priority clamp inside an `EDGE-LOCAL` safety MCU, with a canonical torque difference `MDiff` where `MOut1 = 1/2 (MIn + MDiff)` and `MOut2 = 1/2 (MIn - MDiff)` so that `MOut1 + MOut2 = MIn` ([AUTOSAR_CP_EXP_AIChassis.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIChassis.pdf), accessed 2026-12-26).

**Working concept in one paragraph.** After secure boot and signed variant binding (coupling type, differential ratio, clutch current map), the AWD controller acquires two independent yaw-rate/vehicle-dynamics sources (`CH_VDC_YawRate` from `ECU-CH-ESC`/`VDC` over CAN FD E2E plus an independent local or inertial yaw/IMU channel) and validates them against a model-based yaw estimate from wheel speeds and steering angle. A deterministic arbitration stage gives **ESC fast-path stability truncation > VLC > ESC slow path > VCU/driver request > AWD yaw-balance or sport vectoring request**, then clamps the resulting coupling torque and differential torque to the ESC/VLC envelope and to the clutch **actuator potential** (maximum transferable differential torque limited by temperature and wear). Dual-source yaw plausibility detects divergence and immediately zeroes `MDiff` while honoring ESC limits; loss of E2E/SecOC freshness, yaw source, wheel-speed or clutch-current plausibility drives the minimum-risk state: `MDiff = 0`, coupling to calibrated passive default (open or minimum locked *(assumption)* using manufacturer-specific mapping), inverter/engine torque untouched so ESC retains full friction-blend authority.

### 1.1 Placement gate G1–G5 decision for `ECU-PT-AWD`

| Gate | Criterion (from [architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) and [D1 domain](../domains/01-powertrain-propulsion.md)) | Assessment for `ECU-PT-AWD` | Placement consequence |
|---|---|---|---|
| `G1` | Hard real-time / ASIL-D loop with sub-20 ms FTTI *(illustrative)* or yaw-stability consequence | **Triggered.** Unintended differential yaw torque threatens vehicle stability; sourced unwanted propelled-wheel torque FTTI ≤ 60 ms [S-03] | Retain on `EDGE-LOCAL` lockstep MCU with independent 12 V supply, external watchdog, hardware current cutoff and direct clutch-driver supervision |
| `G2` | Regional I/O with 50–300 ms tolerance *(illustrative)*, QM/ASIL-B | **Not triggered** for coupling/differential control; applies only to comfort off-road mode selection | No migration to `ZCU-FR/RL/RR`; no actuator loop closed over a zone host |
| `G3` | Cross-domain optimisation needing vehicle-wide state | **Partially triggered** for drive-mode and predictive split policy | `HPC-CENTRAL` may advise sport/eco bias; ESC/VDC truncation and local stability clamp remain authoritative on `EDGE-LOCAL` |
| `G4` | Shared / split logic with supervisor | **Triggered** at ESC/VDC and VCU boundary | Split: `ECU-CH-ESC`/`VDC` owns yaw stability and vehicle dynamics; `ECU-PT-VCU` owns total wheel torque coordination; `AWD` owns only axle/wheel split within those limits |
| `G5` | Certified algorithm or supplier IP reuse requiring stable MCU and toolchain | **Triggered** for clutch thermal model, wet-clutch pressure-current map and dual-source yaw plausibility | Stable AUTOSAR CP R24-11 toolchain on `AURIX TC3x` class; fixed calibration dataset with signed variant binding |

### 1.2 Host, SoC class, stack and envelopes

| Attribute | Baseline / derivation | Notes |
|---|---|---|
| Host | `EDGE-LOCAL`, rear-axle or transmission-adjacent dedicated controller; `EDGE` placement | Direct analog/digital interface to coupling and left/right vectoring clutch coils/pressure valves; no Ethernet in the yaw loop |
| SoC class | `AURIX TC3x` 32-bit lockstep automotive MCU with HSM and external watchdog *(illustrative selection from catalogue)* | Lockstep core + independent hardware current-limit cutoff for ASIL-D *(illustrative pending OEM HARA)* |
| Stack | AUTOSAR Classic Platform R24-11, CAN FD (PT-CAN / chassis gateway) with E2E Profile 4 (large/FD PDUs) and Profile 11 (8-byte classic PDUs), SecOC MAC+freshness, UDS on DoCAN/DoIP; CAN FD ISO 11898-1 CRC 17-bit/21-bit | E2E CRC distinct from CAN FD link CRC per [AUTOSAR_FO_PRS_E2EProtocol.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) and [S-17][S-46]; SecOC per [AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) |
| Power / thermal envelope | 12 V nominal LV supply, 9–16 V functional range *(illustrative)*, 6 V cold-crank hold-up floor *(illustrative)*; 8–20 W steady / 45 W peak coil-drive *(assumption)*; ambient -40..+85 deg C board *(illustrative)*, clutch duty thermal derate above 120 deg C *(illustrative)* | Standby aligned with 60–140 µA SBC class *(sourced [S-32][S-33])*; UN R10 / ISO 7637-2 immunity, ISO 16750-1/-2 electrical loads (EMC cited separately) |
| Memory / CPU budget | 2–4 MB Flash, 256–512 KB RAM *(assumption)*; ASIL-D task set <= 60 percent CPU at 5 ms / 10 ms cycle *(assumption)* | Static allocation, bounded control loops, no dynamic memory in ASIL-D partition |
| Safety target | `ASIL-D` *(illustrative pending OEM HARA)* for avoiding unintended yaw torque and respecting ESC truncation; FTTI ≤ 60 ms for unwanted propelled-wheel torque *(sourced [S-03])*; separate ESC-priority arbitration budget *(assumption)* | ISO 26262-3 goal-based ASIL attribution [S-01]; ISO 26262-9:2018 Cl. 5.4.9 / Table 1 FFI between ASIL-D arbitration and QM drive-mode policy; ISO 21448:2022 SOTIF for split-µ / low-adhesion behaviour |

### 1.3 Variant applicability

Variants follow [01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md) and D1 allocation:

| Variant | `ECU-PT-AWD` configuration *(assumption)* | Active SWC set and calibration |
|---|---|---|
| `VAR-CEV-001` (Compact EV) | Optional rear eAxle hang-on coupling only; no mechanical torque-vectoring differential | `SWC-PT-AWD-ESCARB`, `SWC-PT-AWD-YAWPLAUS`, `SWC-PT-AWD-CLUTHTH`; `SWC-PT-AWD-VECTQ` limited to axle coupling |
| `VAR-PSUV-001` (Premium SUV) | Full AWD hang-on coupling plus dual rear torque-vectoring clutches; sport/eco bias enabled by signed calibration | All 4 SWCs active; ESC fast/slow clamp on both axle and left/right `MDiff`; dual-source yaw plausibility mandatory |
| `VAR-CVAN-001` (Commercial van) | Rear axle coupling for traction/split-µ launch only; vectoring differential suppressed; durability thermal derate emphasis | `SWC-PT-AWD-ESCARB`, `SWC-PT-AWD-YAWPLAUS`, `SWC-PT-AWD-CLUTHTH`; traction-first map, acoustic/sport bias disabled |

**Trace:** `REQ-PT-CFG-001`..`003`, `REQ-PT-AWD-SAF-001`..`004`, `UC-AWD-01`..`07`, [web-evidence G-16](../web-evidence/01-powertrain-propulsion.md).

---
