# SWC-SEAT-OCC: Occupant Detection and Buckle Interface

**ECU:** ECU-BODY-SEAT  
**SWC ID:** SWC-SEAT-OCC  
**Folder:** `ecus/seat-module/swcs/`  
**Status:** Draft (working baseline for review, 2026-12-25)  
**Sources accessed:** 2026-12-25

**Related pages:** [ECU-BODY-SEAT README](../README.md), [Software Architecture](../architecture.md), [Working Concept](../working-concept.md), [Requirements Traceability](../requirements-trace.md), [SWC-SEAT-POS](SWC-SEAT-POS.md), [SWC-SEAT-MEM](SWC-SEAT-MEM.md), [SWC-SEAT-HVAC](SWC-SEAT-HVAC.md), [Seat Position, Memory and Comfort Control](../../../book/02-domains/body/03-functions/seat-comfort.md), [Seat and Comfort Deep Dive](../../../book/02-domains/body/deep-dives/seat-and-comfort.md).

## 1. Purpose and Responsibilities

`SWC-SEAT-OCC` provides an **illustrative body-level occupant detection interface** on ECU-BODY-SEAT. It excites and reads a seat-integrated pressure/occupancy sensor, reads/debounces the seat-belt buckle switch, runs a calibrated classification into EMPTY, CHILD_RESTRAINT, PET, ADULT or UNKNOWN (illustrative), performs plausibility/fault checks, reports occupancy + buckle + validity/health status to the BCM and restraint gateway over LIN, stores DTCs, and provides an occupancy interlock status to `SWC-SEAT-HVAC`. It implements `REQ-BODY-SEAT-009`, `REQ-BODY-SEAT-024` and supports `REQ-BODY-SEAT-008`, `REQ-BODY-SEAT-010` and `REQ-BODY-SEAT-025`.

**Scope boundary and certification caution (normative scope statement).** This SWC is **not** a certified Occupant Classification System (OCS) and does not make airbag deployment or suppression decisions. Occupant classification for restraint decisions is a safety-related restraint-system function; production systems use a dedicated OCS with its own safety concept and calibration (see the deep dive and [US6578871](https://patents.google.com/patent/US6578871), [US7477975](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/7477975), accessed 2026-12-25). The classification here is for body-level belt-reminder support and comfort interlocks only; it is explicitly flagged as illustrative/advisory and must not be used as the sole input for restraint deployment/suppression. Where a separate certified OCS/restraint ECU exists, this SWC does not alter its classification; status frames carry validity/health flags so the restraint gateway and BCM apply their own fallback.

**In scope**

- Pressure/occupancy sensor excitation control, analog/ratiometric acquisition, filtering and open/short/out-of-range/stuck diagnostics (`IF-SEAT-OCC-001`).
- Seat-belt buckle switch acquisition, debounce and circuit diagnostics (`IF-SEAT-OCC-002`).
- Illustrative calibrated classification (EMPTY, CHILD_RESTRAINT, PET, ADULT, UNKNOWN) using pressure/weight, sensor temperature compensation and belt-buckle context; thresholds in protected NVM calibration record (`REQ-SEAT-OCC-003`).
- Plausibility checks: occupancy vs buckle state vs vehicle state, signal stability, range and model checks; validity/health status.
- Status reporting to BCM/restraint gateway via LIN `OccupancyStatus` (`IF-SEAT-OCC-003`) with counter/checksum/validity/health and safe UNKNOWN/INVALID defaults; comfort interlock (`IF-SEAT-OCC-008`) to `SWC-SEAT-HVAC`.
- Calibration storage with CRC and protected calibration service (0x31/0x2E, security access, stationary), DTC event reporting (`IF-SEAT-OCC-007`), power-mode/wake stabilisation.

**Out of scope**

- Restraint-system OCS/airbag firing/suppression decisions, crash sensing, belt-reminder telltale/audible logic (BCM/cluster/restraint ECU), and the certified OCS safety case.
- Seat motion control and memory/easy-entry (SWC-SEAT-POS/MEM); comfort load control (SWC-SEAT-HVAC) - OCC only provides interlock status.
- LIN master scheduling, CAN FD/airbag-bus gatewaying (BCM/restraint gateway).

**Safety and security relevance (illustrative, not certified).** Occupant classification is a safety-related interface to restraint and belt-reminder functions, and misclassification could suppress or enable restraint action or mislead belt reminders. The classification/validity path is provisionally assigned ASIL B aligned with `REQ-BODY-SEAT-009` and `REQ-BODY-SEAT-024`, with calibre/protection functions ASIL A and comfort/diagnostic helpers QM, pending the seat/restraint HARA ([ISO 26262-3:2018](https://www.iso.org/standard/68385.html); [ISO 21448:2022](https://www.iso.org/standard/77490.html), accessed 2026-12-25). This implementation is an **illustrative engineering baseline and is not certified**; a production restraint-path OCS requires its own safety case, calibration validation and homologation evidence (see [FMVSS No. 208](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.208), accessed 2026-12-25). Safe status on any fault/uncertainty is UNKNOWN/INVALID with validity/health flag; it never reports a false valid ADULT/CHILD classification. Security: sensor/calibration data, status frames and diagnostic routines are protected against spoofing/replay/tamper via plausibility, rolling counters/checksums, diagnostic SecurityAccess 0x27/0x29, CRC-protected NVM calibration and secure boot/update per ISO/SAE 21434 and UN R155/R156 (illustrative; TARA assumptions).

## 2. Ports and Interfaces

### Required Ports (inputs)

| Port | Interface / Data Type | Provider | Period / Event | Notes |
|---|---|---|---|---|
| `IF-SEAT-OCC-001` | `OccSensor`: sensor excitation enable, supply monitor, pressure/occupancy ADC raw and sensor temperature ADC | Seat pressure sensor front end via ADC/DIO | 20 ms sample (illustrative) | Sensor excitation off in sleep; open/short/out-of-range detection; sensor stabilisation 500 ms (illustrative) after enable |
| `IF-SEAT-OCC-002` | `BuckleSw`: seat belt buckle switch state | Buckle switch via DIO | 10 ms scan, 20-50 ms debounce (illustrative) | Open/short bias diagnostics; state invalid on circuit fault |
| `IF-SEAT-OCC-004` | `OccCtrl`: LIN Rx frame with ignition/ACC, power mode, reporting enable, calibration trigger, message counter/checksum | BCM via LinIf/Com | 100 ms cyclic or event (illustrative) | 500 ms timeout -> hold/clear reporting per configured behavior and flag fault; stale/replayed frames rejected |
| `IF-SEAT-OCC-005` | Calibration NVM read result: zero offset, empty/child/pet/adult thresholds, temperature coefficients, variant ID, CRC | NvM/EEPROM driver over RTE | Boot and calibration commit | CRC/magic/variant verified; missing/corrupt -> calibration fault |
| `IF-SEAT-OCC-006` | Diagnostic calibration service request: 0x31 zero/calibrate/verify, 0x2E calibration write with session/security/stationary flags | Dcm over RTE | Event | Protected; session drop/timeout aborts routine |
| Platform supply monitor | Filtered KL30, board temperature via RTE | SBC/ADC | 10-100 ms | Used for power/supply flags and snapshot data |

### Provided Ports (outputs)

| Port | Interface / Data Type | Consumer | Period / Event | Notes |
|---|---|---|---|---|
| `IF-SEAT-OCC-003` | `OccupancyStatus`: LIN Tx frame with occupant class (EMPTY/CHILD_RESTRAINT/PET/ADULT/UNKNOWN), seat occupied flag, buckle state (buckled/unbuckled/invalid), validity/health, message counter, checksum, advisory/illustrative tag | BCM and restraint gateway via BCM over LIN | 100 ms or on change (illustrative) | First status after wake reports UNKNOWN until sensor settled; stale/missing -> consumer uses its default; explicitly body-level, not certified OCS |
| `IF-SEAT-OCC-008` | `OccupancyComfortStatus`: occupant class, vacant/child-restraint/pet/adult/unknown, valid/health flag | SWC-SEAT-HVAC over RTE | 100 ms or on change | Invalid/missing -> HVAC uses conservative default (no OCC-dependent inhibit) |
| `IF-SEAT-OCC-005` | Calibration NVM write request (record + CRC + verify read-back) | NvM/EEPROM driver over RTE | Event | Only after secured calibration routine; never blocks sensor reporting |
| `IF-SEAT-OCC-007` | `OccDtcEvent`: DTC IDs `B1B30`-`B1B35` with enable condition and snapshot data | Dem over RTE | Event | Snapshot: raw pressure/ADC, sensor temp, supply, buckle state, class/validity, calibration state |
| Safe default status | Forced UNKNOWN/INVALID status when sensor/calibration invalid or task/watchdog fault | BCM/restraint gateway via status frame; HVAC via RTE | Within 100 ms of fault (illustrative) | Never reports false ADULT/CHILD; no command to restraint ECU |

## 3. Internal Behaviour and State Machine

```mermaid
stateDiagram-v2
    [*] --> Init
    Init --> Stabilizing: self-test pass and calibration valid
    Init --> Fault: self-test fail or calibration missing
    Stabilizing --> Normal: sensor settled for 500 ms and in range
    Stabilizing --> Fault: sensor out of range or settle timeout 2 s
    Normal --> Implausible: plausibility or buckle mismatch debounced
    Implausible --> Normal: consistent readings for 3 cycles
    Implausible --> Fault: fault persists or sensor out of range
    Normal --> Fault: sensor open or short or stuck or calibration CRC fail
    Normal --> Sleep: OccCtrl sleep or power mode off
    Fault --> Sleep: sleep command or power off
    Sleep --> Stabilizing: wake event and sensor excitation enabled
    Fault --> Init: ignition cycle or diagnostic clear and retest
```

**Behavioural rules**

1. **Sensor acquisition:** on wake, enable excitation, wait sensor stabilisation 500 ms (illustrative), sample pressure ADC every 20 ms, filter (moving average/debounce) and convert using calibrated sensor curve; supply/sensor-temperature compensation applied within calibrated limits. Before settled, classification is UNKNOWN with validity false.
2. **Buckle acquisition:** scan buckle switch every 10 ms, debounce 20-50 ms, diagnose open/short bias conditions for > 1 s (illustrative); report buckled/unbuckled/invalid.
3. **Classification (illustrative):** compare compensated pressure/weight against calibrated thresholds to select EMPTY, CHILD_RESTRAINT, PET or ADULT, with hysteresis to avoid chatter; belt state and seat/vehicle context refine plausibility (not a certified OCS algorithm). Thresholds are calibration data owned by the OEM/sensor supplier, not fixed values in software. Class transitions are debounced (e.g., 100-300 ms illustrative) and flagged with confidence/validity.
4. **Plausibility and cross-checks:** detect sensor stuck (no variation across configured window), implausible step, range violation, and occupancy/buckle mismatch (e.g., buckle reported buckled while seat classified EMPTY beyond a configured window -> plausibility fault `B1B32-29`); validate incoming `OccCtrl` counter/checksum; reject stale/replayed frames.
5. **Status reporting:** publish `IF-SEAT-OCC-003` every 100 ms or on change (illustrative) with class, occupied flag, buckle state, validity/health and rolling counter/checksum; publish `IF-SEAT-OCC-008` to HVAC. On invalid sensor/calibration/timeout, status becomes UNKNOWN/INVALID within 100 ms (illustrative) and DTC set.
6. **Fault handling and healing:** open/short > 1 s -> UNKNOWN/INVALID + DTC; stuck/implausible -> debounce and DTC; heal after 3 consecutive fault-free diagnostic cycles (illustrative) and valid calibration; sensor/calibration fault shall not disable seat motion or other body functions (`REQ-SEAT-OCC-007`).
7. **Calibration protection:** calibration changes only via extended session + SecurityAccess 0x27 or Authentication 0x29, vehicle stationary, with CRC/read-back verification and variant match; rejected writes/routines leave data unchanged and are logged. Missing/invalid calibration forces UNKNOWN and DTC until calibrated (`REQ-SEAT-OCC-009`).
8. **Scope/safety boundary enforcement:** classifier output is advisory body-level data; SWC never modifies a separate OCS/restraint classification, never issues deployment/suppression commands, and exposes validity/health so BCM/restraint gateway can ignore or fall back (see Section 1; `REQ-SEAT-OCC-013`).

## 4. Sequence Diagram

```mermaid
sequenceDiagram
    actor OCCUPANT as Occupant
    participant SENS as Pressure sensor and buckle switch
    participant OCC as SWC-SEAT-OCC
    participant NVM as Occupancy calibration NVM
    participant BCM as BCM and restraint gateway
    participant HVAC as SWC-SEAT-HVAC

    OCCUPANT->>SENS: Sit on front passenger seat
    OCC->>NVM: Read calibration record and CRC at boot or wake
    NVM-->>OCC: Thresholds, offsets and validity
    loop Every 20 ms while awake
        OCC->>SENS: Excite sensor and sample pressure/temperature
        SENS-->>OCC: Raw pressure and temperature ADC
        OCC->>OCC: Filter, compensate and classify with hysteresis
        OCC->>SENS: Read and debounce buckle switch
        SENS-->>OCC: Buckled or unbuckled or circuit fault
    end
    OCC->>OCC: Run plausibility and cross-checks
    alt Valid calibration and settled sensor
        OCC->>BCM: OccupancyStatus class, buckle, validity via IF-SEAT-OCC-003
        OCC->>HVAC: OccupancyComfortStatus via IF-SEAT-OCC-008
    else Sensor fault or calibration invalid or implausible
        OCC->>BCM: OccupancyStatus UNKNOWN or INVALID with health flag
        OCC->>HVAC: OccupancyComfortStatus invalid
        OCC->>OCC: Store DTC B1B30 or B1B31 or B1B32 or B1B33
    else LIN OccCtrl timeout or counter mismatch
        OCC->>OCC: Reject frame and set integrity DTC B1B35-87
        OCC->>BCM: Hold safe UNKNOWN status until valid frames return
    end
```

## 5. Use Cases

| Use Case | Name | Trigger | Postcondition |
|---|---|---|---|
| `UC-SEAT-OCC-001` | Classify front passenger occupancy and report status | Occupant sits/leaves or buckle state changes; periodic classification cycle | Occupancy/classification + buckle + validity reported to BCM/restraint gateway and comfort interlock updated |
| `UC-SEAT-OCC-002` | Calibrate occupant sensor | Service technician runs secured zero/span/threshold calibration | Calibration record with CRC stored in protected NVM; validity flag set after verification |
| `UC-SEAT-OCC-003` | Detect sensor/plausibility fault and enter fail-safe status | Sensor open/short/stuck, calibration missing/corrupt, or plausibility mismatch | UNKNOWN/INVALID status reported, DTC stored, BCM/restraint apply own fallback |
| `UC-SEAT-OCC-004` | Provide comfort occupancy interlock to HVAC | Occupant class becomes vacant/child restraint/pet/adult/invalid | HVAC receives valid or invalid interlock status; invalid data does not cause unsafe comfort inhibit |

### UC-SEAT-OCC-001: Classify front passenger occupancy and report status

- **Actor(s):** Occupant/driver (primary); pressure sensor, buckle switch, BCM/restraint gateway, HVAC (supporting).
- **Goal:** Provide timely, plausible body-level occupancy and buckle status to body/restraint consumers for belt-reminder support and comfort interlocks.
- **Preconditions:** ECU awake in RUN/permitted mode, calibration valid, sensor settled, supply in range.
- **Trigger:** Periodic 20 ms sampling/classification cycle or change in pressure/buckle state; `OccCtrl` reporting enabled.
- **Main Success Scenario:** 1. OCC samples/compensates pressure and buckle state. 2. Applies hysteresis classification to EMPTY/CHILD_RESTRAINT/PET/ADULT. 3. Checks plausibility and calibration. 4. Publishes `OccupancyStatus` within 100 ms/on change with class, occupancy, buckle, validity/health and counter/checksum. 5. Publishes `OccupancyComfortStatus` to HVAC.
- **Alternative Scenarios:** **A1 - Buckle state changes while occupant remains seated:** buckle flag updates within 100 ms (illustrative) and belt-reminder support receives new status. **A2 - Occupant leaves:** class transitions to EMPTY after hysteresis; comfort interlock advises vacant auto-off timer. **A3 - Occupant shifts position:** class remains stable via hysteresis or reports UNKNOWN during uncertainty rather than rapidly toggling.
- **Fault Scenarios:** **F1 - Sensor open/short:** UNKNOWN/INVALID and DTC `B1B30-11/-13`. **F2 - Stuck/implausible signal or buckle mismatch:** DTC `B1B31-29`/`B1B32-29`, invalidity flag. **F3 - Calibration missing/corrupt:** DTC `B1B33-54`, UNKNOWN. **F4 - `OccCtrl` timeout/replay:** reject/hold safe status; DTC `B1B35-87` for integrity.
- **Postconditions:** Success - current valid status available to consumers; comfort interlock current. Failure - UNKNOWN/INVALID with health flag, DTC stored, fallback applied by consumers, no false valid adult/child output.
- **Linked requirements and scenarios:** `REQ-SEAT-OCC-001` to `-008`, `-011`, `-012`, `-013`, `-014`; `SCN-SEAT-OCC-001`, `-002`, `-003`, `-004`, `-005`, `-006`, `-009`; body `REQ-BODY-SEAT-009`, `-024`; `SCN-BODY-SEAT-005`, `-020`.
- **Notes:** Classification is not certified OCS; FMVSS 208 belt reminder relies on occupancy/buckle status plus BCM/cluster logic; thresholds/calibration are OEM/sensor-supplier data.

### UC-SEAT-OCC-002: Calibrate occupant sensor

- **Actor(s):** Service technician/tester (primary); Dcm, NvM, BCM/gateway, sensor fixture/known loads (supporting).
- **Goal:** Set zero offset, temperature compensation and class thresholds for the installed seat sensor and store them with integrity protection.
- **Preconditions:** Extended diagnostic session, SecurityAccess 0x27 or Authentication 0x29 passed, vehicle stationary in Park, supply 9-16 V, sensor healthy, known calibration loads/fixture applied per service procedure.
- **Trigger:** Secured 0x31 calibration routine or 0x2E calibration write on `IF-SEAT-OCC-006`.
- **Main Success Scenario:** 1. OCC validates session/security/stationary and sensor health. 2. Runs zero/known-load steps, computes/accepts coefficients and thresholds. 3. Validates ranges and variant. 4. Writes `OccupantCalib` to inactive NVM copy, verifies read-back/CRC, switches active copy. 5. Sets calibration valid and resumes reporting valid status.
- **Alternative Scenarios:** **A1 - No-load zeroing only:** zero offset adjusted while thresholds retained (if allowed by routine). **A2 - Calibration aborted:** power loss/session drop leaves previous valid record active; calibration invalid until complete.
- **Fault Scenarios:** **F1 - Security/session/stationary not met:** reject with negative response, no write, attempt logged. **F2 - Sensor fault during calibration:** abort routine, DTC `B1B30`/`B1B31`, status UNKNOWN. **F3 - NVM write/verify failure:** keep previous copy, DTC `B1B10-49` via MEM/platform, calibration remains invalid/unchanged.
- **Postconditions:** Success - valid calibration record active, status valid after settling. Failure - previous record intact or calibration invalid, UNKNOWN status, DTC as applicable.
- **Linked requirements and scenarios:** `REQ-SEAT-OCC-001`, `-003`, `-005`, `-007`, `-009`, `-012`; `SCN-SEAT-OCC-007`; body `REQ-BODY-SEAT-025`, `-009`; `SCN-BODY-SEAT-020`.
- **Notes:** Calibration values are OEM/supplier-controlled safety data; threshold examples from patents (child 6-year-old vs 5th-percentile adult) illustrate why calibration matters.

### UC-SEAT-OCC-003: Detect sensor/plausibility fault and enter fail-safe status

- **Actor(s):** Service technician/driver (secondary); sensor/buckle, Dcm/Dem, BCM/restraint gateway, HVAC (supporting).
- **Goal:** Detect sensor/plausibility faults, report safe UNKNOWN/INVALID status and store diagnostic evidence without disrupting unrelated seat functions.
- **Preconditions:** ECU awake, normal monitoring active, valid calibration initially or fault occurring at boot.
- **Trigger:** Sensor open/short/out-of-range, stuck signal, implausible step, occupancy/buckle mismatch, missing/invalid calibration, or sensor settle timeout.
- **Main Success Scenario:** 1. OCC detects and debounces the fault condition. 2. Marks status invalid/UNKNOWN and publishes within 100 ms (illustrative) to BCM/restraint gateway and HVAC. 3. Stores DTC with snapshot. 4. Seat motion remains unaffected; BCM/restraint apply their own fallback. 5. After 3 fault-free diagnostic cycles and valid calibration, status returns valid and DTC heals per Dem.
- **Alternative Scenarios:** **A1 - Transient glitch:** filtered/debounced, no status change/DTC. **A2 - Occupancy/buckle mismatch:** status may remain valid with plausibility flag or become UNKNOWN per calibration, and DTC `B1B32-29` set.
- **Fault Scenarios:** **F1 - Fault present at boot:** Init -> Fault, UNKNOWN status, DTC, no delay to seat motion/comfort operations. **F2 - Fault during sleep/wake:** sensor re-stabilises on wake, UNKNOWN until valid; DTC preserved.
- **Postconditions:** Failure/degraded - UNKNOWN/INVALID status with health flag, DTC stored, consumers use fallback; no false adult/child classification.
- **Linked requirements and scenarios:** `REQ-SEAT-OCC-004`, `-005`, `-006`, `-007`, `-012`, `-013`; `SCN-SEAT-OCC-004`, `-005`, `-006`, `-008`; body `REQ-BODY-SEAT-009`, `-024`; `SCN-BODY-SEAT-005`, `-020`.
- **Notes:** Fault isolation must not block seat motion or comfort ventilation; the OCC validity flag is the sole safety signal to consumers.

### UC-SEAT-OCC-004: Provide comfort occupancy interlock to HVAC

- **Actor(s):** Occupant/driver (indirect), `SWC-SEAT-HVAC` (consumer), sensor/buckle (supporting).
- **Goal:** Inform comfort control of vacant/child-restraint/pet/adult/invalid occupancy to enable auto-off and child-seat heating limits without unsafe inhibits.
- **Preconditions:** OCC classification/validity available; HVAC comfort request active or pending.
- **Trigger:** Change in `OccupancyStatus`/validity or periodic 100 ms update.
- **Main Success Scenario:** 1. OCC publishes `IF-SEAT-OCC-008` with class/vacancy/child status and valid flag. 2. HVAC applies configured vacant auto-off or child-restraint heating limit when valid. 3. OCC continues monitoring; updates on change.
- **Alternative Scenarios:** **A1 - Invalid occupancy:** OCC sends invalid flag; HVAC does not apply OCC-dependent inhibit and follows normal request/timeout rules. **A2 - Pet on seat:** class PET is reported (illustrative) and HVAC uses configured companion-animal comfort policy (engineering assumption; default treat similar to small occupant, no restraint claim).
- **Fault Scenarios:** **F1 - OCC task stalled/status missing:** HVAC treats status invalid/missing, no OCC-dependent inhibit; OCC DTC/watchdog handles system fault.
- **Postconditions:** Success - HVAC receives accurate interlock state; invalid state leads to conservative non-inhibit behavior and diagnostics.
- **Linked requirements and scenarios:** `REQ-SEAT-OCC-003`, `-004`, `-007`, `-010`, `-011`; `SCN-SEAT-OCC-002`, `SCN-SEAT-OCC-008`; body `REQ-BODY-SEAT-008`, `-024`; `SCN-BODY-SEAT-014`.
- **Notes:** Comfort use of occupancy data is body-level only; restraint usage remains with certified OCS/restraint ECU.

### Scenarios

#### SCN-SEAT-OCC-001: Normal - adult occupies seat and buckles belt

- **Preconditions:** ECU in RUN, calibration valid, sensor settled, `OccCtrl` reporting enabled, no active fault.
- **Trigger:** Adult sits on front passenger seat and later buckles the seat belt.
- **Expected Behavior:** Within 100 ms after debounce/hysteresis, OCC reports ADULT with occupied flag and validity/health true, buckle transitions UNBUCKLED to BUCKLED with updated status within 100 ms of buckle debounce; counter/checksum increments each frame; `IF-SEAT-OCC-008` publishes valid ADULT to HVAC; no DTC.
- **Fault Injection:** None (normal flow).
- **Recovery:** N/A.
- **Linked Requirements:** `REQ-SEAT-OCC-001`, `REQ-SEAT-OCC-002`, `REQ-SEAT-OCC-003`, `REQ-SEAT-OCC-004`, `REQ-SEAT-OCC-008`.
- **Given/When/Then:** Given a valid calibrated sensor, when an adult sits and fastens the belt, then the module reports ADULT/BUCKLED with valid status within 100 ms of the change.

#### SCN-SEAT-OCC-002: Normal and boundary - child restraint and pet classification

- **Preconditions:** ECU in RUN, calibration valid, sensor settled, suitable test masses/dummies or calibrated loads applied; sub-cases child restraint and pet.
- **Trigger:** Child restraint or pet-sized load is placed on the front passenger seat.
- **Expected Behavior:** OCC classifies CHILD_RESTRAINT for the calibrated child-restraint load and PET for the pet load (illustrative class set), reports class with valid status and buckle state; status frame carries advisory/body-level tag; HVAC receives class for comfort policy; no certified-OCS claim is made and no restraint decision is commanded.
- **Fault Injection:** None; boundary sub-case near classification threshold produces UNKNOWN/validity uncertain rather than an unstable false class.
- **Recovery:** Hysteresis holds class stable; near-threshold ambiguity reports UNKNOWN with DTC `B1B32-29` only if persists (debounced).
- **Linked Requirements:** `REQ-SEAT-OCC-003`, `REQ-SEAT-OCC-004`, `REQ-SEAT-OCC-006`, `REQ-SEAT-OCC-010`, `REQ-SEAT-OCC-013`.
- **Given/When/Then:** Given the calibrated sensor, when a calibrated child-restraint or pet load is applied, then the module reports the corresponding illustrative class with validity and advisory status, without altering any certified restraint classification.

#### SCN-SEAT-OCC-003: Boundary - empty seat with buckled buckle or object

- **Preconditions:** ECU in RUN, calibration valid, sensor settled; seat empty but buckle latched or an object rests on seat.
- **Trigger:** Buckle is fastened with no occupant, or a small object changes pressure below empty threshold and stays.
- **Expected Behavior:** OCC classifies EMPTY (or UNKNOWN for ambiguous object) with buckle BUCKLED; cross-plausibility flags occupancy/buckle mismatch and sets `B1B32-29` after debounce; status reports validity/health and mismatch; comfort interlock reflects empty/unknown; belt-reminder/restraint logic in BCM/restraint uses its own fallback.
- **Fault Injection:** Buckle switch forced closed on empty seat; small object placed on seat.
- **Recovery:** Once buckle unbuckled or pressure/class consistent for 3 cycles, plausibility clears; DTC heals per Dem.
- **Linked Requirements:** `REQ-SEAT-OCC-002`, `REQ-SEAT-OCC-006`, `REQ-SEAT-OCC-012`.
- **Given/When/Then:** Given the seat is empty and the buckle is latched, when the mismatch persists beyond the debounce window, then the module reports EMPTY/invalid-plausibility and stores `B1B32-29`.

#### SCN-SEAT-OCC-004: Fault - pressure sensor open or short circuit

- **Preconditions:** ECU in RUN, normal sensor operation, calibration valid.
- **Trigger:** Pressure sensor wiring opens or shorts to ground/supply while active.
- **Expected Behavior:** ADC reads outside valid window for > 1 s (illustrative), OCC reports UNKNOWN/INVALID within 100 ms of detection with validity false to BCM/restraint gateway and HVAC, stores DTC `B1B30-11` or `B1B30-13` with snapshot; seat motion is unaffected; HVAC does not apply OCC-dependent inhibit; BCM/restraint apply their own default.
- **Fault Injection:** Sensor signal open, short-to-ground, short-to-supply.
- **Recovery:** Moving to Fault/Sleep; after repair, valid stable signal for 3 cycles and re-stabilisation, status valid and DTC heals; no false ADULT/CHILD reported during fault.
- **Linked Requirements:** `REQ-SEAT-OCC-001`, `REQ-SEAT-OCC-005`, `REQ-SEAT-OCC-007`, `REQ-SEAT-OCC-010`, `REQ-SEAT-OCC-012`.
- **Given/When/Then:** Given the occupant sensor is active, when its signal leaves the valid ADC range for more than 1 s, then the module reports UNKNOWN/INVALID and stores a sensor-circuit DTC.

#### SCN-SEAT-OCC-005: Fault - sensor stuck or implausible signal

- **Preconditions:** ECU in RUN, sensor within electrical range so range check passes, calibration valid, seat occupancy changing or loaded.
- **Trigger:** Sensor output freezes at a constant value while pressure changes, jumps implausibly, or contradicts buckle/occupancy history.
- **Expected Behavior:** OCC debounces stuck/implausibility per calibration (e.g., no variation over configured window, implausible step; illustrative 10 s), reports UNKNOWN/INVALID with health flag, stores DTC `B1B31-29` or `B1B32-29` with snapshot; comfort interlock becomes invalid; seat motion unaffected.
- **Fault Injection:** Freeze sensor ADC value; inject step/out-of-calibrated-range value; simulate sensor temperature drift beyond compensation.
- **Recovery:** After sensor signal varies plausibly/stable valid for 3 cycles, status valid; DTC heals; no automatic restraint conclusion from invalid interval.
- **Linked Requirements:** `REQ-SEAT-OCC-005`, `REQ-SEAT-OCC-006`, `REQ-SEAT-OCC-007`, `REQ-SEAT-OCC-012`.
- **Given/When/Then:** Given the seat is occupied/unoccupied during a test, when the sensor reading stays frozen beyond the plausibility window, then the module reports UNKNOWN/INVALID and stores an implausibility DTC.

#### SCN-SEAT-OCC-006: Low voltage and sleep/wake - sensor stabilisation

- **Preconditions:** ECU entering sleep or waking from sleep/LIN wake, calibration valid, sensor excitation controllable.
- **Trigger:** Sleep command/power off then wake event, or supply drops below about 9 V and recovers.
- **Expected Behavior:** In sleep, sensor excitation is off and module meets sleep-current budget; on wake, OCC enables excitation, reports UNKNOWN until sensor settles 500 ms (or 2 s timeout -> Fault `B1B30`/`B1B31`), then valid classification if stable; after low-voltage recovery, status valid only after stabilisation and new mode; no false valid status during unsettled interval.
- **Fault Injection:** Wake with sensor disconnected; supply 12 V -> 8 V -> 12 V during operation; rapid wake/sleep cycles.
- **Recovery:** Sensor settles and valid status resumes; if not, Fault/DTC; low-voltage DTC `B1B41-16` heals via platform after hysteresis + good cycles.
- **Linked Requirements:** `REQ-SEAT-OCC-007`, `REQ-SEAT-OCC-011`, `REQ-SEAT-OCC-012`.
- **Given/When/Then:** Given the ECU wakes from sleep, when the occupancy sensor has not yet settled, then the module reports UNKNOWN with validity false until the configured stabilisation time completes.

#### SCN-SEAT-OCC-007: Diagnostics - calibration protection and missing calibration

- **Preconditions:** ECU awake; sub-cases: valid calibration, missing/corrupt calibration, tester in default session/extended session with/without security, vehicle moving.
- **Trigger:** Boot with calibration absent/corrupt, or tester attempts 0x2E calibration write / 0x31 calibration routine (`IF-SEAT-OCC-006`).
- **Expected Behavior:** Missing/corrupt calibration at boot -> UNKNOWN/INVALID, DTC `B1B33-54`; calibration routine requires extended session + SecurityAccess 0x27/0x29 + vehicle stationary; without these, negative response, no change, attempt logged; with valid conditions, calibration stored to protected NVM (CRC/read-back), calibration valid resumes; rejected write leaves previous valid calibration intact.
- **Fault Injection:** Wrong security key, default session, moving vehicle, power loss during calibration write, CRC corruption of calibration record.
- **Recovery:** Previous valid record remains active if interrupted; if none valid, UNKNOWN + DTC until service calibration; DTC heals after valid calibration and 3 good cycles.
- **Linked Requirements:** `REQ-SEAT-OCC-007`, `REQ-SEAT-OCC-009`, `REQ-SEAT-OCC-012`.
- **Given/When/Then:** Given the tester lacks SecurityAccess, when it requests occupant sensor calibration, then the request is rejected and the calibration record is unchanged.

#### SCN-SEAT-OCC-008: Boundary - comfort interlock to HVAC with invalid occupancy

- **Preconditions:** HVAC heating/ventilation request active; OCC valid then transitions to child restraint, vacant, or invalid.
- **Trigger:** Occupancy status changes during active comfort operation.
- **Expected Behavior:** Valid CHILD_RESTRAINT -> `IF-SEAT-OCC-008` reports child class and HVAC limits/inhibits heating per calibration; valid vacant -> HVAC auto-off timer applies; INVALID/UNKNOWN -> HVAC treats the interlock as invalid and does not block ventilation or apply OCC-dependent inhibit, continuing request/timeout rules; OCC reports its own DTC where applicable.
- **Fault Injection:** OCC status switched to invalid/missing; child-restraint class injected; vacant timeout reached.
- **Recovery:** Next valid OCC frame updates interlock; no stuck HVAC inhibit after invalid data clears.
- **Linked Requirements:** `REQ-SEAT-OCC-003`, `REQ-SEAT-OCC-004`, `REQ-SEAT-OCC-007`, `REQ-SEAT-OCC-010`.
- **Given/When/Then:** Given ventilation is active, when OCC reports invalid data, then HVAC continues normal request/timeout behavior rather than applying an OCC-dependent inhibit.

#### SCN-SEAT-OCC-009: Security/integrity - stale or replayed `OccCtrl` frame

- **Preconditions:** ECU awake, reporting enabled, valid LIN communication initially.
- **Trigger:** `OccCtrl` frame with repeated message counter, bad checksum, wrong length/range or stale timestamp is received; or occupancy command is replayed while power mode changed.
- **Expected Behavior:** OCC rejects the frame, keeps safe last/config default reporting (UNKNOWN if reporting state uncertain), does not accept the replayed enable/disable/calibration trigger, increments integrity fault counter, sets DTC `B1B35-87` after debounce (illustrative: 3 consecutive failures), and recovers only after valid successive frames for 500 ms and a new valid trigger if needed.
- **Fault Injection:** Replay previous LIN frame, corrupt checksum, skip counter, duplicate frame; bus stress.
- **Recovery:** Valid frames for 500 ms, DTC heals after 3 cycles; no false valid occupancy status generated by spoofed input.
- **Linked Requirements:** `REQ-SEAT-OCC-004`, `REQ-SEAT-OCC-007`, `REQ-SEAT-OCC-012`, `REQ-SEAT-OCC-014`.
- **Given/When/Then:** Given `OccCtrl` is expected on LIN, when a frame with a repeated counter or bad checksum arrives, then it is rejected, no control state changes and an integrity DTC is stored after debounce.

## 6. Requirements

| ID | Title | Requirement | Rationale | ASIL | Source | Verification | Scenarios | Status |
|---|---|---|---|---|---|---|---|---|
| REQ-SEAT-OCC-001 | Occupancy pressure sensor acquisition and excitation control | The SWC shall enable sensor excitation only while awake, sample pressure/occupancy ADC and sensor temperature every 20 ms (illustrative), filter and temperature-compensate readings, disable excitation in sleep, and confirm sensor settled for 500 ms (illustrative) before reporting a valid classification. | Provides stable sensor data with low sleep current and avoids classifying during power-up transients. | B | REQ-BODY-SEAT-009; REQ-BODY-SEAT-024; StR-BODY-SEAT-005; deep dive occupant detection ([seat-and-comfort.md](../../../book/02-domains/body/deep-dives/seat-and-comfort.md)) | Test - bench sensor sweep/temperature test, HIL ADC and sleep-current test | SCN-SEAT-OCC-001, SCN-SEAT-OCC-004, SCN-SEAT-OCC-006 | Draft |
| REQ-SEAT-OCC-002 | Seat belt buckle switch acquisition and diagnostics | The SWC shall scan the buckle switch every 10 ms, debounce 20-50 ms (illustrative), detect open/short circuit bias faults for more than 1 s, and report buckled/unbuckled/invalid state with diagnostic status. | Buckle state supports belt reminders and cross-plausibility; circuit faults must not masquerade as buckled. | B | REQ-BODY-SEAT-024; StR-BODY-SEAT-005; FMVSS No. 208 belt-reminder context ([eCFR](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.208)) | Test - bench buckle open/short/debounce test, HIL fault injection | SCN-SEAT-OCC-001, SCN-SEAT-OCC-003 | Draft |
| REQ-SEAT-OCC-003 | Illustrative occupant classification | The SWC shall classify the front passenger seat as EMPTY, CHILD_RESTRAINT, PET, ADULT or UNKNOWN using calibrated, hysteresis-bounded pressure/weight thresholds with temperature compensation and buckle/context inputs; thresholds shall be OEM/sensor calibration data and classification is advisory body-level only (not a certified OCS). | Provides occupancy information for belt-reminder support and comfort interlocks; explicit illustrative scope prevents misuse for restraint decisions. | B | REQ-BODY-SEAT-009; REQ-BODY-SEAT-024; StR-BODY-SEAT-005; US7477975 ([patent](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/7477975)); [ISO 21448:2022](https://www.iso.org/standard/77490.html) | Test - bench calibrated-load/dummy sweep, SIL classification/hysteresis tests, Inspection - calibration spec | SCN-SEAT-OCC-001, SCN-SEAT-OCC-002, SCN-SEAT-OCC-008 | Draft |
| REQ-SEAT-OCC-004 | Occupancy status reporting to BCM and restraint gateway | The SWC shall publish `OccupancyStatus` on LIN with class, occupied flag, buckle state, validity/health, advisory tag and rolling counter/checksum every 100 ms or on change (illustrative), within 100 ms of change, and shall transmit UNKNOWN/INVALID with health flag before sensor/calibration validity and on any fault; it shall validate incoming `OccCtrl` counter/checksum/range and reject stale/replayed frames. | Consumers need timely, integrity-checked validity-tagged occupancy; invalid status must be unambiguous so restraint/BCM can fall back. | B | REQ-BODY-SEAT-009; REQ-BODY-SEAT-024; StR-BODY-SEAT-005; Assumption (frame period/integrity) | Test - SIL frame encoding/timing, HIL CRC/counter/timeout injection, bus load test | SCN-SEAT-OCC-001, SCN-SEAT-OCC-004, SCN-SEAT-OCC-009 | Draft |
| REQ-SEAT-OCC-005 | Occupant sensor fault detection | The SWC shall detect pressure sensor open/short/out-of-range (ADC window for > 1 s illustrative), stuck signal (no variation over configured window) and implausible steps, debounce them, report UNKNOWN/INVALID and set DTCs `B1B30-11/-13` or `B1B31-29` with snapshot data. | Sensor electrical or signal faults must not yield a false valid classification. | B | REQ-BODY-SEAT-009; REQ-BODY-SEAT-024; deep dive diagnostics | Test - bench/HIL open/short/stuck/step fault injection, UDS DTC verification | SCN-SEAT-OCC-004, SCN-SEAT-OCC-005 | Draft |
| REQ-SEAT-OCC-006 | Occupancy/buckle/vehicle-state cross-plausibility | The SWC shall cross-check occupancy/classification against buckle state, signal stability and vehicle/power state, and shall set `B1B32-29` (after debounce) and mark status uncertain/invalid when a persistent impossible combination occurs (e.g., buckled while EMPTY beyond configured window). | Detects plausible-range but physically inconsistent states (object, stuck sensor, buckle fault) beyond simple range checks. | B | REQ-BODY-SEAT-024; REQ-BODY-SEAT-009; Assumption (plausibility rules/thresholds) | Test - SIL plausibility matrix, HIL mismatch injection test | SCN-SEAT-OCC-002, SCN-SEAT-OCC-003, SCN-SEAT-OCC-005 | Draft |
| REQ-SEAT-OCC-007 | Fail-safe status on invalid data, calibration or timeout | On sensor fault, invalid/missing calibration, sensor settle timeout, `OccCtrl` timeout, or internal inconsistency, the SWC shall report UNKNOWN/INVALID with validity/health false within 100 ms (illustrative), store the applicable DTC, shall not block seat motion or other body functions, and shall heal only after valid signal/calibration and 3 fault-free cycles. | Consumers can apply their own fallback; invalid status must never be reported as valid adult/child; body functions must remain available. | B | REQ-BODY-SEAT-009; REQ-BODY-SEAT-024; REQ-BODY-SEAT-010 | Test - HIL fault/timeout injection, SIL state/latch tests, UDS healing test | SCN-SEAT-OCC-004, SCN-SEAT-OCC-005, SCN-SEAT-OCC-006, SCN-SEAT-OCC-007, SCN-SEAT-OCC-009 | Draft |
| REQ-SEAT-OCC-008 | Belt-reminder support timing | The SWC shall provide occupancy and buckle state changes to the BCM within 100 ms (illustrative) after debounce/hysteresis so BCM/cluster belt-reminder logic can meet FMVSS 208-style visual/audible reminder behaviour; the SWC does not directly drive telltales or audible warnings. | Timely status supports regulatory belt-reminder functions while keeping HMI ownership in BCM/cluster. | B | REQ-BODY-SEAT-024; FMVSS No. 208 ([eCFR](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.208)) | Test - HIL status latency test, bench buckle/occupancy change test | SCN-SEAT-OCC-001, SCN-SEAT-OCC-003 | Draft |
| REQ-SEAT-OCC-009 | Calibration storage and protected update | The SWC shall store occupant calibration (zero offset, thresholds, temperature coefficients, variant) in NVM with CRC and verify read-back; it shall accept calibration writes/routines only in extended session with SecurityAccess 0x27 or Authentication 0x29 and vehicle stationary, reject/log unauthorized attempts without data change, and force UNKNOWN + `B1B33-54` when calibration is missing/corrupt. | Calibration determines classification safety correctness; protected storage prevents tamper/corruption. | A | REQ-BODY-SEAT-009; REQ-BODY-SEAT-025; ISO/SAE 21434 TARA assumption | Test - HIL security/session/stationary matrix, bench NVM power-loss/CRC test, penetration test | SCN-SEAT-OCC-007 | Draft |
| REQ-SEAT-OCC-010 | Comfort occupancy interlock output | The SWC shall publish `IF-SEAT-OCC-008` with class/vacancy/child-restraint/validity every 100 ms or on change (illustrative) to `SWC-SEAT-HVAC`; valid vacant/child-restraint states enable configured auto-off/limit, while invalid/missing status shall be flagged invalid and shall not cause an OCC-dependent comfort inhibit. | Supports comfort energy/child-seat policies without letting bad occupancy data block ventilation/heating safety behavior. | QM | REQ-BODY-SEAT-008; REQ-BODY-SEAT-024; Assumption (comfort interlock policy) | Test - SIL interlock matrix, HIL OCC-to-HVAC status injection | SCN-SEAT-OCC-002, SCN-SEAT-OCC-008 | Draft |
| REQ-SEAT-OCC-011 | Power-mode, sleep/wake and stabilisation behaviour | The SWC shall disable sensor excitation in sleep, meet the module sleep-current target while off, re-enable excitation on wake, and report UNKNOWN/validity false until the sensor has settled for 500 ms or until a 2 s timeout produces a DTC. | Reliable occupancy reporting across power modes with low quiescent drain and no transient misclassification. | QM | REQ-BODY-SYS-002; REQ-BODY-SYS-005; REQ-BODY-SYS-003; Assumption (sensor settling values) | Test - HIL sleep/wake/rapid-cycle test, bench quiescent-current and settling-time test | SCN-SEAT-OCC-006 | Draft |
| REQ-SEAT-OCC-012 | Occupancy DTC storage, snapshot and healing | The SWC shall report `B1B30`-`B1B35` faults to Dem with enable conditions, debounce and snapshot/extended data (raw pressure/ADC, temperature, supply, buckle state, class/validity, calibration flags) and heal after configured fault-free cycles and valid calibration. | Enables diagnosis and service of sensor/plausibility/calibration faults and preserves evidence. | QM | REQ-BODY-SEAT-009; REQ-BODY-SYS-012; REQ-BODY-SYS-013; deep dive diagnostics | Test - HIL/bench fault injection with UDS 0x19/0x14/snapshot/healing tests | SCN-SEAT-OCC-003, SCN-SEAT-OCC-004, SCN-SEAT-OCC-005, SCN-SEAT-OCC-007, SCN-SEAT-OCC-009 | Draft |
| REQ-SEAT-OCC-013 | Safety boundary and non-interference with restraint classification | The SWC shall treat its occupancy classification as advisory body-level data, shall not issue airbag deployment/suppression commands or modify any separate certified OCS classification, shall tag status as body-level/uncertified, and shall expose validity/health so BCM/restraint ECU can apply fallback; a production restraint path requires a certified OCS and restraint safety case. | Prevents misuse of an illustrative classifier in restraint decisions and keeps the safety/security responsibility boundary explicit. | QM | REQ-BODY-SEAT-009; StR-BODY-SEAT-005; ISO 26262-3 scope allocation (Assumption); [deep dive occupant detection](../../../book/02-domains/body/deep-dives/seat-and-comfort.md) | Inspection - architecture/interface specification; Analysis - interface safety boundary review; HIL status-tag test | SCN-SEAT-OCC-002, SCN-SEAT-OCC-004 | Draft |
| REQ-SEAT-OCC-014 | Diagnostic message integrity and anti-replay | The SWC shall validate `OccCtrl` frame counter/checksum/range and its own transmitted status counter, reject stale, duplicated, replayed or malformed frames, ignore invalid control triggers (including calibration trigger) until valid, count integrity failures and set DTC `B1B35-87` after debounce (illustrative: 3 failures), and recover after valid frames for 500 ms. | LIN has no sender authentication; counter/checksum validation and anti-replay reduce spoofing/replay risk for a safety-related status interface. | QM | ISO/SAE 21434 TARA assumption; [Murvay et al.](https://www.aut.upt.ro/~pal-stefan.murvay/papers/designing-security-in-vehicle-networks-body-control-module-BCM-viewpoint.pdf); REQ-BODY-SEAT-009 | Test - SIL checksum/counter tests, HIL replay/corruption fault injection, penetration test | SCN-SEAT-OCC-009 | Draft |

## 7. Internal Data and Error Handling

**Key state variables (illustrative):**

- Sensor state: excitation enable, settling timer, raw/filtered pressure ADC, sensor temperature, supply monitor, calibration valid flag/version/CRC, zero offset, class thresholds (empty/child/pet/adult) and hysteresis values, classification state (`EMPTY`, `CHILD_RESTRAINT`, `PET`, `ADULT`, `UNKNOWN`), class confidence/uncertainty timer, stuck/mismatch timers.
- Buckle: debounced state, raw state, open/short fault timer, buckle-valid flag.
- Communications/control: `OccCtrl` last counter/checksum/time, reporting-enable flag, power mode, integrity-failure counter, calibration-session flag, DTC snapshot buffer.
- Outputs: last valid `OccupancyStatus`, validity/health, comfort interlock status, sequence counter.

**Error detection and reaction:**

| Error / condition | Detection | Reaction | DTC / recovery |
|---|---|---|---|
| Pressure sensor short to ground | ADC below minimum for > 1 s | Report UNKNOWN/INVALID with health flag; comfort interlock invalid | `B1B30-11`; heal 3 good cycles + valid stable signal |
| Pressure sensor open/short to supply | ADC above maximum for > 1 s | Same | `B1B30-13`; heal 3 good cycles |
| Signal stuck/implausible step/out-of-range | No variation over window; step/range check; model/temperature check | Report UNKNOWN/INVALID; comfort interlock invalid; motion unaffected | `B1B31-29`; valid stable signal 3 cycles |
| Occupancy/buckle mismatch | Cross-plausibility rule and debounce | Mark uncertain/invalid per calibration; report plausibility flag | `B1B32-29`; consistent readings 3 cycles |
| Calibration missing/corrupt | NVM CRC/magic/variant at boot/commit | Report UNKNOWN/INVALID; recall independent | `B1B33-54`; secured calibration routine |
| Buckle switch open/short | Bias diagnostic > 1 s | Report buckle state invalid; occupancy classification still reported if valid | `B1B34-11`; 3 good cycles |
| `OccCtrl` counter/checksum/timeout/integrity failure | Frame validation and 500 ms timeout | Reject stale/replayed frames; hold safe reporting state; no invalid trigger accepted | `B1B35-87` after 3 failures; valid frames 500 ms |
| Sensor not settled after wake | Settling timer 2 s timeout | Report UNKNOWN until valid; if timeout expires -> Fault | `B1B30`/`B1B31` as applicable; recalibrate/recheck |
| Internal task/watchdog failure | WdgM/platform monitor | Platform resets ECU; status must not report valid in unsafe state | `B1B40-49` from platform; restart self-test |
| Low supply voltage | SBC/platform supply monitor | Report status per power mode; platform stops comfort/motion as needed; OCC holds safe status during brown-out | `B1B41-16` from platform; valid after recovery + settle |

## 8. Scheduling and Resource Notes

- **Sensor/classification task:** 20 ms period, <= 1 ms WCET budget (illustrative); filter, compensation, classification and plausibility. Buckle scan 10 ms (can share 10 ms switch task), <= 0.2 ms.
- **Reporting task:** 100 ms or on change; encode `IF-SEAT-OCC-003` LIN frame and `IF-SEAT-OCC-008` RTE data; <= 0.5 ms WCET (illustrative).
- **NVM/calibration:** read at boot in <= 50 ms (illustrative); calibration write only in service routine, NVM operation asynchronous; CRC/read-back verification; never blocks classification/reporting beyond a deterministic brief busy state.
- **Memory:** static buffers for filters, calibration table, snapshot buffer and two status frame buffers; no dynamic allocation; double-buffered calibration record for atomic update.
- **Stack:** <= 0.75 KB task stack illustrative; verified by stack analysis.
- **Timing:** change to status report <= 100 ms (illustrative); sensor settle 500 ms (illustrative); DTC healing 3 cycles; all bounded and tested.

## 9. Verification

- **Unit/SIL tests:** ADC conversion/compensation/filtering, classification threshold/hysteresis, buckle debounce/diagnostic, plausibility rules, state machine, status encoding/counter/checksum, calibration storage validation, scope-boundary tag enforcement.
- **Bench sensor tests:** known-load/calibrated dummy sweep (adult, child restraint, pet-size, empty, object), temperature sweep, sensor open/short/stuck/step, buckle open/short/bounce, sensor settling time and sleep-current measurement.
- **HIL tests:** LIN `OccCtrl` timeout/checksum/counter/replay, `OccupancyStatus` timing and encoding, HVAC interlock integration, DTC 0x19/0x14/snapshot/healing, calibration security/session/stationary matrix, power-mode/wake/low-voltage/sleep current.
- **Scope/assurance review:** architecture/interface inspection that OCC is advisory, status is tagged, validity/health is exposed, no restraint command path exists, and BCM/restraint fallback is documented; this is not a substitute for a certified OCS safety case.
- **Coverage:** structural coverage targets per [ISO 26262-6:2018](https://www.iso.org/standard/68388.html) to be agreed in the safety plan; ASIL B classification/validity units target decision/MC/DC coverage as required (illustrative). Linked requirements mapped in Section 10 and [requirements-trace.md](../requirements-trace.md).

## 10. Traceability

| Upstream body requirement | This SWC requirement | SWC scenario | Body scenario | Test / verification |
|---|---|---|---|---|
| REQ-BODY-SEAT-008 | REQ-SEAT-OCC-010 | SCN-SEAT-OCC-008 | SCN-BODY-SEAT-014 | SIL/HIL OCC-to-HVAC interlock test |
| REQ-BODY-SEAT-009 | REQ-SEAT-OCC-001, -003, -004, -005, -006, -007, -008, -013 | SCN-SEAT-OCC-001, SCN-SEAT-OCC-002, SCN-SEAT-OCC-003, SCN-SEAT-OCC-004, SCN-SEAT-OCC-005, SCN-SEAT-OCC-006 | SCN-BODY-SEAT-005, -020 | Bench sensor sweep/fault injection; HIL status/timing; inspection of scope boundary |
| REQ-BODY-SEAT-010 | REQ-SEAT-OCC-007, -011, -014 | SCN-SEAT-OCC-006, SCN-SEAT-OCC-009 | SCN-BODY-SEAT-005 | HIL power-mode/timeout/integrity fault injection |
| REQ-BODY-SEAT-024 | REQ-SEAT-OCC-002, -003, -004, -006, -007, -008, -010, -013 | SCN-SEAT-OCC-001, SCN-SEAT-OCC-002, SCN-SEAT-OCC-003, SCN-SEAT-OCC-004, SCN-SEAT-OCC-008 | SCN-BODY-SEAT-020 | Bench buckle/occupancy test; HIL belt-reminder status latency |
| REQ-BODY-SEAT-025 | REQ-SEAT-OCC-009, -014 | SCN-SEAT-OCC-007, SCN-SEAT-OCC-009 | SCN-BODY-SEAT-020 | HIL security/session/calibration test; penetration test |
| REQ-BODY-SYS-002, -003, -005, -006, -007, -012, -013, -014 | REQ-SEAT-OCC-007, -011, -012, -014 | SCN-SEAT-OCC-006, SCN-SEAT-OCC-007, SCN-SEAT-OCC-009 | SCN-BODY-SYS-002, -003, -005, -006, -007, -012, -013, -014 | HIL sleep/wake/low-voltage/diag tests; bench current test |

## 11. References

1. [ISO 26262-3:2018, Road vehicles - Functional safety - Part 3: Concept phase](https://www.iso.org/standard/68385.html) - accessed 2026-12-25.
2. [ISO 26262-6:2018, Road vehicles - Functional safety - Part 6: Product development at the software level](https://www.iso.org/standard/68388.html) - accessed 2026-12-25.
3. [ISO 21448:2022, Road vehicles - Safety of the intended functionality](https://www.iso.org/standard/77490.html) - accessed 2026-12-25.
4. [ISO/SAE 21434:2021, Road vehicles - Cybersecurity engineering](https://www.iso.org/standard/70918.html) - accessed 2026-12-25.
5. [ISO 14229-1:2026, Unified diagnostic services (UDS) - Part 1: Application layer](https://www.iso.org/standard/87962.html) - accessed 2026-12-25.
6. [ISO 14229-7, UDSonLIN](https://www.iso.org/standard/81381.html) - accessed 2026-12-25.
7. [ISO 16750-2:2023, Road vehicles - Electrical loads](https://www.iso.org/standard/76119.html) - accessed 2026-12-25.
8. [UN Regulation No. 155, cyber security and cyber security management system](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) - accessed 2026-12-25.
9. [UN Regulation No. 156, software update and software update management system](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) - accessed 2026-12-25.
10. [FMVSS No. 208, 49 CFR 571.208, Occupant Crash Protection (eCFR)](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.208) - accessed 2026-12-25.
11. [NHTSA ESV 2003 occupant classification system paper (18ESV-000206)](https://www-nrd.nhtsa.dot.gov/pdf/esv/esv18/CD/Files/18ESV-000206.pdf) - accessed 2026-12-25.
12. [US7477975 B2 occupant classification threshold calibration](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/7477975) - accessed 2026-12-25.
13. [US6578871 B2 vehicle occupant weight detection system](https://patents.google.com/patent/US6578871) - accessed 2026-12-25.
14. [GAO-01-596 advanced airbags report](https://www.govinfo.gov/content/pkg/GAOREPORTS-GAO-01-596/html/GAOREPORTS-GAO-01-596.htm) - accessed 2026-12-25.
15. [Murvay et al., Designing security for in-vehicle networks: a Body Control Module centered viewpoint](https://www.aut.upt.ro/~pal-stefan.murvay/papers/designing-security-in-vehicle-networks-body-control-module-BCM-viewpoint.pdf) - accessed 2026-12-25.
16. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) - accessed 2026-12-25.
17. [LIN-CIA specifications](https://www.lin-cia.org/specifications/) - accessed 2026-12-25.
18. [Seat and Comfort Deep Dive](../../../book/02-domains/body/deep-dives/seat-and-comfort.md) - accessed 2026-12-25.
19. [Seat Position, Memory and Comfort Control function page](../../../book/02-domains/body/03-functions/seat-comfort.md) - accessed 2026-12-25.
20. [Body Requirements Catalogue](../../../book/02-domains/body/04-requirements/requirements-catalogue.md) - accessed 2026-12-25.
