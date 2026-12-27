# ECU-PT-MCU Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-mcu.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-mcu.md).

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-PT-MCU` converts the HV DC-link energy delivered through `ECU-PT-HV-JB` into three-phase AC currents that produce the requested shaft torque of the traction permanent-magnet synchronous machine (PMSM). `ECU-PT-VCU` computes the driver wheel-torque request bounded by `ECU-PT-BMS` discharge/charge power limits and `ECU-CH-ESC` stability truncation, then issues an E2E-protected `PT_VCU_TorqueCmd` over PT-CAN FD. The inverter SWC chain performs, in order: (1) E2E CRC/counter and freshness validation plus SecOC authenticity check; (2) shaft angle/velocity acquisition from a resolver or encoder with plausibility monitoring; (3) torque-to-`Id`/`Iq` conversion including MTPA, field weakening and regeneration limits; (4) closed-loop current regulation with phase-decoupling and voltage/overmodulation limiting; (5) GTM-generated centroid-aligned PWM with deadtime and cross-conduction interlock; and (6) hardware-supervised gate-driver actuation with desaturation (DESAT), undervoltage lockout (UVLO), over-current and bridge-shoot-through trip paths [S14].

The safe state of `ECU-PT-MCU` is **safe torque off (STO)**: all six gate commands forced low, latch held until a diagnosed reset, and active discharge of the DC-link capacitors commanded through the discharge path when `BMS` opens the main contactors. A hardware interlock can force STO without software participation; a window watchdog and lockstep core monitor detect software divergence. The MCU reports realised torque, DC-link voltage, inverter baseplate/junction estimate and fault status back to `VCU`/`BMS` with E2E protection; on any ASIL-D violation, propulsion-unavailable is flagged to D2 brake control so friction braking takes over (`REQ-PT-SAF-008`).

**Diagram 1 — ECU working context (traces `REQ-PT-FUN-005`, `REQ-PT-IF-001`, `REQ-PT-SAF-008`).**

```mermaid
flowchart TD
  DRV["Driver pedal and selector"] --> VCU["ECU-PT-VCU torque arbiter"]
  ESC["ECU-CH-ESC stability truncation"] -- "Truncation over PT-CAN FD" --> VCU
  VCU -- "PT_VCU_TorqueCmd E2E Profile 4" --> MCU["ECU-PT-MCU ASIL-D inverter"]
  BMS["ECU-PT-BMS power limits and HVIL"] -- "PT_BMS_PowerLimits E2E Profile 4" --> MCU
  MCU --> FOC["FocTorqueCtl_SW"]
  MCU --> GATE["GateDriverDesatGuard_SW"]
  MCU --> THERM["ThermalDeratingDiag_SW"]
  FOC -- "Id Iq and voltage request" --> GATE
  THERM -- "Thermal torque cap" --> FOC
  GATE -- "STO and active discharge" --> PS["SiC or IGBT three-phase bridge"]
  HV["HV DC-link from HV-JB"] --> PS
  PS -- "U V W phase currents" --> MOT["Traction PMSM"]
  RES["Resolver and dual phase-current ADC"] -- "Angle speed and currents" --> FOC
  GATE -- "6 PWM plus deadtime" --> GD["Isolated 6-channel gate driver"]
  GD -- "Gate drive with DESAT UVLO OCP" --> PS
  GD -- "FLT_n and SPI fault word" --> GATE
  GATE -- "Fault and STO status" --> BMS
```

### 1.2 Placement gates G1–G5

| Gate | Criterion (domain baseline) | Consequence for `ECU-PT-MCU` |
|---|---|---|
| `G1` | Hard real-time or ASIL-D loop with FTTI < 20 ms *(illustrative)* or HV isolation consequence | **Retain `EDGE-LOCAL`.** Current-loop sampling and hardware DESAT trip sit in the microsecond-to-low-millisecond domain *(assumption)*; cannot ride a zonal or central scheduler. Independent LV supply, window watchdog and hard-wired HVIL/STO path required. |
| `G2` | Regional I/O with 50–300 ms tolerance *(illustrative)*, QM/ASIL-B | Not applicable to inverter control. Coolant pump/valve commands are emitted by `ECU-PT-TMS` via zone/HPC path; `ECU-PT-MCU` only supplies temperature and derate status. |
| `G3` | Vehicle-wide optimisation rather than deterministic closed loop | `HPC-CENTRAL` may supply energy/thermal policy through `ECU-PT-VCU`; `ECU-PT-MCU` keeps local torque/current authority and local thermal derate fallback if policy times out. |
| `G4` | Split primary logic and supervisor | `VCU` is the primary torque arbiter; `ECU-PT-EAXLE` (where fitted) provides cross-motor plausibility; `ECU-PT-BMS` retains independent HV disconnect authority. No Ethernet transport in the safety torque loop. |
| `G5` | Certified algorithm or supplier IP reuse requiring stable toolchain | Keep FOC, PWM, resolver decode and gate-driver protection SWCs on a certified AUTOSAR CP edge platform with fixed MCU and compiler version; recertification cost blocks migration to HPC. |

### 1.3 Host, SoC class and software stack

| Attribute | Baseline | Status / trace |
|---|---|---|
| Host | `EDGE-LOCAL`, inverter-integrated control board | [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §2; G1 |
| SoC class (representative, not mandated) | TriCore-class 32-bit ASIL-D automotive MCU with lockstep cores, GTM/timer unit, resolver/SENT/ADC front-end and HSM; paired with isolated 6-channel gate-driver IC | `AURIX TC4x + gate driver` *(illustrative selection)*; [S14] for the TC3xx inverter reference architecture |
| Safety element | Dual-core lockstep or diverse independent monitor core, FCCU, MBIST/LBIST, window watchdog, PMIC supply/clock supervision, HSM for secure boot and key storage | ASIL-D *(illustrative)*; `HWE-PT-004`, `REQ-PT-SEC-001` |
| Software stack | AUTOSAR Classic Platform (CP): ASW SWCs → RTE/VFB → BSW (Com, PduR, CanIf, Dem, Dcm, FiM, WdgM, EcuM, NvM, E2E Transformer, Crc, SecOC) → MCAL (ADC, GTM/PWM, SPI, DIO, CAN, WDG, MCU) plus Complex Driver for resolver and gate-driver SPI | [S4], [S5], [S7], [S14] |
| Powertrain bus | PT-CAN FD for `PT_VCU_TorqueCmd`, `PT_BMS_PowerLimits`, `PT_MCU_ActualTorque`, UDS/DoIP gateway route; hard-wired HVIL, STO and active-discharge lines | `REQ-PT-IF-001`, `REQ-PT-DIA-001` |
| Functional safety method | ISO 26262:2018 ASIL-D *(illustrative)*; HARA `HAZ-PT-001`, Safety Goal `SG-PT-001`, TSR `TSR-PT-001`, SSR `SSR-PT-001` | [S1], [S2], [S3] |
| Security method | ISO/SAE 21434 + UN R155/R156: HSM secure boot, signed calibration A/B slot, SecOC freshness on safety frames, UDS `0x27`/`0x29` access control | `REQ-PT-SEC-001`..`006` |

### 1.4 Power, thermal and HV envelope

| Parameter | Value | Basis |
|---|---|---|
| HV DC-link nominal class | 400 V or 800 V class *(illustrative)* | [01c powertrain domain](../../01c-sdv-zonal-architecture/domains/01-powertrain-propulsion.md) §8; *(illustrative)* |
| Control-electronics 12 V power | 10–25 W typical, 45–70 W peak *(illustrative)* | [01c powertrain domain](../../01c-sdv-zonal-architecture/domains/01-powertrain-propulsion.md) §9 |
| 12 V quiescent current | 3–8 mA *(illustrative)*, within D1 aggregate < 25 mA *(illustrative)* | Same §9 |
| Cooling path | Liquid cold-plate baseplate; gate-driver junction below 125 deg C *(illustrative)* | Same §9 |
| Under-hood ambient class | 105 deg C *(illustrative)*, at cold-plate flow boundary | `REQ-PT-ENV-001` |
| LV dip ride-through | Control electronics remain operational during cold-crank dip on `PWR-LV-CRITICAL` with hold-up capacitance *(assumption)* | `REQ-PT-ENV-005` |
| HV isolation resistance (vehicle requirement) | >= 100 ohm/V DC bus; >= 500 ohm/V AC bus where galvanically isolated; bonding resistance < 0.1 ohm at >= 0.2 A | [S9] para 5.1.2.2 and 5.1.3.1; [S10] |
| De-energisation after connector separation | <= 60 V DC or <= 30 V AC (rms) within 1 s | [S9] para 5.1.1.1(c), [S10] |
| ASIL-D hardware metric reference targets | SPFM >= 99 percent, LFM >= 90 percent, PMHF < 10 FIT (10^-8 /h) | [S15] interpretation of ISO 26262-5:2018; FMEDA confirmation pending |

### 1.5 Variant applicability

| Variant | `ECU-PT-MCU` role *(assumption)* | Topology and calibration consequence |
|---|---|---|
| `VAR-CEV-001` Compact EV | One active `ECU-PT-MCU` on rear or front eAxle | Single-motor FOC map, one torque/speed envelope, cost-bound gate-driver feature set, no cross-motor plausibility peer; `REQ-PT-CFG-001` |
| `VAR-PSUV-001` Premium SUV | Two `ECU-PT-MCU` instances (front and rear), each ASIL-D local | Dual-motor torque vectoring under `ECU-PT-EAXLE`/`AWD`, cross-inverter torque coherence check, MACsec-protected supervisory channel; `REQ-PT-CFG-002` |
| `VAR-CVAN-001` Commercial van | Optional single eAxle or absent when ICE-only; if absent, ECU not fitted | Duty-cycle thermal map with sustained hill-climb and high ambient soak; fleet diagnostics; `REQ-PT-CFG-003` |

---
