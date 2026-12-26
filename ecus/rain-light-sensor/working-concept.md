# ECU-BODY-RLS: Working Concept

**ECU ID:** ECU-BODY-RLS  
**Parent:** [README.md](README.md)  
**Status:** Draft (working baseline for review, 2026-12-26)  
**Sources accessed:** 2026-12-25/26

## 1. Scope and Design Inputs

This working concept describes the operational behaviour of ECU-BODY-RLS: initialisation and optical self-test, the ambient-lux and rain-intensity reporting cycle, handling of invalid or implausible sensor data, and sleep/wake coordination with the BCM. The sensor publishes measurements and validity; it never decides lamp or wiper actuation. Canonical consumers are [SWC-BCM-LIGHT](../bcm/swcs/SWC-BCM-LIGHT.md) (`REQ-BODY-EXT-011`, `REQ-BODY-EXT-036`, `REQ-BODY-EXT-037`, `REQ-BODY-EXT-038`, `SCN-BODY-EXT-011`, `SCN-BODY-EXT-012`, `SCN-BODY-EXT-022`) and [SWC-BCM-WIPER](../bcm/swcs/SWC-BCM-WIPER.md) (`REQ-BODY-WIP-002`, `REQ-BODY-WIP-006`, `SCN-BODY-WIP-002`, `SCN-BODY-WIP-003`). The sensor design follows the windscreen optical principle documented by Hella and Melexis (vendor: [Hella RLS brief](https://www.hella.com/resources-soe/assets/documents_global/861_BI_Rain_Light_Sensor_HELLA_EN.pdf), accessed 2026-12-25; [Melexis MLX75310 application note](https://www.melexis.com/-/media/files/documents/application-notes/application-note-mlx75310-system-design.pdf), accessed 2026-12-25).

**Documented open calibration item (not resolved here).** The repository contains two illustrative timing profiles for the same RLS LIN sensor: the BCM baseline (`SWC-BCM-LIGHT`, `IF-BCM-LIGHT-003`, `IF-BCM-WIPER-003`, `REQ-BODY-WIP-006`, `SCN-BODY-EXT-012`) uses 100 ms reporting, 1 s frame-age timeout and 300 ms / 3-sample darkness qualification (or 1 s debounce), while spec 002 (`REQ-IF-002`, `FR-003`, `FR-004`) uses 20 ms reporting, 60 ms LIN timeout and 100 ms ON debounce. [spec 002 level-chain](../../specs/002-auto-light-control/level-chain.md) records these as competing illustrative alternatives pending an OEM timing specification. Both profiles are represented below as configurable calibration options; no value in this document is declared regulatory beyond UN R48 Annex 13 (ON within 2 s below 1000 lux; OFF after more than 5 s and no more than 300 s above 7000 lux, [EUR-Lex 2026/2595](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng), accessed 2026-12-25).

## 2. Operating Modes and Power Budget

| Mode | Optical activity | LIN activity | Typical current (illustrative) | Entry / exit |
|---|---|---|---|---|
| INIT / SELF-TEST | IR reference and ambient self-test sequence, <= 50 ms | No valid measurement frame until self-test passes | < 50 mA (vendor Hella RLS operating class) | KL30 power-on, LIN wake or reset -> RUN or LIMP_HOME |
| RUN | Modulated IR and ambient photodiodes at 10 ms sample / 20 ms filter | Cyclic response on BCM schedule (20 ms or 100 ms illustrative profile) | < 50 mA (vendor Hella RLS operating class) | Master mode request -> RUN; sleep command -> STANDBY/SLEEP |
| STANDBY | Reduced-duty ambient sampling, IR off between windows | LIN awake, respond only to addressed requests | Engineering assumption (lower than RUN) | Master request -> RUN; sleep -> SLEEP |
| SLEEP | IR and AFE off | LIN transceiver in sleep-wake capable state | <= 100 uA at 12 V and 23 degC (illustrative) | LIN wake-up break / KL15 / CAN wake -> INIT |
| LIMP_HOME | IR off or self-test only | Validity = INVALID, `0xFFFF` lux sentinel (illustrative), sensor fault status | Engineering assumption | Fault cleared plus self-test pass, or power cycle |

Current values are a vendor operating-class statement for the Hella RLS ([Hella 4th generation brief](https://www.hella.com/resources-soe/assets/documents_global/630_BI_Rain_light_sensor_HELLA_EN.pdf), accessed 2026-12-25) plus an illustrative quiescent-current target aligned with `REQ-BODY-SYS-005`. Sleep co-ordination follows `REQ-BODY-SYS-023` and [PP-BODY-006](../../book/07-problem-patterns/PP-BODY-006-quiescent-current-drain-lin-sleep.md).

## 3. Pin and Interface Allocation (Illustrative)

| Signal | Direction | Type | Purpose |
|---|---|---|---|
| KL30 | Input | Power | Permanent battery supply to PMIC, optical AFE, MCU and LIN transceiver |
| KL15 (optional) | Input | Wake / power-mode | Ignition wake source and run-mode qualifier |
| LIN_BUS | Bidirectional | LIN 2.2A / ISO 17987 | Sensor frame response, NAD/diagnostic frames, wake-up break and go-to-sleep |
| CAN_H / CAN_L (variant) | Bidirectional | CAN FD | Zonal variant only, E2E-protected sensor frame |
| IR_DRIVE | Output | PWM / current-limited | Modulated IR emitter excitation |
| PD_RAIN | Input | Analogue ADC | Reflected IR from windscreen sensing area |
| PD_AMB_W | Input | Analogue ADC | Wide-angle ambient illuminance channel |
| PD_AMB_N (optional) | Input | Analogue ADC | Narrow-angle tunnel ambient channel |
| VREF / NTC | Input | Analogue ADC | ADC reference monitoring and board temperature |
| DEBUG (secured) | Bidirectional | SWD / UART | Production calibration only; locked in series life (`REQ-BODY-SYS-018`) |

Pin count and analogue allocation are engineering assumptions; the actual assignment depends on the selected optical sensor and MCU.

## 4. Initialisation and Optical Self-Test

1. **Reset and supply check:** on KL30 rise or LIN wake, the PMIC releases reset after internal rails stabilise; the MCU verifies supply inside 9-16 V (ISO 16750-2:2023 code C, [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), accessed 2026-12-25) and checks wake cause.
2. **NvM and identity check:** calibration CRC, monotonic version and LIN NAD are validated. On CRC mismatch, factory default calibration is loaded, validity is held INVALID and a diagnostic event is reported (`REQ-RLS-DIAG-008`, `REQ-BODY-SYS-029`).
3. **Optical self-test:** IR emitter driven at calibrated duty with photodiode dark/reference readings; ADC rail and saturation checks, emitter open/short check and ambient channel cross-check are executed within 50 ms (illustrative). A failing self-test enters LIMP_HOME (`REQ-RLS-DIAG-001`).
4. **Validity gating:** no measurement is marked VALID until self-test passes and at least one calibrated plausibility window is clear; on wake in darkness the BCM therefore receives INVALID rather than a stale value, preventing an unintended lamp or wiper reaction (`REQ-BODY-EXT-025`, `REQ-BODY-SYS-007`).

## 5. Ambient Lux and Rain Reporting Cycle

The optical fast task (10 ms, illustrative) drives the modulated IR emitter and samples rain reflection and ambient photodiodes in phase with the demodulator to reject sunlight and interior light ([Melexis MLX75310 application note](https://www.melexis.com/-/media/files/documents/application-notes/application-note-mlx75310-system-design.pdf), accessed 2026-12-25). The measurement task (20 ms, illustrative) performs:

- **Ambient lux:** dark-offset subtraction, temperature and glass-attenuation compensation using static const calibration tables, conversion to lux in the calibrated range (0..200000 lux, 1 lux resolution, illustrative from spec 002 `REQ-IF-002`), median or exponential filtering, and wide/narrow-angle agreement check where the narrow channel is fitted (`REQ-BODY-EXT-038`). Hysteresis thresholds of 1000 lux and 7000 lux are BCM-side calibration parameters per UN R48 Annex 13; the RLS publishes filtered lux and validity only.
- **Rain intensity:** synchronous demodulation of reflected IR, windscreen dry-reference tracking for slow drift, mapping to rain intensity (0..100 %, illustrative), sensitivity-dependent dwell/intensity reporting, and debounce over consecutive wet/dry samples to reject single droplets and wiper-pass transients (`REQ-BODY-WIP-002`). Wiper-pass blanking is derived from the BCM wiper stroke status where available (assumption).
- **Frame assembly:** ambient lux, rain intensity, validity, sensor status, contamination flag, rolling counter and checksum or CRC are published in `RLS_LightRainSts` mapped to `IF-BCM-LIGHT-003` and `IF-BCM-WIPER-003` (spec 002 `IF-002` / `RlsAmbientLight`). The counter/checksum protect against corrupted or replayed frames (`REQ-BODY-SYS-021`); the BCM performs frame-age supervision against its configured timeout (open calibration item: 1 s baseline vs 60 ms spec 002).

## 6. Invalid Handling, Debounce and Plausibility

| Invalid condition | Detection | Debounce (illustrative) | Reaction |
|---|---|---|---|
| ADC saturation, IR reference out of range, emitter open/short | Raw range and self-test checks | 2 consecutive samples / immediate on hard fault | validity = INVALID, lux sentinel `0xFFFF`, contamination/fault status, `IF-RLS-DIAG-002` event |
| Out-of-range lux (> 200000 lux) or invalid sentinel | Range gate | 1 sample rejected; confirmed after 3 samples (illustrative) | Hold last value only within frame age limit, then INVALID |
| Stuck lux or rain value | No change beyond quantisation for a calibrated window (illustrative 10 s light, 30 s rain) | Counter-based | Mark implausible, set validity = INVALID, report drift/stuck event |
| Step / rate-of-change implausibility | Step > 100000 lux between consecutive frames (spec 002 edge case, illustrative) or rain jump beyond calibrated gradient | 2 consecutive frames (illustrative) | Reject sample, keep validity with confidence degraded; confirm INVALID if persistent (`REQ-BODY-EXT-038`) |
| Wide vs narrow channel disagreement | Narrow-angle/tunnel channel vs wide-angle channel (where fitted) | Calibrated persistence (illustrative) | Flag plausibility fail, support BCM tunnel bridge (`REQ-BODY-EXT-038`) |
| Contamination / water film / ice / condensation | IR reference ratio, persistent wet reading without wiper demand, slow drift | Calibrated contamination timer (illustrative) | Set contamination bit; if confidence lost, INVALID; BCM falls back (`REQ-BODY-EXT-037`, `REQ-BODY-WIP-006`) |
| Supply outside 9-16 V or temperature outside -40 to +85 degC | Supply and NTC gating | Freeze diagnostics outside supply window | INVALID sentinel; DTC setting frozen outside valid window |

When INVALID is confirmed, the BCM executes its documented fallback: automatic light control deactivates and follows manual switch state or fail-to-ON dipped beam (`REQ-BODY-EXT-037`, `SCN-BODY-EXT-012`; spec 002 `FR-004` manual lighting and `B1A00` illustrative), while AUTO/Intermittent wiping falls back to fixed-interval intermittent with degraded-automatic indication (`REQ-BODY-WIP-006`, `SCN-BODY-WIP-003`). Recovery requires a calibrated period of valid, plausible samples: illustrative 3 s for auto-light resume (`REQ-BODY-EXT-037`) and 3 consecutive valid frames plus operation cycles for LIN communication healing (`REQ-BODY-WIP-006`). The open timing discrepancy between the BCM baseline and spec 002 applies to these qualification timers as well and is not resolved here.

## 7. Sensor Reporting and Invalid Handling Sequence

```mermaid
sequenceDiagram
    participant BCM as ECU-BODY-BCM LIN Master
    participant SENSE as SWC-RLS-SENSE
    participant DIAG as SWC-RLS-DIAG
    participant FE as Optical Front End
    participant DEM as BCM Dem or RLS Dem
    BCM->>SENSE: LIN header 0x3C poll RLS_LightRainSts
    FE-->>SENSE: IR rain reflection and ambient ADC samples
    SENSE->>SENSE: Demodulate, filter, debounce, plausibility
    SENSE->>DIAG: Raw values and plausibility metrics
    DIAG-->>SENSE: Fault and contamination status
    SENSE-->>BCM: 0x3D lux rain validity counter checksum
    BCM->>BCM: Frame age and E2E check per REQ-BODY-SYS-020
    FE-->>DIAG: Stuck or saturated optical reading
    DIAG->>DIAG: Debounce and confirm sensor fault
    DIAG->>SENSE: Force INVALID and 0xFFFF lux sentinel
    SENSE-->>BCM: Invalid status and sentinel
    DIAG->>DEM: Report sensor event with freeze frame
    BCM->>DEM: Store U1C01-87 or B1A00 per fallback policy
    BCM->>BCM: Manual lighting fallback and fixed-interval wiping
    FE-->>SENSE: Valid plausible samples for heal period
    SENSE->>DIAG: Clear fault qualification counters
    SENSE-->>BCM: Valid lux rain and status OK
    BCM->>DEM: Heal DTC per configured criteria
```

## 8. Sleep and Wake State Machine

```mermaid
stateDiagram-v2
    [*] --> INIT
    INIT --> RUN: self test pass and supply valid
    INIT --> LIMP_HOME: self test fail or calibration CRC fail
    RUN --> STANDBY: master reduced duty request
    STANDBY --> RUN: master active request
    RUN --> SLEEP: LIN go to sleep acknowledged
    STANDBY --> SLEEP: LIN go to sleep acknowledged
    SLEEP --> INIT: LIN wake break or KL15 or CAN wake
    RUN --> LIMP_HOME: sensor fault confirmed
    STANDBY --> LIMP_HOME: sensor fault confirmed
    LIMP_HOME --> INIT: fault cleared and self test pass
    RUN --> SUPPLY_FAULT: supply outside valid window
    SUPPLY_FAULT --> INIT: supply recovered above 9 V
    LIMP_HOME --> SLEEP: LIN go to sleep acknowledged
```

On LIN go-to-sleep (`REQ-BODY-SYS-023`), the sensor acknowledges the master command and disables the IR emitter, AFE and cyclic publishing before the transceiver enters sleep-wake capable mode; this prevents a single node from holding the LIN bus awake ([PP-BODY-006](../../book/07-problem-patterns/PP-BODY-006-quiescent-current-drain-lin-sleep.md)). A wake-up break or KL15 transition executes INIT/SELF-TEST and holds validity INVALID until qualified, avoiding a false darkness or rain indication during wake (`REQ-BODY-EXT-025`, `REQ-BODY-SYS-003`).

## 9. Verification and Validation Approach

- **Bench optical and climatic test:** IR reflection sweep with artificial wetting, clean/dirty windscreen samples, sunlight and glare stress, temperature and supply corners; verify no false rain/darkness DTC on valid samples and no invalid value published as valid.
- **HIL integration:** feed sensor frame into BCM `SWC-BCM-LIGHT` and `SWC-BCM-WIPER` with restbus; verify `SCN-BODY-EXT-011`, `SCN-BODY-EXT-012`, `SCN-BODY-EXT-022`, `SCN-BODY-WIP-002`, `SCN-BODY-WIP-003` and both illustrative timing profiles as separate calibration sets until the discrepancy is closed.
- **Fault injection:** emitter open/short, ADC saturation, stuck value, step discontinuity, contamination film, LIN frame loss, CRC/counter error, supply drop and sleep/wake chatter; verify invalid sentinel, DTC and recovery.
- **Quiescent-current and EMC:** sleep-current measurement at 12 V and 23 degC, UN R10 immunity/emissions ([EUR-Lex 2026/2583](https://eur-lex.europa.eu/eli/reg/2026/2583/oj/eng), accessed 2026-12-25).

## Reality Cross-Check
| Claim / value | Source (accessed 2026-12-25/26) | Status |
|---|---|---|
| Optical rain sensing uses total-reflection IR; sunlight rejection is a known design challenge; the ECU decides and the RLS is a LIN module | [Melexis MLX75310 application note](https://www.melexis.com/-/media/files/documents/application-notes/application-note-mlx75310-system-design.pdf), accessed 2026-12-25; [Hella RLS brief](https://www.hella.com/resources-soe/assets/documents_global/861_BI_Rain_Light_Sensor_HELLA_EN.pdf), accessed 2026-12-25 | Vendor claim |
| Sensor operating current under 50 mA, 9-16 V supply and -40 to +85 degC class | [Hella 4th generation brief](https://www.hella.com/resources-soe/assets/documents_global/630_BI_Rain_light_sensor_HELLA_EN.pdf), accessed 2026-12-25 | Vendor claim; sleep <= 100 uA is (illustrative) |
| 0..200000 lux, `0xFFFF` invalid sentinel, 60 ms LIN timeout and 100 ms debounce vs 1 s timeout and 300 ms / 3-sample qualification | [spec 002 spec](../../specs/002-auto-light-control/spec.md), accessed 2026-12-26; [SWC-BCM-LIGHT](../bcm/swcs/SWC-BCM-LIGHT.md), accessed 2026-12-26; [spec 002 level-chain](../../specs/002-auto-light-control/level-chain.md), accessed 2026-12-26 | (illustrative; open reconciliation) |
| 1 s RLS LIN timeout service analogue (`U1C01-87`) and 3 s auto-light resume | [dtc-catalogue.md](../../book/02-domains/body/07-diagnostics/dtc-catalogue.md), accessed 2026-12-26; [REQ-BODY-EXT-037](../../book/02-domains/body/deep-dives/exterior-lighting.md), accessed 2026-12-26 | (illustrative; manufacturer service data analogue) |
| UN R48 Annex 13 sets legal ON/OFF response limits but not sensor LIN cycle or debounce values | [EUR-Lex 2026/2595](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng), accessed 2026-12-25 | Standard / Verified |

## References
All external URLs accessed 2026-12-25 unless noted as 2026-12-26 below.

| Ref | Source | URL | Accessed |
|---|---|---|---|
| 1 | Hella rain/light sensor brief information (vendor) | <https://www.hella.com/resources-soe/assets/documents_global/861_BI_Rain_Light_Sensor_HELLA_EN.pdf> | 2026-12-25 |
| 2 | Hella 4th generation brief information (vendor) | <https://www.hella.com/resources-soe/assets/documents_global/630_BI_Rain_light_sensor_HELLA_EN.pdf> | 2026-12-25 |
| 3 | Melexis MLX75310 application note (vendor) | <https://www.melexis.com/-/media/files/documents/application-notes/application-note-mlx75310-system-design.pdf> | 2026-12-25 |
| 4 | EUR-Lex 2026/2595, UN R48 consolidated text | <https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng> | 2026-12-25 |
| 5 | EUR-Lex 2026/2583, UN R10 consolidated text | <https://eur-lex.europa.eu/eli/reg/2026/2583/oj/eng> | 2026-12-25 |
| 6 | ISO 16750-2:2023, electrical loads | <https://www.iso.org/standard/76119.html> | 2026-12-25 |
| 7 | ISO 17987-1:2025, LIN protocol | <https://www.iso.org/standard/85125.html> | 2026-12-25 |
| 8 | Repository: [README](README.md), [architecture](architecture.md), [requirements-trace](requirements-trace.md), [SWC-RLS-SENSE](swcs/SWC-RLS-SENSE.md), [SWC-RLS-DIAG](swcs/SWC-RLS-DIAG.md), [SWC-BCM-LIGHT](../bcm/swcs/SWC-BCM-LIGHT.md), [SWC-BCM-WIPER](../bcm/swcs/SWC-BCM-WIPER.md), [PP-BODY-006](../../book/07-problem-patterns/PP-BODY-006-quiescent-current-drain-lin-sleep.md), [spec 002 spec](../../specs/002-auto-light-control/spec.md), [spec 002 level-chain](../../specs/002-auto-light-control/level-chain.md) | Repository relative links | 2026-12-26 |
