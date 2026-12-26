# SWC-RLS-DIAG: Sensor Faults, Contamination, DTC and Limp-Home Default

**SWC ID:** SWC-RLS-DIAG  
**Runs on:** ECU-BODY-RLS ([README](../README.md), [architecture](../architecture.md), [working concept](../working-concept.md))  
**Status:** Draft (working baseline for review, 2026-12-26)  
**Sources accessed:** 2026-12-25/26

## 1. Purpose and Responsibilities

SWC-RLS-DIAG supervises the optical, electrical, calibration, supply and communication health of ECU-BODY-RLS. It detects IR emitter and photodiode/ADC faults, contamination and obstruction on the windscreen (water film, mud, snow, ice, condensation, coating drift), stuck or drifting calibration, supply and temperature excursions, and LIN/CAN communication faults. It qualifies faults with debounce, produces the limp-home default command (validity = INVALID and `0xFFFF` lux sentinel, illustrative) that [SWC-RLS-SENSE](SWC-RLS-SENSE.md) publishes, reports diagnostic events to BCM-hosted Dem or local Dem/UDSonLIN with freeze-frame data, manages healing, and enforces secured diagnostics and coding writes (`REQ-BODY-EXT-037`, `REQ-BODY-WIP-006`, `REQ-BODY-SYS-012`..`REQ-BODY-SYS-014`, `REQ-BODY-SYS-018`, `REQ-BODY-SYS-020`).

Component-level sensor-interface diagnostics capability (ASIL-B diagnostics and ASIL-A rain channels) is illustrated by the onsemi NCV76124 (vendor: [onsemi NCV76124 datasheet](https://www.onsemi.com/download/public-data-sheet/pdf/ncv76124-pd-d.pdf), accessed 2026-12-25); this is a component claim, not a system ASIL allocation for ECU-BODY-RLS.

**The SWC does not:** calculate or publish ambient lux or rain intensity for control (`SWC-RLS-SENSE` owns measurement and publication); store BCM-side network DTCs for class I/II responders (the BCM owns those, e.g. `U1C01-87` in [dtc-catalogue.md](../../../book/02-domains/body/07-diagnostics/dtc-catalogue.md)); decide lamp or wiper fallback actuation (BCM `SWC-BCM-LIGHT` and `SWC-BCM-WIPER`); or implement the UDS transport/session stack (AUTOSAR Dcm / BCM gateway).

**Upstream context.** [exterior lighting](../../../book/02-domains/body/03-functions/exterior-lighting.md) (`REQ-BODY-EXT-037`, `SCN-BODY-EXT-012`, `SCN-BODY-EXT-022`), [exterior lighting deep dive](../../../book/02-domains/body/deep-dives/exterior-lighting.md) (`REQ-BODY-EXT-037` invalid for more than 1 s illustrative, 3 s resume illustrative; `SCN-BODY-EXT-022`), [wiper and washer](../../../book/02-domains/body/03-functions/wiper-and-washer.md) (`REQ-BODY-WIP-006`, `SCN-BODY-WIP-003`), [body diagnostics](../../../book/02-domains/body/07-diagnostics/README.md), [spec 002 requirements](../../../specs/002-auto-light-control/v-model/requirements.md) (`FR-004`, `FR-005`, `FR-007`, `FR-011`, `FR-012`) and [spec 002 level-chain](../../../specs/002-auto-light-control/level-chain.md) (documented timing discrepancy).

## 2. Ports and Interfaces

### Required Ports (inputs)

| Port | Interface / Data Type | Provider | Period / Event | Notes |
|---|---|---|---|---|
| P-RawOptical | `IF-RLS-SENSE-001` `RlsRawOptical` (IR reference, rain and ambient ADC, NTC, ADC validity) | Optical AFE | 10 ms (illustrative) | Used for emitter, photodiode and saturation checks |
| P-PlausibilityMetrics | `RlsPlausibilityMetrics` (reject counters, stuck counter, step delta, wide/narrow delta, filtered values) | [SWC-RLS-SENSE](SWC-RLS-SENSE.md) | 20 ms (illustrative) | Input to contamination and drift monitors |
| P-SupplyTemp | Supply voltage, internal rail status, PMIC flags, board NTC, validity | PMIC / ADC | 10-100 ms (illustrative) | Diagnostic gating outside 9-16 V (ISO 16750-2:2023 code C) |
| P-ComStatus | LIN/CAN error counter, frame age, NAD, checksum/counter error flags | LinIf / CanIf | Event / 20 ms | Communication fault supervision |
| P-Calibration | `IF-RLS-DIAG-003` `RlsCalibration` (thresholds, optical gain, NAD, CRC, version) | NvM | Startup / coding change | CRC mismatch triggers factory default and event |
| P-UdsDiagReqResp | `IF-RLS-DIAG-005` `UdsDiagReqResp` (session, security 0x27/0x29, DID read/write, RID, DTC clear) | BCM gateway / Dcm via RTE | Event | Dcm enforces access control; DIAG checks preconditions |
| P-PowerMode | `IF-RLS-DIAG-004` `RlsPowerMode` (INIT, RUN, STANDBY, SLEEP, LIMP_HOME, wake cause, reset reason) | Power manager | Event / 100 ms | Selects enabled monitors |

### Provided Ports (outputs)

| Port | Interface / Data Type | Consumer | Period / Event | Notes |
|---|---|---|---|---|
| P-DiagStatus | `IF-RLS-DIAG-001` `RlsDiagStatus` (fault mask, contamination flag, supply class, temperature validity, limp-home request, heal state) | [SWC-RLS-SENSE](SWC-RLS-SENSE.md) | 20 ms / event | SENSE converts limp-home request to INVALID and `0xFFFF` sentinel |
| P-RlsEventDem | `IF-RLS-DIAG-002` `RlsEventDem` (event ID, pass/fail, freeze-frame snapshot, aging/healing request) | BCM Dem (class I/II signal-based host) or local Dem / Dcm (class III or CAN FD variant) | Event | Snapshot: raw wide/narrow/IR ADC, lux, rain, supply, temperature, calibration version, LIN error counter |
| P-FrameStatus | Sensor status and contamination bit for `RLS_LightRainSts` | SWC-RLS-SENSE | 20 ms or 100 ms (open calibration item) | Mapped to `IF-BCM-LIGHT-003` and `IF-BCM-WIPER-003` |
| P-SecEventLog | Rejected coding/diagnostic access counter and event summary | BCM gateway / Dcm | Event | Supports UN R155 security-event logging at vehicle level |

## 3. Internal Behaviour and State Machine

The diagnostic task runs every 100 ms (illustrative); hard supply and ADC-range checks run in the 10 ms fast task. Monitors are gated by power mode, supply window (9-16 V, ISO 16750-2:2023 code C, [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), accessed 2026-12-25) and temperature validity (-40 to +85 degC illustrative class per ISO 16750-4:2023, [ISO 16750-4:2023](https://www.iso.org/standard/77580.html), accessed 2026-12-25). Freeze-frame data are captured at the fault and published to Dem or the BCM host; DTC status bits, aging and healing follow AUTOSAR Dem or BCM Dem configuration ([AUTOSAR SWS Diagnostic Event Manager R20-11](https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_DiagnosticEventManager.pdf), accessed 2026-12-25; ISO 14229-1:2026, [ISO 14229-1](https://www.iso.org/standard/87962.html), accessed 2026-12-25).

```mermaid
stateDiagram-v2
    [*] --> INIT
    INIT --> NORMAL: self test pass and calibration CRC pass
    INIT --> LIMP_HOME: self test fail or calibration CRC fail
    NORMAL --> MONITOR_DEGRADED: contamination or plausibility warning
    MONITOR_DEGRADED --> NORMAL: valid plausible window passes
    MONITOR_DEGRADED --> LIMP_HOME: fault confirmed by debounce
    NORMAL --> LIMP_HOME: hard optical or supply fault
    LIMP_HOME --> HEAL_WAIT: fault cause removed
    HEAL_WAIT --> NORMAL: heal timer and self test pass
    HEAL_WAIT --> LIMP_HOME: fault recurs during heal
    NORMAL --> SUPPLY_FROZEN: supply outside valid window
    SUPPLY_FROZEN --> INIT: supply recovered above 9 V
    LIMP_HOME --> SLEEP: LIN go to sleep acknowledged
    NORMAL --> SLEEP: LIN go to sleep acknowledged
    SLEEP --> INIT: LIN or KL15 wake
    note right of LIMP_HOME: Validity false and 0xFFFF lux sentinel
    note right of SUPPLY_FROZEN: Diagnostics and DTC setting frozen
```

**Monitor behaviour**

- **Optical/electrical fault:** IR emitter open/short is detected from drive-current feedback and missing reflected reference; photodiode or ADC open/short/saturation is detected from rail readings and IR reference deviation (2 consecutive diagnostic samples, illustrative). Hard short or self-test failure requests LIMP_HOME immediately (illustrative <= 50 ms from wake self-test).
- **Contamination and obstruction:** a persistent deviation of the IR reference ratio from the dry baseline, a stuck wet reading without wiper demand, a stuck dry reading during rain, or wide/narrow-channel disagreement beyond the calibrated band increments a contamination counter. A calibrated persistence window (illustrative, to be set from windscreen/glass and coating data) sets the contamination bit in `RLS_LightRainSts`; when confidence is lost, DIAG requests LIMP_HOME rather than publishing a misleading value (`REQ-BODY-EXT-037`, `REQ-BODY-WIP-006`).
- **Drift and stuck calibration:** long-term dry-reference drift beyond the calibrated envelope or `RlsCalibration` CRC/version mismatch sets a calibration fault, loads factory defaults where CRC failed and requests LIMP_HOME until re-qualified (`REQ-BODY-SYS-029`, spec 002 `FR-012`).
- **Supply and temperature gating:** KL30 and internal rails are filtered (illustrative 50 ms) and classified as under-voltage (< 9 V), normal (9-16 V), over-voltage (> 16 V) and extreme/load-dump. Lamp and sensor plausibility diagnostics and DTC setting are frozen outside the valid window to avoid nuisance faults during cold crank and load dump (`REQ-BODY-SYS-006`..`REQ-BODY-SYS-009`). Below the keep-alive threshold (illustrative 6.5 V) optical emitters are disabled and LIMP_HOME is held until supply exceeds 9 V for 500 ms (illustrative).
- **Communication supervision:** LIN/CAN checksum, counter and frame-age errors are counted; if the sensor cannot publish a valid frame or its NAD/diagnostic addressing is invalid, DIAG forces invalid status where bus access permits and reports the event to the BCM host (`REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, `REQ-BODY-WIP-006`). The BCM stores `U1C01-87` for lost communication (illustrative 1 s baseline timeout; spec 002 uses 60 ms; open calibration item).
- **Limp-home default:** DIAG does not invent a lux value. It commands validity = INVALID, `0xFFFF` lux sentinel and rain invalid status so the BCM executes its own documented fallback: manual lighting / fail-to-ON dipped beam (`REQ-BODY-EXT-037`, `SCN-BODY-EXT-012`, spec 002 `FR-004`) and fixed-interval intermittent wiping with degraded-automatic indication (`REQ-BODY-WIP-006`, `SCN-BODY-WIP-003`).
- **Healing:** after the fault cause disappears, HEAL_WAIT requires a calibrated period of valid, plausible samples and a passing self-test before NORMAL; illustrative values are 3 s for auto-light resume (`REQ-BODY-EXT-037`) and 3 consecutive valid frames plus operation cycles for LIN communication healing (`REQ-BODY-WIP-006`). In class III/CAN FD variants the local Dem heals per configured operation cycle; DTCs remain latched until healing or an authorised 0x14 clear (spec 002 `FR-007`, `FR-011`).
- **Diagnostic access control:** NAD assignment, coding writes (0x2E), actuator/self-test routines (0x2F/0x31) and DTC clearing (0x14) require Dcm SecurityAccess 0x27 or Authentication 0x29 with session timeout and attempt lockout; production lock is enforced after EOL (`REQ-BODY-SYS-014`, `REQ-BODY-SYS-018`, ISO/SAE 21434:2021, [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), accessed 2026-12-25; UN R155, [UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security), accessed 2026-12-25). Rejected attempts increment a counter reported to the BCM security-event log.

## 4. Sequence Diagram

```mermaid
sequenceDiagram
    participant FE as Optical Front End
    participant SENSE as SWC-RLS-SENSE
    participant DIAG as SWC-RLS-DIAG
    participant BCM as ECU-BODY-BCM
    participant DEM as BCM Dem or Local Dem
    participant TESTER as Diagnostic Tester via BCM
    FE-->>DIAG: IR reference and raw ADC values
    SENSE->>DIAG: Plausibility metrics and reject counters
    DIAG->>DIAG: Debounce supply contamination and fault checks
    DIAG->>SENSE: Limp-home request INVALID and sentinel
    SENSE-->>BCM: RLS_LightRainSts validity false and 0xFFFF
    DIAG->>DEM: Event fail with freeze-frame snapshot
    BCM->>DEM: Store U1C01-87 or B1A00 per baseline
    BCM->>BCM: Manual lighting and fixed intermittent fallback
    TESTER->>BCM: UDS 0x19 read and 0x22 live data
    BCM-->>TESTER: DTC status and sensor snapshot
    TESTER->>BCM: UDS 0x14 clear without security unlock
    BCM-->>TESTER: Negative response 0x33
    TESTER->>BCM: SecurityAccess 0x27 then 0x14 clear
    BCM->>DEM: Authorised clear after repair
    FE-->>SENSE: Valid plausible samples for heal window
    SENSE->>DIAG: Heal qualification counters clear
    DIAG->>SENSE: Release limp-home
    SENSE-->>BCM: Valid lux rain and status OK
```

## 5. Use Cases

| Use Case | Trigger | Main Flow | Postcondition |
|---|---|---|---|
| UC-RLS-DIAG-001 | Emitter, photodiode, ADC or calibration fault | Debounce -> limp-home invalid sentinel -> event with snapshot -> BCM fallback | No misleading lux/rain published; DTC stored |
| UC-RLS-DIAG-002 | Windscreen contamination, icing or sustained drift | Contamination counter -> contamination bit or INVALID -> BCM degraded auto/manual -> healing after cleaning | Driver informed via degraded indication; no false darkness/rain after recovery |
| UC-RLS-DIAG-003 | Workshop diagnostic read, security check, coding and clear | UDS 0x19/0x22 -> protected action returns NRC 0x33 without unlock -> 0x27/0x29 -> 0x14/0x2E/0x31 | Traceable DTC and live data; tamper rejected and logged |

### UC-RLS-DIAG-001: Optical fault and limp-home default

- **Actor(s):** optical AFE, SWC-RLS-DIAG, SWC-RLS-SENSE, BCM, Dem.
- **Preconditions:** RUN; READY + AUTO low beam and AUTO/Intermittent wiping active.
- **Trigger:** IR emitter open, photodiode/ADC saturation, or calibration CRC mismatch.
- **Main flow:** 1. DIAG detects and debounces fault; 2. requests LIMP_HOME; 3. SENSE publishes validity = FALSE and `0xFFFF` sentinel; 4. DIAG reports event with snapshot; 5. BCM stores DTC and defaults to manual lighting (`REQ-BODY-EXT-037`, `SCN-BODY-EXT-012`) and fixed-interval intermittent wiping (`REQ-BODY-WIP-006`, `SCN-BODY-WIP-003`).
- **Recovery:** after repair and passing self-test plus heal window, DIAG releases LIMP_HOME; DTC heals per Dem or authorised clear.

### UC-RLS-DIAG-002: Contamination and cleaning recovery

- **Actor(s):** optical front end, DIAG, SENSE, BCM.
- **Preconditions:** RUN; moderate rain or snow; windscreen sensing area exposed to mud/salt/ice.
- **Trigger:** IR reference ratio drifts beyond calibrated envelope or wet/dry reading sticks.
- **Main flow:** contamination timer expires -> contamination bit set in `RLS_LightRainSts`; if plausibility can no longer be guaranteed, LIMP_HOME with invalid sentinel -> BCM degraded-automatic indication and manual fallback.
- **Recovery:** after cleaning and a valid plausible window, contamination flag clears and normal measurement resumes; DTC healing requires configured operation cycles or 0x14 clear.

### UC-RLS-DIAG-003: Workshop diagnostics and secured coding

- **Actor(s):** diagnostic tester via BCM gateway, Dcm, DIAG, Dem.
- **Preconditions:** vehicle standstill; supply in range; diagnostic session reachable over LIN (UDSonLIN class III) or CAN FD.
- **Trigger:** tester reads DTCs/live data, attempts coding write or DTC clear, then authenticates.
- **Main flow:** 0x19/0x22 return DTC and snapshot; unauthorised 0x2E/0x14/0x31 returns NRC 0x33 with no action and logs a rejection; after 0x27/0x29 unlock, authorised service executes with range/plausibility checks and calibration CRC update; failed attempts trigger lockout (NRC 0x36/0x37).
- **Postcondition:** coding CRC valid, security event logged, safety-relevant BCM fallback unaffected.

## 6. Requirements

| ID | Title | Requirement | Rationale | ASIL / Priority | Source | Verification | Linked Scenarios | Status |
|---|---|---|---|---|---|---|---|---|
| REQ-RLS-DIAG-001 | Optical and electrical fault detection | SWC-RLS-DIAG shall detect IR emitter open/short, photodiode or ADC open/short, ADC rail saturation and reference deviation with 2-sample debounce (illustrative) or immediately on self-test failure, and shall report each fault class distinctly with a freeze-frame snapshot. | A failed optical channel must not publish misleading lux or rain values; distinct faults guide repair. | QM to A (provisional HARA assumption) / High | REQ-BODY-EXT-037, REQ-BODY-SYS-020; onsemi NCV76124 (vendor); engineering assumption | Bench fault injection, unit test | SCN-RLS-DIAG-001 | Draft |
| REQ-RLS-DIAG-002 | Contamination, obstruction and drift detection | SWC-RLS-DIAG shall monitor IR reference ratio, stuck wet/dry state, slow dry-reference drift and wide/narrow-channel disagreement, shall set a contamination bit after a calibrated persistence window (illustrative) and shall request limp-home when measurement confidence is lost. | Water film, mud, snow, ice and condensation are dominant SOTIF hazards of optical RLS. | A (provisional HARA assumption) / High | REQ-BODY-EXT-037, REQ-BODY-EXT-038, REQ-BODY-WIP-006; ISO 21448:2022; Hella and Melexis sources (vendor) | Climatic/windscreen contamination bench test, HIL | SCN-RLS-DIAG-002 | Draft |
| REQ-RLS-DIAG-003 | Supply and temperature diagnostic gating | SWC-RLS-DIAG shall classify supply outside 9-16 V (ISO 16750-2:2023 code C) and temperature outside -40 to +85 degC (illustrative class), freeze plausibility diagnostics and DTC setting outside the valid supply window, disable optical emitters below the keep-alive threshold (illustrative 6.5 V) and restore only after supply exceeds 9 V for 500 ms (illustrative). | Prevents false faults during cold crank and load dump and protects the optical emitter. | QM / High | REQ-BODY-SYS-006..-009; ISO 16750-2:2023; ISO 16750-4:2023; REQ-BODY-EXT-026 | Supply/temperature sweep bench test | SCN-RLS-DIAG-004 | Draft |
| REQ-RLS-DIAG-004 | Limp-home default and BCM fallback interface | On any confirmed sensor fault, calibration CRC failure, contamination-induced loss of confidence or supply excursion, SWC-RLS-DIAG shall command SWC-RLS-SENSE to publish validity = INVALID, `0xFFFF` lux sentinel and rain invalid status (illustrative) without inventing a fallback lux or rain value, so that BCM executes `REQ-BODY-EXT-037` manual lighting and `REQ-BODY-WIP-006` fixed-interval intermittent wiping. | Clear invalid sentinel is the only safe sensor output; BCM owns the actuation fallback. | QM to A (provisional) / High | REQ-BODY-EXT-037, REQ-BODY-WIP-006, REQ-BODY-SYS-020; spec 002 FR-004, FR-005; IF-BCM-LIGHT-003; IF-BCM-WIPER-003 | HIL fault injection with BCM restbus | SCN-RLS-DIAG-001, SCN-RLS-DIAG-002 | Draft |
| REQ-RLS-DIAG-005 | DTC reporting, snapshot and healing | SWC-RLS-DIAG shall report each confirmed event with status byte and freeze-frame snapshot (raw wide/narrow/IR ADC, filtered lux, rain, supply, temperature, calibration version, LIN/CAN error counter) to BCM Dem (class I/II baseline) or local Dem/UDSonLIN (class III or CAN FD variant), support UDS 0x19/0x22/0x14 per ISO 14229-1 and heal only after the calibrated valid-sample window plus operation cycles or authorised clear. | Workshop diagnosis and traceable fault healing across power cycles. | QM / High | REQ-BODY-SYS-012, REQ-BODY-SYS-013; REQ-BODY-WIP-006; REQ-BODY-EXT-037; spec 002 FR-007, FR-011; ISO 14229-1; ISO 14229-7; AUTOSAR SWS Dem | UDS/Dem conformance test, power-cycle test | SCN-RLS-DIAG-003 | Draft |
| REQ-RLS-DIAG-006 | Communication fault supervision | SWC-RLS-DIAG shall count LIN/CAN checksum, rolling-counter and frame-age errors, report communication loss to the BCM host for DTC storage (baseline `U1C01-87` illustrative), and force invalid sensor status where bus access permits; the 1 s baseline timeout and spec 002 60 ms timeout remain an open calibration item and shall not be silently merged. | Freshness and integrity of the shared sensor frame underpin both auto light and auto wipe. | A (provisional) / High | REQ-BODY-SYS-020, REQ-BODY-SYS-021, REQ-BODY-WIP-006; IF-BCM-LIGHT-003; IF-BCM-WIPER-003; spec 002 REQ-IF-002 | Bus fault injection, HIL restbus | SCN-RLS-DIAG-004 | Draft |
| REQ-RLS-DIAG-007 | Startup self-test and calibration integrity | At every power-on or wake, SWC-RLS-DIAG shall verify supply, optical reference, ADC range and NvM calibration CRC and monotonic version within 50 ms (illustrative); on failure it shall hold LIMP_HOME, load factory default calibration on CRC mismatch, and report a diagnostic event before any valid frame is published. | Prevents stale or corrupted calibration from biasing sensor data at wake. | QM / High | REQ-BODY-SYS-007, REQ-BODY-SYS-018, REQ-BODY-SYS-029; spec 002 FR-012 | Startup fault injection, bench test | SCN-RLS-DIAG-001, SCN-RLS-DIAG-004 | Draft |
| REQ-RLS-DIAG-008 | Diagnostic access control, NAD and production lock | SWC-RLS-DIAG shall accept NAD assignment, coding writes (0x2E), DTC clear (0x14), actuator or self-test routines (0x2F/0x31) only after Dcm SecurityAccess 0x27 or Authentication 0x29 with session timeout and attempt lockout, shall enforce range and CRC checks on calibration updates, shall lock debug/addressing after production EOL, and shall report rejected attempts for security-event logging. | Prevents tampering with sensor thresholds that could disable automatic lighting or wiping. | QM / High | REQ-BODY-SYS-014, REQ-BODY-SYS-016..-019; REQ-BODY-EXT-045; spec 002 FR-012, NFR-004; ISO/SAE 21434; UN R155 | UDS negative-response and penetration test | SCN-RLS-DIAG-003 | Draft |
| REQ-RLS-DIAG-009 | Open timing discrepancy preservation | SWC-RLS-DIAG shall parameterise fault qualification, healing windows and supervision reaction as calibration values and shall document, without resolving, the difference between the BCM baseline (1 s RLS timeout, 1 s invalid time, 3 s resume; 300 ms / 3-sample darkness qualification) and spec 002 (60 ms RLS timeout, 100 ms debounce, 500 ms sensor-fault fallback, 5 s heal) until an OEM timing specification freezes them. | Keeps competing illustrative timing baselines visible and reviewable. | QM / Medium | [SWC-BCM-LIGHT](../../bcm/swcs/SWC-BCM-LIGHT.md), [deep dive](../../../book/02-domains/body/deep-dives/exterior-lighting.md), [spec 002 level-chain](../../../specs/002-auto-light-control/level-chain.md); REQ-BODY-EXT-037, REQ-BODY-WIP-006 | Configuration-matrix test, review | SCN-RLS-DIAG-001, SCN-RLS-DIAG-004 | Draft |

### Scenarios

#### SCN-RLS-DIAG-001: Optical fault, limp-home default and DTC

- **Scenario ID and Title:** SCN-RLS-DIAG-001 - Optical fault, limp-home default and DTC.
- **Preconditions (Given):** Vehicle READY; switch AUTO; low beam ON; wipers AUTO/Intermittent; supply 13.5 V; calibration CRC valid.
- **Trigger (When):** IR emitter opens, photodiode/ADC saturates or calibration CRC mismatch occurs at wake.
- **Expected Behavior (Then):** DIAG confirms the fault after 2 samples (illustrative) or at self-test, requests LIMP_HOME, SENSE publishes validity = FALSE and `0xFFFF` sentinel, DIAG reports event with snapshot, and BCM enters manual lighting (`REQ-BODY-EXT-037`, `SCN-BODY-EXT-012`) plus fixed-interval intermittent wiping (`REQ-BODY-WIP-006`, `SCN-BODY-WIP-003`).
- **Fault Injection:** IR emitter open/short, ADC rail saturation, calibration CRC corruption, supply step.
- **Recovery:** after repair and passing self-test plus heal window (illustrative 3 s auto-light; 3 s spec 002 heal; open reconciliation), LIMP_HOME releases; DTC heals per Dem configuration or authorised 0x14 clear.
- **Linked Requirements:** REQ-RLS-DIAG-001, REQ-RLS-DIAG-004, REQ-RLS-DIAG-005, REQ-RLS-DIAG-007, REQ-RLS-DIAG-009; upstream REQ-BODY-EXT-037, REQ-BODY-WIP-006, REQ-BODY-SYS-020; SCN-BODY-EXT-012, SCN-BODY-EXT-022, SCN-BODY-WIP-003.

#### SCN-RLS-DIAG-002: Contamination, icing and degradation

- **Scenario ID and Title:** SCN-RLS-DIAG-002 - Contamination, icing and degradation.
- **Preconditions (Given):** RUN; wipers AUTO; ambient dusk with low beam expected ON.
- **Trigger (When):** Mud, salt film, snow or condensation obstructs the windscreen optical area; later the windscreen is cleaned.
- **Expected Behavior (Then):** IR reference ratio and stuck/dry checks detect obstruction, set contamination bit and, when confidence is lost, force validity = INVALID so BCM uses manual lighting or fail-to-ON policy and degraded-automatic indication; no false dry/bright lux is published.
- **Fault Injection:** Artificial dirt film, ice layer, continuous wet film without wiper demand, slow reference drift.
- **Recovery:** valid plausible samples after cleaning clear contamination and release LIMP_HOME; DTC heals after configured operation cycles.
- **Linked Requirements:** REQ-RLS-DIAG-002, REQ-RLS-DIAG-004, REQ-RLS-DIAG-005; upstream REQ-BODY-EXT-038, REQ-BODY-WIP-006; SCN-BODY-WIP-003.

#### SCN-RLS-DIAG-003: DTC read, secured clear and coding rejection

- **Scenario ID and Title:** SCN-RLS-DIAG-003 - DTC read, secured clear and coding rejection.
- **Preconditions (Given):** Stored sensor DTC with snapshot; tester reachable via BCM gateway; vehicle standstill.
- **Trigger (When):** Tester runs 0x19/0x22, attempts 0x2E/0x14/0x31 without unlock, unlocks via 0x27/0x29, then performs authorised clear and coding write; out-of-range calibration is also offered.
- **Expected Behavior (Then):** DTC and snapshot are returned; unauthorised actions return NRC 0x33 with no state change and a logged rejection; repeated wrong keys trigger lockout (NRC 0x36/0x37); authorised clear succeeds after repair; out-of-range calibration is rejected with factory default retained.
- **Fault Injection:** Wrong keys, tampered coding CRC, clear while fault still present (DTC re-sets).
- **Recovery:** lockout timer expires; valid key restores access; no fallback behaviour is altered by diagnostic activity.
- **Linked Requirements:** REQ-RLS-DIAG-005, REQ-RLS-DIAG-008; upstream REQ-BODY-SYS-012, REQ-BODY-SYS-013, REQ-BODY-SYS-014, REQ-BODY-SYS-018.

#### SCN-RLS-DIAG-004: Supply excursion, communication loss and sleep/wake

- **Scenario ID and Title:** SCN-RLS-DIAG-004 - Supply excursion, communication loss and sleep/wake.
- **Preconditions (Given):** RUN under BCM LIN schedule; vehicle transitions through cold crank, load dump, LIN frame loss and sleep/wake.
- **Trigger (When):** Supply drops below 9 V or 6.5 V, LIN frames/CRC/counter fail, and BCM issues go-to-sleep followed by wake.
- **Expected Behavior (Then):** diagnostics are frozen outside the valid supply window, invalid sentinel is published where bus access permits, BCM stores communication/link DTC (`U1C01-87` illustrative) and falls back (`REQ-BODY-WIP-006`, spec 002 `FR-005`); go-to-sleep is acknowledged before transceiver sleep; wake executes INIT/SELF-TEST and holds INVALID until qualified.
- **Fault Injection:** Supply 8.5 V / 9 V / 16 V / 16.1 V, LIN stop for 1 s baseline and 60 ms spec 002 profile, CRC/counter errors, sleep/wake chatter.
- **Recovery:** supply above 9 V for 500 ms (illustrative), valid frames and self-test pass restore NORMAL; timing discrepancy remains open.
- **Linked Requirements:** REQ-RLS-DIAG-003, REQ-RLS-DIAG-006, REQ-RLS-DIAG-007, REQ-RLS-DIAG-009; upstream REQ-BODY-SYS-002, REQ-BODY-SYS-003, REQ-BODY-SYS-007, REQ-BODY-SYS-020, REQ-BODY-SYS-023, REQ-BODY-WIP-006; SCN-BODY-WIP-003.

## 7. Internal Data and Error Handling

| Data element | Type | Purpose |
|---|---|---|
| `faultMask` | `uint16` bitfield | Optical, ADC, contamination, calibration, supply and communication fault bits |
| `contamCnt`, `debounceCnt` | `uint8` | Statically allocated debounce and contamination counters |
| `supplyClass` | enum `UV`, `NORMAL`, `OV`, `EXTREME` | Diagnostic gating state |
| `healTimerMs` | `uint16` | Valid-sample heal window (calibration parameter, open discrepancy) |
| `snapshot` | struct | Raw ADC channels, lux, rain, supply, temperature, calibration version, LIN error counter |
| `secRejectCnt` | `uint16` | Rejected diagnostic/NAD/coding attempts |

| Error condition | Return / status | Reaction |
|---|---|---|
| Optical hard fault or self-test fail | `RLS_DIAG_E_HARD` | LIMP_HOME; invalid sentinel; event fail with snapshot |
| Contamination / drift confirmed | `RLS_DIAG_E_CONTAM` | Contamination bit; LIMP_HOME when confidence lost |
| Calibration CRC mismatch | `RLS_DIAG_E_CFG` | Factory default; LIMP_HOME; event fail |
| Supply outside 9-16 V | `RLS_DIAG_E_SUPPLY` | Freeze plausibility and DTC setting; optical emitters off below keep-alive |
| Unauthorised diagnostic / coding request | `RLS_DIAG_E_ACCESS` | NRC 0x33; increment `secRejectCnt`; no state change |

## 8. Scheduling and Resource Notes

`Rls_Diag` runs at 100 ms (illustrative) with WCET <= 2 ms; fast supply/ADC range checks run in the 10 ms fast task with WCET <= 1 ms. Static allocation only, static const threshold tables in Flash, stack <= 2 KiB (illustrative); no dynamic allocation or recursion. MISRA C:2025 and CERT C practices apply (see [level-chain.md](../level-chain.md)).

## 9. Verification

- **Unit / SIL:** fault debounce, contamination counter, supply gating, CRC fallback, healing state transitions, security rejection.
- **Bench:** emitter/photodiode fault injection, contamination rig (mud, salt, ice, condensation), supply and temperature corners, sleep-current measurement.
- **HIL:** UDS/Dem conformance (class III or BCM-hosted), LIN frame loss and CRC/counter injection, both illustrative timing profiles.

## 10. Traceability

| Upstream requirement | This SWC requirement | Scenario | Test |
|---|---|---|---|
| REQ-BODY-EXT-037, REQ-BODY-EXT-038; spec 002 FR-004 | REQ-RLS-DIAG-001, REQ-RLS-DIAG-002, REQ-RLS-DIAG-004 | SCN-RLS-DIAG-001, SCN-RLS-DIAG-002; SCN-BODY-EXT-012, SCN-BODY-EXT-022 | BENCH-RLS-DIAG-001, HIL-RLS-DIAG-001, UT-RLS-DIAG-001 |
| REQ-BODY-SYS-006..-009, REQ-BODY-SYS-020, REQ-BODY-SYS-021, REQ-BODY-WIP-006 | REQ-RLS-DIAG-003, REQ-RLS-DIAG-006 | SCN-RLS-DIAG-004; SCN-BODY-WIP-003 | BENCH-RLS-DIAG-002, HIL-RLS-DIAG-002 |
| REQ-BODY-SYS-012, REQ-BODY-SYS-013; spec 002 FR-007, FR-011; ISO 14229-1/7 | REQ-RLS-DIAG-005 | SCN-RLS-DIAG-003 | HIL-RLS-DIAG-003, IT-RLS-DIAG-001 |
| REQ-BODY-SYS-007, REQ-BODY-SYS-018, REQ-BODY-SYS-029; spec 002 FR-012 | REQ-RLS-DIAG-007, REQ-RLS-DIAG-008 | SCN-RLS-DIAG-001, SCN-RLS-DIAG-003 | UT-RLS-DIAG-002, HIL-RLS-DIAG-004 |
| Documented BCM baseline vs spec 002 timing discrepancy | REQ-RLS-DIAG-009 | SCN-RLS-DIAG-004 | Configuration-matrix review and HIL test |

Full matrix: [requirements-trace.md](../requirements-trace.md).

## Reality Cross-Check
| Claim / value | Source (accessed 2026-12-25/26) | Status |
|---|---|---|
| Sensor-interface ICs provide ASIL-B diagnostics and ASIL-A rain channels at component level | [onsemi NCV76124 datasheet](https://www.onsemi.com/download/public-data-sheet/pdf/ncv76124-pd-d.pdf), accessed 2026-12-25 | Vendor claim; not a system ASIL allocation |
| Contamination, sunlight rejection and optical drift are known RLS limitations | [Melexis MLX75310 application note](https://www.melexis.com/-/media/files/documents/application-notes/application-note-mlx75310-system-design.pdf), accessed 2026-12-25; [Hella RLS brief](https://www.hella.com/resources-soe/assets/documents_global/861_BI_Rain_Light_Sensor_HELLA_EN.pdf), accessed 2026-12-25; [ISO 21448:2022](https://www.iso.org/standard/77490.html), accessed 2026-12-25 | Vendor claim / Standard |
| RLS LIN timeout 1 s (service analogue `U1C01-87`), invalid > 1 s and 3 s auto-light resume | [dtc-catalogue.md](../../../book/02-domains/body/07-diagnostics/dtc-catalogue.md), accessed 2026-12-26; [deep dive](../../../book/02-domains/body/deep-dives/exterior-lighting.md), accessed 2026-12-26; [REQ-BODY-WIP-006](../../../book/02-domains/body/03-functions/wiper-and-washer.md), accessed 2026-12-26 | (illustrative; baseline profile, open reconciliation) |
| RLS LIN timeout 60 ms, 100 ms debounce, 500 ms fault fallback and 5 s heal | [spec 002 spec](../../../specs/002-auto-light-control/spec.md), accessed 2026-12-26; [spec 002 requirements](../../../specs/002-auto-light-control/v-model/requirements.md), accessed 2026-12-26 | (illustrative; spec 002 profile, open reconciliation) |
| 9-16 V supply envelope, UDS/Dem services and security requirements | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), accessed 2026-12-25; [ISO 14229-1](https://www.iso.org/standard/87962.html), accessed 2026-12-25; [ISO 14229-7](https://www.iso.org/standard/81381.html), accessed 2026-12-25; [AUTOSAR SWS Dem](https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_DiagnosticEventManager.pdf), accessed 2026-12-25; [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), accessed 2026-12-25 | Standard |

## References

All external URLs accessed 2026-12-25 unless noted as 2026-12-26 below.

| Ref | Source | URL | Accessed |
|---|---|---|---|
| 1 | onsemi NCV76124 rain/light sensor interface datasheet (vendor) | <https://www.onsemi.com/download/public-data-sheet/pdf/ncv76124-pd-d.pdf> | 2026-12-25 |
| 2 | Melexis MLX75310 application note (vendor) | <https://www.melexis.com/-/media/files/documents/application-notes/application-note-mlx75310-system-design.pdf> | 2026-12-25 |
| 3 | Hella rain/light sensor brief information (vendor) | <https://www.hella.com/resources-soe/assets/documents_global/861_BI_Rain_Light_Sensor_HELLA_EN.pdf> | 2026-12-25 |
| 4 | ISO 21448:2022, SOTIF | <https://www.iso.org/standard/77490.html> | 2026-12-25 |
| 5 | ISO 16750-2:2023, electrical loads | <https://www.iso.org/standard/76119.html> | 2026-12-25 |
| 6 | ISO 16750-4:2023, climatic loads | <https://www.iso.org/standard/77580.html> | 2026-12-25 |
| 7 | ISO 14229-1:2026, UDS | <https://www.iso.org/standard/87962.html> | 2026-12-25 |
| 8 | ISO 14229-7, UDSonLIN | <https://www.iso.org/standard/81381.html> | 2026-12-25 |
| 9 | AUTOSAR SWS Diagnostic Event Manager R20-11 | <https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_DiagnosticEventManager.pdf> | 2026-12-25 |
| 10 | ISO/SAE 21434:2021, road vehicle cybersecurity | <https://www.iso.org/standard/70918.html> | 2026-12-25 |
| 11 | UN Regulation No. 155, cybersecurity and CSMS | <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security> | 2026-12-25 |
| 12 | Repository: [README](../README.md), [architecture](../architecture.md), [working-concept](../working-concept.md), [SWC-RLS-SENSE](SWC-RLS-SENSE.md), [requirements-trace](../requirements-trace.md), [level-chain](../level-chain.md), [dtc-catalogue](../../../book/02-domains/body/07-diagnostics/dtc-catalogue.md), [body diagnostics](../../../book/02-domains/body/07-diagnostics/README.md), [spec 002 spec](../../../specs/002-auto-light-control/spec.md), [spec 002 level-chain](../../../specs/002-auto-light-control/level-chain.md) | Repository relative links | 2026-12-26 |
