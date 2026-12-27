# SWC-IF-HUD-E2ELIVE

**Parent ECU:** `ECU-IF-HUD`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-hud.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-hud.md).

### 5.6 SWC-IF-HUD-E2ELIVE — E2E Gate, Panel Liveness & Fail-Safe Supervisor

### 5.6.1 Block architecture (`flowchart`)

```mermaid
flowchart LR
  RX["SOME/IP and CAN FD gateway frames"] --> E2E["CRC counter and deadline supervision"]
  E2E --> PL["Plausibility and freshness gate"]
  LIVE["frame_live and gmsl2_link_state"] --> MON["Panel liveness monitor"]
  WDT["Independent watchdog"] --> MON
  PL --> DISP["Verified cue release"]
  MON --> DISP
  DISP --> FS["Direct fail-safe pattern generator"]
  PL --> DEM["Dem and gPTP security log"]
  MON --> DEM
  DEM --> AUD["Acoustic warning request"]
```

### 5.6.2 Decision flowchart (`flowchart`)

```mermaid
flowchart TD
  FR["Receive safety frame"] --> CRC{"CRC and counter valid"}
  CRC -->|"no"| INC["Increment E2E error counter"]
  CRC -->|"yes"| DL{"Deadline and freshness ok"}
  DL -->|"no"| INC
  DL -->|"yes"| LIVE{"Panel frame_live and link ok"}
  LIVE -->|"no"| FS["Assert direct fail-safe channel"]
  LIVE -->|"yes"| REL["Release cue to renderer"]
  INC --> THR{"Error counter above debounce"}
  THR -->|"no"| HOLD["Hold last valid cue"]
  THR -->|"yes"| FS
  FS --> LOG["Latch DTC and request chime"]
```

### 5.6.3 Interaction sequence (`sequenceDiagram`)

```mermaid
sequenceDiagram
  participant PROD as HPC-ADAS and ECU-IF-CDC
  participant GATE as SWC-IF-HUD-E2ELIVE
  participant COMP as ECU-IF-DISP
  participant FS as Direct fail-safe generator
  participant DEM as ECU-SY-DEM
  PROD->>GATE: safety frame with CRC and counter
  GATE->>GATE: verify E2E and deadline
  GATE->>COMP: verified release token
  COMP-->>GATE: frame_live and gmsl2_link_state
  alt liveness timeout or link cut
    GATE->>FS: bypass QM compositor
    FS->>DEM: latch fault with gPTP snapshot
    GATE->>PROD: acoustic warning request via ECU-IF-AUD
  else liveness ok
    GATE->>COMP: continue safety surface
  end
```

### 5.6.4 State machine (`stateDiagram-v2`)

```mermaid
stateDiagram-v2
  state "Init and self-test" as INIT
  state "E2E nominal" as NOM
  state "E2E degraded hold" as HOLD
  state "Direct fail-safe" as FS
  state "Latched fault" as FAULT
  [*] --> INIT
  INIT --> NOM : self-test pattern acknowledged
  INIT --> FS : self-test failed
  NOM --> HOLD : single E2E or deadline error
  HOLD --> NOM : valid frame sequence restored
  HOLD --> FS : debounce exceeded or liveness lost
  NOM --> FS : GMSL2 link cut or watchdog trip
  FS --> FAULT : Dem event latched
  FAULT --> INIT : authenticated service clear and power cycle
```

### 5.6.5 I/O, scheduling, calibration and failure modes

| Aspect | Contract |
|---|---|
| Inputs | `ar_overlay`, `mrm_state`, `tell-tale_req`, `ego_pose`, `frame_live`, `gmsl2_link_state`, hardware watchdog, Dem/DM configuration |
| Outputs | `verified_release`, `direct_fs_cmd`, `hud_fault`, `chime_req`, Dem event and gPTP-stamped snapshot requests |
| Scheduling | 5 ms cyclic E2E supervision *(illustrative)* plus interrupt-driven frame-liveness and watchdog; independent power/clock domain per `G4`; static-configured E2E profile with ROM constants |
| Calibration | E2E profile CRC/counter/deadline parameters *(illustrative CRC-8 / 4-bit counter)*, error debounce thresholds, liveness timeout, self-test pattern; AUTOSAR E2E protocol layer independent of SOME/IP [R8] |
| Failure modes / DTC | Lost communication -> `U0100`; GMSL2 link loss -> `B2425` *(illustrative)*; ECU internal / watchdog fault -> `B1342`; display fault -> `B1291`; safe state = direct fail-safe pattern or blank projection plus cluster warning and chime |

---

### 5.7 Shared UDS / DoIP / SOVD diagnostic contract (`DIAG-HUD-001`..`003`)

| Service / DID / RID | Purpose | Gate / interlock |
|---|---|---|
| `0x10` Diagnostic Session Control | Default / Extended / Programming sessions | Programming only in `PARK`, no latched ASIL-B warning *(assumption)* |
| `0x19` Read DTC Information | DTC status, occurrence/ageing counters, gPTP snapshots | Read allowed in all sessions; `0x85` never masks ASIL-B events |
| `0x22` ReadDataByIdentifier | DID `F190` VIN, `F195` SW version, `F19A` RXSWIN *(illustrative)*, `F2A0` distortion-LUT fingerprint, `F2A1` light-engine hours, `F2A2` variant coding | RXSWIN readability per UN R156 [R12] |
| `0x29` Authentication / SecureAccess | Unlock `0x2E` and `0x31` calibration/write services | Required for LUT, variant coding and calibration writes (`SEC-HUD-001`) |
| `0x2A` ReadDataByPeriodicIdentifier | `ambient_lux`, `led_temp`, `ar_registration_valid`, `gmsl2_link_state` *(illustrative periodic set)* | Rate-limited; no safety cue modification |
| `0x2E` WriteDataByIdentifier | Dual-bank variant coding and windshield part-number mapping | `0x29` authentication, dual-bank commit and power-cut safety |
| `0x31` RoutineControl | RID `0x0101` distortion self-test, `0x0102` registration calibration, `0x0103` luminance sweep, `0x0104` thermal derate verification | Abort if safety-relevant drive state active; `0x29` gate |
| `0x85` ControlDTCSetting | Workshop DTC suppression for QM functions only | Hard interlock: ASIL-B warning events always latched |

**Representative DTC table *(illustrative OEM assignments)*:** `U0100` lost communication with producer ECU; `B1291` projection/display panel fault; `B1342` ECU internal / watchdog fault; `B2420` optical LUT CRC invalid; `B2421` distortion out of tolerance; `B2422` AR registration misalignment; `B2423` luminance out of range; `B2424` light-engine overtemperature; `B2425` GMSL2 inner link loss; `B2426` eye-position unavailable/stale; `B2427` ambient sensor plausibility fault; `U2103` network/service configuration fault *(D5 `DIAG-IF-003`)*.

---

### 5.8 Diagram 20 — End-to-end take-over and fail-safe interaction (`sequenceDiagram`)

```mermaid
sequenceDiagram
  participant DRV as Driver
  participant ADAS as HPC-ADAS
  participant CGW as Unidirectional bridge
  participant E2E as SWC-IF-HUD-E2ELIVE
  participant SAFAR as SWC-IF-HUD-SAFAR
  participant OREG as SWC-IF-HUD-OPTREG
  participant HEAD as Optical head
  participant IC as ECU-IF-IC
  participant AUD as ECU-IF-AUD
  DRV->>ADAS: takeover condition arises
  ADAS->>CGW: ar_overlay and mrm_state with E2E
  CGW->>E2E: safety frame
  E2E->>SAFAR: verified cue
  SAFAR->>OREG: request anchor geometry
  OREG-->>SAFAR: ar_geometry valid or flat fallback
  SAFAR->>HEAD: rendered safety frame
  HEAD-->>E2E: frame_live and link status
  alt frame_live timeout or link loss
    E2E->>HEAD: direct fail-safe pattern bypassing QM
    E2E->>IC: redundant tell-tale request
    E2E->>AUD: chime request
  else nominal
    HEAD->>DRV: projected AR take-over cue
  end
```

### 5.9 Diagram 21 — Top-level HUD operational state machine (`stateDiagram-v2`)

```mermaid
stateDiagram-v2
  state "Boot and self-test" as BOOT
  state "Flat tell-tale mode" as FLAT
  state "AR guidance active" as AR
  state "Safety pre-emption" as WARN
  state "Degraded dimming" as DEG
  state "Fail-safe safe state" as SAFE
  [*] --> BOOT
  BOOT --> FLAT : self-test and LUT CRC ok
  BOOT --> SAFE : self-test failed
  FLAT --> AR : registration valid and PSUV coding
  FLAT --> WARN : E2E valid safety warning
  AR --> WARN : E2E valid safety warning
  WARN --> AR : warning cleared and registration valid
  WARN --> FLAT : warning cleared and registration invalid
  AR --> DEG : thermal or supply derate
  DEG --> AR : thermal and supply restored
  AR --> SAFE : liveness loss or link cut
  WARN --> SAFE : render deadline miss
  SAFE --> BOOT : fault cleared and authenticated restart
```

Diagram 5 summarises the joint behaviour of all four SWCs and maps to `SAF-HUD-001`, `SAF-HUD-003`, `SAF-IF-003` and the D5 operational state machine.

---

## 6. Working Concept and Degradation Timeline

1. **Boot (`UC-IF-HUD-001`):** The safety island powers and self-tests the direct fail-safe pattern channel, verifies the dual-bank optical LUT CRC and only then permits the QM compositor to publish any surface *(assumption order)*.
2. **Nominal AR (`UC-IF-HUD-003`):** `ECU-IF-HUD` consumes E2E-protected `ego_pose`, `lane_geometry` and `eye_position`, warps ANCHOR geometry through the windshield distortion LUT and projects world-registered guidance within the *(illustrative)* 50 ms pose-to-photon envelope.
3. **Safety pre-emption (`UC-IF-HUD-002`):** On an ADAS take-over request, `SWC-IF-HUD-E2ELIVE` verifies CRC/counter/deadline, `SWC-IF-HUD-SAFAR` pre-empts guidance and media overlays, `ECU-IF-AUD` ducks audio and sounds a chime, and the cue reaches the driver within the *(illustrative 200 ms)* FTTI.
4. **Presentation fault (`UC-IF-HUD-004`):** Frame-liveness timeout, compositor freeze or GMSL2 link cut forces the direct fail-safe channel or blank projection, with redundant tell-tale on `ECU-IF-IC` and acoustic warning; `ECU-SY-DEM` latches the gPTP-stamped DFC.
5. **Environmental adaptation (`UC-IF-HUD-005`):** `SWC-IF-HUD-DIMTHM` tracks ambient illumination with night glare clamp and a thermal derate ladder; above the *(illustrative)* hard shutoff threshold the light engine is disabled by hardware comparator and eFuse, independent of software scheduling.
6. **Calibration and update (`UC-IF-HUD-006`, `UC-IF-HUD-007`):** Optical LUT and variant coding sit in dual-bank storage; writes require `0x29` authentication and are bound to RXSWIN. OTA staging occurs only in `PARK` with no latched ASIL-B tell-tale, and UCM rollback restores the last verified projection state [R9][R12].

| Timeline stage | Budget | Status / marker |
|---|---|---|
| E2E verify + priority arbitration | < 5 ms *(illustrative)* | `PERF-HUD-001`, `SWC-IF-HUD-E2ELIVE` |
| Warp + render + GMSL2 transport | < 15 ms *(illustrative)* | `PERF-HUD-001`, `PERF-HUD-002` |
| Total warning onset to photon | < 20 ms *(illustrative)*; within *(illustrative 200 ms)* FTTI | `PERF-IF-001`, `SAF-IF-001` |
| Luminance settle after ambient step | < 300 ms *(illustrative)* | `PERF-HUD-003` |

---

## 7. Open Calibration Ledger

1. OEM HARA/TARA sign-off on ASIL-B *(illustrative)* allocation, actual FTTI and warning-onset latency for the HUD versus cluster/chime redundancy.
2. Optical bench qualification per SAE J1757-2 [R3] and ISO/TS 21957:2023 [R4]: virtual-image distance, eyebox, luminance, contrast, uniformity, chromaticity, distortion, aberration and ghosting; numeric thresholds remain *(illustrative / to be calibrated)*.
3. ISO 15005:2017 [R1] dialogue-priority and ISO 15008:2017 [R2] legibility compliance assessment, explicitly accounting for ISO 15008's exclusion of superimposed HUD imagery.
4. End-of-line windshield distortion LUT strategy, thermal-drift coefficients and post-repair recalibration workflow.
5. Eye-position/eyebox availability from `ECU-AD-DMS`, including occlusion, glasses and driver-seat excursion fallbacks.
6. Hypervisor CPU/GPU/RAM/IOMPU partition budgets and FFI evidence per ISO 26262-9:2018 [R6].
7. E2E profile parameters (CRC width, counter width, deadline), liveness timeout and error debounce thresholds.
8. Thermal network model, derate ladder, light-engine lifetime and crank-dip load-shed thresholds.
9. UDS/SOVD diagnostic addressing, `0x29` key lifecycle, RXSWIN binding and security-event logging with `ECU-SY-SOC`.

---

## Reality Cross-Check

| Claim | Primary-source basis | Limitation / reality gap |
|---|---|---|
| Driver dialogue priority is a standardised ergonomic concern, not a stylistic HMI choice; ISO 15005:2017 applies to TICS dialogues while in motion and explicitly excludes TICS failures or malfunctions | ISO 15005:2017 [R1] (accessed 2026-12-26) | The direct fail-safe path for a frozen or black HUD cannot be justified by ISO 15005 alone; it is treated as an ISO 26262 safety mechanism (`SAF-HUD-003`) |
| ISO 15008:2017 specifies minimum image-quality and legibility requirements for dynamic in-vehicle visual presentation, but explicitly **excludes superimposed information on the external field (head-up displays)** | ISO 15008:2017 [R2] (accessed 2026-12-26) | Any numeric ISO 15008 contrast/font threshold must not be asserted as directly normative for AR-HUD; HUD-specific visibility and geometry are covered by ISO/TS 21957:2023 [R4] and SAE J1757-2 [R3] |
| HUD optical performance is measured by dedicated metrology covering virtual-image geometry, eyebox, luminance, contrast, uniformity, distortion, aberration and ghosting; SAE J1757-2 provides measurement methods but does not itself set compliance thresholds | SAE J1757-2 [R3]; ISO/TS 21957:2023 [R4] (accessed 2026-12-26) | All numerical luminance, distortion and timing targets in this dossier remain *(illustrative)* pending OEM optical specification and bench measurement |
| ISO 26262-3:2018 covers item definition, HARA and functional safety concept; ISO 26262-9:2018 covers ASIL decomposition, coexistence of elements and dependent failures; ISO 26262 explicitly does not address nominal performance | ISO 26262-3:2018 [R5]; ISO 26262-9:2018 [R6] (accessed 2026-12-26) | ASIL-B allocation, FTTI and E2E profile parameters are *(illustrative)* and require OEM HARA and safety-case sign-off |
| AUTOSAR AP R24-11 provides `ara::com` (SOME/IP, SOME/IP-SD, S2S, DDS bindings), an E2E protocol layer independent of SOME/IP, per-SoftwareCluster UDS/DoIP and SOVD diagnostic servers, and UCM validation/rollback | AUTOSAR AP R24-11 [R7][R8][R9] (accessed 2026-12-26) | Exact SWC names, four-way partition, CPU/GPU budgets and GMSL2 inner link are *(illustrative / assumption)* architectural refinements, not AUTOSAR-mandated configuration |
| Cybersecurity and update obligations apply to HUD calibration and software packages via TARA, CSMS, authenticated diagnostics and RXSWIN | ISO/SAE 21434:2021 [R10]; UN R155 [R11]; UN R156 [R12] (accessed 2026-12-26) | No vehicle-specific TARA, key lifecycle or back-end PKI design is published here; threat ratings remain to be calibrated |
| Baseline placement `G3+G4` matches the master catalogue and D5 domain derivation for `ECU-IF-HUD` | [Master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) and [D5 domain specification](../domains/05-infotainment-connectivity-hmi.md) (2026-12-26) | A certified legacy optical-distortion black box would activate `G5`; a hard real-time ASIL-D fail-safe projection loop would activate `G1` |

---

## References

1. `[R1]` ISO 15005:2017 — Road vehicles, Ergonomic aspects of transportation and control systems, Dialogue management principles and compliance procedures — https://www.iso.org/standard/69238.html — accessed 2026-12-26.
2. `[R2]` ISO 15008:2017 — Road vehicles, Ergonomic aspects of transport information and control systems, Specifications and test procedures for in-vehicle visual presentation — https://www.iso.org/standard/62784.html — accessed 2026-12-26.
3. `[R3]` SAE J1757-2:2018 — Optical System HUD for Automotive (measurement methods for w-HUD, c-HUD and AR-HUD virtual-image optical performance) — https://doi.org/10.4271/j1757-2_201811 — accessed 2026-12-26.
4. `[R4]` ISO/TS 21957:2023 — Road vehicles, Visibility, Specifications and test procedures for head-up displays (HUD) — https://www.iso.org/standard/75784.html — accessed 2026-12-26.
5. `[R5]` ISO 26262-3:2018 — Road vehicles, Functional safety, Part 3: Concept phase (item definition, HARA, functional safety concept) — https://www.iso.org/standard/68385.html — accessed 2026-12-26.
6. `[R6]` ISO 26262-9:2018 — Road vehicles, Functional safety, Part 9: ASIL-oriented and safety-oriented analyses (decomposition, coexistence, dependent failures) — https://www.iso.org/standard/68391.html — accessed 2026-12-26.
7. `[R7]` AUTOSAR Adaptive Platform R24-11 — Explanation of Adaptive Platform Software Architecture (SOME/IP, SOME/IP-SD, `ara::com`, S2S, DDS) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf — accessed 2026-12-26.
8. `[R8]` AUTOSAR Adaptive Platform R24-11 — Specification of Diagnostics (UDS ISO 14229-1, DoIP ISO 13400-2, SOVD, per-SoftwareCluster diagnostic servers) and Requirements on Communication Management (E2E supervision) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf — accessed 2026-12-26; https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_RS_CommunicationManagement.pdf — accessed 2026-12-26.
9. `[R9]` AUTOSAR Adaptive Platform R24-11 — Specification of Update and Configuration Management (version reporting, resource check, validation, rollback) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf — accessed 2026-12-26.
10. `[R10]` ISO/SAE 21434:2021 — Road vehicles, Cybersecurity engineering (Clause 15 TARA) — https://www.iso.org/standard/70918.html — accessed 2026-12-26.
11. `[R11]` UN Regulation No. 155 [2025/5] — Cyber security and cyber security management system — https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng/pdf — accessed 2026-12-26.
12. `[R12]` UN Regulation No. 156 — Software update and software update management system (RXSWIN, integrity protection, rollback/safe state) — https://treaties.un.org/doc/Publication/MTDSG/Volume%20I/Chapter%20XI/XI-B-16-156.en.pdf — accessed 2026-12-26.
