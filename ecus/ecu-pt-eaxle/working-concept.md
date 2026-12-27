# ECU-PT-EAXLE Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-eaxle.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-eaxle.md).

## 1. ECU Working Concept, Placement and Envelope

`ECU-PT-EAXLE` is an optional next-generation dual-motor eAxle supervisor that coordinates two traction inverter/motor channels on one axle: axle torque split, differential lock / disconnect actuation, cross-motor torque plausibility and thermal derate arbitration. Production eAxles physically integrate motor, inverter and reducer in 3-in-1 or 5-in-1 housings, with torque split usually executed by `ECU-PT-VCU` or by paired inverters over deterministic CAN FD; therefore this dossier defines both the **supervised eAxle mode** and the **production fallback mode** where `ECU-PT-VCU` + two `ECU-PT-MCU` perform the split without a separate coordinator (gap `G-05`). The coordinator never bypasses ESC stability truncation or inverter hardware protection, and no SOME/IP or Ethernet message may close the torque loop.

**Working concept in one paragraph.** After secure boot and signed variant binding, the eAxle coordinator verifies E2E/SecOC freshness on the `ECU-PT-VCU` axle torque request, `ECU-CH-ESC` stability truncation, `ECU-PT-BMS` charge/discharge limits and both inverter actual-torque feedback channels. In `AXLE_SPLIT`, it allocates left/right or front/rear motor torque within per-motor capability, efficiency and adhesion bounds, commands differential lock or half-shaft disconnect only when speed and torque differentials are inside the calibrated envelope, and monitors cross-motor torque coherence, resolver plausibility and inverter fault words. On asymmetric adhesion, thermal cap, E2E loss or divergence beyond the calibrated tolerance band, it executes the fail-safe branch: zero or bounded torque demand to both inverters, unlock differential, request inverter safe torque off / active short / freewheeling as appropriate to the inverter safety concept, and report DTC/freeze frame. In production fallback mode, the same functions are executed by `ECU-PT-VCU` and the two `ECU-PT-MCU`, with this coordinator disabled at configuration load.

### 1.1 Placement gate G1–G5 decision for `ECU-PT-EAXLE`

| Gate | Criterion (from [architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md), applied in [D1 domain](../domains/01-powertrain-propulsion.md)) | Assessment for `ECU-PT-EAXLE` | Placement consequence |
|---|---|---|---|
| `G1` | Hard real-time / ASIL-D loop with vehicle-stability torque FTTI *(illustrative <=60 ms from sourced AURIX example)* | **Triggered** for supervised mode: cross-motor torque divergence and asymmetric adhesion can destabilise the vehicle | Retain on `EDGE-LOCAL` lockstep `AURIX TC4x` with CAN FD E2E/SecOC and independent watchdog; no Ethernet in the torque loop |
| `G2` | Regional I/O with 50–300 ms tolerance *(illustrative)*, QM/ASIL-B | **Not triggered** for axle split; applies to differential lock / disconnect solenoid driver where physically packaged in the axle | Differential lock actuator may be delegated locally if passive-safe on loss of command |
| `G3` | Cross-domain optimisation needing vehicle-wide state | **Triggered** for energy efficiency policy and predictive split | `HPC-CENTRAL` may supply advisory efficiency maps via SOME/IP with timeout fallback to local last-valid policy; it never issues fast torque commands (`G-15`) |
| `G4` | Shared / split logic with supervisor | **Triggered.** `ECU-PT-VCU` arbitrates driver demand and ESC truncation; two `ECU-PT-MCU` own inverter commutation and hardware protection | Coordinator receives bounded axle request, returns realised axle torque and fault state; ESC and inverter DESAT retain priority (`G-10`, `G-16`) |
| `G5` | Certified algorithm or supplier IP reuse requiring stable MCU and toolchain | **Triggered** for torque-vectoring observer and dual-channel safety monitor certified on a fixed CP toolchain | Keep stable AUTOSAR CP R24-11 `EDGE-LOCAL` platform; isolate HPC advisory services in a QM/ASIL-B partition |

### 1.2 Host, SoC class, stack and envelopes

| Attribute | Baseline / derivation | Notes |
|---|---|---|
| Host | `EDGE-LOCAL`, eAxle-mounted or powertrain-bay supervisor in supervised mode; disabled in production fallback mode | Baseline catalogue; dual CAN FD channels to `ECU-PT-MCU` A/B plus `ECU-PT-VCU`, `ECU-PT-BMS`, `ECU-CH-ESC` |
| SoC class | `AURIX TC4x` 32-bit lockstep automotive MCU + HSM *(illustrative selection from catalogue)* | Lockstep core and external watchdog for ASIL-D torque supervision; HSM for secure boot, SecOC and authenticated calibration |
| Stack | AUTOSAR Classic Platform R24-11, CAN FD with E2E Profile 4 (16-bit counter, 32-bit CRC, Data ID) and SecOC, AUTOSAR `EXP_AIPowertrain` fast/slow torque interfaces, UDS on DoCAN/DoIP, XCP for calibration | E2E/SecOC optional features bound per PDU per [AUTOSAR_FO_PRS_E2EProtocol.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) and [AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf), accessed 2026-12-26 |
| Torque / power envelope *(sourced production examples)* | 3-in-1 integrated eAxle scalable 60–350 kWp and 1000–6200 Nmp with 400 V/800 V options and up to ASIL-D series-proven software; dual-motor 5-in-1 integrates two motors, two inverters and one reducer with torque vectoring; distributed dual-inverter block supports >2×200 kW dual-channel peak *(sourced public product literature)* | These are production integration envelopes, not coordinator compute limits; `ECU-PT-EAXLE` supervises two inverter channels within their published capabilities |
| Power / thermal envelope | 12 V nominal LV supply, 9–16 V functional range *(illustrative)*; control electronics 10–25 W steady, 45–70 W peak *(assumption)*; operating -40..+85 deg C board, axle housing ambient up to +105 deg C *(illustrative)* | Cold-crank hold-up per `PWR-LV-CRITICAL`; standby aligned with ~100 µA buck class *(illustrative target)* |
| Memory / CPU budget | 2–4 MB Flash, 256–512 KB RAM *(assumption)*; ASIL-D task set <= 60 percent CPU load at 2 ms supervision cycle *(assumption)*; A/B OTA headroom 10–30 percent *(assumption)* | Static allocation only; no dynamic memory in ASIL-D partition |

### 1.3 Variant applicability

Variants follow [01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md) and D1 allocation:

| Variant | `ECU-PT-EAXLE` configuration *(assumption)* | Active SWC set and calibration |
|---|---|---|
| `VAR-CEV-001` (Compact EV) | **Production fallback active.** Single-motor 3-in-1 rear eAxle; split supervisor disabled; `ECU-PT-VCU` + one `ECU-PT-MCU` own axle torque | No split/diff-lock SWCs active; cross-motor plausibility disabled at signed config load |
| `VAR-PSUV-001` (Premium SUV) | Supervised dual-motor eAxle with independent left/right inverter channels, optional disconnect and torque vectoring, 800 V class HV bus *(illustrative)* | All 4 SWCs active; ESC priority arbitration, asymmetric-adhesion split, efficiency map from HPC advisory |
| `VAR-CVAN-001` (Commercial van) | Dual-motor axle or secondary axle with on-demand engagement for efficiency and fleet thermal endurance logging *(illustrative)* | `AxleSplit_SW`, `CrossMotorPlaus_SW`, `DerateSup_SW` active; `DiffLock_SW` configured for disconnect only where equipped |

**Trace:** `REQ-PT-FUN-002`, `REQ-PT-SAF-003`, `REQ-PT-PERF-003`, `UC-PT-05`, `UC-PT-13`; gap `G-05`.

---
