# ECU-PT-MCU ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-mcu.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-mcu.md).

# ECU-PT-MCU — Traction Motor Control Unit / Inverter Deep Dossier

**Level:** `DOM` / `SYS.1` / `SYS.2` / `HWE` / `SWE.1` / `SWE.2` / `SWE.3` / `SWE.4`  
**Status:** Approved — ECU derivation baseline; ECU-specific HARA, FMEDA and calibration targets remain open (see `## Reality Cross-Check`)  
**Branch / date:** `research/domain-ecu-vmodel-deep-research`, 2026-12-26  
**Canonical ID:** `ECU-PT-MCU` (USER-05) in [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §2; parent derivation [01-powertrain-propulsion.md](../domains/01-powertrain-propulsion.md)  
**Governing documents:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [ADR-005](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md), [01d README](../README.md)  
**Toolchain (plain-code references; local-only):** GitHub Spec Kit `specify` 1.5.1 with `spec-kit-v-model` v0.7.2 using `REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP` IDs, `**Status**: Approved` gates and bidirectional traceability.

All numeric thresholds, ASIL assignments, FTTI values, currents, power figures, temperatures and calibration limits not directly quoted from a cited standard are *(illustrative)* or *(assumption)* pending OEM HARA, supplier FMEDA and bench measurement. `ECU-PT-MCU` is the actuator-level ASIL-D safety core of the electric drive: no zone controller or central compute partition is granted inverter gate authority.

---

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

## 2. Use Cases (UC-MCU-01..UC-MCU-07)

| Use case | Actor | Trigger | Precondition | Postcondition | Safe state | Traced IDs / variants |
|---|---|---|---|---|---|---|
| `UC-MCU-01` E2E-protected torque and regen execution | Driver, `ECU-PT-VCU` | `PT_VCU_TorqueCmd` cycle in `READY`/`DRIVE` | Secure boot done, HVIL closed, DC-link within window, E2E counter aligned | FOC tracks positive or negative torque within calibrated error band; `PT_MCU_ActualTorque` reported | STO, torque zero, `U0293` / `P1Axx` freeze frame | `REQ-PT-FUN-005`, `REQ-PT-IF-001`; all electrified variants |
| `UC-MCU-02` HV energisation and DC-link precharge supervision | Driver, `ECU-PT-BMS`, `ECU-PT-HV-JB` | IG_ON / PEPS start request | HVIL closed, insulation OK, active discharge off | DC-link converges within calibrated window; gate driver armed only after `HV_READY` | STO retained, discharge active, `P0AA6` | `UC-PT-02`, `REQ-PT-FUN-003`; electrified variants |
| `UC-MCU-03` Desaturation / shoot-through hardware trip | Power stage, gate driver | Phase bridge short, cross-conduction or DESAT threshold crossed *(illustrative)* | PWM active, blanking window configured | Hardware FLT_n asserts, PWM disabled in hardware, STO latch set | STO latch + active discharge + `P0A93`/`P1Axx` | `REQ-PT-PERF-003`, `UC-MCU-01`; all electrified variants |
| `UC-MCU-04` Thermal derating and coolant-loss handling | `ECU-PT-TMS`, coolant loop | Junction estimate or baseplate/cold-plate NTC exceeds derate setpoint *(illustrative)* | Thermal model initialised, NTC plausibility OK | Torque/power cap reduced in stages; driver warning via `VCU` | Overtemp stop: STO + contactor open request; `P0A93` | `UC-PT-08`, `REQ-PT-DIA-005`; all electrified variants |
| `UC-MCU-05` Resolver or phase-current plausibility fault | Resolver, ADC, wiring | Angle/speed discontinuity, sinusoid amplitude loss, phase-current offset beyond band *(illustrative)* | Motor spinning or stationary calibration valid | Safe angle fallback suppressed; torque inhibited | STO, no open-loop commutation, `P1Axx` | `REQ-PT-SAF-005`, `UC-PT-01`; all electrified variants |
| `UC-MCU-06` Cold-crank LV dip and supply recovery | Power supply eFuse | Crank dip or 12 V jump-start | Hold-up capacitance healthy, `PWR-LV-CRITICAL` monitored | No gate glitch; post-dip self-test of ADC/PWM/gate driver passes | Torque inhibit until supply and isolation verify; `U0100` if bus lost | `UC-PT-11`, `REQ-PT-ENV-005`; all variants with HV |
| `UC-MCU-07` Workshop diagnostics, signed calibration and security containment | Authorised tester, OTA backend | UDS `0x10 0x03`, `0x31` routine, signed A/B image, or SecOC replay | HV de-energised for routines; `0x27`/`0x29` passed; HSM keys provisioned | DID/RID read-write complete; signed calibration activated or rolled back; replay frames dropped | Last known-good slot, propulsion inhibited until torque/inverter maps verify | `UC-PT-12`, `UC-PT-13`, `REQ-PT-SEC-005`; all electrified variants |

---

## 3. Mandatory Requirement Types (8 Structured Groups, 29 Rows)

Each row uses the eight-column record format of the [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and cites canonical `ECU-PT-*` IDs from the [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) and parent [domain derivation](../domains/01-powertrain-propulsion.md).

### 3.1 Functional requirements (`REQ-MCU-FUN-*`)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-MCU-FUN-001` | `SYS.2` / `SWE.1` | `ECU-PT-MCU` shall execute field-oriented current control with resolver feedback and gate-driver DESAT/UVLO hardware shutdown | Traction inverter must self-protect faster than software loops [S14] | ASIL-D *(illustrative)* / P0 | `REQ-PT-FUN-005`; `ECU-PT-MCU`, `ECU-PT-EAXLE` | `STP-MCU-002`, `ITP-MCU-001` | `UC-MCU-01`, `UC-MCU-03` |
| `REQ-MCU-FUN-002` | `SWE.1` | `FocTorqueCtl_SW` shall convert E2E-validated shaft torque request into `Id`/`Iq` references using MTPA below base speed and field weakening above base speed, with regeneration torque bounded by `PT_BMS_PowerLimits` | Single coherent torque-to-current law prevents overcurrent and reverse-torque conflict | ASIL-D *(illustrative)* / P0 | `REQ-PT-FUN-001`, `REQ-PT-FUN-002`; `ECU-PT-MCU`, `ECU-PT-VCU` | `ITP-MCU-001`, `UTP-MCU-001` | `UC-MCU-01` |
| `REQ-MCU-FUN-003` | `SWE.1` | `GateDriverDesatGuard_SW` shall generate six centroid-aligned PWM channels with configurable deadtime and cross-conduction interlock, and shall latch STO on any gate-driver fault word or hardware FLT_n assertion | Deadtime plus mutual interlock plus DESAT forms a layered bridge-short defence [S14] | ASIL-D *(illustrative)* / P0 | `REQ-PT-FUN-005`; `ECU-PT-MCU` | `STP-MCU-002`, `ITP-MCU-002`, `UTP-MCU-002` | `UC-MCU-03` |

### 3.2 Performance / timing requirements (`REQ-MCU-PERF-*`)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-MCU-PERF-001` | `SYS.2` / `SWE.2` | Inverter current-control task shall execute at 10–20 kHz PWM *(illustrative)* with current-loop runnable period <= 100 us *(illustrative)* and WCET below 40 percent of its period *(illustrative)* | Current loop must settle within a fraction of the electrical time constant | ASIL-D *(illustrative)* / P0 | `REQ-PT-PERF-006`; `ECU-PT-MCU` | `ITP-MCU-002`, `UTP-MCU-002` | `UC-MCU-01` |
| `REQ-MCU-PERF-002` | `HWE` / `SWE.3` | Phase-current deviation above 10 percent of request for more than 5 ms *(illustrative)*, or DESAT/UVLO assertion, shall trip the gate driver in hardware independent of the application runnable | Commutation faults need microsecond-to-low-millisecond reaction *(assumption)*; confirms [S14] layered shutdown | ASIL-D *(illustrative)* / P0 | `REQ-PT-PERF-003`; `ECU-PT-MCU` | `STP-MCU-002`, `ITP-MCU-002` | `UC-MCU-03` |
| `REQ-MCU-PERF-003` | `SWE.1` | `PT_VCU_TorqueCmd` message age exceeding 20 ms *(illustrative)* or E2E sequence loss beyond configured `MaxDeltaCounter` shall force STO within 10 ms *(illustrative)* | AUTOSAR E2E detects loss/repetition but does not guarantee actuality [S6]; receiver must implement timeout | ASIL-D *(illustrative)* / P0 | `REQ-PT-PERF-002`, `REQ-PT-SAF-005`; `ECU-PT-VCU`, `ECU-PT-MCU` | `ITP-MCU-001`, `STP-MCU-001` | `UC-MCU-01`, `UC-MCU-07` |

### 3.3 Safety requirements (`REQ-MCU-SAF-*`, ISO 26262 ASIL / FTTI / safe state)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-MCU-SAF-001` | `SYS.1` | Inherit Safety Goal `SG-PT-001`: no unintended positive drive torque exceeding driver demand shall occur (HARA `HAZ-PT-001`, FTTI 20 ms *(illustrative)*) | ISO 26262:2018 Part 3 HARA safety goal [S1]; electrical-shock and thermal hazards are treated separately under UN R100 / ISO 6469-3 | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-001`; `ECU-PT-MCU`, `ECU-PT-VCU` | `ATP-MCU-001`, `STP-MCU-001` | `UC-MCU-01` |
| `REQ-MCU-SAF-002` | `SYS.2` | TSR for the inverter: independent torque-limit supervision shall verify commanded `Id`/`Iq` and realised phase currents against the pulse-count/wheel-speed plausibility envelope and force STO on divergence | Detect single-point current-sense, PWM or calculation faults before excess shaft torque [S2] | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-005`, `REQ-PT-SAF-006`; `ECU-PT-MCU` | `STP-MCU-002`, `ITP-MCU-002` | `UC-MCU-01`, `UC-MCU-05` |
| `REQ-MCU-SAF-003` | `HWE` | Hardware safety mechanisms shall include lockstep core, independent window watchdog, PMIC voltage/clock monitor, hard-wired HVIL and STO, DESAT/UVLO/OCP comparators, and dual-inverted safety-enable storage | ASIL-D hardware architectural metrics require high single-point and latent fault coverage [S2], [S15] | ASIL-D *(illustrative)* / P0 | `HWE-PT-002`, `HWE-PT-004`, `REQ-PT-SAF-006`; `ECU-PT-MCU` | `STP-MCU-002`, `STP-MCU-004` | `UC-MCU-03`, `UC-MCU-06` |
| `REQ-MCU-SAF-004` | `SWE.1` | SSR `SSR-PT-001`: E2E CRC/counter/Data ID and freshness shall be verified before any torque command reaches the PWM peripheral; failure shall hold the last safe state (STO) | AUTOSAR E2E Profile 4 is detection only; consumer provides reaction [S4], [S6] | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-005`; `ECU-PT-MCU`, `ECU-PT-VCU` | `ITP-MCU-001`, `UTP-MCU-001` | `UC-MCU-01`, `UC-MCU-07` |
| `REQ-MCU-SAF-005` | `SWE.3` / `SWE.4` | Safety enables shall use dual-inverted `enable` / `enable_inv` storage with independent read-back before gate release, and MISRA C:2025-bounded runnables with no dynamic allocation | Detect stuck-at faults in safety storage and avoid systematic timing faults | ASIL-D *(illustrative)* / P0 | `SWE4-PT-003`, `REQ-PT-SAF-006`; `ECU-PT-MCU` | `UTP-MCU-001`, `UTP-MCU-002` | `UC-MCU-01`, `UC-MCU-03` |
| `REQ-MCU-SAF-006` | `SYS.1` | Defined safe state on any ASIL-D inverter fault shall be STO plus active discharge request and propulsion-unavailable flag to D2 brake control | `REQ-PT-SAF-008` handover to friction braking | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-008`; `ECU-PT-MCU`, `ECU-PT-HV-JB` | `ATP-MCU-001`, `STP-MCU-002` | `UC-MCU-03`, `UC-MCU-04` |

### 3.4 Security requirements (`REQ-MCU-SEC-*`, ISO/SAE 21434 / UN R155 / SecOC / MACsec / TLS)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-MCU-SEC-001` | `SYS.2` | `ECU-PT-MCU` shall perform HSM-anchored authenticated secure boot and reject unsigned inverter calibration or OTA images | UN R156 SUMS and ISO/SAE 21434 secure boot | SEC P0 | `REQ-PT-SEC-001`; `ECU-PT-MCU` | `STP-MCU-004`, `ITP-MCU-003` | `UC-MCU-07` |
| `REQ-MCU-SEC-002` | `SWE.2` | Safety-related CAN FD frames consumed by `ECU-PT-MCU` shall carry AUTOSAR SecOC authenticity and freshness; `VAR-PSUV-001` supervisory Ethernet traffic shall use MACsec | Prevent spoofed torque command or thermal-policy injection | SEC P0 | `REQ-PT-SEC-002`; `ECU-PT-MCU`, `ECU-PT-VCU` | `STP-MCU-004`, `ITP-MCU-003` | `UC-MCU-07` |
| `REQ-MCU-SEC-003` | `SWE.1` | Inverter calibration write `0x2E` and routine `0x31` shall require UDS `0x27` SecurityAccess, or `0x29` SecureAccess where supported, with security-event logging | ISO 14229-1 diagnostic access control | SEC P0 | `REQ-PT-SEC-003`; `ECU-PT-MCU` | `ITP-MCU-003`, `UTP-MCU-002` | `UC-MCU-07` |
| `REQ-MCU-SEC-004` | `SYS.2` | Calibration shall not be flashable in `READY` or `HV_PRECHARGE`; failed signature, boot or A/B activation shall roll back to the last known-good slot with anti-rollback counter | UN R156 authenticated update and rollback | SEC P0 | `REQ-PT-SEC-005`; `ECU-PT-MCU` | `STP-MCU-004`, `ITP-MCU-003` | `UC-MCU-07` |

### 3.5 Diagnostics requirements (`REQ-MCU-DIA-*`, UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-MCU-DIA-001` | `SWE.1` | `ECU-PT-MCU` shall support UDS ISO 14229-1 `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x3E` over DoIP via the central gateway or CAN FD for legacy benches *(illustrative service set)* | Common workshop access | QM / P1 | `REQ-PT-DIA-001`; `ECU-PT-MCU` | `ITP-MCU-003` | `UC-MCU-07` |
| `REQ-MCU-DIA-002` | `SWE.1` | Inverter DTCs `P0A93`, `U0293`, `U0100`, `P0AA6` and `P1Axx` *(illustrative OEM-specific range)* shall store freeze frame with torque request, resolved angle, DC-link voltage, phase currents, junction estimate and E2E counter state | Root-cause analysis of safety events | ASIL-D *(illustrative)* / P1 | `REQ-PT-DIA-005`; `ECU-PT-MCU` | `ITP-MCU-003`, `STP-MCU-002` | `UC-MCU-03`, `UC-MCU-04` |
| `REQ-MCU-DIA-003` | `SWE.2` | Dem event debounce, DTC aging and FiM denials shall be coordinated so QM diagnostic tasks cannot mask or delay ASIL-D STO transitions | Freedom from interference between diagnostics and control | ASIL-D *(illustrative)* / P0 | `REQ-PT-DIA-006`, `REQ-PT-SAF-007`; `ECU-PT-MCU` | `ITP-MCU-003`, `UTP-MCU-002` | `UC-MCU-07` |

### 3.6 Configuration / variant requirements (`REQ-MCU-CFG-*`)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-MCU-CFG-001` | `DOM` / `SYS.1` | Variant-bound calibration shall select single-motor (`VAR-CEV-001`), dual-motor front/rear role (`VAR-PSUV-001`), or non-fitted (`VAR-CVAN-001` ICE) inverter parameters at secure boot from signed data | Prevent cross-variant power-stage mismatch | ASIL-D *(illustrative)* / P0 | `REQ-PT-CFG-001`..`003`, `REQ-PT-CFG-006`; `ECU-PT-MCU` | `ATP-MCU-001`, `STP-MCU-004` | `UC-MCU-01` |
| `REQ-MCU-CFG-002` | `SWE.2` | Mismatch between inverter current/speed limits, `ECU-PT-BMS` pack limits and `ECU-PT-VCU` pedal/torque map shall inhibit `READY` | Prevent cross-variant calibration mixture | ASIL-D *(illustrative)* / P0 | `REQ-PT-CFG-006`; `ECU-PT-MCU`, `ECU-PT-VCU`, `ECU-PT-BMS` | `ITP-MCU-003` | `UC-MCU-02`, `UC-MCU-07` |

### 3.7 Interface requirements (`REQ-MCU-IF-*`)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-MCU-IF-001` | `SWE.2` | `PT_VCU_TorqueCmd` on PT-CAN FD shall carry wheel/shaft torque in Nm, speed limit in rpm and torque-limit flags, IEC 60559 little-endian with AUTOSAR E2E Profile 4 (16-bit Length, 16-bit Counter, 32-bit CRC polynomial 0xF4ACFB13, 32-bit Data ID) *(illustrative signal layout; profile fields sourced from [S8])* | Deterministic shared interpretation and corruption detection | ASIL-D *(illustrative)* / P0 | `REQ-PT-IF-001`; `ECU-PT-VCU`, `ECU-PT-MCU` | `ITP-MCU-001`, `STP-MCU-001` | `UC-MCU-01` |
| `REQ-MCU-IF-002` | `SWE.2` | `PT_BMS_PowerLimits` shall carry charge/discharge power in kW, pack voltage in V, SOC in percent and max cell temperature in deg C, little-endian with E2E Profile 4/11 *(illustrative layout)* | Common energy envelope for regen and drive caps | ASIL-D *(illustrative)* / P0 | `REQ-PT-IF-002`; `ECU-PT-BMS`, `ECU-PT-MCU` | `ITP-MCU-001` | `UC-MCU-01`, `UC-MCU-04` |
| `REQ-MCU-IF-003` | `SWE.2` | `PT_MCU_ActualTorque` shall report realised torque in Nm, DC-link voltage in V, inverter temperature in deg C, STO state and E2E status at 10 ms *(illustrative)* cycle; resolver/ADC raw channels are internal to the ECU | Closed-loop supervision by `VCU`/`EAXLE` and workshop visibility | ASIL-D *(illustrative)* / P0 | `REQ-PT-IF-001`, `REQ-PT-DIA-005`; `ECU-PT-MCU`, `ECU-PT-EAXLE` | `STP-MCU-001`, `ITP-MCU-002` | `UC-MCU-01`, `UC-MCU-04` |
| `REQ-MCU-IF-004` | `HWE` / `SWE.2` | Hard-wired HVIL loop, STO enable line and active-discharge command shall bypass CAN FD, Ethernet and the application scheduler; gate-driver FLT_n and SPI fault word are sampled by the safety monitor | Hardware trip cannot depend on bus availability | ASIL-D *(illustrative)* / P0 | `REQ-PT-PERF-004`, `REQ-PT-FUN-005`; `ECU-PT-MCU`, `ECU-PT-HV-JB` | `STP-MCU-002` | `UC-MCU-03`, `UC-MCU-06` |

### 3.8 Environmental / EMC / thermal / power requirements (`REQ-MCU-ENV-*`)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-MCU-ENV-001` | `HWE` | Inverter control electronics shall withstand 105 deg C ambient class with liquid-cold-plate baseplate and gate-driver junction below 125 deg C *(illustrative)* | Under-hood and power-module thermal soak | ASIL-D *(illustrative)* / P1 | `REQ-PT-ENV-001`; `ECU-PT-MCU` | `STP-MCU-002` | `UC-MCU-04` |
| `REQ-MCU-ENV-002` | `HWE` | Inverter HV enclosure and harness shall meet UN R10 EMC immunity and UN R100 direct/indirect contact, isolation resistance and water-exposure requirements | SiC switching EMI and HV shock prevention [S9], [S10] | QM / ASIL-D interface *(illustrative)* / P0 | `REQ-PT-ENV-002`, `REQ-PT-ENV-006`; `ECU-PT-MCU` | `ATP-MCU-002`, `STP-MCU-003` | `UC-MCU-03`, `UC-MCU-06` |
| `REQ-MCU-ENV-003` | `HWE` | Control electronics shall remain operational during cold-crank LV dip on `PWR-LV-CRITICAL` with hold-up capacitance and auxiliary shedding *(assumption)* | No gate glitch or contactor chatter during crank dip | ASIL-D *(illustrative)* / P0 | `REQ-PT-ENV-005`; `ECU-PT-MCU` | `STP-MCU-002`, `ITP-MCU-002` | `UC-MCU-06` |
| `REQ-MCU-ENV-004` | `HWE` | Inverter electronics shall meet LV 124 electrical environmental test classes and 3–8 mA *(illustrative)* quiescent current contribution | Component electrical robustness and parked-energy budget | QM / P2 | `REQ-PT-ENV-003`, `REQ-PT-ENV-004`; `ECU-PT-MCU` | `STP-MCU-002`, `ATP-MCU-002` | `UC-MCU-06` |

---

## 4. V-Model Chain (DOM -> SWE.4) and Paired Verification

### 4.1 Bidirectional level spine

| Level | Forward ID | Back-trace / parent ID | Work product | Paired verification ID | Gate |
|---|---|---|---|---|---|
| `DOM` | `DOM-MCU-001` | `REQ-PT-FUN-005`, `REQ-PT-CFG-001` | Inverter domain intent, variant envelope, HV regulatory scope | `ATP-MCU-001`, `ATP-MCU-002` | `**Status**: Approved` |
| `SYS.1` | `SYS1-MCU-001` | `DOM-MCU-001` | Stakeholder requirements, Safety Goal `SG-PT-001`, HARA `HAZ-PT-001` [S1] | `ATP-MCU-001` | `**Status**: Approved` |
| `SYS.2` | `SYS2-MCU-001` | `SYS1-MCU-001` | TSR, FTTI split, CAN FD/hard-wired allocation, architecture `ARCH-MCU-001` | `STP-MCU-001`, `STP-MCU-002` | `**Status**: Approved` |
| `HWE` | `HWE-MCU-001` | `SYS2-MCU-001` | Hardware requirements `HWE.1`–`HWE.3`: resolver, shunts, gate driver, DESAT, PMIC, HSM [S2] | `STP-MCU-002` | `**Status**: Approved` |
| `SWE.1` | `SWE1-MCU-001` | `SYS2-MCU-001`, `HWE-MCU-001` | Software requirements `SSR-PT-001`, E2E/freshness, plausibility, safe-state reaction | `ITP-MCU-001` | `**Status**: Approved` |
| `SWE.2` | `SWE2-MCU-001` | `SWE1-MCU-001` | SWC partitioning, AUTOSAR CP layers, RTE/VFB, core/task allocation | `ITP-MCU-002`, `ITP-MCU-003` | `**Status**: Approved` |
| `SWE.3` | `SWE3-MCU-001` | `SWE2-MCU-001` | Module design `MOD-MCU-001`..`003`: runnables, state machines, filters, return codes | `UTP-MCU-001` | `**Status**: Approved` |
| `SWE.4` | `SWE4-MCU-001` | `SWE3-MCU-001` | MISRA C:2025 code-level guards, static allocation, dual-inverted enable | `UTP-MCU-002` | `**Status**: Approved` |

### 4.2 Functional / algorithmic chain

| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| `SYS.1` | `SYS1-MCU-001` | Requested shaft torque shall be delivered within driver demand and HV energy envelope | `REQ-PT-FUN-001`, `REQ-PT-FUN-005`; `ECU-PT-MCU` | `ATP-MCU-001` |
| `SYS.2` | `SYS2-MCU-001` | Allocate torque-to-current conversion, current loop and PWM generation to `ECU-PT-MCU` with 10 ms command cycle *(illustrative)* | `REQ-MCU-FUN-001`, `REQ-MCU-PERF-001`; `ECU-PT-MCU` | `STP-MCU-001` |
| `HWE` | `HWE-MCU-002` | Resolver excitation and dual shunt/ADC phase-current sensing, 6-channel isolated gate driver with DESAT/UVLO | `REQ-MCU-FUN-003`, `REQ-MCU-IF-004`; `ECU-PT-MCU` | `STP-MCU-002` |
| `SWE.1` | `SWE1-MCU-001` | Require E2E/CRC/counter/freshness check, resolver plausibility, MTPA/field-weakening limits and STO on divergence | `REQ-MCU-SAF-004`, `REQ-MCU-PERF-003`; `ECU-PT-MCU` | `ITP-MCU-001` |
| `SWE.2` | `SWE2-MCU-001` | Partition `FocTorqueCtl_SW`, `GateDriverDesatGuard_SW`, `ThermalDeratingDiag_SW` with RTE ports to Com/Dem/Dcm/NvM | `REQ-MCU-IF-001`..`003`; `ECU-PT-MCU` | `ITP-MCU-002` |
| `SWE.3` | `SWE3-MCU-001` | `FocTorqueCtl_Run` applies ordered gates and d/q PI control; `DesatGuard_Run` applies trip latch; `ThermalDiag_Run` maps junction estimate to torque cap | `MOD-MCU-001`..`003`; `ECU-PT-MCU` | `UTP-MCU-001` |
| `SWE.4` | `SWE4-MCU-001` | Static lookup tables, bounded PI integrators, dual-inverted gate enable, CRC before PWM write, Dem report on fault | `REQ-MCU-SAF-005`; `ECU-PT-MCU` | `UTP-MCU-002` |

### 4.3 Safety chain (ISO 26262)

| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| `SYS.1` | `HAZ-PT-001` / `SG-PT-001` | No unintended drive torque; define STO as inverter safe state | ASIL-D *(illustrative)* / 20 ms *(illustrative)* | `REQ-MCU-SAF-001`, `REQ-PT-SAF-001`; `ECU-PT-MCU` | `ATP-MCU-001` |
| `SYS.2` | `SYS2-MCU-002` | TSR for E2E-checked torque command, torque/current plausibility and independent STO path | ASIL-D *(illustrative)* / 10 ms STO *(illustrative)* | `REQ-MCU-SAF-002`, `REQ-PT-SAF-005`; `ECU-PT-MCU` | `STP-MCU-001`, `STP-MCU-002` |
| `HWE` | `HWE-MCU-003` | Lockstep core, window watchdog, PMIC monitor, hard-wired HVIL/STO, DESAT/UVLO/OCP comparators, passive discharge | ASIL-D *(illustrative)* / hardware trip < 5 ms *(illustrative)* | `REQ-MCU-SAF-003`, `REQ-MCU-PERF-002`; `ECU-PT-MCU` | `STP-MCU-002` |
| `SWE.1` | `SWE1-MCU-002` | SSR for CRC/counter/freshness, resolver amplitude and current-offset plausibility, FFI from QM diagnostics | ASIL-D *(illustrative)* / reaction < 10 ms *(illustrative)* | `REQ-MCU-SAF-004`, `REQ-PT-SAF-007`; `ECU-PT-MCU` | `ITP-MCU-001` |
| `SWE.2` | `SWE2-MCU-002` | ASIL-D control core isolated from QM Dem/Dcm/XCP/OTA by OS-Application MPU and timing protection [S6] | ASIL-D / QM *(illustrative)* | `REQ-MCU-DIA-003`; `ECU-PT-MCU` | `ITP-MCU-002` |
| `SWE.3` | `SWE3-MCU-002` | Debounced fault detection, dual-inverted gate enable, trip-latch state machine in `GateDriverDesatGuard_SW` | ASIL-D *(illustrative)* | `REQ-MCU-SAF-005`; `ECU-PT-MCU` | `UTP-MCU-001` |
| `SWE.4` | `SWE4-MCU-002` | MISRA C:2025 guards: no dynamic allocation, bounded loops, inverted-enable agreement, CRC check before PWM register write | ASIL-D *(illustrative)* | `REQ-MCU-SAF-005`; `ECU-PT-MCU` | `UTP-MCU-002` |

### 4.4 Non-functional / interface chain

| Level | ID | Timing / interface / resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| `SYS.1` | `SYS1-MCU-002` | Torque response and STO bounded at worst-case temperature, DC-link and LV supply | `REQ-MCU-PERF-001`; `ECU-PT-MCU` | `ATP-MCU-001`, `ATP-MCU-002` |
| `SYS.2` | `SYS2-MCU-003` | PT-CAN FD 2–10 ms command cycle, 10 ms status cycle, hard-wired STO/HVIL bypass *(illustrative)* | `REQ-MCU-IF-001`, `REQ-MCU-IF-003`, `REQ-MCU-IF-004` | `STP-MCU-001`, `STP-MCU-002` |
| `SWE.1` | `SWE1-MCU-003` | Signal units, little-endian byte order, E2E Profile 4 fields [S8], timeout reaction | `REQ-MCU-IF-001`..`004` | `ITP-MCU-001` |
| `SWE.2` | `SWE2-MCU-003` | RTE/VFB ports, core allocation, WCET < 40 percent task period *(illustrative)* | `REQ-MCU-PERF-001`; `ECU-PT-MCU` | `ITP-MCU-002` |
| `SWE.3` | `SWE3-MCU-003` | Fixed-size ring buffers for E2E counters, bounded PI/clarke-park transforms, static calibration maps | `REQ-MCU-PERF-001`; `ECU-PT-MCU` | `UTP-MCU-001` |
| `SWE.4` | `SWE4-MCU-003` | Static allocation, explicit initialisation, compile-time constant table bounds | `REQ-MCU-SAF-005`; `ECU-PT-MCU` | `UTP-MCU-002` |

### 4.5 Hardware and domain chain

| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| `DOM` | `DOM-MCU-002` | Variant envelope selects one or two `ECU-PT-MCU` instances and HV bus class | `REQ-MCU-CFG-001`; `ECU-PT-MCU` | `ATP-MCU-001` |
| `SYS.1` | `SYS1-MCU-003` | UN R100 electric powertrain safety, UN R10 EMC, LV 124 electrical environment | `REQ-MCU-ENV-002`, `REQ-MCU-ENV-004`; `ECU-PT-MCU` | `ATP-MCU-002` |
| `SYS.2` | `SYS2-MCU-004` | G1/G4/G5 placement: edge-local ASIL-D inverter; no Ethernet in torque loop | `REQ-PT-CFG-004`; `ECU-PT-MCU` | `STP-MCU-001` |
| `HWE.1` | `HWE-MCU-004` | Sensors/actuators: resolver, phase-current shunts, HV voltage sense, NTC/cold-plate temp, 6 gate outputs, active-discharge FET | `REQ-MCU-IF-004`, `REQ-MCU-FUN-001` | `STP-MCU-002` |
| `HWE.2` | `HWE-MCU-005` | Hardware architecture: lockstep MCU, isolated gate driver, DESAT/UVLO, deadtime and mutual interlock [S14], HSM, PMIC, cold plate | `REQ-MCU-SAF-003`, `REQ-MCU-ENV-001` | `STP-MCU-002`, `STP-MCU-004` |
| `HWE.3` | `HWE-MCU-006` | Hardware fault-injection: DESAT, UVLO, bridge cross-conduction, HVIL open, loss of phase current, cold-crank dip | `REQ-MCU-PERF-002`, `REQ-MCU-SAF-006` | `STP-MCU-002` |

### 4.6 Paired V-Model verification matrix (ATP / STP / ITP / UTP)

| Development artefact | Paired test artefact | Test level | Method and fault injection | Pass criteria | Gate |
|---|---|---|---|---|---|
| `DOM-MCU-001`, `SYS1-MCU-001` | `ATP-MCU-001` | Acceptance (vehicle / dynamometer HIL) | Drive, regen, torque reversal, ESC truncation, LV dip | No torque outside driver + stability envelope; STO within FTTI *(illustrative)* | `**Status**: Approved` |
| `SYS1-MCU-003` | `ATP-MCU-002` | Regulatory acceptance | UN R100 isolation/water/contact tests, UN R10 EMC, LV 124, thermal soak | Isolation resistance and de-energisation limits met [S9]; no EMC-induced gate transition | `**Status**: Approved` |
| `SYS2-MCU-001`..`004` | `STP-MCU-001` | System test (PT-CAN FD + HIL) | E2E CRC/counter/Data ID corruption, message ageing, SecOC replay, bus-off | STO on any E2E/freshness fault; recovery bounded | `**Status**: Approved` |
| `HWE-MCU-001`..`006` | `STP-MCU-002` | System test (HV power bench) | DESAT injection, deadtime removal, UVLO, cross-conduction, HVIL open, cold crank | Hardware trip and discharge within bounds; no shoot-through | `**Status**: Approved` |
| `SYS1-MCU-003`, `REQ-MCU-ENV-002` | `STP-MCU-003` | Environmental / EMC test | Radiated/conducted immunity during PWM, coolant flow loss, 105 deg C soak *(illustrative)* | Derate or STO without unintended gate drive | `**Status**: Approved` |
| `REQ-MCU-SEC-001`..`004` | `STP-MCU-004` | Security test (TARA-driven) | Unsigned image, A/B rollback, SecOC replay, `0x27`/`0x29` brute force | Image rejected, rollback to known-good, security DTC latched | `**Status**: Approved` |
| `SWE1-MCU-001`..`003` | `ITP-MCU-001` | Software integration (SIL / RTE) | E2E fault injection, resolver amplitude/speed jump, torque-to-current saturation | SSR behaviour matches `REQ-MCU-SAF-004`, `REQ-MCU-IF-001` | `**Status**: Approved` |
| `SWE2-MCU-001`..`003` | `ITP-MCU-002` | Integration (CP + MCAL) | Window watchdog service, task overrun, CPU load, ADC/SPI driver fault | FFI preserved; QM task cannot block ASIL-D runnable | `**Status**: Approved` |
| `REQ-MCU-DIA-001`..`003`, `REQ-MCU-SEC-003` | `ITP-MCU-003` | Diagnostic / OTA integration | UDS DID/RID, routine interlock in `READY`, security access, freeze frame | HV de-energised interlock enforced; DTC/freeze frame complete | `**Status**: Approved` |
| `SWE3-MCU-001`..`003`, `MOD-MCU-001`..`003` | `UTP-MCU-001` | Unit test (module) | Boundary torque/speed, current-loop saturation, debounce, CRC/counter faults | 100 percent branch coverage on ASIL-D paths *(illustrative target)* | `**Status**: Approved` |
| `SWE4-MCU-001`..`003` | `UTP-MCU-002` | Unit verification (static + dynamic) | MISRA C:2025 / CERT C, dual-inverted enable mismatch, static allocation audit | Zero forbidden constructs; mismatch forces STO | `**Status**: Approved` |

**Diagram 2 — V-Model chain with paired ATP/STP/ITP/UTP (traces §4.1–§4.6).**

```mermaid
flowchart LR
  DOM["DOM-MCU-001"] --> S1["SYS1-MCU-001"]
  S1 --> S2["SYS2-MCU-001"]
  S2 --> HW["HWE-MCU-001"]
  S2 --> SW1["SWE1-MCU-001"]
  HW --> SW1
  SW1 --> SW2["SWE2-MCU-001"]
  SW2 --> SW3["SWE3-MCU-001"]
  SW3 --> SW4["SWE4-MCU-001"]
  DOM -- "verified by" --> ATP["ATP-MCU-001 and ATP-MCU-002"]
  S1 -- "verified by" --> ATP
  S2 -- "verified by" --> STP["STP-MCU-001 and STP-MCU-002"]
  HW -- "verified by" --> STP
  SW1 -- "verified by" --> ITP["ITP-MCU-001"]
  SW2 -- "verified by" --> ITP2["ITP-MCU-002 and ITP-MCU-003"]
  SW3 -- "verified by" --> UTP["UTP-MCU-001"]
  SW4 -- "verified by" --> UTP2["UTP-MCU-002"]
  ATP -- "reverse trace" --> DOM
  STP -- "reverse trace" --> S2
  ITP -- "reverse trace" --> SW1
  UTP2 -- "reverse trace" --> SW4
```

---

## 5. Software Architecture and SWC Partitioning

`ECU-PT-MCU` runs AUTOSAR CP [S7] on a lockstep ASIL-D core with a diverse monitor core *(illustrative allocation)*. The three application SWCs own the inverter behaviour; E2E Transformer, SecOC, Dem, Dcm, NvM and WdgM are BSW modules [S4], [S5], [S6]. A Complex Driver handles resolver decode and gate-driver SPI because those paths require deterministic low-latency access to MCAL peripherals.

**Diagram 3 — AUTOSAR CP layered SW architecture (traces `SWE2-MCU-001`, `REQ-MCU-IF-001`..`004`).**

```mermaid
flowchart TD
  subgraph ASW["Application Layer ASIL-D and QM"]
    FOC["FocTorqueCtl_SW ASIL-D"]
    GATE["GateDriverDesatGuard_SW ASIL-D"]
    THERM["ThermalDeratingDiag_SW ASIL-D"]
    DIAG["DemProxy_SW QM"]
  end
  subgraph RTE_L["Runtime Environment"]
    RTE["RTE and VFB ports"]
    E2ET["E2E Transformer and E2E Library"]
    SECOC["SecOC"]
  end
  subgraph BSW["Basic Software"]
    COM["Com PduR CanIf CanNm"]
    DEM["Dem Dcm FiM NvM"]
    WDG["WdgM WdgIf EcuM BswM"]
  end
  subgraph CDD_M["Complex Drivers and MCAL"]
    CDD["Cdd_Resolver and Cdd_GateDrv"]
    MCAL["ADC GTM PWM SPI DIO CAN WDG MCU"]
  end
  FOC -- "torque and current" --> RTE
  GATE -- "PWM and STO request" --> RTE
  THERM -- "derate cap and DTC" --> RTE
  RTE -- "protected I-signals" --> E2ET
  E2ET --> SECOC
  SECOC --> COM
  RTE -- "diagnostic events" --> DEM
  RTE -- "supervision" --> WDG
  RTE --> CDD
  CDD --> MCAL
  COM --> MCAL
  DEM --> MCAL
  WDG --> MCAL
```

### 5.1 Task scheduling and core allocation *(illustrative)*

| Task | Core / ASIL | Period | Priority | WCET budget *(illustrative)* | Runnables |
|---|---|---|---|---|---|
| `TASK_CURRENT_10KHZ` | Core0 lockstep / ASIL-D | 100 us *(illustrative)* | Highest | < 40 us *(illustrative)* | `ResolverDecode_Run`, `FocTorqueCtl_Run`, `DesatGuard_Run` |
| `TASK_PWM_ISR` | Core0 / ASIL-D | PWM sync 10–20 kHz *(illustrative)* | Interrupt | < 10 us *(illustrative)* | `PwmShadowUpdate_Run`, `CrossConductionCheck_Run` |
| `TASK_SAFETY_MON` | Monitor core / ASIL-D | 1 ms *(illustrative)* | High | < 200 us *(illustrative)* | `IndependentTorqueCheck_Run`, `WdgService_Run` |
| `TASK_COM_10MS` | Core0 / ASIL-D | 10 ms *(illustrative)* | Medium | < 1 ms *(illustrative)* | `E2ECheck_Run`, `ActualTorqueTx_Run` |
| `TASK_THERM_100MS` | Core1 / ASIL-D | 100 ms *(illustrative)* | Low | < 2 ms *(illustrative)* | `JunctionEst_Run`, `ThermalDerating_Run`, `DemReport_Run` |
| `TASK_DIAG_1000MS` | Core1 / QM | 1000 ms *(illustrative)* | Lowest | < 5 ms *(illustrative)* | `DcmHandler_Run`, `NvmWrite_Run` |

Freedom from interference: ASIL-D tasks and QM diagnostic tasks are separated by OS-Application MPU boundaries, timing protection (execution-time and lock budgets) and HSM/BSW access control [S6].

### 5.2 Signal and port interface summary

| Interface | Direction | Content and units | Protection / cycle | Source ID |
|---|---|---|---|---|
| `PT_VCU_TorqueCmd` | In | Shaft torque Nm, speed limit rpm, limit flags; little-endian | E2E Profile 4 + SecOC; 2–10 ms *(illustrative)*; timeout 20 ms *(illustrative)* | `REQ-MCU-IF-001` |
| `PT_BMS_PowerLimits` | In | Charge/discharge kW, pack V, SOC percent, max cell deg C | E2E Profile 4/11; 10 ms *(illustrative)* | `REQ-MCU-IF-002` |
| `PT_MCU_ActualTorque` | Out | Realised torque Nm, DC-link V, inverter deg C, STO flag, E2E status | E2E Profile 4; 10 ms *(illustrative)* | `REQ-MCU-IF-003` |
| `Resolver_SinCos` / `Phase_Iuvw` | In (local) | Angle deg, speed rpm; phase currents A via dual ADC | ADC plausibility, offset/sinusoid monitor; 100 us *(illustrative)* | `REQ-MCU-FUN-001` |
| `Gate_Flt_n` / `Gate_SpiFault` | In (hard-wired) | DESAT, UVLO, OCP, bridge interlock, driver overtemperature | Hardware interrupt + SPI CRC; immediate | `REQ-MCU-IF-004` |
| `STO_Out` / `Discharge_Req` | Out (hard-wired) | Dual-inverted gate-enable pair; active-discharge enable | Hardware output with read-back | `REQ-MCU-SAF-003` |

---

## 6. Per-SWC Design (>=3 SWCs)

### 6.1 SWC-A: `FocTorqueCtl_SW` — Torque Vector Control and Field-Oriented Control

**Role (ASIL-D *(illustrative)*):** Converts the E2E-validated torque request into bounded `Id`/`Iq` current references and voltage commands for the gate-driver PWM path, while enforcing speed, DC-link, resolver and current-plausibility gates. Traces `REQ-MCU-FUN-001`, `REQ-MCU-FUN-002`, `REQ-MCU-SAF-002`, `REQ-MCU-SAF-004`.

**Diagram 4 — `FocTorqueCtl_SW` block architecture (traces `SWE2-MCU-001`, `MOD-MCU-001`).**

```mermaid
flowchart LR
  IN["E2E torque request and BMS power limits"] --> G["Ordered safety gates"]
  RES["Resolver sin cos and speed"] --> Park["Clarke Park transform"]
  ADC["Phase currents Iu Iv Iw"] --> Park
  G --> MAP["Torque to Id Iq map MTPA and field weakening"]
  MAP --> PI["d q PI current regulator with feedforward"]
  Park --> PI
  VDC["DC-link voltage"] --> Lim["Voltage and overmodulation limiter"]
  PI --> Lim
  Lim --> INV["Inverse Park to alpha beta"]
  INV --> SVPWM["Space vector PWM and deadtime request"]
  SVPWM --> OUT["Gate PWM duty shadow registers"]
  G --> MON["Independent torque plausibility monitor"]
  Park --> MON
  MON -- "Divergence" --> STO["STO request to GateDriverDesatGuard_SW"]
  TCAP["Thermal torque cap"] --> G
```

**Diagram 5 — `FocTorqueCtl_SW` decision flowchart (traces `REQ-MCU-SAF-004`, `REQ-MCU-PERF-003`).**

```mermaid
flowchart TD
  START["Current-loop tick 100 us"] --> E2E{"E2E CRC counter Data ID and freshness OK"}
  E2E -- "No" --> STO["Force STO and report U0293 or P1Axx"]
  E2E -- "Yes" --> RES{"Resolver amplitude and speed plausibility OK"}
  RES -- "No" --> STO
  RES -- "Yes" --> CUR{"Phase-current offset and sum error OK"}
  CUR -- "No" --> STO
  CUR -- "Yes" --> CAP{"Apply min of VCU torque BMS power and thermal cap"}
  CAP --> FW{"Speed above base speed"}
  FW -- "Yes" --> FWCALC["Field weakening Id negative within voltage limit"]
  FW -- "No" --> MTPA["MTPA Id Iq lookup from static map"]
  FWCALC --> PI["d q PI current regulation and decoupling"]
  MTPA --> PI
  PI --> SAT{"Current and voltage demand within limits"}
  SAT -- "No" --> CLAMP["Saturate Id Iq and flag current limit"]
  SAT -- "Yes" --> SVPWM["SVPWM output to gate guard"]
  CLAMP --> SVPWM
  SVPWM --> PLAUS{"Realised torque plausibility vs request"}
  PLAUS -- "No" --> STO
  PLAUS -- "Yes" --> OK["Publish actual torque and continue"]
```

**Diagram 6 — `FocTorqueCtl_SW` interaction sequence (traces `UC-MCU-01`, `UC-MCU-05`).**

```mermaid
sequenceDiagram
  participant VCU as "ECU-PT-VCU"
  participant RTE as "RTE and E2E Transformer"
  participant FOC as "FocTorqueCtl_SW"
  participant HW as "Resolver and phase ADC"
  participant GATE as "GateDriverDesatGuard_SW"
  participant DEM as "Dem"
  VCU->>RTE: "PT_VCU_TorqueCmd with E2E P4 and SecOC"
  RTE->>FOC: "Validated torque request and status"
  HW->>FOC: "Angle speed and phase currents"
  FOC->>FOC: "MTPA field weakening and d q PI"
  FOC->>GATE: "Alpha beta voltage and STO enable pair"
  GATE-->>FOC: "Gate fault word and PWM confirmation"
  FOC-->>RTE: "Realised torque and DC-link status"
  RTE-->>VCU: "PT_MCU_ActualTorque"
  alt Resolver or E2E fault
    FOC->>GATE: "STO request dual-inverted"
    FOC->>DEM: "Report fault event and freeze frame"
    GATE->>DEM: "Confirm STO latched"
  end
```

**Diagram 7 — `FocTorqueCtl_SW` state machine (traces `SWE3-MCU-001`, `REQ-MCU-SAF-006`).**

```mermaid
stateDiagram-v2
  state "INIT" as INIT
  state "IDLE_STO" as IDLE_STO
  state "TORQUE_TRACKING" as TORQUE_TRACKING
  state "FIELD_WEAKENING" as FIELD_WEAKENING
  state "REGEN" as REGEN
  state "THERMAL_DERATE" as THERMAL_DERATE
  state "SAFE_TORQUE_OFF" as SAFE_TORQUE_OFF
  [*] --> INIT
  INIT --> IDLE_STO: "Boot self-test passed"
  IDLE_STO --> TORQUE_TRACKING: "HV ready and E2E valid and positive torque"
  IDLE_STO --> REGEN: "HV ready and negative torque and BMS charge limit"
  TORQUE_TRACKING --> FIELD_WEAKENING: "Speed above base speed"
  FIELD_WEAKENING --> TORQUE_TRACKING: "Speed below base speed"
  TORQUE_TRACKING --> THERMAL_DERATE: "Junction cap reduced"
  REGEN --> THERMAL_DERATE: "Charge power limited"
  THERMAL_DERATE --> TORQUE_TRACKING: "Temperature recovered"
  TORQUE_TRACKING --> SAFE_TORQUE_OFF: "E2E or resolver or plausibility fault"
  FIELD_WEAKENING --> SAFE_TORQUE_OFF: "Voltage saturation fault"
  REGEN --> SAFE_TORQUE_OFF: "BMS charge inhibit"
  THERMAL_DERATE --> SAFE_TORQUE_OFF: "Overtemperature stop"
  SAFE_TORQUE_OFF --> INIT: "Diagnosed reset in SERVICE only"
```

**Inputs / outputs, scheduling and calibration (`MOD-MCU-001`).**

| Item | Detail |
|---|---|
| Inputs | `PT_VCU_TorqueCmd` (Nm, rpm, flags, E2E), `PT_BMS_PowerLimits` (kW, V, deg C), resolver sin/cos and speed, phase currents `Iu/Iv/Iw`, DC-link voltage, thermal torque cap, STO feedback |
| Outputs | `AlphaBeta_Vref`, Id/Iq references, `STO_Req`, `PT_MCU_ActualTorque`, `E2E_Status`, Dem events and freeze-frame snapshot |
| Scheduling | `TASK_CURRENT_10KHZ` 100 us *(illustrative)*; `FocTorqueCtl_Run` WCET < 40 us *(illustrative)*; 10 ms status publication |
| Calibration *(illustrative)* | Torque-to-Id/Iq MTPA map, field-weakening `Id` ramp, PI `Kp`/`Ki` vs speed and temperature, current-limit envelope, resolver amplitude window, torque plausibility tolerance (10 percent / 5 ms from `REQ-PT-PERF-003`), thermal-cap priority order |
| Internal data | Static const lookup tables, bounded PI integrators with anti-windup, fixed-size E2E counter history; no heap allocation |
| Failure modes and DTC/UDS | Resolver amplitude/speed jump → STO + `P1Axx` *(illustrative)*; current-offset or saturation → STO + `P1Axx`; E2E CRC/counter/freshness fault → STO + `U0293`/`U0100` *(illustrative)*; BMS limit timeout → zero/derated torque + `U0293`; freeze frame per `REQ-MCU-DIA-002`, read via `0x19` / `0x22`, cleared via `0x14` after `0x27` SecurityAccess |

### 6.2 SWC-B: `GateDriverDesatGuard_SW` — Inverter Gate Driver and Desaturation Protection

**Role (ASIL-D *(illustrative)*):** Owns PWM shadow update, deadtime/cross-conduction interlock, hardware fault acquisition (DESAT, UVLO, OCP, driver temperature), STO latch and active-discharge coordination. Public main-inverter application-note evidence shows deadtime in the MCU PWM, mutual HS/LS supervision in the gate-driver pair, and DESAT as the third barrier against bridge shoot-through [S14]. Traces `REQ-MCU-FUN-003`, `REQ-MCU-PERF-002`, `REQ-MCU-SAF-003`.

**Diagram 8 — `GateDriverDesatGuard_SW` block architecture (traces `SWE2-MCU-001`, `MOD-MCU-002`).**

```mermaid
flowchart TD
  VREF["Alpha beta voltage request from FocTorqueCtl_SW"] --> PWM["GTM SVPWM and centroid alignment"]
  DEAD["Deadtime calibration"] --> PWM
  PWM --> INTER["HS LS cross-conduction interlock"]
  FLT["Hardware FLT_n and DESAT UVLO OCP"] --> LATCH["Trip latch with dual-inverted STO"]
  SPI["Gate-driver SPI fault word with CRC"] --> DIAG["Fault decoder and debounce"]
  DIAG --> LATCH
  STO_IN["STO request from FOC or watchdog"] --> LATCH
  INTER -- "Enable" --> OUT6["6 gate command outputs"]
  LATCH -- "Force all low" --> OUT6
  LATCH --> DIS["Active discharge request"]
  LATCH --> REPORT["STO status and Dem event"]
  VMON["PMIC and LV supply monitor"] --> LATCH
```

**Diagram 9 — `GateDriverDesatGuard_SW` decision flowchart (traces `REQ-MCU-PERF-002`, `REQ-MCU-SAF-005`).**

```mermaid
flowchart TD
  TICK["PWM sync ISR"] --> EN{"Dual-inverted STO enable pair agreed"}
  EN -- "No" --> TRIP["Latch STO all gates low"]
  EN -- "Yes" --> FLT{"FLT_n asserted or SPI DESAT UVLO OCP"}
  FLT -- "Yes" --> TRIP
  FLT -- "No" --> DEAD{"Deadtime within calibrated window"}
  DEAD -- "No" --> TRIP
  DEAD -- "Yes" --> CROSS{"HS and LS command overlap"}
  CROSS -- "Yes" --> TRIP
  CROSS -- "No" --> CUR{"Phase current deviation above limit for debounce"}
  CUR -- "Yes" --> TRIP
  CUR -- "No" --> PWM["Update PWM shadow registers and service window watchdog"]
  TRIP --> DIS["Command active discharge and open contactor via BMS"]
  DIS --> DTC["Store DTC freeze frame and block auto-recovery"]
```

**Diagram 10 — `GateDriverDesatGuard_SW` trip sequence (traces `UC-MCU-03`, `REQ-MCU-IF-004`).**

```mermaid
sequenceDiagram
  participant FOC as "FocTorqueCtl_SW"
  participant GATE as "GateDriverDesatGuard_SW"
  participant GTM as "GTM PWM unit"
  participant GD as "Isolated gate driver"
  participant PS as "Power stage"
  participant BMS as "ECU-PT-BMS"
  FOC->>GATE: "Voltage request plus dual-inverted enable"
  GATE->>GTM: "PWM compare and deadtime shadow"
  GTM->>GD: "6 gate commands"
  GD->>PS: "HS and LS switching"
  PS-->>GD: "Desaturation or over-current event"
  GD-->>GATE: "FLT_n hardware interrupt plus SPI fault word"
  GATE->>GTM: "Force all gate outputs low in hardware"
  GATE->>BMS: "STO latched and discharge request"
  BMS->>PS: "Main contactors open"
  GATE->>GATE: "Latch STO and report Dem freeze frame"
```

**Diagram 11 — `GateDriverDesatGuard_SW` state machine (traces `SWE3-MCU-002`, `REQ-MCU-SAF-006`).**

```mermaid
stateDiagram-v2
  state "GATE_INIT" as GATE_INIT
  state "GATE_ARMED" as GATE_ARMED
  state "PWM_ACTIVE" as PWM_ACTIVE
  state "DESAT_BLANK" as DESAT_BLANK
  state "TRIP_LATCH" as TRIP_LATCH
  state "ACTIVE_DISCHARGE" as ACTIVE_DISCHARGE
  state "RECOVERY_BLOCKED" as RECOVERY_BLOCKED
  [*] --> GATE_INIT
  GATE_INIT --> GATE_ARMED: "Gate driver SPI self-test passed"
  GATE_ARMED --> DESAT_BLANK: "First gate pulse after deadtime"
  DESAT_BLANK --> PWM_ACTIVE: "Blanking window elapsed without FLT_n"
  PWM_ACTIVE --> DESAT_BLANK: "Next switching cycle"
  PWM_ACTIVE --> TRIP_LATCH: "DESAT UVLO OCP or STO fault"
  DESAT_BLANK --> TRIP_LATCH: "FLT_n during blanking"
  GATE_ARMED --> TRIP_LATCH: "Enable pair mismatch"
  TRIP_LATCH --> ACTIVE_DISCHARGE: "Contactors opening"
  ACTIVE_DISCHARGE --> RECOVERY_BLOCKED: "DC-link below safe threshold"
  RECOVERY_BLOCKED --> GATE_INIT: "SERVICE reset and HV re-energisation"
```

**Inputs / outputs, scheduling and calibration (`MOD-MCU-002`).**

| Item | Detail |
|---|---|
| Inputs | `AlphaBeta_Vref`, `STO_Req` dual pair, window watchdog trigger, FLT_n hardware interrupt, gate-driver SPI status + CRC, PMIC/LV monitor, phase-current deviation flag |
| Outputs | 6 PWM/enable outputs with deadtime, hardware STO force, active-discharge request, `Gate_Status` to BMS/VCU, Dem events |
| Scheduling | `TASK_PWM_ISR` at 10–20 kHz *(illustrative)*; `DesatGuard_Run` in `TASK_CURRENT_10KHZ`; FLT_n asynchronous interrupt with highest priority |
| Calibration *(illustrative)* | Deadtime vs DC-link and temperature, DESAT blanking time, DESAT threshold configured in gate driver, OCP comparator threshold, current-deviation trip (10 percent / 5 ms from `REQ-PT-PERF-003`), active-discharge duration, fault-recovery gate |
| Internal data | Trip-latch flag with dual-inverted mirror, fixed-size SPI fault ring buffer, bounded debounce counters |
| Failure modes and DTC/UDS | DESAT or bridge short → immediate hardware trip + `P0A93`/`P1Axx` *(illustrative)*; UVLO or driver supply loss → STO + `P1Axx`; deadtime/interlock mismatch → STO + `P1Axx`; active discharge failure → `P0AA6` *(illustrative)*; no automatic clear while `READY`, requires `0x11` or `0x14` under `0x27`/`0x29` |

### 6.3 SWC-C: `ThermalDeratingDiag_SW` — Thermal Derating and Diagnostics

**Role (ASIL-D *(illustrative)* for derate cap and safe-stop path; QM for non-safety diagnostic reporting):** Estimates power-module junction temperature from a calibrated power-loss model fed by `Id`/`Iq`, switching frequency and DC-link voltage, cross-checks baseplate/cold-plate NTC sensors, computes staged torque caps, and coordinates Dem event storage, freeze frame and UDS data. Traces `REQ-MCU-FUN-001`, `REQ-MCU-DIA-001`..`003`, `UC-MCU-04`.

**Diagram 12 — `ThermalDeratingDiag_SW` block architecture (traces `SWE2-MCU-001`, `MOD-MCU-003`).**

```mermaid
flowchart TD
  IQ["Id Iq and DC-link voltage"] --> LOSS["Switching and conduction loss model"]
  FSW["PWM frequency and modulation index"] --> LOSS
  LOSS --> EST["Junction temperature estimator"]
  NTC["Baseplate and cold-plate NTC"] --> PLAUS["Sensor plausibility and open short detection"]
  PLAUS --> EST
  COOL["Coolant flow and temperature status from TMS"] --> PLAUS
  EST --> STAGE["Staged derate mapper"]
  CAP["Calibrated Tj and NTC thresholds"] --> STAGE
  STAGE -- "Torque cap" --> FOC["FocTorqueCtl_SW"]
  STAGE -- "Overtemp stop" --> GATE["GateDriverDesatGuard_SW"]
  PLAUS -- "Sensor fault" --> DEM["Dem event and freeze frame"]
  STAGE -- "Derate stage and temperature" --> DEM
  DEM --> UDS["Dcm DID RID and 0x19 DTC readout"]
```

**Diagram 13 — `ThermalDeratingDiag_SW` decision flowchart (traces `REQ-MCU-DIA-002`, `UC-MCU-04`).**

```mermaid
flowchart TD
  TICK["Thermal tick 100 ms"] --> NTC{"NTC range and dual-sensor plausibility OK"}
  NTC -- "No" --> SFAULT["Sensor fault: apply conservative cap and Dem event"]
  NTC -- "Yes" --> LOSS["Compute conduction and switching losses"]
  LOSS --> TJ["Estimate junction Tj with first-order thermal model"]
  TJ --> T1{"Tj or baseplate above derate stage 1"}
  T1 -- "No" --> NOM["Nominal cap 100 percent"]
  T1 -- "Yes" --> D1["Apply stage 1 torque cap and driver warning"]
  D1 --> T2{"Tj or baseplate above derate stage 2"}
  T2 -- "No" --> HOLD["Hold stage 1 or 2 cap"]
  T2 -- "Yes" --> D2["Apply stage 2 cap and request TMS cooling"]
  D2 --> T3{"Overtemperature stop threshold exceeded"}
  T3 -- "No" --> HOLD
  T3 -- "Yes" --> STOP["STO and contactor-open request with P0A93 freeze frame"]
```

**Diagram 14 — `ThermalDeratingDiag_SW` diagnostic sequence (traces `UC-MCU-04`, `UC-MCU-07`).**

```mermaid
sequenceDiagram
  participant TMS as "ECU-PT-TMS"
  participant THERM as "ThermalDeratingDiag_SW"
  participant FOC as "FocTorqueCtl_SW"
  participant GATE as "GateDriverDesatGuard_SW"
  participant DEM as "Dem and Dcm"
  participant TST as "Authorised tester"
  TMS->>THERM: "Coolant flow and temperature status"
  THERM->>THERM: "Loss model and junction estimate"
  THERM->>FOC: "Staged torque cap"
  alt Overtemperature stop
    THERM->>GATE: "STO request"
    THERM->>DEM: "P0A93 plus freeze frame"
  end
  TST->>DEM: "UDS 0x22 DID inverter temperature and 0x19 DTC"
  DEM-->>TST: "Temperature estimate DTC and freeze frame"
  TST->>DEM: "UDS 0x2E calibration write with 0x27 SecurityAccess"
  DEM-->>TST: "Positive response or NRC in READY interlock"
```

**Diagram 15 — `ThermalDeratingDiag_SW` state machine (traces `SWE3-MCU-003`, `REQ-MCU-DIA-003`).**

```mermaid
stateDiagram-v2
  state "THERM_INIT" as THERM_INIT
  state "NOMINAL" as NOMINAL
  state "DERATE_1" as DERATE_1
  state "DERATE_2" as DERATE_2
  state "OVERTEMP_STOP" as OVERTEMP_STOP
  state "SENSOR_FAULT" as SENSOR_FAULT
  [*] --> THERM_INIT
  THERM_INIT --> NOMINAL: "NTC and model self-check passed"
  NOMINAL --> DERATE_1: "Temperature above stage 1 threshold"
  DERATE_1 --> DERATE_2: "Temperature above stage 2 threshold"
  DERATE_2 --> DERATE_1: "Temperature below stage 2 hysteresis"
  DERATE_1 --> NOMINAL: "Temperature below stage 1 hysteresis"
  NOMINAL --> SENSOR_FAULT: "NTC open short or implausible"
  DERATE_1 --> SENSOR_FAULT: "NTC open short or implausible"
  DERATE_2 --> OVERTEMP_STOP: "Stop threshold exceeded"
  SENSOR_FAULT --> OVERTEMP_STOP: "Conservative cap failed safety check"
  SENSOR_FAULT --> NOMINAL: "Sensor recovered and fault cleared in SERVICE"
  OVERTEMP_STOP --> NOMINAL: "Cooled down and diagnosed reset"
```

**Inputs / outputs, scheduling and calibration (`MOD-MCU-003`).**

| Item | Detail |
|---|---|
| Inputs | `Id`/`Iq`, DC-link voltage, PWM frequency/modulation, baseplate and cold-plate NTC, coolant flow/temperature from `ECU-PT-TMS`, UDS requests via Dcm |
| Outputs | Staged torque cap, overtemperature STO request, cooling demand status, `PT_MCU_ActualTorque` temperature field, Dem events + freeze frame, DID read-out |
| Scheduling | `TASK_THERM_100MS` 100 ms *(illustrative)*; Dem event storage in `TASK_DIAG_1000MS` QM partition with ASIL-D event forwarding through protected port |
| Calibration *(illustrative)* | Thermal resistance/capacitance parameters, switching/conduction loss coefficients, stage 1 / stage 2 / stop thresholds and hysteresis, NTC open/short range, coolant-flow loss derate factor |
| Internal data | Static thermal model state (first-order RC network), bounded moving average for NTC, const calibration lookup tables |
| Failure modes and DTC/UDS | NTC open/short or divergence → conservative cap + `P0A93` *(illustrative)*; coolant flow loss → staged derate + `P0A93`; junction overtemperature → STO + `P0A93` with freeze frame; failed calibration write in `READY` → UDS NRC `0x22` conditionsNotCorrect *(illustrative OEM policy)* |

### 6.4 Shared SWE.3 module contract and SWE.4 code-level pattern

| Contract item | Requirement |
|---|---|
| Runnables | `FocTorqueCtl_Run`, `DesatGuard_Run`, `JunctionEst_Run`, `ThermalDerating_Run`, `E2ECheck_Run`, `DemReport_Run` |
| Return codes | `MCU_OK`, `MCU_E_E2E`, `MCU_E_TIMEOUT`, `MCU_E_RESOLVER`, `MCU_E_CURRENT`, `MCU_E_GATEFAULT`, `MCU_E_THERMAL`, `MCU_E_ENABLE_MISMATCH` — explicit enum, no implicit fall-through |
| Memory | Static allocation only; no `malloc`/`free`; const calibration tables; fixed-size ring buffers; dual-inverted safety enable pair in separate memory sections |
| Safety guards | E2E CRC/counter/Data ID + freshness check before actuation; inverted-enable agreement; bounded loops; watchdog service only on healthy path |
| Language rules | MISRA C:2025 and CERT C; explicit initialisation; single-entry/single-exit runnables; no dynamic allocation; no recursion |

**SWE.4 illustrative defensive pattern (conforms to `REQ-MCU-SAF-004`/`005`; static allocation, dual-inverted enable, Dem guard).**

```c
#include <stdint.h>
#include "E2E.h"
#include "Dem.h"
#include "FocTorqueCtl_SW.h"

static uint16 torque_cmd_counter_prev;
static uint8  sto_latched;
static uint16 sto_enable;
static uint16 sto_enable_inv;

Std_ReturnType FocTorqueCtl_Run(const E2E_P04ConfigType *cfg,
                                const uint8 *pdu, uint16 len,
                                uint32 age_ms, int16 torque_req_nm)
{
    E2E_P04CheckStateType state;
    Std_ReturnType rc = E2E_E_OK;

    if ((cfg == NULL) || (pdu == NULL)) {
        return MCU_E_E2E;
    }
    state.Counter = torque_cmd_counter_prev;
    state.Status  = E2E_P04STATUS_OK;
    rc = E2E_P04Check(cfg, &state, pdu, len);
    if ((rc != E2E_E_OK) || (state.Status != E2E_P04STATUS_OK)) {
        sto_latched = 1U;
        Dem_ReportErrorStatus(DEM_EVENT_MCU_E2E, DEM_EVENT_STATUS_FAILED);
        return MCU_E_E2E;
    }
    torque_cmd_counter_prev = state.Counter;
    if (age_ms > MCU_TORQUE_TIMEOUT_MS) {
        sto_latched = 1U;
        Dem_ReportErrorStatus(DEM_EVENT_MCU_TIMEOUT, DEM_EVENT_STATUS_FAILED);
        return MCU_E_TIMEOUT;
    }
    if ((sto_enable ^ 0xFFFFU) != sto_enable_inv) {
        sto_latched = 1U;
        Dem_ReportErrorStatus(DEM_EVENT_MCU_ENABLE, DEM_EVENT_STATUS_FAILED);
        return MCU_E_ENABLE_MISMATCH;
    }
    if (sto_latched != 0U) {
        return MCU_E_GATEFAULT;
    }
    /* Bounded torque-to-Id/Iq path continues only after all guards pass. */
    return Foc_ApplyTorqueLimit(torque_req_nm);
}
```

---

## 7. Consolidated DTC / UDS / DID / RID Map

| Code | Class | Condition | Reaction | UDS access |
|---|---|---|---|---|
| `P0A93` | Inverter cooling / power-stage fault *(illustrative OEM allocation; code listed in `REQ-PT-DIA-005`)* | DESAT, OCP, junction overtemperature, coolant flow loss, NTC fault | STO + active discharge request + derate/stop | `0x19` read with freeze frame; `0x14` clear under `0x27`/`0x29` |
| `P0AA6` | HV isolation / discharge fault | Isolation below UN R100 limit or active-discharge verification failure [S9] | STO + contactor-open request via `BMS` | `0x19`, `0x22`, workshop lockout |
| `U0293` | Lost communication with HV control module *(illustrative allocation)* | `PT_BMS_PowerLimits` timeout or E2E failure | Zero power limit; torque cap to zero; STO if sustained | `0x19` + freeze frame with E2E counter state |
| `U0100` | Lost communication with VCU | `PT_VCU_TorqueCmd` absent beyond 20 ms *(illustrative)* | STO within 10 ms *(illustrative)* | `0x19` + freeze frame |
| `P1Axx` | OEM-specific inverter safety fault *(illustrative range)* | Resolver plausibility, phase-current offset, deadtime/interlock mismatch, enable mismatch | STO latch, no auto-recovery in `READY` | `0x19` read; `0x31` guided routine in `SERVICE` only |

| UDS service / identifier | Function | Interlock |
|---|---|---|
| `0x10` DiagnosticSessionControl (`0x01` default, `0x03` extended) | Session entry | Gate calibration write prohibited in `READY`/`HV_PRECHARGE` |
| `0x11` ECUReset | Hard/soft reset | STO retained across reset until HV re-verified |
| `0x14` ClearDiagnosticInformation | Clear DTCs | Requires `0x27`/`0x29` and HV de-energised |
| `0x19` ReadDTCInformation | DTC and freeze-frame readout | Read-only, default session |
| `0x22` ReadDataByIdentifier | DID `0xF190` VIN, `0xF195` serial, `0xF18C` boot SW ID, plus inverter temp, DC-link V, torque, junction estimate *(illustrative DID allocation)* | Read-only |
| `0x27` / `0x29` SecurityAccess / SecureAccess | Unlock calibration and routines | Brute-force counter and security-event log |
| `0x2E` WriteDataByIdentifier | Signed inverter calibration slot | `READY`/`HV_PRECHARGE` inhibited; A/B anti-rollback |
| `0x31` RoutineControl | RID `0x0304` gate-driver self-test, `0x0305` active-discharge test, `0x0306` resolver offset learn *(illustrative RID allocation)* | `SERVICE` only with HV de-energised |
| `0x3E` TesterPresent | Keep session alive | No torque authority |

---

## Reality Cross-Check

1. **IEC 61800-5-1 explicitly excludes EV traction drives.** [S12]/[S13] state that traction and electric vehicle BDM/CDM are excluded from its scope. Therefore this dossier must **not** claim IEC 61800-5-1 compliance for `ECU-PT-MCU`; it is used only as an engineering reference for short-circuit coordination and overload-protection test structure. The governing electrical-safety requirements are UN R100 and the ISO 6469 series [S9], [S10], [S11].
2. **ISO 26262 does not cover electric shock or thermal hazards unless caused by malfunctioning E/E behaviour.** [S1] explicitly excludes electric shock, fire, smoke, heat, radiation and energy release except where directly caused by malfunctioning safety-related E/E systems. The ASIL-D safety goal `SG-PT-001` addresses unintended torque; HV isolation, touch protection and de-energisation are allocated to UN R100 / ISO 6469-3 requirements and must appear as separate verification items in `ATP-MCU-002`.
3. **AUTOSAR E2E is detection-only and does not guarantee actuality.** [S4]/[S6] state that E2E protection alone is insufficient for an ASIL-D communication claim and that E2E profiles do not incorporate timestamps. `REQ-MCU-PERF-003` and `REQ-MCU-SAF-004` therefore pair E2E Profile 4 CRC/counter/Data ID [S8] with receiver-side age timeout and SecOC authenticity, and require a quantitative residual-error-probability argument for the chosen CAN FD network.
4. **Catalogue ASIL-D label is illustrative, not an FMEDA result.** Public ISO 26262-5:2018 interpretations give SPFM >= 99 percent, LFM >= 90 percent and PMHF < 10 FIT for ASIL-D [S15], but no part-number-level FMEDA has been performed here. The lockstep, watchdog, DESAT and dual-inverted-enable mechanisms in `HWE-MCU-003` are architectural candidates only; `STP-MCU-002` must supply fault-injection coverage evidence before releasing the safety case.
5. **Protection against shoot-through is layered and partly outside MCU software.** Public main-inverter documentation [S14] shows MCU deadtime, mutual HS/LS gate-driver supervision and gate-driver DESAT as three successive barriers; PCB layout and isolated driver channels are part of the safety argument. `GateDriverDesatGuard_SW` cannot claim single-handed ASIL-D shoot-through prevention, and `REQ-MCU-PERF-002` must be validated on the actual power module and gate-driver combination.
6. **UN R100 isolation and de-energisation are vehicle-level requirements with subsystem allocation.** 100 ohm/V DC / 500 ohm/V AC isolation resistance, < 0.1 ohm bonding at >= 0.2 A, and <= 60 V DC / <= 30 V AC within 1 s after connector separation [S9], [S10] are satisfied by the complete HV system (pack, harness, inverter, motor, contactors, active discharge). Allocating active discharge to `ECU-PT-MCU` is an *(assumption)* requiring vehicle-level `ATP-MCU-002` confirmation.
7. **Revision tracking.** ISO/DIS 26262-3 and ISO/DIS 26262-5 are in enquiry as of 2026 [S16]; the 2018 edition remains the active baseline for this dossier, and a delta assessment is required when Edition 3 publishes.
8. **Open calibration ledger (all *(illustrative)* / *(assumption)* pending bench data).** PWM/current-loop frequency; deadtime vs DC-link and junction temperature; DESAT blanking and threshold; current-deviation trip (10 percent / 5 ms inherited from `REQ-PT-PERF-003`); torque/E2E timeout (20 ms / 10 ms); MTPA and field-weakening maps; junction thermal RC parameters and derate stage thresholds; NTC plausibility window; cold-crank hold-up capacitance; active-discharge resistor sizing and discharge time; SecOC freshness window.

---

## References

All URLs below were accessed **2026-12-26**.

1. `[S1]` ISO 26262-3:2018, Road vehicles — Functional safety — Part 3: Concept phase (item definition, HARA, safety goals, scope exclusions) — <https://www.iso.org/standard/68385.html> — accessed 2026-12-26.
2. `[S2]` ISO 26262-5:2018, Product development at the hardware level (hardware safety requirements, architectural metrics, random hardware failures) — <https://www.iso.org/standard/68387.html> — accessed 2026-12-26.
3. `[S3]` ISO 26262 road vehicles functional safety series overview and 2018 revision news — <https://www.iso.org/publication/PUB200262.html>, <https://www.iso.org/news/ref2358.html> — accessed 2026-12-26.
4. `[S4]` AUTOSAR CP R24-11, Specification of SW-C End-to-End Communication Protection Library (Document 428; E2E Library suitability up to ASIL D, user responsibility for profile justification) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf> — accessed 2026-12-26.
5. `[S5]` AUTOSAR CP R24-11, Specification of Module E2E Transformer — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf> — accessed 2026-12-26.
6. `[S6]` AUTOSAR CP R24-11, Overview of Functional Safety Measures (E2E Profile 4 mechanisms, detection-only limitation, no data actuality guarantee) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_FunctionalSafetyMeasures.pdf> — accessed 2026-12-26.
7. `[S7]` AUTOSAR CP R25-11, Layered Software Architecture (Application, RTE, Services, ECU Abstraction, MCAL, Complex Drivers) — <https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf> — accessed 2026-12-26.
8. `[S8]` AUTOSAR FO R19-11, E2E Protocol Specification (Profile 4 control fields: 16-bit length, 16-bit counter, 32-bit CRC polynomial 0x1F4ACFB13, 32-bit Data ID; detectable fault models) — <https://www.autosar.org/fileadmin/standards/R19-11/FO/AUTOSAR_PRS_E2EProtocol.pdf> — accessed 2026-12-26.
9. `[S9]` UN Regulation No. 100, Revision 3 Amendment 5 (03 series supplement 4, entry into force 12 June 2025; direct contact IPXXD/IPXXB, bonding resistance, isolation resistance, water exposure) — <https://unece.org/sites/default/files/2025-08/R100r3a5e.pdf> — accessed 2026-12-26.
10. `[S10]` EUR-Lex consolidated UN Regulation No. 100 (para 5.1.1, 5.1.2.2, 5.1.3.1/5.1.3.2) — <https://eur-lex.europa.eu/eli/reg/2024/1955/oj/eng> — accessed 2026-12-26.
11. `[S11]` ISO 6469-3:2021, Electrically propelled road vehicles — Safety specifications — Part 3: Electrical safety (preview: voltage classes, isolation, de-energization, short-circuit protection) — <https://webstore.ansi.org/preview-pages/ISO/preview_ISO+6469-3-2021.pdf> — accessed 2026-12-26.
12. `[S12]` IEC 61800-5-1:2022, Adjustable speed electrical power drive systems — Part 5-1: Safety requirements (scope explicitly excludes traction and electric vehicle BDM/CDM) — <https://webstore.iec.ch/en/publication/62103> — accessed 2026-12-26.
13. `[S13]` IEC 61800-5-1 Ed. 3.0 sample (clause 4.2 single-fault/abnormal conditions; 4.3 short-circuit and overload protection; 4.3.5 motor overload and overtemperature protection) — <https://cdn.standards.iteh.ai/samples/101634/ecf375d597c4487391feabcff2571fb3/IEC-61800-5-1-2022.pdf> — accessed 2026-12-26.
14. `[S14]` Public TC3xx main-inverter functional-safety application note AN1101 (isolated gate driver, SPI and FLT_n/FLTA/FLTB pins, MCU deadtime, mutual HS/LS interlock, DESAT shutdown hierarchy) — <https://documentation.infineon.com/aurixtc3xx/docs/nnc1745576047829> — accessed 2026-12-26.
15. `[S15]` Public ISO 26262:2018 ASIL-D hardware metric interpretation (SPFM >= 99 percent, LFM >= 90 percent, PMHF < 10 FIT) — <https://www.embien.com/blog/introduction-to-iso-26262-functional-safety-in-automotive> — accessed 2026-12-26.
16. `[S16]` ISO/DIS 26262-3 (Edition 3 enquiry draft, status of forthcoming revision) — <https://www.iso.org/standard/90022.html> — accessed 2026-12-26.

