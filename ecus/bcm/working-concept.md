# Body Control Module Working Concept (ECU-BODY-BCM)

**ECU ID:** `ECU-BODY-BCM` | **Status:** Draft, 2026-12-25  
**Related:** [BCM README](README.md) - [Architecture](architecture.md) - [Requirements trace](requirements-trace.md) - [ECU catalogue](../README.md)

This working concept covers the BCM characteristics that need concrete engineering assumptions before a design can be sized and reviewed: the power budget and quiescent-current calculation, the pin and interface budget, startup/shutdown timing, the power-mode state machine, the walk-away locking working concept, and the sleep/wake current flow. **All numeric values on this page are illustrative or explicitly labelled engineering assumptions** unless a cited standard or source is given. They are not measured production data.

## 1. Purpose and Scope

In scope:

- BCM power supply architecture, current budget in each power mode, and the quiescent-current calculation against the body budget `REQ-BODY-SYS-005` (illustrative 100 uA per ECU, 50 mA body total).
- Pin and interface budget for the baseline and zonal variants.
- Startup, shutdown and wake timing against `REQ-BODY-SYS-002`, `REQ-BODY-SYS-003`, `REQ-BODY-SYS-008` and `REQ-BODY-SYS-023`.
- BCM power-mode state machine (OFF, SLEEP, WAKE, ACC, RUN, CRANK, AFTER_RUN, LOW_VOLTAGE, TRANSPORT).
- Walk-away locking (`REQ-BODY-DOOR-014`, `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022`) as a working concept, with the BCM-side sequence.
- Sleep/wake current flow, diagnostics, fault handling, environmental constraints and open assumptions.

Out of scope: door-module and lighting-driver internals, software unit design, and V-Model feature artifacts. Feature-level artifacts refine the same requirements with formal V-Model traceability: [specs/001-walk-away-locking](../../specs/001-walk-away-locking/spec.md) and [specs/002-auto-light-control](../../specs/002-auto-light-control/v-model/requirements.md).

## 2. Power Supply Architecture and Power Budget

### 2.1 Supply architecture

```mermaid
flowchart LR
    BAT["Battery KL30"] --> PROT["Fuse, reverse-polarity and load-dump protection"]
    PROT --> SBC["SBC: voltage regulators, watchdog, RTC"]
    PROT --> HSD["High-side / low-side drivers<br/>washer pumps, telltales, relays"]
    SBC -->|"Core and I/O rails"| MCU["Dual-core lockstep MCU<br/>AURIX TC3xx class"]
    SBC -->|"Always-on rail"| WK["Wake logic and RKE receiver"]
    SBC <-->|"SPI / control"| MCU
    KL15["Ignition and wake inputs"] --> SBC
    CANXF["CAN FD transceiver"] <-->|"SPI / bus"| MCU
    CANXF -->|"Selective wake"| SBC
    LINXF["LIN master transceivers"] <--> MCU
    LINXF -->|"Wake"| SBC
```

- **KL30 permanent supply** feeds the SBC, wake logic, RKE receiver and load drivers through fuse and protection. Load-dump, overvoltage and reverse-polarity immunity follow `REQ-BODY-SYS-009` and ISO 16750-2:2023 ([ISO 16750-2:2023](https://www.iso.org/standard/76119.html), accessed 2026-12-25).
- **SBC** keeps the wake-capable domain alive in SLEEP, controls the MCU core supply and watchdog, and debounces wake inputs. This follows the common wake-capable SBC pattern described in [power modes](../../book/01-vehicle-ee-architecture/power-modes.md) and AUTOSAR EcuM ([AUTOSAR EcuM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_ECUStateManager.pdf), accessed 2026-12-25).
- **Switched loads** (washer pumps, telltale outputs, relay drivers) are supplied from KL30 through protected drivers so they can be de-energised independently of the MCU.

### 2.2 Current budget by mode (illustrative)

| Consumer | SLEEP (uA) | RUN typical (mA) | Basis / note |
|---|---|---|---|
| Lockstep MCU | 15 to 30 | 120 to 250 | Standby with RAM retention; active current depends on clock, peripherals and part (illustrative MCU class, [Infineon AURIX TC3xx](https://www.infineon.com/products/microcontroller/32-bit-tricore/aurix-tc3xx), accessed 2026-12-25) |
| SBC and regulators | 10 to 20 | 5 to 10 | Stop mode with RTC and wake logic active; quiescent current is part-dependent (illustrative) |
| CAN FD transceiver | 20 to 150 | 10 to 40 | Standby or partial-networking listening; selective-wake transceivers can draw up to the hundreds of microamps range while listening ([power modes](../../book/01-vehicle-ee-architecture/power-modes.md) and sources cited there, accessed 2026-12-25) |
| LIN master transceivers | 5 to 10 each (2 to 4 channels assumed sleeping) | 5 to 15 total | Sleep current per transceiver; exact number depends on transceiver and channel count (illustrative) |
| RKE receiver | 15 to 40 | 5 to 15 | Duty-cycled polling; average strongly depends on listen duty cycle (illustrative) |
| Switch pull-ups, feedback dividers, off-state leakage | 5 to 20 | 5 to 20 | Pull-up strategy and driver leakage (illustrative) |
| **BCM board total** | **about 70 to 270** | **about 150 to 350** | Sum of the ranges above; the upper end exceeds the 100 uA illustrative budget in `REQ-BODY-SYS-005` |

### 2.3 Quiescent-current analysis

- **Budget:** `REQ-BODY-SYS-005` allocates an illustrative 100 uA per ECU at 12 V and 23 degC and 50 mA for the body domain total. The BCM is one of the largest quiescent-current contributors in the body domain because it must keep wake paths alive.
- **Design target:** the BCM quiescent current shall stay at or below 100 uA at 12 V and 23 degC in SLEEP. Meeting this with an always-on CAN FD partial-networking transceiver and an RKE receiver is the main power-budget risk (see open questions 1 and 2).
- **Stored-charge estimate (illustrative):**
  - At 100 uA continuously, a 30-day park consumes 100 uA x 720 h = 72 mAh.
  - At 300 uA continuously, the same 30-day park consumes 216 mAh.
  - One wake event drawing 150 mA for 0.5 s consumes 150 mA x 0.5 s = 75 mAs = 0.0208 mAh.
  - Against a 60 Ah battery (illustrative), 72 mAh is 0.12 % of capacity and 216 mAh is 0.36 %. Self-discharge and other ECUs dominate beyond that; the numbers show why every 100 uA matters over a long park.
- **Levers if the budget cannot be met:** reduce RKE polling duty cycle, use a CAN FD transceiver with lower partial-networking current or keep the CAN transceiver off in sleep with LIN/wake-pin wake, move the RKE receiver into a separate keyless ECU, or renegotiate the per-ECU allocation in `REQ-BODY-SYS-005`. Each lever has a wake-latency or feature consequence and must be verified against `REQ-BODY-SYS-003` and `REQ-BODY-SYS-004`.

## 3. Pin and Interface Budget

| Resource (illustrative) | BCM-BASE | BCM-ZONAL | Allocation |
|---|---|---|---|
| CAN FD channels | 1 | 2 | Body/zone bus (required); second channel for chassis/powertrain or redundant body bus (ZONAL) |
| LIN master channels | 4 | 8 | Lighting driver(s), RLS, wiper motor control ECU, spare; zonal adds rear-zone lighting, seat or ambient lighting LIN segments |
| Hardwired switch inputs | 16 to 24 | 24 to 32 | Light switch, turn/hazard stalk, fog switch, wiper stalk, washer switches, central lock switch, door handle wake, hood/boot ajar, washer level, park/neutral or start button input where hardwired |
| Wake-capable SBC inputs | 4 to 6 | 6 to 8 | Door handle, RKE wake, ignition/KL15, charger plug, timer; zonal adds zone wake lines |
| ADC channels | 2 to 4 | 4 | KL30 voltage sense (redundant divider optional), board temperature, reference |
| PWM / high-side / low-side outputs | 4 to 8 | 8 to 12 | Front washer pump, rear washer pump, headlamp washer pump/valve, fail-safe telltale outputs, relay drivers, LIN wake control |
| Diagnostic and debug access | 1 CAN FD diagnostic path via gateway; debug port disabled in series production | Same plus optional Ethernet/DoIP endpoint if the platform requires it | Debug/programming interface protected per `REQ-BODY-SYS-018` |
| Supply and ground pins | KL30 fused, KL31, chassis ground | Same | Reverse-polarity/load-dump protected supply input, star-ground strategy for EMC |

Pin counts must be confirmed against the selected MCU package and the OEM connector specification; they are not a wiring specification.

## 4. Startup and Shutdown Timing

### 4.1 Startup from SLEEP (illustrative)

| Step | Cumulative time target | Activity | Verification anchor |
|---|---|---|---|
| 1 | 0 ms | SBC validates a wake event (debounce) and releases MCU reset; MCU starts supply and clock monitoring | `IF-BCM-PWR-003` |
| 2 | 0 to 30 ms | Startup self-test: flash/RAM integrity, watchdog start, read reset and wake reason | `REQ-BODY-SYS-018`, `REQ-BODY-SYS-003` |
| 3 | 30 to 60 ms | BSW/OS/RTE start and NVM restore (coding checksum, last valid state) | `REQ-BODY-SYS-029` |
| 4 | 60 to 80 ms | SWCs initialise, outputs remain in safe OFF state, no unintended actuation | `REQ-BODY-SYS-007` |
| 5 | 80 to 100 ms | CAN FD controller starts, CAN NM joined if a local request exists, LIN slaves woken | `REQ-BODY-SYS-003`, `REQ-BODY-SYS-004` |
| 6 | 100 ms | Ready to accept and execute network commands; first valid lamp/door/wiper commands accepted | `REQ-BODY-SYS-003` |

### 4.2 Shutdown to SLEEP (illustrative)

| Step | Time target | Activity | Verification anchor |
|---|---|---|---|
| 1 | 0 ms | `SWC-BCM-PWR` receives power-mode release from VCU/ignition; stops accepting new non-diagnostic actuation requests | `REQ-BODY-SYS-001` |
| 2 | 0 to 100 ms | Park and de-energise outputs (wiper park command, lamps to configured after-run state, pumps off); save NVM data | `REQ-BODY-SYS-002`, `REQ-BODY-SYS-027` |
| 3 | 0 to 500 ms | Release the CAN network through ComM/CanNm after the last local request is withdrawn | `REQ-BODY-SYS-023` |
| 4 | after NM timeout | Send LIN go-to-sleep, wait for slave sleep confirmation or timeout, disable LIN transceiver wake as configured | `IF-BCM-PWR-005` |
| 5 | 5 s NO_COMMUNICATION + <= 1 s | With no local wake source and CAN NM in NO_COMMUNICATION for at least 5 s, enter lowest-power sleep within 1 s | `REQ-BODY-SYS-002` |
| 6 | after sleep entry | MCU core supply removed or deep-sleep; SBC keeps only wake logic, RTC and configured wake transceivers powered | `REQ-BODY-SYS-005` |

### 4.3 Wake under supply variation

- During a cold crank the SBC may reset the MCU if the supply falls below the regulator's reset threshold; outputs must stay in a defined safe state and stored configuration/DTCs must survive (`REQ-BODY-SYS-007`, `REQ-BODY-SYS-008`).
- After supply returns to the normal range, normal operation resumes within 500 ms (illustrative, `REQ-BODY-SYS-008`). The wake latency budget of 100 ms applies to supply-stable wakes.

## 5. Power Mode State Machine

The BCM internal power state machine is owned by `SWC-BCM-PWR`. It maps the vehicle power-mode request (`IF-BCM-PWR-002`), local wake sources and network-management state onto the published body power mode (`IF-BCM-PWR-001`: OFF, ACC, RUN, CRANK, SLEEP, WAKE).

```mermaid
stateDiagram-v2
    [*] --> Off
    Off --> Sleep: battery connected and self-test passed
    Sleep --> Wake: SBC wake event valid
    Wake --> Sleep: wake source invalid and no request
    Wake --> Acc: unlock or accessory request
    Wake --> Run: ignition on or remote start
    Acc --> Run: ignition on
    Run --> Crank: crank request from VCU
    Crank --> Run: engine started or crank ended
    Run --> AfterRun: power mode released
    Acc --> AfterRun: accessory timeout or lock
    AfterRun --> Sleep: NVM saved and network NO_COMMUNICATION for 5 s
    AfterRun --> LowVoltage: KL30 below 9 V debounced
    Run --> LowVoltage: KL30 below 9 V debounced 100 ms
    Crank --> LowVoltage: KL30 below 9 V debounced 100 ms
    LowVoltage --> Run: KL30 above 11 V debounced 500 ms
    LowVoltage --> AfterRun: power mode released
    Sleep --> Transport: transport mode entry in extended session
    Transport --> Sleep: transport mode exit
```

- **Initial state:** `Off` on first battery connection; after self-test and no wake request the BCM passes through `Sleep` (the published body mode is SLEEP once the network is released).
- **Debounce and timeouts:** KL30 undervoltage is debounced for 100 ms before entering `LowVoltage`; recovery requires KL30 above 11 V for 500 ms (illustrative hysteresis). Sleep entry requires no local wake source and 5 s of NO_COMMUNICATION, then completes within 1 s (`REQ-BODY-SYS-002`). Crank has a maximum duration timer after which it returns to `Run` and raises a DTC if the VCU does not confirm start.
- **Transport mode:** entered only from a non-default diagnostic session with SecurityAccess/Authentication (0x27/0x29) and standstill; comfort functions (welcome lighting, keyless unlock outside the driver door, seat/wiper convenience) are disabled, but safety-related outputs and diagnostics stay functional (`REQ-BODY-SYS-014`, `REQ-BODY-SYS-029`). Transport mode survives power cycles and is stored in NVM.
- **LowVoltage:** non-essential loads (welcome lighting, seat heating requests, washer pump, interior lighting) are shed; safety-relevant outputs keep defined states; diagnostics and update routines are inhibited; NVM writes are deferred unless a DTC snapshot is at risk. `REQ-BODY-SYS-006`, `REQ-BODY-SYS-007` and `REQ-BODY-SYS-008` define the supply envelope.
- **Wake reason:** the SBC wake source is latched and reported to `SWC-BCM-DIAG` so the DTC snapshot and wake analysis can see whether the wake came from a door handle, RKE, CAN frame, LIN, charging or timer.

## 6. Walk-Away Locking Working Concept

**Requirement context:** `REQ-BODY-DOOR-014` - the BCM shall lock all doors within 2 s (illustrative) after all key fobs leave the interior detection zone and all doors are closed. Scenarios: `SCN-BODY-DOOR-021` (normal walk-away locking) and `SCN-BODY-DOOR-022` (boundary/fault, for example a key fob remaining in the cabin or a door ajar). ASIL QM; security-relevant, so command authentication and key lifecycle controls apply (`REQ-BODY-SYS-017`, `REQ-BODY-SYS-019`).

### 6.1 Design assumptions

| Topic | Working assumption (illustrative) | Basis / status |
|---|---|---|
| Interior zone detection | Keyless antennas localise each paired fob to interior, exterior-near or outside zones; multiple fobs must all be outside the interior zone | `IF-BCM-DOOR-004`; keyless ECU capability is an open question |
| Trigger condition | Power mode ACC/RUN has been active with a door open/closed cycle, driver door closed, then all fobs leave the interior zone | Avoids locking when the driver walks around the car with the fob in a pocket before entering |
| Lock delay | 2 s target from the condition "all fobs outside interior zone and all doors closed" to confirmed lock, matching `REQ-BODY-DOOR-014` | Canonical illustrative value from `Task.md`; confirm with OEM |
| Temporary unlock/leave window | No separate leave timer is introduced beyond the 2 s lock delay in this baseline | Open question; some OEMs use a short departure-confirmation window |
| Feedback | Hazard flash (via `SWC-BCM-LIGHT`) and/or audible chirp per vehicle configuration; alarm armed | `UC-BCM-DOOR-002` |
| Anti-lock-in | If any authenticated fob is detected inside the cabin, walk-away locking is cancelled and the doors remain unlocked (or unlock if already requested) | `REQ-BCM-DOOR-003`; security and safety expectation |
| Door ajar handling | If any door, bonnet or boot is ajar when the lock request would execute, the timer is cancelled or the lock command is withheld until the ajar condition clears; the door ajar telltale is on | `SCN-BODY-DOOR-022`; exact handling is an OEM choice |
| Failure handling | Each lock command uses E2E protection and up to 3 attempts (illustrative); if no door module confirms lock, no unlock fallback is sent, a DTC is stored and the driver sees no lock feedback | `IF-BCM-DOOR-001`, `IF-BCM-DOOR-002` |

### 6.2 Sequence

```mermaid
sequenceDiagram
    participant USR as Driver with key fob
    participant KEY as Keyless ECU and antennas
    participant DOOR as SWC-BCM-DOOR
    participant DDM as Door modules
    participant LIGHT as SWC-BCM-LIGHT
    participant PWR as SWC-BCM-PWR
    Note over USR,DDM: Parked, ACC or RUN active, driver door opened and closed, all doors closed
    USR->>USR: Walks away with key fob
    KEY-->>DOOR: IF-BCM-DOOR-004 all fobs left interior zone
    DOOR->>DOOR: Start walk-away timer, target 2 s illustrative
    alt All doors closed and all fobs outside cabin
        DOOR->>DDM: IF-BCM-DOOR-001 lock all doors with E2E
        DDM-->>DOOR: IF-BCM-DOOR-002 locked, ajar clear
        DOOR->>LIGHT: Lock feedback hazard flash request
        DOOR->>DOOR: Arm alarm and publish state on IF-BCM-DOOR-005
        DOOR->>PWR: Withdraw local network request when no other request remains
    else Fob detected inside cabin or door ajar
        DOOR->>DOOR: Cancel walk-away timer and keep doors unlocked
        DOOR->>DOOR: Request door ajar or fob-in-cabin warning via IF-BCM-DOOR-005
    else Lock not acknowledged before timeout
        DOOR->>DDM: Retry lock command, up to 3 attempts total
        DOOR->>DOOR: Store lock feedback DTC, keep alarm disarmed
    end
```

### 6.3 Related sequences and body scenarios

- **Normal walk-away locking** (`SCN-BODY-DOOR-021`): driver parks, exits, closes the door and walks away with the fob; the fob leaves the interior zone, the BCM starts the lock timer, the 2 s target elapses with all doors closed, the lock command is confirmed and hazard feedback flashes.
- **Boundary/fault** (`SCN-BODY-DOOR-022`): the fob remains in the cabin or a door is ajar; the BCM cancels walk-away locking, does not lock, and the driver is warned. The matching SWC-level records are `SCN-BCM-DOOR-002` and `SCN-BCM-DOOR-003` in [SWC-BCM-DOOR.md](swcs/SWC-BCM-DOOR.md).
- **Feature spec:** the walk-away-locking feature is specified in [specs/001-walk-away-locking/](../../specs/001-walk-away-locking/spec.md) (with V-Model artifacts under `specs/001-walk-away-locking/v-model/`); the BCM requirements in [SWC-BCM-DOOR.md](swcs/SWC-BCM-DOOR.md) provide the SWC-level allocation it refines. Automatic light control (`REQ-BODY-EXT-011`, `SCN-BODY-EXT-012`) is specified in [specs/002-auto-light-control/](../../specs/002-auto-light-control/v-model/requirements.md) and allocated to [SWC-BCM-LIGHT.md](swcs/SWC-BCM-LIGHT.md).

## 7. Sleep/Wake Current Flow

The diagram shows the current drawn from the battery across a complete sleep-wake-run-sleep cycle. Current values are illustrative and repeat the budget in section 2.2.

```mermaid
sequenceDiagram
    participant BAT as Battery KL30
    participant SBC as SBC and transceivers
    participant MCU as MCU and SWCs
    participant BUS as CAN FD and LIN buses
    participant LOAD as Switched body loads
    Note over BAT,LOAD: SLEEP - BCM about 70 to 100 uA illustrative
    BAT->>SBC: Wake event - door handle, RKE, CAN wake frame or charging
    SBC->>MCU: Enable core supply and release reset
    Note over MCU: Boot current about 80 to 200 mA for up to 100 ms illustrative
    MCU->>MCU: Self-test, restore NVM, initialise SWCs
    SBC->>BAT: Supply current step from sleep to wake level
    MCU->>BUS: Join CAN network, wake LIN slaves
    MCU->>LOAD: Enable only requested functions, outputs start in safe state
    Note over BAT,LOAD: RUN - BCM about 150 to 350 mA plus switched loads illustrative
    MCU->>SBC: Request shutdown after power mode release
    SBC->>MCU: Hold regulated supply during NVM save
    MCU->>BUS: LIN go-to-sleep, release CAN NM
    MCU->>SBC: Enter low-power mode
    SBC->>MCU: Remove core supply, keep wake circuits
    SBC->>BAT: Supply current returns to sleep level
    Note over BAT,LOAD: SLEEP - back to about 70 to 100 uA illustrative
```

**Sequencing notes.**

- The largest current step is the transition from SLEEP to WAKE (about 70 to 100 uA to 80 to 200 mA, a factor of roughly 1000, illustrative). The SBC regulator and decoupling must handle this step without a supply dip that resets the MCU or disturbs other KL30 consumers.
- The wake pulse length must fit the 100 ms readiness target (`REQ-BODY-SYS-003`). If the boot phase exceeds the target, the current pulse is longer and the quiescent-current average rises with each wake event.
- LIN slaves are woken only when a function needs them. Waking all LIN slaves for every CAN-originated event wastes current; `SWC-BCM-PWR` should wake LIN segments selectively.
- If the vehicle sleeps and wakes repeatedly because of a misbehaving node, the BCM DTC memory records the wake reason and count where configured; the problem pattern [PP-BODY-001](../../book/07-problem-patterns/PP-BODY-001-door-module-repeated-wake.md) and [PP-BODY-006](../../book/07-problem-patterns/PP-BODY-006-quiescent-current-drain-lin-sleep.md) describe related failure modes.

## 8. Diagnostics and Fault Handling

Diagnostic services, DTC lifecycle, routines and update coordination are owned by [SWC-BCM-DIAG](swcs/SWC-BCM-DIAG.md) (UDS per ISO 14229-1:2026, [ISO](https://www.iso.org/standard/87962.html), accessed 2026-12-25). The BCM-specific working aspects are:

| Topic | Working concept |
|---|---|
| DTC storage | Events are debounced in DEM; on confirmation a snapshot is stored with battery voltage, vehicle speed, power mode, board temperature and wake reason where available ([AUTOSAR DEM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf), accessed 2026-12-25; `REQ-BODY-SYS-013`) |
| DTC classes | Lighting (sensor invalid, lamp feedback fault), access (RF authentication failure, lock feedback mismatch, alarm trigger), wiper (stall, position loss, RLS timeout), power (undervoltage, overvoltage, wake/sleep anomaly), communication (CAN bus-off, frame timeout, E2E failure, LIN slave timeout), internal (watchdog reset, NVM/coding error, voltage reference) |
| DTC identifiers | OEM-assigned; no hexadecimal DTC numbers are invented in this repository until a diagnostic specification exists |
| Healing and aging | Per DEM configuration and `REQ-BODY-SYS-013`; clearing (0x14) requires authentication where configured and does not reset learning values unless requested |
| Actuator tests and routines | Lamp test, wiper service routine, washer pump test, lock/unlock test and LIN slave check run only in extended session with SecurityAccess (0x27) or Authentication (0x29), vehicle standstill and supply voltage in the valid range (`REQ-BODY-SYS-014`) |
| Keep-awake | An active non-default diagnostic session keeps the BCM and network awake; S3 timeout or session end releases the network so the BCM can sleep (`REQ-BODY-SYS-015`, `REQ-BODY-SYS-023`) |
| Update | Software update runs only in safe standstill with sufficient voltage; outputs stay safe, package authenticity is verified before activation, and rollback is supported (`REQ-BODY-SYS-030`; UNECE R156, [UNECE](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update), accessed 2026-12-25) |
| Voltage-dependent behaviour | Diagnostic requests that require NVM writes or flash operations are rejected when KL30 is outside the valid window; DTC storage of the undervoltage event itself is preserved as far as the NVM brown-out behaviour allows |

## 9. Environmental and Thermal Considerations

| Aspect | Requirement / assumption | Source |
|---|---|---|
| Operating supply voltage | 9 V to 16 V for passenger-compartment ECUs at all specified temperatures (code C) | `REQ-BODY-SYS-006`; ISO 16750-2:2023 ([ISO](https://www.iso.org/standard/76119.html), accessed 2026-12-25) |
| Supply transients | Load dump, overvoltage, reverse polarity and cold-crank profiles with defined functional status | `REQ-BODY-SYS-008`, `REQ-BODY-SYS-009`; ISO 16750-2:2023 |
| Operating temperature | -40 degC to +65 degC minimum for passenger-compartment mounting (code C); higher classes if mounted in a door or exterior location | `REQ-BODY-SYS-011`; ISO 16750-4:2023 ([ISO](https://www.iso.org/standard/77580.html), accessed 2026-12-25) |
| EMC | Vehicle-level EMC type approval per UN Regulation No. 10; no spurious output changes under radiated or conducted disturbance | `REQ-BODY-SYS-010`; UN R10 ([EUR-Lex](https://eur-lex.europa.eu/eli/reg/2026/2583/oj/eng), accessed 2026-12-25) |
| Power dissipation | Illustrative 1 to 2 W in RUN for MCU, SBC, transceivers and drivers; the load drivers dominate if pumps or telltales are energised | Engineering assumption; confirm by thermal calculation on the selected board |
| Thermal protection | Board temperature monitored through ADC; above a threshold (illustrative 105 degC) non-essential loads are shed and a DTC is stored; lamp/pump over-temperature is reported by the driver devices | Engineering assumption |

## 10. Open Questions and Assumptions

1. **Quiescent-current feasibility** - whether the 100 uA illustrative BCM allocation (`REQ-BODY-SYS-005`) can be met with a CAN FD partial-networking transceiver and RKE receiver on the BCM, or whether the allocation or the architecture must change.
2. **RKE receiver partitioning** - integrated in the BCM or in a separate keyless ECU; affects sleep current, wake latency and security boundary.
3. **CAN selective wake** - whether the BCM uses full partial networking (ISO 11898-2 selective wake frame with mask/CRC) or only bus wake, and who owns the wake-up frame definition.
4. **Walk-away locking timer** - confirm the 2 s value, whether a departure window is needed, and how the system behaves when two fobs are present (one in cabin, one outside).
5. **Cold-crank and reset thresholds** - actual regulator reset threshold, brown-out behaviour of NVM, and whether the BCM must survive a crank without reset on the target platform.
6. **LIN wake policy** - which LIN slaves are woken for which events, and the go-to-sleep confirmation timeout.
7. **SBC and MCU selection** - exact part numbers, memory sizes, and whether the safety island is inside the MCU or the SBC.
8. **OEM communication matrix** - CAN FD frame IDs, cycle times, E2E profiles, LIN frame schedules and timeouts (all marked illustrative in this repository).
9. **DTC and diagnostic data** - OEM DTC numbers, snapshot data elements and routine identifiers.
10. **ASIL allocation** - body HARA confirmation of the illustrative ASIL A/B tags in the SWC pages.

## 11. References and Reality Cross-Check

### References

- [Infineon AURIX TC3xx product family](https://www.infineon.com/products/microcontroller/32-bit-tricore/aurix-tc3xx) (accessed 2026-12-25).
- [AUTOSAR SWS ECU State Manager, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_ECUStateManager.pdf) (accessed 2026-12-25).
- [AUTOSAR SWS Diagnostic Event Manager, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) (accessed 2026-12-25).
- [AUTOSAR SWS Diagnostic Communication Manager, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) (accessed 2026-12-25).
- [AUTOSAR SWS CAN Network Management, R20-11](https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_CANNetworkManagement.pdf) (accessed 2026-12-25).
- [ISO 16750-2:2023 electrical loads](https://www.iso.org/standard/76119.html) (accessed 2026-12-25).
- [ISO 11898-2:2026 CAN high-speed PMA with selective wake-up](https://www.iso.org/standard/90697.html) (accessed 2026-12-25).
- [ISO 14229-1:2026 UDS application layer](https://www.iso.org/standard/87962.html) (accessed 2026-12-25).
- [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) (accessed 2026-12-25).
- [UNECE Regulation No. 156 (software update)](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update), [UNECE Regulation No. 155 (cybersecurity)](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security), [UN Regulation No. 10 (EMC, EUR-Lex)](https://eur-lex.europa.eu/eli/reg/2026/2583/oj/eng), [ISO 16750-4:2023](https://www.iso.org/standard/77580.html) (accessed 2026-12-25).
- [LIN standards](https://lin-cia.org/standards) (accessed 2026-12-25).
- Repository pages: [power modes](../../book/01-vehicle-ee-architecture/power-modes.md), [body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md), [body traceability](../../book/02-domains/body/04-requirements/traceability.md), [problem pattern PP-BODY-001](../../book/07-problem-patterns/PP-BODY-001-door-module-repeated-wake.md), [problem pattern PP-BODY-006](../../book/07-problem-patterns/PP-BODY-006-quiescent-current-drain-lin-sleep.md).

### Reality cross-check

| Claim | Reality / source | Notes |
|---|---|---|
| Keeping a wake-capable CAN FD node under 100 uA is difficult | CAN FD partial-networking transceivers in low-power listening mode draw current in the hundreds of microamps range according to the application note cited in the repository [power modes](../../book/01-vehicle-ee-architecture/power-modes.md) page (accessed 2026-12-25); ISO 11898-2:2026 defines selective wake-up behaviour ([ISO 11898-2:2026](https://www.iso.org/standard/90697.html), accessed 2026-12-25) | This is why the sleep budget sums to 70 to 270 uA and why the 100 uA allocation is flagged as the top open question; the illustrative budget in `REQ-BODY-SYS-005` must be confirmed by measurement |
| Wake latency is dominated by boot, self-test and NVM restore | AUTOSAR EcuM defines startup phases and the OS start sequence ([AUTOSAR EcuM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_ECUStateManager.pdf), accessed 2026-12-25); a 100 ms readiness target is plausible only with a fast boot path and deferred non-critical initialisation | The phase split in section 4 is an illustrative allocation, not a measured trace |
| Walk-away locking depends on interior fob localisation, not on a single range measurement | The body access requirements make walk-away locking conditional on all fobs leaving the interior detection zone and all doors being closed ([body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md), `REQ-BODY-DOOR-014`); `Task.md` fixes the 2 s illustrative delay | Keyless localisation performance, relay-attack resistance (`REQ-BODY-SYS-017`) and low-frequency antenna coverage are keyless-ECU responsibilities the BCM relies on |
| Sleeping ECUs still age the battery through many small loads | The repository [power modes](../../book/01-vehicle-ee-architecture/power-modes.md) page summarises wake-capable SBC architectures and quiescent-current measurement practice; at 100 uA a 30-day park draws 72 mAh, at 300 uA 216 mAh (arithmetic example, illustrative) | Arithmetic example only; real vehicles add self-discharge, telematics and other ECUs |
