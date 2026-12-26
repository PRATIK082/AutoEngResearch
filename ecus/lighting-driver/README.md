# ECU-BODY-LIGHT: Smart LED Lighting Driver ECU

**ECU ID:** ECU-BODY-LIGHT  
**Domain:** Body  
**Folder:** `ecus/lighting-driver/`  
**Status:** Draft (working baseline for review, 2026-12-25)  
**Sources accessed:** 2026-12-25

## 1. Role and Scope

ECU-BODY-LIGHT is a smart LED lighting driver/ECU that executes exterior lighting commands from the Body Control Module (BCM), regulates and monitors the LED channels, runs welcome/goodbye sequences and reports lamp and thermal faults to the body domain. It is the power-and-diagnostic stage between the BCM's lighting decision logic and the physical lamps: multi-channel LED matrix/segment drivers, constant-current stages and high-side MOSFET drivers supply low beam, high beam, daytime running lamp (DRL), position, turn indicator, brake, reverse, rear fog, front fog, parking and welcome/goodbye lamps.

**In scope**

- Lamp mode execution: low beam, high beam, DRL, position, parking light, front fog, rear fog, brake and reverse lamp channels (side marker and license-plate lamps are optional channels).
- Turn indicator, hazard and flasher timing, including left/right synchronicity, lamp-failure handling and the fast-flash telltale request.
- Automatic light control **execution**: the ECU receives the auto-light ON/OFF decision from the BCM and applies it to the lamps with soft-start, fade and voltage compensation; it does not decide when the automatic light control requests lighting.
- Welcome/goodbye lighting, coming-home/leaving-home, fade sequences, LED matrix animations and coordination requests to interior courtesy lighting.
- LED open/short detection, thermal derating and thermal shutdown, supply-voltage monitoring, DTC storage through the AUTOSAR Diagnostic Event Manager (Dem), UDS diagnostics over CAN FD and LIN, end-of-line (EOL) test and redundancy checks for critical lamps.
- Limp-home and degraded operation for safety-relevant lighting (low beam, position, turn indicators, brake).

**Out of scope**

- Light switch and rain/light sensor acquisition, automatic light control arbitration, and stalk/hazard switch interpretation on the body backbone (BCM responsibility unless a local LIN switch is fitted; see [SWC-LIGHT-TURN](swcs/SWC-LIGHT-TURN.md)).
- Rendering telltales and driver warnings (instrument cluster; the lighting driver only provides telltale requests).
- Headlamp beam-leveling and matrix glare masking (ADAS/BCM or dedicated headlamp ECU; the lighting driver executes matrix segment patterns only).
- Diagnostic transport, session handling and DTC status management in BSW (AUTOSAR Dcm/Dem); the ECU configures and uses those services.

**Safety relevance (illustrative baseline).** Loss of low beam, position lamps, turn indicators or brake lamps reduces visibility and conspicuity and is treated as a safety-relevant lighting function. The interim body baseline (illustrative, to be confirmed by HARA per ISO 26262-3, [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), accessed 2026-12-25) assigns ASIL B to the low-beam output/degradation chain (`REQ-BODY-EXT-013`, `REQ-BODY-EXT-035`) and turn indicators (`REQ-BODY-EXT-016`), ASIL A to stop lamps (`REQ-BODY-EXT-019`) and lamp-ECU fail-safe on communication/supply loss (`REQ-BODY-EXT-023`, `REQ-BODY-EXT-032`), and QM to comfort lighting (welcome, puddle, courtesy, animation). Lighting installation and device performance are type-approval items under UN Regulations No. 48, 148 and 149 ([UN R48 consolidated text](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng); [UNECE 1958 Agreement addenda, Regulations 141-160](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-141-160), accessed 2026-12-25).

**Related handbook pages.** The body domain entry page is [book/02-domains/body/README.md](../../book/02-domains/body/README.md). The upstream lighting requirements are on the [exterior lighting function page](../../book/02-domains/body/03-functions/exterior-lighting.md) (requirement block `REQ-BODY-EXT-011..030`, scenario block `SCN-BODY-EXT-011..020`) and the [exterior lighting deep dive](../../book/02-domains/body/deep-dives/exterior-lighting.md) (`REQ-BODY-EXT-031..045`, `SCN-BODY-EXT-021..030`); interior courtesy coordination is in [interior lighting](../../book/02-domains/body/03-functions/interior-lighting.md). They are also referenced from the [body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md), the [body traceability overview](../../book/02-domains/body/04-requirements/traceability.md), the [body interfaces page](../../book/02-domains/body/06-interfaces/README.md) and the [body diagnostics page](../../book/02-domains/body/07-diagnostics/README.md). The sibling BCM lighting SWC [SWC-BCM-LIGHT](../bcm/swcs/SWC-BCM-LIGHT.md) owns automatic light control, manual lighting mode arbitration, turn/hazard request decisions, telltale requests and the BCM side of the LIN lighting interface.

## 2. Variants and Hardware Baseline

| Variant | Microcontroller / SoC | Memory (illustrative) | Safety (illustrative) | Typical Use |
|---|---|---|---|---|
| LIGHT-FRONT | Lockstep 32-bit automotive MCU (Arm Cortex-M7 class, e.g. Infineon AURIX TC3xx or NXP S32K3 class) | 2-4 MB Flash, 256-512 KB RAM | ASIL B capable | Front lighting module: matrix low/high beam, DRL/position, front turn, front fog |
| LIGHT-REAR | Lockstep 32-bit automotive MCU (Cortex-M7 class) | 1-2 MB Flash, 128-256 KB RAM | ASIL B capable | Rear lamp: tail/position, brake, rear turn, reverse, rear fog, license plate |
| LIGHT-INTEGRATED | Lockstep 32-bit automotive MCU (Cortex-M7 class) with safety island | 4-8 MB Flash, 512 KB-1 MB RAM | ASIL B capable | Combined front/rear/zone lighting driver or smart lighting controller close to the lamps |

The MCU and memory values above are an **engineering assumption (illustrative)**; they depend on the number of LED matrix segments and the OEM software allocation. The safety claim assumes a lockstep core, memory and clock monitoring, an independent watchdog and an external system basis chip (SBC) or PMIC with voltage monitoring, all required for an ASIL B lighting driver under ISO 26262-6 ([ISO 26262-6:2018](https://www.iso.org/standard/68388.html), accessed 2026-12-25).

**Power supply and wake sources**

- **KL30 (battery, permanent):** supplies the lamp power stages and the MCU/SBC standby rail so that hazard, parking light and welcome/goodbye functions can operate with ignition OFF. Supply behaviour follows ISO 16750-2:2023 functional classes ([ISO 16750-2:2023](https://www.iso.org/standard/76119.html), accessed 2026-12-25): nominal 12 V, operating range 9-16 V (code C, Table 3, as summarised in the [body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md)), with defined behaviour for voltage drop, cold crank, load dump and reverse polarity.
- **KL15 (ignition) and CAN/LIN wake:** wake sources for run mode. A LIN wake-up (baseline LIN sub-bus, BCM as master), KL15 ignition, or a CAN FD partial-networking wake frame (zonal/optional CAN FD variant) can wake the ECU (engineering assumption).
- **Transceivers:** **baseline** LIN transceiver as slave on the BCM LIN lighting sub-bus, matching the sibling BCM lighting SWC ([SWC-BCM-LIGHT](../bcm/swcs/SWC-BCM-LIGHT.md)): BCM sends exterior lamp requests in `IF-BCM-LIGHT-001` (LIN frame, BCM as master, event + 20 ms periodic, illustrative) and reads per-lamp feedback in `IF-BCM-LIGHT-002` (lighting driver as slave, 100 ms, timeout 1 s, illustrative). **Variant** CAN FD transceiver (ISO 11898-2 physical layer, [ISO 11898-2:2016](https://www.iso.org/standard/67244.html), accessed 2026-12-25) for zonal/central architectures where the lighting driver is a CAN FD node, with E2E protection for safety-relevant signals (`REQ-BODY-SYS-021`). LIN is standardized in the ISO 17987 series ([ISO 17987-1:2025](https://www.iso.org/standard/85125.html), accessed 2026-12-25).
- **Low-power modes:** Run, Standby (LIN/CAN wake enabled, lamps off), Sleep (lowest current, wake-on-LIN/CAN/ignition), and a limp-home state with the MCU safety path active. The ECU must be able to keep hazard and parking light functions available with ignition OFF when configured (normative hazard operation with ignition off is part of the UN R48 installation requirements; [UN R48](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng), accessed 2026-12-25).

## 3. Inputs, Outputs, and Network Interfaces

| Interface | Type | Signals / Services | Counterpart | Notes |
|---|---|---|---|---|
| LIN lighting sub-bus (baseline) | LIN (ISO 17987) | `IF-BCM-LIGHT-001` exterior lamp requests (low beam, high beam, DRL, position, turn L/R, brake, reverse, front/rear fog, welcome/goodbye, lamp tests); `IF-BCM-LIGHT-002` per-lamp feedback (on/off, open load, short, over-temperature) | BCM (LIN master) <-> lighting driver (LIN slave) | Requests event + 20 ms periodic (illustrative); driver defaults all lamps OFF on request timeout, power mode OFF or init, except hazard/position kept where required (matching [SWC-BCM-LIGHT](../bcm/swcs/SWC-BCM-LIGHT.md)); feedback 100 ms, timeout 1 s (illustrative) |
| CAN FD variant | Bus | Same request/feedback content plus E2E-protected safety signals, power/battery status, high-beam inhibit and welcome triggers mapped to `IF-LIGHT-*` ports | BCM, gateway (zonal architecture) | E2E protection for ASIL B signals per `REQ-BODY-SYS-021`; cycle 20 ms or event (illustrative); command timeout 100 ms (illustrative) |
| Diagnostic transport | CAN FD (ISO-TP, ISO 15765-2) or LIN (UDSonLIN, ISO 14229-7) | UDS services 0x10, 0x11, 0x14, 0x19, 0x22, 0x27, 0x2E, 0x2F, 0x31, 0x34-0x37, 0x3E, 0x85 | Diagnostic tester via gateway | ISO 14229-1:2026 ([ISO 14229-1](https://www.iso.org/standard/87962.html), accessed 2026-12-25); ISO 15765-2 ([ISO 15765-2](https://www.iso.org/standard/66574.html), accessed 2026-12-25); UDSonLIN ([ISO 14229-7](https://www.iso.org/standard/81381.html), accessed 2026-12-25) |
| LED matrix / segment driver control | SPI or UART (point-to-point) | Per-channel PWM duty/phase, current setpoint, open/short readback, die temperature, failsafe configuration | LED matrix manager(s) such as TI TPS92664-Q1 class | A 16-channel low-noise LED matrix manager with individual pixel control, programmable 10-bit PWM, programmable slew rate, LED open/short detection, internal ADC for LED voltage/current and die temperature, EEPROM failsafe defaults and ISO 26262 documentation up to ASIL B is an example device class (vendor: [TI TPS92664-Q1](https://www.ti.com/product/TPS92664-Q1), accessed 2026-12-25) |
| High-side / constant-current drive | PWM + enable + current sense | Lamp channel PWM, channel enable, current feedback, fault flag | High-side switches / constant-current LED drivers (e.g. octal high-side driver with on-chip PWM and limp-home mode) | Device class example: octal high-side driver with bulb/LED load support, on-chip PWM generators and a limp-home mode that keeps two high-side drivers controllable from logic pins (vendor: [onsemi NCV7755](https://www.onsemi.com/pdf/datasheet/ncv7755-d.pdf), accessed 2026-12-25) |
| Supply and temperature sensing | ADC / PMIC / NTC | KL30 voltage, internal rails, board NTC temperature, driver die temperature | SBC/PMIC, NTC divider, LED driver IC | Used for voltage compensation, supply monitoring, thermal derating and shutdown |
| Debug / production | SWD/JTAG (secured) | Programming, calibration, EOL trace | Production tester | Debug access locked in series life per security concept |

## 4. Software Architecture Overview

- **Runtime:** AUTOSAR Classic Platform (R20-11 or later baseline) on a Classic AUTOSAR OS, with a Complex Device Driver (CDD) for timing-critical LED driver control and hardware limp-home supervision ([AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/), accessed 2026-12-25).
- **Application SWCs:**
  - [SWC-LIGHT-BEAM](swcs/SWC-LIGHT-BEAM.md) - exterior lamp mode execution, PWM/current control, soft-start, fade, voltage compensation, high-beam inhibit, limp-home fallback.
  - [SWC-LIGHT-TURN](swcs/SWC-LIGHT-TURN.md) - turn indicator and hazard execution, flasher timing, synchronicity, lamp-failure handling and fast-flash telltale request.
  - [SWC-LIGHT-WELCOME](swcs/SWC-LIGHT-WELCOME.md) - welcome/goodbye lighting, coming-home/leaving-home, fades, animations and interior courtesy coordination.
  - [SWC-LIGHT-DIAG](swcs/SWC-LIGHT-DIAG.md) - LED open/short detection, thermal derating/shutdown, supply monitoring, DTC storage via Dem, UDS diagnostics support, LIN node auto-addressing participation, EOL test and critical-lamp redundancy checks.
- **Basic software services used:** Com/CanIf/CanTp, LinIf/LinSM/LinTp, Dcm, Dem, FiM, NvM, WdgM, IoHwAb, Adc, Pwm, Dio, Gpt, Spi, OS, RTE.
- **Scheduling:** 10 ms fast task for PWM/current control and E2E-protected I/O, 20 ms diagnostic and thermal monitor task, 100 ms slow task for status/NvM/voltage filtering, event-driven communication callbacks and ISR-level hardware fault handling (illustrative task layout; see [architecture.md](architecture.md)).

```mermaid
flowchart LR
    BCM["BCM (lighting arbitration)"] -->|"LIN baseline / CAN FD variant: lamp, turn, welcome requests"| COM["Com / CanIf / LinIf (AUTOSAR BSW)"]
    COM --> RTE["RTE"]
    RTE --> BEAM["SWC-LIGHT-BEAM"]
    RTE --> TURN["SWC-LIGHT-TURN"]
    RTE --> WELCOME["SWC-LIGHT-WELCOME"]
    BEAM <--> DIAG["SWC-LIGHT-DIAG"]
    TURN <--> DIAG
    WELCOME <--> DIAG
    BEAM --> CDD["Lighting Control CDD"]
    TURN --> CDD
    WELCOME --> CDD
    DIAG -->|"shutdown / derating / fault flags"| CDD
    CDD --> MATRIX["LED matrix manager (SPI/UART)"]
    CDD --> HSD["High-side / constant-current drivers (PWM)"]
    MATRIX --> LAMPS["LED strings: low beam, high beam, DRL, position, turn, fog, brake, reverse"]
    HSD --> LAMPS
    LAMPS -->|"current / voltage / fault feedback"| CDD
    CDD --> DIAG
    DIAG -->|"diagnostic events"| DEM["Dem / Dcm"]
    DEM -->|"UDS over LIN / CAN FD"| TESTER["Diagnostic tester"]
```

The complete SWC and channel architecture, including the LED driver channel block diagram and interface table, is in [architecture.md](architecture.md); the power budget, pin allocation, state machine, thermal derating curve and degradation concept are in [working-concept.md](working-concept.md).

## 5. Power Modes, Startup, and Shutdown

| Mode | Entry condition | Behaviour | Exit / wake |
|---|---|---|---|
| OFF | KL30 removed | No function; lamp outputs off (high-side switches off) | KL30 applied |
| SLEEP | Network management NO_COMMUNICATION and no local wake source | MCU in standby, CAN FD partial networking and LIN wake enabled, LED drivers in sleep/low-quiescent mode, lamp outputs off or hardware-defined parking state | LIN wake (baseline), CAN FD wake frame (variant), KL15, local hazard switch (if fitted) |
| STANDBY | Wake detected, application not yet in RUN | Supply and LED driver self-test, NvM configuration load, CAN/LIN startup | Valid run request |
| RUN | KL15 on or BCM/network run request | Full lamp execution, flashing, diagnostics, thermal monitoring, welcome/goodbye services | Power mode OFF/ACC/SLEEP as commanded |
| LIMP-HOME | MCU, request-path or LED driver control path fault | Hardware-assisted low beam/position or turn fallback active where configured; diagnostics limited; fault latched | Fault-free restart or power cycle (per configured healing) |

- **Boot time targets (illustrative):** MCU start to LIN/CAN FD communication ready within 100 ms; first valid lamp command executable within 150 ms; lighting control restored within 200 ms of a valid wake (`REQ-BODY-EXT-025`, `REQ-BODY-EXT-044`) and low-beam current reaching target within 300 ms of the request (inside the BCM's automatic light control budget). These are engineering assumptions to be confirmed against the BCM timing budget and UN R48 Annex 13's 2 s automatic dipped-beam response limit ([UN R48](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng), accessed 2026-12-25).
- **Shutdown sequence:** on sleep command, complete the current turn/hazard flash cycle (if active), fade welcome/coming-home lamps out, stop PWM outputs in a defined order, store fault and lifetime data in NvM, park LED drivers in their failsafe state, then enter MCU standby and disable transceivers as configured (see [working-concept.md](working-concept.md)).
- **Quiescent current:** target budget <= 100 uA per lighting driver at 12 V and 23 degC (illustrative, aligned with `REQ-BODY-EXT-044` in the [exterior lighting deep dive](../../book/02-domains/body/deep-dives/exterior-lighting.md) and the body-domain quiescent-current budget in `REQ-BODY-SYS-005` of the [requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md)).

## 6. Safety and Security

**Functional safety (ISO 26262, illustrative baseline)**

- **Safety goals:** avoid unintended loss or unintended activation of safety-relevant lighting (low beam, position, turn indicators, brake), and prevent glare from high beam. The lighting drive chain for these lamps is developed to ASIL B (illustrative, confirm in HARA per [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), accessed 2026-12-25).
- **Safe state:** on loss of valid BCM requests or supply undervoltage the ECU enters its defined fail-safe state within 100 ms (illustrative, `REQ-BODY-EXT-032`): non-safety lamps default OFF (`IF-BCM-LIGHT-001` in [SWC-BCM-LIGHT](../bcm/swcs/SWC-BCM-LIGHT.md): "driver defaults all lamps OFF on timeout, power-mode OFF, or init; hazard/position kept where required"), while hardwired/local fallback paths keep stop lamps (hardwired brake input where fitted), direction indicators (hazard/local flash path) and position lamps available while supply stays above the 6.5 V keep-alive threshold (illustrative); outputs switch OFF below that threshold. A hardware limp-home line from the BCM/SBC to the LED driver stage can keep low beam and position lamps at a defined intensity when the BCM decides. A single faulted critical channel is isolated and the remaining lamps stay under BCM request. For a detected stuck-on high beam or invalid high-beam command, the safe state is high beam off.
- **Mechanisms:** lockstep MCU core, clock/memory monitoring, external watchdog (WdgM/SBC), E2E protection of safety-relevant signals (AUTOSAR E2E on CAN FD; LIN frame checksum/identifier supervision in the baseline; body requirement `REQ-BODY-SYS-021` in the [requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md)), request timeout and plausibility supervision, current-feedback redundancy checks, thermal derating/shutdown, and a hardware limp-home path from the BCM/SBC to the LED drivers. Device-level failsafe defaults in non-volatile memory of the LED matrix manager (vendor feature: [TI TPS92664-Q1](https://www.ti.com/product/TPS92664-Q1), accessed 2026-12-25) and the logic-pin limp-home mode of the high-side driver (vendor feature: [onsemi NCV7755](https://www.onsemi.com/pdf/datasheet/ncv7755-d.pdf), accessed 2026-12-25) support this path.
- **Fault reaction time:** detection and reaction for critical lamp channels within one 10 ms control cycle plus driver blanking (illustrative); lamp-failure telltale request within 200 ms (illustrative) after debounce.
- **Freedom from interference:** QM welcome/animation functions run in separate partitions/tasks from ASIL B drive functions and cannot write safety lamp setpoints directly; they request lamp states through the BEAM scheduler, which enforces precedence.

**Cybersecurity (ISO/SAE 21434, UN R155)**

- Secure boot with hardware root of trust and secure debug lock; signed firmware update through the bootloader.
- Secured diagnostic access: UDS SecurityAccess (0x27) or Authentication (0x29) for coding, actuator control, EOL routines and flashing; session/security timeout and attempt lockout; diagnostic access restricted by gateway authentication where the E/E architecture provides it.
- Integrity and plausibility checks on lighting requests (CAN FD E2E CRC/sequence counter/data ID; LIN frame identifier/checksum and plausibility in the baseline); unrecognised or malformed frames are rejected and counted; no safety lighting change from a single malformed frame.
- Animation and calibration data in NvM are CRC/integrity protected; configuration changes through diagnostics are logged and require security unlock.
- Update path follows UN R156 / ISO 24089 expectations for software update management, authenticity, power sufficiency and rollback or safe state ([UN R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update); [ISO 24089:2023](https://www.iso.org/standard/77796.html), accessed 2026-12-25).

## 7. Diagnostics and Update

**UDS services supported** (ISO 14229-1, [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), accessed 2026-12-25; transport ISO-TP over CAN FD per [ISO 15765-2](https://www.iso.org/standard/66574.html), accessed 2026-12-25, or UDSonLIN per [ISO 14229-7](https://www.iso.org/standard/81381.html), accessed 2026-12-25):

| SID | Service | Use in the lighting driver |
|---|---|---|
| 0x10 | DiagnosticSessionControl | Default, extended, programming sessions |
| 0x11 | ECUReset | Hard/key-off-on/soft reset after coding or flash |
| 0x14 | ClearDiagnosticInformation | Clear lamp, thermal, supply and communication DTCs after repair |
| 0x19 | ReadDTCInformation | Read lamp open/short, driver fault, thermal derating/shutdown, supply and communication DTCs with status and snapshot |
| 0x22 | ReadDataByIdentifier | Supply voltage, board/die temperature, per-channel current/duty/state, part numbers, coding, lifetime counters |
| 0x27 / 0x29 | SecurityAccess / Authentication | Unlock actuator control, EOL routine and coding |
| 0x2E | WriteDataByIdentifier | Variant coding (lamp mapping, derating setpoints), only after security unlock |
| 0x2F | InputOutputControlByIdentifier | Lamp channel override for service/EOL, time-limited and safety-interlocked |
| 0x31 | RoutineControl | EOL lamp test, LED driver self-test, thermal/derating reset, NvM check |
| 0x34-0x37 | RequestDownload / TransferData / RequestTransferExit | Firmware download through bootloader |
| 0x3E | TesterPresent | Session keep-alive |
| 0x85 | ControlDTCSetting | Suppress DTC storage during EOL or manufacturer test with safeguards |

**DTC classes (illustrative):** lamp channel open circuit, short to ground, short to battery; LED driver internal/communication fault; thermal derating exceeded / thermal shutdown; supply under-voltage / over-voltage; CAN FD/LIN communication timeout; E2E/command invalid; NvM/configuration invalid; critical-lamp plausibility mismatch. Events are stored in the AUTOSAR Dem with debounce, operation cycle, freeze-frame data and aging/healing configured per DTC ([AUTOSAR SWS Diagnostic Event Manager R20-11](https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_DiagnosticEventManager.pdf), accessed 2026-12-25); platform details are in [UDS services and diagnostic transports](../../book/03-platform/diagnostics/uds-services.md) and [DTC and AUTOSAR DEM/DCM](../../book/03-platform/diagnostics/dtc-and-dem.md).

**Update path:** firmware update through the OEM update master via CAN FD (ISO-TP) or LIN bootloader; bootloader verifies signature and CRC before activation, supports rollback or safe state after a failed/interrupted update, and rejects flashes with insufficient supply voltage or vehicle not in standstill (per UN R156 and ISO 24089, accessed 2026-12-25).

## 8. SWC Inventory and Traceability

| SWC | Responsibility | Key Requirements | Linked Body Requirements |
|---|---|---|---|
| [SWC-LIGHT-BEAM](swcs/SWC-LIGHT-BEAM.md) | Lamp mode execution, PWM/current, soft-start/fade, voltage compensation, auto-light execution, limp-home | REQ-LIGHT-BEAM-001..011 | REQ-BODY-EXT-011..045 (exterior lighting function page and deep dive; canonical `REQ-BODY-EXT-011` automatic low-beam activation) |
| [SWC-LIGHT-TURN](swcs/SWC-LIGHT-TURN.md) | Turn indicators, hazard, flasher timing, synchronicity, failure handling, fast-flash telltale request | REQ-LIGHT-TURN-001..010 | REQ-BODY-EXT-011..045 (turn indicator requirements) |
| [SWC-LIGHT-WELCOME](swcs/SWC-LIGHT-WELCOME.md) | Welcome/goodbye, coming-home/leaving-home, fades, animations, interior courtesy coordination | REQ-LIGHT-WELCOME-001..009 | REQ-BODY-EXT-031..045 (welcome/goodbye deep-dive requirements); REQ-BODY-INT-001..010 (interior lighting coordination) |
| [SWC-LIGHT-DIAG](swcs/SWC-LIGHT-DIAG.md) | Open/short detection, thermal derating/shutdown, supply monitoring, Dem/DTC, UDS support, EOL test, redundancy check | REQ-LIGHT-DIAG-001..013 | REQ-BODY-EXT-022, -023, -028, -030, -031, -032, -033, -034, -035, -044, -045; REQ-BODY-SYS-012, -013, -014, -020, -021, -027, -028, -029 |

The full requirement-to-body-requirement-to-scenario-to-test matrix is in [requirements-trace.md](requirements-trace.md). Cross-cutting body requirements used here are defined in the [body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md), and the body-level trace chain is in the [body traceability overview](../../book/02-domains/body/04-requirements/traceability.md).

## 9. Open Questions

- Which body-domain architecture applies: one integrated lighting driver per vehicle, separate front and rear drivers, or lighting driver functions merged into zone controllers? This changes the number of ECU variants, the CAN FD/LIN topology and the limp-home hardware path.
- What is the exact ASIL allocation for low beam, position, turn indicators and brake lamps after the HARA? The ASIL B baseline here is illustrative and must inherit the body-level safety goals.
- Which lamp channels are driven locally by high-side switches versus remotely through LIN smart LED drivers, and which failure modes must be covered by a hardwired limp-home path from the BCM?
- Does the OEM require cold diagnosis for LED channels (ghost-glow risk) or only hot diagnosis with LED-specific open-load modes? (See problem pattern [PP-BODY-002](../../book/07-problem-patterns/PP-BODY-002-exterior-led-open-load-false-dtc.md).)
- Should matrix animations be computed in the lighting driver or streamed from the BCM/HPC? This affects SPI bandwidth, NvM storage and safety partitioning.
- What supply thresholds and derating curves are released for the specific LED strings and driver ICs (thermal simulation and LED supplier data are needed before replacing the illustrative values)?
- Is UDSonLIN needed on the LIN sub-bus, or is LIN purely a sensor/actuator bus with UDS diagnostics on CAN FD only?

## 10. References and Reality Cross-Check

### Reality cross-check

| Claim | Reality / source | Notes |
|---|---|---|
| Smart LED lighting drivers integrate multi-channel PWM, matrix/segment control, current sensing and open/short diagnostics | TI TPS92664-Q1 is a 16-channel automotive LED matrix manager with programmable 10-bit PWM, programmable slew rate, LED open/short detection, ADC monitoring of LED voltage/current and die temperature, UART control and EEPROM failsafe defaults; documentation supports ISO 26262 system design up to ASIL B (vendor: [TI TPS92664-Q1](https://www.ti.com/product/TPS92664-Q1), accessed 2026-12-25) | Vendor claim; exact channel count, interface and safety documentation depend on the selected device |
| High-side drivers for lamps provide PWM, bulb/LED load support and limp-home operation | onsemi NCV7755 is an octal high-side driver with on-chip PWM generators, bulb and LED load support and a dedicated limp-home mode that keeps two high-side drivers controllable via logic pins (vendor: [onsemi NCV7755](https://www.onsemi.com/pdf/datasheet/ncv7755-d.pdf), accessed 2026-12-25) | Vendor claim; limp-home logic and pin mapping are device-specific |
| LED open-load diagnosis is harder for LEDs than for bulbs and needs LED-specific thresholds/test modes | TI application guide SLVAG33 covers open-load detection for integrated drivers and typical problems (vendor: [TI SLVAG33](https://www.ti.com/lit/pdf/SLVAG33), accessed 2026-12-25); TI TIDA034 covers BCM open-load detection down to the low-mA range and limp-home (vendor: [TI TIDA034](https://www.ti.com/lit/an/tida034/tida034.pdf), accessed 2026-12-25) | Matches problem pattern PP-BODY-002; thresholds must be calibrated per lamp variant |
| Lighting is type-approved under UN R48, R148 and R149 and telltales under UN R121 | UN R48 consolidated text ([EUR-Lex](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng), accessed 2026-12-25); UNECE addenda for Regulations 141-160 covering R148/R149 ([UNECE](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-141-160), accessed 2026-12-25); UNECE addenda for Regulations 121-140 covering R121 ([UNECE](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-121-140), accessed 2026-12-25) | Regulatory requirements apply to the vehicle/installation; the ECU implements the functions and telltale requests |
| The ECU communicates over CAN FD and LIN and uses AUTOSAR Classic BSW services | CAN FD physical layer ISO 11898-2 ([ISO](https://www.iso.org/standard/67244.html), accessed 2026-12-25); LIN ISO 17987 series ([ISO 17987-1:2025](https://www.iso.org/standard/85125.html), accessed 2026-12-25); UDS ISO 14229-1:2026 ([ISO](https://www.iso.org/standard/87962.html), accessed 2026-12-25) and ISO 14229-7 ([ISO](https://www.iso.org/standard/81381.html), accessed 2026-12-25); AUTOSAR Classic Platform ([AUTOSAR](https://www.autosar.org/standards/classic-platform/), accessed 2026-12-25) | Topology and BSW allocation are OEM-specific; this page describes a typical smart lighting driver |
| Lighting driver software must support diagnostics, cybersecurity and software update processes | ISO 14229-1:2026, ISO/SAE 21434:2021 ([ISO](https://www.iso.org/standard/70918.html), accessed 2026-12-25), UN R155 ([UNECE](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security), accessed 2026-12-25), UN R156 ([UNECE](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update), accessed 2026-12-25), ISO 24089:2023 ([ISO](https://www.iso.org/standard/77796.html), accessed 2026-12-25) | Concrete CSMS/SUMS evidence is managed at vehicle level; the ECU implements the technical controls |

### References

All URLs accessed 2026-12-25.

| Ref | Source | URL |
|---|---|---|
| 1 | UN Regulation No. 48, installation of lighting and light-signalling devices (consolidated) | <https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng> |
| 2 | UNECE 1958 Agreement, addenda Regulations 141-160 (UN R148, R149) | <https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-141-160> |
| 3 | UNECE 1958 Agreement, addenda Regulations 121-140 (UN R121) | <https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-121-140> |
| 4 | ISO 26262-3:2018, Concept phase | <https://www.iso.org/standard/68385.html> |
| 5 | ISO 26262-6:2018, Product development at the software level | <https://www.iso.org/standard/68388.html> |
| 6 | ISO/SAE 21434:2021, Cybersecurity engineering | <https://www.iso.org/standard/70918.html> |
| 7 | ISO 14229-1:2026, UDS application layer | <https://www.iso.org/standard/87962.html> |
| 8 | ISO 14229-7:2022, UDSonLIN | <https://www.iso.org/standard/81381.html> |
| 9 | ISO 15765-2, Diagnostic communication over CAN | <https://www.iso.org/standard/66574.html> |
| 10 | ISO 11898-2:2016, CAN high-speed physical layer | <https://www.iso.org/standard/67244.html> |
| 11 | ISO 17987-1:2025, LIN general information | <https://www.iso.org/standard/85125.html> |
| 12 | ISO 16750-2:2023, Electrical loads | <https://www.iso.org/standard/76119.html> |
| 13 | ISO 24089:2023, Software update engineering | <https://www.iso.org/standard/77796.html> |
| 14 | UN Regulation No. 155, cyber security and CSMS | <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security> |
| 15 | UN Regulation No. 156, software update and SUMS | <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update> |
| 16 | AUTOSAR Classic Platform | <https://www.autosar.org/standards/classic-platform/> |
| 17 | AUTOSAR SWS Diagnostic Event Manager R20-11 | <https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_DiagnosticEventManager.pdf> |
| 18 | TI TPS92664-Q1 16-channel LED matrix manager (vendor) | <https://www.ti.com/product/TPS92664-Q1> |
| 19 | onsemi NCV7755 octal high-side driver (vendor) | <https://www.onsemi.com/pdf/datasheet/ncv7755-d.pdf> |
| 20 | TI SLVAG33 open-load detection application guide (vendor) | <https://www.ti.com/lit/pdf/SLVAG33> |
| 21 | TI TIDA034 open-load detection and limp home in BCM (vendor) | <https://www.ti.com/lit/an/tida034/tida034.pdf> |
| 22 | Body requirements catalogue (repository) | [requirements-catalogue.md](../../book/02-domains/body/04-requirements/requirements-catalogue.md) |
| 23 | Body traceability overview (repository) | [traceability.md](../../book/02-domains/body/04-requirements/traceability.md) |
| 24 | Platform diagnostics: UDS services (repository) | [uds-services.md](../../book/03-platform/diagnostics/uds-services.md) |
| 25 | Platform diagnostics: DTC and AUTOSAR DEM/DCM (repository) | [dtc-and-dem.md](../../book/03-platform/diagnostics/dtc-and-dem.md) |
| 26 | Problem pattern PP-BODY-002 (repository) | [PP-BODY-002](../../book/07-problem-patterns/PP-BODY-002-exterior-led-open-load-false-dtc.md) |
