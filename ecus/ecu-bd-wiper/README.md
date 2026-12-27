# ECU-BD-WIPER ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-wiper.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-wiper.md).

# ECU-BD-WIPER — Wiper Control ECU: Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-BD-WIPER` · **Canonical name:** Wiper Control ECU · **Domain:** D4 — Body, Comfort & Lighting  
**Layer:** `01d` living engineering handbook · **Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Catalogue anchor:** `USER-30`, hosted in `ZCU-FL`, `S32K3` SoC class, LIN + CAN FD, ASIL-B *(illustrative pending OEM HARA)*, placement `ZCU` ([canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) section 5).  
**Baselines:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [D4 V-Model derivation](../domains/04-body-comfort-lighting.md) · [D4 web reality cross-check](../web-evidence/04-body-comfort-lighting.md) · [D4 01c architecture](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md).

**Evidence convention.** Every numeric value is either tied to a cited URL in [References](#references) (all accessed 2026-12-26) or explicitly marked *(illustrative)* / *(assumption)*. Catalogue ASIL-B is *(illustrative)* while canonical `REQ-BODY-WIP-001`/`002`/`003`/`005` carry provisional ASIL A; final ASIL requires OEM HARA [Ref 8]. The rain/light sensor is a LIN sensor whose safety-relevant decision sits in the wiper/lighting path (gap G-07) [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md). All DTC hex codes, NADs, current thresholds and timeouts are *(illustrative)*.

---

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-BD-WIPER` is the **logical wiper/washer control function** hosted in `ZCU-FL` with a powered mechatronic wiper motor node (park switch, Hall/angle and current sense) and a LIN rain/light sensor (`ECU-BD-RLS`) behind the rear-view mirror; the safety-relevant speed, park and stall decisions execute in the ZCU/wiper I/O island, not in the sensor [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1.2 (gap G-07). It owns front/rear wipe modes, rain AUTO mapping, wash-wipe coordination, park/winter/service positions, stall protection, headlamp washer interlock and UDS diagnostics.

1. **Boot and park reconstruction.** HSM-verified A/B slot boots AUTOSAR CP; `SWC-WIPER-PARK` verifies park switch and Hall/angle plausibility before accepting motion; invalid NVM defaults to `PARK_UNKNOWN`, AUTO wiping inhibited and manual Low/High retained *(assumption)*.
2. **Wake qualification.** Stalk action, LIN wake pulse (250 µs–5 ms, normative [Ref 5]) or CAN FD partial-networking wake qualifies in the SBC; wiper operation is permitted once power mode is RUN/READY or ACC where enabled by the OEM [Ref 2].
3. **Authority and message validation.** CAN FD stalk, power-mode and rain-mode commands are checked by SecOC (MAC + freshness via PduR/CSM) and E2EXf (CRC/counter/Data-ID via RTE); rejected frames hold the last safe state and report Dem [Ref 6].
4. **Speed and rain mapping.** `SWC-WIPER-SPEED` maps validated stalk and RLS rain intensity to Low (10–55 cycles/min) or High (≥45 cycles/min with ≥15 cycles/min separation) and intermittent dwell; coverage ≥98 % of vision area A and ≥80 % of vision area B is a type-approval obligation [Ref 2].
5. **Park, winter and service positions.** On deselection, the motor drives to the designated rest position using dual position feedback, verifies park within a calibrated timeout *(illustrative 5 s)* and de-energises; winter park raises the target, and the ignition-off stalk sequence enables raised service position [Ref 2, Ref 3].
6. **Stall and overload protection.** `SWC-WIPER-STALL` detects motor current above threshold with Hall speed below minimum or no Hall edges, cuts current before thermal overload, attempts a reverse retry, and honours 15 s stall withstand and 120 s dry wiping at −18 °C [Ref 2, Ref 4].
7. **Washer and headlamp-cleaner interlock.** Washer pump runs only within the calibrated voltage window, coordinates a wash-wipe clearing ≥60 % of vision area A from a reservoir ≥1.0 L, and triggers headlamp cleaning (≥1 cleaning period, ≥70 % efficiency) only when headlamps are ON [Ref 2, Ref 3].
8. **Supervision, sleep and update lifecycle.** LIN RLS/wiper-node timeout falls back to fixed-interval intermittent or safe-off; LIN go-to-sleep (`0x3C`, first byte `0x00`) and µA-class sleep apply [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-01. A/B updates preserve park state and RXSWIN compatibility per UN R156 01 series [Ref 10].

### 1.2 Placement gate G1–G5 decision

| Gate | Canonical decision rule | `ECU-BD-WIPER` verdict and evidence |
|---|---|---|
| **G1** | ASIL-D / FTTI < 20 ms / direct safety actuator loop at edge | **Conditional local safety island.** Motor current cut-off and stall detection close inside `ZCU-FL` / wiper-motor I/O island [D4 derivation](../domains/04-body-comfort-lighting.md) §1; no separate ASIL-D ECU is created, but visibility must not depend on `HPC-CENTRAL`. |
| **G2** | Regional I/O, power distribution, local actuation | **Primary placement.** Wiper motor H-bridge/relay, washer pumps and park/Hall/current acquisition are physically near the front plenum, coordinated by `ZCU-FL` ([catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §5). |
| **G3** | Fusion, optimisation, graphics, cloud/OTA orchestration | **Client only.** HMI sensitivity settings and diagnostic campaign orchestration sit on `HPC-CENTRAL`; `ECU-BD-WIPER` executes validated calibration and holds safe state on timeout. |
| **G4** | Redundancy, portability, failover across hardware | **No runtime I/O failover.** Wiper power stage is physically single-point; mechanical/manual fallback and complementary exterior lighting are the mitigations [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-11. |
| **G5** | Certified supplier black box, legacy validated binary | **Migration exception / persistent mechatronics.** A LIN wiper motor control ECU with local Hall/current and stall protection may persist as a supplier edge node *(assumption)*. |

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation |
|---|---|
| **Host** | `ZCU-FL` primary controller; LIN wiper motor control node and LIN `ECU-BD-RLS` sensor as edge devices *(catalogue + G-07)*. |
| **SoC class** | `S32K3` automotive MCU class *(catalogue baseline)* with HSM, lockstep core pair and SBC watchdog *(assumption)*. |
| **Software stack** | AUTOSAR CP R24-11 [Ref 6]: Application SWCs → RTE → `Com`, `PduR`, `CanIf`, `LinIf`, `LinSM`, `CanTp`, `LinTp`, `SecOC`, `E2EXf`, `Dcm` and `Dem`, `NvM`, `WdgM`, `FiM` → MCAL (`Mcu`, `Pwm`, `Adc`, `Dio`, `Gpt`, `Can`, `Lin`). |
| **Networks** | CAN FD zone/trunk (ISO 11898-1/-2, little-endian payloads unless a service contract states otherwise), LIN 2.2A / ISO 17987 1–20 kbit/s (19.2 kbit/s typical), 1–8 data bytes, PID parity, enhanced checksum for 2.x signal frames and classic checksum for `0x3C`/`0x3D` diagnostic frames [Ref 5, Ref 7]. |
| **Supply envelope (12 V)** | ISO 16750-2:2023 code A 6–16 V continuous, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage and load-dump class A or B per vehicle architecture [Ref 11]; wiper performs over 9–16 V *(illustrative validated window)* with crank-dip PWM compensation [Ref 4]. |
| **Quiescent current** | Sourced target <100 µA per 12 V always-on ECU [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-01; LV 124 E-19 ≤ 0.1 mA averaged over 12 h at `T <= 40 °C` for wake-capable supply [Ref 12]. |
| **Thermal / EMC** | H-bridge I2t thermal model, stall withstand ≥15 s and 120 s dry wiping at −18 °C [Ref 2]; ISO 16750-2 excludes EMC, so CISPR 25, ISO 11452 and UN R10 apply separately [Ref 11]. |
| **Safety / security** | Catalogue ASIL-B *(illustrative)*; canonical `REQ-BODY-WIP-001`/`002`/`003`/`005` ASIL A *(provisional)*; ISO 21448:2022 SOTIF for rain-sensor misperformance and stall blindness; ISO/SAE 21434 TARA for SecOC and `0x27`/`0x29` diagnostic gates [Ref 7, Ref 8, Ref 9]. |

### 1.4 Variant applicability

| Variant | `ECU-BD-WIPER` configuration delta *(assumption)* | Effect on SWCs |
|---|---|---|
| `VAR-CEV-001` (compact EV) | Front wipers + front washer, no rear wiper, no headlamp washer, RLS optional | `SWC-WIPER-SPEED` instantiates front channel only; fixed-interval fallback when RLS absent |
| `VAR-PSUV-001` (premium SUV) | Front/rear wipers, front/rear washers, RLS AUTO, winter park, service position, headlamp washer | Full 5 SWC feature gates; hierarchical UDSonLIN to rear wiper node |
| `VAR-CVAN-001` (commercial van) | 24 V code E, reinforced front wiper duty and reservoir ≥1.0 L, simplified rain AUTO | 24 V H-bridge qualification and code E load-dump profile [Ref 11] |

### 1.5 Diagram — logical and physical wiper/washer topology

```mermaid
flowchart TD
  STALK["Wiper stalk and washer switch"] -->|"Hardwired or LIN switch cluster"| SPEED["SWC-WIPER-SPEED"]
  BCM["ECU-BD-BCM power mode and rain policy"] -->|"CAN FD SecOC and E2E"| SPEED
  RLS["ECU-BD-RLS rain and lux LIN sensor"] -->|"LIN 2.2A RainIntensity with counter"| SPEED
  SPEED --> PARK["SWC-WIPER-PARK"]
  SPEED --> STALL["SWC-WIPER-STALL"]
  PARK --> HBR["Front wiper H-bridge and motor"]
  STALL --> HBR
  HBR --> HW["Park switch Hall angle and shunt current"]
  HW --> PARK
  HW --> STALL
  SPEED --> PUMP["Washer pump and headlamp cleaner interlock"]
  LAMP["ECU-BD-LCM headlamp ON status"] --> PUMP
  STALL --> DIAG["SWC-WIPER-DIAG"]
  PARK --> DIAG
  SPEED --> DIAG
  DIAG --> DEM["Dcm and Dem with UDSonLIN gateway"]
  TEST["Authorised tester via DoIP"] --> DEM
```

Traces: `REQ-BODY-WIP-001`, `REQ-BODY-WIP-005`, `REQ-BODY-WIP-006`, `REQ-BODY-WIP-007`.

### 1.6 Diagram — stall protection loop and power/signal path

```mermaid
flowchart LR
  SUP["KL30 supply and crank dip monitor"] --> COMP["PWM voltage compensation"]
  CMD["WiperModeCmd and direction"] --> DRV["H-bridge gate with dual-inverted enable"]
  COMP --> DRV
  DRV --> MOT["Wiper motor and linkage"]
  MOT --> CUR["Shunt current sense"]
  MOT --> HALL["Hall angle and park switch"]
  CUR --> ST["Stall classifier current high and speed low"]
  HALL --> ST
  ST -->|"Block detected"| CUT["Hardware current cut-off and reverse retry"]
  ST -->|"Clear"| POS["Park and winter/service target comparator"]
  CUT --> DRV
  POS --> DRV
  CUT --> DEM["Dem event with voltage current and Hall snapshot"]
```

Traces: `REQ-BODY-WIP-003`, `REQ-BODY-WIP-005`; 15 s stall withstand normative [Ref 2], cut-off timing *(assumption)*.

---

## 2. Use-Case Catalogue (6 `UC-WIP-*`)

All timing, current and speed values are *(illustrative)* unless a cited standard supplies a normative limit.

| ID | Use case | Trigger and preconditions | Lead SWC | Safety / priority *(illustrative)* | Observable outcome | Trace |
|---|---|---|---|---|---|---|
| `UC-WIP-01` | Manual Low/High wiping | Stalk selected, power mode RUN/READY, park plausibility valid | `SWC-WIPER-SPEED`, `SWC-WIPER-PARK` | ASIL A *(canonical provisional)* / catalogue ASIL-B | Low 10–55 cycles/min or High ≥45 cycles/min with ≥15 separation within 200 ms *(illustrative)* | `REQ-BODY-WIP-001`, `SCN-BODY-WIP-001` |
| `UC-WIP-02` | Rain-sensor AUTO and RLS fallback | Stalk AUTO, valid LIN RLS frame; or RLS timeout beyond the coded supervision timeout (60 ms or 1 s, profile-dependent per [ECU-BD-RLS](./ecu-bd-rls.md)) | `SWC-WIPER-SPEED`, `SWC-WIPER-DIAG` | ASIL A / QM | Dwell decreases with rain intensity; on RLS loss fall back to fixed intermittent, manual modes retained | `REQ-BODY-WIP-002`, `REQ-BODY-WIP-006`, `SCN-BODY-WIP-003` |
| `UC-WIP-03` | Park, winter park and service position | Wiping deselected or wash-wipe complete; winter mode or ignition-off stalk sequence | `SWC-WIPER-PARK` | ASIL A *(canonical provisional)* | Drive to designated park target within 5 s *(illustrative)*, de-energise motor, report Parked | `REQ-BODY-WIP-003`, `REQ-BODY-WIP-008`, `SCN-BODY-WIP-004` |
| `UC-WIP-04` | Wash-wipe and headlamp-cleaner interlock | Washer switch active; headlamps ON where cleaning device fitted | `SWC-WIPER-SPEED` | QM | Pump clears ≥60 % of vision area A; wash-wipe ends parked; headlamp cleaner ≥1 period / ≥70 % efficiency [Ref 2, Ref 3] | `REQ-BODY-WIP-004`, `REQ-BODY-WIP-007`, `SCN-BODY-WIP-005` |
| `UC-WIP-05` | Stall, frozen blades and thermal cut-off | Snow/ice blockage, motor current above limit with low Hall speed | `SWC-WIPER-STALL` | ASIL A *(canonical provisional)* | Withstand 15 s stall, cut current, reverse retry once, latch DTC and inhibit AUTO | `REQ-BODY-WIP-005`, `SCN-BODY-WIP-004` |
| `UC-WIP-06` | Secured diagnostic motor actuation and UDSonLIN | Authorised tester `0x2F`/`0x31` or LIN node fault read via `0x3C`/`0x3D` | `SWC-WIPER-DIAG` | QM / security-critical | `0x27`/`0x29` + standstill + 30 s cap; return to park on session end; Dem snapshot via `0x19` | `REQ-BODY-WIP-010`, `REQ-BODY-WIP-006` |

---

## 3. Mandatory Requirement Types (8 structured tables, 24 rows)

Every row follows the eight-column contract of [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and cites canonical existing IDs. `REQ-WIP-*` IDs are dossier-local derivations that **trace to** (never replace) canonical `REQ-BODY-WIP-*`, `REQ-BODY-SYS-*` and `REQ-BD-*` IDs.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-WIP-FN-001` | SYS.1 | Within 200 ms *(illustrative)* of a debounced stalk selection, the wiper control shall command Low (10–55 cycles/min) or High (≥45 cycles/min, ≥15 cycles/min separation) and the wipe field shall cover ≥98 % of vision area A and ≥80 % of vision area B. | Driver forward visibility in rain; EU wash/wipe type approval. | ASIL A *(canonical provisional)* / ASIL-B *(catalogue illustrative)* | `REQ-BODY-WIP-001`, `SCN-BODY-WIP-001` | HIL step response, bench sweep-frequency and wiper-field measurement, vehicle test | `UC-WIP-01` |
| `REQ-WIP-FN-002` | SWE.1 | In AUTO/Intermittent with valid RLS data, dwell shall decrease with rain intensity and sensitivity, continuous Low/High shall engage above calibrated thresholds, and wipers shall stop at the designated halting position between cycles; on RLS loss >1 s *(illustrative)* the system shall fall back to fixed-interval intermittent with manual modes retained. | Maintain visibility without driver distraction when the sensor degrades. | ASIL A *(canonical provisional)* / QM fallback | `REQ-BODY-WIP-002`, `REQ-BODY-WIP-006`, `SCN-BODY-WIP-003` | HIL rain-intensity sweep, LIN RLS loss injection, vehicle rain test | `UC-WIP-02` |
| `REQ-WIP-FN-003` | SWE.1 | On deselection or completion of a wash-wipe cycle, the control shall drive to the designated park or raised winter/service target using park switch and Hall/angle feedback, verify within a calibrated timeout *(illustrative 5 s)*, de-energise the motor and report Parked. | Wipers must rest outside the driver's field of view and be serviceable in snow. | ASIL A *(canonical provisional)* / ASIL-B *(catalogue illustrative)* | `REQ-BODY-WIP-003`, `REQ-BODY-WIP-008`, `SCN-BODY-WIP-004` | HIL park-timeout fault injection, bench position measurement, cold chamber | `UC-WIP-03` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-WIP-PT-001` | SYS.2 | Stall detection-to-current-cut shall complete within 1 s *(illustrative)*, with hardware overcurrent cut-off independent of MCU software; 15 s stall withstand and 120 s dry wiping at −18 °C shall be met [Ref 2]. | Bound thermal and mechanical exposure while meeting type-approval endurance. | ASIL A *(canonical provisional)* / ASIL-B *(catalogue illustrative)* | `REQ-BODY-WIP-005`, `HAZ-BD-001` | Bench locked-rotor, cold-chamber dry wipe and HIL Hall/current injection | `UC-WIP-05` |
| `REQ-WIP-PT-002` | SWE.2 | `SWC-WIPER-SPEED` and `SWC-WIPER-PARK` shall run in a 10 ms cyclic task, `SWC-WIPER-STALL` in a 2 ms task with hardware comparator cut-off, and `SWC-WIPER-DIAG` in a 20 ms task, WCET <= 30 % of each period *(illustrative)*; LIN 2.2A commander 19.2 kbit/s typical [Ref 5]. | Deterministic isolation of stall and park safety loops. | ASIL A / QM | `REQ-BD-PT-003`, `REQ-BODY-WIP-001` | WCET measurement on target and LIN schedule audit | `UC-WIP-01`, `UC-WIP-05` |
| `REQ-WIP-PT-003` | NFR | Wiper-aggregate parked current shall target <100 µA per 12 V always-on node *(sourced target)* and LV 124 E-19 ≤ 0.1 mA averaged over 12 h at `T <= 40 °C` [Ref 12]; wiper LIN slaves sleep after bus inactivity ≤10 s [Ref 5]. | Prevent battery discharge during parking. | QM / P2 | `REQ-BD-PT-004`, `REQ-BD-EN-002` | LV 124 E-19 12 h soak and LIN sleep trace | `UC-WIP-03`, `UC-WIP-06` |

### 3.3 Safety requirements (ISO 26262 / SOTIF)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-WIP-SF-001` | HAZ / SYS.1 | Safety Goal: preserve forward visibility by preventing unprotected motor stall, unintended motion and loss of park under single-point faults. Catalogue ASIL-B and canonical ASIL A are *(illustrative/provisional)* pending OEM HARA [Ref 8, Ref 9]. | ISO 26262 concept-phase safety goal for visibility-supporting actuation. | ASIL A *(canonical provisional)* / ASIL-B *(catalogue illustrative)* | `HAZ-BD-001`, `REQ-BODY-WIP-001`, `REQ-BODY-WIP-005` | HARA/FTA/FMEA and ISO 26262-9 DFA review | `UC-WIP-01`, `UC-WIP-05` |
| `REQ-WIP-SF-002` | SYS.2 | TSR: park switch and Hall/angle shall be independently plausibility-checked, H-bridge enable shall use dual-inverted storage with an SBC/hardware cut-off path, and safe state = motor off / park command / AUTO and wash inhibited [Ref 9]. | Detect random and systematic faults; ensure freedom from interference with QM comfort runnables [Ref 8]. | ASIL A *(canonical provisional)* / ASIL-B *(catalogue illustrative)* | `REQ-BODY-WIP-003`, `REQ-BODY-WIP-005`, `REQ-BD-SF-002` | Fault injection on Hall stuck, park switch, dual-word and watchdog | `UC-WIP-03`, `UC-WIP-05` |
| `REQ-WIP-SF-003` | SWE.1 | SSR: absent heartbeat shall not assert wiping; on Hall/current/RLS implausibility the control shall cut motor current, keep manual Low/High only where position feedback is valid, and report Dem. ISO 21448:2022 SOTIF shall cover rain-sensor misperformance and stall-detection blind spots [Ref 9]. | Fail-safe on sensor loss and intended-functionality insufficiency. | ASIL A *(canonical provisional)* / QM SOTIF | `REQ-BODY-WIP-005`, `REQ-BODY-WIP-006`, `REQ-BODY-WIP-010` | Unit fault injection, HIL RLS/LIN loss and optical-fouling SOTIF matrix | `UC-WIP-02`, `UC-WIP-05` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-WIP-SE-001` | SYS.2 | CAN FD wiper-mode, rain-mode and stalk I-PDUs shall be protected by SecOC MAC + freshness via PduR/CSM and E2EXf via RTE; replay or MAC mismatch shall be rejected without unintended motor motion and logged [Ref 6]. | Prevent spoofed stall or continuous wiping commands. | Security P2 *(assumption)* | `REQ-BD-SE-002`, `REQ-BODY-WIP-010` | SecOC replay and truncated-MAC negative test | `UC-WIP-01`, `UC-WIP-02` |
| `REQ-WIP-SE-002` | SWE.1 | Protected diagnostic actuator control (`0x2F`) and routines (`0x31`) that move wipers or pumps shall require `0x27` SecurityAccess or `0x29` Authentication plus standstill below 5 km/h *(illustrative)* and a 30 s actuation cap *(illustrative)* [Ref 7]. | Diagnostic motor override can injure or distract; bound misuse. | Security P1 *(assumption)* | `REQ-BODY-WIP-010`, `REQ-BD-SE-003` | UDS authentication bypass and speed-interlock test | `UC-WIP-06` |
| `REQ-WIP-SE-003` | SWE.2 | A/B software updates shall be signature-verified, preserve safe park defaults on rollback, and verify RXSWIN compatibility where type-approval-relevant software changes (UN R156 01 series) [Ref 10]. | Secure update lifecycle and regulatory integrity. | Security P1 *(assumption)* | `REQ-SY-OTA-SEC-003`, `REQ-BD-CF-004` | Signed-rollback test and RXSWIN integrity audit | `UC-WIP-06` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-WIP-DI-001` | SYS.2 | The wiper control shall support UDS `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x2E`, `0x2F`, `0x31`, `0x19`, `0x14` over DoIP/CAN FD with `Dcm` at OSI layers 5–7 and `Dem` event/snapshot storage; P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(illustrative)* [Ref 7]. | Common EOL and service diagnostic baseline. | QM / P1 | `REQ-BODY-WIP-010`, `REQ-BD-DI-001` | UDS conformance suite and timing measurement | `UC-WIP-06` |
| `REQ-WIP-DI-002` | SWE.2 | LIN RLS and wiper motor nodes shall be reachable via UDSonLIN `0x3C` master request / `0x3D` slave response with classic checksum, physical NAD `0x01`–`0x7D`, functional NAD `0x7E` single-frame only, `0x7F` broadcast and `0x00` go-to-sleep; stop the LIN schedule after sleep command [Ref 5, Ref 7]. | Reach sensor and mechatronic nodes for service and sleep. | QM / P1 | `REQ-BODY-WIP-006`, `REQ-BD-DI-002` | Gateway segmentation, NAD collision and starvation tests | `UC-WIP-06` |
| `REQ-WIP-DI-003` | SWE.3 | DTCs shall store supply voltage, motor current, Hall speed, park switch state, rain intensity, temperature and SecOC/E2E counters; `0x31` RoutineControl shall cover park learn and stall self-test with checksummed NVM result *(DTC hex codes illustrative)* [Ref 7]. | Traceable diagnosis of visibility faults and nuisance stalls. | QM / P2 | `REQ-BODY-WIP-006`, `REQ-BODY-WIP-010` | Fault injection plus `0x19` snapshot readback | `UC-WIP-02`, `UC-WIP-05` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-WIP-CF-001` | SYS.1 | Authenticated NVM variant coding shall select `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` and gate absent rear wiper, RLS, winter park and headlamp-washer channels at a configuration gate; invalid CRC defaults to manual-only front wiping with AUTO inhibited. | One binary across variants with deterministic safe fallback. | QM / P1 | `REQ-BD-CF-001`, `REQ-BODY-WIP-002` | Variant matrix test and NVM CRC corruption test | `UC-WIP-01`, `UC-WIP-02` |
| `REQ-WIP-CF-002` | SWE.2 | LDF, NAD table, schedule slots, rain-to-dwell map, park positions and stall current threshold shall be generated from the canonical D4 topology with CRC-protected calibration sets [Ref 5, Ref 7]. | Avoid frame collision and calibration drift. | ASIL A *(canonical provisional)* / QM | `REQ-BD-CF-002`, `REQ-BODY-WIP-006` | LDF static audit and rain-dwell sweep | `UC-WIP-02`, `UC-WIP-06` |
| `REQ-WIP-CF-003` | SWE.3 | Market coding shall select EU Regulation 2021/535 versus FMVSS/UNECE wash-wipe and headlamp-cleaner policy by data; `VAR-CVAN-001` shall select ISO 16750-2 code E limits [Ref 2, Ref 3, Ref 11]. | Regulatory compliance by configuration. | QM / P1 | `REQ-BD-CF-003`, `REQ-BODY-WIP-007` | Market-coding regression and 24 V bench test | `UC-WIP-04` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-WIP-IF-001` | SYS.2 | CAN FD I-PDUs shall use ISO 11898-1/-2 frames, little-endian byte order unless a service contract states otherwise, `E2EXf` via RTE and SecOC MAC + freshness on wiper/washer commands [Ref 6]. | Interoperable, tamper-evident zone communication. | ASIL A *(canonical provisional)* / QM | `REQ-BD-IF-001`, `REQ-BODY-WIP-010` | Bus trace with CRC/counter/MAC fault injection | `UC-WIP-01`, `UC-WIP-04` |
| `REQ-WIP-IF-002` | SWE.2 | LIN 2.2A signal frames shall carry 1–8 data bytes with PID parity, enhanced checksum for 2.x responders, classic checksum for `0x3C`/`0x3D`, and a payload counter on `RainIntensity` and `WiperCmd` frames *(illustrative)* [Ref 5, Ref 7]. | Detect corrupted or stale rain and motor-status data. | ASIL A *(canonical provisional)* / QM | `REQ-BD-IF-003`, `REQ-BODY-WIP-006` | LIN conformance and checksum/counter fault injection | `UC-WIP-02`, `UC-WIP-06` |
| `REQ-WIP-IF-003` | SWE.1 | `WiperCmd`, `RainIntensity`, `ParkSwitch` and `WasherPumpCmd` over SOME/IP/SD or CAN FD shall carry a sequence counter; timeout *(illustrative 500 ms LIN wiper node, 60 ms or 1 s LIN RLS per coded profile in [ECU-BD-RLS](./ecu-bd-rls.md), 300 ms CAN FD; SD TTL 3 s assumption)* shall force safe state [Ref 6]. | Safe degradation on service loss. | ASIL A *(canonical provisional)* / QM | `REQ-BD-IF-002`, `REQ-BD-IF-004`, `REQ-BODY-WIP-006` | Network fault injection and E2E status check | `UC-WIP-02`, `UC-WIP-05` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-WIP-EN-001` | HWE | Hardware shall meet ISO 16750-2:2023 code A 6–16 V DC, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage and load-dump class A or B per vehicle architecture; 24 V variant uses code E 10–32 V [Ref 11]. | Electrical stress survival without unsafe motor run. | ASIL A *(canonical provisional)* / QM | `REQ-BD-EN-001`, `REQ-BODY-WIP-004` | ISO 16750-2 lab qualification and functional status check | `UC-WIP-04`, `UC-WIP-05` |
| `REQ-WIP-EN-002` | HWE | Qualification shall apply OEM-derived LV 124 E-01..E-23 (E-17 short circuit, E-19 closed-circuit current, E-22 overcurrent) [Ref 12]; EMC shall be qualified separately under CISPR 25, ISO 11452 and UN R10 because ISO 16750-2 excludes EMC [Ref 11]. | Correct split of electrical and EMC test scopes. | QM / P1 | `REQ-BD-EN-002` | LV 124 and EMC test reports | `UC-WIP-05` |
| `REQ-WIP-EN-003` | HWE | Motor, linkage and H-bridge shall withstand 15 s stall and 120 s dry wiping at −18 °C, compensate PWM duty over 9–16 V, and apply I2t thermal derate and cooldown *(150 °C shutdown illustrative)* [Ref 2, Ref 4]. | Preserve wiping in winter and protect against thermal overload. | ASIL A *(canonical provisional)* / QM | `REQ-BODY-WIP-005`, `REQ-BD-EN-003` | Cold chamber, locked-rotor bench and voltage sweep | `UC-WIP-01`, `UC-WIP-05` |

---

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Level chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

| Level | Development artifact / ID | Statement | Paired test artifact | Test objective | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-WIP-001` | Wiper/washer domain intent: manual, intermittent, AUTO, wash-wipe, park/winter/service, stall and washer/headlamp-cleaner interlock across `VAR-*` | `ATP-WIP-001` (Acceptance Test Plan) | Vehicle-level EU 2021/535 and UNECE R45 type-approval acceptance | `REQ-WIP-FN-001`..`003`, `REQ-BODY-WIP-001` | **Status**: Approved |
| `SYS.1` | `SYS1-WIP-001` | Vehicle functional and safety goals: 98 % / 80 % vision coverage, 10–55 / ≥45 cycles/min, ≤100 N notch not applicable, 15 s stall and −18 °C dry wipe, forward visibility [Ref 2] | `ATP-WIP-002` (Vehicle Acceptance) | HARA/SOTIF review, windscreen field and sweep-frequency witness, snow-block test | `REQ-WIP-SF-001`, `REQ-BODY-WIP-001`, `REQ-BODY-WIP-005` | **Status**: Approved |
| `SYS.2` | `SYS2-WIP-001` | Allocation to `ZCU-FL`, LIN RLS and wiper mechatronic node, TSRs, stall cut-off ≤1 s *(illustrative)*, SecOC/E2EXf, G2 + G1 + G5 gates | `STP-WIP-001` (System Test Plan) | HIL RLS timeout, park fault, crank dip, stall and UDSonLIN gateway | `REQ-WIP-PT-001`, `REQ-WIP-SF-002`, `REQ-WIP-IF-001` | **Status**: Approved |
| `HAZ` | `HAZ-WIP-001` | HARA / FTA / FMEA + ISO 21448:2022 SOTIF for loss of visibility, unintended motion, stall blindness and rain-sensor fouling | `ATP-WIP-003` (Safety/SOTIF Acceptance) | Confirm canonical ASIL A vs catalogue ASIL-B, DFA and FFI evidence | `REQ-WIP-SF-001`..`003`, `HAZ-BD-001` | **Status**: Approved |
| `HWE` | `HWE-WIP-001` | H-bridge/relay, shunt current sense, Hall/park acquisition, washer pump HSD, SBC watchdog, ISO 16750-2 / LV 124 | `STP-WIP-002` (Hardware Integration Test) | Bench locked-rotor, −18 °C dry wipe, E-19/E-22, thermal derate | `REQ-WIP-EN-001`..`003`, `REQ-BODY-WIP-005` | **Status**: Approved |
| `SWE.1` | `SWE1-WIP-001` | Software safety/security requirements: dual-inverted H-bridge enable, E2E/SecOC rejection, stall cut-off, park plausibility, RLS fallback, Dem reporting | `ITP-WIP-001` (Software Integration Test Plan) | SiL/vECU E2E, SecOC, stall/fallback and diagnostic negative tests | `REQ-WIP-SF-003`, `REQ-WIP-SE-001`..`003` | **Status**: Approved |
| `SWE.2` | `SWE2-WIP-001` | AUTOSAR CP R24-11 SWC partitioning, RTE/VFB ports, 2/10/20 ms runnable scheduling, BSW `Com`/`PduR`/`SecOC`/`E2EXf`/`Dcm`/`Dem`/`NvM`/`LinSM` mapping [Ref 6] | `ITP-WIP-002` (Component Integration Test) | SWC-to-SWC and SWC-to-BSW integration on target/vECU | `REQ-WIP-PT-002`, `REQ-WIP-DI-002`, `REQ-WIP-CF-002` | **Status**: Approved |
| `SWE.3` | `SWE3-WIP-001` | Module/detailed design: per-SWC state machines, rain-to-dwell map, park/stall plausibility, bounded loops, error return codes | `UTP-WIP-001` (Unit Test Plan) | Unit boundary, fault injection, state coverage, WCET | `REQ-WIP-DI-003`, `REQ-WIP-CF-003`, `REQ-WIP-IF-002` | **Status**: Approved |
| `SWE.4` | `SWE4-WIP-001` | Code-level constructs: static allocation, bounded loops, MISRA C:2025 / CERT C guards, dual-inverted safety word, explicit init, Dem call | `UTP-WIP-002` (Unit Verification Report) | Static analysis, MC/DC where applicable, object-code and compiler check | `REQ-WIP-SF-002`, `REQ-WIP-SE-002` | **Status**: Approved |

### 4.2 Spec Kit + v-model artifact gate map

| Spec Kit + v-model ID | Artifact | Gate relation | Paired verification | Status |
|---|---|---|---|---|
| `REQ-WIP-001`..`024` | Requirement set (Section 3, 8 groups) | Drives `ATP-WIP-001`/`002`, `HAZ-WIP-001` | `ATP` acceptance | **Status**: Approved |
| `SYS-WIP-001`, `STP-WIP-001`/`002` | System architectural design + system/HW test specs | Realises `SYS.1`/`SYS.2`/`HWE` | `STP` system integration | **Status**: Approved |
| `HAZ-WIP-001` | HARA / FTA / SOTIF for visibility, park and stall | Feeds `SYS1-WIP-001` Safety Goal and `SYS2-WIP-001` TSR | ISO 26262 / ISO 21448 review | **Status**: Approved |
| `ARCH-WIP-001`, `ITP-WIP-001`/`002` | Software architectural design + integration test specs | Implements `SWE.1`/`SWE.2` | `ITP` integration | **Status**: Approved |
| `MOD-WIP-001`, `UTP-WIP-001`/`002` | Module design + unit test specs | Implements `SWE.3`/`SWE.4` | `UTP` unit verification | **Status**: Approved |
| `TRACE-WIP-001` | Bidirectional traceability matrix | `DOM` <-> `SYS.1` <-> `SYS.2` <-> `HAZ` <-> `HWE` <-> `SWE.1` <-> `SWE.2` <-> `SWE.3` <-> `SWE.4` | Coverage check at every gate | **Status**: Approved |

**Implements**: `REQ-WIP-FN-001` → `SYS2-WIP-001` → `SWC-WIPER-SPEED` → `UTP-WIP-001`, verified by `ATP-WIP-002` sweep-frequency witness. **Implements**: `REQ-WIP-DI-002` → `SWC-WIPER-DIAG` → `ITP-WIP-002` UDSonLIN test.

### 4.3 Diagram — global operating-mode state machine

```mermaid
stateDiagram-v2
  state "SLEEP" as SLEEP
  state "WAKE_QUALIFY" as WAKE_QUALIFY
  state "PARKED" as PARKED
  state "LOW_HIGH" as LOW_HIGH
  state "INTERMITTENT_AUTO" as INTERMITTENT_AUTO
  state "WASH_WIPE" as WASH_WIPE
  state "PARKING" as PARKING
  state "SERVICE_POSITION" as SERVICE_POSITION
  state "STALL_FAULT" as STALL_FAULT
  state "DIAG_OVERRIDE" as DIAG_OVERRIDE
  [*] --> SLEEP
  SLEEP --> WAKE_QUALIFY: "Stalk LIN pulse or CAN wake"
  WAKE_QUALIFY --> PARKED: "Park plausibility valid"
  WAKE_QUALIFY --> STALL_FAULT: "Park switch contradiction or supply invalid"
  PARKED --> LOW_HIGH: "Manual LOW or HIGH and E2E OK"
  PARKED --> INTERMITTENT_AUTO: "AUTO with valid RLS or fixed fallback"
  LOW_HIGH --> PARKING: "Stalk OFF"
  INTERMITTENT_AUTO --> PARKING: "Stalk OFF"
  WASH_WIPE --> PARKING: "Wash cycles complete"
  PARKING --> PARKED: "Park switch and Hall confirm target"
  PARKING --> STALL_FAULT: "Park timeout or stall"
  LOW_HIGH --> STALL_FAULT: "Current high and Hall low"
  INTERMITTENT_AUTO --> STALL_FAULT: "Current high and Hall low"
  LOW_HIGH --> WASH_WIPE: "Washer request and supply valid"
  PARKED --> SERVICE_POSITION: "Ignition OFF stalk sequence"
  SERVICE_POSITION --> PARKING: "Ignition ON or wiper input"
  PARKED --> DIAG_OVERRIDE: "0x27 or 0x29 session and standstill"
  DIAG_OVERRIDE --> PARKING: "Session end or timeout"
  PARKED --> SLEEP: "No requests and LIN go-to-sleep"
```

Traces: `REQ-BODY-WIP-001`, `REQ-BODY-WIP-003`, `REQ-BODY-WIP-005`, `REQ-BODY-WIP-008`.

### 4.4 Diagram — global RLS loss, stall and diagnostic interaction

```mermaid
sequenceDiagram
  participant "ECU-BD-RLS" as RLS
  participant "SWC-WIPER-SPEED" as SPD
  participant "SWC-WIPER-STALL" as STL
  participant "SWC-WIPER-PARK" as PRK
  participant "H-bridge and Motor" as HW
  participant "SWC-WIPER-DIAG" as DIAG
  participant "Dem and Dcm" as DEM
  RLS->>SPD: "LIN RainIntensity frame with counter"
  SPD->>PRK: "WiperMode AUTO dwell target"
  PRK->>HW: "Dual-inverted enable and direction"
  HW-->>STL: "Current and Hall speed"
  HW-->>PRK: "Park switch and Hall angle"
  HW-->>STL: "Current above stall limit with no Hall edges"
  STL->>HW: "Hardware cut-off and reverse retry"
  STL->>DEM: "Dem_SetEventStatus stall with voltage current snapshot"
  RLS--xSPD: "LIN supervision timeout 60 ms or 1 s per coded profile"
  SPD->>SPD: "Fall back to fixed intermittent AUTO"
  DIAG->>DEM: "UDS 0x19 DTC read and 0x14 clear"
```

Traces: `REQ-BODY-WIP-005`, `REQ-BODY-WIP-006`, `REQ-BODY-WIP-010`.

---

## 5. Per-SWC Design (4 SWCs)

### 5.0 SWC partition and canonical mapping

| Detailed SWC in this dossier | D4 domain SWC baseline | Primary ASIL *(illustrative)* | Core responsibility |
|---|---|---|---|
| `SWC-WIPER-SPEED` | `SWC-BD-WIPER-SPEED` | ASIL A *(canonical provisional)* / catalogue ASIL-B | Stalk/Rain AUTO speed mapping, intermittent dwell, wash-wipe and headlamp-cleaner interlock |
| `SWC-WIPER-PARK` | `SWC-BD-WIPER-PARK` | ASIL A *(canonical provisional)* / catalogue ASIL-B | Park/winter/service target control, dual position feedback plausibility, motor de-energise |
| `SWC-WIPER-STALL` | `SWC-BD-WIPER-STALL` | ASIL A *(canonical provisional)* / catalogue ASIL-B | Stall/block detection, current cut-off, reverse retry, I2t thermal protection |
| `SWC-WIPER-DIAG` | `SWC-BD-DIAG` | QM / security-critical | UDS/Dem/Dcm, UDSonLIN to RLS and wiper node, SecOC/E2E status aggregation |

---

### 5.1 `SWC-WIPER-SPEED` — Speed, Rain-AUTO and Wash-Wipe Arbitration

**Responsibility.** Map validated stalk positions and RLS rain intensity to regulatory sweep frequencies and intermittent dwell, coordinate wash-wipe cycles and headlamp-cleaner interlock [Ref 2, Ref 3].

#### 5.1.1 Block architecture

```mermaid
flowchart LR
  STALK["Debounced stalk OFF INT LOW HIGH MIST"] --> VAL["SecOC and E2EXf validation"]
  RLS["LIN RainIntensity and AmbientLux"] --> PLAUS["Rain plausibility and timeout monitor"]
  VAL --> ARB["Mode and dwell arbiter"]
  PLAUS --> ARB
  NVM["Sensitivity and dwell calibration"] --> ARB
  PWR["PowerModeState and SupplyVoltage"] --> ARB
  ARB --> CMD["WiperModeCmd and speed target"]
  ARB --> WASH["Washer pump and headlamp cleaner interlock"]
  LAMP["ECU-BD-LCM headlamp ON"] --> WASH
  CMD --> PRK["To SWC-WIPER-PARK"]
  CMD --> STL["To SWC-WIPER-STALL"]
  ARB --> FAULT["RLS fallback fixed intermittent and Dem"]
  FAULT --> DIAG["To SWC-WIPER-DIAG"]
```

Traces: `REQ-BODY-WIP-001`, `REQ-BODY-WIP-002`, `REQ-BODY-WIP-004`, `REQ-BODY-WIP-007`.

#### 5.1.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["10 ms runnable entry"] --> SUP["Power mode valid and supply in 9 to 16 V"]
  SUP -->|"No"| SAFE["Inhibit AUTO and wash, command park, Dem event"]
  SUP -->|"Yes"| E2E["CAN FD SecOC MAC and E2E OK"]
  E2E -->|"No"| SAFE
  E2E -->|"Yes"| MODE["Stalk MANUAL or AUTO"]
  MODE -->|"Manual"| SPEED["Map LOW 10 to 55 or HIGH at least 45 cycles per min"]
  MODE -->|"AUTO"| RLS["RLS frame valid and plausible"]
  RLS -->|"No"| FALL["Fixed-interval intermittent and degraded indication"]
  RLS -->|"Yes"| DWELL["Map rain intensity and sensitivity to dwell"]
  SPEED --> WASH["Washer request active"]
  DWELL --> WASH
  FALL --> WASH
  WASH -->|"Yes"| PUMP["Pump within voltage range, wash-wipe, headlamp interlock"]
  WASH -->|"No"| PUBLISH["Publish WiperModeCmd and status"]
  PUMP --> PUBLISH
```

Traces: `REQ-BODY-WIP-001`, `REQ-BODY-WIP-002`, `REQ-BODY-WIP-004`; sweep frequencies normative [Ref 2], supply window *(illustrative)*.

#### 5.1.3 Interaction sequence (AUTO fading to fixed intermittent)

```mermaid
sequenceDiagram
  participant "ECU-BD-RLS" as RLS
  participant "SWC-WIPER-SPEED" as SPD
  participant "SWC-WIPER-PARK" as PRK
  participant "SWC-WIPER-DIAG" as DIAG
  participant "Dem" as DEM
  RLS->>SPD: "RainIntensity 7 with counter"
  SPD->>PRK: "AUTO intermittent dwell 2 s assumption"
  RLS--xSPD: "LIN timeout 60 ms or 1 s per coded profile"
  SPD->>SPD: "Qualify timeout and switch to fixed intermittent"
  SPD->>PRK: "Fixed dwell 4 s assumption, manual LOW or HIGH retained"
  SPD->>DIAG: "RLS degraded status"
  DIAG->>DEM: "Dem_SetEventStatus RLS LIN timeout with snapshot"
```

Traces: `REQ-BODY-WIP-002`, `REQ-BODY-WIP-006`, `SCN-BODY-WIP-003`.

#### 5.1.4 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | Stalk switch matrix, `RainIntensity`, `AmbientLux`, `PowerModeState`, `ShedCommand`, headlamp ON status, NVM sensitivity and dwell table, SecOC/E2E status. |
| **Outputs** | `WiperModeCmd`, `DwellTime`, `WasherPumpCmd`, `HeadlampCleanerReq`, `AutoDegraded`, Dem events. |
| **Scheduling** | 10 ms cyclic runnable; immediate wash-wipe sequence step table *(illustrative)*; WCET <= 30 % of period *(illustrative)*. |
| **Calibration** | Low 10–55 cycles/min, High ≥45 with ≥15 separation [Ref 2], intermittent dwell map, RLS timeout 60 ms or 1 s *(profile-dependent per [ECU-BD-RLS](./ecu-bd-rls.md))*, wash-wipe final wipe count, headlamp cleaner ≥1 period / ≥70 % efficiency [Ref 3]. |
| **Failure modes / DTC / UDS** | RLS LIN timeout `B2214-01` *(illustrative)*; stalk switch plausibility `B2214-02` *(illustrative)*; washer pump open/short `B2214-03` *(illustrative)*; low fluid `B2214-04` *(illustrative)*; `0x19`, `0x22`, `0x2F` under `0x27`/`0x29` [Ref 7]. |

---

### 5.2 `SWC-WIPER-PARK` — Park, Winter and Service Position Control

**Responsibility.** Drive the wiper to the designated park, raised winter park or raised service target using park switch and Hall/angle feedback, verify within timeout, and de-energise the motor [Ref 2, Ref 3].

#### 5.2.1 Block architecture

```mermaid
flowchart LR
  CMD["WiperModeCmd and park request"] --> ARB["Target selector normal winter service"]
  POS["Park switch and Hall angle"] --> PL["Dual feedback plausibility"]
  NVM["Learned park and soft-stop targets"] --> ARB
  ARB --> CTRL["Position controller and direction"]
  PL --> CTRL
  CTRL --> DRV["H-bridge enable and PWM"]
  DRV --> MOT["Wiper motor and linkage"]
  PL --> FAULT["Park timeout and contradiction detector"]
  FAULT --> DEM["Dem and safe motor-off"]
  FAULT --> CTRL
```

Traces: `REQ-BODY-WIP-003`, `REQ-BODY-WIP-008`, `REQ-BODY-WIP-005`.

#### 5.2.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["Park runnable entry"] --> PL["Park switch and Hall angle plausible"]
  PL -->|"No"| SAFE["De-energise motor, inhibit auto, Dem position fault"]
  PL -->|"Yes"| TARGET["Target normal winter or service valid"]
  TARGET -->|"No"| SAFE
  TARGET -->|"Yes"| AT["Current position equals target"]
  AT -->|"Yes"| OFF["Motor OFF and publish Parked"]
  AT -->|"No"| TIMEOUT["Park travel time below calibrated timeout"]
  TIMEOUT -->|"No"| SAFE
  TIMEOUT -->|"Yes"| DRIVE["Drive toward target with dual-inverted enable"]
  DRIVE --> CHECK["Re-read position and current"]
  CHECK --> PUBLISH["Publish WiperPosition and ParkState"]
```

Traces: `REQ-BODY-WIP-003`, `REQ-BODY-WIP-008`; park timeout *(illustrative 5 s)*.

#### 5.2.3 Interaction sequence (park failure and safe motor-off)

```mermaid
sequenceDiagram
  participant "SWC-WIPER-SPEED" as SPD
  participant "SWC-WIPER-PARK" as PRK
  participant "Park Switch and Hall" as HW
  participant "SWC-WIPER-DIAG" as DIAG
  participant "Dem" as DEM
  SPD->>PRK: "WiperMode OFF with park request"
  PRK->>HW: "Drive toward park target"
  HW-->>PRK: "Hall no progress and park switch stuck open"
  PRK->>HW: "De-energise H-bridge and release torque"
  PRK->>DIAG: "Park timeout and plausibility fault"
  DIAG->>DEM: "Dem_SetEventStatus with position and voltage snapshot"
  PRK-->>SPD: "ParkState NOT_PARKED, AUTO inhibited"
```

Traces: `REQ-BODY-WIP-003`, `REQ-BODY-WIP-005`, `SCN-BODY-WIP-004`.

#### 5.2.4 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `WiperModeCmd`, park switch, Hall/angle pulses, NVM learned park/soft-stop targets, service-position sequence flag, vehicle speed. |
| **Outputs** | `ParkState`, `WiperPosition`, H-bridge direction/enable, Dem events. |
| **Scheduling** | 10 ms cyclic position controller with 2 ms motor feedback sampling *(illustrative)*; WCET <= 30 % of period *(illustrative)*. |
| **Calibration** | Normal/winter/service park targets, park timeout *(illustrative 5 s)*, service-sequence window *(illustrative ignition OFF then MIST within 20 s held >2 s)*, service exit speed limit *(illustrative 5 km/h)* [Ref 3]. |
| **Failure modes / DTC / UDS** | Park timeout `B2214-05` *(illustrative)*; park switch/Hall contradiction `B2214-06` *(illustrative)*; service abort `B2214-07` *(illustrative)*; `0x19`, `0x31` park learn routine [Ref 7]. |

---

### 5.3 `SWC-WIPER-STALL` — Stall, Block and Thermal Protection

**Responsibility.** Detect stalled or blocked wipers from motor current and Hall/angle speed, cut current before thermal overload, attempt a calibrated reverse retry, and enforce 15 s stall withstand and I2t thermal protection [Ref 2, Ref 4].

#### 5.3.1 Block architecture

```mermaid
flowchart LR
  CMD["H-bridge drive request"] --> GATE["Dual-inverted enable gate"]
  CUR["Shunt motor current"] --> DET["Stall classifier current high and speed low"]
  HALL["Hall edges and angle speed"] --> DET
  TEMP["Temperature and I2t model"] --> TH["Thermal derate and shutdown"]
  DET -->|"Block"| CUT["Hardware current cut-off"]
  TH -->|"Overheat"| CUT
  CUT --> GATE
  DET --> RETRY["Reverse retry counter and latch"]
  RETRY --> GATE
  CUT --> DEM["Dem event with current Hall and voltage snapshot"]
  GATE --> MOT["Wiper motor and linkage"]
```

Traces: `REQ-BODY-WIP-005`, `REQ-WIP-SF-002`, `REQ-WIP-EN-003`.

#### 5.3.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["2 ms stall runnable"] --> SUP["Supply within validated 9 to 16 V"]
  SUP -->|"No"| SAFE["Hardware cut-off, latch supply DTC, inhibit AUTO"]
  SUP -->|"Yes"| CUR["Current above stall threshold"]
  CUR -->|"No"| TH["I2t below thermal shutdown"]
  CUR -->|"Yes"| HALL["Hall speed below minimum or no edges"]
  HALL -->|"No"| TH
  HALL -->|"Yes"| CUT["Cut motor current within 1 s assumption"]
  CUT --> RETRY["Reverse retry attempts remaining"]
  RETRY -->|"Yes"| REV["Reverse sweep and re-arm detection"]
  RETRY -->|"No"| LATCH["Latch block fault, inhibit AUTO and wash, keep manual if valid"]
  TH -->|"No"| DERATE["Thermal derate or shutdown and cooldown"]
  TH -->|"Yes"| DRIVE["Allow dual-inverted H-bridge drive"]
  LATCH --> DEM["Dem event and snapshot"]
  DERATE --> DEM
```

Traces: `REQ-BODY-WIP-005`, `REQ-BODY-WIP-007`; 15 s stall normative [Ref 2], cut-off timing *(illustrative)*.

#### 5.3.3 Interaction sequence (ice-block stall and recovery)

```mermaid
sequenceDiagram
  participant "SWC-WIPER-SPEED" as SPD
  participant "SWC-WIPER-STALL" as STL
  participant "Current Hall and Thermal HW" as HW
  participant "SWC-WIPER-DIAG" as DIAG
  participant "Dem" as DEM
  SPD->>STL: "LOW wipe request with dual-inverted enable"
  STL->>HW: "H-bridge drive and soft start"
  HW-->>STL: "Current high and Hall edges absent"
  STL->>HW: "Hardware current cut-off within 1 s assumption"
  STL->>HW: "Reverse retry sweep once"
  HW-->>STL: "Block persists"
  STL->>HW: "Latch motor off and release torque"
  STL->>DIAG: "Stall fault with current Hall voltage and temperature"
  DIAG->>DEM: "Dem_SetEventStatus and UDS 0x19 readback"
  STL-->>SPD: "AUTO and wash inhibited until new driver request"
```

Traces: `REQ-BODY-WIP-005`, `REQ-BODY-WIP-007`, `SCN-BODY-WIP-004`.

#### 5.3.4 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `WiperModeCmd`, shunt motor current, Hall edges/angle speed, temperature, I2t state, supply voltage, park switch. |
| **Outputs** | `StallFault`, `ThermalState`, hardware cut-off command, reverse-retry direction, dual-inverted enable word, Dem events. |
| **Scheduling** | 2 ms cyclic runnable in ASIL A *(canonical provisional)* partition; hardware comparator cut-off independent of MCU software; WCET <= 30 % of period *(illustrative)*. |
| **Calibration** | Stall current threshold, Hall minimum speed, detection window *(illustrative 1 s)*, reverse retry count *(illustrative 1)*, 15 s stall withstand and 120 s dry wipe at −18 °C [Ref 2], I2t thermal shutdown *(150 °C illustrative)* and cooldown. |
| **Failure modes / DTC / UDS** | Stall/block `B2214-08` *(illustrative)*; motor open/short `B2214-09` *(illustrative)*; thermal cut-back `B2214-10` *(illustrative)*; `0x19`, `0x14`, `0x31` stall self-test [Ref 7]. |

---

### 5.4 `SWC-WIPER-DIAG` — UDSonLIN Gateway and Diagnostics

**Responsibility.** Supervise LIN RLS and wiper motor nodes, gateway DoIP/CAN FD UDS to LIN nodes via `0x3C`/`0x3D`, enforce `0x27` SecurityAccess / `0x29` Authentication on diagnostic motion, and store Dem evidence [Ref 7].

#### 5.4.1 Block architecture

```mermaid
flowchart LR
  TEST["Authorised tester via DoIP or CAN FD"] --> DCM["Dcm UDS L5 to L7"]
  DCM --> SEC["0x27 SecurityAccess or 0x29 Authentication"]
  SEC --> GW["UDSonLIN 0x3C and 0x3D gateway"]
  GW --> LIN["LIN commander schedule and NAD table"]
  LIN --> RLS["ECU-BD-RLS LIN sensor"]
  LIN --> MOTOR["LIN wiper motor control node"]
  LIN --> SUP["Schedule starvation and NAD watchdog"]
  SUP --> DEM["Dem DTC and snapshot"]
  DCM --> DEM
  DEM --> LOG["Security event forwarding"]
```

Traces: `REQ-WIP-DI-001`..`003`, `REQ-WIP-SE-002`.

#### 5.4.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["20 ms supervision entry"] --> SESS["Diagnostic session and 0x3E alive"]
  SESS -->|"Yes"| AUTH["0x27 or 0x29 level sufficient"]
  AUTH -->|"No"| DENY["NRC 0x33 or 0x34, log event, no motor motion"]
  AUTH -->|"Yes"| STAND["Standstill below 5 km/h and 30 s cap"]
  STAND -->|"No"| DENY
  STAND -->|"Yes"| NAD["Target NAD unique in LDF"]
  NAD -->|"No"| FAULT["Reject request, latch NAD DTC, hold safe state"]
  NAD -->|"Yes"| SEG["Segment 0x3C and await 0x3D within P2"]
  SEG --> RESP["Positive response and Dem update"]
  SESS -->|"No"| WATCH["RLS and wiper LIN schedule healthy"]
  WATCH -->|"No"| FAULT
  WATCH -->|"Yes"| RESP
```

Traces: `REQ-WIP-DI-002`, `REQ-WIP-SE-002`, `REQ-BODY-WIP-010`.

#### 5.4.3 Interaction sequence (protected diagnostic park test)

```mermaid
sequenceDiagram
  participant "Authorised Tester" as TST
  participant "Dcm and Dem" as DCM
  participant "SWC-WIPER-DIAG" as DIAG
  participant "LIN Wiper Node" as MOT
  TST->>DCM: "UDS 0x27 SecurityAccess seed and key"
  DCM->>DIAG: "Security level unlocked and standstill OK"
  DIAG->>MOT: "0x3C InputOutputControl park test with NAD and 30 s cap"
  MOT-->>DIAG: "0x3D positive response with position"
  DIAG->>DCM: "Aggregated diagnostic result and Dem log"
  DCM-->>TST: "Positive response"
  DIAG->>MOT: "Return control to normal on session timeout"
```

Traces: `REQ-BODY-WIP-010`, `REQ-WIP-DI-001`, `REQ-WIP-DI-002`; `0x27` SecurityAccess distinct from `0x29` Authentication [Ref 7].

#### 5.4.4 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | UDS requests via DoIP/CAN FD, `0x3D` LIN responses, RLS/wiper status frames, SecOC/E2E status, Dem event inputs from `SWC-WIPER-*`. |
| **Outputs** | `0x3C` LIN diagnostic frames and go-to-sleep, UDS responses, Dem events/snapshots, security events. |
| **Scheduling** | 20 ms cyclic supervision; `CanTp`/`LinTp` segmentation and 150 ms/500 ms/1 s LIN timeouts *(illustrative)*; Dcm P2Server 50 ms / P2* 5000 ms / S3Server 5000 ms *(illustrative)* [Ref 7]. |
| **Calibration** | NAD table (`0x01`–`0x7D` physical, `0x7E` functional single-frame, `0x7F` broadcast, `0x00` go-to-sleep), starvation timeout, healing cycles *(illustrative 40)*, diagnostic motion cap *(illustrative 30 s and 5 km/h)* [Ref 5, Ref 7]. |
| **Failure modes / DTC / UDS** | RLS LIN timeout `B2214-01` *(illustrative)*; wiper node timeout `U0140` *(illustrative)*; NAD collision `B2214-11` *(illustrative)*; unauthenticated override `U0100` *(illustrative)*; `0x19`, `0x22`, `0x2E`, `0x2F`, `0x31`, `0x14` [Ref 7]. |

---

### 5.5 SWE.4 code-level design guard (illustrative C pattern)

```c
#include <stdint.h>
/* MISRA C:2025 / CERT C: static storage, bounded loops, explicit init */
#define WIP_ENABLE_OK        UINT16_C(0xA55Cu)
#define WIP_ENABLE_INVERSE   UINT16_C(0x5AA3u)

typedef struct {
    uint16_t ok;
    uint16_t inverse;
    uint8_t  e2e_state;
    uint8_t  secoc_state;
    uint8_t  hall_valid;
    uint8_t  park_plausible;
} Wip_SafetyEnableType;

static Wip_SafetyEnableType g_wip_enable = {
    WIP_ENABLE_OK, WIP_ENABLE_INVERSE, 0u, 0u, 0u, 0u
};

uint8_t Wip_IsSafeEnableValid(const Wip_SafetyEnableType *p)
{
    uint8_t ret = 0u;
    if ((p != NULL) && (p->ok == WIP_ENABLE_OK) &&
        (p->inverse == WIP_ENABLE_INVERSE) &&
        (p->e2e_state == 0u) && (p->secoc_state == 0u) &&
        (p->hall_valid == 1u) && (p->park_plausible == 1u)) {
        ret = 1u;
    }
    return ret;
}
/* On any failed E2E/SecOC check or Hall/park plausibility fault:
   never assert the dual-inverted H-bridge enable, command park/safe-off,
   call Dem_SetEventStatus, and inhibit AUTO and wash. */
```

Traces: `REQ-WIP-SF-002`, `REQ-WIP-SF-003`, `REQ-WIP-SE-001`; pattern aligned with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §7.

---

## 6. Failure Mode, DTC/UDS and Diagnostics Summary

| Failure mode | Detection mechanism | Safe state | DTC *(illustrative)* | UDS service | Trace |
|---|---|---|---|---|---|
| RLS LIN timeout or implausible rain | Commander schedule and plausibility monitor | Fixed-interval intermittent AUTO, manual Low/High retained | `B2214-01` | `0x19`, UDSonLIN `0x3C`/`0x3D` | `REQ-BODY-WIP-006` |
| Park switch stuck / Hall contradiction | Dual position feedback plausibility and park timeout | Motor off, AUTO inhibited | `B2214-05`, `B2214-06` | `0x19`, `0x31` park learn | `REQ-BODY-WIP-003` |
| Stall / blocked blades | Current high with Hall speed low and thermal model | Hardware cut-off, reverse retry once, latch fault | `B2214-08`, `B2214-09` | `0x19`, `0x14` | `REQ-BODY-WIP-005` |
| Thermal overload | I2t model and junction sensor | Derate then shutdown, cooldown before retry | `B2214-10` | `0x22` temperature DID | `REQ-WIP-EN-003` |
| Washer pump open/short or low fluid | HSD current feedback and level switch debounce | Inhibit pump, wiper remains available | `B2214-03`, `B2214-04` | `0x19`, `0x22` | `REQ-BODY-WIP-009` |
| SecOC replay / E2E mismatch | Freshness counter + MAC / RTE E2EXf | Reject PDU, hold last safe state | `U0100` | `0x19`, `0x27` gate for writes | `REQ-WIP-SE-001` |
| LIN NAD collision / schedule starvation | Commander watchdog | `LIMP_WIP`, motor off, Dem stored | `B2214-11`, `U0140` | UDSonLIN `0x3C`/`0x3D`, `0x19` | `REQ-WIP-DI-002` |

---

## Reality Cross-Check

- **Sensor is LIN slave; safety decision is in the wiper path (G-07).** Production rain/light sensors are compact optoelectronic LIN modules behind the rear-view mirror, while the BCM/ZCU or wiper controller makes the wipe decision; a LIN wiper motor control ECU with park switch, Hall/current and stall protection may persist [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1.2. Rating `ECU-BD-RLS` ASIL-B as if the sensor owned the safety decision is incorrect; safety integrity belongs to the decision/actuation path with sensor-plausibility monitoring.
- **ASIL provisionality (G-03).** Catalogue ASIL-B is *(illustrative)* while canonical `REQ-BODY-WIP-001`/`002`/`003`/`005` carry provisional ASIL A; UN / EU wash-wipe clauses are performance regulations, not ASIL assignments [Ref 2, Ref 8, Ref 9].
- **Normative EU wash/wipe envelope.** Commission Implementing Regulation (EU) 2021/535 Annex IV sets ≥98 % vision area A and ≥80 % area B coverage, Low 10–55 cycles/min, High ≥45 cycles/min with ≥15 cycles/min separation, park position, 15 s stall withstand, 120 s dry wiping at −18 °C, washer fluid clearing ≥60 % of area A, reservoir ≥1.0 L [Ref 2]; UNECE R45 Rev.2 sets headlamp cleaner ≥1 cleaning period and ≥70 % efficiency [Ref 3].
- **SOTIF and stall blindness.** ISO 21448:2022 covers intended-functionality hazards such as optical rain-sensor fouling or a stall detector that cannot distinguish snow load from normal load; these are not random-hardware-fault ASIL topics alone [Ref 9].
- **AUTOSAR mechanism precision and UDS correction.** E2EXf is RTE-invoked and its return code must be evaluated by the SWC; SecOC integrates at PduR with CSM/Freshness Manager; Dcm is OSI layers 5–7 [Ref 6]. `0x27` is SecurityAccess (seed/key) and `0x29` is Authentication (certificate/PKI) in ISO 14229-1:2026 — correcting the 01c D4 label [Ref 7]. LIN 2.2A diagnostic frames `0x3C`/`0x3D` always use classic checksum, and `0x3C` with first data byte `0x00` commands go-to-sleep [Ref 5, Ref 7].
- **Electrical scope.** ISO 16750-2:2023 explicitly excludes EMC [Ref 11]; LV 124 Part I covers 12 V electrical tests but is not an EMC standard [Ref 12]; 24 V `VAR-CVAN-001` code E limits must not be inferred from 12 V qualification.
- **RLS timing-profile handoff (cross-ECU consistency).** [ECU-BD-RLS](./ecu-bd-rls.md) carries an unresolved repository conflict between the BCM baseline (100 ms report / 1 s frame-age timeout) and spec 002 (20 ms report / 60 ms LIN timeout). This dossier therefore makes the RLS timeout that triggers fixed-interval intermittent AUTO wiping profile-dependent (60 ms or 1 s) rather than hardcoding 1 s; the coded profile must match `ECU-BD-LCM` and `ECU-BD-RLS` and be swept in HIL before series calibration freeze.
- **Open calibration ledger.** OEM HARA to settle ASIL A vs B and stall cut-off FTTI; sweep-frequency and wipe-field witness; rain-to-dwell map and coded RLS timeout; park/winter/service targets and service stalk sequence; stall current/Hall thresholds, reverse retry and I2t thermal curve; µA sleep budget and E-19 exemption; LDF schedules and NAD table; SecOC key/freshness provisioning; production DIDs/RIDs/DTCs; UN R156 01 series RXSWIN scope; SOTIF optical-fouling and snow-block validation.

---

## References

1. EUR-Lex. [Regulation (EU) 2019/2144, Annex II item B12 (wash/wipe systems)](https://eur-lex.europa.eu/eli/reg/2019/2144/oj) and [Commission Implementing Regulation (EU) 2021/535, Annex IV (windscreen wiper and washer technical specifications)](https://eur-lex.europa.eu/eli/reg_impl/2021/535/2025-01-01/eng) (accessed 2026-12-26).
2. EUR-Lex / UNECE. [Commission Implementing Regulation (EU) 2021/535, Annex IV points 2.1.2–2.1.11 and 2.2.4–2.2.6](https://eur-lex.europa.eu/eli/reg_impl/2021/535/2025-01-01/eng) and [UN R43 Annex 21 vision areas](https://eur-lex.europa.eu/EN/legal-content/summary/car-windscreen-wiper-and-washer-systems.html) (accessed 2026-12-26).
3. UNECE. [UN Regulation No. 45 Rev.2 — headlamp cleaners, paragraphs 6.5.2.1, 6.5.4 and 7.1](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/R045rev2_e.pdf) and [UN R48 (2026/2595) 2,000 lm / UN R45 interlock](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng) (accessed 2026-12-26).
4. LIN-CiA / ISO / TI. [LIN 2.2A Specification Package](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf), [ISO 17987-3:2025](https://www.iso.org/standard/85127.html) and [Automotive Door Electronics Architectures SBA A761A (body edge-node context)](https://www.ti.com/lit/ab/sbaa761a/sbaa761a.pdf) (accessed 2026-12-26).
5. LIN-CiA / ISO. [LIN 2.2A Specification Package](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf) and [LIN standards overview](https://lin-cia.org/standards) (accessed 2026-12-26).
6. AUTOSAR. [AUTOSAR_CP_SWS_SecureOnboardCommunication R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf), [AUTOSAR_CP_SWS_E2ETransformer R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) and [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) (accessed 2026-12-26).
7. ISO / AUTOSAR. [ISO 14229-1:2026 — UDS application layer](https://www.iso.org/standard/87962.html), [ISO 14229-7:2022 — UDSonLIN](https://www.iso.org/standard/81381.html), [ISO 14229-7:2015 public sample](https://cdn.standards.iteh.ai/samples/61221/bad8039520e34b67b92d9f6150f0a100/ISO-14229-7-2015.pdf) and [AUTOSAR_CP_SWS_DiagnosticCommunicationManager R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) (accessed 2026-12-26).
8. ISO. [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses](https://www.iso.org/standard/68391.html) and [ISO 26262-4:2018 — system-level product development](https://www.iso.org/standard/68386.html?browse=ics) (accessed 2026-12-26).
9. ISO. [ISO 21448:2022 — SOTIF](https://www.iso.org/standard/72482.html) (accessed 2026-12-26).
10. UNECE / UN Treaty Collection. [UN R156 01 series, ECE/TRANS/WP.29/2025/142](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf) and [C.N.237.2026.TREATIES-XI.B.16.156](https://treaties.un.org/doc/Publication/CN/2026/CN.237.2026-Eng.pdf) (accessed 2026-12-26).
11. ISO. [ISO 16750-2:2023 — electrical loads](https://www.iso.org/standard/76119.html) (accessed 2026-12-26).
12. LV 124. [Electric and electronic components in motor vehicles up to 3.5 t, Part I: Electrical requirements and tests (12 V)](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) and [LV 124 E-series laboratory overview](https://www.testxchange.com/magazine/lab-tests-lv-124) (accessed 2026-12-26).

**Repository baseline (relative links, accessed 2026-12-26):** [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [D4 domain derivation](../domains/04-body-comfort-lighting.md) · [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) · [Canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 01c derivation](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md) · [Body Control Module dossier](./ecu-bd-bcm.md) · [OTA dossier](./ecu-sy-ota.md).

