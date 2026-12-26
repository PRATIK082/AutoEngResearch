# ECU-BODY-BCM: Body Control Module (BCM)

**ECU ID:** `ECU-BODY-BCM` | **Domain:** Body | **Status:** Draft, 2026-12-25  
**Sibling files:** [Architecture](architecture.md) - [Working concept](working-concept.md) - [Requirements trace](requirements-trace.md) - [ECU catalogue](../README.md)  
**SWCs:** [SWC-BCM-LIGHT](swcs/SWC-BCM-LIGHT.md) - [SWC-BCM-DOOR](swcs/SWC-BCM-DOOR.md) - [SWC-BCM-WIPER](swcs/SWC-BCM-WIPER.md) - [SWC-BCM-PWR](swcs/SWC-BCM-PWR.md) - [SWC-BCM-DIAG](swcs/SWC-BCM-DIAG.md)

<!-- Template: templates/ecu-template.md -->

## 1. Role and Scope

The Body Control Module (`ECU-BODY-BCM`) is the body feature hub of this reference architecture. It owns the body-level coordination logic for lighting, locking and access, wipers and washers, power modes, sleep/wake, and diagnostic services. It does not own the physical actuation of door latches, windows, seat motors or lamp power stages; those belong to the door module (`ECU-BODY-DDM`), seat module (`ECU-BODY-SEAT`) and lighting driver (`ECU-BODY-LIGHT`), which the BCM commands over CAN FD and LIN.

**In scope**

- **Exterior and interior lighting coordination** - automatic light control (ALC), low/high beam, position lamps, DRL, turn indicators, hazard warning, front/rear fog lamps, welcome/goodbye lighting, telltale requests, and bulb/LED failure reaction (`SWC-BCM-LIGHT`). Body examples: `REQ-BODY-EXT-011` and `SCN-BODY-EXT-012` in [exterior lighting](../../book/02-domains/body/03-functions/exterior-lighting.md); interior lighting in [interior lighting](../../book/02-domains/body/03-functions/interior-lighting.md); feature spec [specs/002-auto-light-control](../../specs/002-auto-light-control/v-model/requirements.md).
- **Central locking, remote keyless entry, keyless access, walk-away locking and alarm supervision** - authenticated lock/unlock, anti-lock-in, child-lock commands, alarm arming/disarming, door ajar monitoring (`SWC-BCM-DOOR`). Body example: `REQ-BODY-DOOR-014` with `SCN-BODY-DOOR-021` and `SCN-BODY-DOOR-022`; see [door control](../../book/02-domains/body/03-functions/door-control.md) and feature spec [specs/001-walk-away-locking](../../specs/001-walk-away-locking/spec.md).
- **Wiper and washer coordination** - stalk interpretation, rain-sensor AUTO wiping, intermittent speeds, wash-wipe cycle, park command, washer fluid warning and wiper fault supervision (`SWC-BCM-WIPER`). Body block: `REQ-BODY-WIP-001` to `REQ-BODY-WIP-010`.
- **Body power mode management** - derivation and distribution of the body power mode, deterministic sleep entry, wake handling, battery voltage monitoring, load shedding, transport mode and quiescent-current control (`SWC-BCM-PWR`). Body block: `REQ-BODY-SYS-001` to `REQ-BODY-SYS-010`, plus `REQ-BODY-SYS-020` to `REQ-BODY-SYS-023`.
- **UDS diagnostic server** - protocol and DTC handling through AUTOSAR DCM/DEM, routine control, secured diagnostic access and OTA/update coordination (`SWC-BCM-DIAG`). Body block: `REQ-BODY-SYS-012` to `REQ-BODY-SYS-015`, `REQ-BODY-SYS-029`, `REQ-BODY-SYS-030`.

**Out of scope**

- Direct lamp PWM/LED drive, door/window motor drive and seat motor drive (owned by `ECU-BODY-LIGHT`, `ECU-BODY-DDM`, `ECU-BODY-SEAT`).
- Powertrain torque arbitration, charging control and vehicle-level READY/crank arbitration (owned by `ECU-PTW-VCU`).
- DoIP/CAN routing, Ethernet backbone switching and central gateway functions (owned by `ECU-ZONE-ZCU` and the central compute/gateway).
- HMI rendering of telltales and warnings (owned by `ECU-IVI-CDC`; the BCM requests and arbitrates body telltales, and keeps fail-safe hardwired telltale outputs where fitted).
- Immobilizer cryptography and engine-start authorization enforcement (the access function supplies a permissive result; the immobilizer/VCU enforces it).

The BCM is a **mixed-criticality ECU**: most convenience features are QM, while selected lighting, door, window-adjacent and power functions carry ASIL A/B (illustrative allocation, subject to HARA per `REQ-BODY-SYS-024`). The architecture therefore requires partitioning and freedom-from-interference measures (`REQ-BODY-SYS-026`).

## 2. Variants and Hardware Baseline

| Variant (illustrative) | Microcontroller / SoC | Memory (illustrative) | Safety | Typical Use |
|---|---|---|---|---|
| BCM-BASE | Infineon AURIX TC3xx class, dual-core lockstep (for example TC36x/TC37x class) | 4 MB flash, 512 KB SRAM, external EEPROM/emulated EEPROM for coding and DTC storage | ASIL B capable; QM and ASIL B software partitioned | Body control with 1x CAN FD, 4x LIN master channels, hardwired switches |
| BCM-ZONAL | Infineon AURIX TC3xx class higher-tier lockstep MCU (for example TC38x/TC39x class) | 8 MB flash, 1 MB SRAM or more, external NVM | ASIL B capable, higher throughput for partial networking and zone aggregation | Body controller with 2x CAN FD, 8x LIN master channels, optional automotive Ethernet to a zone controller |

**Common hardware baseline (illustrative).**

- **MCU class:** dual-core lockstep 32-bit automotive MCU of the Infineon AURIX TC3xx class ([Infineon AURIX TC3xx](https://www.infineon.com/products/microcontroller/32-bit-tricore/aurix-tc3xx), accessed 2026-12-25). The exact part number, core count and memory size are sourcing decisions and are not asserted here.
- **Power supply:** permanent KL30 from the battery through fuse and reverse-polarity/load-dump protection; KL15/ignition state is a logical input (hardwired or network signal); KL31 ground return. See [power modes](../../book/01-vehicle-ee-architecture/power-modes.md) for terminal conventions.
- **System basis chip (SBC):** integrates voltage regulators, watchdog, wake inputs and low-power modes, and keeps wake-capable circuits (RKE receiver, CAN partial-networking transceiver, LIN transceiver wake) alive while the MCU is in sleep.
- **Transceivers:** CAN FD transceiver(s) with low-power/selective-wake capability (ISO 11898-2:2026, [ISO](https://www.iso.org/standard/90697.html), accessed 2026-12-25); LIN master transceivers per LIN 2.x / ISO 17987 ([LIN standards](https://lin-cia.org/standards), accessed 2026-12-25).
- **I/O:** hardwired inputs for light switch, turn/hazard stalk, wiper stalk, washer switch, ignition/KL15, door handle wake, washer level and (where not on LIN) lock switches; low-side/high-side outputs for washer pumps, fail-safe telltale outputs and relay drivers; ADC channels for KL30 voltage and board temperature.
- **Memory:** internal flash for code and calibration, internal SRAM for runtime data, external or emulated EEPROM for variant coding, DTC snapshots and key counters (protected by checksum, `REQ-BODY-SYS-029`).

## 3. Inputs, Outputs, and Network Interfaces

| Interface | Type | Signals / Services | Counterpart | Notes |
|---|---|---|---|---|
| Body/zone bus | CAN FD (ISO 11898-1:2024 / -2:2026) | Body power mode, lock/unlock commands, door status, telltale requests, seat request/status, diagnostic request/response | Zone controller, door modules, seat module, cockpit DC, VCU | `IF-BCM-PWR-001`, `IF-BCM-DOOR-001/002`, `IF-BCM-LIGHT-004`, `IF-BCM-DIAG-001` |
| LIN sub-bus (master) | LIN 2.x / ISO 17987 | Exterior lighting commands and lamp status, rain/light sensor data, wiper motor command and feedback, LIN slave diagnostics | Lighting driver, rain/light sensor (RLS), wiper motor control ECU | BCM is the only LIN master; schedule and sleep/wake handled by `SWC-BCM-PWR`; frames `IF-BCM-LIGHT-001/003`, `IF-BCM-WIPER-001/002/003` |
| Vehicle status | CAN FD | Vehicle speed, charging/READY state, crash signal, ambient temperature, power mode request | VCU, ESP, restraint controller, gateway | `IF-BCM-PWR-002`, `IF-BCM-WIPER-004`; monitored for timeout and plausibility (`REQ-BODY-SYS-020`) |
| Keyless/RKE path | LIN or CAN FD from RF receiver; hardwired wake | RKE lock/unlock/panic commands, key fob zone presence (interior/exterior), door handle wake | RF/keyless receiver, keyless antennas, immobilizer ECU | `IF-BCM-DOOR-003/004`; authenticated and freshness-checked (`REQ-BODY-SYS-017`) |
| Switches (hardwired) | Digital / analog inputs | Light switch, turn/hazard stalk, wiper stalk, washer switch, central lock switch, hazard switch, washer level switch, hood/boot ajar switches | Driver controls, switch panels, sensors | Debounced in `IoHwAb`/SWC; wake-capable inputs routed to SBC |
| Power and wake | Hardwired (SBC) | KL30 supply sense, KL15/ignition, wake inputs (door handle, RKE, charging, timer), SBC mode control | Battery, ignition/start button, charger, SBC | `IF-BCM-PWR-003/006`; ADC voltage monitoring 10 ms (illustrative) |
| Actuator outputs | Hardwired PWM/HSD | Front/rear/headlamp washer pump drive, fail-safe telltale outputs, optional relay drivers | Washer pumps, telltale lamps, relays | `IF-BCM-WIPER-006`; outputs current-limited and diagnosed |
| Diagnostic tester | UDS over CAN FD via gateway (DoIP-to-CAN routing not owned by BCM) | ISO 14229-1:2026 services over ISO-TP (ISO 15765-2:2024, DoCAN per [ISO 14229-2:2021](https://www.iso.org/standard/77322.html)); UDSonLIN to LIN slaves (ISO 14229-7) | Diagnostic tester via zone controller/gateway | `IF-BCM-DIAG-001/004`; DoIP/Ethernet routing owned by zone controller/central gateway |

Full signal-level definitions are in the SWC pages and the [architecture interface table](architecture.md#3-interface-summary).

## 4. Software Architecture Overview

- **Runtime:** Classic AUTOSAR on the lockstep MCU ([AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/), accessed 2026-12-25): BSW (Com, PduR, CanIf, CanTp, LinIf, LinTp, Dcm, Dem, FiM, NvM, CanNm, ComM, EcuM, WdgM, IoHwAb) below the RTE, with five application SWCs above it.
- **Application SWCs:**
  - [`SWC-BCM-LIGHT`](swcs/SWC-BCM-LIGHT.md) - lighting coordination, automatic light control, indicators, telltales.
  - [`SWC-BCM-DOOR`](swcs/SWC-BCM-DOOR.md) - locking, RKE, keyless, walk-away locking, alarm, door ajar.
  - [`SWC-BCM-WIPER`](swcs/SWC-BCM-WIPER.md) - wiper/washer coordination, RLS input, park and fault handling.
  - [`SWC-BCM-PWR`](swcs/SWC-BCM-PWR.md) - power mode, sleep/wake, voltage monitoring, load shedding, transport mode.
  - [`SWC-BCM-DIAG`](swcs/SWC-BCM-DIAG.md) - UDS server via DCM, DTC handling via DEM, routines, update coordination.
- **Scheduling (illustrative):** 10 ms fast task (CAN FD/IO, power-mode transitions), 20 ms body task (lighting, door, wiper state machines), 50 ms communication/application task, 100 ms slow task (voltage filtering, diagnostics bookkeeping); DCM/LIN scheduling and interrupt-driven CAN/LIN handling run in the BSW. See [architecture.md](architecture.md#4-scheduling-and-resource-allocation) for periods, priorities and WCET budgets.
- **Cross-SWC interaction:** SWCs communicate through the RTE (sender/receiver ports) or a thin BCM-internal coordination interface; they never call each other's runnables directly. `SWC-BCM-PWR` owns the power-mode state and publishes it to all other SWCs.

```mermaid
flowchart LR
    subgraph ECU["ECU-BODY-BCM - Classic AUTOSAR"]
        subgraph APP["Application SWCs"]
            LIGHT["SWC-BCM-LIGHT"]
            DOOR["SWC-BCM-DOOR"]
            WIPER["SWC-BCM-WIPER"]
            PWR["SWC-BCM-PWR"]
            DIAG["SWC-BCM-DIAG"]
        end
        RTE["RTE"]
        subgraph BSW["BSW services"]
            COM["Com / PduR / CanIf / LinIf"]
            DIA["Dcm / Dem / FiM"]
            MODE["CanNm / ComM / EcuM / WdgM / NvM"]
            IO["IoHwAb / Adc / Dio / Pwm"]
        end
        subgraph HW["MCU and board"]
            MCU["Dual-core lockstep MCU<br/>AURIX TC3xx class"]
            SBC["SBC and transceivers<br/>CAN FD, LIN, wake inputs"]
        end
    end
    APP --> RTE
    RTE --> BSW
    BSW --> HW
    CANBUS["CAN FD body bus"] <--> COM
    LINBUS["LIN master sub-bus"] <--> COM
    SWITCHES["Switches and sensors"] --> IO
    PWR --> SBC
```

### Auto Light Activation Sequence

The sequence below is the BCM-level view of `SCN-BODY-EXT-012` and `REQ-BODY-EXT-011`: the light switch is in AUTO and the rain/light sensor reports darkness. Further detail, including the sensor-failure fallback, is in [SWC-BCM-LIGHT](swcs/SWC-BCM-LIGHT.md), [working-concept.md](working-concept.md), the body [exterior lighting](../../book/02-domains/body/03-functions/exterior-lighting.md) page and the feature spec [specs/002-auto-light-control](../../specs/002-auto-light-control/v-model/requirements.md).

```mermaid
sequenceDiagram
    participant RLS as Rain/light sensor - LIN
    participant LIGHT as SWC-BCM-LIGHT
    participant PWR as SWC-BCM-PWR
    participant DRV as Lighting driver - LIN
    participant CDC as Cockpit DC / cluster
    PWR->>LIGHT: Body power mode RUN or READY
    LIGHT->>LIGHT: Debounce light switch in AUTO
    RLS->>LIGHT: IF-BCM-LIGHT-003 ambient lux below dark threshold
    LIGHT->>LIGHT: Validate sensor status and debounce samples
    LIGHT->>DRV: IF-BCM-LIGHT-001 low beam request over LIN
    DRV-->>LIGHT: IF-BCM-LIGHT-002 lamp status on
    LIGHT->>CDC: IF-BCM-LIGHT-004 low beam telltale on
    Note over RLS,CDC: Request to lighting driver within 300 ms of debounced darkness - illustrative target
```

## 5. Power Modes, Startup, and Shutdown

The BCM runs on permanent KL30 and is therefore always wake-capable. Its power behaviour is owned by [SWC-BCM-PWR](swcs/SWC-BCM-PWR.md); the state machine and current budget are in [working-concept.md](working-concept.md).

| BCM state (illustrative) | MCU | Transceivers / SBC | Typical current (illustrative) | Entry condition |
|---|---|---|---|---|
| OFF | Unpowered | Unpowered | 0 mA | Battery disconnected, transport isolation or crash cut-off |
| SLEEP | Stopped or deep-sleep with RAM retention | CAN FD selective wake, LIN wake, RKE receiver, wake inputs active | <= 100 uA at 12 V and 23 degC per body budget (`REQ-BODY-SYS-005`, illustrative) | No local wake source and CAN NM in NO_COMMUNICATION for 5 s (`REQ-BODY-SYS-002`, illustrative) |
| WAKE | Booting / restoring | Fully enabled | 80 to 200 mA during boot (illustrative) | Valid local wake, CAN wake frame or LIN wake |
| RUN / ACC / CRANK | Running | Fully enabled | 150 to 350 mA (illustrative) | Vehicle power mode RUN, ACC or CRANK from `SWC-BCM-PWR` |
| AFTER_RUN / SHUTDOWN | Running shutdown tasks | Partially enabled | 50 to 150 mA (illustrative) | Power mode released; NVM write, LIN go-to-sleep and relay release complete |

- **Wake sources:** door handle switch, RKE receiver, ignition/KL15, CAN FD wake-up or selective wake frame, LIN wake, charging plug, RTC timer. Each wake source is debounced at the SBC/transceiver before the MCU is released from reset.
- **Boot time target:** ready to accept and execute network commands within 100 ms (illustrative) of a valid wake event (`REQ-BODY-SYS-003`). See [working-concept.md](working-concept.md#4-startup-and-shutdown-timing) for the phase breakdown.
- **Shutdown sequence:** receive power-mode release, hand control to the shutdown state, park/stop wiper and lamp requests, save DTC snapshots/coding to NVM, send LIN go-to-sleep to slaves, release the CAN network through CanNm/ComM, then command the SBC to enter its lowest-power state. Unintended actuation on shutdown or reset is inhibited (`REQ-BODY-SYS-007`, `REQ-BODY-SYS-027`).
- **Quiescent current:** the BCM budget is <= 100 uA at 12 V and 23 degC (illustrative allocation in `REQ-BODY-SYS-005`); the SBC, RKE receiver and bus transceiver quiescent currents must be budgeted within that allocation (see [working-concept.md](working-concept.md#2-power-supply-architecture-and-power-budget)).

## 6. Safety and Security

**Functional safety (ISO 26262, [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html), accessed 2026-12-25).**

- **ASIL context:** the BCM hosts QM functions (comfort lighting, welcome, washer convenience, transport mode) together with safety-related functions allocated up to ASIL B (illustrative: turn indicator/hazard availability, lamp-failure telltale, crash unlock, child lock, wiper safe state, door/lighting bus supervision). The allocation is provisional until the body HARA (`REQ-BODY-SYS-024`) confirms it.
- **Safe states:** lamps default OFF except hazard/position where required; door lock commands are not retried indefinitely and unintended unlock is inhibited; wiper outputs are de-energised on stall or loss of position plausibility; washer pumps are current-limited and cut on overcurrent. Fault reaction target is within 100 ms (illustrative) per `REQ-BODY-SYS-027`.
- **Freedom from interference:** QM and ASIL-tagged SWCs share the MCU; partitioning uses MPU memory regions, OS timing protection, separate watchdog supervision windows for safety functions, and E2E protection on safety-relevant bus signals (`REQ-BODY-SYS-021`, `REQ-BODY-SYS-026`).
- **Monitoring:** dual-core lockstep, SBC window watchdog and BSW WdgM supervision ([AUTOSAR WdgM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf), accessed 2026-12-25), supply voltage monitoring, RAM/ROM integrity checks at startup, and plausibility checks on sensor and feedback inputs.
- **E2E and timeouts:** CAN FD frames carrying safety-relevant signals (door latch/ajar, lock commands, lamp status where ASIL-tagged) use an AUTOSAR E2E profile with CRC, alive counter and data ID ([AUTOSAR E2E Protocol R22-11](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf), accessed 2026-12-25); signals are monitored for timeout and invalid values (`REQ-BODY-SYS-020`).

**Cybersecurity (ISO/SAE 21434:2021, [ISO](https://www.iso.org/standard/70918.html), UNECE R155, [UNECE](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security), accessed 2026-12-25).**

- **Attack surface:** RKE/keyless RF path, diagnostic CAN FD path (via gateway), OTA path (via zone controller), LIN slaves that influence lamps or wipers, and the coding/NVM data.
- **Controls:** secure boot with hardware-protected keys and debug protection (`REQ-BODY-SYS-018`); authentication and freshness verification of RKE, keyless and remote lock/unlock commands with replay protection (`REQ-BODY-SYS-017`); key lifecycle and revocation support (`REQ-BODY-SYS-019`); SecurityAccess (0x27) or Authentication (0x29) before diagnostic writes, coding or actuator routines (`REQ-BODY-SYS-014`); diagnostic actuator control rejected while vehicle speed is above standstill; rate limiting and event logging for failed authentication and diagnostic attempts; checksum-protected coding with safe default fallback (`REQ-BODY-SYS-029`).
- **TARA and CSMS:** the BCM is in scope of the body cybersecurity TARA (`REQ-BODY-SYS-016`) and the OEM CSMS under UNECE R155; the exact CAL allocation and incident-response path are OEM-specific and remain open.

## 7. Diagnostics and Update

Diagnostic behaviour is owned by [SWC-BCM-DIAG](swcs/SWC-BCM-DIAG.md) using AUTOSAR DCM and DEM ([AUTOSAR DCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), [AUTOSAR DEM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf), accessed 2026-12-25).

| UDS service (ISO 14229-1:2026) | BCM use |
|---|---|
| 0x10 DiagnosticSessionControl | Default, extended and programming session handling; session keep-alive keeps the BCM awake while a tester session is active |
| 0x11 ECUReset | Hard and soft reset; reset reason recorded |
| 0x14 ClearDiagnosticInformation | Clear DTCs after authentication where required |
| 0x19 ReadDTCInformation | Read DTC status, snapshot/freeze-frame and extended data for body faults |
| 0x22 / 0x2E Read/WriteDataByIdentifier | Read version, voltage, lamp/door/wiper status; write variant coding only in an authenticated session |
| 0x27 SecurityAccess / 0x29 Authentication | Unlock protected diagnostics, routines, coding and actuator tests |
| 0x2F InputOutputControlByIdentifier | Secured actuator override (lamps, washer pump, lock commands) with standstill and voltage conditions |
| 0x31 RoutineControl | Lamp test, wiper service routine, LIN slave check, self-test; results report through the DCM |
| 0x34-0x37 TransferData family | Used through the zone controller/UCM update path where the BCM is flashed directly; software update coordination is owned by `SWC-BCM-DIAG` with the zone controller/UCM |
| 0x3E TesterPresent | Session keep-alive; session timeouts follow `REQ-BODY-SYS-015` |
| 0x85 ControlDTCSetting | DTC setting on/off during service and update |

- **Timing:** P2Server = 50 ms where the response is immediately available, otherwise P2*Server = 5000 ms with response pending (0x78), per `REQ-BODY-SYS-015` and ISO 14229-2:2021 ([ISO](https://www.iso.org/standard/77322.html), accessed 2026-12-25). S3 timeout behaviour is in [SWC-BCM-DIAG](swcs/SWC-BCM-DIAG.md).
- **DTC classes:** lighting (open/short, sensor invalid), access (lock feedback mismatch, RF authentication failure, alarm trigger), wiper (stall, park position loss, RLS timeout, fluid level), power (undervoltage/overvoltage, wake/sleep anomaly, quiescent current), communication (CAN bus-off, missing frame, E2E failure, LIN slave timeout) and internal (watchdog, NVM, voltage reference). Each stored DTC carries snapshot data (vehicle speed, battery voltage, power mode, odometer where available) per `REQ-BODY-SYS-013`.
- **Update path:** OTA/workshop update is coordinated with the zone controller / update and configuration manager (UCM). Updates are accepted only in a safe standstill state with sufficient supply voltage, packages are authenticated before activation, outputs remain in safe state, and rollback is supported (`REQ-BODY-SYS-030`; UNECE R156, [UNECE](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update), accessed 2026-12-25; ISO 24089, [ISO](https://www.iso.org/standard/77796.html), accessed 2026-12-25). The A/B swap or bootloader mechanism is an OEM/Tier-1 decision (open question).

## 8. SWC Inventory and Traceability

| SWC | Responsibility | Key Requirements | Linked Body Requirements |
|---|---|---|---|
| [SWC-BCM-LIGHT](swcs/SWC-BCM-LIGHT.md) | Exterior/interior lighting coordination, auto light control, telltales, welcome/goodbye, fog, hazard and turn indicators, lamp failure reaction | `REQ-BCM-LIGHT-001` to `REQ-BCM-LIGHT-009` | `REQ-BODY-EXT-011`, `-012`, `-014`, `-016`, `-017`, `-021`, `-022`, `-023`, `-024`, `-025`, `-027`, `-030`; `REQ-BODY-INT-001`, `-007`, `-010`; `REQ-BODY-SYS-020`, `-021`, `-028`; scenes `SCN-BODY-EXT-012`, `SCN-BODY-SYS-028` |
| [SWC-BCM-DOOR](swcs/SWC-BCM-DOOR.md) | Central locking, RKE, keyless permissive unlock, walk-away locking, child lock, alarm, door ajar monitoring, door module commands | `REQ-BCM-DOOR-001` to `REQ-BCM-DOOR-009` | `REQ-BODY-DOOR-001`, `-002`, `-003`, `-007`, `-009`, `-010`, `-014`; `REQ-BODY-SYS-016`, `-017`, `-019`, `-020`, `-021`, `-027`, `-028`; scenes `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022`, `SCN-BODY-SYS-017`, `SCN-BODY-SYS-027` |
| [SWC-BCM-WIPER](swcs/SWC-BCM-WIPER.md) | Wiper/washer control, rain-sensor AUTO wiping, intermittent speeds, park position, washer fluid, stall and fault detection | `REQ-BCM-WIPER-001` to `REQ-BCM-WIPER-010` | `REQ-BODY-WIP-001` to `REQ-BODY-WIP-010`, `REQ-BODY-SYS-020`, `REQ-BODY-SYS-027`; scenes `SCN-BODY-WIP-001` to `SCN-BODY-WIP-005` |
| [SWC-BCM-PWR](swcs/SWC-BCM-PWR.md) | Body power mode (OFF/ACC/RUN/CRANK/SLEEP/WAKE), sleep/wake, battery voltage monitoring, load shedding, transport mode, quiescent current control | `REQ-BCM-PWR-001` to `REQ-BCM-PWR-010` | `REQ-BODY-SYS-001` to `REQ-BODY-SYS-008`, `REQ-BODY-SYS-010`, `REQ-BODY-SYS-014`, `REQ-BODY-SYS-023`, `REQ-BODY-SYS-029`; scenes `SCN-BODY-SYS-001` to `SCN-BODY-SYS-005`, `SCN-BODY-SYS-007`, `SCN-BODY-SYS-008`, `SCN-BODY-SYS-023`, `SCN-BODY-SYS-029` |
| [SWC-BCM-DIAG](swcs/SWC-BCM-DIAG.md) | UDS server via DCM, DTC handling via DEM, snapshots, routine control, secure diagnostic access, update coordination | `REQ-BCM-DIAG-001` to `REQ-BCM-DIAG-009` | `REQ-BODY-SYS-012` to `REQ-BODY-SYS-015`, `REQ-BODY-SYS-020`, `REQ-BODY-SYS-022`, `REQ-BODY-SYS-029`, `REQ-BODY-SYS-030`; scenes `SCN-BODY-SYS-012` to `SCN-BODY-SYS-015`, `SCN-BODY-SYS-030` |

The full SWC requirement -> body requirement -> scenario -> test matrix is in [requirements-trace.md](requirements-trace.md). Every requirement and scenario ID used above is defined once in the SWC pages; the body IDs are defined by the body domain pages ([requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md)).

## 9. Open Questions

1. **Exact MCU part and memory split** - which AURIX TC3xx tier, how much flash/SRAM, and whether an external SBC or discrete regulators are used (cost vs. quiescent current vs. ASIL B diagnostics).
2. **Quiescent-current allocation** - the body budget of 100 uA per ECU at 12 V and 23 degC (`REQ-BODY-SYS-005`, illustrative) is tight for a BCM with an always-on RKE receiver and CAN FD partial-networking transceiver. Confirm whether the RKE receiver is integrated in the BCM or in a separate keyless ECU sharing the budget.
3. **Lighting driver topology** - baseline assumes LIN slaves under the BCM; a zonal architecture may drive lamps from zone controllers over CAN FD or local smart drivers. Confirm the target topology per vehicle platform.
4. **HARA confirmation** - ASIL tags in the SWC pages marked "(illustrative)" must be confirmed or re-allocated by the body HARA (`REQ-BODY-SYS-024`); in particular turn/hazard, lamp-failure telltale, crash unlock, child lock and wiper safe state.
5. **Walk-away locking timing** - the 2 s lock delay in `REQ-BODY-DOOR-014` is the canonical illustrative value; confirm against key-fob localization performance and OEM requirements.
6. **Interface details** - exact CAN FD frame IDs, cycle times, E2E profile/data IDs and LIN frame schedules are placeholders (`illustrative`) until the OEM communication matrix is available.
7. **Update mechanism** - direct BCM flashing via a bootloader versus update relayed by zone controller/UCM, A/B partitions and rollback storage budget.
8. **Cybersecurity CAL** - target Cybersecurity Assurance Level per ISO/SAE 21434 and the resulting strength of Secure Onboard Communication (SecOC) or E2E/authentication on the RKE path.
9. **DoIP path** - the BCM is diagnosed through the zone controller/gateway over CAN FD; confirm whether the BCM ever exposes an Ethernet/DoIP endpoint in a zonal architecture.

## 10. References and Reality Cross-Check

### References

- [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) (accessed 2026-12-25).
- [AUTOSAR Layered Software Architecture, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) (accessed 2026-12-25).
- [AUTOSAR SWS ECU State Manager, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_ECUStateManager.pdf) (accessed 2026-12-25).
- [AUTOSAR SWS Watchdog Manager, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf) (accessed 2026-12-25).
- [AUTOSAR SWS Diagnostic Communication Manager, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) (accessed 2026-12-25).
- [AUTOSAR SWS Diagnostic Event Manager, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) (accessed 2026-12-25).
- [AUTOSAR SWS CAN Network Management, R20-11](https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_CANNetworkManagement.pdf) (accessed 2026-12-25).
- [AUTOSAR E2E Protocol, R22-11](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf) (accessed 2026-12-25).
- [AUTOSAR SWS NVRAM Manager, R23-11](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_NVRAMManager.pdf) (accessed 2026-12-25).
- [Infineon AURIX TC3xx product family](https://www.infineon.com/products/microcontroller/32-bit-tricore/aurix-tc3xx) (accessed 2026-12-25).
- [ISO 11898-1:2024](https://www.iso.org/standard/86384.html) and [ISO 11898-2:2026](https://www.iso.org/standard/90697.html) (accessed 2026-12-25).
- [LIN Consortium standards](https://lin-cia.org/standards) (accessed 2026-12-25).
- [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [ISO 14229-2:2021](https://www.iso.org/standard/77322.html) (accessed 2026-12-25).
- [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) (accessed 2026-12-25).
- [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [ISO 24089:2023](https://www.iso.org/standard/77796.html) (accessed 2026-12-25).
- [UNECE Regulation No. 155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security), [UNECE Regulation No. 156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update), [UNECE Regulation No. 48 Rev. 13](https://unece.org/sites/default/files/2025-04/R048r13e_0.pdf) (accessed 2026-12-25).
- [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) (accessed 2026-12-25).
- Repository pages: [body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md), [power modes](../../book/01-vehicle-ee-architecture/power-modes.md), [domain vs zonal](../../book/01-vehicle-ee-architecture/domain-vs-zonal.md), [UDS services](../../book/03-platform/diagnostics/uds-services.md), [DTC and DEM](../../book/03-platform/diagnostics/dtc-and-dem.md), [wiper and washer](../../book/02-domains/body/03-functions/wiper-and-washer.md).

### Reality cross-check

| Claim | Reality / source | Notes |
|---|---|---|
| Body control modules are commonly built on Classic AUTOSAR with CAN FD and LIN | AUTOSAR Classic Platform provides the layered BSW/RTE/SWC architecture ([AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/), accessed 2026-12-25); body ECUs run on CAN FD (ISO 11898-2:2026) and LIN master sub-buses (LIN 2.x / ISO 17987 via [LIN standards](https://lin-cia.org/standards), accessed 2026-12-25) | The exact network topology and LIN channel count are illustrative |
| Lockstep dual-core MCUs are a realistic BCM host for ASIL B functions | Infineon lists AURIX TC3xx as a safety-oriented automotive MCU family with lockstep cores ([Infineon AURIX TC3xx](https://www.infineon.com/products/microcontroller/32-bit-tricore/aurix-tc3xx), accessed 2026-12-25) | ASIL B-capable hardware does not by itself make a function ASIL B; allocation follows the HARA |
| UDS diagnostics on a body ECU use DCM and DEM with ISO-TP over CAN | ISO 14229-1/2 define UDS sessions, services and timing; AUTOSAR DCM and DEM implement them in Classic AUTOSAR ([ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [AUTOSAR DCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), [AUTOSAR DEM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf), accessed 2026-12-25) | P2/P2* values used in this page follow `REQ-BODY-SYS-015`; ISO 14229-2 gives default server timing values that OEMs may tighten |
| A parked BCM has to keep wake logic alive while drawing very little current | Wake-capable SBC/transceiver architectures keep only wake circuits powered in sleep ([power modes](../../book/01-vehicle-ee-architecture/power-modes.md) and sources cited there, accessed 2026-12-25); the CAN partial-networking example in ISO 11898-2 shows transceiver quiescent currents in the hundreds of microamps ([ISO 11898-2:2026](https://www.iso.org/standard/90697.html), accessed 2026-12-25) | The 100 uA BCM sleep budget is an illustrative domain allocation (`REQ-BODY-SYS-005`), not a measured figure; it is flagged as an open question |
| Body software must address cybersecurity across RF, diagnostics and update paths | UNECE R155 and ISO/SAE 21434 require a CSMS and engineering process for these interfaces; UNECE R156 and ISO 24089 cover software updates ([ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security), [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update), accessed 2026-12-25) | The TARA, CAL and SecOC choices are left open until an OEM-specific threat model exists |
