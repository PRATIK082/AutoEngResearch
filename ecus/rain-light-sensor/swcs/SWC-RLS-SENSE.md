# SWC-RLS-SENSE: Optical Lux and Rain Acquisition, Filtering and Reporting

**SWC ID:** SWC-RLS-SENSE  
**Runs on:** ECU-BODY-RLS ([README](../README.md), [architecture](../architecture.md), [working concept](../working-concept.md))  
**Status:** Draft (working baseline for review, 2026-12-26)  
**Sources accessed:** 2026-12-25/26

## 1. Purpose and Responsibilities

SWC-RLS-SENSE converts raw windscreen optical measurands into qualified ambient illuminance (lux), rain intensity, validity and sensor status, then assembles and publishes the shared LIN/CAN sensor frame to the BCM. It owns IR modulation synchronisation support, lux linearisation and filtering, rain wetting debounce, plausibility gates (range, saturation, stuck value, step/rate-of-change and wide-versus-narrow channel agreement), rolling counter and checksum/CRC generation, and low-power reporting (`REQ-BODY-EXT-011`, `REQ-BODY-EXT-036`, `REQ-BODY-EXT-038`, `REQ-BODY-WIP-002`, `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`). Optical total reflection and sunlight rejection principles follow the Hella and Melexis public sensor documentation (vendor: [Hella RLS brief](https://www.hella.com/resources-soe/assets/documents_global/861_BI_Rain_Light_Sensor_HELLA_EN.pdf), accessed 2026-12-25; [Melexis MLX75310 application note](https://www.melexis.com/-/media/files/documents/application-notes/application-note-mlx75310-system-design.pdf), accessed 2026-12-25).

**The SWC does not:** decide automatic low-beam activation or wiper speed (BCM `SWC-BCM-LIGHT` and `SWC-BCM-WIPER` own those decisions); drive lamps, wipers or pumps; manage DTC memory, UDS sessions, NAD or calibration writes ([SWC-RLS-DIAG](SWC-RLS-DIAG.md) owns those); or control the PMIC/LIN transceiver directly (power manager in [architecture.md](../architecture.md)).

**Upstream context.** [exterior lighting](../../../book/02-domains/body/03-functions/exterior-lighting.md) (`REQ-BODY-EXT-011`, `REQ-BODY-EXT-036`, `REQ-BODY-EXT-037`, `REQ-BODY-EXT-038`; `SCN-BODY-EXT-011`, `SCN-BODY-EXT-012`, `SCN-BODY-EXT-021`, `SCN-BODY-EXT-022`), [wiper and washer](../../../book/02-domains/body/03-functions/wiper-and-washer.md) (`REQ-BODY-WIP-002`, `REQ-BODY-WIP-006`; `SCN-BODY-WIP-002`, `SCN-BODY-WIP-003`), [body interfaces](../../../book/02-domains/body/06-interfaces/README.md) (`LIN-RLS`), and [spec 002 requirements](../../../specs/002-auto-light-control/v-model/requirements.md) (`REQ-IF-002`, `FR-001`, `FR-003`, `FR-004`).

## 2. Ports and Interfaces

### Required Ports (inputs)

| Port | Interface / Data Type | Provider | Period / Event | Notes |
|---|---|---|---|---|
| P-RawOptical | `IF-RLS-SENSE-001` `RlsRawOptical` (rain reflected IR, wide ambient ADC, optional narrow ambient ADC, IR reference, NTC, ADC validity) | Optical AFE via IoHwAb/Adc | 10 ms (illustrative) | Range and saturation flags checked before filtering |
| P-DemodPhase | Demodulator phase and IR emitter duty feedback | IR driver / Gpt | 10 ms (illustrative) | Synchronous demodulation to reject sunlight and interior lighting |
| P-Calibration | `IF-RLS-DIAG-003` `RlsCalibration` (lux linearisation table, rain thresholds, glass attenuation, debounce, CRC, version) | NvM via RTE / memory abstraction | Startup and coding change | CRC-checked; factory default fallback on mismatch |
| P-DiagStatus | `IF-RLS-DIAG-001` `RlsDiagStatus` (fault mask, contamination flag, supply class, temperature validity, limp-home request) | [SWC-RLS-DIAG](SWC-RLS-DIAG.md) | 20 ms / event | Forces INVALID and sentinel on confirmed fault |
| P-PowerMode | `IF-RLS-DIAG-004` `RlsPowerMode` (INIT, RUN, STANDBY, SLEEP, LIMP_HOME, wake cause) | Power manager | Event / 100 ms | Gates measurement activity and valid publication |
| P-WiperStroke (optional) | Wiper stroke / wiping active status from BCM frame | BCM via LIN | Event | Used for wiper-pass blanking of rain samples (assumption) |

### Provided Ports (outputs)

| Port | Interface / Data Type | Consumer | Period / Event | Notes |
|---|---|---|---|---|
| P-RlsFrame | `IF-RLS-SENSE-002` `RLS_LightRainSts` (ambient lux, rain intensity, validity, sensor status, contamination bit, rolling counter, checksum/CRC) | LIN/CAN Com -> BCM `IF-BCM-LIGHT-003` and `IF-BCM-WIPER-003` (spec 002 `RlsAmbientLight`) | 20 ms or 100 ms (open calibration item, illustrative) | `0xFFFF` lux invalid sentinel on INVALID; counter/checksum per `REQ-BODY-SYS-021` |
| P-PlausibilityMetrics | Raw/filtered values, stuck counter, step delta, wide/narrow delta, confidence | [SWC-RLS-DIAG](SWC-RLS-DIAG.md) | 20 ms (illustrative) | Input to contamination and drift monitors |
| P-SampleState | `RlsSampleState` (INIT, VALID, DEGRADED, INVALID) | [SWC-RLS-DIAG](SWC-RLS-DIAG.md) and power manager | 20 ms (illustrative) | Publication gate for LIN response |

## 3. Internal Behaviour and State Machine

The measurement task runs every 20 ms (illustrative) from 10 ms raw samples. Lux is computed by dark-offset subtraction, temperature and glass-attenuation compensation with static const calibration tables, then median/exponential filtering; rain intensity is derived from demodulated reflected IR relative to a slowly tracked dry reference, with debounce over consecutive wet/dry samples. Thresholds of 1000 lux and 7000 lux and the 5 s to 300 s OFF delay are BCM-side calibration per UN R48 Annex 13 ([EUR-Lex 2026/2595](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng), accessed 2026-12-25); SENSE publishes filtered lux and validity, not lamp decisions.

```mermaid
stateDiagram-v2
    [*] --> INIT
    INIT --> VALID: self test pass and plausibility clear
    INIT --> INVALID: self test fail or calibration CRC fail
    VALID --> DEGRADED: transient plausibility reject
    DEGRADED --> VALID: plausible samples pass debounce
    DEGRADED --> INVALID: rejects persist beyond fault threshold
    VALID --> INVALID: DIAG fault or supply out of range
    INVALID --> DEGRADED: fault cleared and heal window started
    DEGRADED --> SLEEP_PUBLISH: LIN go to sleep acknowledged
    VALID --> SLEEP_PUBLISH: LIN go to sleep acknowledged
    INVALID --> SLEEP_PUBLISH: LIN go to sleep acknowledged
    SLEEP_PUBLISH --> INIT: LIN or KL15 wake
    note right of INVALID: Publish validity false and 0xFFFF sentinel
    note right of DEGRADED: Confidence reduced BCM may hold last valid state
```

**Plausibility and debounce rules (illustrative unless cited).**

- **Range / saturation:** raw ADC at rail or lux above 200000 lux (spec 002 `REQ-IF-002`) rejects the sample; 1 sample rejected, INVALID after 3 consecutive rejects.
- **Stuck value:** unchanged quantised lux for 10 s or rain for 30 s (illustrative) increments the stuck counter and marks INVALID; this covers optical icing, mud and frozen ADC.
- **Step / rate of change:** lux step greater than 100000 lux between consecutive frames (spec 002 edge case, illustrative) or rain gradient above the calibrated limit is rejected for 2 consecutive frames (illustrative) before INVALID; daylight glare and tunnel transitions are therefore qualified rather than treated as instantaneous truth (`REQ-BODY-EXT-038`).
- **Wide vs narrow agreement:** where a narrow-angle/tunnel channel is fitted, sustained disagreement beyond the calibrated band (illustrative) sets a plausibility flag used by the BCM tunnel bridge and contamination diagnosis.
- **Rain debounce:** wet/dry transitions require a calibrated number of consecutive demodulated samples (illustrative 3 samples at 20 ms) to avoid single-drop and wiper-pass artefacts (`REQ-BODY-WIP-002`).
- **Open calibration item:** the darkness ON debounce and frame-age supervision live in the BCM and differ between the baseline (300 ms / 3 samples or 1 s debounce; 1 s timeout) and spec 002 (100 ms debounce; 60 ms timeout), all illustrative. SENSE publishes its own sample validity and confidence and does not silently resolve that discrepancy.

## 4. Sequence Diagram

```mermaid
sequenceDiagram
    participant BCM as ECU-BODY-BCM LIN Master
    participant COM as LIN Com and Responder
    participant SENSE as SWC-RLS-SENSE
    participant DIAG as SWC-RLS-DIAG
    participant AFE as Optical AFE
    BCM->>COM: LIN header 0x3C poll RLS_LightRainSts
    COM->>SENSE: Frame transmit request
    AFE-->>SENSE: Demodulated rain and ambient samples
    SENSE->>SENSE: Linearise filter debounce plausibility
    SENSE->>DIAG: Plausibility metrics and sample state
    DIAG-->>SENSE: Fault mask and contamination status
    SENSE->>COM: Qualified lux rain validity counter checksum
    COM-->>BCM: LIN response 0x3D
    AFE-->>SENSE: Saturated or frozen optical reading
    SENSE->>DIAG: Plausibility reject counter
    DIAG->>SENSE: Confirm INVALID and sentinel
    SENSE->>COM: validity false and 0xFFFF sentinel
    COM-->>BCM: Invalid response
    BCM->>BCM: Manual lighting and fixed intermittent fallback
```

## 5. Use Cases

| Use Case | Trigger | Main Flow | Postcondition |
|---|---|---|---|
| UC-RLS-SENSE-001 | Normal RUN cycle with valid optical samples | Sample -> demodulate -> linearise -> filter -> debounce -> plausibility -> frame with counter/checksum | BCM receives valid lux and rain |
| UC-RLS-SENSE-002 | Darkness or tunnel transition with wide/narrow channels | Cross-check channels, reject transient spike, publish qualified lux | BCM meets `REQ-BODY-EXT-011` and `REQ-BODY-EXT-038` hysteresis without chatter |
| UC-RLS-SENSE-003 | Rain onset and wiper-pass blanking | Debounce wet samples, blank during stroke, publish rain intensity | BCM commands intermittent or continuous wiping (`REQ-BODY-WIP-002`) |
| UC-RLS-SENSE-004 | Invalid or implausible optical data | Reject sample, increment debounce, publish INVALID and `0xFFFF`, notify DIAG | BCM executes manual lighting and fixed intermittent fallback |

### UC-RLS-SENSE-001: Normal ambient lux and rain reporting

- **Actor(s):** BCM LIN master, SWC-RLS-SENSE, optical AFE.
- **Preconditions:** RUN mode; calibration CRC valid; self-test passed; supply inside 9-16 V (ISO 16750-2:2023 code C, [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), accessed 2026-12-25).
- **Main flow:** 1. AFE samples at 10 ms; 2. SENSE demodulates and filters at 20 ms; 3. plausibility gates pass; 4. `RLS_LightRainSts` is assembled with monotonic counter and checksum/CRC; 5. LIN responder returns the frame on master poll.
- **Postcondition:** BCM `SWC-BCM-LIGHT` and `SWC-BCM-WIPER` consume fresh, valid values; `SCN-BODY-EXT-011` and `SCN-BODY-WIP-002` evidence recorded.

### UC-RLS-SENSE-004: Invalid sensor value handling

- **Actor(s):** BCM LIN master, SWC-RLS-SENSE, SWC-RLS-DIAG.
- **Preconditions:** RUN; low beam active in AUTO and wipers in AUTO/Intermittent.
- **Trigger:** ADC saturation, out-of-range lux, stuck value, step discontinuity or DIAG-confirmed fault.
- **Main flow:** 1. SENSE rejects sample and increments reject counter; 2. on debounce expiry sets validity = INVALID and `0xFFFF` lux sentinel; 3. DIAG reports event with snapshot; 4. BCM defaults to manual lighting (`REQ-BODY-EXT-037`, `SCN-BODY-EXT-012`) and fixed-interval intermittent wiping (`REQ-BODY-WIP-006`, `SCN-BODY-WIP-003`).
- **Recovery:** valid plausible samples for the calibrated heal period restore VALID; DTC healing follows BCM/Dem configuration.

## 6. Requirements

| ID | Title | Requirement | Rationale | ASIL / Priority | Source | Verification | Linked Scenarios | Status |
|---|---|---|---|---|---|---|---|---|
| REQ-RLS-SENSE-001 | Ambient lux acquisition and linearisation | SWC-RLS-SENSE shall convert filtered wide-angle photodiode readings to ambient illuminance over the calibrated range (0..200000 lux, 1 lux resolution, illustrative), applying dark-offset, temperature and windscreen attenuation compensation from CRC-checked NvM calibration, and shall mark the value INVALID on out-of-range or saturated ADC readings. | Provides a trustworthy lux measurand for UN R48 Annex 13 automatic light control. | QM / High | REQ-BODY-EXT-011, REQ-BODY-EXT-036; spec 002 REQ-IF-002; TI OPT3001-Q1 (vendor); Melexis MLX75310 (vendor) | Bench lux sweep, unit test | SCN-RLS-SENSE-001, SCN-RLS-SENSE-002 | Draft |
| REQ-RLS-SENSE-002 | Rain intensity acquisition and debounce | SWC-RLS-SENSE shall demodulate reflected IR relative to a tracked dry reference, quantise windscreen wetting to rain intensity (0..100 %, illustrative), apply consecutive-sample debounce (illustrative 3 samples at 20 ms) and wiper-pass blanking where wiper status is available, and publish the value with validity. | Rejects single droplets and wiper artefacts while tracking real rain for auto wiping. | A (provisional HARA assumption) / High | REQ-BODY-WIP-002; Hella RLS brief (vendor); Melexis MLX75310 (vendor) | Bench wetting sweep, HIL fake rain injection | SCN-RLS-SENSE-003 | Draft |
| REQ-RLS-SENSE-003 | Optical filtering and sunlight rejection | SWC-RLS-SENSE shall synchronously demodulate modulated IR rain reflection and apply median or exponential filtering to ambient channels so that direct sunlight, glare and interior illumination do not create false darkness, false rain or chatter; filter time constants shall be calibration parameters with CRC protection. | Sunlight rejection is a known RLS challenge; stable filtering supports tunnel and dusk transitions. | QM / High | REQ-BODY-EXT-038, REQ-BODY-WIP-002; Melexis MLX75310 (vendor) | Sunlight and glare bench test, unit test | SCN-RLS-SENSE-002 | Draft |
| REQ-RLS-SENSE-004 | Lux plausibility gates | SWC-RLS-SENSE shall check every lux sample for calibrated range, ADC saturation, stuck-value duration (illustrative 10 s), step/rate-of-change (illustrative > 100000 lux between frames) and, where fitted, wide versus narrow-angle agreement, rejecting implausible samples and marking the signal INVALID after a calibrated consecutive-reject count. | Prevents a failed or obstructed sensor from commanding unsafe lighting transitions. | QM / High | REQ-BODY-EXT-037, REQ-BODY-EXT-038; spec 002 FR-004, REQ-IF-002; SCN-BODY-EXT-012 | SIL/unit fault injection, HIL | SCN-RLS-SENSE-002, SCN-RLS-SENSE-004 | Draft |
| REQ-RLS-SENSE-005 | Rain plausibility and contamination indicators | SWC-RLS-SENSE shall check rain intensity for stuck wet/dry state (illustrative 30 s), out-of-range quantisation and sustained disagreement with the optical dry reference, and shall expose contamination/plausibility metrics to SWC-RLS-DIAG without silently overriding a pending DIAG fault. | Detects water film, mud, snow, ice and drift before BCM auto wiping degrades. | A (provisional HARA assumption) / High | REQ-BODY-WIP-002, REQ-BODY-WIP-006; SCN-BODY-WIP-003 | Bench contamination test, unit test | SCN-RLS-SENSE-003, SCN-RLS-SENSE-004 | Draft |
| REQ-RLS-SENSE-006 | Shared LIN/CAN frame assembly and integrity | SWC-RLS-SENSE shall publish ambient lux, rain intensity, validity, sensor status, contamination flag, rolling counter and checksum or CRC in `RLS_LightRainSts` mapped to `IF-BCM-LIGHT-003` and `IF-BCM-WIPER-003` (spec 002 `IF-002`), using a `0xFFFF` lux invalid sentinel (illustrative), on the schedule frozen by the OEM timing specification. | Single shared frame serves both BCM consumers with integrity and freshness information. | QM to A (provisional) / High | REQ-BODY-SYS-020, REQ-BODY-SYS-021; REQ-BODY-EXT-037; REQ-BODY-WIP-006; IF-BCM-LIGHT-003; IF-BCM-WIPER-003; spec 002 REQ-IF-002 | LIN/CAN bus trace, E2E test, HIL restbus | SCN-RLS-SENSE-001, SCN-RLS-SENSE-004 | Draft |
| REQ-RLS-SENSE-007 | Invalid sentinel and safe publication | On any confirmed DIAG fault, calibration CRC failure, supply outside the valid window or confirmed plausibility failure, SWC-RLS-SENSE shall set validity = INVALID, publish the `0xFFFF` lux sentinel and rain invalid status, and suppress all claims of valid measurement until the configured heal condition is met. | Ensures the BCM enters its documented manual lighting and fixed intermittent fallback. | QM to A (provisional) / High | REQ-BODY-EXT-037, REQ-BODY-WIP-006; REQ-BODY-SYS-020; spec 002 FR-004 | HIL fault injection, unit test | SCN-RLS-SENSE-004 | Draft |
| REQ-RLS-SENSE-008 | Calibration integrity and fallback | On startup and on coding change, SWC-RLS-SENSE shall verify calibration CRC and monotonic version; on mismatch it shall load factory default calibration, hold validity INVALID and notify SWC-RLS-DIAG, and shall accept sensor calibration updates only through secured diagnostics enforced by Dcm/DIAG. | Prevents corrupted or tampered optical calibration from biasing lux or rain reporting. | QM / High | REQ-BODY-SYS-018, REQ-BODY-SYS-029; spec 002 FR-012 | Startup CRC fault injection, security test | SCN-RLS-SENSE-004 | Draft |
| REQ-RLS-SENSE-009 | Low-power mode publication | SWC-RLS-SENSE shall suspend optical measurement and valid frame publication in STANDBY/SLEEP as commanded by the power manager, acknowledge LIN go-to-sleep before the transceiver sleeps, and on wake publish INVALID until the initialisation self-test and first plausibility window pass. | Avoids quiescent-current drain and false light/rain indication during sleep/wake. | QM / High | REQ-BODY-SYS-002, REQ-BODY-SYS-003, REQ-BODY-SYS-023; REQ-BODY-EXT-025; PP-BODY-006 | Bench sleep-current and HIL sleep/wake test | SCN-RLS-SENSE-005 | Draft |
| REQ-RLS-SENSE-010 | Open calibration profile support | SWC-RLS-SENSE shall support the two documented illustrative reporting configurations (BCM baseline: 100 ms cycle, 1 s frame-age supervision, 300 ms / 3-sample darkness qualification or 1 s debounce; spec 002: 20 ms cycle, 60 ms timeout, 100 ms debounce) as selectable calibration parameters without declaring either profile regulatory or hard-coding one into the SWC. | Keeps the documented timing discrepancy visible until the OEM freezes a functional timing specification. | QM / Medium | [SWC-BCM-LIGHT](../../bcm/swcs/SWC-BCM-LIGHT.md), [spec 002 level-chain](../../../specs/002-auto-light-control/level-chain.md), REQ-BODY-EXT-011, spec 002 REQ-IF-002 | Configuration-matrix test on HIL | SCN-RLS-SENSE-001, SCN-RLS-SENSE-005 | Draft |

### Scenarios

#### SCN-RLS-SENSE-001: Valid lux and rain reporting on BCM poll

- **Scenario ID and Title:** SCN-RLS-SENSE-001 - Valid lux and rain reporting on BCM poll.
- **Preconditions (Given):** ECU-BODY-RLS in RUN after self-test pass; calibration CRC valid; supply 13.5 V (illustrative); clean windscreen; BCM LIN schedule active.
- **Trigger (When):** BCM polls `RLS_LightRainSts` in both illustrative schedule profiles.
- **Expected Behavior (Then):** SENSE returns valid ambient lux, rain intensity, validity = TRUE, status OK, monotonic rolling counter and matching checksum/CRC; BCM `SWC-BCM-LIGHT` and `SWC-BCM-WIPER` accept the frame.
- **Fault Injection:** None in main flow; counter wrap and bus load perturbation.
- **Recovery:** Counter wrap continues monotonically modulo the calibrated modulus without loss of validity.
- **Linked Requirements:** REQ-RLS-SENSE-001, REQ-RLS-SENSE-002, REQ-RLS-SENSE-006, REQ-RLS-SENSE-010; upstream REQ-BODY-EXT-011, REQ-BODY-WIP-002, REQ-BODY-SYS-021; SCN-BODY-EXT-011, SCN-BODY-WIP-002.

#### SCN-RLS-SENSE-002: Tunnel transition, glare and hysteresis qualification

- **Scenario ID and Title:** SCN-RLS-SENSE-002 - Tunnel transition, glare and hysteresis qualification.
- **Preconditions (Given):** RUN; AUTO low beam active; wide-angle and narrow-angle ambient channels available (illustrative).
- **Trigger (When):** Ambient illuminance steps from 5000 lux to 500 lux and back, with a 1.5 s bright spike above 7000 lux during a tunnel exit (spec 002 scenario, illustrative).
- **Expected Behavior (Then):** SENSE filters and qualifies the step, rejecting isolated spikes via rate-of-change and wide/narrow agreement; it publishes smooth, plausible lux with validity = TRUE so that BCM holds low beam through the short spike and applies UN R48 Annex 13 OFF timing only when brightness persists above 7000 lux (`REQ-BODY-EXT-038`, spec 002 `FR-003`).
- **Fault Injection:** Step > 100000 lux between consecutive frames; narrow-channel disagreement; direct sun glare.
- **Recovery:** After the calibrated persistence window, filtered lux converges and validity remains TRUE; implausible frames are rejected without setting validity false unless the reject debounce expires.
- **Linked Requirements:** REQ-RLS-SENSE-001, REQ-RLS-SENSE-003, REQ-RLS-SENSE-004; upstream REQ-BODY-EXT-011, REQ-BODY-EXT-036, REQ-BODY-EXT-038; SCN-BODY-EXT-011, SCN-BODY-EXT-021.

#### SCN-RLS-SENSE-003: Rain onset, intensity sweep and wiper-pass blanking

- **Scenario ID and Title:** SCN-RLS-SENSE-003 - Rain onset, intensity sweep and wiper-pass blanking.
- **Preconditions (Given):** RUN; front wiper stalk in Intermittent/AUTO; wiper stroke status available from BCM (illustrative).
- **Trigger (When):** Artificial wetting increases from dry to light, moderate and heavy rain; wiper strokes pass across the optical area.
- **Expected Behavior (Then):** Debounced rain intensity increases monotonically with wetting; during wiper-pass blanking the transient clear-glass spike is suppressed so that intermittent dwell decreases rather than resetting to dry (`REQ-BODY-WIP-002`, `SCN-BODY-WIP-002`).
- **Fault Injection:** Single water droplet; sustained 100 % wet film; stuck dry reading.
- **Recovery:** Stuck readings beyond the calibrated window are flagged to DIAG and published as invalid.
- **Linked Requirements:** REQ-RLS-SENSE-002, REQ-RLS-SENSE-005; upstream REQ-BODY-WIP-002, REQ-BODY-WIP-006.

#### SCN-RLS-SENSE-004: Invalid sensor value and manual fallback

- **Scenario ID and Title:** SCN-RLS-SENSE-004 - Invalid sensor value and manual fallback.
- **Preconditions (Given):** Vehicle READY, light switch AUTO, low beam ON; wipers in AUTO/Intermittent.
- **Trigger (When):** ADC saturation, out-of-range lux (> 200000 lux), stuck value, step discontinuity or DIAG-confirmed optical fault.
- **Expected Behavior (Then):** Within the calibrated reject debounce, SENSE sets validity = FALSE and publishes the `0xFFFF` lux sentinel and rain invalid status; DIAG reports the event with snapshot. BCM defaults to manual lighting (`REQ-BODY-EXT-037`, `SCN-BODY-EXT-012`; spec 002 `FR-004`, `B1A00` illustrative) and fixed-interval intermittent wiping (`REQ-BODY-WIP-006`, `SCN-BODY-WIP-003`).
- **Fault Injection:** `0xFFFF` sentinel, 250000 lux, frozen value beyond stuck timeout, checksum error, supply below 9 V.
- **Recovery:** Valid plausible samples for the calibrated heal period (illustrative 3 s auto-light; 3 consecutive valid frames plus operation cycles for LIN communication) restore VALID; DTC remains latched until Dem healing or authorised 0x14 clear. The baseline 1 s and spec 002 60 ms qualification timers remain an open calibration item.
- **Linked Requirements:** REQ-RLS-SENSE-004, REQ-RLS-SENSE-005, REQ-RLS-SENSE-006, REQ-RLS-SENSE-007, REQ-RLS-SENSE-008; upstream REQ-BODY-EXT-037, REQ-BODY-WIP-006, REQ-BODY-SYS-020; SCN-BODY-EXT-012, SCN-BODY-WIP-003.

#### SCN-RLS-SENSE-005: Sleep, wake and no false activation

- **Scenario ID and Title:** SCN-RLS-SENSE-005 - Sleep, wake and no false activation.
- **Preconditions (Given):** Vehicle transitioning to SLEEP, then LIN wake or KL15 wake.
- **Trigger (When):** BCM LIN go-to-sleep command followed by wake-up break with darkness and rain present.
- **Expected Behavior (Then):** SENSE acknowledges go-to-sleep, suppresses publication and disables optical activity; on wake it runs INIT/SELF-TEST and publishes INVALID until qualified samples are available, so no unintended lamp or wiper command occurs (`REQ-BODY-EXT-025`, `REQ-BODY-SYS-003`, `REQ-BODY-SYS-023`).
- **Fault Injection:** Wake during brown-out, alternating sleep/wake chatter.
- **Recovery:** Stable supply and passing self-test restore VALID according to the active calibration profile.
- **Linked Requirements:** REQ-RLS-SENSE-009, REQ-RLS-SENSE-010; upstream REQ-BODY-SYS-002, REQ-BODY-SYS-003, REQ-BODY-SYS-023, REQ-BODY-EXT-025.

## 7. Internal Data and Error Handling

| Data element | Type | Purpose |
|---|---|---|
| `rawRainAdc`, `rawAmbWideAdc`, `rawAmbNarrowAdc`, `irRefAdc` | `uint16` / `bool` validity | Raw optical measurands and ADC validity |
| `filteredLux`, `filteredRainPct` | `uint16` | Qualified published measurands |
| `rejectCnt`, `stuckCnt`, `stepRejectCnt` | `uint8` | Debounce and plausibility counters (statically allocated) |
| `sampleState` | enum `INIT`, `VALID`, `DEGRADED`, `INVALID` | Publication gate |
| `frameCounter`, `frameCrc` | `uint8`, `uint8` | Rolling counter and checksum/CRC for LIN/CAN frame |
| `calCrc`, `calVersion` | `uint32`, `uint16` | NvM calibration integrity |

| Error condition | Return / status | Reaction |
|---|---|---|
| ADC invalid or saturated | `RLS_E_RANGE` | Reject sample; increment `rejectCnt`; INVALID on debounce expiry |
| Stuck value or excessive step | `RLS_E_PLAUS` | Reject sample; set DEGRADED then INVALID; notify DIAG |
| DIAG fault or LIMP_HOME | `RLS_E_FAULT` | Force validity = FALSE and `0xFFFF` sentinel |
| Calibration CRC fail | `RLS_E_CFG` | Factory default calibration; INVALID until qualified |
| Power mode SLEEP or STANDBY | `RLS_E_SLEEP` | Suspend publication; acknowledge go-to-sleep |

## 8. Scheduling and Resource Notes

`Rls_Measure` runs at 20 ms (illustrative) with WCET <= 2 ms; `Rls_OpticalFast` runs at 10 ms with WCET <= 1 ms. Static allocation only, static const calibration tables in Flash, stack <= 2 KiB (illustrative); no heap or recursion. MISRA C:2025 and CERT C practices apply to the C implementation (see [level-chain.md](../level-chain.md) for the SWE.3/SWE.4 contract).

## 9. Verification

- **Unit / SIL:** lux linearisation, filter response, stuck/step/range plausibility, counter wrap, checksum, sentinel generation, calibration CRC fallback.
- **Bench:** lux chamber and sun/glare lamp, wetting rig, windscreen glass and contamination samples, supply corners 8.5 V / 9 V / 13.5 V / 16 V / 16.1 V (spec 002 edge cases), temperature corners -40 to +85 degC (illustrative class).
- **HIL:** restbus both timing profiles with `SWC-BCM-LIGHT` and `SWC-BCM-WIPER`; verify `SCN-BODY-EXT-011`, `SCN-BODY-EXT-012`, `SCN-BODY-EXT-022`, `SCN-BODY-WIP-002`, `SCN-BODY-WIP-003`.

## 10. Traceability

| Upstream requirement | This SWC requirement | Scenario | Test |
|---|---|---|---|
| REQ-BODY-EXT-011, REQ-BODY-EXT-036; spec 002 FR-001, REQ-IF-002 | REQ-RLS-SENSE-001, REQ-RLS-SENSE-010 | SCN-RLS-SENSE-001, SCN-RLS-SENSE-002; SCN-BODY-EXT-011, SCN-BODY-EXT-012 | UT-RLS-SENSE-001, BENCH-RLS-SENSE-001 |
| REQ-BODY-WIP-002; SCN-BODY-WIP-002 | REQ-RLS-SENSE-002, REQ-RLS-SENSE-005 | SCN-RLS-SENSE-003; SCN-BODY-WIP-002 | BENCH-RLS-SENSE-002, HIL-RLS-SENSE-001 |
| REQ-BODY-EXT-038; spec 002 FR-003 | REQ-RLS-SENSE-003, REQ-RLS-SENSE-004 | SCN-RLS-SENSE-002; SCN-BODY-EXT-021 | BENCH-RLS-SENSE-003, UT-RLS-SENSE-002 |
| REQ-BODY-EXT-037, REQ-BODY-WIP-006, REQ-BODY-SYS-020; spec 002 FR-004, FR-005 | REQ-RLS-SENSE-004, REQ-RLS-SENSE-006, REQ-RLS-SENSE-007 | SCN-RLS-SENSE-004; SCN-BODY-EXT-012, SCN-BODY-WIP-003 | HIL-RLS-SENSE-002, UT-RLS-SENSE-003 |
| REQ-BODY-SYS-021, REQ-BODY-SYS-018, REQ-BODY-SYS-029; spec 002 FR-012 | REQ-RLS-SENSE-006, REQ-RLS-SENSE-008 | SCN-RLS-SENSE-001, SCN-RLS-SENSE-004 | IT-RLS-SENSE-001, UT-RLS-SENSE-004 |
| REQ-BODY-SYS-002, REQ-BODY-SYS-003, REQ-BODY-SYS-023, REQ-BODY-EXT-025 | REQ-RLS-SENSE-009, REQ-RLS-SENSE-010 | SCN-RLS-SENSE-005; SCN-BODY-EXT-020, SCN-BODY-WIP-001 | HIL-RLS-SENSE-003 |

Full matrix: [requirements-trace.md](../requirements-trace.md).

## Reality Cross-Check
| Claim / value | Source (accessed 2026-12-25/26) | Status |
|---|---|---|
| Total-reflection IR optics, sunlight rejection and ECU-owned decision with LIN RLS module | [Hella RLS brief](https://www.hella.com/resources-soe/assets/documents_global/861_BI_Rain_Light_Sensor_HELLA_EN.pdf), accessed 2026-12-25; [Melexis MLX75310 application note](https://www.melexis.com/-/media/files/documents/application-notes/application-note-mlx75310-system-design.pdf), accessed 2026-12-25 | Vendor claim |
| 0..200000 lux, 1 lux resolution, `0xFFFF` invalid sentinel, 20 ms period, 60 ms timeout, 100 ms debounce, > 100000 lux step edge case | [spec 002 spec](../../../specs/002-auto-light-control/spec.md), accessed 2026-12-26; [spec 002 requirements](../../../specs/002-auto-light-control/v-model/requirements.md), accessed 2026-12-26 | (illustrative; spec 002 profile) |
| 100 ms period, 1 s timeout, 300 ms / 3-sample qualification, 1 s debounce, 3 s resume | [SWC-BCM-LIGHT](../../bcm/swcs/SWC-BCM-LIGHT.md), accessed 2026-12-26; [exterior lighting](../../../book/02-domains/body/03-functions/exterior-lighting.md), accessed 2026-12-26; [deep dive](../../../book/02-domains/body/deep-dives/exterior-lighting.md), accessed 2026-12-26 | (illustrative; BCM baseline profile; open reconciliation) |
| 9-16 V operating window and UN R48 Annex 13 1000/7000 lux and 2 s / 5-300 s envelope | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), accessed 2026-12-25; [EUR-Lex 2026/2595](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng), accessed 2026-12-25 | Standard / (illustrative filter constants) |

## References

All external URLs accessed 2026-12-25 unless noted as 2026-12-26 below.

| Ref | Source | URL | Accessed |
|---|---|---|---|
| 1 | Hella rain/light sensor brief information (vendor) | <https://www.hella.com/resources-soe/assets/documents_global/861_BI_Rain_Light_Sensor_HELLA_EN.pdf> | 2026-12-25 |
| 2 | Melexis MLX75310 application note (vendor) | <https://www.melexis.com/-/media/files/documents/application-notes/application-note-mlx75310-system-design.pdf> | 2026-12-25 |
| 3 | TI OPT3001-Q1 ambient light sensor (vendor) | <https://www.ti.com/product/OPT3001-Q1> | 2026-12-25 |
| 4 | ISO 16750-2:2023, electrical loads | <https://www.iso.org/standard/76119.html> | 2026-12-25 |
| 5 | EUR-Lex 2026/2595, UN R48 consolidated text | <https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng> | 2026-12-25 |
| 6 | ISO 17987-1:2025, LIN protocol | <https://www.iso.org/standard/85125.html> | 2026-12-25 |
| 7 | Repository: [README](../README.md), [architecture](../architecture.md), [working-concept](../working-concept.md), [SWC-RLS-DIAG](SWC-RLS-DIAG.md), [requirements-trace](../requirements-trace.md), [level-chain](../level-chain.md), [SWC-BCM-LIGHT](../../bcm/swcs/SWC-BCM-LIGHT.md), [SWC-BCM-WIPER](../../bcm/swcs/SWC-BCM-WIPER.md), [exterior lighting](../../../book/02-domains/body/03-functions/exterior-lighting.md), [wiper and washer](../../../book/02-domains/body/03-functions/wiper-and-washer.md), [spec 002 spec](../../../specs/002-auto-light-control/spec.md), [spec 002 level-chain](../../../specs/002-auto-light-control/level-chain.md) | Repository relative links | 2026-12-26 |
