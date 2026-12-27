# ECU-BD-MIRROR ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-mirror.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-mirror.md).

# ECU-BD-MIRROR — Mirror Fold, Dimming, Heating and Camera-Mirror Control: Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-BD-MIRROR` · **Canonical name:** Mirror fold, dimming, heating and camera-mirror control · **Domain:** D4 — Body, Comfort & Lighting  
**Layer:** `01d` living engineering handbook · **Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Catalogue anchor:** `USER-21`, hosted in `ZCU-FL` primary / `ZCU-FR` peer, `S32K3` SoC class, LIN 2.2A + CAN FD + AUTOSAR CP, QM / ASIL-B *(fold pinch, illustrative pending OEM HARA)*, placement `G2 + G1` ([canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) section 5; [D4 derivation](../domains/04-body-comfort-lighting.md) §6).  
**Baselines:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [D4 V-Model derivation](../domains/04-body-comfort-lighting.md) · [D4 web reality cross-check](../web-evidence/04-body-comfort-lighting.md) · [D4 01c architecture](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md).

**Evidence convention.** Every numeric value is tied to a cited URL in [References](#references) (accessed 2026-12-26) or explicitly marked *(illustrative)* / *(assumption)*. ASIL-B on fold-pinch supervision is the catalogue allocation, not a certified rating; ISO 26262 ASIL attribution requires vehicle-level HARA [Ref 10, Ref 11]. DTC hex codes, NADs, current limits, travel timings and task periods are *(illustrative)* unless quoted from a standard.

---

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-BD-MIRROR` is a **logical ECU function** hosted in `ZCU-FL` with a `ZCU-FR` peer for the right-hand mirror cluster, not a stand-alone metal box in a zonal E/E architecture. It owns exterior/interior mirror X/Y adjustment with CRC-checked memory recall, power-fold and auto-fold with jam/stall reversal, electrochromic auto-dimming with reverse-gear clear override, heated glass supervision, mirror-integrated repeater coordination and the health handshake for an optional camera-monitor system (CMS) used as a device for indirect vision under UN R46 [Ref 1, Ref 2, Ref 3, Ref 4]. Canonical functional requirements are `REQ-BODY-MIR-001`..`010`; this dossier derives `REQ-MIR-*` rows that **trace to** those IDs without replacing them.

1. **Boot and state reconstruction.** HSM-verified A/B slot boot loads an AUTOSAR CP R26-11 image. `SWC-BD-MIR-FOLD` reconstructs last confirmed fold and X/Y position from CRC-checked double-buffered NVM; invalid NVM defaults to unfolded / mid-travel unknown and inhibits auto-fold *(assumption)*.
2. **Command authentication and validation.** CAN FD `MirrorFoldCmd`, `MirrorAdjustCmd` and `LockState` I-PDUs are checked by AUTOSAR SecOC (MAC + freshness counter at PduR/CSM) and RTE-invoked E2EXf (CRC + counter + Data-ID) before SWC delivery [Ref 12, Ref 13]. LIN 2.2A frames to mirror responder nodes carry PID parity and enhanced checksum; diagnostic frames `0x3C`/`0x3D` always use classic checksum [Ref 14, Ref 15].
3. **Fold pinch and stall supervision.** `SWC-BD-MIR-FOLD` drives the fold motor H-bridge with current and Hall/no-progress sensing, enforces an end-stop timeout and bounds retries to at most two in the same direction, then enters a 3–10 min cooldown after repeated consecutive folds *(illustrative, aligned with `REQ-BODY-MIR-003`)*. The physical safety target is stop-and-reverse before entrapment force exceeds 100 N in the 4–200 mm zone **by analogy** to UN R21 / FMVSS 118 [Ref 5, Ref 6]; UN R21 normatively governs power windows and roof panels, not exterior mirror folds, so the exact mirror fold force target requires OEM HARA calibration *(assumption)*.
4. **Dimming and legal visibility.** `SWC-BD-MIR-DIM` derives electrochromic reflectance from ambient/glare LIN inputs and forces **high-reflectance clear state within 1 s** on reverse gear engagement *(illustrative, from `REQ-BODY-MIR-005`)*; loss of glare sensor or invalid LIN frame defaults to clear rather than fully dimmed [Ref 4]. With a CMS fitted, the indirect-vision display path observes UN R46 field-of-view, activation (`T1` = 120 s after engine switch-off) and overlay caps (2.5% per overlay), and ISO 16505:2015 is the Class I–IV CMS reference [Ref 1, Ref 2, Ref 3].
5. **Heating and repeater coordination.** `SWC-BD-MIR-HEAT` energises the heater grid only while rear-window defogger is active, enforces a maximum continuous on-time *(illustrative 15 min)* and removes power on overcurrent; side repeaters flash in phase at 90 ± 30/min per UN R48 [Ref 7].
6. **Diagnostics and safe state.** `SWC-BD-MIR-DIAG` maps open load, short to ground/battery, stall, electrochromic ramp fault and LIN/SecOC loss to Dem events and UDS `0x19`/`0x14`/`0x2E`/`0x31`; protected calibration writes require `0x27` SecurityAccess or `0x29` Authentication per ISO 14229-1:2026 [Ref 16, Ref 17].

### 1.2 Placement gate G1–G5 decision

| Gate | Canonical decision rule | `ECU-BD-MIRROR` verdict and evidence |
|---|---|---|
| **G1** | ASIL-D / FTTI < 20 ms / direct safety actuator loop at edge | **Conditional.** Fold-pinch and CMS readiness are ASIL-B / regulatory *(illustrative)*; the local H-bridge current cut-off runs in a 2 ms hardware/island loop inside `ZCU-FL`/`ZCU-FR` so no separate discrete mirror ECU is created [D4 derivation](../domains/04-body-comfort-lighting.md) §1. |
| **G2** | Regional I/O, power distribution, local actuation | **Primary placement.** Mirror H-bridges, electrochromic ramp driver, heater high-side, glare-sense ADC and LIN commander channels reside in `ZCU-FL`/`ZCU-FR` [catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §5. |
| **G3** | Fusion, optimisation, graphics, cloud/OTA orchestration | **Client / partner.** CMS video rendering and driver HMI live in `HPC-COCKPIT` / display domain; `ECU-BD-MIRROR` supplies mirror state and CMS camera health only, and never certifies the monitor alone [Ref 1]. |
| **G4** | Redundancy, portability, failover across hardware | **Active.** Fold/dim policy is peer-mirrored across `ZCU-FL` and `ZCU-FR`; a single-zone loss degrades to manual mirror position hold with a driver warning rather than uncontrolled fold *(assumption)*. |
| **G5** | Certified supplier black box, legacy validated binary | **Migration exception only.** Existing LIN mirror modules may persist during phased zonal migration; no new mirror function is partitioned under G5 *(assumption)*. |

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation |
|---|---|
| **Host** | `ZCU-FL` primary for left/front cluster and policy, `ZCU-FR` peer for right cluster; LIN mirror responder nodes per variant topology *(catalogue baseline)*. |
| **SoC class** | `S32K3` automotive MCU class *(catalogue baseline)* with HSM, lockstep core pair and SBC watchdog *(assumption)*; no ADC saturation or DMA arbitration claim without a project-specific datasheet. |
| **Software stack** | AUTOSAR CP R26-11 baseline [Ref 12]: Application SWCs → RTE/VFB with E2EXf → Communication Services (`Com`, `PduR`, `CanIf`, `LinIf`, `CanTp`, `LinTp`, `SecOC`, `Dcm`) and System Services (`Dem`, `NvM`, `WdgM`, `FiM`) → MCAL (`Mcu`, `Adc`, `Dio`, `Pwm`, `Gpt`, `Can`, `Lin`). R24-11 SWS mechanism definitions for E2EXf/SecOC/Dem/Dcm are cited where unchanged [Ref 12, Ref 13, Ref 16, Ref 18]. |
| **Networks** | CAN FD zone/trunk (ISO 11898-1/-2, little-endian unless a service contract states otherwise), LIN 2.2A / ISO 17987 commander 1–20 kbit/s (19.2 kbit/s typical) with 1–8 data bytes and enhanced checksum; UDSonLIN `0x3C` master request / `0x3D` slave response use classic checksum; optional CMS serial video link and 1000BASE-T1 + SOME/IP health handshake to `HPC-COCKPIT` *(assumption)* [Ref 14, Ref 15, Ref 17]. |
| **Supply envelope (12 V)** | ISO 16750-2:2023 supply code A 6–16 V continuous, 18 V / 60 min long-term overvoltage, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage and load dump test A 79–101 V with `Ri` 0.5–4 Ω / `td` 40–400 ms or clamped test B per vehicle architecture [Ref 19]. LV 124 Part I E-01..E-23 electrical tests are OEM-derived; E-19 closed-circuit current ≤ 0.1 mA averaged over 12 h at `T <= 40 °C` (≤ 0.2 mA above `+40 °C`) for wake-capable Terminal 30 DUTs, and E-22 outputs withstand ≥ 3× nominal load for 30 min at `Tmax` [Ref 20]. |
| **Supply envelope (24 V option)** | `VAR-CVAN-001` uses ISO 16750-2:2023 code E 10–32 V and 36 V / 60 min long-term overvoltage [Ref 19]; LV 124 Part I 12 V limits do not transfer directly [Ref 20]. |
| **Thermal / EMC** | Heater grid duty derate start at 110 °C and cut-off at 125 °C *(illustrative)*; EMC qualified under **UN R10 07 series** (30 V/m over >90% of 20–2000 MHz with 25 V/m minimum; 10 V/m over >90% of 2000–6000 MHz with 8 V/m minimum for vehicle/ALSES methods) plus CISPR 25 emissions, because ISO 16750-2 explicitly excludes EMC [Ref 8, Ref 9, Ref 19]. |
| **Safety / security** | QM for comfort adjustment/dimming/fragrance-free glass; ASIL-B *(illustrative)* for fold-pinch supervision and CMS availability interface; ISO 21448:2022 SOTIF for CMS field-of-view/overlay usability and glare-sensor performance limits [Ref 10, Ref 11, Ref 21]. ISO/SAE 21434 TARA-driven SecOC freshness and `0x27`/`0x29` diagnostic gates *(assumption)*. |

### 1.4 Variant applicability

| Variant | `ECU-BD-MIRROR` configuration delta *(assumption)* | Effect on SWCs |
|---|---|---|
| `VAR-CEV-001` (compact EV) | Manual-fold mirrors, heated glass, auto-dim interior mirror; no CMS | `SWC-BD-MIR-FOLD` disables auto-fold by coding gate; `SWC-BD-MIR-DIM` runs interior-only profile |
| `VAR-PSUV-001` (premium SUV) | Power fold with memory and kerb tilt, heated/auto-dim exterior mirrors, optional CMS with repeater | All four SWCs active; CMS handshake and `0x31` fold learn enabled |
| `VAR-CVAN-001` (commercial van) | 24 V supply code E, wide-angle Class IV/V mirrors per UN R46, reinforced heater duty, no auto-fold | 24 V H-bridge trip curve, UN R46 Class IV/V field-of-view type-approval data, simplified dim profile |

### 1.5 Diagram — logical and physical mirror topology

```mermaid
flowchart TD
  HPC["HPC-CENTRAL and HPC-COCKPIT policy and CMS display"] -->|"SOME/IP and SD over 1000BASE-T1"| GW["ZCU-FL backbone gateway"]
  BCM["ECU-BD-BCM LockState and defogger request"] -->|"CAN FD with SecOC"| GW
  SRS["ECU-CH-SRS crash status"] -->|"CAN FD E2E"| GW
  GW --> FOLD["SWC-BD-MIR-FOLD"]
  GW --> DIM["SWC-BD-MIR-DIM"]
  GW --> HEAT["SWC-BD-MIR-HEAT"]
  GW --> DIAG["SWC-BD-MIR-DIAG"]
  LIN["LIN 2.2A commander 0x3C and 0x3D"] --> MIRNODE["Mirror responder fold motor X Y Hall and heater"]
  FOLD --> LIN
  DIM --> GLARE["Glare and ambient LIN sensor"]
  DIM --> EC["Electrochromic ramp driver interior and exterior"]
  HEAT --> HS["Heater high-side and repeater driver"]
  HEAT --> LOAD["Mirror glass grid and side repeater"]
  FOLD --> HW["H-bridge current sense and SBC hardware cut-off"]
  HW --> MIRNODE
  DIAG --> DEM["Dcm and Dem"]
  FOLD --> DEM
  HEAT --> DEM
  DEM --> TEST["Authorised tester via DoIP or UDSonLIN"]
```

Traces: `REQ-BODY-MIR-001`..`010`, `REQ-MIR-FN-001`..`003`, `REQ-MIR-IF-001`..`003`.

### 1.6 Diagram — AUTOSAR CP R26-11 layered stack allocation

```mermaid
flowchart LR
  subgraph APP["Application Layer"]
    A1["SWC-BD-MIR-FOLD"]
    A2["SWC-BD-MIR-DIM"]
    A3["SWC-BD-MIR-HEAT"]
    A4["SWC-BD-MIR-DIAG"]
  end
  subgraph RTE["RTE and VFB"]
    R1["E2EXf inverse transformer"]
    R2["Ports and runnable dispatch"]
  end
  subgraph CS["Communication Services"]
    C1["Com and PduR"]
    C2["SecOC with CSM and Freshness Manager"]
    C3["CanIf and LinIf with CanTp and LinTp"]
    C4["Dcm UDS L5 to L7"]
  end
  subgraph SS["System Services"]
    S1["Dem and FiM"]
    S2["NvM and WdgM"]
  end
  subgraph MCAL["MCAL and Hardware"]
    M1["Mcu Adc Dio Pwm Gpt"]
    M2["CAN FD and LIN transceivers"]
    M3["H-bridge EC ramp heater and SBC cut-off"]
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

Traces: `REQ-MIR-SF-002`, `REQ-MIR-SE-001`, `REQ-MIR-IF-001`; E2EXf invoked by RTE and SecOC integrated at PduR [Ref 12, Ref 13].

### 1.7 Diagram — operating-mode state machine

```mermaid
stateDiagram-v2
  state "SLEEP" as SLEEP
  state "WAKE_QUALIFY" as WAKE
  state "NORMAL" as NORMAL
  state "FOLD_ACTIVE" as FOLD
  state "DIM_REVERSE_CLEAR" as CLEAR
  state "THERMAL_DERATE" as DERATE
  state "DEGRADED_MIRROR" as DEGRADED
  state "DIAG_SESSION" as DIAG
  [*] --> SLEEP
  SLEEP --> WAKE: "KL30 wake LIN pulse or CAN FD partial networking"
  WAKE --> NORMAL: "SecOC and E2E valid and NVM CRC valid"
  WAKE --> DEGRADED: "NVM CRC invalid or SecOC reject"
  NORMAL --> FOLD: "Valid MirrorFoldCmd or auto-fold"
  FOLD --> NORMAL: "End-stop reached with Hall confirmation"
  FOLD --> DEGRADED: "Jam stall or overcurrent after bounded retries"
  NORMAL --> CLEAR: "Reverse gear active"
  CLEAR --> NORMAL: "Reverse gear cleared after hysteresis"
  NORMAL --> DERATE: "Junction above derate threshold"
  DERATE --> NORMAL: "Temperature recovered"
  DEGRADED --> DIAG: "Authorised UDS session 0x10 and 0x27 or 0x29"
  DIAG --> NORMAL: "Fault healed or 0x14 clear and self-test pass"
  DEGRADED --> SLEEP: "Sleep conditions and no active request"
```

Traces: `REQ-MIR-FN-001`..`003`, `REQ-MIR-SF-002`, `REQ-MIR-DI-002`.

---

## 2. Use-Case Catalogue (6 `UC-MIR-*`)

All ASIL tags, budgets and debounce values are *(illustrative)* unless a cited standard supplies a normative limit.

| ID | Use case | Trigger and preconditions | Lead SWC | Safety / priority *(illustrative)* | Observable outcome | Trace |
|---|---|---|---|---|---|---|
| `UC-MIR-01` | Power fold and auto-fold on lock | Valid `LockState` LOCKED, transmission P, driver door closed-after-open, auto-fold coded ON | `SWC-BD-MIR-FOLD` | QM / ASIL-B fold pinch | Both mirrors fold within 10 s *(illustrative)*; jam stops motor within 500 ms *(illustrative)* and latches DTC | `REQ-BODY-MIR-002`, `REQ-BODY-MIR-003`, `UC-BD-01` |
| `UC-MIR-02` | X/Y adjust, memory recall and reverse kerb tilt | Selector plus adjust switch in ACC/RUN; reverse gear with kerb tilt enabled | `SWC-BD-MIR-FOLD` | QM | Recall only when stationary and no manual adjust active; kerb tilt within 3 s *(illustrative)* and return on reverse exit | `REQ-BODY-MIR-001`, `REQ-BODY-MIR-006`, `REQ-BODY-MIR-007` |
| `UC-MIR-03` | Electrochromic auto-dim with reverse override | Ambient/glare LIN frames valid; reverse gear transition | `SWC-BD-MIR-DIM` | QM / ASIL-B visibility support | Reflectance ramps by calibrated curve; reverse forces clear within 1 s *(illustrative)*; sensor loss defaults clear | `REQ-BODY-MIR-005`, `UC-BD-04` |
| `UC-MIR-04` | Heated glass and mirror repeater coordination | Rear-window defogger request ON; turn indicator command active | `SWC-BD-MIR-HEAT` | QM / regulatory repeater | Heater ON only while defog active and ≤ 15 min *(illustrative)*; repeater flashes in phase at 90 ± 30/min [Ref 7] | `REQ-BODY-MIR-004`, `REQ-BODY-MIR-008` |
| `UC-MIR-05` | CMS readiness handshake and degraded warning | CMS variant coded; vehicle unlocked or engine switch-off within `T1` = 120 s | `SWC-BD-MIR-DIAG` | ASIL-B *(illustrative)* / UN R46 | CMS power/health state published to `HPC-COCKPIT`; loss of required field of view triggers driver warning and fallback per UN R46 safety concept | `REQ-BODY-MIR-010`, `REQ-MIR-SF-003` |
| `UC-MIR-06` | Fold stall diagnosis and secured recalibration | Overcurrent or Hall no-progress; authorised service tester | `SWC-BD-MIR-DIAG`, `SWC-BD-MIR-FOLD` | QM / security-critical | DTC + freeze-frame, cooldown inhibit, `0x27`/`0x29` gate for `0x31` fold learn and `0x2E` coding | `REQ-BODY-MIR-009`, `REQ-MIR-DI-003`, `REQ-MIR-SE-002` |

---

## 3. Mandatory Requirement Types (8 structured tables, 24 rows)

Every row follows the eight-column contract of [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and cites a canonical existing ID. `REQ-MIR-*` IDs are dossier-local derivations that **trace to** (never replace) canonical `REQ-BODY-MIR-*`, `REQ-BD-*` and `SCN-BODY-MIR-*` identifiers.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-MIR-FN-001` | SYS.1 | On valid fold request and confirmed stationary/P/lock conditions, the mirror function shall fold or unfold both exterior mirrors together, complete travel within 10 s *(illustrative)*, detect jam/stall within 500 ms *(illustrative)*, stop the affected motor, bound retries to two and enforce cooldown. | Prevent entrapment, motor burnout and unintended fold while driving. | QM / ASIL-B fold pinch *(illustrative)* | `REQ-BODY-MIR-002`, `REQ-BODY-MIR-003`, `REQ-BD-FN-001` | HIL fold jam injection and vehicle travel-time test | `UC-MIR-01`, `UC-MIR-06` |
| `REQ-MIR-FN-002` | SWE.1 | Auto-dimming shall derive reflectance from ambient and glare inputs and shall force high-reflectance clear state within 1 s *(illustrative)* whenever reverse gear is active or glare/LIN inputs are invalid; memory recall shall be inhibited while moving or while manual adjust is active. | Preserve rear visibility during reverse and avoid runaway motor motion. | QM / ASIL-B visibility *(illustrative)* | `REQ-BODY-MIR-005`, `REQ-BODY-MIR-006`, `REQ-BODY-MIR-007` | HIL reverse-override and memory-recall interlock matrix | `UC-MIR-02`, `UC-MIR-03` |
| `REQ-MIR-FN-003` | SYS.1 | Heated glass shall be energised only while rear-window defogger is active and for at most 15 min *(illustrative)*; side repeaters shall flash in phase with same-side indicators at 90 ± 30/min; where CMS is fitted the required UN R46 field of view and readiness state shall be reported to the display domain. | Regulatory repeater timing, heater protection and indirect-vision availability. | QM / ASIL-B CMS *(illustrative)* | `REQ-BODY-MIR-004`, `REQ-BODY-MIR-008`, `REQ-BODY-MIR-010` [Ref 1, Ref 7] | Bench heater duty test, bus flash-timing trace, CMS handshake HIL | `UC-MIR-04`, `UC-MIR-05` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-MIR-PT-001` | SYS.2 | Fold motor current overshoot shall trigger an independent hardware cut-off within 2 ms *(illustrative)* and software stall detection within 500 ms *(illustrative)*; electrochromic clear-on-reverse shall complete within 1 s *(illustrative)*. | Bound entrapment energy and guarantee reverse visibility. | ASIL-B *(illustrative)* | `REQ-BODY-MIR-003`, `REQ-BODY-MIR-005`, `REQ-BD-PT-001` | Hardware current-step bench test and HIL timing measurement | `UC-MIR-01`, `UC-MIR-03` |
| `REQ-MIR-PT-002` | SWE.2 | `SWC-BD-MIR-FOLD` shall run in a 5 ms cyclic task, `SWC-BD-MIR-DIM` in a 20 ms task, `SWC-BD-MIR-HEAT` in a 20 ms task and `SWC-BD-MIR-DIAG` in a 10 ms task with WCET <= 30 % of each period *(illustrative)*; LIN commander schedule runs at 19.2 kbit/s typical within 1–20 kbit/s [Ref 14]. | Deterministic isolation of pinch supervision from comfort tasks. | ASIL-B *(illustrative)* | `REQ-BD-PT-003`, `REQ-BD-SF-003` | Target WCET measurement and schedule-table audit | `UC-MIR-01`, `UC-MIR-04` |
| `REQ-MIR-PT-003` | NFR | Mirror-function-attributable parked current shall meet LV 124 E-19 ≤ 0.1 mA averaged over 12 h at `T <= 40 °C` (≤ 0.2 mA above `+40 °C`) for wake-capable supply [Ref 20]; per-ZCU allocation < 5 mA *(assumption)* requires OEM exemption reconciliation. | Prevent battery discharge during parking. | QM / P2 | `REQ-BD-PT-004`, `REQ-BD-EN-002` | E-19 bench measurement over 12 h | `UC-MIR-05` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-MIR-SF-001` | SYS.1 | Safety Goal: prevent mirror-fold entrapment injury and preserve legal indirect vision under single-point faults in the mirror aggregate; ASIL determined by vehicle HARA, catalogue allocation ASIL-B *(illustrative)*; conservative fold force target ≤ 100 N in the 4–200 mm zone by analogy to UN R21 / FMVSS 118 *(assumption pending OEM HARA)*. | ISO 26262 concept-phase goal for pinch and visibility hazards [Ref 5, Ref 6, Ref 10]. | ASIL-B *(illustrative)* | `REQ-BD-SF-001`, `HAZ-BD-001`, `REQ-BODY-MIR-003` | HARA/FTA/FMEA sign-off and test-rod force trace | `UC-MIR-01`, `UC-MIR-05` |
| `REQ-MIR-SF-002` | SYS.2 | TSR: fold-motor enables shall use dual-inverted storage, E2E CRC + counter + Data-ID verification before actuation, and an SBC independent watchdog/hardware cut-off path; safe state = motor off at current position, electrochromic clear, heater off and driver warning for CMS loss. | Detect systematic/random faults and enforce FFI against QM comfort runnables per ISO 26262-9 [Ref 11]. | ASIL-B *(illustrative)* | `REQ-BD-SF-002`, `REQ-BD-SF-003`, `REQ-BD-SF-004` | Fault injection on CRC, counter, dual-word, H-bridge and watchdog | `UC-MIR-01`, `UC-MIR-03` |
| `REQ-MIR-SF-003` | SWE.1 | SSR: an absent CMS heartbeat or LIN glare timeout shall **not** command mirror fold or dark dimming; reverse-gear E2E-valid signal shall always dominate dimming; any E2E/SecOC rejection shall hold last safe mirror position and report `Dem` immediately. | Fail-safe rather than fail-dangerous on communication loss. | ASIL-B *(illustrative)* | `REQ-BD-IF-004`, `REQ-BD-SF-003`, `REQ-BODY-MIR-010` [Ref 1, Ref 21] | Unit fault injection plus HIL CMS/glare loss | `UC-MIR-03`, `UC-MIR-05` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-MIR-SE-001` | SYS.2 | CAN FD fold, adjust and CMS health I-PDUs shall be protected by SecOC MAC and freshness value through PduR/CSM; replay, MAC mismatch or freshness rollback shall be rejected and logged [Ref 13]. | Prevent unauthorised fold or spoofed CMS readiness. | Security P1 *(assumption)* | `REQ-BD-SE-002`, `REQ-BD-IF-001` | SecOC negative test with replayed and truncated MAC | `UC-MIR-01`, `UC-MIR-05` |
| `REQ-MIR-SE-002` | SWE.1 | Protected diagnostic writes to fold trip curves, memory profiles and CMS configuration shall require `0x27` SecurityAccess or `0x29` Authentication first; HSM-backed key storage with anti-rollback counter — `0x27` is SecurityAccess and `0x29` is Authentication in ISO 14229-1:2026 [Ref 16]. | Block unauthorised calibration and downgrade. | Security P1 *(assumption)* | `REQ-BD-SE-003`, `REQ-BD-CF-004` | UDS authentication-bypass and signed-rollback test | `UC-MIR-06` |
| `REQ-MIR-SE-003` | SWE.2 | CMS video and overlay commands shall not be accepted from `ECU-BD-MIRROR` without link integrity and role binding; only approved safety-related overlays within the UN R46 2.5% per-overlay cap are permitted [Ref 1, Ref 3]; security events shall be forwarded to `ECU-SY-SEC` without exporting key material. | Bound CMS attack surface and prevent overlay misuse. | Security P2 *(assumption)* | `REQ-BD-SE-004`, `REQ-BODY-MIR-010` | Penetration test on service and diagnostic ports | `UC-MIR-05` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-MIR-DI-001` | SYS.2 | The mirror function shall support UDS `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x2E`, `0x2F`, `0x31`, `0x19`, `0x14` over DoIP/CAN FD with `Dcm` at OSI layers 5–7 and `Dem` event/snapshot storage; P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(illustrative calibration)* [Ref 16, Ref 18]. | Common EOL and service diagnostic baseline. | QM / P1 | `REQ-BD-DI-001`, `REQ-BD-DI-003` | UDS conformance suite and timing measurement | `UC-MIR-06` |
| `REQ-MIR-DI-002` | SWE.2 | LIN mirror responders shall be reachable via UDSonLIN segmented transport on `0x3C`/`0x3D` with classic checksum, per-node NAD and functional NAD `0x7E` single-frame only; the commander shall detect schedule starvation [Ref 14, Ref 15, Ref 17]. | Reach fold, dim and heater responder nodes. | QM / P1 | `REQ-BD-DI-002`, `REQ-BD-CF-002` | Gateway segmentation and starvation fault test | `UC-MIR-06` |
| `REQ-MIR-DI-003` | SWE.3 | DTCs shall store a snapshot of battery voltage, junction temperature, fold-motor current, Hall travel counter, glare lux and SecOC/E2E failure counters; `0x31` RoutineControl shall cover fold learn, heater self-test and electrochromic ramp calibration with checksummed NVM result *(DTC hex codes illustrative)* [Ref 16]. | Traceable diagnosis and EOL validation. | QM / P2 | `REQ-BD-DI-003`, `REQ-BODY-MIR-009` | Fault injection plus `0x19` snapshot readback | `UC-MIR-01`, `UC-MIR-06` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-MIR-CF-001` | SYS.1 | Authenticated NVM coding shall select `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` and disable absent outputs at a configuration gate rather than unconditional branching; invalid CRC defaults to manual-fold safe coding. | One binary across variants with deterministic fallback. | QM / P1 | `REQ-BD-CF-001`, `REQ-BD-CF-003` | Variant matrix test and NVM CRC corruption test | `UC-MIR-01`, `UC-MIR-04` |
| `REQ-MIR-CF-002` | SWE.2 | LDF, NAD tables, fold trip curves and UN R46 mirror-class field-of-view datasets shall be generated from the canonical D4 topology with unique NAD per responder and CRC-protected calibration sets [Ref 1, Ref 14]. | Avoid frame collision and type-approval drift. | QM / P1 | `REQ-BD-CF-002`, `REQ-BD-CF-004` | LDF static audit and bus schedule trace | `UC-MIR-05`, `UC-MIR-06` |
| `REQ-MIR-CF-003` | SWE.3 | Market coding shall select UN R46 / UN R48 mirror/CMS/repeater policy or FMVSS 111 / FMVSS 108 policy by data without forking safety mechanism source code; 24 V `VAR-CVAN-001` shall select ISO 16750-2 code E limits [Ref 2, Ref 4, Ref 7, Ref 19]. | Regulatory compliance by configuration. | QM / ASIL-B CMS *(illustrative)* | `REQ-BD-CF-003`, `REQ-BD-EN-001` | Market-coding regression and 24 V bench test | `UC-MIR-04`, `UC-MIR-05` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-MIR-IF-001` | SYS.2 | CAN FD I-PDUs shall use ISO 11898-1/-2 frames, little-endian byte order unless a service contract states otherwise, RTE-invoked `E2EXf` [Ref 12] and SecOC MAC + freshness value on fold, adjust and CMS health commands [Ref 13]. | Interoperable, tamper-evident zone communication. | ASIL-B *(illustrative)* | `REQ-BD-IF-001`, `REQ-BD-SE-002` | Bus trace with CRC/counter/MAC fault injection | `UC-MIR-01`, `UC-MIR-05` |
| `REQ-MIR-IF-002` | SWE.2 | LIN 2.2A signal frames shall carry 1–8 data bytes with PID parity, enhanced checksum for 2.x responders and classic checksum for `0x3C`/`0x3D`; safety-relevant fold frames add a payload counter *(illustrative)* [Ref 14, Ref 15]. | Detect corrupted or stale fold and glare data. | ASIL-B *(illustrative)* | `REQ-BD-IF-003`, `REQ-BD-PT-003` | LIN conformance and checksum/counter fault injection | `UC-MIR-01`, `UC-MIR-03` |
| `REQ-MIR-IF-003` | SWE.1 | `CmsHealthState`, `MirrorFoldCmd` and `DefoggerReq` over SOME/IP + SD / CAN FD shall carry a sequence counter with MACsec on the backbone *(illustrative)*; timeout *(illustrative 300 ms; SD TTL 3 s assumption)* shall hold last safe mirror position and clear dimming. | Preserve safe state on service loss. | ASIL-B *(illustrative)* | `REQ-BD-IF-002`, `REQ-BD-IF-004`, `REQ-BODY-MIR-010` | Network fault injection and E2E status check | `UC-MIR-03`, `UC-MIR-05` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-MIR-EN-001` | HWE | Hardware shall meet ISO 16750-2:2023 code A 6–16 V DC, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage and load dump test A or B per vehicle electrical architecture; 24 V variant uses code E 10–32 V [Ref 19]. | Electrical stress survival without unsafe fold or heater state. | ASIL-B *(illustrative)* | `REQ-BD-EN-001`, `REQ-BD-EN-004` | ISO 16750-2 lab qualification and functional status check | `UC-MIR-01`, `UC-MIR-04` |
| `REQ-MIR-EN-002` | HWE | Qualification shall apply OEM-derived LV 124 E-01..E-23 (E-17 short circuit, E-19 closed-circuit current, E-22 overcurrent) [Ref 20]; EMC shall be qualified separately under **UN R10 07 series** (30 V/m 20–2000 MHz >90%, 10 V/m 2000–6000 MHz >90% for ALSE/vehicle methods) and CISPR 25 because ISO 16750-2 excludes EMC [Ref 8, Ref 9, Ref 19]. | Correct split of electrical and EMC scopes with 6 GHz immunity coverage. | QM / P1 | `REQ-BD-EN-002`, `REQ-BD-EN-005` | LV 124 and UN R10 EMC test reports | `UC-MIR-03`, `UC-MIR-05` |
| `REQ-MIR-EN-003` | HWE | Fold H-bridge and heater drivers shall derate on junction-temperature rise and cut back before thermal shutdown *(derate 110 °C / cut-off 125 °C illustrative)*; outputs shall survive LV 124 E-22 3× nominal for 30 min at `Tmax` [Ref 20]. | Prevent thermal damage and uncontrolled motor release. | ASIL-B *(illustrative)* | `REQ-BD-EN-003`, `REQ-BD-SF-004` | Thermal chamber load test and current trip measurement | `UC-MIR-01`, `UC-MIR-04` |

---

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Level chain `DOM` → `SWE.4` with paired `ATP` / `STP` / `ITP` / `UTP`

| Level | Development artifact / ID | Statement | Traced REQ IDs | Paired test artifact | Verification focus | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-MIR-001` | Body indirect-vision domain intent: adjustable/foldable/dimmable/heated mirrors, UN R46 CMS readiness, legal side repeaters and parked-current policy across `VAR-*` | `REQ-MIR-FN-001`..`003`, `REQ-BD-SF-001` | `ATP-MIR-001` (Acceptance Test Plan) | Vehicle-level regulatory and customer acceptance | **Status**: Approved |
| `SYS.1` | `SYS1-MIR-001` | Vehicle functional and safety goals: fold travel ≤ 10 s *(illustrative)*, jam stop ≤ 500 ms *(illustrative)*, reverse clear ≤ 1 s *(illustrative)*, 90 ± 30/min repeater [Ref 7] and UN R46 CMS field-of-view/warning [Ref 1] | `REQ-MIR-FN-001`, `REQ-MIR-SF-001`, `REQ-BODY-MIR-002`, `REQ-BODY-MIR-010` | `ATP-MIR-002` (Vehicle Acceptance) | HARA validation, track test, UN R46 / FMVSS 111 / UN R48 witness | **Status**: Approved |
| `HAZ` | `HAZ-MIR-001` | Hazard: unintended or obstructed mirror fold causes pinch or loss of indirect vision; example published body HARA literature rates power-window unintended closing at ASIL A [Ref 22], so mirror fold pinch is ASIL-A/B *(illustrative pending OEM HARA)* | `REQ-MIR-SF-001`, `REQ-MIR-PT-001` | `ATP-MIR-002` | Hazard-to-goal trace, force/latency reconciliation | **Status**: Approved |
| `SYS.2` | `SYS2-MIR-001` | Allocate fold/dim/heat/diag SWCs to `ZCU-FL`/`ZCU-FR`, CAN FD + LIN 2.2A + CMS SOME/IP health, TSRs, 2 ms hardware cut-off *(illustrative)*, SecOC/E2EXf, G2 + G1 gates | `REQ-MIR-PT-001`, `REQ-MIR-SF-002`, `REQ-MIR-IF-001` | `STP-MIR-001` (System Test Plan) | HIL network fault injection, pinch timing, zone failover | **Status**: Approved |
| `HWE` | `HWE-MIR-001` | Dual H-bridge with current sense and Hall feedback, electrochromic ramp driver, heater high-side, glare ADC, SBC watchdog/cut-off, ISO 16750-2 / LV 124 / UN R10 07 series limits | `REQ-MIR-EN-001`..`003`, `REQ-MIR-SF-002` | `STP-MIR-002` (Hardware Integration Test) | Bench electrical stress, short circuit, E-19/E-22, EMC, thermal derate | **Status**: Approved |
| `SWE.1` | `SWE1-MIR-001` | Software safety and security requirements: dual-inverted fold enables, E2E checks, SecOC rejection, reverse clear dominance, cooldown, Dem reporting, FFI | `REQ-MIR-SF-003`, `REQ-MIR-SE-001`..`003` | `ITP-MIR-001` (Software Integration Test Plan) | SiL/vECU E2E, SecOC, safety mechanism and diagnostic verification | **Status**: Approved |
| `SWE.2` | `SWE2-MIR-001` / `ARCH-MIR-001` | AUTOSAR CP R26-11 SWC partitioning (4 SWCs), RTE/VFB ports, 5/10/20 ms runnable scheduling, BSW Com/PduR/SecOC/E2EXf/Dcm/Dem/NvM/WdgM mapping [Ref 12, Ref 13, Ref 18] | `REQ-MIR-PT-002`, `REQ-MIR-DI-002`, `REQ-MIR-CF-002` | `ITP-MIR-002` (Component Integration Test) | SWC-to-SWC and SWC-to-BSW integration on target/vECU | **Status**: Approved |
| `SWE.3` | `SWE3-MIR-001` / `MOD-MIR-001` | Module/detailed design: per-SWC state machines, fold debounce/plausibility, dimming curve, heater duty timer, bounded loop and error return codes | `REQ-MIR-DI-003`, `REQ-MIR-CF-003`, `REQ-MIR-IF-002` | `UTP-MIR-001` (Unit Test Plan) | Unit boundary, fault injection, state coverage, WCET | **Status**: Approved |
| `SWE.4` | `SWE4-MIR-001` | Code-level constructs: static allocation, bounded loops, MISRA C:2025 / CERT C guards, dual-inverted safety word, explicit init, Dem call | `REQ-MIR-SF-002`, `REQ-MIR-SE-002` | `UTP-MIR-002` (Unit Verification Report) | Static analysis, MC/DC where applicable, object-code and compiler check | **Status**: Approved |

### 4.2 Spec Kit + v-model artifact gate map

| Spec Kit + v-model ID | Artifact | Gate relation | Paired verification | Status |
|---|---|---|---|---|
| `REQ-MIR-001`..`024` | Requirement set (Section 3, 8 groups) | Drives `ATP-MIR-001`/`002`, `HAZ-MIR-001` | `ATP` acceptance | **Status**: Approved |
| `SYS-MIR-001`, `STP-MIR-001`/`002` | System architectural design + system/HW test specs | Realises `SYS.1`/`SYS.2`/`HWE` | `STP` system integration | **Status**: Approved |
| `HAZ-MIR-001` | HARA / FTA / FMEA for fold pinch, indirect vision and CMS readiness | Feeds `SYS1-MIR-001` Safety Goal and `SYS2-MIR-001` TSR | ISO 26262 safety review | **Status**: Approved |
| `ARCH-MIR-001`, `ITP-MIR-001`/`002` | Software architectural design + integration test specs | **Implements**: `SWE1-MIR-001` at `SWE.1`/`SWE.2` | `ITP` integration | **Status**: Approved |
| `MOD-MIR-001`, `UTP-MIR-001`/`002` | Module design + unit test specs | **Implements**: `ARCH-MIR-001` at `SWE.3`/`SWE.4` | `UTP` unit verification | **Status**: Approved |
| `TRACE-MIR-001` | Bidirectional traceability matrix | `DOM` <-> `SYS.1` <-> `HAZ` <-> `SYS.2` <-> `HWE` <-> `SWE.1` <-> `SWE.2` <-> `SWE.3` <-> `SWE.4` | Coverage check at every gate | **Status**: Approved |

**Implements directives:** `SWE1-MIR-001` **Implements**: `SYS2-MIR-001`; `SWE2-MIR-001` / `ARCH-MIR-001` **Implements**: `SWE1-MIR-001`; `SWE3-MIR-001` / `MOD-MIR-001` **Implements**: `ARCH-MIR-001`; `SWE4-MIR-001` **Implements**: `MOD-MIR-001`. **Status**: Approved *(pending OEM HARA, UN R46 type-approval and CMS integration sign-off)*.

### 4.3 Diagram — global fold, reverse clear and CMS handshake interaction

```mermaid
sequenceDiagram
  participant "ECU-BD-BCM" as BCM
  participant "HPC-COCKPIT" as HPC
  participant "SWC-BD-MIR-DIAG" as DIAG
  participant "SWC-BD-MIR-FOLD" as FOLD
  participant "SWC-BD-MIR-DIM" as DIM
  participant "LIN Mirror Node" as NODE
  participant "Dem and Dcm" as DEM
  BCM->>DIAG: "LockState LOCKED and SecOC MAC"
  DIAG->>FOLD: "Validated auto-fold request via RTE"
  FOLD->>NODE: "LIN fold motor ON with payload counter"
  NODE-->>FOLD: "Current and Hall no-progress stall"
  FOLD->>NODE: "Hardware cut-off and bounded retry limit"
  FOLD->>DEM: "Dem_SetEventStatus fold stall with snapshot"
  HPC->>DIAG: "ReverseGearActive SOME/IP with sequence counter"
  DIAG->>DIM: "Validated reverse state"
  DIM->>DIM: "Force high-reflectance clear within 1 s"
  HPC->>DIAG: "CmsHealthState loss of field of view"
  DIAG->>HPC: "Driver warning request and degraded mirror state"
  DIAG->>DEM: "CMS readiness DTC and security event"
```

Traces: `REQ-MIR-FN-001`, `REQ-MIR-FN-003`, `REQ-MIR-SF-003`, `REQ-BODY-MIR-010`.

---

## 5. Per-SWC Design (4 SWCs)

### 5.0 SWC partition and canonical mapping

| Detailed SWC in this dossier | D4 domain SWC baseline | AUTOSAR partition | Primary ASIL *(illustrative)* | Core responsibility |
|---|---|---|---|---|
| `SWC-BD-MIR-FOLD` | `SWC-BD-MIR-FOLD` | CP Application, ASIL-B partition | ASIL-B (fold pinch) | Fold/X-Y motor control, memory/kerb tilt, jam/stall stop, hardware cut-off |
| `SWC-BD-MIR-DIM` | `SWC-BD-MIR-DIM` | CP Application, QM + ASIL visibility interface | QM / ASIL-B interface | Electrochromic reflectance ramp, glare sensor plausibility, reverse clear override |
| `SWC-BD-MIR-HEAT` | `SWC-BD-MIR-HEAT` | CP Application, QM | QM | Heated glass duty/timer, thermal derate, side repeater phase coordination |
| `SWC-BD-MIR-DIAG` | `SWC-BD-DIAG` | CP Application, QM / security-critical | QM / security | SecOC/E2EXf status aggregation, UDS/UDSonLIN gateway, CMS readiness handshake, Dem/NvM |

### 5.1 `SWC-BD-MIR-FOLD` — Fold, Adjustment, Memory and Jam Supervision

**Responsibility.** Convert validated `MirrorFoldCmd`, `MirrorAdjustCmd`, `MemoryRecallCmd` and `GearState` into H-bridge/LIN motor commands with dual-inverted enables, Hall travel feedback and independent current cut-off. Implements `SWE3-MIR-001`, **Implements**: `ARCH-MIR-001`, **Status**: Approved.

#### 5.1.1 Block architecture

```mermaid
flowchart LR
  IN1["MirrorFoldCmd and LockState via RTE"] --> E2E["E2EXf and SecOC status gate"]
  IN2["MemoryProfile and GearState"] --> E2E
  CFG["NVM CRC-checked travel limits"] --> ARB["Fold and adjust arbiter"]
  E2E --> ARB
  ARB --> EN["Dual-inverted enable and retry limiter"]
  SENS["Hall travel and motor current ADC"] --> SUP["Jam and stall supervisor"]
  SUP --> EN
  EN --> HB["H-bridge and LIN fold commander"]
  HB --> MOT["Fold and X Y motors"]
  SUP --> FAULT["Fault classifier and cooldown"]
  FAULT --> DEM["Dem event reporting"]
  WDG["SBC independent watchdog"] --> HB
```

Traces: `REQ-MIR-FN-001`, `REQ-MIR-SF-002`, `REQ-MIR-PT-001`.

#### 5.1.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["5 ms runnable entry"] --> CRC["NVM coding CRC valid"]
  CRC -->|"No"| SAFE["Inhibit auto-fold, hold position, Dem NVM fault"]
  CRC -->|"Yes"| E2E["E2E CRC counter Data-ID and SecOC OK"]
  E2E -->|"No"| HOLD["Hold last safe position and Dem comm fault"]
  E2E -->|"Yes"| STAT["Stationary P and no manual adjust"]
  STAT -->|"No"| SAFE
  STAT -->|"Yes"| JAM["Current above trip or Hall no-progress"]
  JAM -->|"Yes"| CUT["Hardware cut-off and Dem fold stall"]
  CUT --> COOL["Retry count bounded, cooldown timer start"]
  JAM -->|"No"| TEMP["Junction above derate threshold"]
  TEMP -->|"Yes"| DERATE["PWM duty derate and travel-time extension"]
  TEMP -->|"No"| DRIVE["Dual-inverted enable and drive toward end-stop"]
  DERATE --> CONF["Hall end-stop confirmation"]
  DRIVE --> CONF
  CONF --> END["Publish MirrorFoldStatus and position to DIAG"]
```

Traces: `REQ-MIR-FN-001`, `REQ-MIR-SF-003`, `REQ-MIR-DI-003`; force/current/time thresholds *(illustrative)*.

#### 5.1.3 Interaction sequence (fold jam and secured fold learn)

```mermaid
sequenceDiagram
  participant "SWC-BD-MIR-DIAG" as DIAG
  participant "SWC-BD-MIR-FOLD" as FOLD
  participant "H-bridge and Hall" as HW
  participant "Dem" as DEM
  participant "Dcm and Tester" as DCM
  DIAG->>FOLD: "MirrorFoldCmd FOLD with E2E"
  FOLD->>HW: "Dual-inverted enable and PWM"
  HW-->>FOLD: "Hall no-progress and current spike"
  FOLD->>HW: "Independent hardware cut-off within 2 ms"
  FOLD->>DEM: "Dem_SetEventStatus fold stall with voltage current Hall"
  DCM->>DIAG: "UDS 0x10 then 0x29 Authentication"
  DIAG-->>DCM: "Authentication OK"
  DCM->>DIAG: "UDS 0x31 RoutineControl fold learn"
  DIAG->>FOLD: "Calibrated learn request"
  FOLD-->>DIAG: "Learn result and CRC-protected NVM write"
```

Traces: `REQ-MIR-DI-001`, `REQ-MIR-DI-003`, `REQ-MIR-SE-002`.

#### 5.1.4 State machine

```mermaid
stateDiagram-v2
  state "FOLD_IDLE" as IDLE
  state "FOLDING" as FOLDING
  state "UNFOLDING" as UNFOLDING
  state "JAM_CUT_OFF" as JAM
  state "COOLDOWN" as COOL
  state "SAFE_HOLD" as HOLD
  [*] --> IDLE
  IDLE --> FOLDING: "Valid fold request and stationary"
  IDLE --> UNFOLDING: "Valid unfold request"
  FOLDING --> IDLE: "Hall end-stop confirmed"
  UNFOLDING --> IDLE: "Hall end-stop confirmed"
  FOLDING --> JAM: "Current trip or Hall no-progress"
  UNFOLDING --> JAM: "Current trip or Hall no-progress"
  JAM --> COOL: "Dem stored and retries bounded"
  COOL --> IDLE: "Cooldown expired and self-test pass"
  IDLE --> HOLD: "E2E or SecOC invalid or NVM CRC invalid"
  HOLD --> IDLE: "Valid communication and fault cleared"
```

Traces: `REQ-MIR-FN-001`, `REQ-MIR-SF-003`, `REQ-MIR-EN-003`.

#### 5.1.5 Interface, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `MirrorFoldCmd`, `MirrorAdjustCmd`, `MemoryRecallCmd`, `LockState`, `GearState`, `ShedCommand` via RTE; Hall/current/temperature ADC; NVM travel limits; `E2EXf`/SecOC return codes. |
| **Outputs** | `MirrorFoldStatus`, `MirrorPosEstimate`, `Dem` events, H-bridge PWM and LIN fold frames, dual-inverted enable word to SBC cut-off logic. |
| **Scheduling** | 5 ms cyclic runnable in ASIL-B partition; 2 ms hardware comparator cut-off independent of MCU software; WCET <= 30 % of period *(illustrative)* [Ref 11]. |
| **Calibration** | Nominal fold current, trip curve, Hall counts, end-stop timeout, retry bound, cooldown, X/Y travel limits, kerb-tilt angle, memory tolerance *(illustrative)*; CRC-protected NVM per `VAR-*` [Ref 14]. |
| **Failure modes / DTC / UDS** | Fold obstruction `B2220-01` *(illustrative)*; motor stall `B2220-02`; NVM CRC `B2220-05`; E2E invalid `U0140`; SecOC reject `U0100`; read via `0x19`, clear via `0x14`, fold learn via `0x31` behind `0x27`/`0x29` [Ref 16, Ref 17]. |

### 5.2 `SWC-BD-MIR-DIM` — Electrochromic Dimming and Reverse Clear Override

**Responsibility.** Convert ambient/glare sensor LIN values into an electrochromic reflectance ramp while guaranteeing reverse-gear high-reflectance clear state and clear-on-fault behaviour. Implements `SWE3-MIR-001`, **Implements**: `ARCH-MIR-001`, **Status**: Approved.

#### 5.2.1 Block architecture

```mermaid
flowchart LR
  G["Glare and ambient LIN frame with checksum counter"] --> VAL["Range plausibility and freshness"]
  R["ReverseGearActive via RTE E2E"] --> OVR["Reverse clear override"]
  CFG["NVM dim curve and reflectance limits"] --> RAMP["Electrochromic ramp calculator"]
  VAL --> RAMP
  OVR --> RAMP
  RAMP --> DRV["EC voltage ramp driver interior and exterior"]
  DRV --> GLASS["Electrochromic mirror elements"]
  SENS["Ramp feedback and temperature"] --> MON["Ramp stall and overvoltage monitor"]
  MON --> DRV
  MON --> DEM["Dem event reporting"]
```

Traces: `REQ-MIR-FN-002`, `REQ-MIR-SF-003`, `REQ-BODY-MIR-005`.

#### 5.2.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["20 ms runnable entry"] --> GEAR["ReverseGearActive valid and true"]
  GEAR -->|"Yes"| CLEAR["Force clear state within 1 s"]
  GEAR -->|"No"| LINOK["Glare LIN checksum counter and range OK"]
  LINOK -->|"No"| CLEAR
  LINOK -->|"Yes"| CFGOK["Dim curve CRC valid"]
  CFGOK -->|"No"| CLEAR
  CFGOK -->|"Yes"| RAMP["Compute bounded reflectance step"]
  RAMP --> FB["Ramp feedback within tolerance"]
  FB -->|"No"| FAULT["Latch ramp fault and Dem, force clear"]
  FB -->|"Yes"| APPLY["Apply EC ramp voltage"]
  CLEAR --> OUT["Publish MirrorDimStatus clear"]
  APPLY --> OUT
```

Traces: `REQ-MIR-FN-002`, `REQ-MIR-DI-003`; ramp timings *(illustrative)*.

#### 5.2.3 Interaction sequence (reverse override and glare loss)

```mermaid
sequenceDiagram
  participant "LIN Glare Sensor" as GLARE
  participant "SWC-BD-MIR-DIAG" as DIAG
  participant "SWC-BD-MIR-DIM" as DIM
  participant "EC Ramp Driver" as EC
  participant "Dem" as DEM
  GLARE-->>DIAG: "AmbientLux and GlareLux with counter"
  DIAG->>DIM: "Validated glare inputs via RTE"
  DIM->>EC: "Ramp toward target reflectance"
  DIAG->>DIM: "ReverseGearActive E2E valid"
  DIM->>EC: "Immediate clear command within 1 s"
  GLARE-->>DIAG: "LIN timeout on glare frame"
  DIAG->>DIM: "GlareValid false"
  DIM->>EC: "Hold clear state and disable auto-dim"
  DIM->>DEM: "Dem_SetEventStatus glare LIN timeout"
```

Traces: `REQ-MIR-FN-002`, `REQ-MIR-SF-003`, `REQ-MIR-DI-002`.

#### 5.2.4 State machine

```mermaid
stateDiagram-v2
  state "CLEAR" as CLEAR
  state "AUTO_DIM" as AUTO
  state "REVERSE_CLEAR" as REV
  state "SENSOR_DEGRADED" as DEG
  state "RAMP_FAULT" as FAULT
  [*] --> CLEAR
  CLEAR --> AUTO: "Valid glare and no reverse"
  AUTO --> REV: "ReverseGearActive valid"
  REV --> AUTO: "Reverse cleared and glare valid"
  AUTO --> DEG: "Glare LIN timeout or implausible lux"
  DEG --> CLEAR: "Hold clear and disable auto-dim"
  AUTO --> FAULT: "EC ramp stall or overvoltage"
  FAULT --> CLEAR: "Dem stored and driver warning"
```

Traces: `REQ-MIR-FN-002`, `REQ-MIR-SF-003`.

#### 5.2.5 Interface, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `AmbientLux`, `GlareLux`, `GlareValid` via LIN/RTE; `ReverseGearActive`, `VehicleState` via CAN FD E2E; NVM dim curve. |
| **Outputs** | `MirrorDimStatus`, EC ramp voltage command, `Dem` events. |
| **Scheduling** | 20 ms cyclic runnable in QM partition with ASIL visibility interface; immediate clear path on E2E-valid reverse transition *(illustrative)*. |
| **Calibration** | Glare/ambient thresholds, ramp slew rate, hysteresis, reverse-clear timeout, clear-on-fault default *(illustrative)* [Ref 4]. |
| **Failure modes / DTC / UDS** | Electrochromic ramp fault `B2220-03` *(illustrative)*; glare sensor LIN timeout `U0140`; reverse signal E2E invalid `U0100`; read via `0x19`, curve calibration via `0x2E` behind `0x27`/`0x29`. |

### 5.3 `SWC-BD-MIR-HEAT` — Heated Glass and Repeater Coordination

**Responsibility.** Enforce defogger-gated heater duty with thermal derate and coordinate mirror-integrated side repeater phase. Implements `SWE3-MIR-001`, **Implements**: `ARCH-MIR-001`, **Status**: Approved.

#### 5.3.1 Block architecture

```mermaid
flowchart LR
  DEF["DefoggerReq and PowerMode via RTE"] --> GATE["Defogger gate and duty timer"]
  TURN["TurnIndicatorCmd E2E"] --> PHASE["Repeater phase arbiter"]
  CFG["NVM heater and market coding"] --> GATE
  TEMP["Heater current and temperature sense"] --> SUP["Overcurrent and thermal supervisor"]
  GATE --> HS["Heater high-side driver"]
  SUP --> HS
  PHASE --> REP["Side repeater LED driver"]
  SUP --> DEM["Dem event reporting"]
  HS --> GRID["Mirror heater grid"]
```

Traces: `REQ-MIR-FN-003`, `REQ-MIR-EN-003`, `REQ-BODY-MIR-004`.

#### 5.3.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["20 ms runnable entry"] --> CFGOK["Variant coding CRC valid"]
  CFGOK -->|"No"| OFF["Heater off, Dem coding fault"]
  CFGOK -->|"Yes"| DEF["DefoggerReq active and timer below max"]
  DEF -->|"No"| OFF
  DEF -->|"Yes"| OC["Heater current above trip or short detected"]
  OC -->|"Yes"| CUT["Hardware cut-off and Dem heater fault"]
  OC -->|"No"| TEMP["Junction above derate threshold"]
  TEMP -->|"Yes"| PWM["PWM duty derate"]
  TEMP -->|"No"| ON["Heater ON and repeater phase follow"]
  PWM --> OUT["Publish HeaterStatus and RepeaterStatus"]
  ON --> OUT
  OFF --> OUT
  CUT --> OUT
```

Traces: `REQ-MIR-FN-003`, `REQ-MIR-EN-003`, `REQ-BODY-MIR-008`.

#### 5.3.3 Interaction sequence (defogger cycle and heater short)

```mermaid
sequenceDiagram
  participant "ECU-BD-BCM" as BCM
  participant "SWC-BD-MIR-DIAG" as DIAG
  participant "SWC-BD-MIR-HEAT" as HEAT
  participant "Heater High-side" as HS
  participant "Dem" as DEM
  BCM->>DIAG: "DefoggerReq ON via CAN FD SecOC"
  DIAG->>HEAT: "Validated defogger request"
  HEAT->>HS: "Heater gate ON with duty timer"
  HS-->>HEAT: "Current above trip threshold"
  HEAT->>HS: "Hardware cut-off heater group"
  HEAT->>DEM: "Dem_SetEventStatus heater overcurrent"
  BCM->>DIAG: "TurnIndicatorCmd LEFT 90 +/- 30/min"
  DIAG->>HEAT: "Validated repeater phase"
  HEAT->>HS: "Side repeater in-phase flash"
```

Traces: `REQ-MIR-DI-001`, `REQ-MIR-FN-003`, `REQ-BODY-MIR-008` [Ref 7].

#### 5.3.4 Interface, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `DefoggerReq`, `TurnIndicatorCmd`, `PowerModeState` via RTE; heater current/temperature ADC; NVM market coding. |
| **Outputs** | `HeaterStatus`, `RepeaterStatus`, high-side/PWM heater command, repeater LED phase command, `Dem` events. |
| **Scheduling** | 20 ms cyclic runnable in QM partition; repeater phase derived from `ECU-BD-LCM` timing master *(assumption)*. |
| **Calibration** | Maximum on-time *(illustrative 15 min)*, derate/cut-off temperature *(illustrative 110 °C / 125 °C)*, overcurrent trip, UN R48 flash-rate monitor [Ref 7]. |
| **Failure modes / DTC / UDS** | Heater open `B2220-04` *(illustrative)*; short to ground/battery or overcurrent `B2220-05`; repeater circuit fault reported to lamp diagnostics `B2212` *(illustrative)*; read via `0x19`, output test via `0x2F`. |

### 5.4 `SWC-BD-MIR-DIAG` — Gateway, CMS Health and Diagnostics

**Responsibility.** Aggregate SecOC/E2EXf status, gateway UDS/UDSonLIN diagnostics to LIN mirror responders, manage CMS readiness handshake to `HPC-COCKPIT` and store/clear Dem/NvM calibration. Implements `SWE3-MIR-001`, **Implements**: `ARCH-MIR-001`, **Status**: Approved.

#### 5.4.1 Block architecture

```mermaid
flowchart LR
  CAN["CAN FD I-PDUs and SOME/IP health"] --> SEC["SecOC verify and E2EXf inverse"]
  SEC --> ROUTE["Signal and diagnostic router"]
  LIN["LIN 2.2A 0x3C and 0x3D"] --> ROUTE
  ROUTE --> SWC["FOLD DIM HEAT runnable ports"]
  DCM["Dcm UDS L5 to L7"] --> AUTH["0x27 SecurityAccess or 0x29 Authentication"]
  AUTH --> ROUTE
  ROUTE --> CMS["CmsHealthState publisher"]
  ROUTE --> DEM["Dem and FiM"]
  DEM --> NVM["NvM CRC-checked dataset"]
  ROUTE --> SYSEC["ECU-SY-SEC security event"]
```

Traces: `REQ-MIR-DI-001`, `REQ-MIR-DI-002`, `REQ-MIR-SE-001`..`003`.

#### 5.4.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["10 ms runnable entry"] --> AUTH["Protected write authenticated 0x27 or 0x29"]
  AUTH -->|"No"| DENY["Reject NRC 0x33, log security event"]
  AUTH -->|"Yes"| SEC["SecOC MAC freshness and E2E OK"]
  SEC -->|"No"| DROP["Drop PDU, Dem comm fault, hold mirror safe state"]
  SEC -->|"Yes"| NAD["LIN NAD and schedule healthy"]
  NAD -->|"No"| LIMP["LIMP_GW, hold last confirmed mirror state"]
  NAD -->|"Yes"| CMS["CmsHealthState fresh and field of view OK"]
  CMS -->|"No"| WARN["Request driver warning and degraded CMS state"]
  CMS -->|"Yes"| OK["Route signals and diagnostics normally"]
```

Traces: `REQ-MIR-SE-001`, `REQ-MIR-DI-002`, `REQ-MIR-SF-003`, `REQ-BODY-MIR-010`.

#### 5.4.3 Interaction sequence (UDSonLIN gateway and CMS degraded warning)

```mermaid
sequenceDiagram
  participant "Tester via DoIP" as TEST
  participant "SWC-BD-MIR-DIAG" as DIAG
  participant "Dcm and Dem" as DEM
  participant "LIN Mirror Responder" as NODE
  participant "HPC-COCKPIT" as HPC
  TEST->>DIAG: "UDS 0x22 DID mirror serial"
  DIAG->>NODE: "UDSonLIN 0x3C MasterRequest NAD"
  NODE-->>DIAG: "UDSonLIN 0x3D SlaveResponse classic checksum"
  DIAG-->>TEST: "Diagnostic response"
  HPC-->>DIAG: "CmsHealthState field of view lost"
  DIAG->>HPC: "Degraded mirror state and warning request"
  DIAG->>DEM: "Dem_SetEventStatus CMS readiness fault"
  TEST->>DEM: "UDS 0x19 ReadDTCInformation"
  DEM-->>TEST: "DTC and snapshot voltage glare state"
```

Traces: `REQ-MIR-DI-001`, `REQ-MIR-DI-002`, `REQ-MIR-SE-003`, `REQ-BODY-MIR-010`.

#### 5.4.4 Interface, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | CAN FD I-PDUs, SOME/IP `CmsHealthState`, UDS requests, LIN `0x3D` responses, SecOC/E2EXf status codes. |
| **Outputs** | Validated RTE signals, UDSonLIN `0x3C` requests, `Dem`/`NvM` updates, `CmsHealthState`/warning publisher, `ECU-SY-SEC` events. |
| **Scheduling** | 10 ms cyclic runnable in QM/security partition; UDS timing P2Server 50 ms / P2* 5000 ms / S3Server 5000 ms *(illustrative)* [Ref 16]. |
| **Calibration** | NAD/LDF table, SD TTL *(3 s assumption)*, SecOC freshness sync, diagnostic session timeouts [Ref 14, Ref 17]. |
| **Failure modes / DTC / UDS** | LIN starvation / NAD collision `B2220-07` *(illustrative)*; CMS field-of-view loss `B2220-08` *(illustrative)*; SecOC replay `U0100`; `0x19`/`0x14`/`0x2E`/`0x31`, UDSonLIN `0x3C`/`0x3D`. |

### 5.5 SWE.4 code-level design guard (illustrative C pattern)

```c
#include <stdint.h>
/* MISRA C:2025 / CERT C: static storage, bounded loops, explicit init */
#define MIR_ENABLE_OK        UINT16_C(0xA55Cu)
#define MIR_ENABLE_INVERSE   UINT16_C(0x5AA3u)
#define MIR_RETRY_MAX        UINT8_C(2u)

typedef struct {
    uint16_t ok;
    uint16_t inverse;
    uint8_t  e2e_state;
    uint8_t  secoc_state;
    uint8_t  retry_count;
} Mir_FoldEnableType;

static Mir_FoldEnableType g_mir_fold_enable = {
    MIR_ENABLE_OK, MIR_ENABLE_INVERSE, 0u, 0u, 0u
};

uint8_t Mir_IsFoldEnableValid(const Mir_FoldEnableType *p)
{
    uint8_t ret = 0u;
    if ((p != NULL) && (p->ok == MIR_ENABLE_OK) &&
        (p->inverse == MIR_ENABLE_INVERSE) &&
        (p->e2e_state == 0u) && (p->secoc_state == 0u) &&
        (p->retry_count <= MIR_RETRY_MAX)) {
        ret = 1u;
    }
    return ret;
}
/* On any failed E2E/SecOC check or jam trip: never assert the dual-inverted
   enable word, call Dem_SetEventStatus, and start the calibrated cooldown. */
```

Traces: `REQ-MIR-SF-002`, `REQ-MIR-SE-001`, `REQ-MIR-FN-001`; pattern aligned with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §7.

---

## 6. Failure Mode, DTC/UDS and Diagnostics Summary

| Failure mode | Detection mechanism | Safe state | DTC *(illustrative)* | UDS service | Trace |
|---|---|---|---|---|---|
| Fold obstruction / jam / stall | Current-sense comparator + Hall no-progress | Hardware cut-off, bounded retries, cooldown | `B2220-01`, `B2220-02` | `0x19`, `0x14`, `0x31` fold learn | `REQ-MIR-FN-001`, `REQ-MIR-PT-001` |
| Electrochromic ramp fault | Ramp feedback and overvoltage monitor | Force high-reflectance clear, disable auto-dim | `B2220-03` | `0x19`, `0x2E` curve write | `REQ-MIR-FN-002` |
| Heater open / short / overcurrent | Off-state diagnostic window + current sense | Cut heater group, keep repeater active | `B2220-04`, `B2220-05` | `0x19`, `0x2F` output test | `REQ-MIR-FN-003` |
| Glare or ambient LIN timeout | Checksum/counter and schedule watchdog | Clear state, auto-dim disabled | `U0140` | `0x19`, UDSonLIN `0x3C`/`0x3D` | `REQ-MIR-SF-003` |
| CMS field-of-view or heartbeat loss | SOME/IP sequence counter + SD TTL | Driver warning and degraded indirect-vision state per UN R46 safety concept | `B2220-08` | `0x19`, `0x22` health DID | `REQ-MIR-SF-003`, `REQ-BODY-MIR-010` |
| SecOC replay / MAC mismatch | Freshness counter + MAC verify at PduR | Drop PDU, log security event | `U0100` | `0x19`, `0x27`/`0x29` gate for writes | `REQ-MIR-SE-001`, `REQ-MIR-SE-002` |
| NVM coding CRC invalid | CRC on double-buffered dataset | Manual-fold safe coding, clear dimming | `B2220-06` | `0x31` restore coding | `REQ-MIR-CF-001` |

---

## Reality Cross-Check

- **Logical function vs metal box.** The 153-ID catalogue lists `ECU-BD-MIRROR` as one canonical entry, but D4 reality analysis resolves mirror actuators across the front door modules and zonal I/O [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1.2. A single stand-alone mirror ECU owning CMS display certification is an oversimplification: `ECU-BD-MIRROR` owns mirror actuators and readiness state, while CMS video rendering and driver warning display live in the cockpit/display domain.
- **UN R46 scope and retrieval caveat.** UN R46 Revision 7 with 2025 amendments defines mirror classes I–VI and permits camera-monitor systems providing the same field of view, with `T1` = 120 s post engine switch-off, reactivation `T2` = 420 − `T1` s and a 2.5% per-overlay cap; ISO 16505:2015 is the Class I–IV CMS reference [Ref 1, Ref 2, Ref 3]. FMVSS No. 111 governs rear visibility in the US [Ref 4]. As in the D4 body handbook, clause wording should be re-verified against the current consolidated UNECE text before type-approval use because direct PDF retrieval can be blocked by bot protection.
- **UN R21 anti-pinch scope boundary.** UN R21 para 5.8.3.1 / GB 11552 para 4.8.3.1 normatively require reversal before pinch force exceeds 100 N in the 4–200 mm zone for power-operated windows and roof panels, and FMVSS No. 118 S5 sets analogous test-rod rules [Ref 5, Ref 6]. These do **not** normatively certify exterior mirror fold; the 100 N / 4–200 mm figures are adopted here as a conservative *(assumption)* design target until OEM HARA and vehicle-specific fold-geometry measurement set the mirror limit. Published power-window HARA literature indicates ASIL A for unintended closing [Ref 22], so the catalogue's blanket ASIL-B for fold pinch remains provisional.
- **UN R10 07-series EMC split.** ISO 16750-2:2023 and LV 124 Part I cover electrical loads and closed-circuit current, not EMC [Ref 19, Ref 20]. Emissions and immunity must be qualified under UN R10 07 series (30 V/m over >90% of 20–2000 MHz with 25 V/m minimum; 10 V/m over >90% of 2000–6000 MHz with 8 V/m minimum for vehicle/ALSES methods) plus CISPR 25 [Ref 8, Ref 9]. This is especially material for electrochromic ramp stability and CMS camera links under RF disturbance.
- **UDS service-number precision.** `0x27` is SecurityAccess (seed/key) and `0x29` is Authentication (certificate/PKI based) in ISO 14229-1:2026; UDSonLIN `0x3C`/`0x3D` always use classic checksum while LIN 2.x signal frames use enhanced checksum [Ref 14, Ref 15, Ref 16, Ref 17].
- **Quiescent-current tension.** LV 124 E-19 states ≤ 0.1 mA averaged over 12 h at `T <= 40 °C` for wake-capable supply [Ref 20], whereas the D4 domain page allocates < 5 mA per front ZCU *(assumption)*. The 5 mA figure is not a compliant target without an OEM closed-circuit-current exemption; this remains an open calibration conflict.
- **Open calibration ledger.** Confirm HARA/ASIL for fold pinch and CMS readiness; fold force/timing and retry/cooldown calibration against vehicle geometry; glare/dim curves and reverse-clear timing; UN R46 mirror-class and CMS type-approval series per market; FMVSS 111 applicability; LV 124 E-19 exemption vs per-ZCU budget; LDF schedule, NAD assignments and LIN timeouts; SecOC freshness sync and key provisioning; production DID/RID/DTC numbers; UN R10 07-series EMC matrix; 24 V code E variant qualification; SOTIF performance limits for CMS overlay and glare sensing [Ref 21].

---

## References

1. UNECE. [UN Regulation No. 46, Revision 7 (consolidated text, February 2024)](https://unece.org/sites/default/files/2024-02/R046r7e%281%29.pdf) and [Revision 7 document page](https://unece.org/transport/documents/2023/07/standards/regulation-no-46-revision-7) (accessed 2026-12-26).
2. UNECE. [UN R46 Revision 7 Amendment 1, January 2025](https://unece.org/sites/default/files/2025-01/R046r7am1e.pdf) and [UN R46 Revision 8 Amendment 1, August 2025](https://unece.org/sites/default/files/2025-08/R046r8am.1e.pdf) (accessed 2026-12-26).
3. EUR-Lex. [Regulation No 46 of the UNECE on devices for indirect vision (2014/46/EU)](https://eur-lex.europa.eu/eli/reg/2014/46/oj/eng/pdf) (accessed 2026-12-26); ISO 16505:2015 is cited as the Class I–IV camera-monitor-system reference within Ref 1.
4. Cornell LII / eCFR. [49 CFR 571.111 — FMVSS No. 111, Rear Visibility](https://www.law.cornell.edu/cfr/text/49/571.111) and [eCFR 49 CFR 571.111](https://www.ecfr.gov/current/title-49/section-571.111) (accessed 2026-12-26).
5. UNECE / EUR-Lex. [UN Regulation No. 21, paragraph 5.8.3 auto-reversing requirements](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML?uri=CELEX:42008X0716%2801%29) and [UN R21 Rev.2 Amend.4](https://unece.org/sites/default/files/2025-08/R021r2am4e.pdf) (accessed 2026-12-26).
6. eCFR / NHTSA. [49 CFR 571.118 — FMVSS No. 118 automatic reversal](https://www.ecfr.gov/current/title-49/section-571.118) and [GB 11552-2009 interior fittings](https://law.resource.org/pub/cn/ibr/gb.11552.c.2009.pdf) (accessed 2026-12-26).
7. UNECE / EUR-Lex. [UN R48 (2026/2595, Supplement 3 to 09 series) installation of lighting and light-signalling devices](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng) and [49 CFR 571.108](https://www.law.cornell.edu/cfr/text/49/571.108) (accessed 2026-12-26).
8. UNECE / EUR-Lex. [UN Regulation No. 10, 07 series with Supplements 1 and 2 (EUR-Lex 2026/2583)](https://eur-lex.europa.eu/eli/reg/2026/2583/oj) and [UN R10 07 series, R10r6am4e](https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf) (accessed 2026-12-26).
9. UNECE. [WP.29-2024/90 EMC test methods](https://unece.org/sites/default/files/2025-01/ECE-TRANS-WP.29-2024-90e_1.pdf) (accessed 2026-12-26).
10. ISO. [ISO 26262 road vehicles — functional safety series](https://www.iso.org/publication/PUB200262.html) and [ISO 26262-3:2018 concept phase](https://www.iso.org/standard/68385.html) (accessed 2026-12-26).
11. ISO. [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses](https://www.iso.org/standard/68391.html) and [ISO 26262-4:2018 — product development at the system level](https://www.iso.org/standard/68386.html?browse=ics) (accessed 2026-12-26).
12. AUTOSAR. [AUTOSAR standards portal (R26-11 baseline)](https://www.autosar.org/standards/) and [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) (accessed 2026-12-26).
13. AUTOSAR. [AUTOSAR_CP_SWS_E2ETransformer, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf), [AUTOSAR_FO_PRS_E2EProtocol, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) and [AUTOSAR_CP_SWS_SecureOnboardCommunication, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) (accessed 2026-12-26).
14. LIN-CiA / ISO. [LIN 2.2A Specification Package](https://lin-cia.org/fileadmin/microsites/lin-cia.org/resources/documents/LIN_2.2A.pdf) and [ISO 17987-3:2025 — LIN protocol specification](https://www.iso.org/standard/85127.html) (accessed 2026-12-26).
15. ISO. [ISO 17987-4:2025 — LIN electrical physical layer](https://www.iso.org/standard/85128.html) (accessed 2026-12-26).
16. ISO. [ISO 14229-1:2026 — Unified diagnostic services application layer](https://www.iso.org/standard/87962.html) and [ISO 14229-7:2022 — UDSonLIN](https://www.iso.org/standard/81381.html) (accessed 2026-12-26).
17. ISO / UDSonLIN reference. [ISO 14229-7 sample](https://cdn.standards.iteh.ai/samples/61221/bad8039520e34b67b92d9f6150f0a100/ISO-14229-7-2015.pdf) and [UDSonLIN transport and NAD reference](https://uds.readthedocs.io/en/latest/pages/knowledge_base/lin.html) (accessed 2026-12-26).
18. AUTOSAR. [AUTOSAR_CP_SWS_DiagnosticEventManager, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) and [AUTOSAR_CP_SWS_DiagnosticCommunicationManager, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) (accessed 2026-12-26).
19. ISO. [ISO 16750-2:2023 — electrical loads](https://www.iso.org/standard/76119.html) (accessed 2026-12-26).
20. LV 124. [Electric and electronic components in motor vehicles up to 3.5 t, Part I: Electrical requirements and tests (12 V), public copy including E-19 and E-22](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) (accessed 2026-12-26).
21. ISO. [ISO 21448:2022 — Safety of the intended functionality](https://www.iso.org/standard/77490.html) and [ISO/SAE 21434:2021 — Cybersecurity engineering](https://www.iso.org/standard/70918.html) (accessed 2026-12-26).
22. ISO / published HARA case study. [Power-window ISO 26262 HARA and safety-mechanism case study](https://ijsart.com/public/storage/paper/pdf/IJSARTV10I898392.pdf) and [UNECE R155 cybersecurity and CSMS](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) (accessed 2026-12-26).

**Repository baseline (relative links, accessed 2026-12-26):** [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [D4 domain derivation](../domains/04-body-comfort-lighting.md) · [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) · [Canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 01c derivation](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md) · [BCM sibling dossier](./ecu-bd-bcm.md).

