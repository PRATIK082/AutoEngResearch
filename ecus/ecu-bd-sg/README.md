# ECU-BD-SG ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-sg.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-sg.md).

# ECU-BD-SG — Smart Glass / Electrochromic ECU: Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-BD-SG` · **Canonical name:** Smart Glass / Electrochromic ECU · **Domain:** D4 — Body, Comfort & Lighting  
**Layer:** `01d` living engineering handbook · **Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Catalogue anchor:** `USER-27`, hosted in `ZCU-FL`, `S32K3` SoC class, `LIN`, QM, placement `ZCU` ([canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) section 5).  
**Baselines:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [D4 V-Model derivation](../domains/04-body-comfort-lighting.md) · [D4 web reality cross-check](../web-evidence/04-body-comfort-lighting.md) · [D4 01c architecture](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md).

**Evidence convention.** The catalogue class for `ECU-BD-SG` is QM *(baseline)*; no ASIL claim is made. Electro-switchable glazing test methods (luminous transmittance, switching time, haze, insulation resistance, humidity, low temperature, colour uniformity, switching cycles, radiation durability) are sourced to ISO 11983:2025 [Ref 2]; GB/T 46023.1-2025 covers organic electrochromic glazing for road vehicles [Ref 3]. All electrochromic ramp rates, voltage limits, hysteresis, NADs and DTC hex codes are *(illustrative)* / *(assumption)* unless quoted from a cited standard (all accessed 2026-12-26).

---

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-BD-SG` is a **logical ECU function** hosted in `ZCU-FL` controlling electrochromic interior/exterior mirror dimming and switchable privacy glass tint through LIN-connected high-voltage/current tint driver responders, with ambient and rearward glare sensing [D4 domain derivation](../domains/04-body-comfort-lighting.md) §6. Electrochromic coating is clear at zero applied voltage and darkens in proportion to applied voltage; changing tint requires a relatively large charge, so the driver must be a controlled capacitive-load amplifier with fast discharge to clear [Ref 4, Ref 5]. The function is QM but preserves driver visibility by **failing clear** rather than failing dark.

1. **Boot and state reconstruction.** HSM-verified A/B image boots AUTOSAR CP R24-11 / R26-11; `SWC-SG-DIAG` reconstructs last tint command, tint-curve calibration and variant coding from CRC-checked double-buffered NVM. Invalid NVM defaults to **clear / minimum tint** and disables automatic dimming *(assumption)*.
2. **Ambient and glare acquisition.** `SWC-SG-AMBIENT-IN` reads a forward ambient light sensor and rear-facing glare sensor over LIN, checks plausibility against `AmbientLux` from `ECU-BD-RLS`, and rejects stale frames using LIN checksum plus payload counter *(illustrative)* [Ref 4, Ref 5].
3. **Controlled tint ramp.** `SWC-SG-TINT-RAMP` maps glare differential to a target transmittance with hysteresis and a bounded voltage ramp, preventing overshoot, charge starvation, visible banding and electrochromic degradation over switching cycles [Ref 2, Ref 6]. Human-factors trade-off: deeper tint reduces discomfort glare but also reduces rearward visual performance, so ramp limits are calibrated with driver-visibility testing [Ref 6].
4. **Fail-clear behaviour.** On HV tint driver fault, insulation/leakage fault, ramp stall, LIN timeout, over-temperature or loss of `AmbientLux`, the output discharges to clear (0 V) so mirror reflectivity / glass transmittance returns to maximum; manual tint override remains available where fitted *(assumption)*.
5. **Coordination with roof and interior lighting.** Tint level is coordinated with `ECU-BD-SRF` (sunroof), `ECU-BD-SUNSH` (sunshade) and `ECU-BD-IL` (interior lamps) through `ZCU-FL` comfort policy; coordination requests never override the fail-clear path.
6. **Parked-current and shedding.** Sleep blocks target <100 µA per 12 V ECU *(sourced OEM target)* and <500 µA at 24 V, with periodic ambient-sensing wake duty budgeted separately *(assumption)* [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-01; cold-crank `ShedCommand` discharges tint to clear and suspends automatic adjustments *(assumption)*.
7. **Diagnostics and calibration.** UDS `0x10`/`0x3E`/`0x28`/`0x85`/`0x22`/`0x2E`/`0x19`/`0x14` over DoIP/CAN FD (where gateway present) and UDSonLIN `0x3C`/`0x3D` on the LIN cluster; `0x27` SecurityAccess or `0x29` Authentication gates tint-curve writes and `0x31` tint/ramp calibration [Ref 7, Ref 8].
8. **Interface and update lifecycle.** CAN FD / SOME/IP status and coordination messages use E2EXf and SecOC where safety-relevant or security-critical *(assumption)*; UN R156 01-series signed updates preserve fail-clear defaults and calibration checksums on rollback [Ref 9].

### 1.2 Placement gate G1–G5 decision

| Gate | Canonical decision rule | `ECU-BD-SG` verdict and evidence |
|---|---|---|
| **G1** | ASIL-D / FTTI < 20 ms / direct safety actuator loop at edge | **Not applicable.** `ECU-BD-SG` is QM; no fast safety actuator loop or ASIL allocation exists. Fail-clear protects visibility without a discrete safety island [catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §5. |
| **G2** | Regional I/O, power distribution, local actuation | **Primary placement.** `ZCU-FL` hosts the tint control partition and LIN commander toward mirror/privacy-glass tint responders and ambient/glare sensors [catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §5; a persistent smart mirror edge module is permitted (G-02). |
| **G3** | Fusion, optimisation, graphics, cloud/OTA orchestration | **Client only.** Cabin theming, privacy schedules and OTA campaign orchestration remain on `HPC-CENTRAL`; `ECU-BD-SG` executes authenticated tint requests with local fail-clear. |
| **G4** | Redundancy, portability, failover across hardware | **Logic failover only.** Tint policy may be mirrored on a peer ZCU; electrochromic high-current driver hardware cannot be host-swapped at runtime without duplicated stages (G-11) [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-11. |
| **G5** | Certified supplier black box, legacy validated binary | **Migration exception only.** Legacy automatic-dimming mirror modules with local ambient/glare sensors may persist during phased migration; no new function is partitioned under G5 *(assumption)*. |

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation |
|---|---|
| **Host** | `ZCU-FL` control partition, LIN commander to mirror/glass tint drivers and ambient/glare sensors; persistent smart mirror edge ECU allowed (G-02). |
| **SoC class** | `S32K3` automotive MCU class *(catalogue baseline)* with HSM and SBC watchdog *(assumption)*; DAC and capacitive-load driver resolution are edge-responder properties. |
| **Software stack** | AUTOSAR CP R24-11 [Ref 1]: Application SWCs → RTE → Communication Services (`Com`, `PduR`, `CanIf`, `LinIf`, `SecOC`, `E2EXf`, `Dcm`) and System Services (`Dem`, `NvM`, `WdgM`, `FiM`) → MCAL (`Mcu`, `Fls`, `Can`, `Lin`, `Adc`, `Dio`, `Pwm`, `Gpt`) [Ref 1, Ref 2]. |
| **Networks** | LIN 2.2A / ISO 17987 commander at 19.2 kbit/s typical within 1–20 kbit/s, 1–8 data bytes with PID parity and enhanced checksum; UDSonLIN `0x3C` master request / `0x3D` slave response with classic checksum and per-node NAD [Ref 7, Ref 8]; CAN FD zone status and SOME/IP coordination via `ZCU-FL` gateway *(assumption)*. |
| **Supply envelope (12 V)** | ISO 16750-2:2023 supply code A 6–16 V continuous, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage and load dump test A or B per vehicle electrical architecture [Ref 10]. |
| **Supply envelope (24 V option)** | `VAR-CVAN-001` 24 V architecture uses ISO 16750-2:2023 code E 10–32 V and 36 V / 60 min [Ref 10]; 12 V LV 124 limits do not transfer directly. |
| **Quiescent / output current** | <100 µA per 12 V ECU *(sourced OEM target)* and <500 µA at 24 V, with periodic ambient-sensing wake duty budgeted separately *(assumption)* [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-01; LV 124 E-19 closed-circuit criterion after 2 h soak [Ref 11]. Tint driver peak current is bounded by capacitive-load charge requirements *(illustrative)* [Ref 4, Ref 5]. |
| **Thermal / optical / EMC** | Driver derate at 105 °C and cut-back to clear at 125 °C *(illustrative)*; optical qualification per ISO 11983:2025 covers luminous transmittance, switching time, haze, insulation resistance, humidity, low temperature, colour uniformity, switching cycles and radiation durability [Ref 2]; GB/T 46023.1-2025 covers organic electrochromic glazing [Ref 3]. ISO 16750-2 excludes EMC [Ref 10]; CISPR 25, ISO 11452 and UN R10 apply separately. |
| **Safety / security** | QM *(catalogue baseline)*; ISO 15005:2017 dialogue-management principles apply where driver-facing manual tint controls are provided [Ref 12]; ISO 21448:2022 SOTIF analysis covers unintended darkening / glare trade-off *(assumption)* [Ref 13]; SecOC/E2E on coordination messages and `0x27`/`0x29` gate on tint calibration *(assumption)* [Ref 9]. |

### 1.4 Variant applicability

| Variant | `ECU-BD-SG` configuration delta *(assumption)* | Effect on SWCs |
|---|---|---|
| `VAR-CEV-001` (compact EV) | Auto-dimming interior mirror only; no privacy glass, no rear sunshade coordination | `SWC-SG-AMBIENT-IN` uses single rear glare sensor; privacy-glass tint channels disabled by configuration gate |
| `VAR-PSUV-001` (premium SUV) | Auto-dimming interior and exterior mirrors, switchable privacy glass, rear sunshade coordination | Full LIN NAD map, two-zone tint ramp and `0x31` tint-curve learn |
| `VAR-CVAN-001` (commercial van) | 24 V supply code E, auto-dimming exterior mirrors, simplified or absent privacy glass | 24 V LIN/tint-driver qualification and code E supply profile; comfort tint schedule disabled |

### 1.5 Diagram — logical and physical smart glass topology

```mermaid
flowchart TD
  RLS["ECU-BD-RLS AmbientLux"] -->|"LIN and CAN FD"| AMB["SWC-SG-AMBIENT-IN"]
  SENS["Forward ambient and rear glare sensors"] -->|"LIN 2.2A"| AMB
  HMI["HMI manual tint override and HPC theme"] -->|"SOME/IP via ZCU-FL"| RAMP["SWC-SG-TINT-RAMP"]
  AMB -->|"GlareDifferential and validity"| RAMP
  SRF["ECU-BD-SRF and ECU-BD-SUNSH roof state"] --> RAMP
  RAMP -->|"TintLevel and bounded ramp"| DRV["LIN tint driver responders"]
  DRV --> EC["Electrochromic mirrors and privacy glass"]
  DRV --> FB["Voltage current and die temperature feedback"]
  FB --> DIAG["SWC-SG-DIAG"]
  DIAG --> DEM["Dem and Dcm"]
  WDG["SBC independent watchdog"] --> DRV
  DEM --> TEST["Authorised tester via UDSonLIN 0x3C and 0x3D"]
```

Traces: `REQ-SG-FN-001`..`003`, `REQ-BD-IF-003`, `REQ-BD-DI-002`.

### 1.6 Diagram — electrochromic ramp power path and fail-clear discharge

```mermaid
flowchart LR
  subgraph SENS["Sensor acquisition"]
    FWD["Forward ambient sensor"] --> PL["Glare and ambient plausibility"]
    REAR["Rear-facing glare sensor"] --> PL
    RLS["AmbientLux from RLS"] --> PL
  end
  subgraph CTRL["Ramp control"]
    PL --> MAP["Glare to target transmittance"]
    MAP --> RAMP["Bounded voltage ramp with hysteresis"]
    RAMP --> DAC["DAC and capacitive-load amplifier"]
  end
  subgraph FAIL["Fail-clear path"]
    FAULT["Driver fault or LIN timeout or over-temp"] --> DIS["Fast discharge to 0 V clear"]
    WDG["SBC watchdog"] --> DIS
  end
  DAC --> EC["Electrochromic cell"]
  DIS --> EC
  EC --> FB["Charge current and cell voltage feedback"]
  FB --> RAMP
  FB --> FAULT
  FAULT --> DEM["Dem event and DTC"]
```

Traces: `REQ-SG-SF-001`..`003`, `REQ-SG-FN-003`, ISO 11983:2025 [Ref 2].

---

## 2. Use-Case Catalogue (6 `UC-SG-*`)

All ramp rates, hysteresis and voltage limits are *(illustrative)* unless a cited standard supplies a normative test method.

| ID | Use case | Trigger and preconditions | Lead SWC | Priority *(illustrative)* | Observable outcome | Trace |
|---|---|---|---|---|---|---|
| `UC-SG-01` | Automatic glare-based mirror dimming | Rear glare exceeds forward ambient by calibrated differential at night | `SWC-SG-AMBIENT-IN`, `SWC-SG-TINT-RAMP` | QM / P1 | Bounded voltage ramp darkens mirror to target transmittance without overshoot; clears when glare subsides | `UC-BD-06`, [Ref 4, Ref 6] |
| `UC-SG-02` | Switchable privacy-glass tint ramp | HMI manual privacy request or `HPC-CENTRAL` comfort theme; vehicle stationary or moving per policy | `SWC-SG-TINT-RAMP` | QM / P1 | Coordinated tint ramp with hysteresis; driver visibility preserved and manual override honoured | [Ref 3, Ref 12] |
| `UC-SG-03` | Fail-clear on HV tint driver or sensor fault | Insulation/leakage fault, ramp stall, LIN timeout or over-temperature | `SWC-SG-TINT-RAMP`, `SWC-SG-DIAG` | QM / P1 | Fast discharge to clear (0 V), automatic dimming disabled, Dem event with snapshot | `REQ-BD-DI-003`, `B2218` |
| `UC-SG-04` | Sensor plausibility and `AmbientLux` cross-check | `ECU-BD-RLS` LIN frame lost or implausible vs local forward sensor | `SWC-SG-AMBIENT-IN` | QM / P2 | Reject stale/invalid lux, hold safe clear or last conservative tint, report DTC | `REQ-BD-IF-003`, [Ref 4] |
| `UC-SG-05` | Cold-crank shed and parked-current sleep | ISO 16750-2 starting dip / `ShedCommand`; Terminal 15 OFF [Ref 10] | `SWC-SG-TINT-RAMP`, `SWC-SG-DIAG` | QM / P2 | Discharge tint to clear, suspend periodic ambient polling, <100 µA sleep target [G-01] | `UC-BD-11`, `REQ-BD-PT-004`, `REQ-BD-EN-004` |
| `UC-SG-06` | Diagnostics, tint-curve calibration and signed update | Authorised tester via UDSonLIN; `0x27`/`0x29` before protected calibration | `SWC-SG-DIAG`, all SWCs | QM / security P2 | `0x22`/`0x2E`/`0x31`/`0x19`/`0x14`; UN R156 rollback preserves fail-clear default and calibration checksum | `UC-BD-12`, `REQ-BD-DI-001`..`004`, `REQ-BD-SE-003` |

---

## 3. Mandatory Requirement Types (8 structured tables, 24 rows)

Every row follows the eight-column contract of [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and cites canonical existing IDs. `REQ-SG-*` IDs are dossier-local derivations that **trace to** (never replace) canonical `REQ-BODY-*`, `REQ-BD-*` and `REQ-*` identifiers.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SG-FN-001` | SYS.1 | The ECU shall compute a target tint from rear-facing glare and forward ambient illuminance, cross-checked against `AmbientLux` from `ECU-BD-RLS`, and apply a bounded voltage ramp with hysteresis to electrochromic mirrors and privacy glass. | Reduce discomfort glare without overshoot or banding. | QM / P1 | `REQ-BD-FN-001`, `REQ-BD-IF-003`, [Ref 4, Ref 5, Ref 6] | Optical darkroom glare sweep and LIN trace | `UC-SG-01`, `UC-SG-04` |
| `REQ-SG-FN-002` | SWE.1 | The ECU shall coordinate privacy-glass tint with `ECU-BD-SRF` sunroof and `ECU-BD-SUNSH` sunshade state via `ZCU-FL` policy and shall honour driver manual override according to dialogue-management ergonomics. | Coherent cabin shading and predictable driver control. | QM / P1 | `REQ-BD-CF-001`, [Ref 12] | HIL coordination matrix and HMI override test | `UC-SG-02` |
| `REQ-SG-FN-003` | SWE.1 | On HV tint driver fault, insulation/leakage fault, ramp stall, LIN timeout or over-temperature, the ECU shall discharge the electrochromic cell to clear (0 V) and report a Dem event with snapshot. | Fail-clear preserves maximum rearward and outward visibility. | QM / P1 | `REQ-BD-DI-003`, `REQ-BD-IF-003`, [Ref 2] | Fault injection on driver, insulation and LIN; optical transmittance check | `UC-SG-03` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SG-PT-001` | SYS.2 | Ambient/glare acquisition and target-tint decision shall complete within 50 ms *(illustrative)*; ramp duration and switching time shall be verified with ISO 11983:2025 test methods [Ref 2], and fast discharge to clear shall complete within the calibrated safety visibility budget *(illustrative 1 s)*. | Separate fast decision from cell switching physics. | QM / P1 | `REQ-BD-PT-001`, [Ref 2] | Timestamped LIN trace plus ISO 11983 switching-time bench | `UC-SG-01`, `UC-SG-03` |
| `REQ-SG-PT-002` | SWE.2 | `SWC-SG-AMBIENT-IN` shall run in a 20 ms cyclic task, `SWC-SG-TINT-RAMP` in a 20 ms task and `SWC-SG-DIAG` in a 50 ms task with WCET <=30 % of each period *(illustrative)*; LIN 2.2A responders run at 19.2 kbit/s typical within 1–20 kbit/s [Ref 7, Ref 8]. | Deterministic comfort scheduling without blocking fail-clear. | QM / P2 | `REQ-BD-PT-003`, [Ref 7] | WCET target measurement and LIN schedule audit | `UC-SG-01`, `UC-SG-06` |
| `REQ-SG-PT-003` | NFR | Smart-glass-attributable parked current shall target <100 µA per 12 V ECU *(sourced OEM target)* and <500 µA at 24 V with periodic ambient-sensing wake duty budgeted separately *(assumption)*; verify with LV 124 E-19 after 2 h soak [Ref 11, D4 web-evidence G-01](../web-evidence/04-body-comfort-lighting.md). | Replace superseded mA-class parked-current targets. | QM / P2 | `REQ-BD-PT-004`, `REQ-BD-EN-002`, G-01 | E-19 closed-circuit bench measurement over 2 h soak | `UC-SG-05` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SG-SF-001` | SYS.1 | Because the catalogue class is QM, no ISO 26262 safety goal is allocated to `ECU-BD-SG`; the **visibility preservation policy** requires that a single-point fault in tint control shall not leave the mirror or privacy glass darker than the fail-clear state *(assumption pending OEM HARA review)*. | Maintain driver rearward visibility under fault; avoid unsupported ASIL claim. | QM *(catalogue baseline)* / P1 | `REQ-BD-SF-001`, ISO 26262 concept boundary [Ref 14], SOTIF [Ref 13] | OEM HARA confirmation and fail-clear bench test | `UC-SG-03` |
| `REQ-SG-SF-002` | SYS.2 | TSR *(QM robustness)*: tint driver command shall pass checksum/counter and range validation; an SBC independent watchdog and hardware discharge path shall force clear state on MCU fault without software intervention. | Bounded failure mode with independent hardware discharge. | QM / P1 | `REQ-BD-SF-004`, `REQ-BD-IF-003` | Watchdog kick-out and hardware discharge test | `UC-SG-03` |
| `REQ-SG-SF-003` | SWE.1 | SSR *(QM robustness)*: a `ShedCommand` shall never leave a partially darkened cell latched, and loss of `AmbientLux` or glare sensor frames shall not command darker tint; Dem reports invalid sensor or driver state. | Fail-clear on communication and power-mode loss. | QM / P1 | `REQ-BD-SF-003`, `REQ-BD-EN-004` | Unit fault injection and integration HIL | `UC-SG-04`, `UC-SG-05` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SG-SE-001` | SYS.2 | CAN FD tint-coordination I-PDUs shall be protected by SecOC MAC and freshness value through PduR/CSM where gateway-routed; LIN tint responder frames use checksum plus payload counter *(illustrative)* [Ref 3]. | Prevent forged privacy or glare commands. | Security P2 *(assumption)* | `REQ-BD-SE-002`, `REQ-BD-IF-001` | SecOC and LIN counter fault injection | `UC-SG-02` |
| `REQ-SG-SE-002` | SWE.1 | Protected diagnostic writes to tint-curve tables, glare thresholds and ramp limits shall require `0x27` SecurityAccess or `0x29` Authentication first; keys reside in HSM-backed storage with anti-rollback counter [Ref 8, Ref 9]. | Block unauthorised tint calibration that could impair visibility. | Security P1 *(assumption)* | `REQ-BD-SE-003`, `REQ-BD-CF-004` | UDS authentication bypass and signed-rollback test | `UC-SG-06` |
| `REQ-SG-SE-003` | SWE.2 | The ECU shall reject unauthenticated DoIP routing activation, LIN NAD spoofing and SOME/IP service offers; security events shall be forwarded to `ECU-SY-SEC` without exposing key material. | Bound diagnostic and service attack surface. | Security P2 *(assumption)* | `REQ-BD-SE-004` | Fuzz test on UDSonLIN NAD and service ports | `UC-SG-06` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SG-DI-001` | SYS.2 | The ECU shall support UDS `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x19`, `0x14` over DoIP/CAN FD where gateway present and UDSonLIN `0x3C`/`0x3D` on the LIN cluster with P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(illustrative calibration)* [Ref 7, Ref 8]. | Common EOL and service diagnostic baseline. | QM / P1 | `REQ-BD-DI-001`, `REQ-BD-DI-002` | UDS conformance and UDSonLIN multi-frame test | `UC-SG-06` |
| `REQ-SG-DI-002` | SWE.1 | On tint driver or sensor fault the ECU shall store a DTC snapshot of battery voltage, driver temperature, cell voltage/current, forward ambient lux, rear glare lux and last valid `TintLevel` *(illustrative)*. | Field root cause for optical/electrical intermittents. | QM / P2 | `REQ-BD-DI-003` | Fault injection plus `0x19` snapshot readback | `UC-SG-03`, `UC-SG-04` |
| `REQ-SG-DI-003` | SWE.3 | `0x31` RoutineControl shall cover tint-curve learn, glare-sensor offset learn and switching-cycle health check [Ref 2], storing pass/fail and checksum in NVM. | Traceable EOL and service calibration. | QM / P2 | `REQ-BD-DI-004`, [Ref 2, Ref 8] | EOL HIL plus calibration-corruption test | `UC-SG-06` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SG-CF-001` | SYS.1 | Authenticated NVM variant coding shall select `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` and disable absent privacy-glass, exterior-mirror and sunshade channels at a configuration gate; invalid CRC defaults to clear tint and automatic dimming disabled. | One binary family with deterministic fail-clear fallback. | QM / P1 | `REQ-BD-CF-001`, `REQ-BD-CF-004` | Variant matrix HIL and NVM CRC corruption test | `UC-SG-02`, `UC-SG-06` |
| `REQ-SG-CF-002` | SWE.2 | LDF, NAD tables, sensor offset maps and tint-driver voltage/current limits shall be variant-generated with CRC-protected calibration sets [Ref 7, Ref 8]. | Avoid frame collision and wrong cell drive limits. | QM / P1 | `REQ-BD-CF-002`, `REQ-BD-CF-004` | LDF static audit and calibration checksum check | `UC-SG-06` |
| `REQ-SG-CF-003` | SWE.2 | Market coding shall select regional privacy-glass and manual-override dialogue policy by data without forking ramp-control source code; `VAR-CVAN-001` shall select ISO 16750-2 code E limits [Ref 10, Ref 12]. | Regulatory and ergonomic compliance by configuration. | QM / P1 | `REQ-BD-CF-003`, `REQ-BD-EN-001` | Market-coding regression and 24 V bench test | `UC-SG-02`, `UC-SG-05` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SG-IF-001` | SYS.2 | CAN FD coordination I-PDUs shall use ISO 11898-1/-2 frames, little-endian byte order unless a service contract states otherwise, `E2EXf` via RTE and SecOC MAC + freshness where gateway-routed *(assumption)*. | Interoperable, tamper-evident zone communication. | QM / P2 | `REQ-BD-IF-001`, `REQ-BD-SE-002` | Bus trace with CRC/counter/MAC fault injection | `UC-SG-02` |
| `REQ-SG-IF-002` | SWE.2 | LIN ambient/glare and tint-driver frames shall carry 1–8 data bytes with PID parity and enhanced checksum; diagnostic `0x3C`/`0x3D` uses classic checksum; tint frames add a payload counter *(illustrative)* [Ref 7, Ref 8]. | Detect stale or corrupted local sensor and driver data. | QM / P1 | `REQ-BD-IF-003`, `REQ-BD-PT-003` | LIN conformance and checksum/counter injection | `UC-SG-01`, `UC-SG-06` |
| `REQ-SG-IF-003` | SWE.1 | `TintLevel`, `TintFaultBitmap` and `AmbientLuxStatus` over CAN FD / SOME-IP shall publish percent transmittance with explicit invalid/stale flags and a 500 ms *(illustrative)* heartbeat; loss of heartbeat shall discharge to clear. | Closed-loop status without stale-command hazards. | QM / P1 | `REQ-BD-IF-002`, `REQ-BD-IF-003` | SiL service-loss test | `UC-SG-03`, `UC-SG-04` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SG-EN-001` | HWE | Hardware shall meet ISO 16750-2:2023 supply code A 6–16 V DC, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start and load dump test A or B per vehicle electrical architecture; 24 V `VAR-CVAN-001` uses code E 10–32 V [Ref 10]. | Electrical stress survival without latched dark tint. | QM / P1 | `REQ-BD-EN-001`, `REQ-BD-EN-004` | ISO 16750-2 lab qualification and functional status check | `UC-SG-05` |
| `REQ-SG-EN-002` | HWE | Qualification shall apply OEM-derived LV 124 E-01..E-23 (E-17 short circuit, E-19 closed-circuit current, E-22 overcurrent) [Ref 11]; EMC shall be qualified separately under CISPR 25, ISO 11452 and UN R10 because ISO 16750-2 excludes EMC [Ref 10]. | Correct split of electrical and EMC test scopes. | QM / P1 | `REQ-BD-EN-002` | LV 124 and EMC test reports | `UC-SG-03` |
| `REQ-SG-EN-003` | HWE | Electrochromic cell and driver shall be qualified with ISO 11983:2025 test methods (luminous transmittance, switching time, haze, insulation resistance, humidity, low temperature, colour uniformity, switching cycles, radiation durability) and GB/T 46023.1-2025 for organic electrochromic glazing [Ref 2, Ref 3]; driver derates at 105 °C and clears at 125 °C *(illustrative)*. | Prevent optical degradation, leakage and thermal damage. | QM / P1 | `REQ-BD-EN-003`, [Ref 2, Ref 3] | Optical/climatic chamber and insulation-resistance test | `UC-SG-03` |

---

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Level chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

Development levels follow [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1 mapping). Every development artefact carries `**Status**: Approved` before its paired test plan executes; each `**Implements**:` directive names a requirement or development artefact from the preceding level.

| Level | Development artifact / ID | Statement | Paired test artifact | Test objective | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-SG-001` | D4 smart-glass intent: glare reduction, privacy tint, fail-clear visibility, µA parked current and diagnostic service across `VAR-*` | `ATP-SG-001` (Acceptance Test Plan) | Vehicle-level glare, visibility and comfort acceptance | `REQ-SG-FN-001`..`003` | **Status**: Approved |
| `SYS.1` | `SYS1-SG-001` | Vehicle functional requirements: glare/tint mapping, manual override ergonomics [Ref 12], fail-clear visibility policy, QM classification confirmation | `ATP-SG-002` (Vehicle Acceptance) | Night glare track test, driver-visibility and HMI acceptance | `REQ-SG-FN-001`, `REQ-SG-SF-001`, `UC-BD-06` | **Status**: Approved |
| `SYS.2` | `SYS2-SG-001` | Allocation to `ZCU-FL` + LIN tint responders, sensor plausibility, bounded ramp, watchdog/hardware discharge, SecOC/E2EXf where gateway-routed | `STP-SG-001` (System Test Plan) | HIL glare sweep, LIN timeout, discharge timing, crank shed | `REQ-SG-PT-001`, `REQ-SG-SF-002`, `REQ-SG-IF-002` | **Status**: Approved |
| `HWE` | `HWE-SG-001` | Ambient/glare sensor front-end, high-current capacitive-load tint driver, insulation monitoring, SBC watchdog and discharge path, ISO 11983 / ISO 16750-2 / LV 124 limits | `STP-SG-002` (Hardware Integration Test) | Optical transmittance, switching time, humidity/thermal/insulation bench | `REQ-SG-EN-001`..`003`, [Ref 2, Ref 10, Ref 11] | **Status**: Approved |
| `SWE.1` | `SWE1-SG-001` | Software requirements: sensor plausibility, bounded ramp with hysteresis, fail-clear on fault, diagnostic snapshot, FFI from safety partitions | `ITP-SG-001` (Software Integration Test Plan) | SiL/vECU sensor-fault, E2E and diagnostic verification | `REQ-SG-SF-003`, `REQ-SG-SE-001`..`003` | **Status**: Approved |
| `SWE.2` | `SWE2-SG-001` | AUTOSAR CP R24-11 SWC partitioning, RTE/VFB ports, 20/50 ms runnable scheduling, BSW Com/PduR/SecOC/E2EXf/Dcm/Dem/NvM/WdgM mapping [Ref 1, Ref 2] | `ITP-SG-002` (Component Integration Test) | SWC-to-SWC and SWC-to-BSW integration on target/vECU | `REQ-SG-PT-002`, `REQ-SG-DI-001`, `REQ-SG-CF-002` | **Status**: Approved |
| `SWE.3` | `SWE3-SG-001` | Module/detailed design: per-SWC state machines, ramp limiter, glare hysteresis, bounded loops and error codes | `UTP-SG-001` (Unit Test Plan) | Unit boundary, fault injection, state coverage, WCET | `REQ-SG-DI-002`, `REQ-SG-CF-003`, `REQ-SG-IF-003` | **Status**: Approved |
| `SWE.4` | `SWE4-SG-001` | Code-level constructs: static allocation, bounded loops, MISRA C:2025 / CERT C guards, fail-clear discharge guard, explicit init, Dem call | `UTP-SG-002` (Unit Verification Report) | Static analysis, branch coverage on fail-clear guards, WCET | `REQ-SG-SF-002`, `REQ-SG-SE-002` | **Status**: Approved |

### 4.2 Paired test plan matrix and `**Implements**:` directives

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion *(illustrative)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-SG-001`..`002` | `DOM-SG-001`, `SYS1-SG-001` | `REQ-SG-FN-001`..`003`, `REQ-SG-SF-001` | `**Status**: Approved` on `SYS.1` | All `UC-SG-01`..`06` pass; night-glare and fail-clear visibility accepted |
| System | `STP-SG-001`..`002` | `SYS2-SG-001`, `HWE-SG-001` | **Implements**: `SYS2-SG-001`, `HWE-SG-001` | `**Status**: Approved` on `HWE` | HIL sensor fault injection, ISO 11983 optical tests, E-19/E-22 pass |
| Integration | `ITP-SG-001`..`002` | `SWE1-SG-001`, `SWE2-SG-001` | **Implements**: `SWE1-SG-001`, `SWE2-SG-001` | `**Status**: Approved` on `SWE.2` | E2E/SecOC, UDS/UDSonLIN, variant coding and coordination pass |
| Unit | `UTP-SG-001`..`002` | `SWE3-SG-001`, `SWE4-SG-001` | **Implements**: `SWE3-SG-001`, `SWE4-SG-001` | `**Status**: Approved` on `SWE.3` | MISRA/CERT static analysis clean; branch coverage on fail-clear guards; WCET within budget |

`SWE1-SG-001` **Implements**: `SYS2-SG-001`; `SWE2-SG-001` **Implements**: `SWE1-SG-001`; `SWE3-SG-001` **Implements**: `SWE2-SG-001`; `SWE4-SG-001` **Implements**: `SWE3-SG-001`. **Status**: Approved *(pending OEM HARA confirmation of QM boundary and calibration sign-off)*.

### 4.3 Spec Kit + v-model artifact gate map

| Spec Kit + v-model ID | Artifact | Gate relation | Paired verification | Status |
|---|---|---|---|---|
| `REQ-SG-001`..`024` | Requirement set (Section 3, 8 groups) | Drives `ATP-SG-001`/`002` | `ATP` acceptance | **Status**: Approved |
| `SYS-SG-001`, `STP-SG-001`/`002` | System architectural design + system/HW test specs | Realises `SYS.1`/`SYS.2`/`HWE` | `STP` system integration | **Status**: Approved |
| `HAZ-SG-001` | QM hazard/visibility review (no ASIL allocation; SOTIF glare trade-off) | Feeds `SYS1-SG-001` visibility policy | OEM HARA confirmation | **Status**: Approved |
| `ARCH-SG-001`, `ITP-SG-001`/`002` | Software architectural design + integration test specs | Implements `SWE.1`/`SWE.2` | `ITP` integration | **Status**: Approved |
| `MOD-SG-001`, `UTP-SG-001`/`002` | Module design + unit test specs | Implements `SWE.3`/`SWE.4` | `UTP` unit verification | **Status**: Approved |
| `TRACE-SG-001` | Bidirectional traceability matrix | `DOM` <-> `SYS.1` <-> `SYS.2` <-> `HWE` <-> `SWE.1` <-> `SWE.2` <-> `SWE.3` <-> `SWE.4` | Coverage check at every gate | **Status**: Approved |

### 4.4 Diagram — glare ramp and fail-clear diagnostic sequence

```mermaid
sequenceDiagram
  participant "Glare and RLS sensors" as SENS
  participant "SWC-SG-AMBIENT-IN" as AMB
  participant "SWC-SG-TINT-RAMP" as RAMP
  participant "LIN tint driver" as DRV
  participant "Dem and Dcm" as DEM
  SENS-->>AMB: "Forward ambient and rear glare frames"
  AMB->>RAMP: "GlareDifferential validity true"
  RAMP->>DRV: "Bounded TintLevel ramp with counter"
  DRV-->>RAMP: "Cell voltage and charge current"
  DRV-->>RAMP: "Insulation leakage and ramp stall fault"
  RAMP->>DRV: "Fast discharge to 0 V clear"
  RAMP->>DEM: "Dem tint driver fault with snapshot"
  SENS--xAMB: "LIN timeout on glare sensor"
  AMB->>RAMP: "Invalid flag, inhibit darker tint"
```

Traces: `REQ-SG-FN-001`, `REQ-SG-FN-003`, `REQ-SG-DI-002`, [Ref 2].

---

## 5. Per-SWC Design (3 SWCs)

### 5.0 SWC partition and canonical mapping

| Detailed SWC in this dossier | D4 domain SWC baseline | Primary class *(catalogue)* | Core responsibility |
|---|---|---|---|
| `SWC-SG-TINT-RAMP` | `SWC-BD-TINT-RAMP` | QM | Bounded electrochromic voltage ramp with hysteresis, privacy coordination and fail-clear discharge |
| `SWC-SG-AMBIENT-IN` | `SWC-BD-AMBIENT-IN` | QM | Ambient and rear glare LIN acquisition, `AmbientLux` cross-check and sensor validity |
| `SWC-SG-DIAG` | `SWC-BD-DIAG` | QM | UDS/UDSonLIN gateway, tint calibration, Dem/DTC snapshots, NVM coding |

### 5.1 `SWC-SG-TINT-RAMP` — Bounded Electrochromic Ramp and Fail-Clear

**Responsibility.** Convert validated glare differential and manual/privacy requests into a bounded capacitive-load voltage ramp with hysteresis; discharge to clear (0 V) on any driver, insulation, thermal, LIN or supply fault [Ref 2, Ref 4, Ref 5].

**Implements**: `SWE1-SG-001`, `REQ-SG-FN-001`, `REQ-SG-FN-003`. **Status**: Approved.

#### 5.1.1 Block architecture

```mermaid
flowchart LR
  GLARE["GlareDifferential and validity"] --> HYST["Hysteresis and target transmittance"]
  MAN["Manual override and privacy request"] --> ARB["Tint arbiter"]
  HYST --> ARB
  CFG["NVM tint curve and variant map"] --> ARB
  ARB --> LIMIT["Ramp rate and voltage limiter"]
  FB["Cell voltage and charge current"] --> LIMIT
  LIMIT --> DAC["DAC and capacitive-load driver"]
  FAULT["Insulation thermal LIN or watchdog fault"] --> DIS["Fast discharge to clear"]
  DIS --> DAC
  ARB --> DEM["Dem event reporting"]
  SBC["SBC independent watchdog"] --> DIS
```

Traces: `REQ-SG-FN-001`, `REQ-SG-SF-002`, `REQ-SG-EN-003`.

#### 5.1.2 Decision flowchart

```mermaid
flowchart TD
  START["20 ms ramp runnable entry"] --> CFG["Variant and NVM CRC valid"]
  CFG -->|"No"| CLEAR["Discharge to clear and Dem NVM fault"]
  CFG -->|"Yes"| FAULT["Driver insulation thermal or watchdog fault"]
  FAULT -->|"Yes"| CLEAR
  FAULT -->|"No"| SHED["Cold-crank shed active"]
  SHED -->|"Yes"| CLEAR
  SHED -->|"No"| VAL["Sensor and command validity OK"]
  VAL -->|"No"| HOLD["Hold conservative clear or last safe tint"]
  VAL -->|"Yes"| TARGET["Compute target transmittance with hysteresis"]
  TARGET --> RAMP["Rate-limit voltage and check charge budget"]
  RAMP --> DRIVE["Publish TintLevel and driver voltage with counter"]
  CLEAR --> DEM["Dem event with voltage current lux snapshot"]
  HOLD --> DEM
```

Traces: `REQ-SG-FN-003`, `REQ-SG-SF-003`; ramp rate and hysteresis *(illustrative)*.

#### 5.1.3 Interaction sequence (glare ramp then insulation fault clear)

```mermaid
sequenceDiagram
  participant "SWC-SG-AMBIENT-IN" as AMB
  participant "SWC-SG-TINT-RAMP" as RAMP
  participant "Tint driver and cell" as HW
  participant "Dem" as DEM
  AMB->>RAMP: "GlareDifferential 250 lx validity true"
  RAMP->>HW: "Bounded tint ramp with counter"
  HW-->>RAMP: "Cell voltage and charge current"
  HW-->>RAMP: "Insulation resistance below threshold"
  RAMP->>HW: "Fast discharge to 0 V clear"
  RAMP->>DEM: "Dem insulation fault with voltage current lux snapshot"
  RAMP-->>AMB: "Automatic dimming inhibited"
```

Traces: `REQ-SG-FN-003`, `REQ-SG-DI-002`, `REQ-SG-EN-003`; threshold *(illustrative)*.

#### 5.1.4 State machine

```mermaid
stateDiagram-v2
  state "TINT_CLEAR" as CLEAR
  state "TINT_RAMP_DARK" as DARK
  state "TINT_HOLD" as HOLD
  state "TINT_DISCHARGE" as DIS
  state "TINT_FAULT" as FAULT
  [*] --> CLEAR
  CLEAR --> DARK: "Valid glare or privacy request"
  DARK --> HOLD: "Target reached or manual pause"
  HOLD --> DARK: "New valid darker request"
  HOLD --> CLEAR: "Glare cleared or shed command"
  DARK --> DIS: "Fault or watchdog or LIN timeout"
  HOLD --> DIS: "Fault detected"
  DIS --> FAULT: "Cell discharged to clear"
  FAULT --> CLEAR: "Root cause cleared and relearned"
```

Traces: `REQ-SG-FN-001`, `REQ-SG-FN-003`, `REQ-SG-SF-003`.

#### 5.1.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `GlareDifferential`, `AmbientLuxStatus`, manual override, privacy request, cell voltage/current, junction temperature, NVM tint curve. |
| **Outputs** | `TintLevel`, LIN driver voltage/counter frames, fast-discharge request, `TintFaultBitmap`, `Dem` events. |
| **Scheduling** | 20 ms cyclic runnable in QM partition, spatially/temporally separated from any ASIL safety partition for FFI; WCET <=30 % of period *(illustrative)* [Ref 1]. |
| **Calibration** | Glare-to-transmittance map, ramp rate, hysteresis, voltage/current limits, insulation threshold, discharge time *(illustrative)*; verified with ISO 11983 switching-time and switching-cycle methods [Ref 2]. |
| **Failure modes / DTC / UDS** | HV tint driver fault `B2218-01` *(illustrative)*; insulation leakage `B2218-02` *(illustrative)*; ramp stall `B2218-03` *(illustrative)*; thermal cut-back `B2218-04` *(illustrative)*; read via `0x19`, clear via `0x14`, tint learn via `0x31` [Ref 8]. |

---

### 5.2 `SWC-SG-AMBIENT-IN` — Ambient and Glare Sensor Acquisition

**Responsibility.** Acquire forward ambient and rear-facing glare sensors over LIN, cross-check `AmbientLux` from `ECU-BD-RLS`, apply checksum/counter and range plausibility and publish `GlareDifferential` with explicit validity to `SWC-SG-TINT-RAMP` [Ref 4, Ref 5].

**Implements**: `SWE1-SG-001`, `REQ-SG-FN-001`, `REQ-SG-IF-002`. **Status**: Approved.

#### 5.2.1 Block architecture

```mermaid
flowchart LR
  FWD["Forward ambient LIN sensor"] --> CHK["Checksum counter range check"]
  REAR["Rear-facing glare LIN sensor"] --> CHK
  RLS["AmbientLux from ECU-BD-RLS"] --> CMP["Cross-sensor plausibility"]
  CHK --> CMP
  NVM["NVM sensor offsets"] --> CMP
  CMP --> GLARE["GlareDifferential and validity"]
  CMP --> DEM["Dem sensor fault reporting"]
  WDG["SBC watchdog"] --> CHK
```

Traces: `REQ-SG-FN-001`, `REQ-SG-FN-003`, `REQ-SG-IF-002`.

#### 5.2.2 Decision flowchart

```mermaid
flowchart TD
  START["20 ms sensor runnable entry"] --> CRC["NVM offsets CRC valid"]
  CRC -->|"No"| INVALID["Publish invalid flag and Dem"]
  CRC -->|"Yes"| LIN["LIN checksum and payload counter OK"]
  LIN -->|"No"| INVALID
  LIN -->|"Yes"| RANGE["Ambient and glare within calibrated range"]
  RANGE -->|"No"| INVALID
  RANGE -->|"Yes"| PL["RLS AmbientLux plausible vs local forward sensor"]
  PL -->|"No"| CONS["Hold conservative clear or last safe tint"]
  PL -->|"Yes"| PUB["Publish GlareDifferential validity true"]
  INVALID --> DEM["Dem sensor fault with snapshot"]
  CONS --> DEM
```

Traces: `REQ-SG-SF-003`, `REQ-SG-DI-002`; plausibility band *(illustrative)*.

#### 5.2.3 Interaction sequence (RLS plausibility mismatch)

```mermaid
sequenceDiagram
  participant "ECU-BD-RLS" as RLS
  participant "Local ambient and glare sensors" as HW
  participant "SWC-SG-AMBIENT-IN" as AMB
  participant "SWC-SG-TINT-RAMP" as RAMP
  participant "Dem" as DEM
  RLS-->>AMB: "AmbientLux with checksum and counter"
  HW-->>AMB: "Forward ambient and rear glare frames"
  AMB->>AMB: "Cross-sensor plausibility mismatch"
  AMB->>RAMP: "Validity false, inhibit darker tint"
  AMB->>DEM: "Dem plausibility fault with lux snapshot"
  RAMP->>RAMP: "Hold conservative state or clear"
```

Traces: `REQ-SG-FN-003`, `REQ-SG-DI-002`, `REQ-SG-IF-003`.

#### 5.2.4 State machine

```mermaid
stateDiagram-v2
  state "SENS_INIT" as INIT
  state "SENS_VALID" as VALID
  state "SENS_DEGRADED" as DEG
  state "SENS_INVALID" as INVALID
  [*] --> INIT
  INIT --> VALID: "NVM offsets and LIN frames valid"
  INIT --> INVALID: "NVM or LIN invalid"
  VALID --> DEG: "Cross-sensor plausibility warning"
  DEG --> VALID: "Plausibility restored"
  VALID --> INVALID: "Checksum counter or range failure"
  DEG --> INVALID: "Persistent disagreement"
  INVALID --> VALID: "Frames recovered and offsets verified"
```

Traces: `REQ-SG-FN-001`, `REQ-SG-SF-003`.

#### 5.2.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | Forward ambient LIN frame, rear glare LIN frame, `AmbientLux` from `ECU-BD-RLS`, NVM sensor offsets, LIN checksum/counter status. |
| **Outputs** | `GlareDifferential`, `AmbientLuxStatus`, validity flag, `Dem` events. |
| **Scheduling** | 20 ms cyclic runnable in QM partition; WCET <=30 % of period *(illustrative)* [Ref 1]. |
| **Calibration** | Sensor offsets/gain, plausibility band, LIN frame timeout *(illustrative 150 ms)*, glare hysteresis [Ref 4, Ref 7]. |
| **Failure modes / DTC / UDS** | Forward sensor fault `B2218-05` *(illustrative)*; rear glare sensor fault `B2218-06` *(illustrative)*; RLS plausibility `B2218-07` *(illustrative)*; LIN timeout `U0140` *(illustrative)*; read via `0x19`, clear via `0x14`, offset learn via `0x31` [Ref 8]. |

---

### 5.3 `SWC-SG-DIAG` — UDSonLIN Gateway, Calibration and Coding

**Responsibility.** Gateway UDS/UDSonLIN requests to tint and sensor responders, manage CRC-protected variant coding and tint calibration with `0x27`/`0x29` authentication gates, and store Dem snapshots [Ref 8, Ref 9].

**Implements**: `SWE1-SG-001`, `REQ-SG-DI-001`, `REQ-SG-CF-001`. **Status**: Approved.

#### 5.3.1 Block architecture

```mermaid
flowchart LR
  DCM["Dcm UDS L5 to L7"] --> AUTH["0x27 SecurityAccess or 0x29 Authentication"]
  AUTH --> GW["UDSonLIN 0x3C and 0x3D gateway"]
  CFG["LDF NAD and tint calibration NVM"] --> GW
  GW --> LIN["LIN tint driver and sensor responders"]
  GW --> CAL["0x31 tint and offset calibration"]
  CAL --> NVM["Checksummed NVM result"]
  GW --> DEM["Dem and FiM"]
  SEC["Security event to ECU-SY-SEC"] --> DEM
```

Traces: `REQ-SG-DI-001`, `REQ-SG-DI-003`, `REQ-SG-SE-002`.

#### 5.3.2 Decision flowchart

```mermaid
flowchart TD
  START["50 ms diagnostic runnable"] --> CRC["LDF NAD and coding CRC valid"]
  CRC -->|"No"| SAFE["Fail-clear coding and Dem"]
  CRC -->|"Yes"| REQ["UDS request pending"]
  REQ -->|"No"| OUT["Publish DiagStatus"]
  REQ -->|"Yes"| GATE["Protected write or routine requires 0x27 or 0x29"]
  GATE -->|"Failed"| NEG["Negative response and security event"]
  GATE -->|"Passed"| SEG["Segment 0x3C and 0x3D to target NAD"]
  SEG --> RESP["Store checksummed calibration or DTC snapshot"]
  RESP --> OUT
  NEG --> OUT
  SAFE --> OUT
```

Traces: `REQ-SG-DI-001`, `REQ-SG-SE-002`, `REQ-SG-CF-002`.

#### 5.3.3 Interaction sequence (authenticated tint-curve calibration)

```mermaid
sequenceDiagram
  participant "Tester" as TST
  participant "Dcm on ZCU-FL" as DCM
  participant "SWC-SG-DIAG" as DIAG
  participant "Tint driver NAD" as DRV
  participant "Dem" as DEM
  TST->>DCM: "UDS 0x27 or 0x29 authentication"
  DCM-->>TST: "Positive response"
  TST->>DCM: "UDS 0x31 tint curve and switching-cycle health"
  DCM->>DIAG: "Gated routine request"
  DIAG->>DRV: "UDSonLIN 0x3C segmented request"
  DRV-->>DIAG: "UDSonLIN 0x3D segmented response"
  DIAG->>DEM: "Store calibration result and checksum in NVM"
  DIAG-->>DCM: "Routine positive response"
```

Traces: `REQ-SG-DI-002`, `REQ-SG-DI-003`, `REQ-SG-SE-002`.

#### 5.3.4 State machine

```mermaid
stateDiagram-v2
  state "DIAG_IDLE" as IDLE
  state "AUTH_GATE" as AUTH
  state "GATEWAY_ACTIVE" as GW
  state "CAL_RUN" as CAL
  state "DIAG_SAFE" as SAFE
  [*] --> IDLE
  IDLE --> AUTH: "Protected diagnostic request"
  AUTH --> GW: "Authentication positive"
  AUTH --> SAFE: "Authentication failed, log event"
  GW --> CAL: "0x31 routine addressed"
  CAL --> IDLE: "Result checksummed in NVM"
  GW --> IDLE: "S3Server timeout"
  SAFE --> IDLE: "Fail-clear coding restored"
```

Traces: `REQ-SG-CF-001`, `REQ-SG-DI-003`, `REQ-SG-SE-003`.

#### 5.3.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `Dcm` requests, authentication status, LDF/NAD map, NVM coding and tint curves, LIN responder responses. |
| **Outputs** | UDSonLIN `0x3C` frames, routine results, checksummed NVM, `Dem` events, security events to `ECU-SY-SEC`. |
| **Scheduling** | 50 ms cyclic runnable in QM partition; UDS gateway in 10 ms diagnostic task; WCET <=30 % of period *(illustrative)* [Ref 1, Ref 8]. |
| **Calibration** | NAD map, P2Server 50 ms / P2* 5000 ms / S3Server 5000 ms *(illustrative)*, tint-curve checksum and fail-clear defaults [Ref 8]. |
| **Failure modes / DTC / UDS** | Coding CRC `B2218-08` *(illustrative)*; NAD collision `B2218-09` *(illustrative)*; LIN responder timeout `U0140` *(illustrative)*; read via `0x19`, clear via `0x14`, calibration via `0x31` [Ref 5, Ref 8]. |

---

### 5.4 SWE.4 code-level design guard (illustrative C pattern)

```c
#include <stdint.h>
/* MISRA C:2025 / CERT C: static storage, bounded loops, explicit init */
#define SG_CLEAR_OK        UINT16_C(0xA55Cu)
#define SG_CLEAR_INVERSE   UINT16_C(0x5AA3u)

typedef struct {
    uint16_t ok;
    uint16_t inverse;
    uint8_t  e2e_state;
    uint8_t  secoc_state;
    uint8_t  driver_fault;
} Sg_TintEnableType;

static Sg_TintEnableType g_sg_tint = {
    SG_CLEAR_OK, SG_CLEAR_INVERSE, 0u, 0u, 1u
};

uint8_t Sg_IsTintEnableValid(const Sg_TintEnableType *p)
{
    uint8_t ret = 0u;
    if ((p != NULL) && (p->ok == SG_CLEAR_OK) &&
        (p->inverse == SG_CLEAR_INVERSE) &&
        (p->e2e_state == 0u) && (p->secoc_state == 0u) &&
        (p->driver_fault == 0u)) {
        ret = 1u;
    }
    return ret;
}
/* On any invalid E2E/SecOC, sensor, insulation, thermal or driver fault:
   invalidate the tint enable word, discharge to clear (0 V),
   and call Dem_SetEventStatus. */
```

Traces: `REQ-SG-SF-002`, `REQ-SG-SF-003`, `REQ-SG-SE-001`; pattern aligned with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §7.

---

## 6. Failure Mode, DTC/UDS and Diagnostics Summary

| Failure mode | Detection mechanism | Safe state | DTC *(illustrative)* | UDS service | Trace |
|---|---|---|---|---|---|
| HV tint driver / insulation leakage | Current and insulation-resistance monitor | Fast discharge to clear (0 V) | `B2218-01`, `B2218-02` | `0x19`, `0x31` switching-cycle health | `REQ-SG-FN-003`, [Ref 2] |
| Ramp stall / cell over-temperature | Cell voltage vs charge budget, die temperature | Discharge to clear, automatic dimming off | `B2218-03`, `B2218-04` | `0x22` temperature DID | `REQ-SG-EN-003` |
| Forward ambient or rear glare sensor fault | Checksum/counter, range and RLS plausibility | Inhibit darker tint, hold conservative state or clear | `B2218-05`..`B2218-07` | `0x19` snapshot, `0x31` offset learn | `REQ-SG-FN-003` |
| Coding or LDF/NAD CRC invalid | Double-buffer CRC compare | Fail-clear coding, automatic dimming off | `B2218-08`, `B2218-09` | `0x31` restore calibration | `REQ-SG-CF-001` |
| LIN responder timeout | Commander schedule watchdog | Fail-clear, Dem event | `U0140` | `0x19`, UDSonLIN `0x3C`/`0x3D` | `REQ-SG-DI-001` |
| SecOC replay / MAC mismatch | Freshness counter + MAC verify at PduR | Reject PDU, clear tint, security event | `U0100` | `0x19`, `0x27` gate for writes | `REQ-SG-SE-001` |

---

## Reality Cross-Check

- **QM classification and visibility trade-off.** The catalogue assigns QM to `ECU-BD-SG` [catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §5; no ASIL is claimed. Electrochromic dimming reduces discomfort glare but also reduces visual performance approximately linearly with log reflectivity, and discomfort glare is not fully predicted by eye-point illumination [Ref 6]. Therefore fail-clear and human-factors validation (ISO 15005 dialogue management where manual tint controls exist) are the appropriate controls, with ISO 21448:2022 SOTIF review for unintended darkening *(assumption)* [Ref 12, Ref 13].
- **Optical qualification is standards-based, not assumed.** ISO 11983:2025 defines laboratory test methods for regular luminous transmittance, switching time, haze, insulation resistance, humidity, low temperature, colour uniformity, switching cycles and radiation durability of electro-switchable glazing [Ref 2]; GB/T 46023.1-2025 (published 2025-08-01, effective 2026-02-01) covers organic electrochromic glazing for road vehicles [Ref 3]. No numeric switching-time or transmittance limit is claimed here without a project-specific cell datasheet; ramp rate and voltage limits are *(illustrative)*.
- **Electrochromic drive physics.** Electrochromic coating is clear at zero applied voltage and darkens with applied voltage; the large charge required for large-area cells drives the choice of a controlled capacitive-load amplifier and fast discharge path [Ref 4, Ref 5]. This is the reason fail-clear is an active discharge circuit rather than a passive digital disable.
- **AUTOSAR CP mechanism precision.** E2EXf is invoked by the RTE over a QM black channel and the SWC must evaluate the return code [Ref 1]; SecOC is at PduR with CSM and a Freshness Manager; Dcm is network-independent at OSI layers 5–7 [Ref 8]. `0x27` is SecurityAccess (seed/key) and `0x29` is Authentication (certificate/PKI based) in ISO 14229-1:2026 [Ref 8].
- **Logical function vs persistent smart mirror (G-02, G-11).** Auto-dimming mirrors commonly persist as edge modules with local ambient/glare sensors and electrochromic drivers; ZCU failover cannot hot-swap the tint driver power stage without duplicated hardware [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-02, G-11.
- **Parked current (G-01) and electrical scope.** Superseded mA-class 01c targets are replaced by <100 µA per 12 V ECU *(sourced OEM target)* measured with LV 124 E-19 after 2 h soak, with periodic ambient sensing budgeted separately [Ref 11, G-01]. ISO 16750-2:2023 excludes EMC [Ref 10]; LV 124 Part I is not an EMC standard; CISPR 25, ISO 11452 and UN R10 apply separately. UN R156 01 series (in force 2026-06-04) governs signed A/B updates and anti-rollback [Ref 9].
- **Open calibration ledger.** OEM QM/HARA confirmation; glare-to-transmittance map, hysteresis and ramp rate; ISO 11983 switching-time and switching-cycle acceptance; insulation-resistance threshold and discharge time; µA sleep allocation and ambient wake duty [G-01]; LDF/NAD map [G-10]; production DID/RID/DTC numbers; 24 V supply-code qualification; HMI manual-override dialogue validation.

---

## References

1. AUTOSAR. [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf), [AUTOSAR_CP_SWS_E2ETransformer R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) and [AUTOSAR_CP_SWS_SecureOnboardCommunication R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) (accessed 2026-12-26).
2. ISO. [ISO 11983:2025 — Road vehicles, safety glazing materials — Test methods for electro-switchable glazing](https://www.iso.org/standard/83980.html) (accessed 2026-12-26).
3. GB/T 46023.1-2025. [Smart glazing used on road vehicles — Part 1: Organic electrochromic glazing (published 2025-08-01, effective 2026-02-01)](https://std.samr.gov.cn/gb/search/gbDetailed?id=3B46A026CBDF469CE06397BE0A0AEEB8) (accessed 2026-12-26).
4. Clemson University Vehicular Electronics Laboratory. [Auto-Dimming Mirrors — ambient light and rear-facing glare sensor architecture](https://cecas.clemson.edu/cvel/auto/systems/auto-dimming-mirror.html) (accessed 2026-12-26).
5. SAE. [Technical Paper 910822 — Rearward Vision, Driver Confidence, and Discomfort Glare Using an Electrochromic Rearview Mirror (DOI 10.4271/910822)](https://legacy.sae.org/publications/technical-papers/content/910822/) (accessed 2026-12-26).
6. SAE. [Technical Paper 910822 — visual performance vs reflectivity and discomfort glare findings](https://legacy.sae.org/publications/technical-papers/content/910822/) (accessed 2026-12-26).
7. LIN-CiA. [LIN 2.2A specification](https://lin-cia.org/fileadmin/microsites/lin-cia.org/resources/documents/LIN_2.2A.pdf); ISO. [ISO 17987-3:2025 — LIN protocol specification](https://www.iso.org/standard/85127.html) (accessed 2026-12-26).
8. ISO. [ISO 14229-1:2026 — Unified diagnostic services application layer](https://www.iso.org/standard/87962.html), [ISO 14229-7:2022 — UDSonLIN](https://www.iso.org/standard/81381.html) and [ISO 14229-7 sample (0x3C/0x3D, NAD)](https://cdn.standards.iteh.ai/samples/61221/bad8039520e34b67b92d9f6150f0a100/ISO-14229-7-2015.pdf) (accessed 2026-12-26).
9. UNECE. [UN Regulation No. 156, 01 series (software updates and SUMS, in force 2026-06-04)](https://unece.org/vehicles-standards/un-regulation-no-156-software-updates-and-software-update-management-system) and [UN R155 cybersecurity](https://unece.org/vehicles-standards/un-regulation-no-155-cybersecurity-and-cybersecurity-management-system) (accessed 2026-12-26).
10. ISO. [ISO 16750-2:2023 — environmental conditions and testing, Part 2: Electrical loads](https://www.iso.org/standard/76119.html) (accessed 2026-12-26).
11. LV 124. [Electric and electronic components in motor vehicles up to 3.5 t — Part I: Electrical requirements and tests (E-01..E-23)](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) and [low quiescent-current automotive design note SSZT115 (<100 µA per 12 V ECU target)](https://www.ti.com/lit/ta/sszt115/sszt115.pdf) (accessed 2026-12-26).
12. ISO. [ISO 15005:2017 — Road vehicles, ergonomic aspects of transportation and control systems — Dialogue management principles](https://www.iso.org/standard/69238.html) (accessed 2026-12-26).
13. ISO. [ISO 21448:2022 — Road vehicles, safety of the intended functionality (SOTIF)](https://www.iso.org/standard/77490.html) (accessed 2026-12-26).
14. ISO. [ISO 26262 road vehicles — functional safety series](https://www.iso.org/publication/PUB200262.html) (accessed 2026-12-26).

**Repository baseline (relative links, accessed 2026-12-26):** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [Canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 01c architecture](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md) · [D4 domain derivation](../domains/04-body-comfort-lighting.md) · [D4 web-evidence reality cross-check](../web-evidence/04-body-comfort-lighting.md).

