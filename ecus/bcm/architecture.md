# Body Control Module Architecture (ECU-BODY-BCM)

**ECU ID:** `ECU-BODY-BCM` | **Status:** Draft, 2026-12-25  
**Related:** [BCM README](README.md) - [Working concept](working-concept.md) - [Requirements trace](requirements-trace.md) - [ECU catalogue](../README.md)

This page is the software and communication architecture view of the BCM. It complements the [ECU README](README.md) (role, variants, I/O, safety/security) and the [working concept](working-concept.md) (power budget, timing, featured behaviour). Section 1 shows the layered architecture from the ECU boundary down to the bus links to the door, lighting and seat modules; section 6 shows the automatic light activation sequence.

## 1. Architectural Overview

The BCM is a Classic AUTOSAR ECU ([AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/), accessed 2026-12-25). Application SWCs sit above the RTE and communicate only through RTE ports (sender/receiver interfaces) or the BSW. The BSW isolates the application from the MCU, the SBC and the bus transceivers. CAN FD carries body/zone communication; the BCM is the LIN master for the lighting driver, the rain/light sensor (RLS) and the wiper motor control ECU in the baseline topology.

```mermaid
flowchart LR
    subgraph ECU["ECU-BODY-BCM"]
        subgraph HW["Hardware layer"]
            MCU["Lockstep MCU<br/>AURIX TC3xx class"]
            SBC["SBC + CAN FD / LIN transceivers"]
            IOHW["I/O: switches, pumps, telltales, ADC"]
        end
        subgraph BSWL["BSW layer - Classic AUTOSAR"]
            MCAL["MCAL: Can, Lin, Adc, Dio, Pwm, Wdg, Fls"]
            ECUSVC["Services: Com, PduR, CanTp, LinIf, Dcm, Dem, NvM, CanNm, ComM, EcuM, WdgM"]
            IOABS["IoHwAb"]
        end
        RTE["RTE"]
        subgraph SWCL["Application layer - SWCs"]
            LIGHT["SWC-BCM-LIGHT"]
            DOOR["SWC-BCM-DOOR"]
            WIPER["SWC-BCM-WIPER"]
            PWR["SWC-BCM-PWR"]
            DIAG["SWC-BCM-DIAG"]
        end
        HW --> BSWL
        BSWL --> RTE
        RTE --> SWCL
        SWCL --> RTE
        RTE --> IOABS
    end
    CANBUS["CAN FD body/zone bus"]
    LINBUS["LIN master sub-bus"]
    ECUSVC <-->|"CAN FD - ISO 11898-2:2026"| CANBUS
    ECUSVC <-->|"LIN 2.x / ISO 17987"| LINBUS
    DDM["ECU-BODY-DDM<br/>Door Module"] <-->|"CAN FD"| CANBUS
    SEAT["ECU-BODY-SEAT<br/>Seat Module"] <-->|"CAN FD"| CANBUS
    ZCU["ECU-ZONE-ZCU<br/>Zone Controller"] <-->|"CAN FD"| CANBUS
    LIGHTDRV["ECU-BODY-LIGHT<br/>Lighting Driver"] <-->|"LIN"| LINBUS
    RLS["Rain/light sensor"] <-->|"LIN"| LINBUS
    WIPERECU["Wiper motor control ECU"] <-->|"LIN"| LINBUS
```

**Architectural rules.**

1. **Single owner per concern.** `SWC-BCM-PWR` owns the body power mode; `SWC-BCM-LIGHT` owns lighting arbitration; `SWC-BCM-DOOR` owns access and locking supervision; `SWC-BCM-WIPER` owns wiper/washer coordination; `SWC-BCM-DIAG` owns diagnostic services. SWCs request services through RTE ports rather than calling each other.
2. **Hardware abstraction.** Application SWCs never touch MCU registers. Switch inputs, lamp requests, pump outputs and ADC values pass through `IoHwAb` and the MCAL; bus frames pass through `Com`/`PduR`/`CanIf`/`LinIf`.
3. **Local actuation stays local.** The BCM sends requests to the door, seat and lighting modules. Those modules own motor/LED drive, current sensing, local safe-state reaction and their own DTCs; they report status and failure back to the BCM.
4. **Mixed-criticality separation.** QM and ASIL-tagged software are partitioned by MPU regions and OS timing protection (`REQ-BODY-SYS-026`). Safety-relevant signals crossing the RTE or the bus are validity-checked and, on CAN FD, E2E-protected (`REQ-BODY-SYS-021`).
5. **Diagnostics are first class.** Application fault monitors report to DEM through RTE; DCM handles UDS transport; `SWC-BCM-DIAG` coordinates routines, security checks and update handshakes.

## 2. SWC Inventory and Interactions

| SWC | Primary inputs | Primary outputs | Main collaborators | Detailed page |
|---|---|---|---|---|
| `SWC-BCM-LIGHT` | Light/turn/fog/hazard switches, RLS ambient light, vehicle power mode, lamp feedback, vehicle speed, crash signal | Lighting requests to lighting driver (LIN) and interior lighting (CAN FD), telltale requests, lamp failure events | `SWC-BCM-PWR` (power mode), `SWC-BCM-DIAG` (routines, DTCs), lighting driver, cockpit DC, zone controller | [SWC-BCM-LIGHT.md](swcs/SWC-BCM-LIGHT.md) |
| `SWC-BCM-DOOR` | RKE commands, key-zone presence, door latch/ajar/lock status, interior lock switch, door handle wake, crash signal, vehicle speed | Lock/unlock/alarm/child-lock commands to door modules, permissive unlock/start result, door ajar and alarm status, lock feedback request | `SWC-BCM-LIGHT` (lock feedback flash), `SWC-BCM-PWR` (wake/power), `SWC-BCM-DIAG`, door modules, VCU/immobilizer, cockpit DC | [SWC-BCM-DOOR.md](swcs/SWC-BCM-DOOR.md) |
| `SWC-BCM-WIPER` | Wiper/washer stalk, RLS rain data, wiper feedback, vehicle speed, washer level, headlamp-on status, power mode | Wiper mode command (LIN), wash-wipe coordination, washer pump and headlamp washer outputs, low fluid warning, fault events | `SWC-BCM-PWR`, `SWC-BCM-LIGHT` (headlamp-on), `SWC-BCM-DIAG`, wiper motor control ECU, RLS, cockpit DC | [SWC-BCM-WIPER.md](swcs/SWC-BCM-WIPER.md) |
| `SWC-BCM-PWR` | Vehicle power mode request from VCU, ignition/KL15, SBC wake flags, KL30 voltage, CAN NM state, charging state, load requests | Body power mode (RTE + CAN FD), sleep/wake commands to SBC and LIN slaves, load-shed requests, shutdown/reset requests | All BCM SWCs, zone controller, body ECUs, VCU, SBC | [SWC-BCM-PWR.md](swcs/SWC-BCM-PWR.md) |
| `SWC-BCM-DIAG` | UDS requests via DCM, DEM events from all SWCs, routine/IO-control requests, security state, voltage and standstill status, update handshake | UDS responses via DCM, DEM actions, routine/actuator commands to SWCs and LIN slaves, keep-awake request, update readiness/rollback requests | All BCM SWCs, DCM/DEM, zone controller/UCM, LIN slaves | [SWC-BCM-DIAG.md](swcs/SWC-BCM-DIAG.md) |

### SWC interaction view

```mermaid
flowchart LR
    subgraph SWCS["BCM application SWCs"]
        DIAG["SWC-BCM-DIAG"]
        PWR["SWC-BCM-PWR"]
        LIGHT["SWC-BCM-LIGHT"]
        DOOR["SWC-BCM-DOOR"]
        WIPER["SWC-BCM-WIPER"]
    end
    DCM["Dcm / Dem"] <--> DIAG
    DIAG -->|"routine and IO control"| LIGHT
    DIAG -->|"routine and IO control"| DOOR
    DIAG -->|"routine and IO control"| WIPER
    DIAG -->|"transport mode, keep-awake"| PWR
    PWR -->|"body power mode"| LIGHT
    PWR -->|"body power mode"| DOOR
    PWR -->|"body power mode"| WIPER
    DOOR -->|"lock feedback flash request"| LIGHT
    LIGHT -->|"headlamp on status"| WIPER
    LIGHT -->|"lamp on, load demand"| PWR
    DOOR -->|"door ajar, wake request"| PWR
    WIPER -->|"wiper load demand"| PWR
    WIPER -->|"rain and light sensor frame"| LIGHT
```

The RTE carries these interactions as sender/receiver ports. The arrow labels name the data, not function calls; the exact port names are in each SWC page, section 2.

## 3. Interface Summary

All BCM interface identifiers follow `IF-BCM-<SWC>-NNN`. Periods, timeouts and default values are illustrative until the OEM communication matrix is fixed. Unless noted, timeout supervision follows `REQ-BODY-SYS-020` and E2E protection of safety-relevant frames follows `REQ-BODY-SYS-021`.

### 3.1 Lighting interfaces (`SWC-BCM-LIGHT`)

| Interface ID | Bus / type | Signals or content | Direction | Cycle / event | Safe default / notes |
|---|---|---|---|---|---|
| `IF-BCM-LIGHT-001` | LIN frame (BCM master -> lighting driver) | Exterior lamp requests: low beam, high beam, DRL, position, left/right turn, brake, reverse, front fog, rear fog, welcome/goodbye | Out | Event + 20 ms periodic (illustrative) | All lamps off on timeout; hazard/position behaviour per body lighting requirements |
| `IF-BCM-LIGHT-002` | LIN frame (lighting driver -> BCM) | Lamp status, open-load/short/over-temperature flags | In | 100 ms (illustrative) | Timeout 1 s (illustrative) raises lamp-feedback fault |
| `IF-BCM-LIGHT-003` | LIN frame (RLS -> BCM) | Ambient illuminance, sensor status/validity | In | 100 ms (illustrative) | Timeout or invalid -> fall back to manual switch, DTC; rain portion shared with `IF-BCM-WIPER-003` |
| `IF-BCM-LIGHT-004` | CAN FD frame (BCM -> cockpit DC/cluster) | Telltale requests: low beam, position, turn indicator, hazard, fog, lamp-failure telltale | Out | 50 ms + event (illustrative) | Invalid/timeout at receiver: telltale off or lamp-check state per cockpit specification; arbitration per `REQ-BODY-SYS-028` |
| `IF-BCM-LIGHT-005` | CAN FD frame (BCM -> zone controller / interior lighting) | Interior lamp requests: dome, footwell, ambient, welcome/goodbye fade | Out | Event | OFF after fade timeout (illustrative 10 s) |
| `IF-BCM-LIGHT-006` | Hardwired digital inputs (or steering-column LIN via IoHwAb) | Lamp switch position, turn/hazard stalk, fog request, hazard switch | In | Event, debounce 30 ms (illustrative) | Out-of-range or bouncing input ignored; initial state OFF |
| `IF-BCM-LIGHT-007` | CAN FD frame (vehicle bus matrix, consumed by BCM) | Vehicle speed | In | 20 ms (illustrative) | Invalid -> keep last valid for 1 s then default |

### 3.2 Door and access interfaces (`SWC-BCM-DOOR`)

| Interface ID | Bus / type | Signals or content | Direction | Cycle / event | Safe default / notes |
|---|---|---|---|---|---|
| `IF-BCM-DOOR-001` | CAN FD frame (BCM -> door modules) | Lock, unlock, child-lock commands; request ID and counter; E2E protected | Out | Event, retried up to 3 times (illustrative) | No unlock on invalid input; stop retrying and set DTC after retries |
| `IF-BCM-DOOR-002` | CAN FD frame (door modules -> BCM) | Door ajar, latch state, lock state, child-lock state, window position; E2E protected for latch/ajar | In | 50 ms (illustrative) | Timeout 200 ms (illustrative) -> door status invalid, ajar telltale on, degraded locking |
| `IF-BCM-DOOR-003` | LIN or CAN FD frame (RF receiver -> BCM) | RKE lock/unlock/panic commands with rolling counter and authenticator | In | Event | Reject on counter reuse or authentication failure; rate-limit and store security event |
| `IF-BCM-DOOR-004` | CAN FD frame (keyless ECU -> BCM) | Key fob zone presence (interior/exterior), authentication result, search response | In | 100 ms (illustrative) | Timeout -> no walk-away lock, keep prior lock state; no keyless unlock |
| `IF-BCM-DOOR-005` | CAN FD frame (BCM -> cockpit DC/gateway) | Door ajar, lock state, alarm state, access status | Out | 100 ms + event (illustrative) | Invalid -> receiver shows "door status unavailable"; safety-relevant ajar uses E2E |
| `IF-BCM-DOOR-006` | CAN FD frame (BCM -> VCU/immobilizer) | Permissive unlock and start authorization result with freshness and E2E | Out | Event | Default "not permitted"; never latched across power cycles |
| `IF-BCM-DOOR-007` | Hardwired digital inputs | Central lock switch, child-lock switch, door handle wake switches, hood/boot ajar switches | In | Event, debounce 30 ms (switches) / 100 ms (ajar) | Door handle wake also routed to SBC wake logic |

### 3.3 Wiper and washer interfaces (`SWC-BCM-WIPER`)

| Interface ID | Bus / type | Signals or content | Direction | Cycle / event | Safe default / notes |
|---|---|---|---|---|---|
| `IF-BCM-WIPER-001` | LIN frame (BCM master -> wiper motor control ECU) | Front wiper mode (off, intermittent, low, high, service, winter park), speed, wipe count, park target | Out | Event + 20 to 50 ms periodic (illustrative) | Off and park request on timeout or fault |
| `IF-BCM-WIPER-002` | LIN frame (wiper ECU -> BCM) | Motor current, Hall/angle, park switch, temperature, fault flags | In | 50 to 100 ms (illustrative) | Timeout 200 ms (illustrative) -> wiper fault state, de-energise drive |
| `IF-BCM-WIPER-003` | LIN frame (RLS -> BCM) | Rain intensity, sensor status/validity | In | 50 to 100 ms (illustrative) | Timeout 1 s (illustrative) -> fallback to manual intermittent, DTC per `REQ-BODY-WIP-006` |
| `IF-BCM-WIPER-004` | CAN FD frame (ESP/VCU -> BCM) | Vehicle speed | In | 20 ms (illustrative) | Invalid -> fixed intermittent dwell at default speed, no speed-sensitive change |
| `IF-BCM-WIPER-005` | Hardwired digital inputs | Front/rear wiper stalk position, MIST, front/rear washer switch | In | Event, debounce 20 to 50 ms (illustrative) | Ignored until debounced; no actuation on bounce |
| `IF-BCM-WIPER-006` | Hardwired PWM/HSD outputs and digital input | Front, rear and headlamp washer pump drive; washer level switch | Out / In | Event + 10 ms PWM (illustrative) | Pumps off on overcurrent, low voltage or timeout; level switch debounced |
| `IF-BCM-WIPER-007` | CAN FD frame (BCM -> cockpit DC/cluster) | Washer fluid low warning | Out | Event + 100 ms (illustrative) | Cleared only after refill debounce (illustrative 3 consecutive valid readings) |

### 3.4 Power and wake interfaces (`SWC-BCM-PWR`)

| Interface ID | Bus / type | Signals or content | Direction | Cycle / event | Safe default / notes |
|---|---|---|---|---|---|
| `IF-BCM-PWR-001` | CAN FD frame (BCM -> body ECUs/zone controller) | Body power mode (OFF, ACC, RUN, CRANK, SLEEP, WAKE), wake reason, transport mode flag | Out | Event + 100 ms heartbeat (illustrative) | Receivers fall back to last valid mode with timeout supervision; mode distribution target 200 ms (`REQ-BODY-SYS-001`) |
| `IF-BCM-PWR-002` | CAN FD frame (VCU -> BCM) | Requested vehicle power mode, READY, charging state, crank request | In | Event + 20 ms (illustrative) | Timeout -> hold current mode, no unintended crank; set DTC |
| `IF-BCM-PWR-003` | Hardwired wake inputs via SBC | KL15/ignition, door handle, RKE wake, charger plug, RTC timer | In | Event | Debounced in SBC before MCU wake; wake reason latched for diagnostics |
| `IF-BCM-PWR-004` | CAN FD network management PDUs (AUTOSAR CanNm-compatible) | Network request/release, repeat message, NM state | In/Out | Per NM configuration (illustrative 500 ms cycle) | Network released within 500 ms after last local request withdrawn (`REQ-BODY-SYS-023`) |
| `IF-BCM-PWR-005` | LIN master commands | LIN go-to-sleep and wake-up commands, schedule switch | Out | Event | Slaves put to sleep after BCM network release; wake before first command |
| `IF-BCM-PWR-006` | Hardwired KL30 voltage sense (ADC) | Battery voltage, board temperature | In | 10 ms (illustrative) | Filtered; undervoltage below 9 V debounced 100 ms (illustrative, aligns with ISO 16750-2 code C range 9 to 16 V) |

### 3.5 Diagnostic interfaces (`SWC-BCM-DIAG`)

| Interface ID | Bus / type | Signals or content | Direction | Cycle / event | Safe default / notes |
|---|---|---|---|---|---|
| `IF-BCM-DIAG-001` | UDS over CAN FD via ISO-TP (ISO 15765-2:2024 DoCAN per [ISO 14229-2:2021](https://www.iso.org/standard/77322.html)); tester reachable through zone controller/gateway | UDS requests/responses: 0x10, 0x11, 0x14, 0x19, 0x22, 0x27/0x29, 0x2E, 0x2F, 0x31, 0x34-0x37 (via UCM path), 0x3E, 0x85 | In/Out | Event | DoIP/CAN routing is not owned by BCM; P2Server 50 ms, P2*Server 5000 ms (`REQ-BODY-SYS-015`) |
| `IF-BCM-DIAG-002` | AUTOSAR DEM event interface (RTE) | DTC set/clear events, event status, snapshot/freeze-frame and extended data records | In/Out | Event | Debounced in DEM; snapshot captured at fault confirmation |
| `IF-BCM-DIAG-003` | RTE client/server ports (DCM -> SWCs) | Routine start/stop/result, IO control requests, authentication/session state | In/Out | Event | Only executed when authenticated and standstill/voltage conditions hold (`REQ-BODY-SYS-014`) |
| `IF-BCM-DIAG-004` | UDSonLIN diagnostic forwarding (ISO 14229-7) | UDS requests/responses to LIN slaves (lighting driver, RLS, wiper ECU) through LinTp | In/Out | Event | Slave not responding -> negative response and DTC; no blocking of other LIN frames |
| `IF-BCM-DIAG-005` | CAN FD / gateway link to zone controller / UCM | Update readiness, programming session request, package status, rollback request | In/Out | Event | Accepted only in safe standstill with sufficient voltage (`REQ-BODY-SYS-030`) |
| `IF-BCM-DIAG-006` | RTE sender/receiver port to `SWC-BCM-PWR` | Diagnostic keep-awake request and release | Out | Event, refreshed while session active | Released on S3 timeout or session end so the network can sleep |

## 4. Scheduling and Resource Allocation

The task layout below is an **illustrative** engineering baseline for an AUTOSAR OS on the lockstep MCU. WCET budgets are CPU-time percentages, not measured values; they must be confirmed by timing analysis on the selected part.

| Task | Period / trigger | Priority (illustrative) | WCET budget (illustrative) | Main runnables / BSW work |
|---|---|---|---|---|
| `BcmFast10ms` | 10 ms cyclic | 3 (high) | 2.0 ms (20 %) | Power-mode transition handling, CAN/IO signal processing, voltage sampling, wiper stall and lamp-feedback supervision |
| `BcmBody20ms` | 20 ms cyclic | 2 | 3.5 ms (17.5 %) | Lighting state machine, lock/alarm state machine, wiper state machine, door/lamp command retry logic |
| `BcmApp50ms` | 50 ms cyclic | 2 | 2.5 ms (5 %) | Periodic CAN/LIN transmit requests, telltale arbitration, door ajar status, quiescent-current bookkeeping |
| `BcmSlow100ms` | 100 ms cyclic | 1 (low) | 2.0 ms (2 %) | Voltage filtering, DEM snapshot data, slow diagnostics, NVM write preparation |
| `BcmBackground` | Background / idle | 0 | Best effort | NVM job polling, non-time-critical housekeeping |
| BSW interrupts and drivers | CAN/LIN/DMA/timer interrupts | Hardware / OS ISR | Per BSW budget (illustrative) | CanIf, LinIf, CanTp/LinTp, DCM/DEM, WdgM supervision |

- **CPU load target:** total utilisation <= 70 % (illustrative) including ISR time, leaving margin for diagnostics and update routines.
- **Watchdog:** the SBC window watchdog is triggered by the OS/WdgM; `SWC-BCM-PWR`, `SWC-BCM-LIGHT` and `SWC-BCM-DOOR` safety-related supervision points are checked by WdgM alive supervision.
- **Data consistency:** signals shared between tasks (for example power mode and lamp requests) are double-buffered or protected by OS critical sections; RTE handles cross-SWC consistency.

| Memory region (illustrative) | Size class | Content |
|---|---|---|
| Program flash | 4 MB class (2 to 3 MB used by code, calibration and BSW) | OS, BSW, SWC code, calibration, default coding |
| SRAM | 512 KB class | Runtime data, stacks, COM buffers, NVM mirror |
| NVM (EEPROM/emulated EEPROM) | 64 KB class | Variant coding, learned values, DTC snapshots, security counters, transport/update flags |
| Stack per task | 1 to 4 KB (illustrative) | OS tasks and ISR stacks; exact sizing by static stack analysis |

## 5. Startup, Shutdown, and Power Mode Integration

`SWC-BCM-PWR` drives the ECU state through AUTOSAR EcuM and the SBC. The table gives the illustrative startup and shutdown phases; the detailed timing diagram is in [working-concept.md](working-concept.md#4-startup-and-shutdown-timing).

| Phase | Trigger | Actions | Timing target (illustrative) |
|---|---|---|---|
| Reset and startup self-test | SBC releases reset on a valid wake event | MCU clock/voltage checks, flash/RAM integrity test, watchdog start, read reset and wake reason | 0 to 30 ms |
| BSW and OS start | Self-test passed | MCAL/BSW initialisation, OS start, RTE start, NVM restore of coding and DTC data | 30 to 60 ms |
| SWC initialisation | RTE available | SWCs enter `Init`, validate coding checksum, read last valid power mode, initialise outputs to safe OFF states | 60 to 80 ms |
| Network ready | SWC init done | Start CAN FD controller/transceiver, join CAN NM if a local network request exists, wake LIN slaves | 80 to 100 ms |
| Normal operation | Power mode RUN/ACC/CRANK | Full application, periodic frames, diagnostics available | After 100 ms |
| Shutdown | Power mode release from VCU/ignition | Stop lamp/wiper requests and park outputs, save NVM data (DTC snapshots, coding, counters), send LIN go-to-sleep, release CAN NM, command SBC low-power mode | Save <= 100 ms, NM release <= 500 ms, sleep entry <= 1 s after 5 s NO_COMMUNICATION condition (illustrative, `REQ-BODY-SYS-002`, `REQ-BODY-SYS-023`) |

**Power-mode integration rules.**

- The BCM derives the body power mode from the vehicle power mode request (`IF-BCM-PWR-002`), ignition/KL15 and local wake sources, then publishes it on RTE and CAN FD (`IF-BCM-PWR-001`) within the 200 ms target of `REQ-BODY-SYS-001`.
- Wake-up from SLEEP is a staged sequence: SBC validates the wake source, MCU boots, `SWC-BCM-PWR` publishes WAKE, then ACC/RUN as requested. Functions restore their last valid non-volatile configuration before the first actuation (`REQ-BODY-SYS-003`).
- In CRANK, non-essential loads (welcome lighting, seat heating requests, washer pump unless visibility requires it) are shed or inhibited; outputs stay in their defined safe state and normal operation resumes within 500 ms after supply recovery (`REQ-BODY-SYS-008`).
- Diagnostic sessions and update routines can request keep-awake (`IF-BCM-DIAG-006`); the request is released at S3 timeout or session end so the network can sleep (`REQ-BODY-SYS-015`, `REQ-BODY-SYS-023`).

## 6. Auto Light Activation Sequence

This sequence details the BCM-internal flow for `REQ-BODY-EXT-011` and `SCN-BODY-EXT-012`: light switch in AUTO, vehicle in RUN/READY, RLS reports darkness below the threshold. It also shows the fault branch for an invalid sensor value or LIN timeout.

```mermaid
sequenceDiagram
    participant RLS as Rain/light sensor - LIN slave
    participant COM as LinIf and RTE
    participant LIGHT as SWC-BCM-LIGHT
    participant PWR as SWC-BCM-PWR
    participant DCM as Dcm and Dem
    participant DRV as Lighting driver - LIN slave
    participant CDC as Cockpit DC
    PWR->>LIGHT: Body power mode RUN or READY
    LIGHT->>LIGHT: Debounce light switch in AUTO
    RLS->>COM: LIN frame IF-BCM-LIGHT-003 ambient lux and status
    COM->>LIGHT: Ambient lux, validity, frame age
    LIGHT->>LIGHT: Threshold, hysteresis and debounce check
    alt Dark below threshold debounced
        LIGHT->>COM: Request low beam via IF-BCM-LIGHT-001
        COM->>DRV: LIN frame with lamp requests
        DRV-->>COM: LIN frame IF-BCM-LIGHT-002 lamp status
        COM-->>LIGHT: Lamp feedback on
        LIGHT->>CDC: CAN FD telltale request IF-BCM-LIGHT-004
        Note over LIGHT,DRV: Debounced darkness to LIN request target within 300 ms - illustrative
    else Sensor invalid or LIN timeout over 1 s
        LIGHT->>LIGHT: Fall back to manual light switch state
        LIGHT->>DCM: DEM event ambient light sensor invalid
        LIGHT->>CDC: Telltale AUTO unavailable or lamp failure indication
    else Lighting driver reports open load
        LIGHT->>DCM: DEM event exterior lamp failure
        LIGHT->>CDC: Lamp failure telltale and degraded lamp request
    end
```

**Boundary behaviour.** Automatic switch-off uses hysteresis: after ambient light stays above the bright threshold (UN R48 Annex 13: 7000 lux) for a persistence time between 5 s and 300 s, `SWC-BCM-LIGHT` requests low beam off and returns to position lamp or OFF depending on the switch position and power mode. The full logic, thresholds and scenario records are in [SWC-BCM-LIGHT.md](swcs/SWC-BCM-LIGHT.md).

## 7. Sleep and Wake Bus Sequence

The sequence below shows how the BCM coordinates sleep and wake with the SBC, CAN network management, LIN slaves and the zone controller. Current levels and the quiescent-current calculation are in [working-concept.md](working-concept.md#7-sleepwake-current-flow).

```mermaid
sequenceDiagram
    participant SBC as SBC and transceivers
    participant PWR as SWC-BCM-PWR
    participant NM as CanNm and ComM
    participant LIN as LIN master
    participant LD as LIN slaves
    participant ZCU as Zone controller and body ECUs
    Note over SBC,PWR: SLEEP - only SBC wake circuits powered
    SBC->>PWR: Wake event - door handle, RKE, CAN wake frame or charging
    PWR->>PWR: Boot, validate wake reason, restore NVM
    PWR->>NM: Request network through ComM
    PWR->>LIN: Wake LIN slaves and start schedule
    PWR->>ZCU: IF-BCM-PWR-001 body power mode WAKE then ACC or RUN
    ZCU-->>PWR: CAN NM frames and power mode request
    Note over PWR,ZCU: RUN - all body functions active
    PWR->>ZCU: Network released after last local request withdrawn
    NM->>NM: Wait for NM timeout
    PWR->>LIN: Go-to-sleep command to LIN slaves
    PWR->>SBC: Enter low-power mode after shutdown tasks
    Note over SBC,PWR: SLEEP - current returns to sleep budget
```

## 8. Error Handling and Degradation

| Fault / condition | Detection | BCM reaction | Recovery | DTC / requirement |
|---|---|---|---|---|
| RLS invalid value or LIN timeout | Invalid status in `IF-BCM-LIGHT-003` / `IF-BCM-WIPER-003`, or no frame for 1 s (illustrative) | ALC falls back to manual switch state; auto wiping falls back to manual intermittent; telltale indicates AUTO unavailable | Sensor valid again -> automatic mode resumes after debounce | `REQ-BODY-SYS-020`, `REQ-BODY-EXT-011`, `REQ-BODY-WIP-006` |
| Lighting driver missing / lamp feedback fault | `IF-BCM-LIGHT-002` timeout (1 s illustrative) or open/short flag | Lamp failure telltale, degrade remaining lamps, keep hazard/position priority, report to DEM | Feedback valid and fault cleared -> telltale off after clear condition | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-028` |
| Door module missing / E2E failure | `IF-BCM-DOOR-002` timeout (200 ms illustrative) or E2E check failure | Freeze lock state, no automatic unlock, ajar telltale on, reject new lock commands for the affected door | Feedback valid again -> re-sync lock state, clear fault | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021` |
| CAN bus-off | CanIf/CanSM error counters, bus-off interrupt | Stop affected commands, outputs in safe state (lamps as configured, pumps off, no unlock), start fast then slow recovery | Bus-off recovery per AUTOSAR CanSM (`REQ-BODY-SYS-022`); DTC after configured retries exhausted | `REQ-BODY-SYS-022` |
| Undervoltage / cold crank | `IF-BCM-PWR-006` below 9 V debounced 100 ms (illustrative) | Shed non-essential loads, keep safe outputs, inhibit diagnostics and update; protect NVM writes | Supply above recovery threshold (illustrative 11 V) -> restore functions within 500 ms | `REQ-BODY-SYS-006`, `REQ-BODY-SYS-007`, `REQ-BODY-SYS-008` |
| Wiper stall / position loss | Motor current threshold and Hall/angle speed below threshold within 1 s (illustrative) | De-energise wiper drive, request park, inhibit repeated attempts, telltale/DTC | Stall removed and fault cleared -> manual retry; service routine after clear | `REQ-BODY-SYS-027`, `REQ-BODY-WIP-005` |
| Authentication failure / replay | RKE counter reuse, MAC/authenticator mismatch, rate limit exceeded | Reject command, no lock/unlock actuation, log security event, rate-limit further attempts | Valid authenticated command | `REQ-BODY-SYS-017` |
| NVM coding invalid | Checksum mismatch at startup or after write | Fall back to safe default coding, inhibit functions requiring coding, set DTC | Authenticated recoding | `REQ-BODY-SYS-029` |
| Internal watchdog / lockstep fault | SBC window watchdog, WdgM, lockstep error signalling | Reset or safe-state outputs via SBC; no unintended actuation on reset | Reboot and re-initialise; reset reason stored | `REQ-BODY-SYS-007`, `REQ-BODY-SYS-027` |

## 9. Traceability to Body Domain

| Body requirement | Body scenario | Allocated BCM SWC(s) | BCM requirement(s) |
|---|---|---|---|
| `REQ-BODY-EXT-011` | `SCN-BODY-EXT-012` | `SWC-BCM-LIGHT` | `REQ-BCM-LIGHT-001`, `REQ-BCM-LIGHT-002`, `REQ-BCM-LIGHT-004` |
| `REQ-BODY-EXT-016`, `-017`, `-021`, `-022`, `-023`; `REQ-BODY-EXT-024`; `REQ-BODY-EXT-025`, `-027`, `-030` | `SCN-BODY-EXT-011..020` block | `SWC-BCM-LIGHT` | `REQ-BCM-LIGHT-005` to `REQ-BCM-LIGHT-009` |
| `REQ-BODY-INT-001`, `-007`, `-010` | `SCN-BODY-INT-001..005` block | `SWC-BCM-LIGHT` | `REQ-BCM-LIGHT-006`, `REQ-BCM-LIGHT-007`, `REQ-BCM-LIGHT-009` |
| `REQ-BODY-DOOR-014` | `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022` | `SWC-BCM-DOOR` | `REQ-BCM-DOOR-002`, `REQ-BCM-DOOR-003`, `REQ-BCM-DOOR-005` |
| `REQ-BODY-DOOR-001`, `-002`, `-003`, `-007`, `-009`, `-010` | `SCN-BODY-DOOR-001..010` block | `SWC-BCM-DOOR` | `REQ-BCM-DOOR-001`, `-004`, `-006` to `-009` |
| `REQ-BODY-WIP-001` to `REQ-BODY-WIP-010` | `SCN-BODY-WIP-001` to `SCN-BODY-WIP-005` | `SWC-BCM-WIPER` | `REQ-BCM-WIPER-001` to `REQ-BCM-WIPER-010` |
| `REQ-BODY-SYS-001` to `REQ-BODY-SYS-008` | `SCN-BODY-SYS-001` to `SCN-BODY-SYS-005`, `-007`, `-008` | `SWC-BCM-PWR` | `REQ-BCM-PWR-001` to `REQ-BCM-PWR-010` |
| `REQ-BODY-SYS-012` to `REQ-BODY-SYS-015` | `SCN-BODY-SYS-012` to `SCN-BODY-SYS-015` | `SWC-BCM-DIAG` | `REQ-BCM-DIAG-001` to `REQ-BCM-DIAG-009` |
| `REQ-BODY-SYS-030` | `SCN-BODY-SYS-030` | `SWC-BCM-DIAG` | `REQ-BCM-DIAG-006` |

The complete matrix, including every requirement and test identifier, is in [requirements-trace.md](requirements-trace.md).

## 10. References and Reality Cross-Check

### References

- [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) (accessed 2026-12-25).
- [AUTOSAR Layered Software Architecture, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) (accessed 2026-12-25).
- [AUTOSAR SWS ECU State Manager, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_ECUStateManager.pdf) (accessed 2026-12-25).
- [AUTOSAR SWS CAN Network Management, R20-11](https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_CANNetworkManagement.pdf) (accessed 2026-12-25).
- [AUTOSAR SWS Diagnostic Communication Manager, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) and [Diagnostic Event Manager, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) (accessed 2026-12-25).
- [AUTOSAR E2E Protocol, R22-11](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf) (accessed 2026-12-25).
- [AUTOSAR SWS Watchdog Manager, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf) (accessed 2026-12-25).
- [ISO 11898-1:2024](https://www.iso.org/standard/86384.html), [ISO 11898-2:2026](https://www.iso.org/standard/90697.html), [LIN standards](https://lin-cia.org/standards) (accessed 2026-12-25).
- [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) and [ISO 14229-2:2021](https://www.iso.org/standard/77322.html) (accessed 2026-12-25).
- [UNECE Regulation No. 48 Rev. 13](https://unece.org/sites/default/files/2025-04/R048r13e_0.pdf) (accessed 2026-12-25).
- [Infineon AURIX TC3xx product family](https://www.infineon.com/products/microcontroller/32-bit-tricore/aurix-tc3xx) (accessed 2026-12-25).
- Repository pages: [body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md), [power modes](../../book/01-vehicle-ee-architecture/power-modes.md), [UDS services](../../book/03-platform/diagnostics/uds-services.md), [DTC and DEM](../../book/03-platform/diagnostics/dtc-and-dem.md), [wiper and washer](../../book/02-domains/body/03-functions/wiper-and-washer.md).

### Reality cross-check

| Claim | Reality / source | Notes |
|---|---|---|
| Classic AUTOSAR separates application SWCs from BSW through the RTE | AUTOSAR's layered software architecture places SWCs above the RTE and BSW services/drivers below it ([AUTOSAR Layered Software Architecture R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf), accessed 2026-12-25) | The number and naming of BSW modules shown is a typical body-ECU subset, not a complete AUTOSAR module list |
| Automatic light control with a 300 ms target is inside the regulatory limit | UN R48 Annex 13 requires dipped beams to switch on within no more than 2 s when ambient illuminance is below 1000 lux, and off between 5 s and 300 s after illuminance exceeds 7000 lux ([UNECE R48 Rev. 13](https://unece.org/sites/default/files/2025-04/R048r13e_0.pdf), accessed 2026-12-25; recorded in [body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md)) | 300 ms is an illustrative engineering target; the actual threshold and persistence are OEM calibration values |
| CAN partial networking allows sleep with selective wake | ISO 11898-2:2026 defines CAN high-speed PMA with low-power and selective wake-up capability ([ISO 11898-2:2026](https://www.iso.org/standard/90697.html), accessed 2026-12-25); AUTOSAR CAN NM provides coordinated network management ([AUTOSAR CanNm R20-11](https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_CANNetworkManagement.pdf), accessed 2026-12-25) | The exact wake frame, mask and timeout values are OEM communication-matrix data |
| Safety-relevant bus signals need more than a checksum on the frame | AUTOSAR E2E profiles add CRC, sequence counter and data ID and require the receiver to evaluate the check status on every reception ([AUTOSAR E2E Protocol R22-11](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf), accessed 2026-12-25) | E2E is required only for signals allocated to safety requirements (`REQ-BODY-SYS-021`); ordinary comfort signals use normal timeout checks |
