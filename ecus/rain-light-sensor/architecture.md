# ECU-BODY-RLS: Architecture and Interface Allocation

**ECU ID:** ECU-BODY-RLS  
**Parent:** [README.md](README.md)  
**Status:** Draft (working baseline for review, 2026-12-26)  
**Sources accessed:** 2026-12-25/26

## 1. Architecture Overview

ECU-BODY-RLS is a small windscreen-mounted sensor node built around an optical front end, a low-power microcontroller with ADC/PWM/digital inputs, and a LIN 2.2A / ISO 17987 responder (CAN FD variant). The optical front end couples to the windscreen through an optical prism or coupling pad; a modulated infrared (IR) emitter illuminates the sensing area and a photodiode measures reflected IR. Rain water changes total internal reflection at the glass-air boundary, reducing the returned IR signal ([Hella rain/light sensor brief information](https://www.hella.com/resources-soe/assets/documents_global/861_BI_Rain_Light_Sensor_HELLA_EN.pdf), accessed 2026-12-25; [Melexis MLX75310 application note](https://www.melexis.com/-/media/files/documents/application-notes/application-note-mlx75310-system-design.pdf), accessed 2026-12-25). Ambient illuminance is measured with a wide-angle photodiode and, on variants where fitted, a narrow-angle/tunnel channel to support tunnel-versus-outdoor plausibility (`REQ-BODY-EXT-038`). Sunlight rejection uses optical filtering and synchronous modulation/demodulation of the IR emitter; saturation and out-of-range flags are treated as invalid sensor data, as in digital ambient light sensors such as TI OPT3001-Q1 (vendor: [TI OPT3001-Q1](https://www.ti.com/product/OPT3001-Q1), accessed 2026-12-25).

The ECU is an input source only: it does not switch lamps or wiper motors. [SWC-RLS-SENSE](swcs/SWC-RLS-SENSE.md) converts raw optical measurands into qualified ambient lux, rain intensity, validity and sensor status; [SWC-RLS-DIAG](swcs/SWC-RLS-DIAG.md) monitors optical/electrical health, contamination and supply/temperature, controls the invalid sentinel and reports diagnostic events. The BCM consumes the shared sensor frame in `SWC-BCM-LIGHT` (`IF-BCM-LIGHT-003`) and `SWC-BCM-WIPER` (`IF-BCM-WIPER-003`) and executes automatic low-beam and rain-wiping decisions (`REQ-BODY-EXT-011`, `REQ-BODY-WIP-002`).

## 2. Sensor, Interface and Low-Power Block Diagram

```mermaid
flowchart LR
    subgraph OPT["Optical Front End (Windscreen)"]
        IR["Modulated IR Emitter"]
        PD_R["Rain Reflection Photodiode"]
        PD_W["Wide-Angle Ambient Photodiode"]
        PD_N["Narrow-Angle Tunnel Photodiode (optional)"]
        NTC["Board NTC"]
    end
    subgraph MCU["ECU-BODY-RLS (RLS-OPT-LIN)"]
        AFE["Analogue Front End and ADC"]
        DEMOD["Synchronous Demodulator and IR Driver"]
        SENSE["SWC-RLS-SENSE<br/>Lux and Rain Filtering, Debounce, Plausibility"]
        DIAG["SWC-RLS-DIAG<br/>Faults, Contamination, DTC, Limp-Home"]
        PWR["Power and Sleep Manager<br/>RUN / STANDBY / SLEEP / LIMP_HOME"]
        NVM["NvM Calibration and NAD (CRC)"]
        LINIF["LIN Responder / CAN FD Variant"]
    end
    subgraph BODY["Body Network and Consumers"]
        BCM["ECU-BODY-BCM<br/>SWC-BCM-LIGHT and SWC-BCM-WIPER"]
        DIAG_T["BCM Diagnostic Host or Tester"]
        LAMP["ECU-BODY-LIGHT (downstream via BCM)"]
        WIPER["Wiper Control (downstream via BCM)"]
    end
    IR --> PD_R --> AFE
    PD_W --> AFE
    PD_N --> AFE
    NTC --> AFE
    DEMOD --> IR
    AFE --> SENSE
    AFE --> DIAG
    SENSE --> DIAG
    DIAG --> SENSE
    PWR --> DEMOD
    PWR --> AFE
    PWR --> SENSE
    PWR --> DIAG
    NVM --> SENSE
    NVM --> DIAG
    SENSE --> LINIF
    DIAG --> LINIF
    LINIF <-->|"LIN-RLS / CAN FD"| BCM
    LINIF <-->|"UDSonLIN or BCM-hosted diagnostics"| DIAG_T
    BCM -->|"Auto-light and wiper decisions"| LAMP
    BCM -->|"Auto-light and wiper decisions"| WIPER
```

**Power and safe-state path (illustrative).** KL30 feeds an LDO/PMIC with under-voltage and over-voltage supervision, the MCU, the optical AFE and the LIN transceiver. When supply leaves the 9-16 V operating window (ISO 16750-2:2023 code C, [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), accessed 2026-12-25), [SWC-RLS-DIAG](swcs/SWC-RLS-DIAG.md) freezes plausibility and DTC setting and [SWC-RLS-SENSE](swcs/SWC-RLS-SENSE.md) forces validity = INVALID with a `0xFFFF` lux sentinel (illustrative, spec 002 invalid sentinel) so that the BCM enters manual lighting fallback (`REQ-BODY-EXT-037`) and fixed-interval intermittent wiping (`REQ-BODY-WIP-006`). Below the keep-alive threshold (illustrative 6.5 V), the IR emitter and AFE are disabled and the LIN transceiver is held in a defined safe state.

## 3. Interface Catalogue

| Interface | Type | Signals / Contents | Provider -> Consumer | Period / Timeout (illustrative; see open discrepancy) |
|---|---|---|---|---|
| `IF-RLS-SENSE-001` | Internal ADC / DIO | Raw IR rain reflection, wide-angle ambient, narrow-angle/tunnel ambient, IR reference and board NTC, ADC validity | AFE -> SWC-RLS-SENSE and SWC-RLS-DIAG | 10 ms sample |
| `IF-RLS-SENSE-002` | LIN (ISO 17987) / CAN FD | `RLS_LightRainSts`: ambient lux (0..200000 lux, 1 lux resolution, `0xFFFF` invalid sentinel), rain intensity (0..100 %, illustrative), validity, sensor status, contamination bit, rolling counter, checksum/CRC | SWC-RLS-SENSE -> LIN/CAN -> BCM (`IF-BCM-LIGHT-003`, `IF-BCM-WIPER-003`; spec 002 `IF-002` / `RlsAmbientLight`) | BCM baseline 100 ms / 1 s timeout; spec 002 20 ms / 60 ms timeout (open calibration item) |
| `IF-RLS-SENSE-003` | LIN schedule / NAD | NAD assignment, go-to-sleep, wake-up break, diagnostic request/response addressing | BCM (master) <-> RLS (responder) | Event / LIN schedule |
| `IF-RLS-DIAG-001` | Internal event | Optical self-test result, emitter/photodiode/ADC range faults, contamination/drift metrics, supply and temperature class | SWC-RLS-DIAG -> SWC-RLS-SENSE and Com | 10-100 ms / event |
| `IF-RLS-DIAG-002` | Diagnostic | Dem event ID, status, freeze-frame snapshot (raw ADC channels, lux, rain, supply, temperature, calibration version, LIN error counter), UDSonLIN response where class III | SWC-RLS-DIAG -> BCM or Dcm/Dem | Event + UDS session |
| `IF-RLS-DIAG-003` | NvM / calibration | Lux/rain linearisation table, optical gain, debounce and plausibility thresholds, NAD, calibration CRC and version | NvM -> SWC-RLS-SENSE / SWC-RLS-DIAG | Startup and on coding change |
| `IF-RLS-DIAG-004` | Internal status | Power mode (INIT, RUN, STANDBY, SLEEP, LIMP_HOME), supply class, wake cause, sleep-acknowledge | Power manager -> both SWCs and LIN | Event / 100 ms |
| `IF-RLS-DIAG-005` | Diagnostic access | SecurityAccess 0x27/0x29 result, session state, protected coding/routine request and rejection counter | BCM gateway / tester -> SWC-RLS-DIAG | Event |

### 3.1 Downstream BCM contract mapping

| Upstream RLS payload | BCM port / interface | Consumer SWC | Canonical trace |
|---|---|---|---|
| Ambient illuminance + status | `P-RlsAmbient` / `IF-BCM-LIGHT-003` (`RlsAmbientLight` in spec 002) | [SWC-BCM-LIGHT](../bcm/swcs/SWC-BCM-LIGHT.md) | `REQ-BODY-EXT-011`, `REQ-BODY-EXT-036`, `REQ-BODY-EXT-037`, `REQ-BODY-EXT-038`; spec 002 `FR-001`, `FR-003`, `FR-004`, `REQ-IF-002` |
| Rain intensity + validity | `IF-BCM-WIPER-003` | [SWC-BCM-WIPER](../bcm/swcs/SWC-BCM-WIPER.md) | `REQ-BODY-WIP-002`, `REQ-BODY-WIP-006`; `SCN-BODY-WIP-003` |
| Sensor fault / contamination / invalid sentinel | BCM DTC and degraded-automatic handling | `SWC-BCM-LIGHT`, `SWC-BCM-WIPER`, BCM diagnostics | `REQ-BODY-EXT-037`, `REQ-BODY-WIP-006`, `REQ-BODY-SYS-020`; `SCN-BODY-EXT-012`, `SCN-BODY-WIP-003` |

## 4. Scheduling, Memory and OS Resources

| Resource | Allocation (illustrative) | Notes |
|---|---|---|
| Task `Rls_OpticalFast` | 10 ms period, WCET <= 1 ms | IR modulation/demodulation phase, ADC read, raw range check |
| Task `Rls_Measure` | 20 ms period, WCET <= 2 ms | Lux/rain filtering, debounce, plausibility, LIN payload assembly |
| Task `Rls_Diag` | 100 ms period, WCET <= 2 ms | Contamination/drift counters, supply/temperature checks, Dem/BCM reporting |
| Background / wake | Event, WCET <= 3 ms | LIN wake self-test, NAD handling, NvM CRC check |
| Flash / RAM / stack | 64-256 KB Flash, 8-32 KB RAM, stack <= 2 KiB (illustrative) | Static allocation only; static const calibration tables in Flash |
| Quiescent current | <= 100 uA at 12 V and 23 degC in SLEEP (illustrative); operating < 50 mA (vendor Hella class) | Sleep-current target must be verified on the selected transceiver and PMIC |

The timing values above are engineering assumptions. **Open calibration item (not resolved):** the BCM baseline (`SWC-BCM-LIGHT`, `IF-BCM-LIGHT-003`, `IF-BCM-WIPER-003`, `REQ-BODY-WIP-006`) uses a 100 ms RLS cycle with a 1 s frame-age timeout and 300 ms / 3-sample darkness qualification (or 1 s debounce in `SCN-BODY-EXT-012`), while spec 002 (`REQ-IF-002`, `FR-003`, `FR-004`) uses a 20 ms cycle with a 60 ms timeout and 100 ms debounce; all values are illustrative and documented as competing alternatives in [spec 002 level-chain](../../specs/002-auto-light-control/level-chain.md). This architecture supports either LIN schedule and frame period by calibration without changing the ECU partition; the OEM timing specification must freeze one profile.

## 5. Startup and Shutdown

1. **Power-on / LIN wake:** PMIC powers MCU, AFE and transceiver; MCU checks NvM calibration CRC and version, LIN NAD validity and ADC reference. Target self-test completion <= 50 ms (illustrative) after wake; until then no valid lux/rain value is published.
2. **INIT / SELF-TEST:** IR emitter driven at calibrated duty; dark/reference reading and IR reflection baseline captured, photodiode and ADC range checked, ambient plausibility checked against saturation. Failure enters LIMP_HOME with validity = INVALID and `0xFFFF` lux sentinel (illustrative) and reports a diagnostic event (`REQ-RLS-DIAG-001`, `REQ-RLS-DIAG-002`).
3. **RUN / STANDBY:** BCM LIN schedule selects active measurement mode; sensor responds with `RLS_LightRainSts` including counter and checksum/CRC. Rolling counter and checksum protect against corrupted or replayed frame content (`REQ-BODY-SYS-021`).
4. **Sleep request:** BCM sends LIN go-to-sleep (`REQ-BODY-SYS-023`); RLS acknowledges, disables IR emitter and AFE, sets transceiver to sleep-wake capable and stops cyclic publishing. Sleep entry <= 100 ms (illustrative) after acknowledged request; avoids the quiescent-current drain pattern in [PP-BODY-006](../../book/07-problem-patterns/PP-BODY-006-quiescent-current-drain-lin-sleep.md).
5. **Reset / brown-out:** below the keep-alive threshold the ECU resets cleanly; on recovery above 9 V it repeats INIT/SELF-TEST and holds validity = INVALID until qualified samples are available, preventing an unintended lamp change on wake (`REQ-BODY-SYS-007`, `REQ-BODY-EXT-025`).

## 6. Fault Handling Across Architecture Layers

| Fault class | Detection layer | Architecture reaction | BCM-side fallback |
|---|---|---|---|
| IR emitter open/short, photodiode or ADC out of range | AFE / SWC-RLS-DIAG | Validity = INVALID, `0xFFFF` lux sentinel, event report | `REQ-BODY-EXT-037` manual lighting / fail-to-ON decision; `REQ-BODY-WIP-006` fixed intermittent |
| Windscreen contamination, ice, snow, condensation, coating drift | SWC-RLS-DIAG (reference ratio, stuck/rate checks) | Contamination bit and plausibility fail; conservative invalid or degraded confidence | BCM manual fallback + degraded-automatic indication |
| Implausible lux/rain (stuck value, step/rate-of-change, wide vs narrow mismatch) | SWC-RLS-SENSE plausibility | Reject sample, increment plausibility debounce, then mark INVALID | `REQ-BODY-EXT-038`, `REQ-BODY-WIP-006` |
| LIN frame loss, CRC/counter error, supply/temperature out of range | LIN / SWC-RLS-DIAG | Stop publishing valid data, set fault status, freeze DTC setting outside valid supply window | BCM timeout fallback (`REQ-BODY-SYS-020`, `REQ-BODY-WIP-006`, spec 002 `FR-005`) |
| Calibration CRC mismatch or unauthorised coding write | NvM / SWC-RLS-DIAG | Fall back to factory default calibration, reject write with negative response, log security event | `REQ-BODY-SYS-018`, `REQ-BODY-SYS-029` |

## 7. Open Questions

- Confirm LIN frame ID, NAD, schedule table and diagnostic class (I/II vs III) for the target vehicle variant, and freeze the open timing discrepancy between the BCM baseline and spec 002.
- Confirm whether a narrow-angle/tunnel photodiode is fitted and how windscreen optical attenuation is calibrated at end of line.
- Confirm quiescent-current and sleep-wake targets with the selected PMIC/LIN transceiver.

## Reality Cross-Check
| Claim / value | Source (accessed 2026-12-25/26) | Status |
|---|---|---|
| RLS uses modulated IR and total-reflection optics on the windscreen, with the ECU making the decision | [Hella 4th generation brief](https://www.hella.com/resources-soe/assets/documents_global/630_BI_Rain_light_sensor_HELLA_EN.pdf), accessed 2026-12-25; [Melexis MLX75310 application note](https://www.melexis.com/-/media/files/documents/application-notes/application-note-mlx75310-system-design.pdf), accessed 2026-12-25 | Vendor claim |
| Ambient light sensing devices expose out-of-range/invalid flags and wide lux range | [TI OPT3001-Q1](https://www.ti.com/product/OPT3001-Q1), accessed 2026-12-25 | Vendor claim; RLS-specific lux range 0..200000 lux is (illustrative; spec 002) |
| LIN 2.2A / ISO 17987 responder with 9-16 V operating range and < 50 mA operating current | [ISO 17987-1:2025](https://www.iso.org/standard/85125.html), accessed 2026-12-25; [LIN 2.2A](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf), accessed 2026-12-25; [Hella RLS brief](https://www.hella.com/resources-soe/assets/documents_global/861_BI_Rain_Light_Sensor_HELLA_EN.pdf), accessed 2026-12-25 | Standard / Vendor claim |
| 9-16 V envelope is ISO 16750-2:2023 code C; 100 ms/20 ms cycles, 1 s/60 ms timeouts, <= 100 uA sleep and WCET budgets are engineering assumptions | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), accessed 2026-12-25; [SWC-BCM-LIGHT](../../ecus/bcm/swcs/SWC-BCM-LIGHT.md), accessed 2026-12-26; [spec 002 level-chain](../../specs/002-auto-light-control/level-chain.md), accessed 2026-12-26 | Standard / (illustrative; open reconciliation) |

## References

All external URLs accessed 2026-12-25 unless noted as 2026-12-26 below.

| Ref | Source | URL | Accessed |
|---|---|---|---|
| 1 | Hella rain/light sensor brief information (vendor) | <https://www.hella.com/resources-soe/assets/documents_global/861_BI_Rain_Light_Sensor_HELLA_EN.pdf> | 2026-12-25 |
| 2 | Hella 4th generation brief information (vendor) | <https://www.hella.com/resources-soe/assets/documents_global/630_BI_Rain_light_sensor_HELLA_EN.pdf> | 2026-12-25 |
| 3 | Melexis MLX75310 application note (vendor) | <https://www.melexis.com/-/media/files/documents/application-notes/application-note-mlx75310-system-design.pdf> | 2026-12-25 |
| 4 | TI OPT3001-Q1 ambient light sensor (vendor) | <https://www.ti.com/product/OPT3001-Q1> | 2026-12-25 |
| 5 | onsemi NCV76124 rain/light sensor interface (vendor) | <https://www.onsemi.com/download/public-data-sheet/pdf/ncv76124-pd-d.pdf> | 2026-12-25 |
| 6 | ISO 17987-1:2025, LIN protocol | <https://www.iso.org/standard/85125.html> | 2026-12-25 |
| 7 | LIN 2.2A Specification Package | <https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf> | 2026-12-25 |
| 8 | ISO 16750-2:2023, electrical loads | <https://www.iso.org/standard/76119.html> | 2026-12-25 |
| 9 | ISO 14229-7, UDSonLIN | <https://www.iso.org/standard/81381.html> | 2026-12-25 |
| 10 | AUTOSAR Classic Platform | <https://www.autosar.org/standards/classic-platform/> | 2026-12-25 |
| 11 | Repository: [README](README.md), [SWC-RLS-SENSE](swcs/SWC-RLS-SENSE.md), [SWC-RLS-DIAG](swcs/SWC-RLS-DIAG.md), [SWC-BCM-LIGHT](../bcm/swcs/SWC-BCM-LIGHT.md), [body interfaces](../../book/02-domains/body/06-interfaces/README.md), [spec 002 level-chain](../../specs/002-auto-light-control/level-chain.md), [PP-BODY-006](../../book/07-problem-patterns/PP-BODY-006-quiescent-current-drain-lin-sleep.md) | Repository relative links | 2026-12-26 |
