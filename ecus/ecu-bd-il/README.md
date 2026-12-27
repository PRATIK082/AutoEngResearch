# ECU-BD-IL ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-il.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-il.md).

# ECU-BD-IL — Interior Lighting Control ECU: Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-BD-IL` · **Canonical name:** Interior Lighting Control ECU · **Domain:** D4 — Body, Comfort & Lighting  
**Layer:** `01d` living engineering handbook · **Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Catalogue anchor:** `USER-28`, hosted in `ZCU-FL` / `ZCU-RL`, `S32K3` SoC class, LIN + CAN FD, QM *(catalogue baseline)*, placement `ZCU` ([canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) section 5).  
**Baselines:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [D4 V-Model derivation](../domains/04-body-comfort-lighting.md) · [D4 web reality cross-check](../web-evidence/04-body-comfort-lighting.md) · [D4 01c architecture](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md).

**Evidence convention.** Every numeric value is either tied to a cited URL in [References](#references) (all accessed 2026-12-26) or explicitly marked *(illustrative)* / *(assumption)*. QM functional-safety classification of `ECU-BD-IL` is the catalogue allocation, not a certified rating; ISO 26262 ASIL attribution requires vehicle-level HARA [Ref 6]. All DTC hex codes, NADs, dim ramps, PWM frequencies and current thresholds are *(illustrative)* unless quoted from a standard.

---

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-BD-IL` is a **logical ECU function** — dome, reading, footwell, courtesy and welcome fade control — hosted as an AUTOSAR CP software partition in `ZCU-FL` with a mirrored non-safety scene profile in `ZCU-RL`, plus LIN RGB/ambient satellite nodes where fitted ([D4 derivation](../domains/04-body-comfort-lighting.md) §6; [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1.2). It consumes authenticated lock/unlock, door-ajar and power-mode state from [`ECU-BD-BCM`](./ecu-bd-bcm.md), executes battery-rundown protection and fade profiles, and drives local high-side/PWM lamp outputs and LIN ambient nodes. It never owns exterior regulatory lamps or emergency unlock [Ref 1].

1. **Boot and state reconstruction.** HSM-verified A/B slot selection boots the AUTOSAR CP image; `SWC-IL-DIM` reconstructs last non-critical scene and coding from CRC-checked double-buffered NVM, defaulting all interior outputs OFF with PWM idle state on corrupt NVM *(assumption)*.
2. **Wake qualification.** Valid LIN wake pulse (250 µs–5 ms, normative [Ref 5]), door-ajar switch, authenticated unlock or CAN FD partial-networking wake qualify in the SBC before full MCU wake; wake latency *(illustrative 200 ms)* is bounded by the body power-mode arbiter [`ECU-BD-BCM`](./ecu-bd-bcm.md).
3. **Authority and message validation.** CAN FD command I-PDUs are checked by SecOC (MAC + freshness via PduR/CSM) and E2EXf (CRC/counter/Data-ID invoked by RTE) before delivery; rejected frames hold the last safe lamp state and log a security event [Ref 3, Ref 4].
4. **Courtesy and reading arbitration.** `SWC-IL-DIM` grants a local reading/demand lamp precedence over courtesy fade-out so an in-use lamp is not extinguished by a courtesy timer *(trace: `REQ-BODY-INT-003`)*.
5. **Welcome and fade choreography.** `SWC-IL-WELCOME` ramps brightness in calibrated linear/logarithmic steps *(illustrative 0.5 s fade-in / 3 s fade-out)* and reverses from the current brightness on interruption without a step *(trace: `REQ-BODY-INT-002`)*.
6. **Battery rundown and load shedding.** With ignition OFF, all lamp-on causes are bounded by a calibrated protection timeout *(illustrative 10 min)*; `ShedCommand` from `ECU-EN-PWR` sheds ambient before courtesy/reading groups [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §3.
7. **Supervision and safe output state.** `SWC-IL-DIAG` monitors hardwired outputs for open load, short to ground/battery and overcurrent and supervises LIN lighting nodes for stale status; a failed zone fades off or to a safe low-brightness scene while all other zones remain available *(trace: `REQ-BODY-INT-007`)*.
8. **Sleep and OTA lifecycle.** After all requests release, the LIN schedule stops and go-to-sleep command `0x3C` with first data byte `0x00` is issued *(trace: `REQ-BODY-INT-009`)*. A/B image updates under [`ECU-SY-OTA`](./ecu-sy-ota.md) preserve safe output defaults and RXSWIN compatibility per UN R156 01 series [Ref 8].

### 1.2 Placement gate G1–G5 decision

| Gate | Canonical decision rule | `ECU-BD-IL` verdict and evidence |
|---|---|---|
| **G1** | ASIL-D / FTTI < 20 ms / direct safety actuator loop at edge | **Not applicable.** Interior lamps are QM; no collision-avoidance or escape actuator is owned by this function (catalogue baseline) [D4 derivation](../domains/04-body-comfort-lighting.md) §1. |
| **G2** | Regional I/O, power distribution, local actuation | **Primary placement.** Low-current high-side/PWM channels and LIN commander for interior/RGB nodes are hosted in `ZCU-FL` / `ZCU-RL` ([catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §5). |
| **G3** | Fusion, optimisation, graphics, cloud/OTA orchestration | **Client only.** Welcome theming and drive-mode scene selection are requested from `HPC-CENTRAL`; `ECU-BD-IL` executes validated scene data and holds safe-off on timeout *(assumption)*. |
| **G4** | Redundancy, portability, failover across hardware | **Configurable non-safety mirror.** `ZCU-RL` holds a reduced scene profile for cabin-zone failover; failover never changes exterior lighting or access state [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) gap G-11. |
| **G5** | Certified supplier black box, legacy validated binary | **Migration exception only.** Legacy LIN RGB satellites may persist during phased migration; no new interior-lighting logic is partitioned under G5 *(assumption)*. |

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation |
|---|---|
| **Host** | `ZCU-FL` primary, `ZCU-RL` mirrored peer; LIN RGB/ambient satellites attached per variant *(catalogue baseline)*. |
| **SoC class** | `S32K3` automotive MCU class *(catalogue baseline)* with HSM, lockstep core pair and SBC watchdog *(assumption)*. |
| **Software stack** | AUTOSAR CP R24-11 [Ref 4]: Application SWCs → RTE → Communication Services (`Com`, `PduR`, `CanIf`, `LinIf`, `LinSM`, `SecOC`, `E2EXf`, `Dcm`, `LinTp`) and System Services (`Dem`, `NvM`, `WdgM`, `FiM`) → MCAL (`Mcu`, `Fls`, `Pwm`, `Dio`, `Adc`, `Lin`, `Can`, `Gpt`). |
| **Networks** | CAN FD zone/trunk (ISO 11898-1/-2, little-endian payloads unless a service contract states otherwise), LIN 2.2A / ISO 17987 commander on 1–20 kbit/s, 19.2 kbit/s typical, 1–8 data bytes, PID parity; `0x3C` master request and `0x3D` slave response always use classic checksum, LIN 2.x signal frames use enhanced checksum [Ref 5, Ref 2]. |
| **Supply envelope (12 V)** | ISO 16750-2:2023 code A 6–16 V continuous, 18 V / 60 min long-term overvoltage, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage and load-dump test A or B per vehicle electrical architecture [Ref 7]; LV 124 E-01..E-23 electrical tests apply as OEM-derived [Ref 9]. |
| **Quiescent current** | Sourced target <100 µA per 12 V always-on ECU [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §3 (gap G-01 supersedes mA-class 01c targets); LV 124 E-19 ≤ 0.1 mA averaged over 12 h at `T <= 40 °C` for wake-capable Terminal 30 supply [Ref 9]; LIN node sleep ≤ 60 µA *(illustrative, to be reconciled with E-19)*. |
| **PWM / thermal / EMC** | PWM dimming 200 Hz–4 kHz, ≥8-bit effective resolution, voltage compensation to ±10 % over 9–16 V *(illustrative)* [Ref 10]; PWM idle/OFF during reset *(assumption)*; ISO 16750-2 excludes EMC, so emissions/immunity are qualified under CISPR 25, ISO 11452 and UN R10 [Ref 7]. |
| **Safety / security** | QM functional safety *(catalogue baseline)*; ISO 21448:2022 SOTIF review of glare/distraction from high-brightness scenes *(assumption)*; ISO/SAE 21434 TARA-driven SecOC freshness, `0x27` SecurityAccess / `0x29` Authentication for coding writes [Ref 2, Ref 8]. |

### 1.4 Variant applicability

| Variant | `ECU-BD-IL` configuration delta *(assumption)* | Effect on SWCs |
|---|---|---|
| `VAR-CEV-001` (compact EV) | Dome + 2 reading lamps, single footwell/ambient RGB zone, no rear mirrored scene | `SWC-IL-DIM` disables unused PWM channels via NVM configuration gate; 2-zone rundown table |
| `VAR-PSUV-001` (premium SUV) | 4 reading lamps, 3 RGB zones, welcome choreography with door-zone mapping | Full fade profile map; `ZCU-RL` peer scene mirror active |
| `VAR-CVAN-001` (commercial van) | 24 V supply code E, cargo-area lamp group, simplified welcome and ambient scenes | ISO 16750-2 code E qualification; shed order prioritises cargo entry lighting |

### 1.5 Diagram — logical and physical interior lighting topology

```mermaid
flowchart TD
  HPC["HPC-CENTRAL scene theme request"] -->|"SOME/IP with sequence counter"| GW["ZCU-FL gateway and SecOC check"]
  BCM["ECU-BD-BCM lock and door-ajar state"] -->|"CAN FD E2E and SecOC"| GW
  PWR["ECU-EN-PWR ShedCommand"] --> GW
  GW --> WEL["SWC-IL-WELCOME"]
  GW --> DIM["SWC-IL-DIM"]
  SW["Local dome reading and footwell switches"] --> DIM
  WEL --> DIM
  DIM --> PWM["High-side PWM pre-driver and eFuse groups"]
  PWM --> LAMPS["Dome reading footwell and courtesy lamps"]
  DIM -->|"LIN 2.2A commander frames"| RGB["ECU-BD-IL RGB and ambient LIN satellites"]
  DIM --> DIAG["SWC-IL-DIAG"]
  PWM -->|"ADC current and temperature"| DIAG
  RGB -->|"Status response frames"| DIAG
  DIAG --> DEM["Dcm and Dem"]
  TEST["Authorised tester via DoIP or UDSonLIN"] --> DEM
```

Traces: `REQ-IL-FN-001`..`003`, `REQ-BODY-INT-001`, `REQ-BODY-INT-007`, `REQ-BD-CF-001`.

### 1.6 Diagram — AUTOSAR CP R24-11 layered stack and power/signal path

```mermaid
flowchart LR
  subgraph APP["Application Layer"]
    A1["SWC-IL-DIM"]
    A2["SWC-IL-WELCOME"]
    A3["SWC-IL-DIAG"]
  end
  subgraph RTE["RTE and VFB"]
    R1["RTE E2EXf inverse transformer"]
    R2["Ports and runnable dispatch"]
  end
  subgraph CS["Communication Services"]
    C1["Com and PduR"]
    C2["SecOC with CSM and Freshness Manager"]
    C3["CanIf and LinIf with LinSM LinTp CanTp"]
    C4["Dcm UDS L5 to L7"]
  end
  subgraph SS["System Services"]
    S1["Dem and FiM"]
    S2["NvM and WdgM"]
  end
  subgraph MCAL["MCAL and Hardware"]
    M1["Mcu Pwm Adc Dio Gpt"]
    M2["CAN FD and LIN transceivers"]
    M3["High-side PWM drivers and SBC watchdog"]
  end
  A1 --> R2
  A2 --> R2
  A3 --> R2
  R1 --> R2
  R2 --> C1
  R2 --> S1
  R2 --> S2
  C1 --> C2
  C1 --> C3
  C1 --> C4
  C3 --> M2
  M1 --> M3
  S2 --> M3
```

Traces: `REQ-IL-PT-002`, `REQ-IL-IF-001`, `REQ-IL-SE-001`; E2EXf RTE invocation and SecOC PduR/CSM integration per [Ref 4].

---

## 2. Use-Case Catalogue (6 `UC-IL-*`)

All timing, brightness and current values are *(illustrative)* unless a cited standard supplies a normative limit.

| ID | Use case | Trigger and preconditions | Lead SWC | Safety / priority *(illustrative)* | Observable outcome | Trace |
|---|---|---|---|---|---|---|
| `UC-IL-01` | Courtesy lighting on unlock or door ajar | Switch in DOOR/AUTO, authorised unlock or debounced ajar, ignition OFF | `SWC-IL-DIM` | QM / P1 | Dome, footwell and courtesy ON within 200 ms; exit delay 20–30 s then OFF | `REQ-BODY-INT-001`, `SCN-BODY-INT-001` |
| `UC-IL-02` | Theatre fade-in and fade-out | Lamp request start or end while dark-adaptation profile active | `SWC-IL-DIM`, `SWC-IL-WELCOME` | QM / P2 | Ramp in calibrated steps (~0.5 s in / ~3 s out); interruption reverses from current level | `REQ-BODY-INT-002`, `SCN-BODY-INT-005` |
| `UC-IL-03` | Reading lamp demand precedence | Local reading lamp switch ON during courtesy fade-out | `SWC-IL-DIM` | QM / P2 | Reading lamp stays ON until switched OFF; courtesy fade does not extinguish it | `REQ-BODY-INT-003` |
| `UC-IL-04` | Welcome chase and battery rundown protection | Authenticated approach/park event or sustained lamp-on with ignition OFF | `SWC-IL-WELCOME`, `SWC-IL-DIM` | QM / P1 | Smooth fade without flashing; hard timeout bounds every lamp-on cause (*illustrative 10 min*) | `REQ-BODY-INT-004`, `REQ-BODY-INT-005`, `REQ-BODY-EXT-039` |
| `UC-IL-05` | Cold-crank shed and low-voltage recovery | `ShedCommand` or supply below 9.0 V *(illustrative)* | `SWC-IL-DIM`, `SWC-IL-DIAG` | QM / P2 | Ambient shed first, all outputs OFF below 8.0 V *(illustrative)*, diagnostics masked outside valid window, restore within 500 ms | `REQ-BODY-INT-008`, `REQ-BODY-EXT-026` |
| `UC-IL-06` | LIN RGB node fault and secured diagnostic override | RGB status timeout, LED open/short or authorised `0x2F`/`0x31` tester request | `SWC-IL-DIAG` | QM / security-critical | Only failed zone fades off; protected writes gated by `0x27`/`0x29`; DTC and snapshot via `0x19` | `REQ-BODY-INT-007`, `REQ-BODY-INT-010` |

---

## 3. Mandatory Requirement Types (8 structured tables, 24 rows)

Every row follows the eight-column contract of [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and cites canonical existing IDs. `REQ-IL-*` IDs are dossier-local derivations that **trace to** (never replace) canonical `REQ-BODY-INT-*` / `REQ-BODY-EXT-*` / `REQ-BD-*` IDs.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-IL-FN-001` | SYS.1 | On an authorised unlock or debounced ajar event with ignition OFF, the IL shall energise dome, courtesy and footwell lamps within 200 ms *(illustrative)* and extinguish them after the calibrated exit delay unless cancelled by ignition ON or central lock. | Safe entry and exit in darkness. | QM / P1 | `REQ-BODY-INT-001`, `SCN-BODY-INT-001`, `SCN-BODY-INT-004` | HIL timing and door/lock state matrix, vehicle test | `UC-IL-01` |
| `REQ-IL-FN-002` | SWE.1 | The IL shall ramp brightness between off and target in calibrated steps (~0.5 s fade-in, ~3 s fade-out, *illustrative*), reverse from the instantaneous level on interruption without a step, and give reading/demand requests precedence over courtesy fade-out. | Protects night dark adaptation and prevents in-use lamp blackout. | QM / P2 | `REQ-BODY-INT-002`, `REQ-BODY-INT-003`, `SCN-BODY-INT-002` | Photodiode ramp bench measurement, HIL fade-interruption test | `UC-IL-02`, `UC-IL-03` |
| `REQ-IL-FN-003` | SWE.1 | The IL shall bound every lamp-on cause with a battery-rundown timeout (*illustrative 10 min*, ignition OFF) and execute `ShedCommand` by shedding ambient before courtesy/reading groups. | Prevents flat battery from a stuck lamp. | QM / P1 | `REQ-BODY-INT-004`, `REQ-BODY-INT-008`, `REQ-BD-EN-004` | HIL simulated-clock timer test, 72 h soak and bench drain | `UC-IL-04`, `UC-IL-05` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-IL-PT-001` | SYS.2 | Lamp response after validated wake shall complete within 200 ms *(illustrative)*; LIN cluster sleep after last request release within 2 s *(illustrative)* and LIN node sleep after bus inactivity within 4 s and no later than 10 s [Ref 5]. | Wake responsiveness versus parked-current budget. | QM / P2 | `REQ-BODY-INT-009`, `REQ-BODY-EXT-025` | HIL wake/sleep timing trace and LIN bus inactivity measurement | `UC-IL-01`, `UC-IL-04` |
| `REQ-IL-PT-002` | SWE.2 | `SWC-IL-DIM` shall run in a 10 ms cyclic task and `SWC-IL-DIAG` in a 20 ms task with WCET <= 30 % of each period *(illustrative)*; LIN commander schedule runs at 19.2 kbit/s typical within 1–20 kbit/s [Ref 5, Ref 2]. | Deterministic fade and supervision timing. | QM / P2 | `REQ-BODY-INT-006`, `REQ-BD-PT-003` | WCET measurement on target and LIN schedule audit | `UC-IL-02`, `UC-IL-06` |
| `REQ-IL-PT-003` | NFR | IL-attributable parked current shall target <100 µA per 12 V always-on ECU *(sourced target)* and LV 124 E-19 ≤ 0.1 mA averaged over 12 h at `T <= 40 °C` [Ref 9]; per-node LIN sleep <= 60 µA *(illustrative)* shall be reconciled with the whole-vehicle budget [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-01. | Prevent battery discharge during parking. | QM / P2 | `REQ-BODY-INT-009`, `REQ-BODY-SYS-005`, `REQ-BD-PT-004` | LV 124 E-19 measurement after 2 h soak | `UC-IL-04` |

### 3.3 Safety requirements (ISO 26262 / SOTIF)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-IL-SF-001` | HAZ | Hazard analysis of unintended interior illumination and glare/distraction shall be documented under ISO 26262-9 / ISO 21448:2022; catalogued ASIL is QM *(illustrative pending OEM HARA and SOTIF analysis)*. | Separate functional safety from intended-functionality glare risk. | QM *(illustrative)* / SOTIF P2 | `HAZ-BD-001`, `REQ-BD-SF-001` | HARA/SOTIF hazard workshop and FMEA sign-off | `UC-IL-04` |
| `REQ-IL-SF-002` | SYS.2 | PWM outputs shall hold the defined idle/OFF state during MCU reset and before initialisation, and a corrupted NVM coding dataset shall default all interior outputs OFF with a Dem event. | Deterministic safe output on reset and storage fault. | QM / P1 | `REQ-BODY-INT-006`, `REQ-BODY-INT-010` | Reset pin/fault injection and NVM CRC corruption test | `UC-IL-05`, `UC-IL-06` |
| `REQ-IL-SF-003` | SWE.1 | On LIN/PWM hardware overcurrent or short circuit, the affected channel shall be cut back without disturbing other interior zones; undervoltage diagnostics shall be masked outside the validated supply window *(illustrative 9–16 V)* to avoid false faults. | Fault containment and no false DTC during cranking. | QM / P1 | `REQ-BODY-INT-007`, `REQ-BODY-INT-008` | Bench open/short injection and programmable-supply sweep | `UC-IL-05`, `UC-IL-06` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-IL-SE-001` | SYS.2 | CAN FD welcome/scene/state command I-PDUs shall be protected by SecOC MAC + freshness value through PduR/CSM and E2EXf CRC/counter/Data-ID via RTE; replay or MAC mismatch shall be rejected and logged [Ref 4, Ref 3]. | Authenticity and freshness of external scene requests. | Security P2 *(assumption)* | `REQ-BD-SE-002`, `REQ-BODY-EXT-029` | SecOC replay and truncated-MAC negative test | `UC-IL-04` |
| `REQ-IL-SE-002` | SWE.1 | Protected diagnostic writes (`0x2E` coding, `0x2F` output control, `0x31` fade routine) shall require `0x27` SecurityAccess or `0x29` Authentication first; diagnostic lamp actuation shall be limited to standstill and a calibrated time limit *(illustrative 30 s)* [Ref 2]. | Prevent unauthorised lamp override and coding drift. | Security P1 *(assumption)* | `REQ-BODY-INT-010`, `REQ-BD-SE-003` | UDS authentication bypass and speed-interlock test | `UC-IL-06` |
| `REQ-IL-SE-003` | SWE.2 | A/B software updates shall be signature-verified, preserve safe output defaults on rollback, and verify RXSWIN compatibility where type-approval-relevant software changes (UN R156 01 series) [Ref 8]. | Secure update lifecycle and regulatory integrity. | Security P1 *(assumption)* | `REQ-SY-OTA-SEC-003`, `REQ-BD-CF-004` | Signed-rollback test and RXSWIN integrity audit | `UC-IL-04` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-IL-DI-001` | SYS.2 | The IL shall support UDS `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x2E`, `0x2F`, `0x31`, `0x19`, `0x14` over DoIP/CAN FD with `Dcm` handling OSI layers 5–7 and `Dem` storing events and snapshots; P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(illustrative calibration)* [Ref 2, Ref 4]. | Common EOL and service diagnostic baseline. | QM / P1 | `REQ-BODY-INT-010`, `REQ-BD-DI-001` | UDS conformance suite and timing measurement | `UC-IL-06` |
| `REQ-IL-DI-002` | SWE.2 | LIN RGB satellites shall be reachable via UDSonLIN segmented transport on `0x3C` master request / `0x3D` slave response with classic checksum; physical NAD `0x01`–`0x7D`, functional NAD `0x7E` single-frame only, `0x7F` broadcast and `0x00` go-to-sleep [Ref 2, Ref 5]. | Reach every lighting satellite and stop the cluster deterministically. | QM / P1 | `REQ-BODY-INT-009`, `REQ-BD-DI-002` | Gateway segmentation, NAD collision and starvation tests | `UC-IL-06` |
| `REQ-IL-DI-003` | SWE.3 | DTCs shall store battery voltage, junction temperature, output current, PWM duty and LIN node status snapshots; `0x31` RoutineControl shall cover ramp self-test and LIN node discovery with checksummed NVM result *(DTC hex codes illustrative)* [Ref 2, Ref 4]. | Traceable diagnosis and EOL validation. | QM / P2 | `REQ-BODY-INT-007`, `REQ-BODY-INT-010` | Fault injection plus `0x19` snapshot readback | `UC-IL-05`, `UC-IL-06` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-IL-CF-001` | SYS.1 | Authenticated NVM variant coding shall select `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` and disable absent PWM/LIN channels at a configuration gate rather than by unconditional branching; invalid CRC defaults to all-OFF safe coding. | One binary across variants with deterministic safe fallback. | QM / P1 | `REQ-BD-CF-001`, `REQ-BD-CF-003` | Variant matrix test and NVM CRC corruption test | `UC-IL-01`, `UC-IL-04` |
| `REQ-IL-CF-002` | SWE.2 | LDF, NAD assignments, fade tables, PWM frequency and rundown timeout shall be generated from the canonical D4 topology with unique NAD per responder and CRC-protected calibration sets [Ref 5, Ref 2]. | Avoid frame collision and brightness drift. | QM / P1 | `REQ-BD-CF-002`, `REQ-BD-CF-004` | LDF static audit and brightness regression | `UC-IL-02`, `UC-IL-06` |
| `REQ-IL-CF-003` | SWE.3 | Market coding shall select day/night dimming and glare-limit scene policy by data, and `VAR-CVAN-001` shall select ISO 16750-2 code E supply limits [Ref 7]. | Regulatory and variant compliance by configuration. | QM / P2 | `REQ-BODY-INT-005`, `REQ-BD-CF-003` | Market-coding regression and 24 V bench test | `UC-IL-04`, `UC-IL-05` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-IL-IF-001` | SYS.2 | CAN FD I-PDUs shall use ISO 11898-1/-2 frames, little-endian byte order unless a service contract states otherwise, `E2EXf` via RTE and SecOC MAC + freshness on welcome/scene/state commands [Ref 4, Ref 3]. | Interoperable, tamper-evident zone communication. | QM / P1 | `REQ-BD-IF-001`, `REQ-BD-SE-002` | Bus trace with CRC/counter/MAC fault injection | `UC-IL-01`, `UC-IL-04` |
| `REQ-IL-IF-002` | SWE.2 | LIN 2.2A signal frames shall carry 1–8 data bytes with PID parity, enhanced checksum for 2.x responders and classic checksum for diagnostic frames `0x3C`/`0x3D`; RGB intensity and fade fields shall carry a payload counter *(illustrative)* [Ref 5, Ref 2]. | Detect corrupted or stale lighting commands. | QM / P1 | `REQ-BODY-INT-006`, `REQ-BD-IF-003` | LIN conformance and checksum/counter injection | `UC-IL-02`, `UC-IL-06` |
| `REQ-IL-IF-003` | SWE.1 | `InteriorLampCmd`, `WelcomeEvent` and `ShedCommand` over SOME/IP + SD shall carry a sequence counter; timeout *(illustrative 300 ms; SD TTL 3 s assumption)* shall hold last safe local state or all-OFF for welcome [Ref 4]. | Preserve deterministic state on service loss. | QM / P1 | `REQ-BD-IF-002`, `REQ-BD-IF-004` | Network fault injection and E2E status check | `UC-IL-04`, `UC-IL-05` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-IL-EN-001` | HWE | Hardware shall meet ISO 16750-2:2023 code A 6–16 V DC, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage and load-dump test A or B per vehicle architecture; 24 V variant uses code E 10–32 V [Ref 7]. | Electrical stress survival without unsafe lamp state. | QM / P1 | `REQ-BODY-INT-008`, `REQ-BD-EN-001` | ISO 16750-2 lab qualification and functional status check | `UC-IL-05` |
| `REQ-IL-EN-002` | HWE | Qualification shall apply OEM-derived LV 124 E-01..E-23 (E-17 short circuit, E-19 closed-circuit current, E-22 overcurrent) [Ref 9]; EMC shall be qualified separately under CISPR 25, ISO 11452 and UN R10 because ISO 16750-2 excludes EMC [Ref 7]. | Correct split of electrical and EMC test scopes. | QM / P1 | `REQ-BD-EN-002` | LV 124 and EMC test reports | `UC-IL-05` |
| `REQ-IL-EN-003` | HWE | PWM high-side drivers shall operate over 9–16 V *(illustrative validated window)* with voltage-compensated duty, detect open load and short circuit, and derate on junction-temperature rise *(110 °C derate / 125 °C cut-back illustrative)* [Ref 10]. | Stable flicker-free brightness and thermal protection. | QM / P1 | `REQ-BODY-INT-006`, `REQ-BD-EN-003` | Thermal chamber, voltage sweep and photometric bench | `UC-IL-02`, `UC-IL-05` |

---

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Level chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

| Level | Development artifact / ID | Statement | Paired test artifact | Test objective | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-IL-001` | Interior-lighting domain intent: courtesy, reading, welcome fade, ambient theming, battery rundown, µA sleep across `VAR-*` | `ATP-IL-001` (Acceptance Test Plan) | Vehicle-level customer acceptance of courtesy, fade and rundown behaviour | `REQ-IL-FN-001`..`003`, `REQ-BODY-INT-004` | **Status**: Approved |
| `SYS.1` | `SYS1-IL-001` | Vehicle functional goals and hazard review: entry/exit visibility, dark-adaptation glare SOTIF, no flat battery from lamp-on | `ATP-IL-002` (Vehicle Acceptance) | HARA/SOTIF review, night vehicle evaluation, 72 h parked-drain witness | `REQ-IL-SF-001`, `REQ-BODY-INT-001` | **Status**: Approved |
| `SYS.2` | `SYS2-IL-001` | Allocation to `ZCU-FL`/`ZCU-RL`, CAN FD + LIN + PWM, wake/sleep timing, SecOC/E2EXf, G2 + G4 gates | `STP-IL-001` (System Test Plan) | HIL network fault injection, rundown timer, crank dip, sleep/wake trace | `REQ-IL-PT-001`, `REQ-IL-IF-001`, `REQ-IL-SE-001` | **Status**: Approved |
| `HAZ` | `HAZ-IL-001` | HARA / FTA / SOTIF analysis of unintended interior glare, thermal overload of lamp driver and blocked egress *(assumption)* | `ATP-IL-003` (Safety/SOTIF Acceptance) | Confirm QM allocation or escalate if OEM HARA assigns ASIL A; verify safe-off | `REQ-IL-SF-001`..`003`, `HAZ-BD-001` | **Status**: Approved |
| `HWE` | `HWE-IL-001` | High-side PWM channels, current/temperature sense, LIN/CAN FD transceivers, SBC watchdog, ISO 16750-2 / LV 124 | `STP-IL-002` (Hardware Integration Test) | Bench electrical stress, E-19/E-22, PWM idle state, thermal derate | `REQ-IL-EN-001`..`003`, `REQ-BODY-INT-006` | **Status**: Approved |
| `SWE.1` | `SWE1-IL-001` | Software requirements: SecOC/E2E rejection, fade precedence, rundown timeout, safe outputs on reset, `0x27`/`0x29` diagnostic gate | `ITP-IL-001` (Software Integration Test Plan) | SiL/vECU E2E, SecOC, rundown and diagnostic negative tests | `REQ-IL-SF-002`, `REQ-IL-SE-002`, `REQ-IL-FN-003` | **Status**: Approved |
| `SWE.2` | `SWE2-IL-001` | AUTOSAR CP R24-11 SWC partitioning, RTE/VFB ports, 10/20 ms runnable scheduling, BSW `Com`/`PduR`/`SecOC`/`E2EXf`/`Dcm`/`Dem`/`NvM`/`LinSM` mapping [Ref 4] | `ITP-IL-002` (Component Integration Test) | SWC-to-SWC and SWC-to-BSW integration on target/vECU | `REQ-IL-PT-002`, `REQ-IL-DI-002`, `REQ-IL-CF-002` | **Status**: Approved |
| `SWE.3` | `SWE3-IL-001` | Module/detailed design: per-SWC fade tables, state machines, plausibility, bounded loop and error return codes | `UTP-IL-001` (Unit Test Plan) | Unit boundary, fault injection, state coverage, WCET | `REQ-IL-DI-003`, `REQ-IL-CF-003`, `REQ-IL-IF-002` | **Status**: Approved |
| `SWE.4` | `SWE4-IL-001` | Code-level constructs: static allocation, bounded loops, MISRA C:2025 / CERT C guards, dual-inverted enable word, explicit PWM idle init, Dem call | `UTP-IL-002` (Unit Verification Report) | Static analysis, object-code and compiler check | `REQ-IL-SF-002`, `REQ-IL-SE-002` | **Status**: Approved |

### 4.2 Spec Kit + v-model artifact gate map

| Spec Kit + v-model ID | Artifact | Gate relation | Paired verification | Status |
|---|---|---|---|---|
| `REQ-IL-001`..`024` | Requirement set (Section 3, 8 groups) | Drives `ATP-IL-001`/`002`, `HAZ-IL-001` | `ATP` acceptance | **Status**: Approved |
| `SYS-IL-001`, `STP-IL-001`/`002` | System architectural design + system/HW test specs | Realises `SYS.1`/`SYS.2`/`HWE` | `STP` system integration | **Status**: Approved |
| `HAZ-IL-001` | HARA / FTA / SOTIF for glare, thermal and rundown | Feeds `SYS1-IL-001` goals and `SYS2-IL-001` TSRs | ISO 26262 / ISO 21448 review | **Status**: Approved |
| `ARCH-IL-001`, `ITP-IL-001`/`002` | Software architectural design + integration test specs | Implements `SWE.1`/`SWE.2` | `ITP` integration | **Status**: Approved |
| `MOD-IL-001`, `UTP-IL-001`/`002` | Module design + unit test specs | Implements `SWE.3`/`SWE.4` | `UTP` unit verification | **Status**: Approved |
| `TRACE-IL-001` | Bidirectional traceability matrix | `DOM` <-> `SYS.1` <-> `SYS.2` <-> `HAZ` <-> `HWE` <-> `SWE.1` <-> `SWE.2` <-> `SWE.3` <-> `SWE.4` | Coverage check at every gate | **Status**: Approved |

**Implements**: `REQ-IL-FN-001` → `SWE1-IL-001` → `ARCH-IL-001` → `MOD-IL-001` → `SWE4-IL-001`, verified by `ATP-IL-001` / `ITP-IL-001` / `UTP-IL-001`. **Implements**: `REQ-IL-SE-002` → `SWE1-IL-001` → `ITP-IL-001` UDS negative tests.

### 4.3 Diagram — global operating-mode state machine

```mermaid
stateDiagram-v2
  state "SLEEP" as SLEEP
  state "WAKE_QUALIFY" as WAKE_QUALIFY
  state "COURTESY_ON" as COURTESY_ON
  state "FADE_OUT" as FADE_OUT
  state "WELCOME_ACTIVE" as WELCOME_ACTIVE
  state "SHED" as SHED
  state "DIAG_OVERRIDE" as DIAG_OVERRIDE
  state "SAFE_OFF" as SAFE_OFF
  [*] --> SLEEP
  SLEEP --> WAKE_QUALIFY: "LIN pulse or unlock or ajar or CAN wake"
  WAKE_QUALIFY --> COURTESY_ON: "E2E and SecOC OK and power mode valid"
  WAKE_QUALIFY --> SAFE_OFF: "NVM CRC invalid or supply out of range"
  COURTESY_ON --> FADE_OUT: "Exit timer expired and no reading request"
  FADE_OUT --> COURTESY_ON: "Door reopen or reading demand"
  COURTESY_ON --> WELCOME_ACTIVE: "Authenticated approach event"
  WELCOME_ACTIVE --> FADE_OUT: "Timeout or lock or speed above 5 km/h"
  COURTESY_ON --> SHED: "ShedCommand cold crank or rundown timer"
  WELCOME_ACTIVE --> SHED: "ShedCommand"
  SHED --> SAFE_OFF: "Supply below undervoltage threshold"
  SHED --> FADE_OUT: "Supply recovered and new request"
  COURTESY_ON --> DIAG_OVERRIDE: "0x27 or 0x29 session and standstill"
  DIAG_OVERRIDE --> SAFE_OFF: "Session timeout or 0x3E loss"
  FADE_OUT --> SLEEP: "All requests released and LIN go-to-sleep"
  SAFE_OFF --> WAKE_QUALIFY: "Fault cleared and valid wake"
```

Traces: `REQ-IL-FN-001`..`003`, `REQ-IL-PT-001`, `REQ-IL-SF-002`.

### 4.4 Diagram — global courtesy, shed and diagnostic interaction

```mermaid
sequenceDiagram
  participant "ECU-BD-BCM" as BCM
  participant "ECU-EN-PWR" as PWR
  participant "SWC-IL-WELCOME" as WEL
  participant "SWC-IL-DIM" as DIM
  participant "SWC-IL-DIAG" as DIAG
  participant "Dem and Dcm" as DEM
  participant "LIN RGB Node" as RGB
  BCM->>DIM: "UnlockState and DoorAjar CAN FD with E2E and SecOC"
  DIM->>WEL: "Authenticated approach event"
  WEL->>DIM: "WelcomeScene with fade profile"
  DIM->>RGB: "LIN RGB intensity and fade frame with counter"
  RGB-->>DIAG: "RGB status response"
  PWR->>DIM: "ShedCommand cold crank"
  DIM->>RGB: "Shed ambient zone to low-brightness scene"
  DIM->>DIAG: "Output current and temperature sample"
  DIAG->>DEM: "Dem_SetEventStatus on short or LIN timeout"
  DIM->>DEM: "UDS 0x22 DID readback"
```

Traces: `REQ-BODY-INT-001`, `REQ-BODY-INT-005`, `REQ-BODY-INT-007`, `REQ-IL-DI-001`.

---

## 5. Per-SWC Design (3 SWCs)

### 5.0 SWC partition and canonical mapping

| Detailed SWC in this dossier | D4 domain SWC baseline | Primary ASIL *(illustrative)* | Core responsibility |
|---|---|---|---|
| `SWC-IL-DIM` | `SWC-BD-IL-DIM` | QM | Dome/courtesy/reading/footwell dimming, PWM voltage compensation, fade ramp, battery-rundown and shed execution |
| `SWC-IL-WELCOME` | `SWC-BD-IL-WELCOME` | QM | Authenticated welcome choreography, scene sequencing, LIN RGB zone commands, interruption handling |
| `SWC-IL-DIAG` | `SWC-BD-IL-DIAG` | QM / security-critical | Output and LIN node supervision, UDS/Dem/Dcm gateway, secured diagnostic override |

---

### 5.1 `SWC-IL-DIM` — Dimming, Fade and Rundown Controller

**Responsibility.** Convert validated `InteriorLampCmd`, `ReadingLampCmd` and `ShedCommand` into compensated PWM/high-side drive with deterministic fade and rundown timers; hold PWM idle/OFF on reset and NVM fault [Ref 10].

#### 5.1.1 Block architecture

```mermaid
flowchart LR
  IN1["InteriorLampCmd from BCM"] --> VAL["RTE E2EXf and SecOC status"]
  IN2["Reading and dome local switches"] --> DEB["Switch debounce and priority"]
  IN3["ShedCommand and PowerModeState"] --> RUN["Rundown and shed arbiter"]
  VAL --> RAMP["Fade ramp and brightness table"]
  DEB --> RAMP
  RUN --> RAMP
  NVM["CRC checked NVM coding and fade table"] --> RAMP
  RAMP --> COMP["Voltage compensated PWM duty"]
  COMP --> HS["High-side PWM pre-driver"]
  HS --> LAMP["Dome reading and footwell lamps"]
  ADC["Supply voltage and current feedback"] --> COMP
  RAMP --> FAULT["Safe-off and Dem reporter"]
  FAULT --> HS
```

Traces: `REQ-IL-FN-001`..`003`, `REQ-IL-SF-002`, `REQ-IL-EN-003`.

#### 5.1.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["10 ms runnable entry"] --> INIT["PWM idle OFF and NVM CRC valid"]
  INIT -->|"No"| SAFE["All outputs OFF and Dem NVM fault"]
  INIT -->|"Yes"| VOLT["Supply within validated 9 to 16 V"]
  VOLT -->|"No"| SAFE
  VOLT -->|"Yes"| E2E["E2E CRC counter Data-ID OK"]
  E2E -->|"No"| HOLD["Hold last safe state and Dem E2E fault"]
  E2E -->|"Yes"| SHED["ShedCommand or rundown expired"]
  SHED -->|"Yes"| SHEDOUT["Shed ambient, bound all lamp-on causes"]
  SHED -->|"No"| READ["Reading demand active"]
  READ -->|"Yes"| DRIVE["Apply reading precedence and compensated PWM"]
  READ -->|"No"| FADE["Compute fade step from current duty"]
  FADE --> DRIVE
  SHEDOUT --> CHECK["Read back current"]
  DRIVE --> CHECK
  CHECK --> PUBLISH["Publish LampStatus and duty to DIAG"]
```

Traces: `REQ-IL-FN-002`, `REQ-IL-FN-003`, `REQ-IL-SF-003`; thresholds *(illustrative)*.

#### 5.1.3 Interaction sequence (fade interruption and rundown)

```mermaid
sequenceDiagram
  participant "SWC-IL-WELCOME" as WEL
  participant "SWC-IL-DIM" as DIM
  participant "PWM and ADC" as HW
  participant "SWC-IL-DIAG" as DIAG
  participant "Dem" as DEM
  WEL->>DIM: "CourtesyTarget 80 percent with 0.5 s fade"
  DIM->>HW: "Compensated PWM duty ramp"
  HW-->>DIM: "Supply voltage and output current"
  DIM->>DIM: "Reading demand interrupts fade-out"
  DIM->>HW: "Reverse ramp from current duty, no step"
  HW-->>DIAG: "Open load detected on zone 2"
  DIAG->>DEM: "Dem_SetEventStatus with voltage and duty snapshot"
  DIAG-->>DIM: "Zone 2 inhibit, other zones unaffected"
```

Traces: `REQ-BODY-INT-002`, `REQ-BODY-INT-003`, `REQ-BODY-INT-007`.

#### 5.1.4 State machine (dimming channel)

```mermaid
stateDiagram-v2
  state "PWM_IDLE" as PWM_IDLE
  state "FADE_IN" as FADE_IN
  state "HOLD_ON" as HOLD_ON
  state "FADE_OUT" as FADE_OUT
  state "READING_HOLD" as READING_HOLD
  state "SHED_LOW" as SHED_LOW
  state "SAFE_OFF" as SAFE_OFF
  [*] --> PWM_IDLE
  PWM_IDLE --> FADE_IN: "Valid lamp request and E2E OK"
  FADE_IN --> HOLD_ON: "Target duty reached"
  HOLD_ON --> FADE_OUT: "Exit timer or lamp OFF"
  FADE_OUT --> FADE_IN: "New request reverses from current duty"
  HOLD_ON --> READING_HOLD: "Reading demand precedence"
  READING_HOLD --> FADE_OUT: "Reading demand released"
  HOLD_ON --> SHED_LOW: "ShedCommand"
  FADE_IN --> SHED_LOW: "ShedCommand"
  SHED_LOW --> SAFE_OFF: "Supply below undervoltage or rundown expiry"
  SAFE_OFF --> PWM_IDLE: "Fault cleared and power cycle"
```

Traces: `REQ-IL-FN-001`..`003`, `REQ-IL-SF-002`.

#### 5.1.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `InteriorLampCmd`, `ReadingLampCmd`, `WelcomeScene`, `ShedCommand`, `PowerModeState` via RTE; local switch matrix; ADC supply/output current/temperature; NVM fade and coding tables; `E2EXf` return code. |
| **Outputs** | `LampStatus`, `ActualDuty`, `RundownActive` to `SWC-IL-DIAG` and `ECU-BD-BCM`; high-side/PWM gate commands; Dem events. |
| **Scheduling** | 10 ms cyclic runnable in QM partition; PWM idle enforced in hardware reset state [Ref 10]; WCET <= 30 % of period *(illustrative)*. |
| **Calibration** | Fade-in/fade-out durations, PWM frequency (200 Hz–4 kHz band), ≥8-bit resolution, voltage compensation curve, rundown timeout (10 min illustrative), shed thresholds, supply validity window *(illustrative)* [Ref 9, Ref 10]. |
| **Failure modes / DTC / UDS** | Lamp open load `B2219-01` *(illustrative)*; short to ground `B2219-02` *(illustrative)*; short to battery / overcurrent `B2219-03` *(illustrative)*; thermal cut-back `B2219-04` *(illustrative)*; E2E invalid `U0140` *(illustrative)*; read via `0x19`, clear via `0x14`, self-test via `0x31` [Ref 2]. |

---

### 5.2 `SWC-IL-WELCOME` — Authenticated Welcome and Scene Choreography

**Responsibility.** Sequence welcome/goodbye lighting and zone-addressed RGB scenes from authenticated unlock or approach events, respecting UN R48 exterior-courtesy constraints where exterior courtesy lamps are included and cancelling on drive-off or low battery *(trace: `REQ-BODY-EXT-039`, `REQ-BODY-INT-005`)*.

#### 5.2.1 Block architecture

```mermaid
flowchart LR
  EV1["Authenticated unlock or approach from BCM"] --> AUTH["SecOC and freshness status"]
  EV2["HPC-CENTRAL theme and drive-mode scene"] --> VAL["Scene plausibility and glare guard"]
  AUTH --> ARB["Choreography arbiter"]
  VAL --> ARB
  PWR["PowerModeState and VehicleSpeed"] --> ARB
  NVM["Scene profile and variant map"] --> ARB
  ARB --> SEQ["Timed scene sequencer"]
  SEQ --> DIM["To SWC-IL-DIM for hardwired courtesy"]
  SEQ --> LIN["To LIN RGB commander frames"]
  ARB --> CANCEL["Cancel on lock, speed, timeout or shed"]
  CANCEL --> DIM
  CANCEL --> LIN
```

Traces: `REQ-IL-FN-002`, `REQ-IL-SF-001`, `REQ-BODY-INT-005`.

#### 5.2.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["Welcome event received"] --> AUTH["SecOC MAC and freshness valid"]
  AUTH -->|"No"| REJECT["Ignore event, log security event, no lamp change"]
  AUTH -->|"Yes"| STAND["Power mode OFF and standstill below 5 km/h"]
  STAND -->|"No"| REJECT
  STAND -->|"Yes"| BATT["Battery and shed permission OK"]
  BATT -->|"No"| SAFE["Cancel scene, fade to safe low or OFF"]
  BATT -->|"Yes"| SCENE["Scene CRC and glare limit valid"]
  SCENE -->|"No"| SAFE
  SCENE -->|"Yes"| PLAY["Emit timed fade steps to DIM and LIN zones"]
  PLAY --> ABORT["Lock, door, speed or timeout detected"]
  ABORT -->|"Yes"| SAFE
  ABORT -->|"No"| END["Complete scene and release requests"]
```

Traces: `REQ-IL-FN-002`, `REQ-IL-SE-001`, `REQ-BODY-EXT-039`; glare limit *(assumption)*.

#### 5.2.3 Interaction sequence (welcome scene cancellation)

```mermaid
sequenceDiagram
  participant "ECU-BD-BCM" as BCM
  participant "HPC-CENTRAL" as HPC
  participant "SWC-IL-WELCOME" as WEL
  participant "SWC-IL-DIM" as DIM
  participant "LIN RGB Node" as RGB
  BCM->>WEL: "Authenticated unlock with SecOC freshness"
  HPC->>WEL: "RgbTheme scene profile with sequence counter"
  WEL->>DIM: "Courtesy fade-in request"
  WEL->>RGB: "Zone 1 to 3 RGB intensity and fade frame"
  BCM->>WEL: "VehicleSpeed above 5 km/h and lock state"
  WEL->>DIM: "Cancel welcome and fade out from current duty"
  WEL->>RGB: "Safe low scene then go-to-sleep eligible"
```

Traces: `REQ-BODY-INT-005`, `REQ-BODY-EXT-039`, `REQ-IL-IF-003`.

#### 5.2.4 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `WelcomeEvent`, `LockState`, `VehicleSpeed`, `PowerModeState`, `RgbTheme`, `ShedCommand`, NVM scene profiles, SecOC/E2E status. |
| **Outputs** | `WelcomeScene`, `RgbZoneCmd` (LIN frames), `FadeCancel`, scene status to `SWC-IL-DIAG`. |
| **Scheduling** | 20 ms cyclic scene sequencer with deterministic step table *(illustrative)*; immediate cancel path on lock or drive-off. |
| **Calibration** | Welcome duration up to 30 s *(illustrative, aligned with `REQ-BODY-EXT-039`)*, no-flash smooth fade rule [Ref 1], RGB zone map and glare ceiling *(assumption)*, battery inhibit threshold *(illustrative)*. |
| **Failure modes / DTC / UDS** | Scene profile CRC fault `B2219-05` *(illustrative)*; unauthenticated welcome request `U0100` *(illustrative)*; LIN node missing `B2219-06` *(illustrative)*; `0x19`, `0x22` scene DID, `0x31` scene self-test [Ref 2]. |

---

### 5.3 `SWC-IL-DIAG` — Supervision, UDSonLIN Gateway and Diagnostics

**Responsibility.** Supervise hardwired and LIN lighting zones, gateway DoIP/CAN FD UDS requests to LIN RGB responders via `0x3C`/`0x3D`, gate protected writes behind `0x27` SecurityAccess / `0x29` Authentication, and report Dem events with freeze-frame data [Ref 2, Ref 5].

#### 5.3.1 Block architecture

```mermaid
flowchart LR
  TEST["Authorised tester via DoIP or CAN FD"] --> DCM["Dcm UDS L5 to L7"]
  DCM --> SEC["0x27 SecurityAccess or 0x29 Authentication"]
  SEC --> GW["UDSonLIN 0x3C and 0x3D gateway"]
  GW --> LIN["LIN commander schedule and NAD table"]
  GW --> SUP["Schedule starvation and NAD watchdog"]
  ADC["Output current temperature and LIN status"] --> CLASS["Fault classifier and debounce"]
  CLASS --> DEM["Dem event memory and snapshot"]
  DEM --> DCM
  CLASS --> INHIB["Zone inhibit and safe-scene request"]
  INHIB --> DIM["To SWC-IL-DIM"]
  SUP --> DEM
```

Traces: `REQ-IL-DI-001`..`003`, `REQ-IL-SE-002`, `REQ-IL-SE-003`.

#### 5.3.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["20 ms supervision entry"] --> SESS["Tester session active with 0x3E alive"]
  SESS -->|"Yes"| AUTH["0x27 or 0x29 level sufficient"]
  AUTH -->|"No"| DENY["NRC 0x33 or 0x34, log security event, no actuation"]
  AUTH -->|"Yes"| STAND["Standstill below 5 km/h and 30 s cap"]
  STAND -->|"No"| DENY
  STAND -->|"Yes"| ROUTE["Segment UDSonLIN 0x3C and await 0x3D"]
  SESS -->|"No"| HW["Output current and LIN status within limits"]
  HW -->|"No"| FAULT["Latch DTC with snapshot, inhibit affected zone only"]
  HW -->|"Yes"| CHECK["LIN schedule starvation watchdog clear"]
  CHECK -->|"No"| FAULT
  CHECK -->|"Yes"| PUBLISH["Publish DiagnosticStatus and clear healed DTCs"]
  ROUTE --> PUBLISH
  FAULT --> PUBLISH
```

Traces: `REQ-IL-DI-002`, `REQ-IL-DI-003`, `REQ-IL-SE-002`, `REQ-BODY-INT-010`.

#### 5.3.3 Interaction sequence (UDSonLIN protected write)

```mermaid
sequenceDiagram
  participant "Authorised Tester" as TST
  participant "Dcm and Dem" as DCM
  participant "SWC-IL-DIAG" as DIAG
  participant "LIN RGB Node" as RGB
  TST->>DCM: "UDS 0x27 SecurityAccess seed request"
  DCM-->>TST: "Seed from HSM"
  TST->>DCM: "UDS 0x27 key response"
  DCM->>DIAG: "Security level unlocked and standstill OK"
  DIAG->>RGB: "0x3C WriteDataByIdentifier segmented with NAD"
  RGB-->>DIAG: "0x3D positive response"
  DIAG->>DCM: "Gateway result and NVM CRC update"
  DCM-->>TST: "UDS 0x2E positive response"
  DIAG->>DCM: "Dem event on segmentation timeout or NAD collision"
```

Traces: `REQ-IL-DI-001`, `REQ-IL-DI-002`, `REQ-IL-SE-002`; `0x27` SecurityAccess distinct from `0x29` Authentication [Ref 2].

#### 5.3.4 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | UDS requests via DoIP/CAN FD, `0x3D` LIN responses, ADC current/temperature, LIN node status frames, NVM coding, HSM authentication result. |
| **Outputs** | `0x3C` LIN diagnostic frames, Dem events/snapshots, `0x19`/`0x22`/`0x2E`/`0x2F`/`0x31`/`0x14` responses, zone inhibit to `SWC-IL-DIM`. |
| **Scheduling** | 20 ms cyclic supervision; `LinTp` segmentation timer and 150 ms LIN frame timeout *(illustrative)*; Dcm P2Server 50 ms / P2* 5000 ms / S3Server 5000 ms *(illustrative)* [Ref 2]. |
| **Calibration** | NAD table (`0x01`–`0x7D` physical, `0x7E` functional single-frame, `0x7F` broadcast, `0x00` go-to-sleep), debounce counters, healing cycles *(illustrative 40)*, diagnostic actuation cap *(illustrative 30 s)* [Ref 5, Ref 2]. |
| **Failure modes / DTC / UDS** | LIN timeout `U0140` *(illustrative)*; NAD collision `B2219-07` *(illustrative)*; diagnostic override active `B2219-08` *(illustrative)*; `0x3C` go-to-sleep `0x00` first byte [Ref 5]; all DTC hex values illustrative pending OEM diagnostic spec. |

---

### 5.4 SWE.4 code-level design guard (illustrative C pattern)

```c
#include <stdint.h>
/* MISRA C:2025 / CERT C: static storage, bounded loops, explicit init */
#define IL_ENABLE_OK        UINT16_C(0xA55Cu)
#define IL_ENABLE_INVERSE   UINT16_C(0x5AA3u)

typedef struct {
    uint16_t ok;
    uint16_t inverse;
    uint8_t  e2e_state;
    uint8_t  secoc_state;
    uint8_t  pwm_idle;
} Il_SafetyEnableType;

static Il_SafetyEnableType g_il_enable = {
    IL_ENABLE_OK, IL_ENABLE_INVERSE, 0u, 0u, 1u
};

uint8_t Il_IsSafeEnableValid(const Il_SafetyEnableType *p)
{
    uint8_t ret = 0u;
    if ((p != NULL) && (p->ok == IL_ENABLE_OK) &&
        (p->inverse == IL_ENABLE_INVERSE) &&
        (p->e2e_state == 0u) && (p->secoc_state == 0u) &&
        (p->pwm_idle == 0u)) {
        ret = 1u;
    }
    return ret;
}
/* On any failed E2E/SecOC check or NVM CRC error: hold last safe state
   or force PWM idle, call Dem_SetEventStatus, never assert lamp drive. */
```

Traces: `REQ-IL-SF-002`, `REQ-IL-SE-001`, `REQ-IL-SF-003`; pattern aligned with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §7.

---

## 6. Failure Mode, DTC/UDS and Diagnostics Summary

| Failure mode | Detection mechanism | Safe state | DTC *(illustrative)* | UDS service | Trace |
|---|---|---|---|---|---|
| Interior lamp open load | Off-state current / diagnostic window | Disable affected channel, report status | `B2219-01` | `0x19` snapshot | `REQ-IL-FN-003` |
| Short to ground / overcurrent | High-side current sense and eFuse comparator | Channel cut-off, other zones unaffected | `B2219-02`, `B2219-03` | `0x19`, `0x14`, `0x31` self-test | `REQ-IL-SF-003` |
| Driver thermal overload | Junction model and temperature sensor | PWM derate then cut-back | `B2219-04` | `0x22` temperature DID | `REQ-IL-EN-003` |
| NVM coding or scene CRC invalid | Double-buffered CRC check | All outputs OFF, safe coding | `B2219-05` | `0x31` restore calibration | `REQ-IL-CF-001` |
| LIN RGB node missing / NAD collision | Commander schedule watchdog | Fade affected zone off, others available | `B2219-06`, `B2219-07` | UDSonLIN `0x3C`/`0x3D`, `0x19` | `REQ-IL-DI-002` |
| SecOC replay / E2E mismatch | Freshness counter + MAC / RTE E2EXf | Reject frame, hold last safe state | `U0100`, `U0140` | `0x19`, `0x27` gate for writes | `REQ-IL-SE-001` |
| Diagnostic override timeout | Dcm session + standstill timer | Return control to normal lighting | `B2219-08` | `0x2F`, `0x3E`, `0x14` | `REQ-IL-SE-002` |

---

## Reality Cross-Check

- **Interior lighting is a QM LIN satellite / ZCU partition, not an ASIL actuator.** Catalogue `USER-28` allocates `ECU-BD-IL` to `ZCU-FL`/`ZCU-RL`; production BCMs drive high-side LED outputs and welcome/farewell dimming while RGB ambient channels are cost-driven LIN nodes [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1.2. Do not claim an ASIL rating or a separate metal ECU for interior lighting without an OEM HARA and variant topology decision.
- **Parked-current conflict (G-01).** 01c mA-class budgets (<5 mA `ZCU-FL`, <1–2 mA per module) are superseded by sourced <100 µA per 12 V ECU targets, LV 124 E-19 ≤ 0.1 mA over 12 h and LIN node sleep ≤ 60 µA *(illustrative)* [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §3–4. A per-zone allocation cannot be declared compliant without an OEM closed-circuit-current exemption and 2 h soak measurement.
- **AUTOSAR mechanism precision.** E2EXf is invoked by the RTE; the receiving SWC must evaluate the check return code or corrupted data may be consumed. SecOC integrates at PduR with CSM and a Freshness Manager. Dcm is network-independent at OSI layers 5–7, while PduR handles network-specific transport; LIN diagnostic frames `0x3C`/`0x3D` always use classic checksum [Ref 4, Ref 2, Ref 5].
- **UDS service-number correction.** `0x27` is SecurityAccess (seed/key) and `0x29` is Authentication (certificate/PKI based) in ISO 14229-1:2026; the 01c D4 page's label of `0x29` as SecurityAccess is corrected here [Ref 2].
- **Hierarchical UDSonLIN gateway (G-10).** Where a door DCU is itself LIN commander to smart window/latch nodes, the ZCU routes DoIP/UDS to the DCU as diagnostic gateway rather than directly to every leaf NAD; `0x7E` functional addressing is single-frame only [Ref 2].
- **SOTIF and regulatory scope.** QM under ISO 26262 does not remove ISO 21448:2022 SOTIF review of night glare/distraction from bright or flashing scenes; UN R48 exterior-courtesy no-flash and 30 s welcome limits apply where exterior courtesy lamps are part of the welcome sequence [Ref 1, Ref 6].
- **Electrical scope.** ISO 16750-2:2023 explicitly excludes EMC [Ref 7]; LV 124 Part I covers 12 V electrical tests but is not an EMC standard [Ref 9]. Load-dump class A/B and 24 V code E applicability must be set by the vehicle electrical architecture.
- **Open calibration ledger.** OEM HARA/SOTIF sign-off (QM vs ASIL A for glare/distraction); µA sleep budget per node and E-19 exemption; fade ramps, PWM frequency and voltage-compensation curve; battery-rundown timeout and shed order; LDF schedules and NAD table; SecOC key/freshness provisioning; production DIDs/RIDs/DTCs and healing counters; diagnostic scene actuation speed/time limits; UN R48 market-coding matrix and 24 V variant qualification.

---

## References

1. EUR-Lex. [Regulation (EU) 2026/2595 — UN Regulation No. 48, installation of lighting and light-signalling devices, consolidated up to Supplement 3 to the 09 series](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng) and [UN R48 Rev.13](https://unece.org/sites/default/files/2025-04/R048r13e_0.pdf) (accessed 2026-12-26).
2. ISO. [ISO 14229-1:2026 — Unified diagnostic services application layer](https://www.iso.org/standard/87962.html), [ISO 14229-7:2022 — UDSonLIN](https://www.iso.org/standard/81381.html) and [ISO 14229-7:2015 public sample](https://cdn.standards.iteh.ai/samples/61221/bad8039520e34b67b92d9f6150f0a100/ISO-14229-7-2015.pdf) (accessed 2026-12-26).
3. AUTOSAR. [AUTOSAR_CP_SWS_SecureOnboardCommunication R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) and [AUTOSAR_FO_PRS_E2EProtocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) (accessed 2026-12-26).
4. AUTOSAR. [AUTOSAR_CP_SWS_DiagnosticCommunicationManager R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), [AUTOSAR_CP_SWS_DiagnosticEventManager R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) and [AUTOSAR_CP_SWS_E2ETransformer R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) (accessed 2026-12-26).
5. LIN-CiA / ISO. [LIN 2.2A Specification Package](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf), [LIN standards overview](https://lin-cia.org/standards) and [ISO 17987-3:2025 — LIN protocol specification](https://www.iso.org/standard/85127.html) (accessed 2026-12-26).
6. ISO. [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses](https://www.iso.org/standard/68391.html), [ISO 26262 series](https://www.iso.org/publication/PUB200262.html) and [ISO 21448:2022 — SOTIF](https://www.iso.org/standard/72482.html) (accessed 2026-12-26).
7. ISO. [ISO 16750-2:2023 — electrical loads](https://www.iso.org/standard/76119.html) (accessed 2026-12-26).
8. UNECE / UN Treaty Collection. [UN R156 01 series, ECE/TRANS/WP.29/2025/142](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf), [interpretation guidance ECE/TRANS/WP.29/2026/46](https://unece.org/sites/default/files/2026-06/ECE-TRANS-WP.29-2026-46e.pdf) and [C.N.237.2026.TREATIES-XI.B.16.156](https://treaties.un.org/doc/Publication/CN/2026/CN.237.2026-Eng.pdf) (accessed 2026-12-26).
9. LV 124. [Electric and electronic components in motor vehicles up to 3.5 t, Part I: Electrical requirements and tests (12 V)](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) and [LV 124 E-series laboratory overview](https://www.testxchange.com/magazine/lab-tests-lv-124) (accessed 2026-12-26).
10. AUTOSAR. [AUTOSAR_CP_SWS_PwmDriver R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_PwmDriver.pdf) and [AUTOSAR_CP_SWS_LinSM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_LinSM.pdf) (accessed 2026-12-26).

**Repository baseline (relative links, accessed 2026-12-26):** [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [D4 domain derivation](../domains/04-body-comfort-lighting.md) · [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) · [Canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 01c derivation](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md) · [Body Control Module dossier](./ecu-bd-bcm.md) · [OTA dossier](./ecu-sy-ota.md).

