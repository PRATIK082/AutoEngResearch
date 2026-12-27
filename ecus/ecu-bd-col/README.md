# ECU-BD-COL ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-col.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-col.md).

# ECU-BD-COL — Steering Column and Wheel Controls: Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-BD-COL` · **Canonical name:** Steering column and wheel controls: stalks, paddle/switch matrix, column adjust · **Domain:** D4 — Body, Comfort & Lighting  
**Layer:** `01d` living engineering handbook · **Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Catalogue anchor:** `USER-21`, hosted in `ZCU-FL`, `S32K3` SoC class, LIN + CAN FD + AUTOSAR CP, ASIL-B *(illustrative pending OEM HARA)*, placement `G2 + G1` ([canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) section 5; [D4 derivation](../domains/04-body-comfort-lighting.md) §6).  
**Baselines:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [D4 V-Model derivation](../domains/04-body-comfort-lighting.md) · [D4 web reality cross-check](../web-evidence/04-body-comfort-lighting.md) · [D4 01c architecture](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md).

**Evidence convention.** Every numeric value is tied to a cited URL in [References](#references) (accessed 2026-12-26) or explicitly marked *(illustrative)* / *(assumption)*. ASIL-B on column-adjust entrapment and driver-override integrity is the catalogue allocation, not a certified rating; ISO 26262 ASIL attribution requires vehicle-level HARA [Ref 8, Ref 9]. DTC hex codes, NADs, switch debounce, travel limits and task periods are *(illustrative)* unless quoted from a standard.

---

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-BD-COL` is a **logical ECU function** hosted in `ZCU-FL`, not a discrete steering-column ECU: it scans the steering-wheel stalk and switch matrix (turn/hazard, wiper/washer, cruise/ADAS set-resume-cancel, paddle shift, menu), drives electric column telescope/tilt adjustment with obstruction supervision, and publishes authenticated `StalkEvent` and `DriverOverride` signals to `ECU-BD-LCM`, `ECU-BD-WIPER`, `ECU-AD-CTRL`, `ECU-CH-EPS` and `HPC-COCKPIT` over CAN FD with SecOC/E2EXf [Ref 1, Ref 2, Ref 3]. Column adjustment is interlocked to stationary vehicle conditions, and switch-matrix shorts must be fail-silent rather than produce phantom turn, wiper or ADAS-override commands.

1. **Boot and state reconstruction.** HSM-verified A/B slot boot loads an AUTOSAR CP R26-11 image. `SWC-BD-COL-ADJ` reconstructs last confirmed telescope/tilt position from CRC-checked double-buffered NVM; invalid NVM defaults to mid-travel with adjustment inhibited and a diagnostic event *(assumption)*.
2. **Switch-matrix acquisition and validation.** `SWC-BD-STALK-MUX` scans a resistor-ladder/multiplexed switch matrix with debounce and plausibility (mutually exclusive states, ADC window checks) and encodes `StalkEvent` with a sequence counter and E2E protection [Ref 4, Ref 5, Ref 6]. A stuck or shorted switch matrix enters `FAIL_SILENT` so no phantom driver command is emitted.
3. **Driver-override integrity.** `SWC-BD-DRV-OVERRIDE` broadcasts cancel/override and hands-on/paddle events over E2E-protected CAN FD to `ECU-AD-CTRL` / `ECU-CH-EPS` / `ECU-PT-ECM` with fixed priority; it does **not** directly actuate steering or braking, preserving the authority boundary with ASIL-D chassis/ADAS functions [Ref 9]. UN R121 / FMVSS 101 govern control identification and telltale presentation [Ref 7].
4. **Column-adjust anti-pinch safety.** `SWC-BD-COL-ADJ` drives telescope/tilt motors with current and Hall/no-progress sensing, stops and reverses on obstruction, bounds retries and enforces a cooldown. The conservative design target is stop/reverse before squeeze force exceeds 100 N in the 4–200 mm zone **by analogy** to UN R21 para 5.8.3.1 / GB 11552 para 4.8.3.1 and FMVSS No. 118 S5 [Ref 10, Ref 11]; UN R21 normatively covers power windows and roof panels, not steering-column adjustment, so the final column force target and ASIL require OEM HARA calibration *(assumption)*.
5. **Driving-state interlock.** Column adjustment is permitted only when vehicle speed is below a calibrated threshold *(illustrative 5 km/h)* and transmission is P or neutral with no active driving torque request *(assumption)*; an E2E-valid speed above the threshold immediately stops motor motion and holds position.
6. **Diagnostics and safe state.** `SWC-BD-COL-DIAG` reports switch-matrix short/stuck, motor stall, Hall plausibility and communication faults to `Dem`, and gates protected calibration writes behind `0x27` SecurityAccess or `0x29` Authentication [Ref 12, Ref 13].

### 1.2 Placement gate G1–G5 decision

| Gate | Canonical decision rule | `ECU-BD-COL` verdict and evidence |
|---|---|---|
| **G1** | ASIL-D / FTTI < 20 ms / direct safety actuator loop at edge | **Conditional.** Column-adjust obstruction and driver-override integrity are ASIL-B *(illustrative)*; local motor current cut-off and switch interrupt path run in the `ZCU-FL` I/O island, so no separate discrete column ECU is created [D4 derivation](../domains/04-body-comfort-lighting.md) §1. |
| **G2** | Regional I/O, power distribution, local actuation | **Primary placement.** Switch-matrix ADC/DIO scan, column motor H-bridges and Hall/current sensing are physically hosted in `ZCU-FL` [catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §5. |
| **G3** | Fusion, optimisation, graphics, cloud/OTA orchestration | **Client only.** ADAS availability arbitration, HMI menu presentation and OTA orchestration remain on `HPC-ADAS` / `HPC-COCKPIT`; `ECU-BD-COL` supplies validated driver-intent events only. |
| **G4** | Redundancy, portability, failover across hardware | **Passive / mirrored policy.** Critical `DriverOverride` events are E2E-governed and mirrored to a peer ZCU gateway path; column adjust degrades to position hold on `ZCU-FL` loss *(assumption)*. |
| **G5** | Certified supplier black box, legacy validated binary | **Migration exception only.** Legacy steering-column switch modules may persist during phased migration; no new column function is partitioned under G5 *(assumption)*. |

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation |
|---|---|
| **Host** | `ZCU-FL` primary; steering-column switch matrix, telescope/tilt motors and Hall/current sensors attached per variant *(catalogue baseline)*. |
| **SoC class** | `S32K3` automotive MCU class *(catalogue baseline)* with HSM, lockstep core pair and SBC watchdog *(assumption)*; no ADC saturation or DMA arbitration claim without a project-specific datasheet. |
| **Software stack** | AUTOSAR CP R26-11 baseline [Ref 4]: Application SWCs → RTE/VFB with E2EXf → Communication Services (`Com`, `PduR`, `CanIf`, `LinIf`, `SecOC`, `Dcm`) and System Services (`Dem`, `NvM`, `WdgM`, `FiM`) → MCAL (`Mcu`, `Adc`, `Dio`, `Pwm`, `Gpt`, `Can`, `Lin`). R24-11 SWS mechanism definitions cited where unchanged [Ref 4, Ref 5, Ref 12, Ref 14]. |
| **Networks** | CAN FD zone/trunk (ISO 11898-1/-2, little-endian unless a service contract states otherwise), LIN 2.2A / ISO 17987 commander 1–20 kbit/s (19.2 kbit/s typical) with 1–8 data bytes and enhanced checksum; UDSonLIN `0x3C`/`0x3D` classic checksum; local switch-matrix ADC/DIO and column H-bridge *(assumption)* [Ref 6, Ref 13, Ref 15]. |
| **Supply envelope (12 V)** | ISO 16750-2:2023 supply code A 6–16 V continuous, 18 V / 60 min long-term overvoltage, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage and load dump test A 79–101 V with `Ri` 0.5–4 Ω / `td` 40–400 ms or clamped test B per vehicle architecture [Ref 16]. LV 124 Part I E-01..E-23 electrical tests are OEM-derived; E-19 closed-circuit current ≤ 0.1 mA averaged over 12 h at `T <= 40 °C` (≤ 0.2 mA above `+40 °C`) for wake-capable supply, and E-22 outputs withstand ≥ 3× nominal for 30 min at `Tmax` [Ref 17]. |
| **Supply envelope (24 V option)** | `VAR-CVAN-001` uses ISO 16750-2:2023 code E 10–32 V and 36 V / 60 min long-term overvoltage [Ref 16]; LV 124 Part I 12 V limits do not transfer directly [Ref 17]. |
| **Thermal / EMC** | Column motor derate and cut-off *(illustrative thresholds)*; EMC qualified under **UN R10 07 series** (30 V/m over >90% of 20–2000 MHz with 25 V/m minimum; 10 V/m over >90% of 2000–6000 MHz with 8 V/m minimum for vehicle/ALSES methods) plus CISPR 25 emissions, because ISO 16750-2 explicitly excludes EMC [Ref 18, Ref 19, Ref 16]. RF immunity must not generate phantom stalk/override events or uncontrolled column motion. |
| **Safety / security** | ASIL-B *(illustrative, catalogue allocation)* for column-adjust obstruction and `DriverOverride` integrity; QM for comfort memory profile; ISO 26262-9 FFI between ASIL-B column runnables and QM comfort runnables [Ref 8, Ref 9]; ISO/SAE 21434 TARA-driven SecOC freshness and `0x27`/`0x29` diagnostic gates *(assumption)*. |

### 1.4 Variant applicability

| Variant | `ECU-BD-COL` configuration delta *(assumption)* | Effect on SWCs |
|---|---|---|
| `VAR-CEV-001` (compact EV) | Stalks + paddle switches, manual column tilt only; no memory or telescope | `SWC-BD-COL-ADJ` disables motor drive by coding gate; `SWC-BD-STALK-MUX` and `SWC-BD-DRV-OVERRIDE` active |
| `VAR-PSUV-001` (premium SUV) | Power telescope/tilt with driver-profile memory, stalk matrix, paddles, hands-on capacitance interface | All four SWCs active; profile recall interlocked to stationary condition |
| `VAR-CVAN-001` (commercial van) | 24 V supply code E, simplified column adjust, reinforced stalk duty, no paddles | 24 V H-bridge trip curve, ISO 16750-2 code E qualification, reduced switch-map table |

### 1.5 Diagram — logical and physical column-control topology

```mermaid
flowchart TD
  SW["Stalk and wheel switch matrix ADC DIO"] --> MUX["SWC-BD-STALK-MUX"]
  HAND["Hands-on and paddle inputs"] --> MUX
  MUX --> OVR["SWC-BD-DRV-OVERRIDE"]
  BCM["ECU-BD-BCM PowerMode and LockState"] -->|"CAN FD with SecOC"| GW["ZCU-FL gateway"]
  EPS["ECU-CH-EPS and ECU-AD-CTRL"] -->|"CAN FD E2E"| GW
  VCU["ECU-PT-VCU VehicleSpeed and Gear"] -->|"CAN FD E2E"| GW
  GW --> DIAG["SWC-BD-COL-DIAG"]
  DIAG --> OVR
  DIAG --> ADJ["SWC-BD-COL-ADJ"]
  CFG["NVM profile and travel limits"] --> ADJ
  SENS["Hall position and motor current sense"] --> ADJ
  ADJ --> HB["Telescope and tilt H-bridge and eFuse"]
  HB --> MOT["Column adjust motors"]
  OVR --> BUS["CAN FD StalkEvent and DriverOverride"]
  BUS --> LCM["ECU-BD-LCM and ECU-BD-WIPER"]
  BUS --> ADAS["ECU-AD-CTRL and HPC-ADAS"]
  ADJ --> DEM["Dcm and Dem"]
  MUX --> DEM
  WDG["SBC independent watchdog"] --> HB
  DEM --> TEST["Authorised tester via DoIP or UDSonLIN"]
```

Traces: `REQ-BD-IF-001`..`004`, `REQ-COL-FN-001`..`003`, `REQ-BD-SF-002`.

### 1.6 Diagram — AUTOSAR CP R26-11 layered stack allocation

```mermaid
flowchart LR
  subgraph APP["Application Layer"]
    A1["SWC-BD-STALK-MUX"]
    A2["SWC-BD-COL-ADJ"]
    A3["SWC-BD-DRV-OVERRIDE"]
    A4["SWC-BD-COL-DIAG"]
  end
  subgraph RTE["RTE and VFB"]
    R1["E2EXf inverse transformer"]
    R2["Ports and runnable dispatch"]
  end
  subgraph CS["Communication Services"]
    C1["Com and PduR"]
    C2["SecOC with CSM and Freshness Manager"]
    C3["CanIf and LinIf with LinTp"]
    C4["Dcm UDS L5 to L7"]
  end
  subgraph SS["System Services"]
    S1["Dem and FiM"]
    S2["NvM and WdgM"]
  end
  subgraph MCAL["MCAL and Hardware"]
    M1["Mcu Adc Dio Pwm Gpt"]
    M2["CAN FD and LIN transceivers"]
    M3["Switch matrix H-bridge and SBC cut-off"]
  end
  A1 --> R2
  A2 --> R2
  A3 --> R2
  A4 --> R2
  R1 --> R2
  R2 --> C1
  R2 --> S1
  R2 --> S2
  C1 --> C2
  C1 --> C3
  C1 --> C4
  C3 --> M2
  S2 --> M3
  M1 --> M3
```

Traces: `REQ-COL-SF-002`, `REQ-COL-SE-001`, `REQ-COL-IF-001`; E2EXf invoked by RTE and SecOC integrated at PduR [Ref 4, Ref 5].

### 1.7 Diagram — operating-mode state machine

```mermaid
stateDiagram-v2
  state "SLEEP" as SLEEP
  state "WAKE_QUALIFY" as WAKE
  state "STANDBY_SCAN" as SCAN
  state "COLUMN_ADJUST" as ADJ
  state "OBSTRUCTION_CUT_OFF" as CUT
  state "SWITCH_FAIL_SILENT" as SILENT
  state "DEGRADED_COLUMN" as DEG
  state "DIAG_SESSION" as DIAG
  [*] --> SLEEP
  SLEEP --> WAKE: "KL30 wake switch matrix activity or CAN FD partial networking"
  WAKE --> SCAN: "SecOC E2E valid and NVM CRC valid"
  WAKE --> DEG: "NVM CRC invalid or switch short"
  SCAN --> ADJ: "Stationary interlock and valid adjust request"
  ADJ --> SCAN: "Hall end-stop or position target reached"
  ADJ --> CUT: "Current trip or Hall no-progress obstruction"
  CUT --> DEG: "Reversal and bounded retries, cooldown active"
  SCAN --> SILENT: "Switch matrix short or stuck detected"
  SILENT --> SCAN: "Matrix healthy after debounce and self-test"
  DEG --> DIAG: "Authorised UDS session 0x10 and 0x27 or 0x29"
  DIAG --> SCAN: "Fault healed or 0x14 clear and calibration check"
  SCAN --> SLEEP: "Sleep conditions and no active request"
```

Traces: `REQ-COL-FN-001`..`003`, `REQ-COL-SF-003`, `REQ-COL-DI-002`.

---

## 2. Use-Case Catalogue (6 `UC-COL-*`)

All ASIL tags, budgets and debounce values are *(illustrative)* unless a cited standard supplies a normative limit.

| ID | Use case | Trigger and preconditions | Lead SWC | Safety / priority *(illustrative)* | Observable outcome | Trace |
|---|---|---|---|---|---|---|
| `UC-COL-01` | Stalk event encoding and distribution | Driver actuates turn/wiper/cruise/paddle stalk, matrix healthy | `SWC-BD-STALK-MUX`, `SWC-BD-DRV-OVERRIDE` | ASIL-B *(illustrative)* for override integrity | E2E-protected `StalkEvent` to lamp/wiper/ECM/ADAS consumers within 20 ms *(illustrative)*; mutually exclusive plausibility enforced | `REQ-BD-IF-001`, `REQ-COL-FN-001` |
| `UC-COL-02` | Driver cancel/override of ADAS and cruise | Driver presses cancel or paddles, `ECU-AD-CTRL` active | `SWC-BD-DRV-OVERRIDE` | ASIL-B *(illustrative)* | E2E-valid `DriverOverride` published with sequence counter; no direct steering/brake actuation | `REQ-COL-FN-003`, `REQ-COL-SF-003` |
| `UC-COL-03` | Power column telescope/tilt with profile recall | Stationary, speed below threshold, profile selected | `SWC-BD-COL-ADJ` | QM / ASIL-B obstruction *(illustrative)* | Motor drives to target within 10 s *(illustrative)*; Hall confirms position; cease motion immediately on E2E-valid speed rise | `REQ-COL-FN-002`, `REQ-COL-SF-002` |
| `UC-COL-04` | Column-adjust obstruction reversal | Current spike or Hall no-progress during adjustment | `SWC-BD-COL-ADJ` | ASIL-B *(illustrative)* / UN R21 analogy | Stop and reverse within 500 ms *(illustrative)*; bound retries to two; cooldown 3–10 min *(illustrative)*; DTC snapshot | `REQ-COL-SF-001`, `REQ-BODY-MIR-003` analogy |
| `UC-COL-05` | Switch-matrix short fail-silent | ADC window violation or mutually exclusive stick fault | `SWC-BD-STALK-MUX`, `SWC-BD-COL-DIAG` | ASIL-B *(illustrative)* | Suppress all phantom `StalkEvent` and `DriverOverride` outputs, latch DTC, retain last safe state | `REQ-COL-SF-003`, `REQ-COL-DI-003` |
| `UC-COL-06` | Secured travel-limit and switch-map calibration | Authorised service tester in extended session | `SWC-BD-COL-DIAG` | QM / security-critical | `0x27`/`0x29` gate for `0x2E` travel/switch coding and `0x31` Hall learn and matrix self-test | `REQ-COL-SE-002`, `REQ-COL-DI-001` |

---

## 3. Mandatory Requirement Types (8 structured tables, 24 rows)

Every row follows the eight-column contract of [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and cites a canonical existing ID. `REQ-COL-*` IDs are dossier-local derivations that **trace to** (never replace) canonical `REQ-BODY-*`, `REQ-BD-*` identifiers.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-COL-FN-001` | SYS.1 | The column-control function shall scan stalk and wheel switches with debounce and mutual-exclusion plausibility, encode `StalkEvent` and publish E2E-protected commands to lamp, wiper and powertrain consumers within 20 ms *(illustrative)*; a matrix fault shall suppress all commands. | Prevent phantom driver commands and bound input latency. | ASIL-B *(illustrative)* | `REQ-BD-FN-001`, `REQ-BD-IF-001`, `REQ-BD-SF-003` | HIL switch-matrix fault injection and bus latency trace | `UC-COL-01`, `UC-COL-05` |
| `REQ-COL-FN-002` | SWE.1 | Power telescope/tilt shall operate only below a calibrated speed *(illustrative 5 km/h)* with valid stationary conditions, drive to Hall-confirmed target within 10 s *(illustrative)*, stop immediately on speed-interlock violation and stop/reverse on obstruction with bounded retries and cooldown *(illustrative: two retries, 3–10 min)*. | Prevent entrapment and unintended motion while driving. | QM / ASIL-B obstruction *(illustrative)* | `REQ-BODY-MIR-003` analogy, `REQ-BD-FN-002`, `REQ-BD-SF-002` [Ref 10, Ref 11] | HIL interlock matrix, obstruction test rod and thermal chamber | `UC-COL-03`, `UC-COL-04` |
| `REQ-COL-FN-003` | SYS.1 | Driver cancel, paddle and hands-on events shall be published as E2E-protected `DriverOverride` signals to `ECU-AD-CTRL` / `ECU-CH-EPS` / `ECU-PT-ECM` with fixed priority and shall never directly actuate steering or braking. | Preserve driver authority and ASIL-D chassis authority boundary. | ASIL-B *(illustrative)* | `REQ-BD-FN-004`, `REQ-BD-IF-004`, `REQ-BD-SF-004` [Ref 7, Ref 9] | HIL override timing and authority-boundary FFI review | `UC-COL-02` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-COL-PT-001` | SYS.2 | Obstruction current cut-off shall occur within 2 ms *(illustrative)* in hardware and software stop/reverse within 500 ms *(illustrative)*; `DriverOverride` issuance from validated switch receipt shall complete within 20 ms *(illustrative)*; speed-interlock motor stop within 50 ms *(illustrative)*. | Bound entrapment energy and driver override latency. | ASIL-B *(illustrative)* | `REQ-BD-PT-001`, `REQ-BD-SF-002` | Hardware current-step bench test and HIL timing measurement | `UC-COL-02`, `UC-COL-04` |
| `REQ-COL-PT-002` | SWE.2 | `SWC-BD-STALK-MUX` shall run in a 5 ms cyclic task, `SWC-BD-COL-ADJ` in a 5 ms task, `SWC-BD-DRV-OVERRIDE` in a 5 ms task and `SWC-BD-COL-DIAG` in a 10 ms task with WCET <= 30 % of each period *(illustrative)*; LIN commander schedule runs at 19.2 kbit/s typical within 1–20 kbit/s [Ref 6]. | Deterministic isolation of safety-relevant tasks. | ASIL-B *(illustrative)* | `REQ-BD-PT-003`, `REQ-BD-SF-003` | Target WCET measurement and schedule-table audit | `UC-COL-01`, `UC-COL-03` |
| `REQ-COL-PT-003` | NFR | Column-function-attributable parked current shall meet LV 124 E-19 ≤ 0.1 mA averaged over 12 h at `T <= 40 °C` (≤ 0.2 mA above `+40 °C`) for wake-capable supply [Ref 17]; per-ZCU allocation < 5 mA *(assumption)* requires OEM exemption reconciliation. | Prevent battery discharge during parking. | QM / P2 | `REQ-BD-PT-004`, `REQ-BD-EN-002` | E-19 bench measurement over 12 h | `UC-COL-01` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-COL-SF-001` | SYS.1 | Safety Goal: prevent column-adjust entrapment injury and phantom driver-override commands under single-point faults; ASIL determined by vehicle HARA, catalogue allocation ASIL-B *(illustrative)*; conservative obstruction target ≤ 100 N in the 4–200 mm zone by analogy to UN R21 / FMVSS 118 *(assumption pending OEM HARA)*. | ISO 26262 concept-phase goal for pinch and unintended-command hazards [Ref 8, Ref 9, Ref 10, Ref 11]. | ASIL-B *(illustrative)* | `REQ-BD-SF-001`, `HAZ-BD-001` | HARA/FTA/FMEA sign-off and obstruction force trace | `UC-COL-04`, `UC-COL-05` |
| `REQ-COL-SF-002` | SYS.2 | TSR: column motor enables shall use dual-inverted storage, E2E CRC + counter + Data-ID verification before actuation, and an SBC independent watchdog/hardware cut-off path; safe state = motor off at current position, all stalk/override outputs suppressed on matrix fault, Dem report. | Detect systematic/random faults and enforce FFI against QM comfort runnables per ISO 26262-9 [Ref 9]. | ASIL-B *(illustrative)* | `REQ-BD-SF-002`, `REQ-BD-SF-003`, `REQ-BD-SF-004` | Fault injection on CRC, counter, dual-word, matrix short and watchdog | `UC-COL-03`, `UC-COL-05` |
| `REQ-COL-SF-003` | SWE.1 | SSR: an absent heartbeat shall **not** assert column motor motion or ADAS cancel; speed above interlock threshold shall immediately halt adjustment; E2E/SecOC rejection or matrix short shall fail silent and report `Dem` immediately. | Fail-safe rather than fail-dangerous on communication or switch faults. | ASIL-B *(illustrative)* | `REQ-BD-IF-004`, `REQ-BD-SF-003` | Unit fault injection and integration HIL | `UC-COL-02`, `UC-COL-04` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-COL-SE-001` | SYS.2 | CAN FD `StalkEvent`, `DriverOverride` and `ColumnAdjCmd` I-PDUs shall be protected by SecOC MAC and freshness value through PduR/CSM; replay, MAC mismatch or freshness rollback shall be rejected and logged [Ref 5]. | Prevent spoofed driver override or unauthorised column motion. | Security P1 *(assumption)* | `REQ-BD-SE-002`, `REQ-BD-IF-001` | SecOC negative test with replayed and truncated MAC | `UC-COL-02` |
| `REQ-COL-SE-002` | SWE.1 | Protected diagnostic writes to travel limits, switch maps and obstruction thresholds shall require `0x27` SecurityAccess or `0x29` Authentication first; HSM-backed key storage with anti-rollback counter — `0x27` is SecurityAccess and `0x29` is Authentication in ISO 14229-1:2026 [Ref 12, Ref 13]. | Block unauthorised adjustment-range or override calibration. | Security P1 *(assumption)* | `REQ-BD-SE-003`, `REQ-BD-CF-004` | UDS authentication-bypass and signed-rollback test | `UC-COL-06` |
| `REQ-COL-SE-003` | SWE.2 | Gateway shall reject unauthenticated DoIP routing activation and unauthenticated SOME/IP service offers; security events shall be forwarded to `ECU-SY-SEC` without exporting key material. | Bound external attack surface. | Security P2 *(assumption)* | `REQ-BD-SE-004` | Penetration test on diagnostic and service ports | `UC-COL-06` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-COL-DI-001` | SYS.2 | The column function shall support UDS `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x2E`, `0x2F`, `0x31`, `0x19`, `0x14` over DoIP/CAN FD with `Dcm` at OSI layers 5–7 and `Dem` event/snapshot storage; P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(illustrative calibration)* [Ref 12, Ref 14]. | Common EOL and service diagnostic baseline. | QM / P1 | `REQ-BD-DI-001`, `REQ-BD-DI-003` | UDS conformance suite and timing measurement | `UC-COL-06` |
| `REQ-COL-DI-002` | SWE.2 | LIN column responders, where fitted, shall be reachable via UDSonLIN segmented transport on `0x3C`/`0x3D` with classic checksum, per-node NAD and functional NAD `0x7E` single-frame only; the commander shall detect schedule starvation [Ref 6, Ref 13, Ref 15]. | Reach column switch/Hall responder nodes. | QM / P1 | `REQ-BD-DI-002`, `REQ-BD-CF-002` | Gateway segmentation and starvation fault test | `UC-COL-06` |
| `REQ-COL-DI-003` | SWE.3 | DTCs shall store a snapshot of battery voltage, junction temperature, switch-matrix ADC code, motor current, Hall position, vehicle speed and SecOC/E2E failure counters; `0x31` RoutineControl shall cover Hall learn, switch-matrix self-test and obstruction threshold check *(DTC hex codes illustrative)* [Ref 12]. | Traceable diagnosis and EOL validation. | QM / P2 | `REQ-BD-DI-003`, `REQ-BD-SF-004` | Fault injection plus `0x19` snapshot readback | `UC-COL-04`, `UC-COL-06` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-COL-CF-001` | SYS.1 | Authenticated NVM coding shall select `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` and disable absent motors/paddles at a configuration gate rather than unconditional branching; invalid CRC defaults to manual-column safe coding and fail-silent overrides. | One binary across variants with deterministic fallback. | QM / P1 | `REQ-BD-CF-001`, `REQ-BD-CF-003` | Variant matrix test and NVM CRC corruption test | `UC-COL-01`, `UC-COL-03` |
| `REQ-COL-CF-002` | SWE.2 | LDF, NAD tables, switch-map ADC windows, travel limits and obstruction trip curves shall be generated from the canonical D4 topology with unique NAD per responder and CRC-protected calibration sets [Ref 6, Ref 17]. | Avoid frame collision and calibration drift. | QM / P1 | `REQ-BD-CF-002`, `REQ-BD-CF-004` | LDF static audit and bus schedule trace | `UC-COL-01`, `UC-COL-06` |
| `REQ-COL-CF-003` | SWE.3 | Market coding shall select UN R121 / FMVSS 101 control-telltale policy and regional ADAS-override policy by data without forking safety mechanism source code; 24 V `VAR-CVAN-001` shall select ISO 16750-2 code E limits [Ref 7, Ref 16]. | Regulatory compliance by configuration. | QM / ASIL-B override *(illustrative)* | `REQ-BD-CF-003`, `REQ-BD-EN-001` | Market-coding regression and 24 V bench test | `UC-COL-02`, `UC-COL-03` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-COL-IF-001` | SYS.2 | CAN FD I-PDUs shall use ISO 11898-1/-2 frames, little-endian byte order unless a service contract states otherwise, RTE-invoked `E2EXf` [Ref 4] and SecOC MAC + freshness value on `StalkEvent`, `DriverOverride` and `ColumnAdjCmd` [Ref 5]. | Interoperable, tamper-evident zone communication. | ASIL-B *(illustrative)* | `REQ-BD-IF-001`, `REQ-BD-SE-002` | Bus trace with CRC/counter/MAC fault injection | `UC-COL-01`, `UC-COL-02` |
| `REQ-COL-IF-002` | SWE.2 | LIN 2.2A signal frames shall carry 1–8 data bytes with PID parity and enhanced checksum for 2.x responders; `0x3C`/`0x3D` diagnostic frames always use classic checksum; safety-relevant override frames add a payload counter *(illustrative)* [Ref 6, Ref 15]. | Detect corrupted or stale switch and override data. | ASIL-B *(illustrative)* | `REQ-BD-IF-003`, `REQ-BD-PT-003` | LIN conformance and checksum/counter fault injection | `UC-COL-02` |
| `REQ-COL-IF-003` | SWE.1 | `VehicleSpeed`, `GearState` and `DriverOverride` over CAN FD / SOME/IP + SD shall carry a sequence counter with MACsec on the backbone *(illustrative)*; timeout *(illustrative 300 ms; SD TTL 3 s assumption)*shall halt column adjustment and hold last safe position. | Preserve safe state on service loss. | ASIL-B *(illustrative)* | `REQ-BD-IF-002`, `REQ-BD-IF-004` | Network fault injection and E2E status check | `UC-COL-03` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-COL-EN-001` | HWE | Hardware shall meet ISO 16750-2:2023 code A 6–16 V DC, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage and load dump test A or B per vehicle architecture; 24 V variant uses code E 10–32 V [Ref 16]. | Electrical stress survival without unsafe column motion or phantom stalk events. | ASIL-B *(illustrative)* | `REQ-BD-EN-001`, `REQ-BD-EN-004` | ISO 16750-2 lab qualification and functional status check | `UC-COL-03` |
| `REQ-COL-EN-002` | HWE | Qualification shall apply OEM-derived LV 124 E-01..E-23 (E-17 short circuit, E-19 closed-circuit current, E-22 overcurrent) [Ref 17]; EMC shall be qualified separately under **UN R10 07 series** (30 V/m 20–2000 MHz >90%, 10 V/m 2000–6000 MHz >90% for ALSE/vehicle methods) and CISPR 25 because ISO 16750-2 excludes EMC [Ref 18, Ref 19, Ref 16]. | RF immunity must not generate phantom override or uncontrolled column travel. | QM / P1 | `REQ-BD-EN-002`, `REQ-BD-EN-005` | LV 124 and UN R10 EMC test reports | `UC-COL-01`, `UC-COL-03` |
| `REQ-COL-EN-003` | HWE | Column motor H-bridges shall derate on junction-temperature rise and cut off before thermal shutdown *(thresholds illustrative)*; outputs shall survive LV 124 E-22 3× nominal for 30 min at `Tmax` [Ref 17]. | Prevent thermal damage and sudden loss of position hold. | ASIL-B *(illustrative)* | `REQ-BD-EN-003`, `REQ-BD-SF-004` | Thermal chamber load test and current trip measurement | `UC-COL-03`, `UC-COL-04` |

---

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Level chain `DOM` → `SWE.4` with paired `ATP` / `STP` / `ITP` / `UTP`

| Level | Development artifact / ID | Statement | Traced REQ IDs | Paired test artifact | Verification focus | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-COL-001` | Body driver-control domain intent: stalk/wheel switch matrix, driver override, power column telescope/tilt with obstruction and driving-state interlock, UN R121/FMVSS 101 control identification across `VAR-*` | `REQ-COL-FN-001`..`003`, `REQ-BD-SF-001` | `ATP-COL-001` (Acceptance Test Plan) | Vehicle-level regulatory, ergonomic and safety acceptance | **Status**: Approved |
| `SYS.1` | `SYS1-COL-001` | Vehicle functional and safety goals: stalk latency ≤ 20 ms *(illustrative)*, override integrity, obstruction stop/reverse ≤ 500 ms *(illustrative)*, stationary interlock and UN R21-analogy force target ≤ 100 N *(assumption)* | `REQ-COL-FN-001`, `REQ-COL-SF-001`, `REQ-COL-PT-001` | `ATP-COL-002` (Vehicle Acceptance) | HARA validation, obstruction bench, control/telltale witness [Ref 7] | **Status**: Approved |
| `HAZ` | `HAZ-COL-001` | Hazard: column adjust pinch/entrapment or switch-matrix short generating phantom turn/ADAS-cancel commands; ASIL-B *(illustrative pending OEM HARA)* | `REQ-COL-SF-001`, `REQ-COL-PT-001` | `ATP-COL-002` | Hazard-to-goal trace, FFI and force/latency reconciliation | **Status**: Approved |
| `SYS.2` | `SYS2-COL-001` | Allocate mux/adj/override/diag SWCs to `ZCU-FL`, CAN FD + LIN + local matrix/H-bridge, TSRs, 2 ms hardware cut-off *(illustrative)*, SecOC/E2EXf, G2 + G1 gates | `REQ-COL-PT-001`, `REQ-COL-SF-002`, `REQ-COL-IF-001` | `STP-COL-001` (System Test Plan) | HIL network fault injection, obstruction timing, interlock matrix | **Status**: Approved |
| `HWE` | `HWE-COL-001` | Switch-matrix ADC/DIO with window comparators, column H-bridges with current/Hall sense, SBC watchdog/cut-off, ISO 16750-2 / LV 124 / UN R10 07 series limits | `REQ-COL-EN-001`..`003`, `REQ-COL-SF-002` | `STP-COL-002` (Hardware Integration Test) | Bench electrical stress, matrix shorts, E-19/E-22, EMC, thermal | **Status**: Approved |
| `SWE.1` | `SWE1-COL-001` | Software safety and security requirements: dual-inverted motor enables, E2E checks, SecOC rejection, fail-silent matrix, speed interlock, Dem reporting, FFI | `REQ-COL-SF-003`, `REQ-COL-SE-001`..`003` | `ITP-COL-001` (Software Integration Test Plan) | SiL/vECU E2E, SecOC, safety mechanism and diagnostic verification | **Status**: Approved |
| `SWE.2` | `SWE2-COL-001` / `ARCH-COL-001` | AUTOSAR CP R26-11 SWC partitioning (4 SWCs), RTE/VFB ports, 5/10 ms runnable scheduling, BSW Com/PduR/SecOC/E2EXf/Dcm/Dem/NvM/WdgM mapping [Ref 4, Ref 5, Ref 14] | `REQ-COL-PT-002`, `REQ-COL-DI-002`, `REQ-COL-CF-002` | `ITP-COL-002` (Component Integration Test) | SWC-to-SWC and SWC-to-BSW integration on target/vECU | **Status**: Approved |
| `SWE.3` | `SWE3-COL-001` / `MOD-COL-001` | Module/detailed design: per-SWC state machines, matrix plausibility, obstruction debounce/reversal, speed interlock, bounded loop and error return codes | `REQ-COL-DI-003`, `REQ-COL-CF-003`, `REQ-COL-IF-002` | `UTP-COL-001` (Unit Test Plan) | Unit boundary, fault injection, state coverage, WCET | **Status**: Approved |
| `SWE.4` | `SWE4-COL-001` | Code-level constructs: static allocation, bounded loops, MISRA C:2025 / CERT C guards, dual-inverted safety word, explicit init, Dem call | `REQ-COL-SF-002`, `REQ-COL-SE-002` | `UTP-COL-002` (Unit Verification Report) | Static analysis, MC/DC where applicable, object-code and compiler check | **Status**: Approved |

### 4.2 Spec Kit + v-model artifact gate map

| Spec Kit + v-model ID | Artifact | Gate relation | Paired verification | Status |
|---|---|---|---|---|
| `REQ-COL-001`..`024` | Requirement set (Section 3, 8 groups) | Drives `ATP-COL-001`/`002`, `HAZ-COL-001` | `ATP` acceptance | **Status**: Approved |
| `SYS-COL-001`, `STP-COL-001`/`002` | System architectural design + system/HW test specs | Realises `SYS.1`/`SYS.2`/`HWE` | `STP` system integration | **Status**: Approved |
| `HAZ-COL-001` | HARA / FTA / FMEA for column entrapment and phantom override | Feeds `SYS1-COL-001` Safety Goal and `SYS2-COL-001` TSR | ISO 26262 safety review | **Status**: Approved |
| `ARCH-COL-001`, `ITP-COL-001`/`002` | Software architectural design + integration test specs | **Implements**: `SWE1-COL-001` at `SWE.1`/`SWE.2` | `ITP` integration | **Status**: Approved |
| `MOD-COL-001`, `UTP-COL-001`/`002` | Module design + unit test specs | **Implements**: `ARCH-COL-001` at `SWE.3`/`SWE.4` | `UTP` unit verification | **Status**: Approved |
| `TRACE-COL-001` | Bidirectional traceability matrix | `DOM` <-> `SYS.1` <-> `HAZ` <-> `SYS.2` <-> `HWE` <-> `SWE.1` <-> `SWE.2` <-> `SWE.3` <-> `SWE.4` | Coverage check at every gate | **Status**: Approved |

**Implements directives:** `SWE1-COL-001` **Implements**: `SYS2-COL-001`; `SWE2-COL-001` / `ARCH-COL-001` **Implements**: `SWE1-COL-001`; `SWE3-COL-001` / `MOD-COL-001` **Implements**: `ARCH-COL-001`; `SWE4-COL-001` **Implements**: `MOD-COL-001`. **Status**: Approved *(pending OEM HARA, UN R21-analogy column force calibration and ADAS override authority sign-off)*.

### 4.3 Diagram — global stalk, override and column interlock interaction

```mermaid
sequenceDiagram
  participant "Steering Wheel Switch" as SW
  participant "ECU-PT-VCU" as VCU
  participant "SWC-BD-COL-DIAG" as DIAG
  participant "SWC-BD-STALK-MUX" as MUX
  participant "SWC-BD-DRV-OVERRIDE" as OVR
  participant "SWC-BD-COL-ADJ" as ADJ
  participant "Dem" as DEM
  SW->>MUX: "Resolved ADC code and debounce"
  MUX->>DIAG: "Plausibility OK and StalkEvent"
  DIAG->>OVR: "Validated DriverOverride with E2E"
  OVR->>DIAG: "CAN FD broadcast to ADAS and EPS"
  VCU->>DIAG: "VehicleSpeed 0 km/h SecOC"
  DIAG->>ADJ: "Stationary interlock granted"
  ADJ->>ADJ: "Telescope toward memory target"
  VCU->>DIAG: "VehicleSpeed above threshold SecOC"
  DIAG->>ADJ: "Speed interlock violation"
  ADJ->>ADJ: "Immediate motor stop and position hold"
  MUX->>DEM: "Dem_SetEventStatus switch matrix short"
  DIAG->>OVR: "Fail-silent suppress all override outputs"
```

Traces: `REQ-COL-FN-001`, `REQ-COL-FN-002`, `REQ-COL-SF-003`.

---

## 5. Per-SWC Design (4 SWCs)

### 5.0 SWC partition and canonical mapping

| Detailed SWC in this dossier | D4 domain SWC baseline | AUTOSAR partition | Primary ASIL *(illustrative)* | Core responsibility |
|---|---|---|---|---|
| `SWC-BD-STALK-MUX` | `SWC-BD-STALK-MUX` | CP Application, ASIL-B partition | ASIL-B | Switch-matrix scan, debounce, ADC window and mutual-exclusion plausibility, fail-silent on short |
| `SWC-BD-COL-ADJ` | `SWC-BD-COL-ADJ` | CP Application, ASIL-B partition | ASIL-B (obstruction) | Telescope/tilt drive, memory recall, Hall end-stop, obstruction reversal, speed interlock |
| `SWC-BD-DRV-OVERRIDE` | `SWC-BD-DRV-OVERRIDE` | CP Application, ASIL-B partition | ASIL-B | Authenticated cancel/paddle/hands-on distribution and authority-boundary enforcement |
| `SWC-BD-COL-DIAG` | `SWC-BD-DIAG` | CP Application, QM / security-critical | QM / security | SecOC/E2EXf status aggregation, UDS/UDSonLIN gateway, Dem/NvM and security events |

### 5.1 `SWC-BD-STALK-MUX` — Switch Matrix Scan and Plausibility

**Responsibility.** Convert raw ADC/DIO switch-matrix samples into validated, debounced `StalkEvent` codes with mutual-exclusion checks and fail-silent suppression on short/stuck faults. Implements `SWE3-COL-001`, **Implements**: `ARCH-COL-001`, **Status**: Approved.

#### 5.1.1 Block architecture

```mermaid
flowchart LR
  ADC["Resistor ladder ADC and DIO matrix"] --> WIN["ADC window and mutual-exclusion decoder"]
  CFG["NVM switch map and variant coding"] --> WIN
  WIN --> DEB["Debounce and transition filter"]
  DEB --> ENC["StalkEvent encoder with counter"]
  WIN --> FAULT["Short and stuck-matrix classifier"]
  FAULT --> SILENT["Fail-silent output gate"]
  ENC --> SILENT
  SILENT --> OVR["DRV-OVERRIDE and DIAG ports"]
  FAULT --> DEM["Dem event reporting"]
```

Traces: `REQ-COL-FN-001`, `REQ-COL-SF-002`, `REQ-COL-PT-002`.

#### 5.1.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["5 ms runnable entry"] --> CFGOK["NVM switch map CRC valid"]
  CFGOK -->|"No"| SILENT["Suppress all StalkEvent outputs and Dem coding fault"]
  CFGOK -->|"Yes"| WIN["ADC code inside valid window and no mutual exclusion"]
  WIN -->|"No"| SHORT["Start stuck-short debounce counter"]
  SHORT --> CONF["Fault confirmed above debounce"]
  CONF -->|"Yes"| SILENT
  CONF -->|"No"| DEB
  WIN -->|"Yes"| DEB["Switch stable for calibrated debounce"]
  DEB -->|"No"| HOLD["Hold last valid state, emit no new event"]
  DEB -->|"Yes"| ENC["Encode StalkEvent with counter and E2E"]
  ENC --> OUT["Publish to DRV-OVERRIDE and DIAG"]
  HOLD --> OUT
  SILENT --> OUT
```

Traces: `REQ-COL-FN-001`, `REQ-COL-SF-003`; ADC windows and debounce *(illustrative)*.

#### 5.1.3 Interaction sequence (stalk event and matrix short)

```mermaid
sequenceDiagram
  participant "Switch Matrix ADC" as HW
  participant "SWC-BD-STALK-MUX" as MUX
  participant "SWC-BD-DRV-OVERRIDE" as OVR
  participant "SWC-BD-COL-DIAG" as DIAG
  participant "Dem" as DEM
  HW-->>MUX: "ADC code TURN_LEFT stable"
  MUX->>DIAG: "Diagnostic raw code OK"
  MUX->>OVR: "StalkEvent TURN_LEFT with counter"
  HW-->>MUX: "ADC code outside all valid windows"
  MUX->>MUX: "Stuck-short debounce counter increments"
  MUX->>DEM: "Dem_SetEventStatus switch matrix short"
  MUX->>OVR: "Fail-silent suppress all StalkEvent outputs"
  OVR->>DIAG: "OverrideOutputsSuppressed flag"
```

Traces: `REQ-COL-DI-003`, `REQ-COL-SF-003`.

#### 5.1.4 State machine

```mermaid
stateDiagram-v2
  state "IDLE_VALID" as IDLE
  state "DEBOUNCE_PENDING" as DEB
  state "EVENT_VALID" as EVENT
  state "MATRIX_SHORT" as SHORT
  state "FAIL_SILENT" as SILENT
  [*] --> IDLE
  IDLE --> DEB: "Switch transition detected"
  DEB --> EVENT: "Stable beyond debounce and valid window"
  DEB --> SHORT: "Invalid window or mutual exclusion"
  EVENT --> IDLE: "Event consumed"
  SHORT --> SILENT: "Fault confirmed"
  SHORT --> IDLE: "Transient glitch recovered below debounce"
  SILENT --> IDLE: "Matrix healthy after self-test and 0x14 clear"
```

Traces: `REQ-COL-FN-001`, `REQ-COL-SF-003`.

#### 5.1.5 Interface, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | Switch-matrix ADC channels and DIO lines; NVM switch-map table. |
| **Outputs** | `StalkEvent` with counter, `MatrixHealth`, `Dem` events. |
| **Scheduling** | 5 ms cyclic runnable in ASIL-B partition; WCET <= 30 % of period *(illustrative)*. |
| **Calibration** | ADC window bounds per switch state, debounce time, mutual-exclusion mask, stuck-short confirmation count *(illustrative)*. |
| **Failure modes / DTC / UDS** | Switch matrix short/stuck `B2223-01` *(illustrative)*; stalk stuck `B2223-02`; E2E invalid `U0140`; read via `0x19`, switch-map coding via `0x2E` behind `0x27`/`0x29`, matrix self-test via `0x31`. |

### 5.2 `SWC-BD-COL-ADJ` — Column Telescope/Tilt Drive and Obstruction Reversal

**Responsibility.** Drive telescope/tilt motors under stationary interlock with Hall position feedback, current/Hall obstruction reversal, bounded retries and independent hardware cut-off. Implements `SWE3-COL-001`, **Implements**: `ARCH-COL-001`, **Status**: Approved.

#### 5.2.1 Block architecture

```mermaid
flowchart LR
  CMD["ColumnAdjCmd and MemoryProfile via RTE"] --> E2E["E2EXf and SecOC status gate"]
  SPEED["VehicleSpeed and GearState E2E"] --> INT["Stationary interlock"]
  CFG["NVM travel limits and curves"] --> ARB["Position and travel arbiter"]
  E2E --> ARB
  INT --> ARB
  ARB --> EN["Dual-inverted enable and retry limiter"]
  SENS["Hall position and motor current"] --> SUP["Obstruction and end-stop supervisor"]
  SUP --> EN
  EN --> HB["H-bridge and eFuse"]
  HB --> MOT["Telescope and tilt motors"]
  SUP --> FAULT["Fault classifier and cooldown"]
  FAULT --> DEM["Dem event reporting"]
  WDG["SBC independent watchdog"] --> HB
```

Traces: `REQ-COL-FN-002`, `REQ-COL-SF-002`, `REQ-COL-EN-003`.

#### 5.2.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["5 ms runnable entry"] --> CFGOK["NVM coding CRC valid"]
  CFGOK -->|"No"| SAFE["Inhibit adjustment, hold position, Dem NVM fault"]
  CFGOK -->|"Yes"| E2EOK["E2E CRC counter Data-ID and SecOC OK"]
  E2EOK -->|"No"| HOLD["Hold last position and Dem comm fault"]
  E2EOK -->|"Yes"| STAT["VehicleSpeed below threshold and P or neutral"]
  STAT -->|"No"| SAFE
  STAT -->|"Yes"| OBSTR["Current above trip or Hall no-progress"]
  OBSTR -->|"Yes"| REV["Hardware cut-off and bounded reverse"]
  REV --> COOL["Retry limit and cooldown timer start"]
  OBSTR -->|"No"| TEMP["Junction above derate threshold"]
  TEMP -->|"Yes"| DERATE["PWM duty derate"]
  TEMP -->|"No"| DRIVE["Dual-inverted enable and drive toward target"]
  DERATE --> CONF["Hall position and end-stop check"]
  DRIVE --> CONF
  CONF --> END["Publish ColumnPosStatus to DIAG"]
  HOLD --> END
  SAFE --> END
  COOL --> END
```

Traces: `REQ-COL-FN-002`, `REQ-COL-SF-003`, `REQ-COL-DI-003`; force/current/speed thresholds *(illustrative)*.

#### 5.2.3 Interaction sequence (obstruction reversal and speed interlock)

```mermaid
sequenceDiagram
  participant "ECU-PT-VCU" as VCU
  participant "SWC-BD-COL-DIAG" as DIAG
  participant "SWC-BD-COL-ADJ" as ADJ
  participant "Telescope Motor and Hall" as HW
  participant "Dem" as DEM
  VCU->>DIAG: "VehicleSpeed 0 km/h and Gear P SecOC"
  DIAG->>ADJ: "Stationary interlock granted"
  ADJ->>HW: "Dual-inverted enable and telescope toward memory"
  HW-->>ADJ: "Current spike and Hall no-progress"
  ADJ->>HW: "Hardware cut-off and bounded reverse"
  ADJ->>DEM: "Dem_SetEventStatus column obstruction with snapshot"
  VCU->>DIAG: "VehicleSpeed above threshold SecOC"
  DIAG->>ADJ: "Speed interlock violation"
  ADJ->>HW: "Immediate motor stop and hold position"
```

Traces: `REQ-COL-FN-002`, `REQ-COL-PT-001`, `REQ-COL-SF-003`.

#### 5.2.4 State machine

```mermaid
stateDiagram-v2
  state "COL_IDLE" as IDLE
  state "ADJUSTING" as ADJ
  state "OBSTRUCTION_REVERSE" as REV
  state "COOLDOWN" as COOL
  state "INTERLOCK_HOLD" as HOLD
  [*] --> IDLE
  IDLE --> ADJ: "Valid request and stationary interlock"
  ADJ --> IDLE: "Hall target reached"
  ADJ --> REV: "Current trip or Hall no-progress"
  REV --> COOL: "Dem stored and retries bounded"
  COOL --> IDLE: "Cooldown expired and self-test pass"
  ADJ --> HOLD: "Speed above threshold or E2E invalid"
  IDLE --> HOLD: "NVM CRC invalid or communication lost"
  HOLD --> IDLE: "Interlock restored and valid communication"
```

Traces: `REQ-COL-FN-002`, `REQ-COL-SF-003`, `REQ-COL-EN-003`.

#### 5.2.5 Interface, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `ColumnAdjCmd`, `MemoryProfile`, `VehicleSpeed`, `GearState`, `PowerModeState` via RTE; Hall/current/temperature ADC; NVM travel limits; `E2EXf`/SecOC return codes. |
| **Outputs** | `ColumnPosStatus`, `ColumnFaultBitmap`, H-bridge PWM, dual-inverted enable word to SBC cut-off logic, `Dem` events. |
| **Scheduling** | 5 ms cyclic runnable in ASIL-B partition; 2 ms hardware comparator cut-off independent of MCU software; WCET <= 30 % of period *(illustrative)* [Ref 9]. |
| **Calibration** | Speed interlock threshold *(illustrative 5 km/h)*, nominal/trip current, Hall counts, end-stop timeout, retry bound, cooldown, travel limits *(illustrative)*; CRC-protected NVM per `VAR-*`. |
| **Failure modes / DTC / UDS** | Column adjust obstruction `B2223-03` *(illustrative)*; Hall plausibility `B2223-04`; E2E invalid `U0140`; SecOC reject `U0100`; read via `0x19`, clear via `0x14`, Hall learn via `0x31` behind `0x27`/`0x29`. |

### 5.3 `SWC-BD-DRV-OVERRIDE` — Driver Override Distribution and Authority Boundary

**Responsibility.** Publish E2E-protected cancel/paddle/hands-on driver-intent events with fixed priority while never directly actuating steering, braking or propulsion. Implements `SWE3-COL-001`, **Implements**: `ARCH-COL-001`, **Status**: Approved.

#### 5.3.1 Block architecture

```mermaid
flowchart LR
  EVT["Validated StalkEvent and paddle or hands-on"] --> PRI["Override priority and mutual exclusion"]
  CFG["NVM override policy and market coding"] --> PRI
  AUTH["SecOC and E2EXf status"] --> GATE["Authenticated publish gate"]
  PRI --> GATE
  GATE --> CAN["CAN FD StalkEvent and DriverOverride I-PDUs"]
  GATE --> HPC["SOME/IP DriverIntent to HPC-ADAS"]
  PRI --> DEM["Dem event reporting"]
  MON["Consumer acknowledgement and timeout monitor"] --> DEM
```

Traces: `REQ-COL-FN-003`, `REQ-COL-SF-003`, `REQ-COL-SE-001`.

#### 5.3.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["5 ms runnable entry"] --> MUXOK["Switch matrix health OK"]
  MUXOK -->|"No"| SILENT["Suppress all override outputs and Dem matrix fault"]
  MUXOK -->|"Yes"| AUTH["SecOC MAC freshness and E2E OK"]
  AUTH -->|"No"| SILENT2["Hold last safe no-override state and Dem comm fault"]
  AUTH -->|"Yes"| EVT["Valid cancel paddle or hands-on event"]
  EVT -->|"No"| NOEVT["Publish neutral DriverOverride state"]
  EVT -->|"Yes"| PRI["Apply fixed priority and mutual exclusion"]
  PRI --> PUB["Publish E2E-protected DriverOverride"]
  PUB --> ACK["Monitor consumer timeout and log"]
  SILENT --> OUT["Notify DIAG and consumers of suppression"]
  SILENT2 --> OUT
  NOEVT --> OUT
  ACK --> OUT
```

Traces: `REQ-COL-FN-003`, `REQ-COL-SF-003`, `REQ-COL-SE-003`.

#### 5.3.3 Interaction sequence (ADAS cancel override and matrix fault)

```mermaid
sequenceDiagram
  participant "SWC-BD-STALK-MUX" as MUX
  participant "SWC-BD-DRV-OVERRIDE" as OVR
  participant "ECU-AD-CTRL" as ADAS
  participant "SWC-BD-COL-DIAG" as DIAG
  participant "Dem" as DEM
  MUX->>OVR: "StalkEvent CANCEL with counter"
  OVR->>ADAS: "DriverOverride CANCEL CAN FD E2E and SecOC"
  ADAS-->>OVR: "Acknowledgement and state change"
  MUX->>DIAG: "MatrixHealth FAULT"
  DIAG->>OVR: "Fail-silent command"
  OVR->>ADAS: "OverrideOutputsSuppressed flag"
  OVR->>DEM: "Dem_SetEventStatus fail-silent override"
```

Traces: `REQ-COL-FN-003`, `REQ-COL-SF-003`, `REQ-BD-IF-004`.

#### 5.3.4 Interface, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `StalkEvent`, `MatrixHealth`, `PaddleState`, `HandsOnState` via RTE; SecOC/E2EXf status codes. |
| **Outputs** | `DriverOverride`, `OverrideOutputsSuppressed`, `Dem` events. |
| **Scheduling** | 5 ms cyclic runnable in ASIL-B partition; WCET <= 30 % of period *(illustrative)*. |
| **Calibration** | Override priority order, mutual-exclusion mask, consumer timeout *(illustrative 300 ms)*, hands-on hysteresis *(illustrative)*. |
| **Failure modes / DTC / UDS** | Override lost `U0100` *(illustrative)*; matrix-induced suppression `B2223-01`; read via `0x19`, override policy coding via `0x2E` behind `0x27`/`0x29`. |

### 5.4 `SWC-BD-COL-DIAG` — Gateway and Diagnostics

**Responsibility.** Aggregate SecOC/E2EXf status, gateway UDS/UDSonLIN diagnostics, manage Dem/NvM and forward security events without exporting key material. Implements `SWE3-COL-001`, **Implements**: `ARCH-COL-001`, **Status**: Approved.

#### 5.4.1 Block architecture

```mermaid
flowchart LR
  CAN["CAN FD I-PDUs and SOME/IP requests"] --> SEC["SecOC verify and E2EXf inverse"]
  SEC --> ROUTE["Signal and diagnostic router"]
  LIN["LIN 2.2A 0x3C and 0x3D"] --> ROUTE
  ROUTE --> SWC["MUX ADJ DRV-OVERRIDE ports"]
  DCM["Dcm UDS L5 to L7"] --> AUTH["0x27 SecurityAccess or 0x29 Authentication"]
  AUTH --> ROUTE
  ROUTE --> DEM["Dem and FiM"]
  DEM --> NVM["NvM CRC-checked dataset"]
  ROUTE --> SYSEC["ECU-SY-SEC security event"]
```

Traces: `REQ-COL-DI-001`, `REQ-COL-DI-002`, `REQ-COL-SE-001`..`003`.

#### 5.4.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["10 ms runnable entry"] --> AUTH["Protected write authenticated 0x27 or 0x29"]
  AUTH -->|"No"| DENY["Reject NRC 0x33 and log security event"]
  AUTH -->|"Yes"| SEC["SecOC MAC freshness and E2E OK"]
  SEC -->|"No"| DROP["Drop PDU, Dem comm fault, column hold"]
  SEC -->|"Yes"| NAD["LIN NAD and schedule healthy"]
  NAD -->|"No"| LIMP["LIMP_GW, hold last column position, suppress overrides"]
  NAD -->|"Yes"| OK["Route signals and diagnostics normally"]
```

Traces: `REQ-COL-SE-001`, `REQ-COL-DI-002`, `REQ-COL-SF-003`.

#### 5.4.3 Interaction sequence (UDSonLIN Hall learn and secured coding)

```mermaid
sequenceDiagram
  participant "Tester via DoIP" as TEST
  participant "SWC-BD-COL-DIAG" as DIAG
  participant "Dcm and Dem" as DEM
  participant "NvM" as NVM
  participant "LIN Column Node" as NODE
  TEST->>DIAG: "UDS 0x10 extendedDiagnosticSession"
  TEST->>DIAG: "UDS 0x29 Authentication"
  DIAG-->>TEST: "Authentication OK"
  TEST->>DIAG: "UDS 0x2E travel limit DID"
  DIAG->>NVM: "CRC-checked NVM write"
  TEST->>DIAG: "UDS 0x31 Hall learn"
  DIAG->>NODE: "UDSonLIN 0x3C NAD"
  NODE-->>DIAG: "UDSonLIN 0x3D classic checksum"
  TEST->>DEM: "UDS 0x19 ReadDTCInformation"
  DEM-->>TEST: "DTC and snapshot speed current Hall matrix code"
```

Traces: `REQ-COL-DI-001`, `REQ-COL-DI-002`, `REQ-COL-SE-002`.

#### 5.4.4 Interface, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | CAN FD I-PDUs, SOME/IP requests, UDS frames, LIN `0x3D` responses, SecOC/E2EXf status codes. |
| **Outputs** | Validated RTE signals, UDSonLIN `0x3C` requests, `Dem`/`NvM` updates, `ECU-SY-SEC` events. |
| **Scheduling** | 10 ms cyclic runnable in QM/security partition; UDS timing P2Server 50 ms / P2* 5000 ms / S3Server 5000 ms *(illustrative)* [Ref 12]. |
| **Calibration** | NAD/LDF table, SD TTL *(3 s assumption)*, SecOC freshness sync, diagnostic session timeouts [Ref 6, Ref 15]. |
| **Failure modes / DTC / UDS** | LIN starvation / NAD collision `B2223-07` *(illustrative)*; SecOC replay `U0100`; `0x19`/`0x14`/`0x2E`/`0x31`, UDSonLIN `0x3C`/`0x3D`. |

### 5.5 SWE.4 code-level design guard (illustrative C pattern)

```c
#include <stdint.h>
/* MISRA C:2025 / CERT C: static storage, bounded loops, explicit init */
#define COL_ENABLE_OK        UINT16_C(0xA55Cu)
#define COL_ENABLE_INVERSE   UINT16_C(0x5AA3u)
#define COL_SPEED_INHIBIT_KPH UINT16_C(5u)

typedef struct {
    uint16_t ok;
    uint16_t inverse;
    uint16_t speed_kph;
    uint8_t  e2e_state;
    uint8_t  secoc_state;
} Col_AdjustEnableType;

static Col_AdjustEnableType g_col_adjust_enable = {
    COL_ENABLE_OK, COL_ENABLE_INVERSE, 0u, 0u, 0u
};

uint8_t Col_IsAdjustEnableValid(const Col_AdjustEnableType *p)
{
    uint8_t ret = 0u;
    if ((p != NULL) && (p->ok == COL_ENABLE_OK) &&
        (p->inverse == COL_ENABLE_INVERSE) &&
        (p->speed_kph <= COL_SPEED_INHIBIT_KPH) &&
        (p->e2e_state == 0u) && (p->secoc_state == 0u)) {
        ret = 1u;
    }
    return ret;
}
/* On invalid E2E/SecOC, speed above interlock, or obstruction trip:
   never assert the dual-inverted enable word, call Dem_SetEventStatus,
   and command bounded reverse or position hold. */
```

Traces: `REQ-COL-SF-002`, `REQ-COL-SF-003`, `REQ-COL-FN-002`; pattern aligned with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §7.

---

## 6. Failure Mode, DTC/UDS and Diagnostics Summary

| Failure mode | Detection mechanism | Safe state | DTC *(illustrative)* | UDS service | Trace |
|---|---|---|---|---|---|
| Switch matrix short / stuck | ADC window and mutual-exclusion decoder | Fail-silent, suppress all stalk/override outputs | `B2223-01`, `B2223-02` | `0x19`, `0x31` matrix self-test | `REQ-COL-FN-001`, `REQ-COL-SF-003` |
| Column adjust obstruction / stall | Hardware current comparator + Hall no-progress | Hardware cut-off, bounded reverse, cooldown | `B2223-03` | `0x19`, `0x14`, `0x31` Hall learn | `REQ-COL-FN-002`, `REQ-COL-PT-001` |
| Hall position plausibility | Redundant travel bounds and end-stop check | Hold position, inhibit recall | `B2223-04` | `0x19`, `0x2E` travel coding | `REQ-COL-DI-003` |
| Speed-interlock violation | E2E-valid `VehicleSpeed` above threshold | Immediate motor stop and position hold | `B2223-05` | `0x19`, `0x22` speed DID | `REQ-COL-SF-003` |
| CAN FD / SOME/IP timeout | Sequence counter + SD TTL | Column hold, no ADAS cancel from stale state | `U0140` | `0x19`, `0x22` | `REQ-COL-IF-003` |
| SecOC replay / MAC mismatch | Freshness counter + MAC verify at PduR | Drop PDU, log security event | `U0100` | `0x19`, `0x27`/`0x29` gate for writes | `REQ-COL-SE-001`, `REQ-COL-SE-002` |
| NVM calibration CRC invalid | CRC on double-buffered dataset | Manual-column safe coding, fail-silent overrides | `B2223-08` | `0x31` restore coding | `REQ-COL-CF-001` |

---

## Reality Cross-Check

- **Logical function vs metal box.** The 153-ID catalogue lists `ECU-BD-COL` as one canonical entry, but D4 reality analysis resolves steering-column switch and adjustment hardware across the column assembly, local switch matrix and zonal I/O [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1.2. `ECU-BD-COL` owns driver-intent acquisition and column-adjust supervision, **not** steering torque or ADAS arbitration, which remain with `ECU-CH-EPS` and `ECU-AD-CTRL`.
- **UN R21 anti-pinch scope boundary.** UN R21 para 5.8.3.1 / GB 11552 para 4.8.3.1 normatively require reversal before pinch force exceeds 100 N in the 4–200 mm zone for power-operated windows and roof panels, and FMVSS No. 118 S5 sets analogous test-rod rules [Ref 10, Ref 11]. These clauses do **not** certify steering-column telescope/tilt; the 100 N / 4–200 mm figures are adopted as a conservative *(assumption)* design target until OEM HARA and column-geometry test-rod measurements set the real force limit. Published power-window HARA literature rates unintended closing at ASIL A [Ref 20], so the catalogue's blanket ASIL-B for column obstruction remains provisional.
- **UN R79 / UN R121 / FMVSS 101 boundary.** UN R79 governs steering equipment (mechanical/functional steering system requirements) and UN R121 / FMVSS 101 govern control identification, telltales and indicators [Ref 3, Ref 7]. `ECU-BD-COL` interfaces to steering and ADAS via authenticated E2E signals only; column-adjust motor authority is separated from steering torque path by the `ZCU-FL` I/O island and FFI argument [Ref 9].
- **UN R10 07-series EMC split.** ISO 16750-2:2023 and LV 124 Part I cover electrical loads and closed-circuit current, not EMC [Ref 16, Ref 17]. Emissions and immunity must be qualified under UN R10 07 series (30 V/m over >90% of 20–2000 MHz with 25 V/m minimum; 10 V/m over >90% of 2000–6000 MHz with 8 V/m minimum for vehicle/ALSES methods) plus CISPR 25 [Ref 18, Ref 19]. Spurious stalk/override events or uncontrolled column motion under RF injection are specific failure criteria.
- **UDS service-number precision.** `0x27` is SecurityAccess (seed/key) and `0x29` is Authentication (certificate/PKI based) in ISO 14229-1:2026; UDSonLIN `0x3C`/`0x3D` always use classic checksum while LIN 2.x signal frames use enhanced checksum [Ref 12, Ref 13, Ref 6, Ref 15].
- **Quiescent-current tension.** LV 124 E-19 ≤ 0.1 mA averaged over 12 h at `T <= 40 °C` [Ref 17] conflicts with the D4 domain page's < 5 mA per front ZCU *(assumption)* unless an OEM closed-circuit-current exemption exists; this remains an open calibration conflict.
- **Open calibration ledger.** Confirm HARA/ASIL for column obstruction and driver-override integrity; column force/travel/retry/cooldown calibration against vehicle geometry; speed interlock threshold and memory-recall conditions; switch-matrix ADC windows and debounce; UN R79 / UN R121 / FMVSS 101 market applicability; LV 124 E-19 exemption vs per-ZCU budget; LDF schedule, NAD assignments and LIN timeouts; SecOC freshness sync and key provisioning; production DID/RID/DTC numbers; UN R10 07-series EMC matrix; 24 V code E variant qualification; FFI evidence with `ECU-CH-EPS` and `ECU-AD-CTRL` [Ref 9].

---

## References

1. D4 domain derivation. [D4 V-Model specification, §6 per-canonical-ID derivation (`ECU-BD-COL`)](../domains/04-body-comfort-lighting.md) and [D4 web reality cross-check](../web-evidence/04-body-comfort-lighting.md) (accessed 2026-12-26).
2. D4 01c architecture. [D4 zonal architecture derivation](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md) and [Canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) (accessed 2026-12-26).
3. UNECE / eCFR. [UN Regulation No. 79 — Steering equipment](https://unece.org/transport/vehicle-regulations), [UN Regulation No. 121 — Controls, tell-tales and indicators](https://unece.org/sites/default/files/2023-01/R121r2a5e.pdf) and [49 CFR 571.101 — FMVSS No. 101 controls and displays](https://www.ecfr.gov/current/title-49/section-571.101) (accessed 2026-12-26).
4. AUTOSAR. [AUTOSAR standards portal (R26-11 baseline)](https://www.autosar.org/standards/) and [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) (accessed 2026-12-26).
5. AUTOSAR. [AUTOSAR_CP_SWS_E2ETransformer, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf), [AUTOSAR_FO_PRS_E2EProtocol, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) and [AUTOSAR_CP_SWS_SecureOnboardCommunication, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) (accessed 2026-12-26).
6. LIN-CiA / ISO. [LIN 2.2A Specification Package](https://lin-cia.org/fileadmin/microsites/lin-cia.org/resources/documents/LIN_2.2A.pdf) and [ISO 17987-3:2025 — LIN protocol specification](https://www.iso.org/standard/85127.html) (accessed 2026-12-26).
7. UNECE / eCFR. [UN R121 Rev.2 Amendment 5](https://unece.org/sites/default/files/2023-01/R121r2a5e.pdf) and [49 CFR 571.101](https://www.law.cornell.edu/cfr/text/49/571.101) (accessed 2026-12-26).
8. ISO. [ISO 26262 road vehicles — functional safety series](https://www.iso.org/publication/PUB200262.html) and [ISO 26262-3:2018 concept phase](https://www.iso.org/standard/68385.html) (accessed 2026-12-26).
9. ISO. [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses](https://www.iso.org/standard/68391.html) and [ISO 26262-4:2018 — product development at the system level](https://www.iso.org/standard/68386.html?browse=ics) (accessed 2026-12-26).
10. UNECE / EUR-Lex. [UN Regulation No. 21, paragraph 5.8.3 auto-reversing requirements](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML?uri=CELEX:42008X0716%2801%29) and [UN R21 Rev.2 Amend.4](https://unece.org/sites/default/files/2025-08/R021r2am4e.pdf) (accessed 2026-12-26).
11. eCFR / GB. [49 CFR 571.118 — FMVSS No. 118 automatic reversal](https://www.ecfr.gov/current/title-49/section-571.118) and [GB 11552-2009 interior fittings](https://law.resource.org/pub/cn/ibr/gb.11552.c.2009.pdf) (accessed 2026-12-26).
12. ISO. [ISO 14229-1:2026 — Unified diagnostic services application layer](https://www.iso.org/standard/87962.html) and [ISO 14229-7:2022 — UDSonLIN](https://www.iso.org/standard/81381.html) (accessed 2026-12-26).
13. ISO. [ISO/SAE 21434:2021 — Cybersecurity engineering](https://www.iso.org/standard/70918.html) and [ISO 21448:2022 — Safety of the intended functionality](https://www.iso.org/standard/77490.html) (accessed 2026-12-26).
14. AUTOSAR. [AUTOSAR_CP_SWS_DiagnosticEventManager, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) and [AUTOSAR_CP_SWS_DiagnosticCommunicationManager, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) (accessed 2026-12-26).
15. ISO / UDSonLIN reference. [ISO 14229-7 sample](https://cdn.standards.iteh.ai/samples/61221/bad8039520e34b67b92d9f6150f0a100/ISO-14229-7-2015.pdf), [ISO 17987-4:2025 — LIN EPL](https://www.iso.org/standard/85128.html) and [UDSonLIN transport and NAD reference](https://uds.readthedocs.io/en/latest/pages/knowledge_base/lin.html) (accessed 2026-12-26).
16. ISO. [ISO 16750-2:2023 — electrical loads](https://www.iso.org/standard/76119.html) (accessed 2026-12-26).
17. LV 124. [Electric and electronic components in motor vehicles up to 3.5 t, Part I: Electrical requirements and tests (12 V), public copy including E-19 and E-22](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) (accessed 2026-12-26).
18. UNECE / EUR-Lex. [UN Regulation No. 10, 07 series with Supplements 1 and 2 (EUR-Lex 2026/2583)](https://eur-lex.europa.eu/eli/reg/2026/2583/oj) and [UN R10 07 series, R10r6am4e](https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf) (accessed 2026-12-26).
19. UNECE. [WP.29-2024/90 EMC test methods](https://unece.org/sites/default/files/2025-01/ECE-TRANS-WP.29-2024-90e_1.pdf) (accessed 2026-12-26).
20. ISO / published HARA case study. [Power-window ISO 26262 HARA and safety-mechanism case study](https://ijsart.com/public/storage/paper/pdf/IJSARTV10I898392.pdf) and [UNECE R155 cybersecurity and CSMS](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) (accessed 2026-12-26).

**Repository baseline (relative links, accessed 2026-12-26):** [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [D4 domain derivation](../domains/04-body-comfort-lighting.md) · [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) · [Canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 01c derivation](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md) · [BCM sibling dossier](./ecu-bd-bcm.md).

