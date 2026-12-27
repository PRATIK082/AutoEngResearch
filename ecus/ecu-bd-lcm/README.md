# ECU-BD-LCM ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-lcm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-lcm.md).

# ECU-BD-LCM — Lighting Control Module: Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-BD-LCM` · **Canonical name:** Lighting Control Module · **Domain:** D4 — Body, Comfort & Lighting  
**Layer:** `01d` living engineering handbook · **Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Catalogue anchor:** `WEB-A17`, hosted in `ZCU-FL` / `ZCU-RR`, `S32K3` SoC class, LIN + CAN FD, ASIL-B *(illustrative pending OEM HARA)*, placement `ZCU` ([canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) section 5).  
**Baselines:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [D4 V-Model derivation](../domains/04-body-comfort-lighting.md) · [D4 web reality cross-check](../web-evidence/04-body-comfort-lighting.md) · [D4 01c architecture](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md).

**Evidence convention.** Every numeric value is either tied to a cited URL in [References](#references) (all accessed 2026-12-26) or explicitly marked *(illustrative)* / *(assumption)*. UN R48 timing/photometric limits and SAE J3069 ADB adaptation time are **normative/sourced**; catalogue ASIL-B, E2E control-plane cycle, LIN timeouts and all DTC hex codes are *(illustrative)* pending OEM HARA, TARA and diagnostic specification [Ref 8, Ref 9].

---

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-BD-LCM` is the **logical exterior lighting policy and timing function** hosted in `ZCU-FL` with `ZCU-RR` regional mirror for rear lamp switching; high-current LED matrix drivers, thermal derating and levelling steppers remain inside each headlamp assembly (`ECU-BD-HLD-L/R`), while lamp on/off, regulatory flash timing, ADB shading allocation and telltale requests consolidate into the ZCU [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1.2 (gap G-05). It never owns interior courtesy lamps or emergency crash unlock.

1. **Boot and lamp default.** HSM-verified A/B slot boots AUTOSAR CP; on corrupt NVM or reset, lamp drivers hold a defined fail-safe pattern (position lamps/low beam where legal, all other outputs off) and report Dem [Ref 3, Ref 4].
2. **Wake qualification.** Light stalk, brake, hazard switch, LIN wake pulse (250 µs–5 ms, normative [Ref 5]) or CAN FD partial-networking wake qualifies in the SBC; hazard remains operable when propulsion cannot be started [Ref 1].
3. **Authority and message validation.** CAN FD lamp/ADB/brake/speed I-PDUs are checked by SecOC (MAC + freshness via PduR/CSM) and E2EXf (CRC/counter/Data-ID via RTE); ADB control-plane timeout falls back to basic passing beam [Ref 6, Ref 7].
4. **Regulatory lamp timing.** `SWC-LCM-TURN-HAZ` enforces direction-indicator/hazard 90 ± 30 flashes/min, ≤1 s from control to emission and ≤1.5 s to first extinction, simultaneous stop lamps, and emergency stop signal 4.0 ± 1.0 Hz in phase only above 50 km/h with emergency braking signal [Ref 1].
5. **Automatic low beam and manual override.** `SWC-LCM-LAMP-CTRL` applies UN R48 Annex 13 (<1,000 lx ON within 2 s; >7,000 lx OFF after 5–300 s) and guarantees manual LOW selection and AUTO engagement at all times [Ref 1, Ref 4].
6. **ADB allocation and cut-off.** `SWC-LCM-ADB-ROUTE` distributes E2E-protected `AdbShadingMask` to `ECU-BD-HLD-L/R`, switches adaptive main beam OFF above 7,000 lx ambient, and respects ≤2.5 s sudden-appearance adaptation (SAE J3069; ~1.1 s measured in NHTSA-cited test) [Ref 1, Ref 2, Ref 3].
7. **Lamp supervision and telltales.** `SWC-LCM-DIAG` monitors open load, short to ground/battery, overtemperature, LIN node discovery/auto-addressing and E2E loss, isolating only the failed channel while requesting UN R121-compliant telltales [Ref 1, Ref 4].
8. **Sleep and update lifecycle.** After all lamp requests release, LIN go-to-sleep (`0x3C`, first byte `0x00`) and µA-class sleep apply [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-01. A/B updates preserve fail-safe lamp defaults and RXSWIN compatibility per UN R156 01 series [Ref 10].

### 1.2 Placement gate G1–G5 decision

| Gate | Canonical decision rule | `ECU-BD-LCM` verdict and evidence |
|---|---|---|
| **G1** | ASIL-D / FTTI < 20 ms / direct safety actuator loop at edge | **Conditional local safety island.** Stop-lamp and indicator timing is executed in `ZCU-FL` with local fail-safe driver fallback within 100 ms *(illustrative)*; matrix driver thermal and optical cut-off stays inside the headlamp assembly [D4 derivation](../domains/04-body-comfort-lighting.md) §1. |
| **G2** | Regional I/O, power distribution, local actuation | **Primary placement.** Regional high-side lamp power switching and LIN commander for lamp nodes are hosted in `ZCU-FL` / `ZCU-RR` ([catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §5). |
| **G3** | Fusion, optimisation, graphics, cloud/OTA orchestration | **Client only.** ADB object/shading computation is contributed by `HPC-ADAS`; `ECU-BD-LCM` checks plausibility, regulatory cut-offs and timing before issuing lamp commands. |
| **G4** | Redundancy, portability, failover across hardware | **Active policy mirror.** `ZCU-RR` mirrors rear lamp and turn/hazard timing policy; I/O failover requires redundant power stages and is not assumed [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-11. |
| **G5** | Certified supplier black box, legacy validated binary | **Persistent headlamp drivers.** Matrix LED driver and levelling ECUs remain local supplier edge nodes; new lighting policy integrates at the ZCU boundary *(assumption)*. |

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation |
|---|---|
| **Host** | `ZCU-FL` primary, `ZCU-RR` rear-lamp mirror; `ECU-BD-HLD-L/R` matrix headlamp edge drivers; LIN lamp nodes per variant *(catalogue + G-02/G-05)*. |
| **SoC class** | `S32K3` automotive MCU class *(catalogue baseline)* with HSM, lockstep core pair and SBC watchdog *(assumption)*. |
| **Software stack** | AUTOSAR CP R24-11 [Ref 7]: Application SWCs → RTE → `Com`, `PduR`, `CanIf`, `LinIf`, `LinSM`, `CanTp`, `LinTp`, `SecOC`, `E2EXf`, `Dcm` and `Dem`, `NvM`, `WdgM`, `FiM` → MCAL (`Mcu`, `Pwm`, `Adc`, `Dio`, `Gpt`, `Can`, `Lin`). |
| **Networks** | CAN FD zone/trunk (ISO 11898-1/-2, little-endian payloads unless a service contract states otherwise), LIN 2.2A / ISO 17987 1–20 kbit/s (19.2 kbit/s typical), 1–8 data bytes, PID parity, enhanced checksum for 2.x signal frames and classic checksum for `0x3C`/`0x3D` diagnostic frames; auto-addressing via ISO 17987-1 where daisy-chained lamp nodes are used [Ref 5, Ref 4]. |
| **Supply envelope (12 V)** | ISO 16750-2:2023 code A 6–16 V continuous, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage and load-dump class A or B per vehicle architecture [Ref 11]; essential stop/indicator/position lamps retained above 6.5 V keep-alive *(illustrative)* [Ref 4]. |
| **Quiescent current** | Sourced target <100 µA per 12 V always-on ECU [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-01; LV 124 E-19 ≤ 0.1 mA averaged over 12 h at `T <= 40 °C` [Ref 12]; lamp outputs and drivers OFF within 2 s of sleep entry [Ref 4]. |
| **Thermal / EMC** | LED driver derate/shutdown on overtemperature inside headlamp/lamp nodes *(150 °C warning / 175 °C shutdown typical from public driver data, illustrative)*; ISO 16750-2 excludes EMC, so CISPR 25, ISO 11452 and UN R10 apply separately [Ref 11]. |
| **Safety / security** | ASIL-B *(illustrative pending OEM HARA)* for low-beam output, turn-indicator and ADB deactivation; ISO 21448:2022 SOTIF for ADB glare and automatic-lighting misclassification; ISO/SAE 21434 TARA for SecOC and `0x27`/`0x29` diagnostic gates [Ref 8, Ref 9]. |

### 1.4 Variant applicability

| Variant | `ECU-BD-LCM` configuration delta *(assumption)* | Effect on SWCs |
|---|---|---|
| `VAR-CEV-001` (compact EV) | Basic low/high beam, DRL, stop/turn/position/hazard, no ADB or ESS, manual light switch RLS optional | `SWC-LCM-ADB-ROUTE` disabled by coding gate; 2 LIN lamp NADs |
| `VAR-PSUV-001` (premium SUV) | ADB matrix allocation, ESS, welcome/goodbye courtesy, automatic low beam, rear lamp mirror | Full 4 SWCs active; 20 ms ADB E2E control-plane *(illustrative)* |
| `VAR-CVAN-001` (commercial van) | 24 V code E, reinforced stop/indicator duty, trailer lamp interlock, simplified auto-light | 24 V qualification [Ref 11]; market-coded ESS and trailer telltale policy |

### 1.5 Diagram — zonal lighting and headlamp edge topology

```mermaid
flowchart TD
  SW["Light stalk and hazard switch"] --> BCM["ECU-BD-BCM power and door state"]
  BCM -->|"CAN FD SecOC and E2E"| LCTL["SWC-LCM-LAMP-CTRL"]
  RLS["ECU-BD-RLS AmbientLux LIN"] --> LCTL
  HPC["HPC-ADAS AdbShadingMask and ESS"] -->|"CAN FD E2E and SOME/IP"| ADB["SWC-LCM-ADB-ROUTE"]
  BRK["ECU-CH-ESC brake and speed"] -->|"CAN FD E2E"| THZ["SWC-LCM-TURN-HAZ"]
  LCTL --> ADB
  ADB --> HLD["ECU-BD-HLD-L and ECU-BD-HLD-R matrix drivers"]
  LCTL --> OUT["Regional high-side lamp outputs"]
  THZ --> OUT
  OUT --> DIAG["SWC-LCM-DIAG"]
  HLD -->|"LampFaultBitmap and thermal status"| DIAG
  DIAG --> DEM["Dcm and Dem with UDSonLIN gateway"]
  DIAG --> IC["ECU-IF-ICU telltale request"]
  TEST["Authorised tester via DoIP"] --> DEM
```

Traces: `REQ-BODY-EXT-011`, `REQ-BODY-EXT-016`, `REQ-BODY-EXT-041`, `REQ-BD-FN-005`.

### 1.6 Diagram — regulatory timing monitor and power/signal path

```mermaid
flowchart LR
  CMD["Indicator and stop and ADB requests"] --> VAL["E2EXf and SecOC validation"]
  VAL --> TIM["90 +/- 30 per min flash generator"]
  VAL --> ESS["ESS gate speed above 50 km/h"]
  VAL --> ADBVAL["ADB plausibility and 7000 lx cut-off"]
  TIM --> MON["1 s ON and 1.5 s extinction watchdog"]
  ESS --> MON
  ADBVAL --> FALL["Fail to basic passing beam on timeout"]
  MON --> DRV["Lamp high-side and CAN FD headlamp commands"]
  FALL --> DRV
  DRV --> LOAD["Stop turn hazard position low and high beam"]
  LOAD --> SENSE["Current and temperature feedback"]
  SENSE --> FAULT["Open short thermal classifier"]
  FAULT --> DRV
  FAULT --> DEM["Dem event and telltale request"]
```

Traces: `REQ-BODY-EXT-016`, `REQ-BODY-EXT-041`, `REQ-BODY-EXT-035`; 90 ± 30/min, ≤1 s ON / ≤1.5 s extinction, ESS 4 ± 1 Hz >50 km/h and 7,000 lx normative [Ref 1, Ref 2].

---

## 2. Use-Case Catalogue (6 `UC-LCM-*`)

All timing values are *(illustrative)* unless a cited standard supplies a normative limit.

| ID | Use case | Trigger and preconditions | Lead SWC | Safety / priority *(illustrative)* | Observable outcome | Trace |
|---|---|---|---|---|---|---|
| `UC-LCM-01` | Automatic low beam and RLS fault fallback | Switch AUTO, valid `AmbientLux` LIN frame; or RLS implausible beyond the coded supervision timeout (60 ms or 1 s, profile-dependent per [ECU-BD-RLS](./ecu-bd-rls.md)) | `SWC-LCM-LAMP-CTRL`, `SWC-LCM-DIAG` | ASIL-B output / QM auto | ON ≤2 s below 1,000 lx, OFF 5–300 s above 7,000 lx; on RLS loss fail-to-ON low beam with manual override retained | `REQ-BODY-EXT-011`, `REQ-BODY-EXT-036`, `REQ-BODY-EXT-037` |
| `UC-LCM-02` | Direction indicator and hazard timing | Stalk turn or hazard switch, power mode valid including propulsion OFF for hazard | `SWC-LCM-TURN-HAZ` | ASIL-B *(illustrative)* | 90 ± 30 flashes/min, ≤1 s to emission, ≤1.5 s to extinction, telltale or frequency change on single-lamp failure | `REQ-BODY-EXT-016`, `REQ-BODY-EXT-017`, `REQ-BODY-EXT-041` |
| `UC-LCM-03` | Emergency stop signal | Emergency braking signal from `ECU-CH-ESC` and vehicle speed >50 km/h | `SWC-LCM-TURN-HAZ` | ASIL-B *(illustrative)* | All stop lamps flash in phase at 4.0 ± 1.0 Hz; suppressed at ≤50 km/h or when hazard active | `REQ-BODY-EXT-041`, `REQ-BD-FN-005` |
| `UC-LCM-04` | ADB shading allocation and 7,000 lx cut-off | Valid E2E `AdbShadingMask`, ambient ≤7,000 lx, headlamps ON | `SWC-LCM-ADB-ROUTE` | ASIL-B *(illustrative)* / SOTIF | Shading mask routed to HLD-L/R within 20 ms *(illustrative)*; ADB OFF above 7,000 lx and on E2E timeout 100 ms → passing beam | `REQ-BD-FN-005`, `REQ-BODY-EXT-043` |
| `UC-LCM-05` | Lamp open/short and thermal derate with telltale | Lamp output current/temperature fault or HLD `LampFaultBitmap` | `SWC-LCM-DIAG` | ASIL-B *(illustrative)* | Isolate failed channel, keep remaining lamps ON, request UN R121 telltale within 200 ms *(illustrative)*, store DTC snapshot | `REQ-BODY-EXT-022`, `REQ-BODY-EXT-033`, `REQ-BODY-EXT-035` |
| `UC-LCM-06` | LIN lamp discovery and secured diagnostic override | Power-on reset / lamp replacement or authorised `0x2F`/`0x31` tester request | `SWC-LCM-DIAG` | QM / security-critical | Verify expected node count and order within 500 ms *(illustrative)*; `0x27`/`0x29` gate + standstill; return control on session end | `REQ-BODY-EXT-031`, `REQ-BODY-EXT-045` |

---

## 3. Mandatory Requirement Types (8 structured tables, 24 rows)

Every row follows the eight-column contract of [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and cites canonical existing IDs. `REQ-LCM-*` IDs are dossier-local derivations that **trace to** (never replace) canonical `REQ-BODY-EXT-*`, `REQ-BD-*` and `REQ-BODY-SYS-*` IDs.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-LCM-FN-001` | SYS.1 | The LCM shall flash direction indicators and hazard lamps in phase at **90 ± 30 flashes/min**, emit light within **≤1 s** of control operation and reach first extinction within **≤1.5 s**, and on single-lamp failure (other than short circuit) keep remaining lamps flashing and extinguish/stop/change the frequency of the operating tell-tale [Ref 1]. | Regulatory signalling and failure indication. | ASIL-B *(illustrative)* | `REQ-BODY-EXT-016`, `REQ-BODY-EXT-017`, `REQ-BODY-EXT-041` | HIL flash-rate and activation-timing test, bench fault injection, vehicle witness | `UC-LCM-02` |
| `REQ-LCM-FN-002` | SWE.1 | With switch AUTO and valid RLS data, the LCM shall switch low beam ON within **≤2 s below 1,000 lx** and OFF after **>5 s and ≤300 s above 7,000 lx** (UN R48 Annex 13); on RLS fault exceeding the coded frame-age supervision timeout (60 ms in the 20 ms / 60 ms profile or 1 s in the 100 ms / 1 s profile, selected by `REQ-RLS-CF-002` in [ECU-BD-RLS](./ecu-bd-rls.md)) it shall fail-to-ON low beam in AUTO while manual LOW/OFF and AUTO re-engagement remain possible at all times [Ref 1, Ref 4]. | Preserve legal visibility and fail safe rather than dark. | ASIL-B *(illustrative output)* / QM auto | `REQ-BODY-EXT-011`, `REQ-BODY-EXT-012`, `REQ-BODY-EXT-036`, `REQ-BODY-EXT-037` | Light-chamber and tunnel test, HIL RLS timeout injection | `UC-LCM-01` |
| `REQ-LCM-FN-003` | SWE.1 | The LCM shall switch all stop lamps ON simultaneously, activate ESS **4.0 ± 1.0 Hz in phase only above 50 km/h** with an emergency braking signal and suppress ESS when hazard is active; where ADB is fitted it shall switch adaptive main beam OFF above **7,000 lx** and on E2E/control-signal loss fall back to basic passing beam [Ref 1, Ref 2, Ref 3]. | Timely deceleration signalling and glare prevention. | ASIL-B *(illustrative)* | `REQ-BODY-EXT-019`, `REQ-BODY-EXT-041`, `REQ-BODY-EXT-043`, `REQ-BD-FN-005` | Track braking witness, HIL speed/signal sweep, ADB E2E fault test | `UC-LCM-03`, `UC-LCM-04` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-LCM-PT-001` | SYS.2 | ADB control-plane cycle 20 ms and E2E timeout 100 ms → fail to low beam, lamp fault detection ≤200 ms, telltale request ≤200 ms and node discovery ≤500 ms are *(illustrative engineering budgets)* distinct from seconds-scale UN R48 / SAE J3069 regulatory adaptation (≤2.5 s sudden appearance; ~1.1 s typical) [Ref 1, Ref 2, Ref 3, Ref 4]. | Separate control-plane timing from homologation timing. | ASIL-B *(illustrative)* | `REQ-BODY-EXT-022`, `REQ-BODY-EXT-031`, `REQ-BODY-EXT-035`, `HAZ-BD-001` | HIL fault-injection latency trace and SAE J3069 target-appearance bench | `UC-LCM-04`, `UC-LCM-05` |
| `REQ-LCM-PT-002` | SWE.2 | `SWC-LCM-TURN-HAZ` shall run in a 5 ms cyclic task and `SWC-LCM-LAMP-CTRL` / `SWC-LCM-ADB-ROUTE` / `SWC-LCM-DIAG` in a 10 ms task, WCET <= 30 % of each period *(illustrative)*; LIN 2.2A commander 19.2 kbit/s typical [Ref 5]. | Deterministic flash timing and ADB supervision. | ASIL-B *(illustrative)* | `REQ-BD-PT-003`, `REQ-BODY-EXT-016` | WCET measurement on target and LIN schedule audit | `UC-LCM-02`, `UC-LCM-04` |
| `REQ-LCM-PT-003` | NFR | LCM-attributable parked current shall target <100 µA per 12 V always-on ECU *(sourced target)* and LV 124 E-19 ≤ 0.1 mA averaged over 12 h at `T <= 40 °C` [Ref 12]; exterior lamp outputs OFF within 2 s *(illustrative)* of sleep entry [Ref 4]. | Prevent battery discharge with always-connected lamp nodes. | QM / P2 | `REQ-BODY-EXT-025`, `REQ-BODY-EXT-044`, `REQ-BD-PT-004` | LV 124 E-19 12 h soak and sleep-output trace | `UC-LCM-06` |

### 3.3 Safety requirements (ISO 26262 / SOTIF)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-LCM-SF-001` | HAZ / SYS.1 | Safety Goal: prevent loss of legal exterior lighting and signalling and prevent ADB glare under single-point faults; catalogue ASIL-B is *(illustrative pending OEM HARA)* [Ref 8, Ref 9]. | ISO 26262 concept-phase safety goal for visibility and glare. | ASIL-B *(illustrative)* | `HAZ-BD-001`, `REQ-BD-SF-001`, `REQ-BODY-EXT-013` | HARA/FTA/FMEA and ISO 26262-9 DFA review | `UC-LCM-01`, `UC-LCM-04` |
| `REQ-LCM-SF-002` | SYS.2 | TSR: lamp enable commands shall use dual-inverted storage with E2E CRC + counter + Data-ID verification before actuation, and an SBC/hardware cut-off path; safe state = compliant position/low beam where supply permits, remaining lamps operational on single-channel failure [Ref 4, Ref 9]. | Detect random/systematic faults and ensure FFI from QM comfort runnables [Ref 8]. | ASIL-B *(illustrative)* | `REQ-BD-SF-002`, `REQ-BODY-EXT-023`, `REQ-BODY-EXT-032` | Fault injection on E2E, dual-word, watchdog and lamp channel | `UC-LCM-02`, `UC-LCM-05` |
| `REQ-LCM-SF-003` | SWE.1 | SSR: absent ADB or sensor heartbeat shall **not** command high beam; a driver limp-home fail-safe pattern shall engage within 100 ms *(illustrative)* on SPI/UART or supply loss above 6.5 V keep-alive, and ISO 21448:2022 SOTIF shall cover ADB glare and automatic-light misclassification [Ref 4, Ref 9]. | Fail-safe rather than fail-dark or fail-glare. | ASIL-B *(illustrative)* / SOTIF | `REQ-BODY-EXT-023`, `REQ-BODY-EXT-032`, `REQ-BODY-EXT-043` | HIL bus/supply loss, light-chamber and SOTIF glare matrix | `UC-LCM-01`, `UC-LCM-04` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-LCM-SE-001` | SYS.2 | CAN FD lamp, shutdown and ADB shading command I-PDUs shall be protected by SecOC MAC + freshness via PduR/CSM and E2EXf via RTE; replay, MAC mismatch or freshness rollback shall be rejected without extinguishing required lamps [Ref 7]. | Prevent spoofed lamp-off or dazzling high-beam commands. | Security P1 *(assumption)* | `REQ-BD-SE-002`, `REQ-BODY-EXT-029` | SecOC replay and truncated-MAC negative test | `UC-LCM-01`, `UC-LCM-04` |
| `REQ-LCM-SE-002` | SWE.1 | Protected diagnostic writes (`0x2E` coding, `0x2F` output override, `0x31` self-test) and LIN auto-addressing/configuration frames shall require `0x27` SecurityAccess or `0x29` Authentication plus standstill below 5 km/h *(illustrative)*; diagnostic lamp override inhibited while moving [Ref 6]. | Prevent unauthorised lamp addressing, calibration or override. | Security P1 *(assumption)* | `REQ-BODY-EXT-031`, `REQ-BODY-EXT-045`, `REQ-BD-SE-003` | UDS negative-security and speed-interlock tests | `UC-LCM-06` |
| `REQ-LCM-SE-003` | SWE.2 | A/B software updates shall be signature-verified, preserve fail-safe lamp defaults on rollback, and verify RXSWIN compatibility where type-approval-relevant software changes (UN R156 01 series) [Ref 10]. | Secure update lifecycle and regulatory integrity. | Security P1 *(assumption)* | `REQ-SY-OTA-SEC-003`, `REQ-BD-CF-004` | Signed-rollback test and RXSWIN integrity audit | `UC-LCM-06` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-LCM-DI-001` | SYS.2 | The LCM shall support UDS `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x2E`, `0x2F`, `0x31`, `0x19`, `0x14` over DoIP/CAN FD with `Dcm` at OSI layers 5–7 and `Dem` event/snapshot storage; P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(illustrative)* [Ref 6, Ref 7]. | Common EOL and service diagnostic baseline. | QM / P1 | `REQ-BODY-EXT-028`, `REQ-BD-DI-001` | UDS conformance suite and timing measurement | `UC-LCM-06` |
| `REQ-LCM-DI-002` | SWE.2 | LIN lamp nodes shall be reachable via UDSonLIN `0x3C` master request / `0x3D` slave response with classic checksum, physical NAD `0x01`–`0x7D`, functional NAD `0x7E` single-frame only, `0x7F` broadcast and `0x00` go-to-sleep; daisy-chained nodes use ISO 17987-1 auto-addressing [Ref 5, Ref 6]. | Reach and address interchangeable lamp satellites deterministically. | QM / P1 | `REQ-BODY-EXT-031`, `REQ-BD-DI-002` | Node-swap discovery, segmentation and starvation tests | `UC-LCM-06` |
| `REQ-LCM-DI-003` | SWE.3 | DTCs shall store supply voltage, channel current, junction temperature, lamp fault bitmap, ambient lux, E2E/SecOC counters and telltale state; `0x31` RoutineControl shall cover lamp self-test, blink-code check and node discovery with checksummed NVM result *(DTC hex codes illustrative)* [Ref 6]. | Traceable diagnosis, EOL validation and 40-cycle healing *(illustrative)* [Ref 4]. | QM / P2 | `REQ-BODY-EXT-022`, `REQ-BODY-EXT-028` | Fault injection plus `0x19` snapshot readback | `UC-LCM-05`, `UC-LCM-06` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-LCM-CF-001` | SYS.1 | Authenticated NVM variant coding shall select `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001`, enable ADB/ESS/auto-light only where fitted, and default to basic manual/position-lamp safe coding on invalid CRC. | One binary across variants with deterministic safe fallback. | QM / P1 | `REQ-BD-CF-001`, `REQ-BD-CF-003` | Variant matrix test and NVM CRC corruption test | `UC-LCM-01`, `UC-LCM-04` |
| `REQ-LCM-CF-002` | SWE.2 | LDF, NAD/auto-address map, flash-rate generator constants, ESS gate, Annex 13 thresholds, ADB cut-off and telltale matrix shall be generated from the canonical D4 topology with CRC-protected calibration sets [Ref 1, Ref 5, Ref 6]. | Avoid frame collision and regulatory calibration drift. | ASIL-B *(illustrative)* / QM | `REQ-BD-CF-002`, `REQ-BD-CF-004` | LDF static audit and regulatory timing regression | `UC-LCM-02`, `UC-LCM-04` |
| `REQ-LCM-CF-003` | SWE.3 | Market coding shall select UN R48 / UN R121 telltale and ESS/ADB policy versus FMVSS 108 ADB adaptation (≤2.5 s, SAE J3069) by data without forking safety mechanism source code; `VAR-CVAN-001` shall select ISO 16750-2 code E limits [Ref 1, Ref 2, Ref 3, Ref 11]. | Regulatory compliance by configuration. | QM / ASIL-B *(illustrative)* | `REQ-BD-CF-003`, `REQ-BD-CF-004` | Market-coding regression, ADB adaptation witness and 24 V bench test | `UC-LCM-03`, `UC-LCM-04` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-LCM-IF-001` | SYS.2 | CAN FD I-PDUs shall use ISO 11898-1/-2 frames, little-endian byte order unless a service contract states otherwise, `E2EXf` via RTE and SecOC MAC + freshness on lamp, brake, speed and ADB shading commands [Ref 7]. | Interoperable, tamper-evident zone communication. | ASIL-B *(illustrative)* | `REQ-BD-IF-001`, `REQ-BODY-EXT-029` | Bus trace with CRC/counter/MAC fault injection | `UC-LCM-01`, `UC-LCM-04` |
| `REQ-LCM-IF-002` | SWE.2 | LIN 2.2A signal frames shall carry 1–8 data bytes with PID parity, enhanced checksum for 2.x responders, classic checksum for `0x3C`/`0x3D`, and a payload counter on lamp command/status frames *(illustrative)* [Ref 5, Ref 6]. | Detect corrupted or stale lamp node data. | QM / P1 | `REQ-BD-IF-003`, `REQ-BODY-EXT-031` | LIN conformance and checksum/counter fault injection | `UC-LCM-05`, `UC-LCM-06` |
| `REQ-LCM-IF-003` | SWE.1 | `AdbShadingMask`, `HazardCmd`, `BrakeRequest` and `AmbientLux` over CAN FD / SOME-IP + SD shall carry a sequence counter; timeout *(illustrative 100 ms ADB, 200 ms LIN, 300 ms CAN FD; SD TTL 3 s assumption)* shall hold last safe state or fail to passing beam [Ref 7]. | Safe degradation on service loss. | ASIL-B *(illustrative)* | `REQ-BD-IF-002`, `REQ-BD-IF-004`, `REQ-BODY-EXT-027` | Network fault injection and E2E status check | `UC-LCM-01`, `UC-LCM-04` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-LCM-EN-001` | HWE | Hardware shall meet ISO 16750-2:2023 code A 6–16 V DC, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage and load-dump class A or B per vehicle architecture; 24 V variant uses code E 10–32 V [Ref 11]. | Electrical stress survival without unsafe lamp state. | ASIL-B *(illustrative)* | `REQ-BD-EN-001`, `REQ-BODY-EXT-026` | ISO 16750-2 lab qualification and functional status check | `UC-LCM-01`, `UC-LCM-05` |
| `REQ-LCM-EN-002` | HWE | Qualification shall apply OEM-derived LV 124 E-01..E-23 (E-17 short circuit, E-19 closed-circuit current, E-22 overcurrent) [Ref 12]; EMC shall be qualified separately under CISPR 25, ISO 11452 and UN R10 because ISO 16750-2 excludes EMC [Ref 11]. | Correct split of electrical and EMC test scopes. | QM / P1 | `REQ-BD-EN-002` | LV 124 and EMC test reports | `UC-LCM-05` |
| `REQ-LCM-EN-003` | HWE | Lamp drivers shall shed welcome/goodbye then DRL first below 9 V *(illustrative)*, retain brake, indicator, position and required low beam above 6.5 V keep-alive *(illustrative)*, and derate or isolate LED channels on overtemperature [Ref 4]. | Preserve regulated signalling under crank dip and thermal stress. | ASIL-B *(illustrative)* | `REQ-BODY-EXT-026`, `REQ-BODY-EXT-032`, `REQ-BODY-EXT-034` | Voltage ramp, brown-out and thermal chamber bench | `UC-LCM-05` |

---

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Level chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

| Level | Development artifact / ID | Statement | Paired test artifact | Test objective | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-LCM-001` | Exterior-lighting domain intent: manual/auto low beam, DRL, stop, turn, hazard, ESS, ADB, telltales, lamp diagnostics and µA sleep across `VAR-*` | `ATP-LCM-001` (Acceptance Test Plan) | Vehicle-level UN R48 / UN R121 / UN R149 regulatory acceptance | `REQ-LCM-FN-001`..`003`, `REQ-BD-FN-005` | **Status**: Approved |
| `SYS.1` | `SYS1-LCM-001` | Vehicle functional and safety goals: 90 ± 30/min, ≤1 s / ≤1.5 s, ESS 4 ± 1 Hz >50 km/h, Annex 13 auto low beam, ADB OFF >7,000 lx, ≤2.5 s adaptation [Ref 1, Ref 2, Ref 3] | `ATP-LCM-002` (Vehicle Acceptance) | HARA/SOTIF review, track braking witness, light-chamber and ADB target tests | `REQ-LCM-SF-001`, `REQ-LCM-FN-001`..`003` | **Status**: Approved |
| `SYS.2` | `SYS2-LCM-001` | Allocation to `ZCU-FL`/`ZCU-RR`, HLD-L/R edge drivers, CAN FD + LIN, TSRs, 20 ms ADB cycle / 100 ms timeout *(illustrative)*, SecOC/E2EXf, G2 + G4 + G5 | `STP-LCM-001` (System Test Plan) | HIL E2E timeout, RLS loss, crank dip, node-swap discovery | `REQ-LCM-PT-001`, `REQ-LCM-SF-002`, `REQ-LCM-IF-001` | **Status**: Approved |
| `HAZ` | `HAZ-LCM-001` | HARA / FTA / FMEA + ISO 21448:2022 SOTIF for loss of low beam, delayed indicator, stop-lamp failure and ADB glare | `ATP-LCM-003` (Safety/SOTIF Acceptance) | Confirm ASIL-B or escalate per OEM HARA; glare and DFA/FFI evidence | `REQ-LCM-SF-001`..`003`, `HAZ-BD-001` | **Status**: Approved |
| `HWE` | `HWE-LCM-001` | Regional high-side lamp power stages, LED driver interfaces, LIN/CAN FD transceivers, SBC watchdog, ISO 16750-2 / LV 124 | `STP-LCM-002` (Hardware Integration Test) | Bench electrical stress, short/open load, thermal derate, E-19/E-22 | `REQ-LCM-EN-001`..`003`, `REQ-BODY-EXT-033` | **Status**: Approved |
| `SWE.1` | `SWE1-LCM-001` | Software safety/security requirements: dual-inverted enables, E2E/SecOC rejection, regulatory timing monitor, fail-to-passing-beam, telltale consistency, `0x27`/`0x29` gate | `ITP-LCM-001` (Software Integration Test Plan) | SiL/vECU E2E, SecOC, timing-monitor and diagnostic negative tests | `REQ-LCM-SF-003`, `REQ-LCM-SE-001`..`003` | **Status**: Approved |
| `SWE.2` | `SWE2-LCM-001` | AUTOSAR CP R24-11 SWC partitioning, RTE/VFB ports, 5/10 ms runnable scheduling, BSW `Com`/`PduR`/`SecOC`/`E2EXf`/`Dcm`/`Dem`/`NvM`/`LinSM` mapping [Ref 7] | `ITP-LCM-002` (Component Integration Test) | SWC-to-SWC and SWC-to-BSW integration on target/vECU | `REQ-LCM-PT-002`, `REQ-LCM-DI-002`, `REQ-LCM-CF-002` | **Status**: Approved |
| `SWE.3` | `SWE3-LCM-001` | Module/detailed design: per-SWC state machines, flash generator, Annex 13 hysteresis, ADB plausibility, bounded loops, error return codes | `UTP-LCM-001` (Unit Test Plan) | Unit boundary, fault injection, state coverage, WCET | `REQ-LCM-DI-003`, `REQ-LCM-CF-003`, `REQ-LCM-IF-002` | **Status**: Approved |
| `SWE.4` | `SWE4-LCM-001` | Code-level constructs: static allocation, bounded loops, MISRA C:2025 / CERT C guards, dual-inverted safety word, explicit init, Dem call | `UTP-LCM-002` (Unit Verification Report) | Static analysis, MC/DC where applicable, object-code and compiler check | `REQ-LCM-SF-002`, `REQ-LCM-SE-002` | **Status**: Approved |

### 4.2 Spec Kit + v-model artifact gate map

| Spec Kit + v-model ID | Artifact | Gate relation | Paired verification | Status |
|---|---|---|---|---|
| `REQ-LCM-001`..`024` | Requirement set (Section 3, 8 groups) | Drives `ATP-LCM-001`/`002`, `HAZ-LCM-001` | `ATP` acceptance | **Status**: Approved |
| `SYS-LCM-001`, `STP-LCM-001`/`002` | System architectural design + system/HW test specs | Realises `SYS.1`/`SYS.2`/`HWE` | `STP` system integration | **Status**: Approved |
| `HAZ-LCM-001` | HARA / FTA / SOTIF for low beam, signalling and ADB glare | Feeds `SYS1-LCM-001` Safety Goal and `SYS2-LCM-001` TSR | ISO 26262 / ISO 21448 review | **Status**: Approved |
| `ARCH-LCM-001`, `ITP-LCM-001`/`002` | Software architectural design + integration test specs | Implements `SWE.1`/`SWE.2` | `ITP` integration | **Status**: Approved |
| `MOD-LCM-001`, `UTP-LCM-001`/`002` | Module design + unit test specs | Implements `SWE.3`/`SWE.4` | `UTP` unit verification | **Status**: Approved |
| `TRACE-LCM-001` | Bidirectional traceability matrix | `DOM` <-> `SYS.1` <-> `SYS.2` <-> `HAZ` <-> `HWE` <-> `SWE.1` <-> `SWE.2` <-> `SWE.3` <-> `SWE.4` | Coverage check at every gate | **Status**: Approved |

**Implements**: `REQ-LCM-FN-003` → `HAZ-LCM-001` → `SYS2-LCM-001` → `SWC-LCM-ADB-ROUTE` → `UTP-LCM-001`, verified by `ATP-LCM-002` ADB glare witness. **Implements**: `REQ-LCM-DI-002` → `SWC-LCM-DIAG` → `ITP-LCM-002` node-discovery test.

### 4.3 Diagram — global operating-mode state machine

```mermaid
stateDiagram-v2
  state "SLEEP" as SLEEP
  state "WAKE_QUALIFY" as WAKE_QUALIFY
  state "LAMP_SAFE_DEFAULT" as LAMP_SAFE_DEFAULT
  state "MANUAL_LIGHT" as MANUAL_LIGHT
  state "AUTO_LOW_BEAM" as AUTO_LOW_BEAM
  state "ADB_ACTIVE" as ADB_ACTIVE
  state "TURN_HAZARD" as TURN_HAZARD
  state "ESS_ACTIVE" as ESS_ACTIVE
  state "LIMP_HOME" as LIMP_HOME
  state "DIAG_OVERRIDE" as DIAG_OVERRIDE
  [*] --> SLEEP
  SLEEP --> WAKE_QUALIFY: "Stalk brake hazard LIN pulse or CAN wake"
  WAKE_QUALIFY --> LAMP_SAFE_DEFAULT: "NVM CRC valid and supply above 6.5 V"
  WAKE_QUALIFY --> LIMP_HOME: "NVM invalid or supply brown-out"
  LAMP_SAFE_DEFAULT --> MANUAL_LIGHT: "Manual stalk selection"
  LAMP_SAFE_DEFAULT --> AUTO_LOW_BEAM: "AUTO and valid AmbientLux"
  AUTO_LOW_BEAM --> LIMP_HOME: "RLS timeout 60 ms or 1 s per coded profile"
  AUTO_LOW_BEAM --> ADB_ACTIVE: "High beam AUTO and ADB E2E OK and lux below 7000"
  ADB_ACTIVE --> AUTO_LOW_BEAM: "Ambient above 7000 lx or E2E timeout"
  MANUAL_LIGHT --> TURN_HAZARD: "Turn or hazard switch"
  AUTO_LOW_BEAM --> TURN_HAZARD: "Turn or hazard switch"
  TURN_HAZARD --> ESS_ACTIVE: "Emergency braking and speed above 50 km/h"
  ESS_ACTIVE --> TURN_HAZARD: "Braking ended or hazard active"
  TURN_HAZARD --> LIMP_HOME: "Flash timing or output fault"
  LAMP_SAFE_DEFAULT --> DIAG_OVERRIDE: "0x27 or 0x29 session and standstill"
  DIAG_OVERRIDE --> LIMP_HOME: "Session timeout or authentication failure"
  LIMP_HOME --> SLEEP: "Fault cleared and sleep request"
```

Traces: `REQ-BODY-EXT-011`, `REQ-BODY-EXT-016`, `REQ-BODY-EXT-041`, `REQ-BD-FN-005`.

### 4.4 Diagram — global ADB timeout, brake and diagnostic interaction

```mermaid
sequenceDiagram
  participant "ECU-BD-RLS" as RLS
  participant "HPC-ADAS" as ADAS
  participant "ECU-CH-ESC" as ESC
  participant "SWC-LCM-LAMP-CTRL" as LCTL
  participant "SWC-LCM-ADB-ROUTE" as ADB
  participant "SWC-LCM-TURN-HAZ" as THZ
  participant "ECU-BD-HLD-L and R" as HLD
  participant "SWC-LCM-DIAG" as DIAG
  participant "Dem and Dcm" as DEM
  RLS->>LCTL: "LIN AmbientLux with counter"
  LCTL->>ADB: "AutoHighBeamAllowed and lux below 7000"
  ADAS->>ADB: "AdbShadingMask CAN FD E2E at 20 ms assumption"
  ADB->>HLD: "Shading segment commands with E2E"
  ADAS--xADB: "E2E timeout 100 ms assumption"
  ADB->>HLD: "Fail to basic passing beam"
  ADB->>DIAG: "ADB degrade status"
  DIAG->>DEM: "Dem_SetEventStatus with lux and E2E counters"
  ESC->>THZ: "EmergencyBrake and VehicleSpeed above 50 km/h"
  THZ->>HLD: "ESS 4 +/- 1 Hz stop lamp pattern"
  DIAG->>DEM: "UDS 0x19 lamp fault snapshot"
```

Traces: `REQ-BODY-EXT-041`, `REQ-BODY-EXT-043`, `REQ-BD-FN-005`, `REQ-LCM-SF-003`.

---

## 5. Per-SWC Design (4 SWCs)

### 5.0 SWC partition and canonical mapping

| Detailed SWC in this dossier | D4 domain SWC baseline | Primary ASIL *(illustrative)* | Core responsibility |
|---|---|---|---|
| `SWC-LCM-LAMP-CTRL` | `SWC-BD-LAMP-CTRL` | ASIL-B | Low/high beam, DRL, position, stop and reverse lamp control; UN R48 Annex 13 auto low beam; manual override |
| `SWC-LCM-TURN-HAZ` | `SWC-BD-TURN-HAZ` | ASIL-B | Direction-indicator and hazard 90 ± 30/min generator, ≤1 s / ≤1.5 s timing monitor, ESS 4 ± 1 Hz >50 km/h |
| `SWC-LCM-ADB-ROUTE` | `SWC-BD-ADB-ROUTE` | ASIL-B | E2E `AdbShadingMask` validation, 7,000 lx ADB cut-off, fail-to-passing-beam on timeout |
| `SWC-LCM-DIAG` | `SWC-BD-LAMP-DIAG` | QM / ASIL-B fault path | Lamp open/short/thermal supervision, UN R121 telltales, LIN node discovery, UDS/Dem/UDSonLIN |

---

### 5.1 `SWC-LCM-LAMP-CTRL` — Exterior Lamp and Automatic Low Beam Control

**Responsibility.** Arbitrate manual stalk and AUTO requests, apply UN R48 Annex 13 thresholds with debounce and exit delay, and drive regional high-side lamp outputs with dual-inverted enables [Ref 1, Ref 4].

#### 5.1.1 Block architecture

```mermaid
flowchart LR
  STALK["Manual stalk OFF POS LOW AUTO"] --> VAL["SecOC and E2EXf validation"]
  RLS["LIN AmbientLux"] --> DEB["Debounce and hysteresis 3 of 5"]
  VAL --> ARB["Manual priority and AUTO arbiter"]
  DEB --> ARB
  NVM["Annex 13 thresholds and exit delay"] --> ARB
  PWR["PowerModeState and ShedCommand"] --> ARB
  ARB --> OUT["Dual-inverted lamp enable and PWM"]
  OUT --> HS["Regional high-side lamp drivers"]
  HS --> LAMPS["Position DRL low high stop reverse lamps"]
  HS --> CUR["Current and temperature feedback"]
  CUR --> DIAG["To SWC-LCM-DIAG"]
  ARB --> FALL["RLS fault fail-to-ON low beam and Dem"]
  FALL --> DIAG
```

Traces: `REQ-BODY-EXT-011`, `REQ-BODY-EXT-012`, `REQ-BODY-EXT-036`, `REQ-BODY-EXT-037`.

#### 5.1.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["10 ms runnable entry"] --> SUP["Supply above 6.5 V and NVM CRC valid"]
  SUP -->|"No"| SAFE["Outputs off above keep-alive, Dem undervoltage or NVM fault"]
  SUP -->|"Yes"| E2E["CAN FD SecOC MAC and E2E OK"]
  E2E -->|"No"| HOLD["Hold last safe lamp state and Dem E2E fault"]
  E2E -->|"Yes"| MANUAL["Manual LOW or POS selected"]
  MANUAL -->|"Yes"| DRIVE["Manual priority within one cycle, enable lamp group"]
  MANUAL -->|"No"| RLS["RLS LIN frame valid and plausible"]
  RLS -->|"No"| FAILON["Fail-to-ON low beam in AUTO, manual retained, Dem"]
  RLS -->|"Yes"| THR["Lux below 1000 or above 7000 with debounce"]
  THR -->|"Below 1000"| ON["Low beam ON within 2 s norm"]
  THR -->|"Above 7000"| DELAY["Exit delay 5 to 300 s norm"]
  THR -->|"Mid band"| HOLD
  ON --> DRIVE
  DELAY --> HOLD
  FAILON --> DRIVE
  DRIVE --> PUBLISH["Publish LampStatus to DIAG and ADB"]
```

Traces: `REQ-BODY-EXT-011`, `REQ-BODY-EXT-012`, `REQ-BODY-EXT-036`, `REQ-BODY-EXT-037`; Annex 13 limits normative [Ref 1], debounce *(illustrative)*.

#### 5.1.3 Interaction sequence (tunnel entry and RLS failure)

```mermaid
sequenceDiagram
  participant "ECU-BD-RLS" as RLS
  participant "SWC-LCM-LAMP-CTRL" as LCTL
  participant "High-side Lamp Drivers" as HS
  participant "SWC-LCM-DIAG" as DIAG
  participant "Dem" as DEM
  RLS->>LCTL: "AmbientLux 600 lx with LIN counter"
  LCTL->>LCTL: "3 of 5 samples below 1000 lx assumption"
  LCTL->>HS: "Dual-inverted low beam enable within 2 s norm"
  RLS--xLCTL: "LIN timeout 60 ms or 1 s per coded profile"
  LCTL->>HS: "Fail-to-ON low beam, manual switch retained"
  LCTL->>DIAG: "Auto lighting fault status"
  DIAG->>DEM: "Dem_SetEventStatus with lux and voltage snapshot"
```

Traces: `REQ-BODY-EXT-036`, `REQ-BODY-EXT-037`, `SCN-BODY-EXT-021`, `SCN-BODY-EXT-022`.

#### 5.1.4 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | Manual stalk, `AmbientLux`, `PowerModeState`, `ShedCommand`, `BrakeRequest`, `ReverseGear`, NVM Annex 13 calibration, SecOC/E2E status. |
| **Outputs** | `LampCmd` (position/DRL/low/high/stop/reverse), dual-inverted safety word, `AutoLowBeamState`, Dem events. |
| **Scheduling** | 10 ms cyclic runnable in ASIL-B *(illustrative)* partition; WCET <= 30 % of period *(illustrative)*. |
| **Calibration** | ON <1,000 lx ≤2 s, OFF >7,000 lx 5–300 s [Ref 1], debounce 3 of 5 at 100 ms and exit delay 15–60 s *(illustrative)*, undervoltage shed/safe thresholds 9 V / 6.5 V *(illustrative)*. |
| **Failure modes / DTC / UDS** | Low-beam output failure `B2212-01` *(illustrative)*; DRL/position fault `B2212-02` *(illustrative)*; RLS LIN timeout `B2212-03` *(illustrative)*; E2E invalid `U0140` *(illustrative)*; `0x19`, `0x14`, `0x22` DID [Ref 6]. |

---

### 5.2 `SWC-LCM-TURN-HAZ` — Indicator, Hazard and ESS Timing Monitor

**Responsibility.** Generate in-phase indicator/hazard flash at 90 ± 30/min with ≤1 s ON / ≤1.5 s extinction, keep hazard operable with propulsion off, and gate ESS at 4.0 ± 1.0 Hz above 50 km/h [Ref 1].

#### 5.2.1 Block architecture

```mermaid
flowchart LR
  STALK["Turn stalk and hazard switch"] --> VAL["SecOC and E2EXf validation"]
  ESC["EmergencyBrake and VehicleSpeed"] --> GATE["ESS speed and brake gate"]
  VAL --> GEN["In-phase flash generator"]
  GATE --> GEN
  PRIO["Hazard overrides turn and suppresses ESS"] --> GEN
  GEN --> MON["90 +/- 30 per min and 1 s / 1.5 s watchdog"]
  MON --> DRV["Left right and stop lamp outputs"]
  DRV --> TB["Tell-tale and frequency-change output"]
  MON --> FAULT["Timing violation and Dem reporter"]
  FAULT --> DRV
```

Traces: `REQ-BODY-EXT-016`, `REQ-BODY-EXT-017`, `REQ-BODY-EXT-041`.

#### 5.2.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["5 ms timing runnable"] --> SUP["Supply above 6.5 V and clock monitor OK"]
  SUP -->|"No"| SAFE["Steady stop lamps if supply permits, Dem clock or supply fault"]
  SUP -->|"Yes"| HAZ["Hazard switch active"]
  HAZ -->|"Yes"| FLASH_H["All indicators 90 +/- 30 per min and hazard tell-tale"]
  HAZ -->|"No"| ESS["EmergencyBrake and speed above 50 km/h"]
  ESS -->|"Yes"| FLASH_E["Stop lamps in phase 4.0 +/- 1.0 Hz"]
  ESS -->|"No"| TURN["Turn stalk left or right"]
  TURN -->|"Yes"| FLASH_T["Selected side 90 +/- 30 per min"]
  TURN -->|"No"| OFF["Indicators OFF, stop lamps follow brake request"]
  FLASH_H --> MON["Emission within 1 s and extinction within 1.5 s"]
  FLASH_E --> MON
  FLASH_T --> MON
  MON -->|"Violation"| FAULT["Fail steady or reduced pattern, Dem timing fault"]
  MON -->|"OK"| PUBLISH["Publish SignallingStatus and tell-tales"]
```

Traces: `REQ-BODY-EXT-016`, `REQ-BODY-EXT-041`; flash rate, activation/extinction and ESS normative [Ref 1].

#### 5.2.3 Interaction sequence (emergency braking ESS override)

```mermaid
sequenceDiagram
  participant "ECU-CH-ESC" as ESC
  participant "SWC-LCM-TURN-HAZ" as THZ
  participant "Stop and Indicator Outputs" as OUT
  participant "ECU-IF-ICU" as ICU
  participant "SWC-LCM-DIAG" as DIAG
  ESC->>THZ: "EmergencyBrake and VehicleSpeed 70 km/h E2E"
  THZ->>OUT: "ESS 4 +/- 1 Hz in phase on all stop lamps"
  THZ->>ICU: "Hazard and ESS tell-tale request"
  ESC->>THZ: "Hazard switch activated"
  THZ->>OUT: "Suppress ESS, all indicators 90 +/- 30 per min"
  THZ->>DIAG: "Signalling arbitration status"
  DIAG->>ICU: "Tell-tale consistency check"
```

Traces: `REQ-BODY-EXT-041`, `REQ-BODY-EXT-030`, `SCN-BODY-EXT-026`, `SCN-BODY-EXT-030`.

#### 5.2.4 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | Turn stalk, hazard switch, `EmergencyBrake`, `VehicleSpeed`, `BrakeRequest`, `LampFaultBitmap` from `SWC-LCM-DIAG`, SecOC/E2E status. |
| **Outputs** | Left/right indicator and stop lamp commands, `SignallingStatus`, tell-tale requests, Dem events. |
| **Scheduling** | 5 ms cyclic flash generator with hardware timer for rate stability *(illustrative)*; WCET <= 30 % of period *(illustrative)*. |
| **Calibration** | 90 ± 30 flashes/min, ≤1 s ON / ≤1.5 s extinction, ESS 4.0 ± 1.0 Hz at >50 km/h [Ref 1], tell-tale frequency-change policy on single lamp failure [Ref 4]. |
| **Failure modes / DTC / UDS** | Flash-rate timing violation `B2212-04` *(illustrative)*; indicator open load `B2212-05` *(illustrative)*; ESS speed gate fault `B2212-06` *(illustrative)*; E2E invalid `U0100` *(illustrative)*; `0x19`, `0x22`, `0x31` blink self-test [Ref 6]. |

---

### 5.3 `SWC-LCM-ADB-ROUTE` — ADB Shading Validation and Glare Cut-Off

**Responsibility.** Validate E2E-protected `AdbShadingMask` from `HPC-ADAS`, enforce the 7,000 lx ambient ADB cut-off, route segment masks to `ECU-BD-HLD-L/R`, and fail to basic passing beam on timeout or implausibility [Ref 1, Ref 2, Ref 3].

#### 5.3.1 Block architecture

```mermaid
flowchart LR
  ADAS["HPC-ADAS AdbShadingMask and object list"] --> E2E["RTE E2EXf and SecOC check"]
  RLS["LIN AmbientLux from RLS"] --> LUX["7000 lx cut-off gate"]
  SW["Manual high beam and low beam state"] --> EN["ADB enable gate"]
  E2E --> PLAUS["Mask plausibility and symmetric bounds"]
  LUX --> EN
  EN --> PLAUS
  PLAUS --> ROUTE["Left and right segment mask split"]
  ROUTE --> HLD["ECU-BD-HLD-L and ECU-BD-HLD-R CAN FD"]
  PLAUS -->|"Invalid or timeout"| FALL["Fail to basic passing beam"]
  FALL --> HLD
  FALL --> DEM["Dem and SOTIF glare event log"]
```

Traces: `REQ-BD-FN-005`, `REQ-BODY-EXT-043`, `REQ-LCM-SF-003`.

#### 5.3.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["10 ms ADB runnable"] --> EN["Low beam active and high beam AUTO requested"]
  EN -->|"No"| OFF["ADB OFF, basic beam state only"]
  EN -->|"Yes"| LUX["Ambient lux below 7000 and RLS valid"]
  LUX -->|"No"| FALL["ADB OFF above 7000 lx or invalid RLS"]
  LUX -->|"Yes"| E2E["E2E CRC counter Data-ID and SecOC OK"]
  E2E -->|"No"| FALL
  E2E -->|"Yes"| FRESH["Mask age below 100 ms assumption"]
  FRESH -->|"No"| FALL
  FRESH -->|"Yes"| PLAUS["Mask bounds and left right symmetry OK"]
  PLAUS -->|"No"| FALL
  PLAUS -->|"Yes"| ROUTE["Route ADF shading masks to HLD-L and HLD-R"]
  FALL --> BEAM["Command basic passing beam and AFS failure tell-tale"]
  OFF --> END["Publish AdbState to DIAG"]
  ROUTE --> END
  BEAM --> END
```

Traces: `REQ-BD-FN-005`, `REQ-BODY-EXT-043`; 7,000 lx normative [Ref 1], 100 ms timeout *(illustrative)*.

#### 5.3.3 Interaction sequence (ADB cut-off on 7,000 lx and E2E timeout)

```mermaid
sequenceDiagram
  participant "ECU-BD-RLS" as RLS
  participant "HPC-ADAS" as ADAS
  participant "SWC-LCM-ADB-ROUTE" as ADB
  participant "ECU-BD-HLD-L and R" as HLD
  participant "SWC-LCM-DIAG" as DIAG
  participant "Dem" as DEM
  ADAS->>ADB: "AdbShadingMask with E2E counter and Data-ID"
  ADB->>HLD: "Validated left and right shading masks"
  RLS->>ADB: "AmbientLux 7200 lx above normative cut-off"
  ADB->>HLD: "ADB OFF and basic passing beam"
  ADB->>DIAG: "ADB deactivation reason ambient high"
  ADAS--xADB: "E2E control-plane timeout 100 ms assumption"
  ADB->>HLD: "Fail to basic passing beam and AFS failure tell-tale"
  DIAG->>DEM: "Dem_SetEventStatus with lux and E2E counters"
```

Traces: `REQ-BD-FN-005`, `REQ-BODY-EXT-043`, `REQ-BODY-EXT-035`, `SCN-BODY-EXT-022`.

#### 5.3.4 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `AdbShadingMask` (CAN FD/SOME/IP), `AmbientLux`, `LowBeamState`, `HighBeamAUTO`, E2EXf/SecOC status, HLD `LampFaultBitmap`. |
| **Outputs** | `AdbShadingMask` to `ECU-BD-HLD-L/R`, `AdbState`, `AfsFailureTellTaleReq`, Dem events. |
| **Scheduling** | 10 ms cyclic control-plane task, 20 ms E2E request cycle and 100 ms timeout *(illustrative)*; seconds-scale adaptation governed by SAE J3069 ≤2.5 s [Ref 2, Ref 3]. |
| **Calibration** | 7,000 lx ADB cut-off normative [Ref 1], mask plausibility bounds, E2E timeout, market ADB adaptation target (~1.1 s typical / ≤2.5 s maximum) [Ref 2, Ref 3], SOTIF glare margin *(assumption)*. |
| **Failure modes / DTC / UDS** | ADB E2E timeout `B2212-07` *(illustrative)*; asymmetric shading `B2212-08` *(illustrative)*; AFS degradation tell-tale `B2212-09` *(illustrative)*; RLS lux implausible `B2212-03` *(illustrative)*; `0x19`, `0x22`, `0x2E` under `0x27`/`0x29` [Ref 6]. |

---

### 5.4 `SWC-LCM-DIAG` — Lamp Supervision, Telltales and UDSonLIN Gateway

**Responsibility.** Detect lamp open/short/overcurrent and thermal derate, verify LIN lamp node discovery/auto-addressing, request UN R121 telltales, and gateway DoIP/CAN FD UDS to LIN lamp nodes via `0x3C`/`0x3D` [Ref 4, Ref 5, Ref 6].

#### 5.4.1 Block architecture

```mermaid
flowchart LR
  TEST["Authorised tester via DoIP or CAN FD"] --> DCM["Dcm UDS L5 to L7"]
  DCM --> SEC["0x27 SecurityAccess or 0x29 Authentication"]
  SEC --> GW["UDSonLIN 0x3C and 0x3D gateway"]
  GW --> LIN["LIN commander schedule and NAD map"]
  LIN --> LAMP["LIN lamp and RGB satellite nodes"]
  LIN --> DISC["Node count and position order discovery"]
  CUR["Channel current temperature and HLD bitmap"] --> CLASS["Open short thermal and E2E classifier"]
  CLASS --> DEM["Dem DTC and freeze-frame"]
  CLASS --> TL["UN R121 telltale arbiter"]
  DEM --> DCM
  TL --> IC["ECU-IF-ICU"]
```

Traces: `REQ-BODY-EXT-022`, `REQ-BODY-EXT-031`, `REQ-BODY-EXT-042`, `REQ-BODY-EXT-045`.

#### 5.4.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["10 ms supervision entry"] --> SESS["Tester session active with 0x3E alive"]
  SESS -->|"Yes"| AUTH["0x27 or 0x29 level sufficient and standstill"]
  AUTH -->|"No"| DENY["NRC 0x33 or 0x34, log event, no lamp override"]
  AUTH -->|"Yes"| NAD["Unique NAD and addressed node count OK"]
  NAD -->|"No"| FAULT["Reject discovery or override, latch NAD DTC, fail-safe lamp state"]
  NAD -->|"Yes"| SEG["Segment 0x3C and await 0x3D"]
  SEG --> RESP["Update Dem and return diagnostic response"]
  SESS -->|"No"| HW["Channel current thermal and E2E within limits"]
  HW -->|"No"| ISOLATE["Isolate failed channel, keep other lamps, request tell-tale"]
  HW -->|"Yes"| CHECK["Discovery count and schedule healthy within 500 ms"]
  CHECK -->|"No"| FAULT
  CHECK -->|"Yes"| RESP
```

Traces: `REQ-BODY-EXT-031`, `REQ-BODY-EXT-033`, `REQ-BODY-EXT-045`.

#### 5.4.3 Interaction sequence (lamp fault, telltale and UDSonLIN readback)

```mermaid
sequenceDiagram
  participant "High-side Driver and HLD" as HW
  participant "SWC-LCM-DIAG" as DIAG
  participant "ECU-IF-ICU" as ICU
  participant "Dem and Dcm" as DEM
  participant "LIN Lamp Node" as LAMP
  participant "Authorised Tester" as TST
  HW-->>DIAG: "Open load on low beam left and LampFaultBitmap"
  DIAG->>HW: "Isolate failed channel, keep right low beam ON"
  DIAG->>ICU: "Dipped-beam failure tell-tale within 200 ms assumption"
  DIAG->>DEM: "Dem_SetEventStatus with voltage current and temperature"
  TST->>DEM: "UDS 0x19 ReadDTCInformation"
  DEM-->>TST: "DTC and snapshot"
  TST->>DIAG: "UDS 0x27 then 0x2E or 0x31 under standstill"
  DIAG->>LAMP: "0x3C master request segment with NAD"
  LAMP-->>DIAG: "0x3D slave response"
```

Traces: `REQ-BODY-EXT-022`, `REQ-BODY-EXT-035`, `REQ-BODY-EXT-045`, `REQ-LCM-DI-001`.

#### 5.4.4 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | Channel current/temperature, HLD `LampFaultBitmap`, LIN node status frames, `0x3D` responses, UDS requests, E2E/SecOC status. |
| **Outputs** | `LampFaultBitmap`, `TellTaleReq`, `0x3C` LIN frames and go-to-sleep, UDS responses, Dem events/snapshots. |
| **Scheduling** | 10 ms cyclic supervision; `CanTp`/`LinTp` segmentation and 150 ms/200 ms LIN timeouts *(illustrative)*; 500 ms node-discovery budget *(illustrative)* [Ref 4]; Dcm P2Server 50 ms / P2* 5000 ms / S3Server 5000 ms *(illustrative)* [Ref 6]. |
| **Calibration** | NAD/auto-address map, debounce counters, healing cycles *(illustrative 40)* [Ref 4], diagnostic override cap *(illustrative 30 s and 5 km/h)*, telltale matrix per UN R121 [Ref 1]. |
| **Failure modes / DTC / UDS** | Open load `B2212-01` *(illustrative)*; short to ground/battery `B2212-10` *(illustrative)*; thermal cut-back `B2212-11` *(illustrative)*; node missing/swapped `B2212-12` *(illustrative)*; NAD collision `B2212-13` *(illustrative)*; `0x19`, `0x22`, `0x2E`, `0x2F`, `0x31`, `0x14` [Ref 6]. |

---

### 5.5 SWE.4 code-level design guard (illustrative C pattern)

```c
#include <stdint.h>
/* MISRA C:2025 / CERT C: static storage, bounded loops, explicit init */
#define LCM_ENABLE_OK        UINT16_C(0xA55Cu)
#define LCM_ENABLE_INVERSE   UINT16_C(0x5AA3u)

typedef struct {
    uint16_t ok;
    uint16_t inverse;
    uint8_t  e2e_state;
    uint8_t  secoc_state;
    uint8_t  lux_valid;
    uint8_t  timing_ok;
} Lcm_SafetyEnableType;

static Lcm_SafetyEnableType g_lcm_enable = {
    LCM_ENABLE_OK, LCM_ENABLE_INVERSE, 0u, 0u, 0u, 0u
};

uint8_t Lcm_IsSafeEnableValid(const Lcm_SafetyEnableType *p)
{
    uint8_t ret = 0u;
    if ((p != NULL) && (p->ok == LCM_ENABLE_OK) &&
        (p->inverse == LCM_ENABLE_INVERSE) &&
        (p->e2e_state == 0u) && (p->secoc_state == 0u) &&
        (p->lux_valid == 1u) && (p->timing_ok == 1u)) {
        ret = 1u;
    }
    return ret;
}
/* On any failed E2E/SecOC check, invalid lux or timing violation:
   never assert the dual-inverted ADB/high-beam enable; fail to basic
   passing beam or compliant low beam and call Dem_SetEventStatus. */
```

Traces: `REQ-LCM-SF-002`, `REQ-LCM-SF-003`, `REQ-LCM-SE-001`; pattern aligned with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §7.

---

## 6. Failure Mode, DTC/UDS and Diagnostics Summary

| Failure mode | Detection mechanism | Safe state | DTC *(illustrative)* | UDS service | Trace |
|---|---|---|---|---|---|
| Lamp open load / short | Off-state diagnostic window and high-side current sense | Isolate affected channel, keep remaining lamps | `B2212-01`, `B2212-10` | `0x19` snapshot, `0x31` self-test | `REQ-BODY-EXT-022`, `REQ-BODY-EXT-033` |
| Driver thermal overload | Junction sensor and I2t model | Derate then isolate, request failure tell-tale | `B2212-11` | `0x22` temperature DID | `REQ-BODY-EXT-034` |
| RLS LIN timeout / implausible lux | Commander watchdog and range check | Fail-to-ON low beam in AUTO, manual override retained | `B2212-03` | `0x19`, UDSonLIN `0x3C`/`0x3D` | `REQ-BODY-EXT-037` |
| ADB E2E timeout / lux >7,000 | E2EXf check and 7,000 lx gate | ADB OFF, basic passing beam, AFS failure tell-tale | `B2212-07`, `B2212-09` | `0x19`, `0x22` | `REQ-BD-FN-005` |
| Flash timing violation / ESS gate fault | ≤1 s / ≤1.5 s and 4 ± 1 Hz monitor | Steady or reduced pattern, signal fault | `B2212-04`, `B2212-06` | `0x19`, `0x31` blink check | `REQ-BODY-EXT-041` |
| SecOC replay / E2E mismatch | Freshness counter + MAC / RTE E2EXf | Reject PDU, hold last safe lamp state | `U0100`, `U0140` | `0x19`, `0x27` gate for writes | `REQ-LCM-SE-001` |
| LIN node missing/swapped or NAD collision | Discovery count/order and schedule watchdog | Fail-safe lamp state for affected zone, Dem stored | `B2212-12`, `B2212-13` | UDSonLIN `0x3C`/`0x3D`, `0x19` | `REQ-BODY-EXT-031` |

---

## Reality Cross-Check

- **Headlamp ECU stays local, LCM consolidates policy (G-05).** High-current LED matrix drivers, thermal derating and levelling steppers remain inside each headlamp assembly; lamp on/off, flash timing and telltales consolidate into ZCU/BCM. `ECU-BD-LCM` split across `ZCU-FL` / `ZCU-RR` is consistent with regional power switching, but regulatory timing clauses must be explicitly bound [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1.2.
- **UN R48 normative timing and ADB envelope (G-05).** Consolidated UN R48 (Regulation (EU) 2026/2595, Supplement 3 to 09 series) fixes direction indicator 90 ± 30/min, ≤1 s to light emission, ≤1.5 s to first extinction, simultaneous stop lamps, ESS 4.0 ± 1.0 Hz in phase above 50 km/h, ADB OFF above 7,000 lx and >2,000 lm dipped-beam washer interlock (UN R45); SAE J3069 sets ≤2.5 s ADB sudden-appearance adaptation (~1.1 s in the 2016 SAE test cited by NHTSA) [Ref 1, Ref 2, Ref 3]. Separate the 20 ms / 100 ms E2E control-plane cycle *(illustrative)* from seconds-scale regulatory adaptation.
- **Safety ratings provisional (G-03).** Catalogue ASIL-B and canonical `REQ-BODY-EXT-013` (B) / `REQ-BODY-EXT-019` (A) / `REQ-BODY-EXT-016` (B) / `REQ-BODY-EXT-023` (A) draft assignments remain pending OEM HARA; UN R48 compliance is a performance obligation separate from ISO 26262 ASIL [Ref 8, Ref 9].
- **SOTIF for ADB glare and auto-light.** ISO 21448:2022 covers intended-functionality hazards such as ADB shading delay, asymmetric masks and automatic-light misclassification in tunnels, even when ISO 26262 mechanisms are intact [Ref 9].
- **AUTOSAR mechanism precision and UDS correction.** E2EXf is RTE-invoked and its return code must be evaluated by the SWC; SecOC integrates at PduR with CSM/Freshness Manager; Dcm is OSI layers 5–7 [Ref 7]. `0x27` is SecurityAccess (seed/key) and `0x29` is Authentication (certificate/PKI) in ISO 14229-1:2026 — correcting the 01c D4 label [Ref 6]. LIN `0x3C`/`0x3D` diagnostic frames always use classic checksum [Ref 5, Ref 6].
- **Electrical scope.** ISO 16750-2:2023 explicitly excludes EMC [Ref 11]; LV 124 Part I covers 12 V electrical tests but is not an EMC standard [Ref 12]; 24 V `VAR-CVAN-001` code E limits must not be inferred from 12 V qualification.
- **RLS timing-profile handoff (cross-ECU consistency).** [ECU-BD-RLS](./ecu-bd-rls.md) records an unresolved repository conflict between the BCM baseline (100 ms report / 1 s frame-age timeout) and spec 002 (20 ms report / 60 ms LIN timeout). This dossier therefore makes the RLS fault-to-fail-to-ON timeout profile-dependent (60 ms or 1 s) instead of hardcoding 1 s; the selected profile must be shared with `ECU-BD-WIPER` and verified in both-profile HIL against UN R48 Annex 13 dwell timers, which remain normative and independent of the LIN supervision timeout.
- **Open calibration ledger.** OEM HARA to settle ASIL A/B per lamp function; lamp-fault and telltale timing budgets; Annex 13 debounce and exit delay; ADB E2E cycle/timeout and SOTIF glare margin; µA sleep budget and E-19 exemption; LDF schedules, auto-address order and NAD map; SecOC key/freshness provisioning; production DIDs/RIDs/DTCs and healing counters; UN R48/UN R121 market-coding matrix; UN R156 01 series RXSWIN scope; 24 V variant qualification; RLS LIN timing-profile selection.

---

## References

1. EUR-Lex / UNECE. [Regulation (EU) 2026/2595 — UN Regulation No. 48, consolidated up to Supplement 3 to the 09 series](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng) and [UN R48 Rev.13, paras 6.2.9.2, 6.22.9.3.1.3 and Annex 13](https://unece.org/sites/default/files/2025-04/R048r13e_0.pdf) (accessed 2026-12-26).
2. SAE / Federal Register. [SAE J3069 — Adaptive Driving Beam (≤2.5 s reaction time)](https://www.sae.org/standards/j3069_201606-adaptive-driving-beam) and [Federal Register 2022-02451 — FMVSS 108 ADB final rule](https://www.federalregister.gov/documents/2022/02/22/2022-02451/federal-motor-vehicle-safety-standards-lamps-reflective-devices-and-associated-equipment-adaptive) (accessed 2026-12-26).
3. UNECE / NHTSA. [UN R149, road illumination devices and ADB provisions](https://unece.org/sites/default/files/2024-02/R149am6e.pdf), [UN R45 Rev.2 — headlamp cleaners](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/R045rev2_e.pdf) and [NHTSA ADB glare assessment](https://www.nhtsa.gov/sites/nhtsa.gov/files/812174_lightingadb.pdf) (accessed 2026-12-26).
4. UNECE / EUR-Lex. [UN R48 Rev.13, paras 5.12.1, 5.24, 6.5.9, 6.6.9, 6.23.7 and 6.22.8.2](https://unece.org/sites/default/files/2025-04/R048r13e_0.pdf) and [Regulation (EU) 2026/2595](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng) (accessed 2026-12-26).
5. LIN-CiA / ISO. [LIN 2.2A Specification Package](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf), [LIN standards overview](https://lin-cia.org/standards) and [ISO 17987-1:2025 — LIN general information and use case definition](https://www.iso.org/standard/85125.html) (accessed 2026-12-26).
6. ISO / AUTOSAR. [ISO 14229-1:2026 — UDS application layer](https://www.iso.org/standard/87962.html), [ISO 14229-7:2022 — UDSonLIN](https://www.iso.org/standard/81381.html), [ISO 14229-7:2015 public sample](https://cdn.standards.iteh.ai/samples/61221/bad8039520e34b67b92d9f6150f0a100/ISO-14229-7-2015.pdf) and [AUTOSAR_CP_SWS_DiagnosticCommunicationManager R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) (accessed 2026-12-26).
7. AUTOSAR. [AUTOSAR_CP_SWS_SecureOnboardCommunication R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf), [AUTOSAR_CP_SWS_E2ETransformer R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) and [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) (accessed 2026-12-26).
8. ISO. [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses](https://www.iso.org/standard/68391.html) and [ISO 26262-4:2018 — system-level product development](https://www.iso.org/standard/68386.html?browse=ics) (accessed 2026-12-26).
9. ISO. [ISO 21448:2022 — SOTIF](https://www.iso.org/standard/72482.html) (accessed 2026-12-26).
10. UNECE / UN Treaty Collection. [UN R156 01 series, ECE/TRANS/WP.29/2025/142](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf) and [C.N.237.2026.TREATIES-XI.B.16.156](https://treaties.un.org/doc/Publication/CN/2026/CN.237.2026-Eng.pdf) (accessed 2026-12-26).
11. ISO. [ISO 16750-2:2023 — electrical loads](https://www.iso.org/standard/76119.html) (accessed 2026-12-26).
12. LV 124. [Electric and electronic components in motor vehicles up to 3.5 t, Part I: Electrical requirements and tests (12 V)](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) and [LV 124 E-series laboratory overview](https://www.testxchange.com/magazine/lab-tests-lv-124) (accessed 2026-12-26).

**Repository baseline (relative links, accessed 2026-12-26):** [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [D4 domain derivation](../domains/04-body-comfort-lighting.md) · [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) · [Canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 01c derivation](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md) · [Body Control Module dossier](./ecu-bd-bcm.md) · [Matrix Headlight ECU left dossier](./ecu-bd-hld-l.md) · [OTA dossier](./ecu-sy-ota.md).

