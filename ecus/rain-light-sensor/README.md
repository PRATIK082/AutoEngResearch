# ECU-BODY-RLS: Optical Rain and Light Sensor ECU

**ECU ID:** ECU-BODY-RLS  
**Domain:** Body  
**Folder:** `ecus/rain-light-sensor/`  
**Status:** Draft (working baseline for review, 2026-12-26)  
**Sources accessed:** 2026-12-25/26

## 1. Role and Scope

ECU-BODY-RLS is a small, windscreen-mounted optical sensor ECU that measures ambient illuminance and windscreen rain wetting, qualifies the measurements, and publishes verified lux, rain intensity and validity over the body LIN sub-bus to the Body Control Module (BCM, `ECU-BODY-BCM`). The BCM owns automatic light control arbitration and wiper speed/dwell decisions; the sensor ECU owns optical acquisition, filtering, debounce, plausibility, contamination detection, frame integrity and its own safe-state sentinel. This split matches the repository baseline where the ECU is the decision maker and the rain/light sensor (RLS) is a LIN-connected module using optical reflection ([Melexis MLX75310 application note](https://www.melexis.com/-/media/files/documents/application-notes/application-note-mlx75310-system-design.pdf), accessed 2026-12-25; [Hella rain/light sensor brief information](https://www.hella.com/resources-soe/assets/documents_global/861_BI_Rain_Light_Sensor_HELLA_EN.pdf), accessed 2026-12-25).

**In scope**

- Ambient light measurement for automatic low-beam control: wide-angle ambient channel plus narrow-angle/tunnel channel where fitted, lux linearisation, filtering and hysteresis support data (`REQ-BODY-EXT-011`, `REQ-BODY-EXT-036`, `REQ-BODY-EXT-038`).
- Rain intensity measurement for rain-sensing intermittent and auto wiping: optical wetting level, intensity quantisation, sensitivity-dependent reporting and debounce (`REQ-BODY-WIP-002`).
- Public LIN sensor status: sensor validity, sensor internal fault, contamination/obstruction indication, rolling counter and checksum or CRC for the shared light/rain frame.
- Optical self-test, LED/photodiode and ADC plausibility, contamination and drift monitoring, supply and temperature supervision, DTC reporting (BCM-hosted class I/II diagnostics in the baseline, UDSonLIN where class III is configured), limp-home invalid sentinel and healing.
- Low-power modes (RUN, STANDBY, SLEEP) with LIN wake-up and deterministic startup self-test.

**Out of scope**

- Automatic low-beam decision, lamp mode arbitration, telltale requests and lighting driver actuation (`SWC-BCM-LIGHT` in `ECU-BODY-BCM`, `SWC-LIGHT-BEAM` in `ECU-BODY-LIGHT`).
- Wiper motor drive, park/winter-park control, washer pumps and wiper stall protection (`SWC-BCM-WIPER`, `ECU-BODY-WIPER`).
- Interior ambient dimming decisions and daytime/night scene selection (BCM / interior lighting).
- Gateway routing, vehicle power-mode arbitration and UDS transport outside the RLS LIN segment.

**Safety relevance (illustrative baseline).** The sensor is a QM element in the baseline automatic light control allocation (`REQ-BODY-EXT-011`, `REQ-BODY-EXT-036`, `REQ-BODY-EXT-037` are QM; the lamp output path carries ASIL B in `REQ-BODY-EXT-013`), while rain-sensing auto wiping is ASIL A (provisional HARA assumption in `REQ-BODY-WIP-002`) and the wiper LIN supervision fallback is QM (`REQ-BODY-WIP-006`). Component-level vendor claims exist for sensor-interface diagnostics circuitry according to ASIL B and rain channels complying with ASIL A ([onsemi NCV76124 datasheet](https://www.onsemi.com/download/public-data-sheet/pdf/ncv76124-pd-d.pdf), accessed 2026-12-25); this is a component capability statement and not a system ASIL allocation. Freedom-from-interference and signal integrity follow `REQ-BODY-SYS-021` and `REQ-BODY-SYS-026`. An OEM HARA and SOTIF analysis (ISO 21448:2022, [ISO 21448:2022](https://www.iso.org/standard/77490.html), accessed 2026-12-25) must confirm the final allocation, especially for sensor-blindness and glare/contamination scenarios.

**Related handbook pages.** Body domain entry: [book/02-domains/body/README.md](../../book/02-domains/body/README.md); component map: [book/02-domains/body/02-ecus-and-components.md](../../book/02-domains/body/02-ecus-and-components.md). Upstream functions: [exterior lighting](../../book/02-domains/body/03-functions/exterior-lighting.md) (`REQ-BODY-EXT-011..030`, `SCN-BODY-EXT-011..020`), [exterior lighting deep dive](../../book/02-domains/body/deep-dives/exterior-lighting.md) (`REQ-BODY-EXT-031..045`), [wiper and washer](../../book/02-domains/body/03-functions/wiper-and-washer.md) (`REQ-BODY-WIP-001..010`, `SCN-BODY-WIP-001..005`), [body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md), [body interfaces](../../book/02-domains/body/06-interfaces/README.md), [body diagnostics](../../book/02-domains/body/07-diagnostics/README.md) and [DTC catalogue](../../book/02-domains/body/07-diagnostics/dtc-catalogue.md). Feature spec: [specs/002-auto-light-control/](../../specs/002-auto-light-control/) ([spec.md](../../specs/002-auto-light-control/spec.md)). Counterpart ECUs: [BCM](../bcm/README.md), [lighting driver](../lighting-driver/README.md), [SWC-BCM-LIGHT](../bcm/swcs/SWC-BCM-LIGHT.md) and [SWC-BCM-WIPER](../bcm/swcs/SWC-BCM-WIPER.md).

## 2. Variants and Hardware Baseline

| Variant | Optical front end | Microcontroller / firmware | Bus | Typical Use |
|---|---|---|---|---|
| RLS-OPT-LIN | IR emitter plus photodiode pair for windscreen rain reflection, one wide-angle ambient photodiode, optional narrow-angle tunnel photodiode, optional NTC | Low-power 16/32-bit automotive MCU, bare-metal cyclic scheduler or lightweight RTOS, 64-256 KB Flash and 8-32 KB RAM (illustrative) | LIN 2.2A / ISO 17987 slave, BCM as master | Baseline body topology, shared LIN-RLS sub-bus for light and rain |
| RLS-OPT-PWM | Same optical front end with PWM or discrete rain/light outputs plus LIN for diagnostics and coding | Small sensor ASIC / MCU (illustrative) | LIN for diagnostics; hardwired PWM to BCM | Cost-reduced variant where BCM performs lux/rain qualification |
| RLS-CAN-ZONAL | Optical front end with CAN FD transceiver | Low-power 32-bit MCU with CAN FD (illustrative) | CAN FD to zone controller or BCM | Zonal architecture where the RLS is a CAN FD node |

The component classes and memory values above are engineering **assumptions (illustrative)**. Production RLS modules are commonly LIN slaves with total-reflection optics: the Hella 4th generation brief states LIN 2.1, 9 to 16 V, less than 50 mA, -40 to +85 degC and total-reflection optics (vendor: [Hella 4th generation brief information](https://www.hella.com/resources-soe/assets/documents_global/630_BI_Rain_light_sensor_HELLA_EN.pdf), accessed 2026-12-25); the Hella RLS brief states LIN 2.1, 9 to 16 V, less than 50 mA, -40 to +85 degC (vendor: [Hella rain/light sensor brief information](https://www.hella.com/resources-soe/assets/documents_global/861_BI_Rain_Light_Sensor_HELLA_EN.pdf), accessed 2026-12-25). Ambient light sensing devices such as the TI OPT3001-Q1 illustrate wide-range digital illuminance sensing with an invalid/out-of-range flag (vendor: [TI OPT3001-Q1](https://www.ti.com/product/OPT3001-Q1), accessed 2026-12-25). The sensor-interface IC class with ASIL-B diagnostics and ASIL-A rain channels is illustrated by the onsemi NCV76124 (vendor: [onsemi NCV76124 datasheet](https://www.onsemi.com/download/public-data-sheet/pdf/ncv76124-pd-d.pdf), accessed 2026-12-25).

**Power supply and wake sources**

- **KL30 (battery, permanent):** supplies the sensor and its LIN transceiver so that LIN wake-up and rain/light monitoring are available with ignition OFF where configured. Operating envelope 9-16 V (ISO 16750-2:2023 code C, [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), accessed 2026-12-25); defined behaviour for cold crank, load dump and reverse polarity per `REQ-BODY-SYS-006`..`REQ-BODY-SYS-009`.
- **KL15 (ignition) or LIN wake-up:** LIN bus wake-up break and KL15 transition exit SLEEP; CAN FD variant adds partial-networking wake (assumption).
- **Transceiver:** LIN transceiver per ISO 17987-1:2025 ([ISO 17987-1:2025](https://www.iso.org/standard/85125.html), accessed 2026-12-25) / LIN 2.2A ([LIN 2.2A Specification Package](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf), accessed 2026-12-25) on the dedicated LIN-RLS sub-bus; BCM is the LIN master, RLS is a responder with a configured NAD. CAN FD variant uses ISO 11898-1/2 ([ISO 11898-2:2016](https://www.iso.org/standard/67244.html), accessed 2026-12-25).
- **Low-power modes:** RUN (optical modulation active, cyclic LIN response), STANDBY (reduced optical duty cycle, LIN awake), SLEEP (optical emitters off, LIN transceiver in sleep with wake capable; quiescent current <= 100 uA at 12 V and 23 degC, illustrative). The BCM's LIN schedule coordinator owns go-to-sleep and wake-up coordination (`REQ-BODY-SYS-023`, [PP-BODY-006](../../book/07-problem-patterns/PP-BODY-006-quiescent-current-drain-lin-sleep.md)).

## 3. Inputs, Outputs, and Network Interfaces

| Interface | Type | Signals / Services | Counterpart | Notes |
|---|---|---|---|---|
| LIN-RLS sensor frame (baseline) | LIN (ISO 17987 / LIN 2.2A) | `IF-BCM-LIGHT-003` ambient illuminance and status; `IF-BCM-WIPER-003` rain intensity and validity; shared `RLS_LightRainSts` payload includes lux, rain level, validity, sensor status, rolling counter and checksum | RLS (slave) -> BCM (master), consumed by `SWC-BCM-LIGHT` and `SWC-BCM-WIPER` | See open calibration item in section 9: BCM baseline 100 ms / 1 s timeout / 300 ms 3-sample qualification vs spec 002 20 ms / 60 ms timeout / 100 ms debounce (all illustrative) |
| CAN FD variant | Bus | Same payload with AUTOSAR E2E CRC, counter and data ID on safety-relevant rain/light signals | RLS -> zone controller / BCM | Cycle 20 ms or 100 ms (illustrative); E2E protection per `REQ-BODY-SYS-021` |
| Diagnostic transport | LIN (signal-based class I/II diagnostics via BCM NAD, or UDSonLIN ISO 14229-7 for class III); CAN FD ISO-TP option | UDS 0x10, 0x11, 0x14, 0x19, 0x22, 0x27/0x29, 0x2E, 0x2F, 0x31, 0x3E, 0x85 where class III | Diagnostic tester via BCM gateway | ISO 14229-1:2026 ([ISO 14229-1](https://www.iso.org/standard/87962.html), accessed 2026-12-25); UDSonLIN ([ISO 14229-7](https://www.iso.org/standard/81381.html), accessed 2026-12-25); ISO 15765-2 ([ISO 15765-2](https://www.iso.org/standard/66574.html), accessed 2026-12-25) |
| Optical front end | Analogue / digital sensor interface | Modulated IR emitter drive, rain reflection photodiode, wide-angle ambient photodiode, narrow-angle/tunnel channel, die/board temperature | Optical sensor assembly behind windscreen | Total-reflection optics and sunlight rejection (vendor: Hella and Melexis sources above) |
| Production / calibration | LIN diagnostic frames or secured serial debug | NAD assignment, lux/rain calibration table, optical gain, contamination thresholds, coding CRC | End-of-line tester | Debug locked after production per `REQ-BODY-SYS-018` |

## 4. Software Architecture Overview

- **Runtime:** bare-metal cyclic scheduler or lightweight AUTOSAR Classic / AUTOSAR-less configuration (engineering assumption). Where AUTOSAR Classic is used, RTE/VFB connects application SWCs to Com/LinIf/LinSM/LinTp, Dem, Dcm, NvM, WdgM, Adc, Pwm, Dio, Gpt and EcuM ([AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/), accessed 2026-12-25). Small LIN responders do not require a full RTE.
- **Application SWCs:**
  - [SWC-RLS-SENSE](swcs/SWC-RLS-SENSE.md) - optical signal acquisition, IR modulation synchronisation, lux linearisation and filtering, rain intensity and debounce, plausibility gates, LIN/CAN payload assembly with counter/checksum, low-power mode reporting.
  - [SWC-RLS-DIAG](swcs/SWC-RLS-DIAG.md) - sensor open/short and ADC range faults, contamination/obstruction and drift detection, supply and temperature gating, DTC reporting through Dem/BCM or UDSonLIN, limp-home invalid sentinel, healing and secured diagnostics/coding.
- **Basic software services used:** Com/LinIf/LinSM/LinTp or CanIf/CanTp, Dcm, Dem, FiM, NvM, WdgM, Adc, Pwm, Dio, Gpt, EcuM (AUTOSAR variant); equivalent driver modules in the bare-metal variant.
- **Scheduling (illustrative):** optical sampling and IR demodulation at 10 ms; measurement filtering and plausibility at 20 ms; LIN frame update at 20 ms or 100 ms depending on the frozen calibration; diagnostic and NvM tasks at 100 ms; wake self-test on LIN wake-up within 50 ms (illustrative).

Full interface and resource allocation is documented in [architecture.md](architecture.md); timing and state behaviour are in [working-concept.md](working-concept.md).

## 5. Power Modes, Startup, and Shutdown

| Mode | Optical emitter | Sampling | LIN / CAN | Exit condition |
|---|---|---|---|---|
| INIT / SELF-TEST | Enabled at reduced duty | Single self-test sequence (dark/IR reference, ADC range, calibration CRC) | Responder inactive until self-test result (illustrative <= 50 ms) | Self-test pass -> RUN; fail -> LIMP_HOME with invalid sentinel |
| RUN | Modulated IR + ambient photodiodes active | 10 ms sample, 20 ms filter (illustrative) | Cyclic response on BCM schedule | Power-mode request, LIN go-to-sleep, supply fault |
| STANDBY | Reduced-duty IR, ambient retained | 100 ms sample (illustrative) | LIN awake, no cyclic measurement frames until master request | Master request -> RUN; sleep request -> SLEEP |
| SLEEP | Off | None | LIN sleep with wake-up break enabled (or CAN partial networking) | LIN wake-up / KL15 / CAN wake -> INIT |
| LIMP_HOME | Off or diagnostic-only | Suspended | Sends validity = INVALID and `0xFFFF` lux sentinel where addressed by master | Fault cleared and self-test pass, or power cycle |

On startup the sensor must not publish stale lux/rain values before calibration CRC and optical reference checks pass; on shutdown the BCM's LIN go-to-sleep command is acknowledged before the transceiver enters sleep to avoid a spurious quiescent-current drain ([PP-BODY-006](../../book/07-problem-patterns/PP-BODY-006-quiescent-current-drain-lin-sleep.md)).

## 6. Safety and Security

- **Safety:** the sensor is a source of inputs to automatic light control and rain-sensing wiping. Its dominant hazard is not actuation but **undetected invalid or implausible measurement** (stuck dark, stuck dry, contamination-induced false rain or false darkness), which can lead to unintended low beam or missing low beam/wiping. Mitigations are optical reference/self-test, range and stuck-value checks, step/rate-of-change plausibility, wide-versus-narrow-angle agreement where fitted, explicit validity and sensor-status bits, counter/checksum on the transmitted frame, and a defined invalid sentinel that forces the BCM into its documented fallback (`REQ-BODY-EXT-037`, `REQ-BODY-WIP-006`). Automotive safety process basis: ISO 26262-3:2018 ([ISO 26262-3:2018](https://www.iso.org/standard/68385.html), accessed 2026-12-25), ISO 26262-6:2018 ([ISO 26262-6:2018](https://www.iso.org/standard/68388.html), accessed 2026-12-25) and ISO 21448:2022 (SOTIF) for sensor limitations.
- **Security:** LIN NAD assignment, calibration writes, sensor gain/coding and diagnostic clear/routine services require secured diagnostic session access (0x27/0x29) and production lock, with integrity-protected NvM calibration (CRC plus monotonic version where supported) and security-event logging by the BCM/gateway; see `REQ-BODY-SYS-014`, `REQ-BODY-SYS-016`..`REQ-BODY-SYS-019`, ISO/SAE 21434:2021 ([ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), accessed 2026-12-25), UN R155 ([UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security), accessed 2026-12-25) and UN R156 ([UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update), accessed 2026-12-25). Spoofed or replayed LIN sensor frames are rejected by counter, checksum and freshness supervision on the BCM side and by authentication of diagnostic writes on the sensor side.

## 7. Diagnostics and Update

- **Baseline (class I/II LIN responder):** the RLS reports fault status and measured values in its signal frames; the BCM stores the network and plausibility DTCs such as `U1C01-87` (lost communication with RLS, 1 s timeout illustrative; service analogues Mazda B1088:88 at 1 s or more and Nissan U1C00-08 at 1 s or less) and requests the degraded-automatic indication per `REQ-BODY-WIP-006` and [dtc-catalogue.md](../../book/02-domains/body/07-diagnostics/dtc-catalogue.md). The BCM also stores the RLS light-sensor fault in the auto-light path (spec 002 `B1A00`/`B1A01`, illustrative).
- **Class III / CAN FD variant:** local Dem events with freeze-frame snapshot (raw wide/narrow ADC, IR reference, rain level, supply voltage, board temperature, LIN error counter, calibration version), UDS 0x19/0x22/0x14/0x2E/0x31 and 0x27/0x29 security; ISO 14229-1:2026 ([ISO 14229-1](https://www.iso.org/standard/87962.html), accessed 2026-12-25) and AUTOSAR Dem ([AUTOSAR SWS Diagnostic Event Manager R20-11](https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_DiagnosticEventManager.pdf), accessed 2026-12-25).
- **Healing:** confirmed fault clears after a calibrated period of valid, plausible samples (illustrative 3 s for auto-light resume per `REQ-BODY-EXT-037`, 3 consecutive valid frames plus operation cycles for LIN communication per `REQ-BODY-WIP-006`), with DTC healing/aging managed by Dem or BCM; DTCs remain latched until the configured healing criteria or an authorised 0x14 clear.
- **Update:** signed software and calibration update through the gateway/BCM with rollback or limp-home sentinel on failed integrity check, per UN R156 and ISO 24089:2023 ([ISO 24089:2023](https://www.iso.org/standard/77796.html), accessed 2026-12-25).

## 8. SWC Inventory and Traceability

| SWC | Responsibility | Key Requirements | Linked Body Requirements |
|---|---|---|---|
| [SWC-RLS-SENSE](swcs/SWC-RLS-SENSE.md) | Optical acquisition, lux/rain filtering, debounce, plausibility, LIN/CAN reporting, counter/checksum, low-power reporting | REQ-RLS-SENSE-001..010 | REQ-BODY-EXT-011, REQ-BODY-EXT-036, REQ-BODY-EXT-038, REQ-BODY-WIP-002, REQ-BODY-SYS-020, REQ-BODY-SYS-021 |
| [SWC-RLS-DIAG](swcs/SWC-RLS-DIAG.md) | Optical/ADC fault detection, contamination and drift, supply/temperature gating, DTC, limp-home invalid sentinel, healing, secured diagnostics | REQ-RLS-DIAG-001..009 | REQ-BODY-EXT-037, REQ-BODY-WIP-006, REQ-BODY-SYS-012, REQ-BODY-SYS-013, REQ-BODY-SYS-014, REQ-BODY-SYS-018 |

The full requirement-to-body-requirement-to-scenario-to-test matrix is in [requirements-trace.md](requirements-trace.md); the DOM-to-code chain is in [level-chain.md](level-chain.md).

## 9. Open Questions

- **Open calibration item - timing discrepancy (documented, not resolved):** [SWC-BCM-LIGHT](../bcm/swcs/SWC-BCM-LIGHT.md) and `IF-BCM-LIGHT-003` use a 100 ms RLS cycle, 1 s frame-age timeout and 3 consecutive valid samples / 300 ms darkness qualification (all illustrative); `SCN-BODY-EXT-012` describes a 1 s debounce and `REQ-BODY-EXT-037` a 1 s invalid time plus 3 s resume; [spec 002 requirements](../../specs/002-auto-light-control/v-model/requirements.md) and [spec 002 spec](../../specs/002-auto-light-control/spec.md) use a 20 ms RLS cycle, 60 ms RLS LIN timeout and 100 ms ON debounce (all illustrative). [spec 002 level-chain](../../specs/002-auto-light-control/level-chain.md) explicitly records this as competing illustrative alternatives pending a frozen functional timing specification. This ECU package preserves both profiles as configurable calibration parameters and does **not** declare either value regulatory; the OEM timing specification must freeze the LIN schedule, frame age timeout, darkness debounce and failure qualification before series release.
- Does the target vehicle fit a narrow-angle/tunnel photodiode channel in addition to the wide-angle ambient channel, and what windscreen glass, tint, frit and coating attenuation applies to the optical coupling?
- Is the RLS a class I/II LIN responder (BCM stores DTCs) or a class III node with local UDSonLIN and its own DTC memory?
- What contamination threshold distinguishes light rain film from mud, snow, ice or condensation, and can the optical self-test separate obstruction from sensor electronics failure?
- Which ASIL allocation results from the OEM HARA and SOTIF analysis for rain-sensing wiping and automatic light control sensor inputs?
- Is the baseline interface shared LIN-RLS frame or a private PWM plus LIN diagnostic link, and what NAD assignment and go-to-sleep policy applies?

## Reality Cross-Check
| Claim | Reality / source | Notes |
|---|---|---|
| Production rain/light sensors are windscreen-mounted optical LIN slaves using total-reflection optics | Hella 4th generation brief: LIN 2.1, 9 to 16 V, less than 50 mA, -40 to +85 degC, total-reflection optics (vendor: [Hella 4th gen](https://www.hella.com/resources-soe/assets/documents_global/630_BI_Rain_light_sensor_HELLA_EN.pdf), accessed 2026-12-25; [Hella RLS brief](https://www.hella.com/resources-soe/assets/documents_global/861_BI_Rain_Light_Sensor_HELLA_EN.pdf), accessed 2026-12-25); [Melexis MLX75310 application note](https://www.melexis.com/-/media/files/documents/application-notes/application-note-mlx75310-system-design.pdf), accessed 2026-12-25 | Vendor claim; exact optical geometry and frame layout are OEM/part-number specific |
| The ECU makes the light/rain decision while the RLS supplies measured data over LIN | [Melexis MLX75310 application note](https://www.melexis.com/-/media/files/documents/application-notes/application-note-mlx75310-system-design.pdf), accessed 2026-12-25; [body interfaces](../../book/02-domains/body/06-interfaces/README.md) | Matches repository BCM-owned arbitration baseline |
| Sunlight rejection is a known RLS design challenge and ambient lux sensing devices provide out-of-range flags | [Melexis MLX75310 application note](https://www.melexis.com/-/media/files/documents/application-notes/application-note-mlx75310-system-design.pdf), accessed 2026-12-25; [TI OPT3001-Q1](https://www.ti.com/product/OPT3001-Q1), accessed 2026-12-25 | Vendor claim; justifies optical modulation, dual-channel plausibility and invalid sentinel |
| Sensor-interface ICs with ASIL-B diagnostics and ASIL-A rain channels exist at component level | [onsemi NCV76124 datasheet](https://www.onsemi.com/download/public-data-sheet/pdf/ncv76124-pd-d.pdf), accessed 2026-12-25 | Vendor claim, component-level capability only; not a system ASIL allocation |
| UN R48 Annex 13 sets 2 s ON below 1000 lux and 5 s to 300 s OFF above 7000 lux, but does not mandate a 300 ms target or the RLS LIN timing values | [EUR-Lex 2026/2595](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng), accessed 2026-12-25; [UNECE R48 Rev.13](https://unece.org/sites/default/files/2025-04/R048r13e_0.pdf), accessed 2026-12-25; [Reality Check Report](../../docs/reality-check/REALITY_CHECK_REPORT.md) | Standard / Verified; 20 ms/60 ms/100 ms and 100 ms/1 s/300 ms values are (illustrative; open reconciliation) |
| LIN ISO 17987 / LIN 2.2A, UDS ISO 14229-1/7, supply envelope ISO 16750-2 code C and EMC UN R10 apply to the sensor node | [ISO 17987-1:2025](https://www.iso.org/standard/85125.html), accessed 2026-12-25; [LIN 2.2A](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf), accessed 2026-12-25; [ISO 14229-1](https://www.iso.org/standard/87962.html), accessed 2026-12-25; [ISO 14229-7](https://www.iso.org/standard/81381.html), accessed 2026-12-25; [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), accessed 2026-12-25; [EUR-Lex 2026/2583](https://eur-lex.europa.eu/eli/reg/2026/2583/oj/eng), accessed 2026-12-25 | Standard; topology and diagnostic class are OEM-specific |
| Service DTC `U1C01-87` uses a 1 s LIN timeout analogue in the body DTC catalogue | [dtc-catalogue.md](../../book/02-domains/body/07-diagnostics/dtc-catalogue.md), accessed 2026-12-26; [wiper-and-washer.md](../../book/02-domains/body/03-functions/wiper-and-washer.md), accessed 2026-12-26 | (illustrative; open reconciliation with spec 002 60 ms timeout) |

## References

All external URLs accessed 2026-12-25 unless noted as 2026-12-26 below.

| Ref | Source | URL | Accessed |
|---|---|---|---|
| 1 | Hella rain/light sensor brief information (vendor) | <https://www.hella.com/resources-soe/assets/documents_global/861_BI_Rain_Light_Sensor_HELLA_EN.pdf> | 2026-12-25 |
| 2 | Hella 4th generation rain/light sensor brief information (vendor) | <https://www.hella.com/resources-soe/assets/documents_global/630_BI_Rain_light_sensor_HELLA_EN.pdf> | 2026-12-25 |
| 3 | Melexis MLX75310 system design application note (vendor) | <https://www.melexis.com/-/media/files/documents/application-notes/application-note-mlx75310-system-design.pdf> | 2026-12-25 |
| 4 | onsemi NCV76124 rain/light sensor interface datasheet (vendor) | <https://www.onsemi.com/download/public-data-sheet/pdf/ncv76124-pd-d.pdf> | 2026-12-25 |
| 5 | TI OPT3001-Q1 ambient light sensor (vendor) | <https://www.ti.com/product/OPT3001-Q1> | 2026-12-25 |
| 6 | UNECE R48 consolidated text (EUR-Lex 2026/2595) | <https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng> | 2026-12-25 |
| 7 | UNECE R48 Rev.13 | <https://unece.org/sites/default/files/2025-04/R048r13e_0.pdf> | 2026-12-25 |
| 8 | UN R10 consolidated text (EUR-Lex 2026/2583) | <https://eur-lex.europa.eu/eli/reg/2026/2583/oj/eng> | 2026-12-25 |
| 9 | ISO 17987-1:2025, LIN protocol | <https://www.iso.org/standard/85125.html> | 2026-12-25 |
| 10 | LIN 2.2A Specification Package | <https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf> | 2026-12-25 |
| 11 | ISO 11898-2:2016, CAN FD physical layer | <https://www.iso.org/standard/67244.html> | 2026-12-25 |
| 12 | ISO 14229-1:2026, UDS | <https://www.iso.org/standard/87962.html> | 2026-12-25 |
| 13 | ISO 14229-7, UDSonLIN | <https://www.iso.org/standard/81381.html> | 2026-12-25 |
| 14 | ISO 15765-2, ISO-TP | <https://www.iso.org/standard/66574.html> | 2026-12-25 |
| 15 | ISO 16750-2:2023, electrical loads | <https://www.iso.org/standard/76119.html> | 2026-12-25 |
| 16 | ISO 26262-3:2018, concept phase | <https://www.iso.org/standard/68385.html> | 2026-12-25 |
| 17 | ISO 26262-6:2018, software level | <https://www.iso.org/standard/68388.html> | 2026-12-25 |
| 18 | ISO 21448:2022, SOTIF | <https://www.iso.org/standard/77490.html> | 2026-12-25 |
| 19 | ISO/SAE 21434:2021, road vehicle cybersecurity | <https://www.iso.org/standard/70918.html> | 2026-12-25 |
| 20 | UN Regulation No. 155, cybersecurity and CSMS | <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security> | 2026-12-25 |
| 21 | UN Regulation No. 156, software updates and SUMS | <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update> | 2026-12-25 |
| 22 | ISO 24089:2023, software update engineering | <https://www.iso.org/standard/77796.html> | 2026-12-25 |
| 23 | AUTOSAR Classic Platform | <https://www.autosar.org/standards/classic-platform/> | 2026-12-25 |
| 24 | AUTOSAR SWS Diagnostic Event Manager R20-11 | <https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_DiagnosticEventManager.pdf> | 2026-12-25 |
| 25 | Repository: [Reality Check Report](../../docs/reality-check/REALITY_CHECK_REPORT.md), [body interfaces](../../book/02-domains/body/06-interfaces/README.md), [exterior lighting](../../book/02-domains/body/03-functions/exterior-lighting.md), [wiper and washer](../../book/02-domains/body/03-functions/wiper-and-washer.md), [DTC catalogue](../../book/02-domains/body/07-diagnostics/dtc-catalogue.md), [spec 002 spec](../../specs/002-auto-light-control/spec.md), [spec 002 level-chain](../../specs/002-auto-light-control/level-chain.md) | Repository relative links | 2026-12-26 |
