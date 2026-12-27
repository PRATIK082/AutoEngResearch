# ECU-PT-VCU Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-vcu.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-vcu.md).

## 1. ECU Working Concept, Placement and Envelope

`ECU-PT-VCU` is the **EDGE-LOCAL ASIL-D powertrain torque coordinator (PTC)** for all D1 variants. It acquires dual redundant driver pedal channels with inverse-slope plausibility, computes driver-requested wheel torque, and applies an **ordered safety gate chain**: pedal plausibility → `READY_TO_DRIVE` / HVIL / contactor state → `ECU-PT-BMS` discharge and regen power limits → `ECU-CH-ESC` stability truncation (`EscTqCluPtMaxFast`, `VlcTqWhlPtMax/Min`) → thermal and `HPC-CENTRAL` energy policy → actuator coherence. It distributes E2E/SecOC-protected **fast** and **slow** torque requests over CAN FD to `ECU-PT-MCU`, `ECU-PT-EAXLE`, `ECU-PT-ECM`, `ECU-PT-TCM`, `ECU-PT-PCM`, `ECU-PT-HCU` and `ECU-PT-ISG`. Following web-evidence gap `G-11`, **no SOME/IP message may close the torque loop**; SOME/IP on `ECU-PT-VCU` is strictly a supervisory policy and telemetry boundary signal-to-service translated and isolated by FFI from the CP torque path.

**Working concept in one paragraph.** After HSM-backed authenticated secure boot and signed variant binding, `VCU` validates E2E/SecOC freshness on dual pedal channels, BMS power limits and ESC truncation before asserting any nonzero torque request. Fast-path torque (ignition timing or inverter current) is bounded by the nearest stability and driver-intent limits; slow-path torque (air path, throttle, hybrid energy split) follows with manifold dynamics. Every safety-related PDU carries an AUTOSAR E2E profile selected by payload length (Profile 11 for <= 8-byte classic CAN, Profile 4 for larger CAN FD) plus SecOC MAC and freshness counter, and is checked by the receiving SWC before use. On pedal-channel divergence *(illustrative > 5 percent full scale for > 20 ms)*, E2E/SecOC failure, message ageing *(illustrative 20 ms)*, BMS power-limit zero, ESC truncation to zero or actuator torque deviation outside the calibrated tolerance band, `VCU` transitions to defined safe state **torque zero**, requests active discharge/HV safe state where applicable, and signals `PropulsionUnavailable` to `ECU-CH-ESC` for friction-blend handover. SOTIF hazards (correct-but-inappropriate torque and regen on low adhesion or low temperature) are addressed by `ISO 21448:2022` scenario analysis and calibrated torque tolerance per SAE 2023-01-0548.

### 1.1 Placement gate G1–G5 decision for `ECU-PT-VCU`

| Gate | Criterion (from [architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md), applied in [D1 domain](../domains/01-powertrain-propulsion.md)) | Assessment for `ECU-PT-VCU` | Placement consequence |
|---|---|---|---|
| `G1` | Hard real-time / ASIL-D loop with sub-20 ms FTTI *(illustrative)* or HV isolation consequence | **Triggered.** Unwanted propelled-wheel torque has a sourced example FTTI of <= 60 ms ([S-03]) with a 20 ms illustrative D1 allocation; pedal plausibility and torque-zero must not depend on Ethernet scheduling | Retain on `EDGE-LOCAL` lockstep `AURIX TC4x`-class MCU with independent supply, external watchdog and hard-wired safe-torque-off path |
| `G2` | Regional I/O with 50–300 ms tolerance *(illustrative)*, QM/ASIL-B | **Not triggered** for torque arbitration; applies only to zonal auxiliary relays | No ZCU hosting of torque arbitration |
| `G3` | Cross-domain optimisation needing vehicle-wide state | **Partially triggered** for energy and route policy only | `HPC-CENTRAL` provides advisory `PT.EnergyPolicy` / `PT.DriveModeState` over SOME/IP with **local last-valid-policy fallback** |
| `G4` | Shared / split logic with supervisor | **Triggered.** `VCU` is primary ASIL-D arbiter; `ESC`/`VDC` owns stability truncation priority; `HPC` is supervisory only | Explicit ordered gate chain and FFI; no Ethernet in torque loop (G-11, G-15) |
| `G5` | Certified algorithm or supplier IP reuse requiring stable MCU and toolchain | **Triggered.** Pedal plausibility, torque-tolerance monitor and fast/slow split are certified on fixed CP toolchain | Stable AUTOSAR CP R24-11 platform; isolate QM SOME/IP translation and OTA tasks by partition |

### 1.2 Host, SoC class, stack and envelopes

| Attribute | Baseline / derivation | Notes |
|---|---|---|
| Host | `EDGE-LOCAL` dedicated powertrain domain controller, `SHARED` supervision boundary with `HPC-CENTRAL` policy | Baseline catalogue `WEB-B VCU`; `AUTOSAR FO_TR_FEAT_00105` classifies Powertrain as a Classic Platform feature [S-20] |
| SoC class | `AURIX TC4x`-class 32-bit lockstep automotive MCU + HSM *(illustrative selection from catalogue)* | Lockstep core, program-flow monitoring, external watchdog and PMIC voltage window for ASIL-D |
| Stack | AUTOSAR Classic Platform R24-11, CAN FD PT-CAN with E2E Profile 4/11 and SecOC, `ara::com` SOME/IP only behind Signal-to-Service supervisor gateway, UDS on DoCAN/DoIP via `ECU-NW-CGW` | `EXP_AIPowertrain` fast/slow torque requests [S-15]; AP SOME/IP + SD + E2E as separate layers [S-19][S-47] |
| Power / thermal envelope | 12 V nominal, 9–16 V functional range *(illustrative)*; 6–18 W steady *(illustrative catalogue)*; cold-crank hold-down to 6 V *(assumption)*; under-hood 105 deg C ambient class *(illustrative)* | µA-class SBC standby target *(assumption, G-14)*; hold-up capacitance on `PWR-LV-CRITICAL` |
| Memory / CPU budget | 2–4 MB Flash, 256–512 KB RAM *(assumption)*; ASIL-D task set <= 40 percent CPU at 10 ms cycle *(assumption)*; 10–30 percent headroom for OTA A/B slots | Static allocation; no dynamic memory in ASIL-D torque partition |
| Safety target | ASIL-D *(illustrative pending OEM HARA)* for `SG-PT-001` no unintended positive drive torque | ISO 26262-3 assigns ASIL to safety goals (G-01); torque FTTI sourced example <= 60 ms [S-03] vs 20 ms illustrative D1 split |

### 1.3 Variant applicability

| Variant | `ECU-PT-VCU` configuration *(assumption)* | Active torque targets and policy |
|---|---|---|
| `VAR-CEV-001` (Compact EV) | Single-motor BEV; fast/slow torque to `ECU-PT-MCU` or `ECU-PT-EAXLE`; battery-first regen limit | `VCU`, `BMS`, `MCU`/`EAXLE`, `ESC`; no ICE targets; simplified energy policy |
| `VAR-PSUV-001` (Premium SUV) | Dual-motor eAxle + optional hybrid `HCU`/`ISG`; ESC truncation and MACsec SOME/IP supervisory policy | All torque targets active; AWD/EAXLE split advisory; HPC energy policy with local fallback |
| `VAR-CVAN-001` (Commercial van) | ICE or mild-hybrid torque coordination via `ECM`, `TCM`, `PCM`, `ISG`; fleet durability and OBD-constrained derate | Fast ignition-timing path and slow air-path path per `EXP_AIPowertrain`; no HV contactor path on pure ICE |

**Trace:** `REQ-PT-VCU-CFG-001`..`003`, `REQ-PT-CFG-001`..`006`, `UC-PT-01`, `UC-PT-03`, `UC-PT-08`, `UC-PT-11`..`13`.

---
