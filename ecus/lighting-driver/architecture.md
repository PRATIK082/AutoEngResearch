# ECU-BODY-LIGHT Software and Hardware Architecture

**ECU:** ECU-BODY-LIGHT (smart LED lighting driver)  
**Companion pages:** [README.md](README.md) - role, variants, safety/security overview; [working-concept.md](working-concept.md) - power budget, pin allocation, drive state machine, thermal derating, degradation; [requirements-trace.md](requirements-trace.md) - traceability matrix.  
**Status:** Draft (working baseline, 2026-12-25)  
**Sources accessed:** 2026-12-25

## 1. Architecture Overview

ECU-BODY-LIGHT is a Classic AUTOSAR ECU. The application is split into four software components (SWCs) that share the lamp channel control and feedback path through a lighting Complex Device Driver (CDD):

- [SWC-LIGHT-BEAM](swcs/SWC-LIGHT-BEAM.md) owns lamp mode execution (low beam, high beam, DRL, position, parking, front/rear fog), PWM/current setpoints, soft-start/fade, voltage compensation, high-beam inhibit and limp-home sequencing.
- [SWC-LIGHT-TURN](swcs/SWC-LIGHT-TURN.md) owns turn indicator and hazard timing, left/right synchronicity, failure handling and the fast-flash telltale request.
- [SWC-LIGHT-WELCOME](swcs/SWC-LIGHT-WELCOME.md) owns welcome/goodbye, coming-home/leaving-home, fades, animations and interior courtesy requests.
- [SWC-LIGHT-DIAG](swcs/SWC-LIGHT-DIAG.md) owns open/short detection, thermal derating and shutdown, supply monitoring, Dem events, UDS diagnostic support, EOL test and critical-lamp redundancy checks.

The CDD is the only software layer that writes PWM, enable, current-setpoint and matrix/segment registers. It arbitrates channel ownership between BEAM, TURN and WELCOME through a fixed priority scheme (safety lamp requests > welcome/animation), applies derating and shutdown limits received from DIAG, and provides a hardware-watchdog-supervised safe state. The CDD uses an AUTOSAR Complex Device Driver because timing-critical PWM, LED driver serial control and hardware limp-home supervision are not covered by standard MCAL drivers ([AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/), accessed 2026-12-25).

```mermaid
flowchart TD
    subgraph APP["Application SWCs (ASIL B / QM mixed)"]
        BEAM["SWC-LIGHT-BEAM"]
        TURN["SWC-LIGHT-TURN"]
        WELCOME["SWC-LIGHT-WELCOME"]
        DIAG["SWC-LIGHT-DIAG"]
    end
    subgraph RTE["AUTOSAR RTE"]
        R_PORT["Ports and data types"]
    end
    subgraph BSW["AUTOSAR Classic BSW"]
        COM["Com / CanIf / CanTp"]
        LIN["LinIf / LinSM"]
        DCM["Dcm"]
        DEM["Dem / FiM"]
        NVM["NvM"]
        WDGM["WdgM / Wdg"]
        IOHW["IoHwAb / Adc / Pwm / Dio / Spi"]
    end
    CDD["Lighting Control CDD (priority arbiter, PWM/kernel, safe state)"]
    subgraph HW["Hardware"]
        MATRIX["LED matrix manager"]
        HSD["High-side and constant-current drivers"]
        LAMP["LED strings and lamp modules"]
        SENS["Current sense, NTC, supply divider"]
        LIMP["Hardware limp-home path from SCM/BCM"]
    end
    COM --> RTE
    LIN --> RTE
    RTE --> BEAM
    RTE --> TURN
    RTE --> WELCOME
    RTE --> DIAG
    BEAM --> RTE
    TURN --> RTE
    DIAG --> RTE
    BEAM -->|"IF-LIGHT-BEAM-004"| CDD
    TURN -->|"IF-LIGHT-TURN-003"| CDD
    WELCOME -->|"IF-LIGHT-WELCOME-003"| CDD
    DIAG -->|"IF-LIGHT-DIAG-006/008"| CDD
    CDD -->|"IF-LIGHT-BEAM-005, IF-LIGHT-DIAG-001"| DIAG
    CDD --> MATRIX
    CDD --> HSD
    MATRIX --> LAMP
    HSD --> LAMP
    LAMP --> SENS
    SENS --> IOHW
    IOHW --> CDD
    LIMP --> HSD
    LIMP --> MATRIX
    WDGM --> CDD
    DIAG --> DEM
    DEM --> DCM
    DCM --> COM
    NVM --> BEAM
    NVM --> WELCOME
    RTE --> WDGM
```

## 2. LED Driver Channel Block Diagram

The channel architecture combines three power-stage classes under one control and supervision layer:

1. **LED matrix / segment manager(s)** for adaptive or segmented front lamps: serial (SPI/UART) control, individual segment bypass switches, programmable PWM dimming and phase shift, LED open/short detection, die-temperature and current monitoring, internal EEPROM with failsafe defaults. Device class example: TI TPS92664-Q1, a 16-channel low-noise LED matrix manager with programmable 10-bit PWM, programmable slew rate, LED open/short detection, integrated ADC (LED voltage/current, die temperature) and ISO 26262 documentation up to ASIL B ([TI TPS92664-Q1](https://www.ti.com/product/TPS92664-Q1), accessed 2026-12-25).
2. **High-side switches (HSD) / relay-less lamp drivers** for non-matrix lamp functions (turn, brake, reverse, rear fog, license plate, courtesy): PWM, enable, current-sense output and fault flag. Device class example: onsemi NCV7755 octal high-side driver with on-chip PWM generators, bulb/LED support and a limp-home mode for two high-side drivers via logic pins ([onsemi NCV7755](https://www.onsemi.com/pdf/datasheet/ncv7755-d.pdf), accessed 2026-12-25).
3. **Constant-current LED drivers** for low beam, high beam, DRL and position strings that require regulated current rather than pure PWM duty: current setpoint via PWM/analog/SPI, current-sense feedback and thermal flag; thermal pad and NTC placement are part of the PCB design (see [working-concept.md](working-concept.md)).

```mermaid
flowchart LR
    subgraph MCU["MCU and CDD"]
        PWM["PWM / Gpt channels"]
        SPI["SPI / UART"]
        ADC["ADC channels"]
        GPIO["DIO / fault inputs"]
        CDD["Lighting Control CDD"]
        SAFE["Safe-state and limp-home supervisor"]
    end
    subgraph DRV["LED driver stage"]
        MATRIX["Matrix / segment LED manager 16 ch"]
        CC["Constant-current driver low beam / high beam / DRL"]
        HSD["High-side driver bank turn / brake / reverse / fog"]
        FET["High-side MOSFET switches"]
    end
    subgraph LOAD["Lamp loads"]
        L1["Low beam LED string"]
        L2["High beam / matrix segments"]
        L3["DRL and position LED strings"]
        L4["Front and rear turn indicators"]
        L5["Brake, reverse, rear fog, license plate"]
        L6["Courtesy / puddle / welcome LEDs"]
    end
    subgraph SENSE["Feedback"]
        SHUNT["Shunt / current-sense outputs"]
        NTC["Board NTC and driver die temperature"]
        VS["KL30 and rail voltage dividers"]
        FLAG["Driver fault and open-load flags"]
    end
    CDD --> PWM
    CDD --> SPI
    PWM --> CC
    PWM --> HSD
    PWM --> FET
    SPI --> MATRIX
    CC --> L1
    CC --> L3
    MATRIX --> L2
    HSD --> L4
    HSD --> L5
    FET --> L6
    L1 --> SHUNT
    L2 --> SHUNT
    L3 --> SHUNT
    L4 --> SHUNT
    L5 --> FLAG
    L6 --> FLAG
    SHUNT --> ADC
    NTC --> ADC
    VS --> ADC
    FLAG --> GPIO
    ADC --> CDD
    GPIO --> CDD
    CDD --> SAFE
    SAFE -->|"limp-home enable / bypass"| CC
    SAFE -->|"limp-home lines"| HSD
    SAFE -->|"failsafe default"| MATRIX
```

**Channel ownership and priority (highest first):**

| Priority | Owner | Function | Pre-emption behaviour |
|---|---|---|---|
| 1 | CDD safe-state / DIAG shutdown | Channel disable, limp-home, HW fault reaction | Overrides every SWC; only a fault-free restart releases the channel |
| 2 | SWC-LIGHT-DIAG derating limit | Max current/duty cap per channel group | Applied as a ceiling to every request below |
| 3 | SWC-LIGHT-BEAM safety lamps | Low beam, position, brake, high beam (with inhibit), fog | Pre-empts welcome/animation within 50 ms (illustrative) |
| 4 | SWC-LIGHT-TURN | Turn indicators and hazard | Flasher gate on top of the channel setpoint; hazard pre-empts turn request |
| 5 | SWC-LIGHT-WELCOME | Welcome, goodbye, coming-home/leaving-home, animations, courtesy | Only owns channels not requested by priorities 3-4; yields on safety request |
| 6 | Diagnostic 0x2F / EOL override | Service and production lamp tests | Only allowed in standstill, supply in range, security unlocked, time-limited |

**Channel map (illustrative):**

| Channel group | Channels | Driver class | Controlled by | Feedback used by DIAG |
|---|---|---|---|---|
| Low beam | 2 strings (left/right) or 2 matrix segments | Constant-current + matrix manager | BEAM | Current, voltage, driver flag, die temperature |
| High beam | 2 strings / matrix segments | Constant-current + matrix manager | BEAM | Current, voltage, driver flag |
| DRL / position | 4 strings (front left/right DRL/position, rear position) | Constant-current or HSD PWM | BEAM | Current, open/short flag |
| Front turn | 2 strings | HSD PWM or matrix segment | TURN | Current, open/short flag |
| Rear turn | 2 strings | HSD PWM | TURN | Current, open/short flag |
| Brake / tail | 2-4 strings | HSD / constant-current | BEAM (brake channel is a BCM/CAN command) | Current, open/short flag |
| Reverse, rear fog, front fog | 2-3 strings | HSD PWM | BEAM | Current, open/short flag |
| License plate, puddle, welcome/courtesy | 2-6 small LED loads | HSD / low-current driver | WELCOME (puddle/courtesy), BEAM (license plate) | Current, open flag |

## 3. Interface Catalogue

Signal-level interfaces are defined with `IF-LIGHT-<SWC>-NNN` IDs in the SWC pages and summarised here for integration. In the **baseline body topology** the BCM is the LIN master and the lighting driver is a LIN slave ([SWC-BCM-LIGHT](../bcm/swcs/SWC-BCM-LIGHT.md)): BCM exterior lamp requests travel in `IF-BCM-LIGHT-001` (event + 20 ms periodic, illustrative; driver defaults all lamps OFF on timeout, power mode OFF or init, except hazard/position kept where required) and per-lamp feedback travels back in `IF-BCM-LIGHT-002` (on/off, open load, short, over-temperature; 100 ms, timeout 1 s, illustrative). The logical `IF-LIGHT-*` ports map to those frames as follows: `IF-LIGHT-BEAM-001/002/003`, `IF-LIGHT-TURN-001`, `IF-LIGHT-WELCOME-001/002` are carried inside `IF-BCM-LIGHT-001`; `IF-LIGHT-BEAM-006`, `IF-LIGHT-TURN-006`, `IF-LIGHT-DIAG-005` feedback flags are packed into `IF-BCM-LIGHT-002` at 100 ms; and the logical `IF-LIGHT-TURN-005` telltale request is consumed by the BCM (which drives the cluster via `IF-BCM-LIGHT-004`, per the BCM SWC) or carried as an explicit signal in the CAN FD variant. In the **CAN FD variant** (zonal/central architecture) the same logical signals are exchanged through the AUTOSAR Com/RTE stack with E2E protection for safety-relevant signals (`REQ-BODY-SYS-021`, [body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md)). In the LIN baseline each lamp ECU also participates in BCM-led LIN node discovery and auto-addressing (`REQ-BODY-EXT-031` in the [exterior lighting deep dive](../../book/02-domains/body/deep-dives/exterior-lighting.md)): after every power-on reset or lamp-node replacement it accepts its logical address from the BCM, reports missing, duplicated or wrong-position node state, and rejects unauthenticated addressing, calibration or actuator changes after production lock (`REQ-BODY-EXT-045`; implemented in [SWC-LIGHT-DIAG](swcs/SWC-LIGHT-DIAG.md)).

### 3.1 SWC-LIGHT-BEAM interfaces

| Interface ID | Signal / data type | Direction | Provider -> Consumer | Period / event | Timeout / notes |
|---|---|---|---|---|---|
| IF-LIGHT-BEAM-001 | `BcmLampModeReq` (mode enum per lamp function including brake/stop lamp, lamp validity mask, request counter) | In | BCM via Com/RTE -> BEAM | Event + 20 ms cyclic (illustrative) | 100 ms timeout (illustrative); E2E protected; LIN baseline: carried in IF-BCM-LIGHT-001 |
| IF-LIGHT-BEAM-002 | `BcmAutoLightReq` (auto light state OFF/ON, darkness flag, request source) | In | BCM via Com/RTE -> BEAM | Event + 20 ms cyclic (illustrative) | 100 ms timeout (illustrative); E2E protected; LIN baseline: carried in IF-BCM-LIGHT-001 |
| IF-LIGHT-BEAM-003 | `BcmHighBeamInhibit` (inhibit bool, reason code) | In | BCM/ADAS via Com/RTE -> BEAM | 20 ms (illustrative) | 100 ms timeout; fail-safe high beam off; LIN baseline: carried in IF-BCM-LIGHT-001 |
| IF-LIGHT-BEAM-004 | `LampChCtrl` (channel ID, enable, PWM duty/current setpoint, fade profile ID) | Out | BEAM -> CDD | 10 ms (illustrative) | Setpoint request; CDD applies arbitration and derating |
| IF-LIGHT-BEAM-005 | `LampChFeedback` (channel ID, current, voltage, driver status, fault flags) | In | CDD/ADC -> BEAM | 10 ms (illustrative) | Invalid/stale feedback -> BEAM reports DEGRADED to DIAG |
| IF-LIGHT-BEAM-006 | `LampStateReport` (applied mode per lamp, fade status, limp-home flag, channel fault summary) | Out | BEAM -> Com/BCM, DIAG | 20 ms (illustrative) | E2E protected for safety lamp states; LIN baseline: packed into IF-BCM-LIGHT-002 (100 ms, timeout 1 s) |
| IF-LIGHT-BEAM-007 | `LimpHomHw` (hardware limp-home enable/bypass, discrete) | In/Out (HW) | BCM/SBC -> LED driver stage via CDD supervisor | Asynchronous | Hardware path; reviewed as safety mechanism, not software-only |
| IF-LIGHT-BEAM-008 | `LampCfgNvM` (lamp channel map, setpoints, fade times, PWM frequency, CRC) | In | NvM -> BEAM | Startup and on coding change | CRC check; invalid -> default map + DTC |

### 3.2 SWC-LIGHT-TURN interfaces

| Interface ID | Signal / data type | Direction | Provider -> Consumer | Period / event | Timeout / notes |
|---|---|---|---|---|---|
| IF-LIGHT-TURN-001 | `BcmTurnHazardReq` (turn left/right/off, hazard on/off, request counter) | In | BCM via Com/RTE -> TURN | Event + 20 ms cyclic (illustrative) | 100 ms timeout (illustrative); E2E protected; LIN baseline: carried in IF-BCM-LIGHT-001 |
| IF-LIGHT-TURN-002 | `HazardSwitchLocal` (hazard button state) | In | LIN switch / hardwire via IoHwAb -> TURN | Event, debounce 20 ms (illustrative) | Optional; debounced; wire-open detection where feasible |
| IF-LIGHT-TURN-003 | `TurnLampChCtrl` (side, channel list, flash gate, duty) | Out | TURN -> CDD | 10 ms (illustrative) | CDD applies flasher gate and arbitration |
| IF-LIGHT-TURN-004 | `TurnLampChFeedback` (channel ID, current, open/short flag, flash count) | In | CDD/ADC -> TURN | 10 ms (illustrative) | Failure status comes from DIAG |
| IF-LIGHT-TURN-005 | `TurnTelltaleReq` (left/right telltale state, flash frequency request normal/fast, lamp-out flag) | Out | TURN -> Com/BCM/cluster | 20 ms (illustrative) | E2E protected; cluster renders telltale; LIN baseline: failure flags in IF-BCM-LIGHT-002 and BCM drives telltale via IF-BCM-LIGHT-004 |
| IF-LIGHT-TURN-006 | `TurnStateReport` (active side, hazard active, flash counter, failure flags) | Out | TURN -> DIAG, BEAM, Com | 20 ms (illustrative) | Used for diagnostics and state feedback; LIN baseline: packed into IF-BCM-LIGHT-002 |
| IF-LIGHT-TURN-007 | `LampFailureInd` (channel ID, fault class, confirmed flag) | In | DIAG -> TURN | Event + 20 ms cyclic | Debounced confirmation from DIAG |

### 3.3 SWC-LIGHT-WELCOME interfaces

| Interface ID | Signal / data type | Direction | Provider -> Consumer | Period / event | Timeout / notes |
|---|---|---|---|---|---|
| IF-LIGHT-WELCOME-001 | `BcmWelcomeTrigger` (welcome, goodbye, coming-home, leaving-home, cancel; trigger source) | In | BCM via Com/RTE -> WELCOME | Event | Idempotent; duplicate triggers ignored while sequence active; LIN baseline: carried in IF-BCM-LIGHT-001 |
| IF-LIGHT-WELCOME-002 | `BcmPowerBatteryStatus` (power mode, battery energy-saving flag, vehicle speed zero flag, supply voltage) | In | BCM via Com/RTE -> WELCOME | 100 ms (illustrative) | Missing status -> inhibit welcome sequences; LIN baseline: derived from IF-BCM-LIGHT-001 requests and BCM power mode |
| IF-LIGHT-WELCOME-003 | `WelcomeSeqCtrl` (sequence ID, step, channel brightness request, fade target, cancel flag) | Out | WELCOME -> BEAM/CDD | 20 ms (illustrative) | BEAM/CDD enforce safety priority and current budget |
| IF-LIGHT-WELCOME-004 | `WelcomeSeqStatus` (step applied, animation done, channel fault) | In | CDD/BEAM -> WELCOME | 20 ms (illustrative) | Used to advance state machine and end sequence |
| IF-LIGHT-WELCOME-005 | `InteriorCourtesyReq` (on/off, fade time, duration, zone mask) | Out | WELCOME -> Com/BCM/interior lighting | Event + 100 ms cyclic (illustrative) | Non-critical; exterior sequence continues on timeout; BCM coordinates interior lighting via IF-BCM-LIGHT-005 |
| IF-LIGHT-WELCOME-006 | `AnimTableNvM` (sequence table, durations, brightness limits, CRC) | In | NvM -> WELCOME | Startup and on coding change | CRC check; invalid -> default fade only + DTC |
| IF-LIGHT-WELCOME-007 | `SafetyLampActive` (bitmask of active safety lamp requests: low beam, position, turn, hazard, brake) | In | BEAM/TURN/DIAG -> WELCOME | 10 ms (illustrative) | Any active bit forces yield within 50 ms (illustrative) |

### 3.4 SWC-LIGHT-DIAG interfaces

| Interface ID | Signal / data type | Direction | Provider -> Consumer | Period / event | Timeout / notes |
|---|---|---|---|---|---|
| IF-LIGHT-DIAG-001 | `LampChSense` (channel ID, measured current, channel voltage, driver fault flags) | In | CDD/ADC -> DIAG | 10 ms (illustrative) | Raw values plus validity; filtered in DIAG |
| IF-LIGHT-DIAG-002 | `BoardTempMeas` (NTC board temperature, driver die temperature, validity) | In | ADC/driver -> DIAG | 20 ms (illustrative) | Plausibility range check; invalid -> derating fallback |
| IF-LIGHT-DIAG-003 | `SupplyVoltageMeas` (KL30 voltage, internal rail status, PMIC flags) | In | ADC/PMIC -> DIAG | 10 ms (illustrative) | Filtered; used for diagnostics gating and voltage class |
| IF-LIGHT-DIAG-004 | `DiagEventDem` (event ID, event status pass/fail, occurrence counter update, snapshot data) | Out | DIAG -> Dem | Event | AUTOSAR Dem debounce and operation cycle configured per event |
| IF-LIGHT-DIAG-005 | `FaultStatusBroadcast` (channel fault states, supply state, degraded mode, redundancy mismatch) | Out | DIAG -> BEAM, TURN, WELCOME, Com/BCM | 20 ms (illustrative) | E2E protected for safety-relevant flags; LIN baseline: fault flags packed into IF-BCM-LIGHT-002 |
| IF-LIGHT-DIAG-006 | `DeratingCmd` (channel group, max current factor, max duty, reason, thermal state) | Out | DIAG -> BEAM, TURN, WELCOME, CDD | 20 ms (illustrative) | Clamped in CDD; fails to 100% only if DIAG heartbeat valid |
| IF-LIGHT-DIAG-007 | `UdsDiagReqResp` (DID read/write, RID start/stop/result, IO control request, DTC clear trigger) | In/Out | Dcm -> DIAG | Event | Access control and session checks in Dcm plus DIAG preconditions |
| IF-LIGHT-DIAG-008 | `ChannelShutdownCmd` (channel mask, shutdown mode off or limp-home, reason) | Out | DIAG -> CDD | Event, <= 10 ms reaction | Highest priority; hardware-protected path where ASIL B requires |
| IF-LIGHT-DIAG-009 | `EolTestResult` (test step, channel results pass/fail, measured values, routine status) | Out | DIAG -> Dcm/NvM | Event | Stored as routine result and, if configured, as DTC |

## 4. Scheduling, Memory and OS Resources

| Task / context | Period / priority (illustrative) | Mapped functions | Budget (illustrative) |
|---|---|---|---|
| `OsTask_LampFast` | 10 ms, high priority | CDD PWM/current control, E2E check of received frames, fade/soft-start ramps, current feedback sampling, flasher gate update | WCET <= 2 ms of 10 ms |
| `OsTask_Diag` | 20 ms, medium-high priority | DIAG open/short monitors, thermal derating, supply monitor, redundancy check, fault status broadcast | WCET <= 4 ms of 20 ms |
| `OsTask_Body` | 20 ms, medium priority | BEAM/TURN/WELCOME state machines, request handling, status reporting, welcome step scheduling | WCET <= 5 ms of 20 ms |
| `OsTask_Slow` | 100 ms, low priority | NvM jobs, lifetime counters, voltage filtering, non-critical diagnostics, LED driver housekeeping | WCET <= 10 ms of 100 ms |
| CAN FD Rx ISR / Com callback | Event | Frame reception, wake-up, timeout supervision | ISR <= 50 us; deferred processing in tasks |
| LED driver fault ISR | Event (asynchronous) | Hardware fault pin (overcurrent/thermal/shutdown), emergency channel disable via CDD safe-state | ISR <= 20 us; latched until task confirmation |

- **Stack/heap:** no dynamic memory allocation; all buffers static. Stack sizing and WCET evidence per ISO 26262-6 ([ISO 26262-6:2018](https://www.iso.org/standard/68388.html), accessed 2026-12-25).
- **Memory partition (illustrative):** BEAM/TURN/CDD safe-path in ASIL B memory protection region; WELCOME/animation QM; DIAG split into ASIL B monitor part (critical channels) and QM diagnostic services. MPU enforces write protection between QM animation data and ASIL B lamp setpoints. This supports the freedom-from-interference requirement `REQ-BODY-SYS-026` in the [body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md).
- **Timing base:** hardware timer (GPT) for PWM and flash timing; flasher timebase independent of CAN FD jitter; watchdog window aligned to the 10 ms task (illustrative).

## 5. Startup and Shutdown

```mermaid
sequenceDiagram
    participant SBC as SBC / PMIC
    participant OS as AUTOSAR OS + BSW
    participant CDD as Lighting Control CDD
    participant SWC as LIGHT SWCs
    participant DEM as Dem / NvM
    SBC->>OS: KL30 stable, wake event, reset released
    OS->>OS: MCU self-test, clock and RAM/ROM test
    OS->>CDD: Init drivers, outputs off, read driver fault pins
    CDD->>CDD: Park LED drivers in known off state, verify limp-home path
    OS->>SWC: RTE start, load NvM configuration
    SWC->>DEM: NvM_ReadAll (lamp map, animation tables, DTC context)
    DEM-->>SWC: Configuration valid or fallback plus DTC
    OS->>SWC: Start cyclic tasks, enable CAN FD and LIN communication
    SWC->>SWC: Self-test (current sense offset, supply, temperature)
    SWC->>OS: ECU ready for lamp commands
    Note over SWC: RUN operation
    OS->>SWC: Sleep request and bus silence detected
    SWC->>CDD: Complete flash cycle, fade out welcome lamps, outputs off
    CDD->>SWC: Driver parked, quiescent state confirmed
    SWC->>DEM: NvM_WriteAll, store fault and lifetime data
    OS->>SBC: Prepare standby, enable wake sources
    SBC->>OS: MCU standby
```

- **Startup timing (illustrative):** MCU reset release to CDD outputs-off ready <= 20 ms; configuration load and self-test complete <= 100 ms; CAN FD communication ready <= 100 ms; first lamp command executable <= 150 ms; full current regulation available <= 250 ms. See [working-concept.md](working-concept.md) for the timing rationale and rationale against the BCM/UN R48 automatic light budget ([UN R48](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng), accessed 2026-12-25).
- **Shutdown timing (illustrative):** sleep request accepted -> complete active flash cycle (up to one flash period) -> fade welcome lamps <= 800 ms -> NvM write <= 200 ms -> outputs off and MCU standby <= 1 s after the network sleep condition. The body-domain sleep budget is defined by `REQ-BODY-SYS-002` in the [body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md).
- **Reset behaviour:** outputs are driven to their off/failsafe state by hardware during reset; after reset the SWCs require a fresh valid BCM command before energising lamps (no automatic replay of a pre-reset lamp state), except the hardware limp-home path and hazard function where configured. This aligns with the reset-behaviour expectation `REQ-BODY-SYS-007` in the [body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md).

## 6. Fault Handling Across Architecture Layers

| Fault layer | Detection | Architectural reaction | Reported through |
|---|---|---|---|
| CAN FD frame corrupt/lost | E2E check, timeout supervision in Com/BEAM/TURN | Keep last valid state for critical lamps for hold time, then fallback per BEAM state machine; turn request cleared; hazard held until the configured end condition; DTC | BEAM/TURN status, DIAG, Dem |
| LED open/short | DIAG current/voltage monitors and driver flags | Affected channel off for short; remaining lamps continue; turn continues on remaining lamps; DTC + telltale request where configured | DIAG fault broadcast, Dem, Dcm 0x19 |
| LED driver serial link loss | SPI/UART communication check, driver fault pin, heartbeat | CDD enters safe state for controlled channels; where configured uses hardware limp-home or driver failsafe defaults; DTC | DIAG, Dem, lamp status |
| Thermal overload | NTC and driver die temperature | Linear derating via DeratingCmd; thermal shutdown via ChannelShutdownCmd at threshold; hysteresis restart with retry limit | DIAG fault broadcast, Dem (shutdown), DID live data |
| Supply under/over-voltage | ADC/PMIC monitoring | Diagnostics frozen outside valid window; safety fallback available above 6.5 V (illustrative); outputs to safe state below 6.5 V or above over-voltage cutoff; recovery only after supply exceeds 9 V for 500 ms (illustrative); voltage compensation adjusts duty inside 9-16 V | DIAG supply state, Dem |
| MCU/watchdog fault | External watchdog, lockstep, WdgM | Hardware reset; outputs off/failsafe; hardware limp-home path maintains configured critical lamp state | Reset cause recorded, DTC after restart |
| NvM configuration invalid | CRC check at startup/write | Default lamp mapping and animation fallback; DTC | DIAG, Dem |
| QM animation misbehaviour | Priority arbitration, current budget limiter, timing checks | Safety lamp requests cannot be blocked; animation output clipped to current budget; sequence aborted | BEAM/CDD status |
| LIN node missing, duplicated or wrong position | BCM-led node discovery/identity comparison (`REQ-BODY-EXT-031`) | Address-dependent functions stay disabled for the affected address; mismatch reported to the BCM; unaffected nodes continue; DTC | DIAG, BCM, Dem |
| Unauthenticated re-addressing, calibration or actuator write after production lock | Production-lock check, Dcm security status (`REQ-BODY-EXT-045`) | Request rejected and logged; addressing/calibration unchanged; repeated attempts rate-limited | BCM, Dem, tester |

## 7. Open Questions

- Is the CDD safe-state/priority arbiter reviewed as an ASIL B element with its own safety requirements, or can a hardware priority path replace it for the limp-home functions?
- Which memory protection hardware (MPU regions, dual-core partitioning) is available on the selected MCU, and how does it map to the ASIL B / QM partitioning?
- Does the OEM allow a software-controlled limp-home or is a hardwired BCM-to-lamp path required for low beam/position?
- How are LED matrix animations time-synchronised with the BCM or welcome/ambient functions?
- Is a separate LIN lighting sub-bus required for smart LED drivers, and who acts as LIN master (lighting driver or BCM)?
- What are the final E2E profile and data IDs (AUTOSAR E2E) for each safety-relevant CAN FD signal?

## 8. References

All URLs accessed 2026-12-25.

| Ref | Source | URL |
|---|---|---|
| 1 | AUTOSAR Classic Platform | <https://www.autosar.org/standards/classic-platform/> |
| 2 | TI TPS92664-Q1 16-channel LED matrix manager (vendor) | <https://www.ti.com/product/TPS92664-Q1> |
| 3 | onsemi NCV7755 octal high-side driver (vendor) | <https://www.onsemi.com/pdf/datasheet/ncv7755-d.pdf> |
| 4 | TI SLVAG33 open-load detection application guide (vendor) | <https://www.ti.com/lit/pdf/SLVAG33> |
| 5 | TI TIDA034 open-load detection and limp home in BCM (vendor) | <https://www.ti.com/lit/an/tida034/tida034.pdf> |
| 6 | ISO 26262-6:2018, Product development at the software level | <https://www.iso.org/standard/68388.html> |
| 7 | UN Regulation No. 48, installation of lighting and light-signalling devices | <https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng> |
| 8 | Body requirements catalogue (repository) | [requirements-catalogue.md](../../book/02-domains/body/04-requirements/requirements-catalogue.md) |
| 9 | Body traceability overview (repository) | [traceability.md](../../book/02-domains/body/04-requirements/traceability.md) |
