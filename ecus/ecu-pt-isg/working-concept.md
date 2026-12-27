# ECU-PT-ISG Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-isg.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-isg.md).

## 1. ECU Working Concept, Placement and Envelope

`ECU-PT-ISG` integrates the electric machine inverter and supervisory control for a belt-driven or crank-mounted integrated starter generator. It performs engine cranking and hybrid restart, torque assist during launch/overtake, regenerative recuperation, and DC-link voltage regulation in coordination with `ECU-PT-HCU`, `ECU-PT-SSS`, `ECU-PT-VCU`, `ECU-PT-BMS` and `ECU-PT-HV-JB`. Two **hardware variants** are distinguished per web-evidence `G-06`: a **48 V BSG variant using low-voltage MOS power stages** (no SiC, no HV contactors) and a **HV ISG variant using 400/800 V SiC power modules** with HVIL, precharge supervision and active discharge. The catalogue phrase "48 V / HV SiC inverter" is qualified so that SiC is claimed **only** for the HV variant; 48 V MOS stages belong to the BSG variant.

**Working concept in one paragraph.** On secure boot and signed variant binding, the ISG verifies resolver or sensorless position acquisition, DC-link voltage, coolant/thermal headroom, E2E/SecOC health of `PT_ISG_TorqueCmd` from `ECU-PT-HCU`/`VCU`, and HVIL/contactor state for the HV variant. Field-oriented torque control (FOC) with field weakening executes the cranking, assist or regen setpoint while a torque-monitoring function checks actual torque against the command within a calibrated tolerance band derived to avoid false unintended-acceleration/deceleration classification ([S-28]). **Power-device protection** (DESAT reporting <2 µs [S-38], isolated gate-driver response 110 ns [S-36], SiC short-circuit withstand 2–3 µs [S-37]) is implemented in analogue gate-driver hardware and is explicitly separated from **vehicle-level torque FTTI** (example values <= 60 ms [S-03], 200 ms [S-05], 750 ms [S-04]). On command/torque deviation, resolver loss, DESAT, overcurrent, coolant loss, HVIL open or E2E failure, the safe-state chain disables gate drive and selects 0-torque control, active short circuit (ASC) or freewheeling per the inverter FSR safe state ([S-04]), requests active discharge on the HV variant, and emits propulsion-unavailable and DTCs.

### 1.1 Placement gate G1–G5 decision for `ECU-PT-ISG`

| Gate | Criterion (from [architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) and [D1 domain](../domains/01-powertrain-propulsion.md)) | Assessment for `ECU-PT-ISG` | Placement consequence |
|---|---|---|---|
| `G1` | Hard real-time / ASIL-D loop with sub-20 ms FTTI *(illustrative)* or HV isolation consequence | **Triggered.** Microsecond DESAT/OC hardware protection and tens-of-ms vehicle torque FTTI; HV shock isolation on HV ISG | Retain on `EDGE-LOCAL` MCU plus gate driver with hardware gate inhibit, independent supply, external watchdog and HV-LV barrier |
| `G2` | Regional I/O with 50–300 ms tolerance *(illustrative)*, QM/ASIL-B | **Not triggered** for torque loop; applies only to cabin/auxiliary cooling requests | No migration of inverter control to `ZCU-*` |
| `G3` | Cross-domain optimisation needing vehicle-wide state | **Partially triggered** for energy/regen policy | `ECU-PT-HCU`/`VCU` and `ECU-PT-BMS` set limits; ISG enforces local FOC and hardware protection autonomously |
| `G4` | Shared / split logic with supervisor | **Triggered** at HV-JB/BMS interlock and HCU torque command boundary | Safe torque supervision on `EDGE-LOCAL` ISG; `BMS`/`HV-JB` own contactors and HVIL; no Ethernet/CAN Ethernet in the gate-inhibit path |
| `G5` | Certified algorithm or supplier IP reuse requiring stable MCU and toolchain | **Triggered** for FOC, resolver decode and SiC/MOS gate-driver safety manual assumptions | Stable AUTOSAR CP R24-11 toolchain; SEooC-FFI assumptions from power-module and gate-driver safety manuals documented per variant |

### 1.2 Host, SoC class, stack and envelopes

| Attribute | Baseline / derivation | Notes |
|---|---|---|
| Host | `EDGE-LOCAL`, engine-front-end / belt-driven or crank-mounted inverter assembly; `EDGE` placement | Direct resolver, phase-current and DC-link sensing;HV variant galvanically isolated from 12 V and from HV bus |
| SoC class | `AURIX TC3x` lockstep MCU + isolated gate driver; **48 V BSG**: low-voltage MOS power stages; **HV ISG**: 400/800 V SiC power modules *(G-06 correction)* | SiC claimed only for HV variant; SiC short-circuit withstand 2–3 µs vs ~10 µs IGBT [S-37] |
| Stack | AUTOSAR Classic Platform R24-11, CAN FD (PT-CAN) with E2E Profile 4/11 and SecOC, UDS on DoCAN/DoIP, ISO 26262 hardware safety path, resolver/analogue acquisition | E2E Profile 4 for large/FD PDUs and Profile 11 for 8-byte PDUs [S-17][S-46]; SecOC [S-18]; no SOME/IP in torque loop [S-20] |
| Power / thermal envelope | 12 V electronics supply 9–16 V *(illustrative)*, cold-crank hold-up floor 6 V *(illustrative)*; control electronics 10–25 W steady / 45–70 W peak *(illustrative / assumption)*; junction < 125 deg C *(illustrative)*; 48 V BSG bus *(assumption)* or 400/800 V HV DC link *(illustrative)* | HV variant: UN R100 100 ohm/V DC and 500 ohm/V AC isolation [S-09], FMVSS 305 [S-10], active discharge <1 s after HVIL open [S-11]; the 48 V variant has no HV contactor/HVIL requirement |
| Memory / CPU budget | 2–4 MB Flash, 256–512 KB RAM *(assumption)*; ASIL-D task set <= 60 percent CPU at 100–200 µs current-loop and 5–10 ms torque-supervision cage *(assumption)* | Static allocation, bounded FOC and state machines, no dynamic memory in ASIL-D partition |
| Safety target | `ASIL-D` *(illustrative pending OEM HARA)* for unintended acceleration/reverse torque; `ASIL-C` for unintended braking torque; `ASIL-A` for loss of drive torque (inverter SG examples [S-04]) | ISO 26262-3 goal-based attribution [S-01]; power-device protection time separated from vehicle-level torque FTTI [S-03][S-04][S-05][S-10]; ISO 21448:2022 for regen/assist appropriateness |

### 1.3 Variant applicability

Variants follow [01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md) and D1 allocation:

| Variant | `ECU-PT-ISG` configuration *(assumption)* | Active SWC set and calibration |
|---|---|---|
| `VAR-CEV-001` (Compact EV) | **Not fitted** (pure BEV has no engine to crank); catalogue entry suppressed unless range-extender derivative | No SWCs instantiated; `ECU-PT-EAXLE`/`MCU` provide propulsion |
| `VAR-PSUV-001` (Premium SUV) | HV ISG with SiC inverter, 400/800 V DC link, crank/assist/regen, HVIL and active discharge *(illustrative)* | All 4 SWCs active; FOC field-weakening map, ASC/freewheeling safe state, BMS/HV-JB interlock |
| `VAR-CVAN-001` (Commercial van) | 48 V BSG with low-voltage MOS inverter, stop-start crank and moderate assist/regen; **no SiC and no HV contactors** (`G-06`) | All 4 SWCs active; 48 V DC-link regulation and low-voltage protection thresholds; HV-only branches disabled by signed variant |

**Trace:** `REQ-PT-CFG-001`..`004`, `REQ-PT-ISG-SAF-001`..`004`, `UC-ISG-01`..`07`, [web-evidence G-06](../web-evidence/01-powertrain-propulsion.md).

---
