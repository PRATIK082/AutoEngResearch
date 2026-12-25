# ECU-BODY-DDM: Body Door Module (LIN Slave)

**ECU ID:** `ECU-BODY-DDM` | **Domain:** Body | **Version:** Draft Wave C baseline, 2026-12-25
**Owned SWCs:** [SWC-DDM-LOCK](swcs/SWC-DDM-LOCK.md), [SWC-DDM-WIN](swcs/SWC-DDM-WIN.md), [SWC-DDM-MIR](swcs/SWC-DDM-MIR.md), [SWC-DDM-DIAG](swcs/SWC-DDM-DIAG.md)

## 1. Role and Scope

`ECU-BODY-DDM` is an illustrative body door module that combines the electrical functions of one vehicle side door in a single LIN slave ECU: latch position sensing (ajar, primary/half latch, secondary/full latch, switch debounce), lock/unlock and deadlock actuation, child-lock enforcement, power-window control with one-touch auto-up/auto-down and anti-pinch obstacle reversal, exterior mirror X/Y adjustment, power fold/unfold with auto-fold on lock, mirror heater and position feedback, and UDS diagnostics over LIN routed through the BCM/gateway. The module is a **LIN 2.2A slave** on the vehicle's body LIN sub-bus, where the BCM is LIN master and gateway to the CAN FD/Ethernet backbone; it is also the **LIN master of a local private LIN sub-bus** that connects smart window/mirror motor nodes, the latch switch node and the local switch panel, while critical fast signals (Hall sensors, motor current, position potentiometers, latch switch contacts) remain hardwired (illustrative partitioning - see [architecture.md](architecture.md)). The representative vehicle-level feature is the local execution of walk-away locking: the BCM authenticates the key fobs and confirms that all key fobs left the interior zone and all doors are closed, then sends the walk-away lock command over LIN; the DDM checks its own local latch state, drives the lock actuator and confirms the result (`REQ-BODY-DOOR-014`, ASIL QM, scenarios `SCN-BODY-DOOR-021` and `SCN-BODY-DOOR-022`).

**In scope:** latch and door-ajar state sensing; lock, unlock and deadlock actuation; child lock; window manual/one-touch control, anti-pinch reversal, position learning, thermal/stall protection; mirror adjust/fold/heater/position feedback; local DTC memory, UDS server, actuator tests and production EOL routines.

**Out of scope (owned elsewhere):** key-fob authentication, interior/exterior localisation, relay/replay defence and alarm policy (BCM access-and-security function); vehicle-level lock policy, telltale and driver warnings (BCM); soft-close cinching and powered sliding door control (`REQ-BODY-DOOR-004` to `REQ-BODY-DOOR-006` are not implemented by this side-door DDM baseline); other doors; OTA campaign management (gateway/OTA master).

| Feature | Body domain page | Requirement block | Scenario block | DDM allocation |
|---|---|---|---|---|
| Door control / central locking, latch, child lock, ajar | [door-control.md](../../book/02-domains/body/03-functions/door-control.md) | `REQ-BODY-DOOR-001` to `REQ-BODY-DOOR-010` | `SCN-BODY-DOOR-001` to `SCN-BODY-DOOR-010` | SWC-DDM-LOCK (001, 002, 003, 007, 008, 009, 010); 004-006 (soft close, powered sliding door) not in this baseline |
| Access and security / walk-away locking and lock commands | [access-and-security.md](../../book/02-domains/body/03-functions/access-and-security.md) | `REQ-BODY-DOOR-011` to `REQ-BODY-DOOR-030`, especially `REQ-BODY-DOOR-014` | `SCN-BODY-DOOR-021` to `SCN-BODY-DOOR-030` | SWC-DDM-LOCK command execution, walk-away lock, deadlock, confirmation; BCM owns key authentication and policy |
| Window control / one-touch, anti-pinch, child lock, thermal | [window-control.md](../../book/02-domains/body/03-functions/window-control.md) | `REQ-BODY-WIN-001` to `REQ-BODY-WIN-010` | `SCN-BODY-WIN-001` to `SCN-BODY-WIN-005` | SWC-DDM-WIN; related feature spec [specs/003-anti-pinch-window](../../specs/003-anti-pinch-window/v-model/requirements.md) |
| Mirror control / adjust, fold, heater, feedback | [mirror-control.md](../../book/02-domains/body/03-functions/mirror-control.md) | `REQ-BODY-MIR-001` to `REQ-BODY-MIR-010` | `SCN-BODY-MIR-001` to `SCN-BODY-MIR-005` | SWC-DDM-MIR (driver/passenger variants with mirror hardware) |
| Diagnostics, E2E, power modes | [requirements-catalogue.md](../../book/02-domains/body/04-requirements/requirements-catalogue.md) (`REQ-BODY-SYS-*`) | `REQ-BODY-SYS-001` to `REQ-BODY-SYS-030` | `SCN-BODY-SYS-001` to `SCN-BODY-SYS-030` | SWC-DDM-DIAG + all SWCs |

**System context block diagram:**

```mermaid
flowchart LR
    GW["Gateway / CAN FD and Ethernet backbone"]
    BCM["BCM - body controller, LIN master, access and security"]
    subgraph DDM["ECU-BODY-DDM - one door module"]
        LOCK["SWC-DDM-LOCK"]
        WIN["SWC-DDM-WIN"]
        MIR["SWC-DDM-MIR"]
        DIAG["SWC-DDM-DIAG"]
        MCU["MCU, SBC, H-bridges, LIN transceivers"]
        LOCK --> MCU
        WIN --> MCU
        MIR --> MCU
        DIAG --> MCU
    end
    PLIN["Private LIN sub-bus"]
    ACT["Latch switches, lock actuator, window motor and Hall, mirror motors, heater, position sensors"]
    NODE["Smart motor nodes, latch switch node, local switch panel"]

    GW --- BCM
    BCM ---|"Body LIN 2.2A - DDM is slave"| DDM
    DDM ---|"Private LIN - DDM is master"| PLIN
    PLIN --- NODE
    DDM ---|"Hardwired PWM, Hall, current sense, switch inputs"| ACT
```

**Cross-ECU walk-away locking sequence (BCM to DDM):**

```mermaid
sequenceDiagram
    participant KEY as Key fobs and interior detection
    participant BCM as BCM - LIN master and gateway
    participant LIN as Body LIN 2.2A
    participant DDM as ECU-BODY-DDM
    participant ACT as Lock actuator and latch switches
    participant MIR as Mirror fold motors

    KEY->>BCM: all key fobs outside interior zone, all doors closed
    BCM->>BCM: authenticate fobs and confirm closure per REQ-BODY-DOOR-014
    BCM->>LIN: DDM_LockCmd WalkAwayLockReq = 1, counter n, CRC
    LIN->>DDM: frame 0x20 at scheduled slot, E2E check
    DDM->>DDM: validate E2E, freshness, local latch FULLY_LATCHED
    DDM->>ACT: drive lock actuator for up to 350 ms
    ACT-->>DDM: end-of-travel current signature
    DDM->>LIN: DDM_DoorStatus LOCKED, LockResult OK, counter n
    LIN->>BCM: frame 0x21 at scheduled slot, E2E check
    BCM->>BCM: confirm lock within 2 s budget and trigger feedback
    DDM->>MIR: P-LockState LOCKED triggers auto-fold
    Note over BCM,DDM: If the local latch is ajar or a handle is pulled, DDM vetoes with LockResult VETO_AJAR and BCM must not confirm walk-away lock
```

The detailed DDM-local execution sequence is in [SWC-DDM-LOCK](swcs/SWC-DDM-LOCK.md) section 4; the door state machine is in [SWC-DDM-LOCK](swcs/SWC-DDM-LOCK.md) section 3 (door-module implementation view, aligned with the domain state machine in [door-control.md](../../book/02-domains/body/03-functions/door-control.md)).

## 2. Variants and Hardware Baseline

| Variant | Microcontroller / SoC | Memory | Safety | Typical Use |
|---|---|---|---|---|
| `DDM-DR` (driver door, full feature) | Arm Cortex-M4F class automotive MCU, 80 MHz to 120 MHz (illustrative) + SBC with window watchdog and wake logic | 1 MB flash, 128 KB SRAM, 16 KB emulated EEPROM/NVM (illustrative) | ASIL B capable for anti-pinch and lock-state supervision (illustrative, pending HARA); QM functions isolated | Driver door: lock, window, mirror adjust/fold/heater, mirror switch panel, private LIN master, diagnostics |
| `DDM-FP` (front passenger door) | Same MCU family, reduced pin count | 512 KB flash, 64 KB SRAM (illustrative) | ASIL B capable for window anti-pinch (illustrative) | Lock, window, optional passenger mirror; no driver switch panel |
| `DDM-RR` / `DDM-RL` (rear doors) | Same MCU family, reduced pin count | 512 KB flash, 64 KB SRAM (illustrative) | ASIL B capable for window anti-pinch (illustrative) | Lock, window, electric child lock (rear), no mirror |

- **Power supply:** KL30 (battery positive) and GND from the door harness; no dedicated KL15 wire on the DDM - the power mode (OFF, ACC, RUN, SLEEP) is received from the BCM over the body LIN schedule (engineering assumption). Supply operating window 9 V to 16 V at the ECU terminals for full function (illustrative, aligned with `REQ-BODY-DOOR-009` and `REQ-BODY-SYS-006`), with survival of cold crank, load dump and reverse polarity per `REQ-BODY-SYS-006` to `REQ-BODY-SYS-009` (ISO 16750-2 context).
- **Wake sources:** LIN bus wake-up pulse from the BCM (dominant pulse of 250 us to 5 ms per LIN 2.2A), local latch/handle switch wake input, and wake from the private LIN/latch switch node; all wake inputs are glitch-filtered and wake-capable (10 ms qualification, illustrative).
- **Transceivers:** one LIN 2.2A slave transceiver for the body LIN bus and one LIN master transceiver for the local private LIN sub-bus (illustrative); no CAN transceiver on the DDM - CAN FD frames in [door-control.md](../../book/02-domains/body/03-functions/door-control.md) are terminated at the BCM and mapped to the LIN PDUs in [architecture.md](architecture.md). This bus-allocation difference is an explicit open item (section 9).
- **Actuator drives:** window motor H-bridge (2 half-bridges or integrated smart bridge, 20 kHz PWM illustrative), lock motor H-bridge/relay pair, mirror X/Y/fold H-bridges and mirror heater MOSFET/relay, all current-sensed with hardware pull-downs that keep every output off during reset (illustrative). Hardware baseline details, pin budget and thermal margins are in [working-concept.md](working-concept.md).
- **LIN bus characteristics (normative context):** LIN is a single-wire, single-master bus with up to 16 slaves, 8-byte frames and a maximum bit rate of 20 kbit/s (19.2 kbit/s typical) ([LIN 2.2A specification](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf); [Microchip LIN overview](https://developerhelp.microchip.com/xwiki/bin/view/applications/lin/overview/)).

## 3. Inputs, Outputs, and Network Interfaces

| Interface | Type | Signals / Services | Counterpart | Notes |
|---|---|---|---|---|
| Body LIN (LIN 2.2A, ISO 17987 series) | Bus, DDM is slave | `DDM_LockCmd` (frame `0x20`), `DDM_DoorStatus` (`0x21`), `DDM_WinCmd` (`0x22`), `DDM_WinStatus` (`0x23`), `DDM_MirCmd` (`0x24`), `DDM_MirStatus` (`0x25`); diagnostic frames `0x3C`/`0x3D` (frame IDs illustrative) | BCM (LIN master and gateway) | 19.2 kbit/s, 10 ms schedule tick, 20 ms command/status cycle, 50 ms mirror status (illustrative); E2E Profile 1; command timeout 100 ms (illustrative); full PDU and schedule tables in [architecture.md](architecture.md) |
| Private LIN sub-bus | Sub-bus, DDM is master | Local window motor node command/status, mirror motor node command/status, latch switch node status, local switch panel inputs (frames `0x30` to `0x35`, illustrative) | Door-local smart motor nodes, latch switch node, switch panel | 19.2 kbit/s, local schedule; used for signals not hardwired; private LIN has no gateway access |
| Hardwired sensor inputs | IO | Latch switches (primary/half, secondary/full, ajar), handle release switches, child-lock feedback, window Hall A/B, motor current sense (lock, window, mirror), mirror position potentiometer/encoder, supply voltage, board thermistor | Latch, handle, Hall sensors, current-sense amplifiers, SBC | 10 ms latch sampling with 20 ms debounce; 1 ms current sampling for window anti-pinch; Hall edge capture interrupt |
| Hardwired actuator outputs | IO | Window H-bridge PWM, lock H-bridge/relays, mirror X/Y/fold H-bridges, mirror heater MOSFET/relay, wake request to SBC | Window motor, lock actuator, mirror motors, heater | All outputs default off on reset; current-limited and current-monitored |
| Diagnostic interface | via body LIN | UDS over LIN (UDSonLIN, ISO 14229-7) routed by the BCM/gateway: `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x2E`, `0x31`, `0x3E` (see [SWC-DDM-DIAG](swcs/SWC-DDM-DIAG.md)) | External tester via BCM/gateway | P2Server_max 50 ms default, NRC `0x78` + P2*Server_max 5000 ms, S3Server 5000 ms (ISO 14229-1 defaults) |
| Power | Power | KL30, GND | Fuse box / door harness | Fuse 40 A module supply (illustrative); sleep current target 150 uA at 12 V (illustrative); see [working-concept.md](working-concept.md) |

The LIN schedule, PDU signal layouts, checksum/E2E configuration and timeout supervision are explained in [architecture.md](architecture.md) section 4 and section 5. The body-domain interface and diagnostic pages are being authored in parallel under `book/02-domains/body/06-interfaces/` and `book/02-domains/body/07-diagnostics/`; this ECU page links to the repository platform diagnostics pages [uds-services.md](../../book/03-platform/diagnostics/uds-services.md) and [dtc-and-dem.md](../../book/03-platform/diagnostics/dtc-and-dem.md) in the meantime.

## 4. Software Architecture Overview

- **Runtime:** AUTOSAR Classic Platform (R20-11 or later, illustrative) with RTE, Com/LinIf/LinSM/LinTp, DCM, DEM, NvM, WdgM, EcuM, IoHwAb and the AUTOSAR E2E library; a bare-metal C implementation with a static cyclic executive and the same SWC boundaries is a valid cost-reduced alternative (engineering assumption). No Adaptive AUTOSAR and no dynamic memory.
- **Application SWCs:** [SWC-DDM-LOCK](swcs/SWC-DDM-LOCK.md) (latch, lock, deadlock, child lock, walk-away lock execution), [SWC-DDM-WIN](swcs/SWC-DDM-WIN.md) (window control and anti-pinch), [SWC-DDM-MIR](swcs/SWC-DDM-MIR.md) (mirror adjust, fold, heater, position feedback), [SWC-DDM-DIAG](swcs/SWC-DDM-DIAG.md) (UDS server, DTC memory, fault collection, EOL routines).
- **Scheduling:** 1 ms motor-control/anti-pinch task, 10 ms latch debounce and application state task, 20 ms LIN communication task, 50/100 ms status and thermal task, background diagnostic/NvM task; Hall edge capture and ADC current sampling via interrupts/DMA. Budgets and the detailed block diagram are in [architecture.md](architecture.md) section 6.
- **Cross-SWC interactions:** `SWC-DDM-LOCK` publishes `LockState`/`DeadlockState` to `SWC-DDM-MIR` (`IF-DDM-MIR-006`) for auto-fold on lock and unfold on unlock; `SWC-DDM-LOCK` publishes `ChildLockState` to `SWC-DDM-WIN` (`IF-DDM-WIN-007`) for rear-window inhibit; all three actuator SWCs publish `FaultEvent` to `SWC-DDM-DIAG` (`IF-DDM-DIAG-002`); `SWC-DDM-DIAG` publishes the diagnostic session/security state and `RoutineRequest` to the actuator SWCs (`IF-DDM-DIAG-003`, `IF-DDM-DIAG-004`).

**Software block diagram:**

```mermaid
flowchart LR
    subgraph SW["Application SWCs on ECU-BODY-DDM"]
        LOCK["SWC-DDM-LOCK - latch, lock, deadlock, child lock, walk-away lock"]
        WIN["SWC-DDM-WIN - window control and anti-pinch"]
        MIR["SWC-DDM-MIR - mirror adjust, fold, heater"]
        DIAG["SWC-DDM-DIAG - UDS, DTC, EOL routines"]
    end
    subgraph BSW["Classic AUTOSAR BSW and MCU"]
        COM["Com, LinIf, LinTp, E2E"]
        IOC["IoHwAb: ADC, PWM, DIO, input capture"]
        NVM["NvM, DEM, DCM, WdgM, EcuM"]
        LINB["Body LIN slave transceiver"]
        LINP["Private LIN master transceiver"]
    end
    BCM["BCM - LIN master and gateway"]
    ACT["Actuators and sensors"]

    BCM -->|"Body LIN frames 0x20 to 0x25, 0x3C, 0x3D"| LINB
    LINB --> COM
    COM --> LOCK
    COM --> WIN
    COM --> MIR
    COM --> DIAG
    LOCK --> MIR
    LOCK --> WIN
    LOCK --> DIAG
    WIN --> DIAG
    MIR --> DIAG
    DIAG --> LOCK
    DIAG --> WIN
    DIAG --> MIR
    COM --> LINP
    LINP -->|"Private LIN frames 0x30 to 0x35"| ACT
    IOC --> ACT
    LOCK --> IOC
    WIN --> IOC
    MIR --> IOC
    IOC --> NVM
    COM --> NVM
```

## 5. Power Modes, Startup, and Shutdown

| Mode | Entry | Active functions | Typical current at 13.5 V (illustrative) | Exit |
|---|---|---|---|---|
| `OFF` / `SLEEP` | SBC low-power mode after LIN Go-to-Sleep or bus idle | Wake logic only: LIN wake receiver, latch/handle wake comparator, SBC timer | 150 uA target for the whole DDM (illustrative) | LIN wake-up pulse, latch/handle wake edge, SBC timer wake during diagnostic keep-alive |
| `STARTUP` | Wake event, SBC releases reset | Clock/PLL start, RAM/ROM/CRC self-test, NvM state read, switch qualification, first LIN status frames | 30 to 50 mA average during startup (illustrative) | First valid status frames sent and application state reconstructed -> `RUN` |
| `RUN` | Startup complete, LIN schedule active | All SWCs active; drives only on request; periodic status frames | 40 to 70 mA logic baseline plus actuator loads (illustrative) | Vehicle sleeps and BCM sends Go-to-Sleep frame `0x3C` (`00 FF ...`) |
| `SLEEP-PREP` | Go-to-Sleep frame received or bus idle for about 4 s | Stop all drives, complete NVM writes, send private LIN Go-to-Sleep, disable H-bridges | Decays to sleep current | SBC power-down -> `OFF` / `SLEEP` |
| `DIAG` (within RUN) | UDS extended session over LIN via gateway | Application remains active except during bounded actuator/EOL routines | Same as `RUN` plus active loads | Session timeout (S3Server 5000 ms default) or `0x10 0x01` |

- **LIN sleep/wake rules (normative context):** the LIN master stops the schedule and sends the Go-to-Sleep command in diagnostic master request frame `0x3C` (first data byte `0x00`, remaining bytes `0xFF`); slaves must be prepared to sleep after about 4 s of bus inactivity and must transition to sleep no later than 10 s after bus inactivity; a dominant pulse of 250 us to 5 ms is a valid wake-up request ([Twincomm - LIN sleep and wake-up](https://twincomm.nl/en/know-how/lin/sleepmode/); [LIN 2.2A specification](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf)). The DDM must not hold the body LIN bus dominant and must leave the bus passive in sleep.
- **Startup target:** first E2E-protected status frames (`DDM_DoorStatus`, `DDM_WinStatus`, `DDM_MirStatus`) within 100 ms of wake-up, debounced latch state qualified within 150 ms (both illustrative; timing table in [working-concept.md](working-concept.md) section 5). On wake, the SWCs reconstruct lock, window position and mirror fold state from CRC-protected NVM and the live switches before accepting any command (`REQ-DDM-LOCK-017`, `REQ-DDM-WIN-009`, `REQ-DDM-MIR-015`).
- **Shutdown sequence:** on Go-to-Sleep or sleep preparation, all motor/heater drives are switched off first, NVM writes are completed (50 ms budget, illustrative), the private LIN schedule is stopped and a private LIN Go-to-Sleep is issued, then the SBC is asked to enter low-power mode. Wake sources remain armed and filtered. Diagnostics can wake the DDM through LIN traffic routed by the BCM; the gateway must keep the target awake during a diagnostic session.
- **Quiescent current:** the DDM sleep target is 150 uA at 13.5 V and 23 degC (illustrative), chosen so that several LIN slaves fit the 20 to 50 mA vehicle parked-current budget cited in [`PP-BODY-006`](../../book/07-problem-patterns/PP-BODY-006-quiescent-current-drain-lin-sleep.md). The budget and verification conditions are in [working-concept.md](working-concept.md) section 2.

## 6. Safety and Security

**Safety context (illustrative, HARA per `REQ-BODY-SYS-024` and `REQ-BODY-SYS-025`):**
- **Anti-pinch (ASIL B illustrative, pending HARA):** the window anti-pinch chain in `SWC-DDM-WIN` (`REQ-DDM-WIN-004` to `REQ-DDM-WIN-009`, `REQ-DDM-WIN-018` to `REQ-DDM-WIN-020`) is the highest-criticality function on the DDM. Normative basis: closing force below 100 N and stop/reverse with reopening per FMVSS No. 118 S5.1/S5.2 and UN Regulation No. 21 paragraph 5.8 ([49 CFR 571.118](https://www.law.cornell.edu/cfr/text/49/571.118); [UN R21](https://unece.org/sites/default/files/2025-08/R021r2am4e.pdf)). Safe state: motor drive off; auto-up inhibited when the position flag or sensing chain is not trustworthy; reversal is computed locally from Hall and current sensing and cannot be bypassed by any LIN command.
- **Lock state and door ajar (ASIL A illustrative, pending HARA):** latch debounce/classification, ajar reporting and lock command validation (`REQ-DDM-LOCK-001` to `REQ-DDM-LOCK-004`) protect occupant containment and the walk-away lock anti-lock-in veto; the walk-away lock function itself is QM (`REQ-BODY-DOOR-014`) with security controls from the BCM.
- **Lock-state safe state:** lock actuator outputs off, last confirmed mechanical state held, deadlock never applied while a door is ajar/partially latched or the vehicle is moving, and mechanical interior/exterior release remains effective when not deadlocked (`REQ-DDM-LOCK-010`, `REQ-DDM-LOCK-018`).
- **Watchdog and monitoring:** SBC window watchdog plus AUTOSAR WdgM alive supervision of the 1 ms and 10 ms tasks; outputs are hardware pull-downs so reset or watchdog failure leaves every drive off; supply voltage monitoring with brown-out reset; RAM/ROM CRC self-test (`REQ-DDM-DIAG-020`).
- **Freedom from interference:** anti-pinch (ASIL B illustrative) and lock-state (ASIL A illustrative) code and data sit in memory-protected partitions (MPU) with timing protection; QM convenience functions (auto-down, mirror, child-lock gate) are isolated per `REQ-BODY-SYS-026`. Safety-related LIN signals are protected with AUTOSAR E2E (`REQ-BODY-SYS-021`); E2E profiles provide CRC, alive counter, Data ID and receiver timeout supervision ([AUTOSAR E2E Protocol R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf)).

**Security context (ISO/SAE 21434, UNECE R155/R156):**
- **Externally reachable paths:** the DDM has no direct external interface; all commands arrive over the body LIN bus through the BCM/gateway and all diagnostics are routed by the BCM. Key-fob authentication, localisation, relay/replay/jamming defence and authentication of external commands are owned by the BCM access-and-security function (`REQ-BODY-SYS-017`, `REQ-BODY-SYS-019`); the DDM trusts the BCM as its LIN master and validates signal integrity (E2E) and range/state preconditions. This trust boundary must be documented in the TARA.
- **Diagnostic surface:** write, routine, actuator-test and DTC-clear services require extended session plus SecurityAccess (`0x27`) or the OEM authentication service (`0x29`) where available, with NVM-backed attempt counter and lockout, no default production keys; gateway diagnostic routing is filtered and rate-limited (`REQ-BODY-SYS-014`; [UDS services page](../../book/03-platform/diagnostics/uds-services.md)).
- **Secure boot and debug:** MCU secure boot with signed software image and production debug lock (`REQ-BODY-SYS-018`); firmware update through the BCM/gateway with rollback support and software-version readability (UN R156, ISO 24089 context, `REQ-BODY-SYS-030`).
- **Local veto is not a security control:** the anti-lock-in veto in `SWC-DDM-LOCK` (`REQ-DDM-LOCK-012`) protects against accidental lock-in and stale BCM data; it is a safety check, not an authentication mechanism.

## 7. Diagnostics and Update

- **Diagnostic transport:** UDS (ISO 14229-1) over LIN as UDSonLIN (ISO 14229-7) with the LIN transport layer; the DDM is a class III-style LIN diagnostic slave addressed by its NAD (`0x21` illustrative) and routed by the BCM/gateway from CAN/DoIP tester traffic. Diagnostic frames are the LIN master request frame `0x3C` and slave response frame `0x3D` ([ISO 14229-7:2022](https://www.iso.org/standard/81381.html); [py-uds - Diagnostics over LIN](https://uds.readthedocs.io/en/latest/pages/knowledge_base/lin.html)).
- **Supported services (illustrative OEM profile):** `0x10` DiagnosticSessionControl (default, extended, variant-dependent programming), `0x11` ECUReset, `0x14` ClearDiagnosticInformation, `0x19` ReadDTCInformation, `0x22` ReadDataByIdentifier, `0x27` SecurityAccess, `0x2E` WriteDataByIdentifier (variant coding), `0x31` RoutineControl (actuator tests, window position learn, mirror calibration, EOL), `0x3E` TesterPresent; optional `0x28`/`0x85`; bootloader services `0x34` to `0x37` only on programming-session variants. Timing defaults P2Server_max 50 ms, P2*Server_max 5000 ms (after NRC `0x78`), S3Server 5000 ms ([ISO 14229-1:2026](https://www.iso.org/standard/87962.html); repository [uds-services.md](../../book/03-platform/diagnostics/uds-services.md)).
- **DTC classes stored locally:** lock motor open/short/stall, window motor open/short/overcurrent, window Hall sensor and anti-pinch sensing/self-test faults, mirror adjust/fold/heater/position faults, latch switch plausibility, supply voltage out of range, NVM/configuration integrity, internal ECU (RAM/ROM/watchdog) and the generic lost-communication DTC `U0140` "Lost Communication With Body Control Module" (see [SWC-DDM-DIAG](swcs/SWC-DDM-DIAG.md) section 7), mapped to the body catalogue illustrative codes `U0140-87`, `B1A00`, `B1A01`, `B1A02`, `B1A03`, `B1A04`, `B1A10`, `B1A11-62`, `B0A10`, `B0C10`, `B0F01`, `B0B02`, `B0E01`, `P0562-00` ([body DTC catalogue](../../book/02-domains/body/07-diagnostics/dtc-catalogue.md)). DTC numbers in the SWC page are illustrative; final codes follow the OEM diagnostic specification / SAE J2012-DA. Snapshots, occurrence counters, aging and healing are stored in CRC-protected NVM (`REQ-BODY-SYS-013`; [dtc-and-dem.md](../../book/03-platform/diagnostics/dtc-and-dem.md)).
- **Production end-of-line:** `0x31` routines for self-test, coding write/readback, window position learn, mirror calibration, actuator tests and finalization (see [SWC-DDM-DIAG](swcs/SWC-DDM-DIAG.md) UC-DDM-DIAG-004).
- **Software update:** no over-the-air stack on the DDM; update is a BCM/gateway-orchestrated LIN firmware download (bootloader over `0x3C`/`0x3D`, programming session) with version readback and rollback handled at system level (UN R156; ISO 24089 context in `REQ-BODY-SYS-030`). Update requires security access and vehicle stationary conditions (engineering assumption).

## 8. SWC Inventory and Traceability

| SWC | Responsibility | Key SWC Requirements | Linked Body Requirements | Linked Body Scenarios |
|---|---|---|---|---|
| [SWC-DDM-LOCK](swcs/SWC-DDM-LOCK.md) | Latch sensing/debounce, lock/unlock/deadlock actuation, child lock, ajar reporting, walk-away lock execution and anti-lock-in veto, mechanical release handling | `REQ-DDM-LOCK-001` to `REQ-DDM-LOCK-018` | `REQ-BODY-DOOR-001`, `REQ-BODY-DOOR-002`, `REQ-BODY-DOOR-003`, `REQ-BODY-DOOR-007`, `REQ-BODY-DOOR-008`, `REQ-BODY-DOOR-009`, `REQ-BODY-DOOR-010`, `REQ-BODY-DOOR-011` to `REQ-BODY-DOOR-030` (especially `REQ-BODY-DOOR-014`), `REQ-BODY-SYS-002`, `-003`, `-006`, `-007`, `-013`, `-020`, `-021`, `-027` | `SCN-BODY-DOOR-001` to `SCN-BODY-DOOR-010`, `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022`, `SCN-BODY-SYS-002`, `-003`, `-006`, `-007`, `-013`, `-020`, `-021`, `-027` |
| [SWC-DDM-WIN](swcs/SWC-DDM-WIN.md) | Window command handling, manual/one-touch motion, anti-pinch detection/reversal, position learning, stall/thermal protection, child lock | `REQ-DDM-WIN-001` to `REQ-DDM-WIN-022` | `REQ-BODY-WIN-001` to `REQ-BODY-WIN-010` (especially `REQ-BODY-WIN-001`), `REQ-BODY-SYS-002`, `-003`, `-006`, `-007`, `-013`, `-020`, `-021`, `-027` | `SCN-BODY-WIN-001` to `SCN-BODY-WIN-005`, `SCN-BODY-SYS-002`, `-003`, `-006`, `-007`, `-013`, `-020`, `-021`, `-027` |
| [SWC-DDM-MIR](swcs/SWC-DDM-MIR.md) | Mirror X/Y adjust, fold/unfold, auto-fold on lock, heater, position feedback, fail-safe position | `REQ-DDM-MIR-001` to `REQ-DDM-MIR-015` | `REQ-BODY-MIR-001` to `REQ-BODY-MIR-010`, `REQ-BODY-DOOR-011` to `REQ-BODY-DOOR-030` (lock state for auto-fold), `REQ-BODY-SYS-002`, `-003`, `-006`, `-007`, `-013`, `-020`, `-021`, `-027` | `SCN-BODY-MIR-001` to `SCN-BODY-MIR-005`, `SCN-BODY-SYS-002`, `-003`, `-006`, `-007`, `-013`, `-020`, `-021`, `-027` |
| [SWC-DDM-DIAG](swcs/SWC-DDM-DIAG.md) | UDS server over LIN, DTC memory/snapshots/healing, fault collection (motor open/short, Hall), U0140-type lost communication, EOL routines | `REQ-DDM-DIAG-001` to `REQ-DDM-DIAG-020` | `REQ-BODY-SYS-012` to `REQ-BODY-SYS-016`, `-018`, `-020`, `-027`, `-029`, `REQ-BODY-WIN-002`, `REQ-BODY-WIN-007` | `SCN-BODY-SYS-012` to `SCN-BODY-SYS-016`, `-018`, `-020`, `-027`, `-029`, `SCN-BODY-WIN-002`, `SCN-BODY-WIN-004` |

**Traceability:** the complete SWC requirement to body requirement to scenario to verification mapping is in [requirements-trace.md](requirements-trace.md). Domain-level sources: [requirements-catalogue.md](../../book/02-domains/body/04-requirements/requirements-catalogue.md), [stakeholder-needs.md](../../book/02-domains/body/04-requirements/stakeholder-needs.md), [body traceability overview](../../book/02-domains/body/04-requirements/traceability.md) and the repository [traceability-matrix.md](../../book/04-requirements/traceability-matrix.md). The canonical `REQ-BODY-DOOR-014` chain (`StR-BODY-ACCESS-003` -> `REQ-BODY-DOOR-014` -> `SCN-BODY-DOOR-021`/`SCN-BODY-DOOR-022`) is allocated to `SWC-DDM-LOCK` (`REQ-DDM-LOCK-011`, `REQ-DDM-LOCK-012`, `REQ-DDM-LOCK-013`) with the BCM owning authentication and vehicle-level policy. Feature specs: [specs/001-walk-away-locking/v-model/requirements.md](../../specs/001-walk-away-locking/v-model/requirements.md) and [specs/003-anti-pinch-window/v-model/requirements.md](../../specs/003-anti-pinch-window/v-model/requirements.md).

## 9. Open Questions

- **Bus allocation:** the body function page [door-control.md](../../book/02-domains/body/03-functions/door-control.md) describes lock/status signals on CAN FD (20 ms cycle, 200 ms timeout, E2E/SecOC) while this ECU baseline is a LIN slave behind the BCM (20 ms frames, 100 ms DDM timeout). Confirm the final network allocation: DDM on LIN with BCM gateway mapping, or DDM on CAN FD (in which case the LIN frame/PDU tables in [architecture.md](architecture.md) become the BCM-gateway side and the DDM communication stack changes). Timing relations between the 100 ms DDM timeout and the 200 ms CAN FD timeout must be reconciled.
- **Variant scope:** one DDM per door (assumed here) versus one door-zone module controlling several doors or a separate mirror module. Are soft close and powered sliding door (`REQ-BODY-DOOR-004` to `REQ-BODY-DOOR-006`) required on any `ECU-BODY-DDM` variant?
- **ASIL and regulatory scope:** confirm ASIL A/B (illustrative) through HARA (`REQ-BODY-SYS-024`/`-025`); confirm markets and applicability of FMVSS No. 118 versus UN R21 and the allowed degraded closing mode when the anti-pinch sensing chain has failed.
- **Walk-away lock budget:** confirm the OEM end-to-end timing budget (2 s illustrative from `REQ-BODY-DOOR-014`), required confirmation frames and whether the BCM retries on `LockResult = FAILED`.
- **Private LIN vs. hardwired partitioning:** which motors/switch nodes are smart LIN nodes versus hardwired H-bridge loads; private LIN schedule, frame IDs and LDF ownership.
- **Numerical values and spec alignment:** all frame IDs, bit rates, debounce/timeout values, current limits, fuse rating, quiescent-current target and thermal budgets are illustrative/engineering assumptions and must be replaced by OEM requirements and measurements (see [working-concept.md](working-concept.md) section 10). Remaining discrepancies to reconcile: latch debounce 20 ms here vs 10 ms in `specs/001-walk-away-locking` REQ-IF-005; window LIN command supervision 300 ms (aligned with `REQ-BODY-WIN-009`) vs generic 100 ms timeout on lock/mirror frames and `specs/001` 100 ms schedule; auto-fold/unfold variant conditions and door-open/close trigger per `REQ-BODY-MIR-002`.
- **Diagnostic data:** OEM assignment of NAD (`0x21` illustrative), DIDs, RIDs, DTC numbers, security levels, lockout thresholds and whether a LIN bootloader (`0x34` to `0x37`) is fitted.
- **NVM endurance and sleep current:** confirm the DTC/snapshot write filtering and the vehicle parked-current allocation per node.

## 10. References and Reality Cross-Check

| Claim | Reality / source | Notes |
|---|---|---|
| LIN is a single-master, single-wire bus with up to 16 slaves, 8-byte frames, maximum 20 kbit/s, schedule tables and `0x3C`/`0x3D` diagnostic frames | [LIN 2.2A specification](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf); [Microchip LIN overview](https://developerhelp.microchip.com/xwiki/bin/view/applications/lin/overview/); [LIN-CIA standards](https://www.lin-cia.org/standards) | accessed 2026-12-25; 19.2 kbit/s and 10 ms tick are illustrative project choices |
| LIN sleep uses Go-to-Sleep frame `0x3C` (`00 FF ...`), slaves sleep after about 4 s bus idle and no later than 10 s, wake pulse 250 us to 5 ms | [Twincomm - LIN sleep and wake-up](https://twincomm.nl/en/know-how/lin/sleepmode/); [LIN 2.2A specification](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf) | accessed 2026-12-25; normative |
| UDS over LIN (UDSonLIN) routes UDS through the LIN commander using NAD and `0x3C`/`0x3D` frames; class III slaves are independent diagnostic entities with UDS | [ISO 14229-7:2022](https://www.iso.org/standard/81381.html); [py-uds - Diagnostics over LIN](https://uds.readthedocs.io/en/latest/pages/knowledge_base/lin.html); repository [uds-services.md](../../book/03-platform/diagnostics/uds-services.md) | accessed 2026-12-25; DDM modelled as class III-style slave |
| UDS default timing P2Server_max 50 ms, P2*Server_max 5000 ms after NRC `0x78`, S3Server 5000 ms | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html); [py-uds time parameters](https://uds.readthedocs.io/en/stable/pages/knowledge_base/time_parameters.html) | accessed 2026-12-25; OEM values may override |
| Closing power windows must stop and reverse before the squeezing force reaches 100 N and reopen to the required position | [49 CFR 571.118 - FMVSS No. 118](https://www.law.cornell.edu/cfr/text/49/571.118) S5.1/S5.2; [UN Regulation No. 21](https://unece.org/sites/default/files/2025-08/R021r2am4e.pdf) paragraph 5.8 | accessed 2026-12-25; normative |
| Motor-current ripple plus Hall-speed monitoring is a standard anti-pinch technique; thresholds must cover cold seal and low voltage without exceeding 100 N | [Microchip application note doc7559](https://www.microchip.com/content/dam/mchp/documents/OTH/ApplicationNotes/ApplicationNotes/doc7559.pdf); [`PP-BODY-003`](../../book/07-problem-patterns/PP-BODY-003-window-anti-pinch-false-reversal.md) | accessed 2026-12-25; vendor application note and engineering analysis |
| Walk-away locking `REQ-BODY-DOOR-014` is ASIL QM, 2 s illustrative, scenarios `SCN-BODY-DOOR-021`/`SCN-BODY-DOOR-022`, source `StR-BODY-ACCESS-003` | [requirements-catalogue.md](../../book/02-domains/body/04-requirements/requirements-catalogue.md) canonical record; [body traceability overview](../../book/02-domains/body/04-requirements/traceability.md) | accessed 2026-12-25; internal canonical baseline from `Task.md` |
| `U0140` is a generic lost-communication network DTC stored by receiving nodes, not a BCM-specific defect code | [RepairPal - OBD-II U0140](https://repairpal.com/OBD-II-Code-U0140-lost-communication-with-body-control-module); [`PP-BODY-001`](../../book/07-problem-patterns/PP-BODY-001-door-module-repeated-wake.md) | accessed 2026-12-25; used as illustrative DTC for lost BCM communication |
| AUTOSAR E2E profiles add CRC, sequence counter, Data ID and timeout supervision to safety-related signals and can support ASIL up to D | [AUTOSAR E2E Protocol R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf); `REQ-BODY-SYS-021` in [requirements-catalogue.md](../../book/02-domains/body/04-requirements/requirements-catalogue.md) | accessed 2026-12-25; E2E Profile 1 chosen illustratively for 8-byte LIN frames |
| Body ECUs use AUTOSAR Classic on CAN/LIN and UDS diagnostics; body functions are mostly QM with anti-pinch and lock/lighting aspects ASIL A/B illustrative | [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/); [ISO 26262-1:2018](https://www.iso.org/standard/68383.html); [door-control.md](../../book/02-domains/body/03-functions/door-control.md) | accessed 2026-12-25; ASIL values require HARA confirmation |
| Cybersecurity and software-update management systems are required by UN R155/R156; diagnostic access must be protected per ISO/SAE 21434 | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html); [UN R155](https://unece.org/sites/default/files/2023-02/R155e%20%282%29.pdf); [UN R156](https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf) | accessed 2026-12-25; TARA and update concept required |

**Related repository pages:** [body domain README](../../book/02-domains/body/README.md), [door-control.md](../../book/02-domains/body/03-functions/door-control.md), [gateways-and-networks.md](../../book/01-vehicle-ee-architecture/gateways-and-networks.md), [power-modes.md](../../book/01-vehicle-ee-architecture/power-modes.md), [requirements-catalogue.md](../../book/02-domains/body/04-requirements/requirements-catalogue.md), [stakeholder-needs.md](../../book/02-domains/body/04-requirements/stakeholder-needs.md), [uds-services.md](../../book/03-platform/diagnostics/uds-services.md), [dtc-and-dem.md](../../book/03-platform/diagnostics/dtc-and-dem.md), problem patterns [`PP-BODY-001`](../../book/07-problem-patterns/PP-BODY-001-door-module-repeated-wake.md), [`PP-BODY-003`](../../book/07-problem-patterns/PP-BODY-003-window-anti-pinch-false-reversal.md), [`PP-BODY-006`](../../book/07-problem-patterns/PP-BODY-006-quiescent-current-drain-lin-sleep.md).

**Related body-domain pages:** [window-control.md](../../book/02-domains/body/03-functions/window-control.md), [mirror-control.md](../../book/02-domains/body/03-functions/mirror-control.md), [body interfaces README](../../book/02-domains/body/06-interfaces/README.md), [interface-matrix.md](../../book/02-domains/body/06-interfaces/interface-matrix.md), [body diagnostics README](../../book/02-domains/body/07-diagnostics/README.md), [dtc-catalogue.md](../../book/02-domains/body/07-diagnostics/dtc-catalogue.md), [door and access deep dive](../../book/02-domains/body/deep-dives/door-and-access.md). [access-and-security.md](../../book/02-domains/body/03-functions/access-and-security.md) (`REQ-BODY-DOOR-011` to `REQ-BODY-DOOR-030`, `SCN-BODY-DOOR-021` to `SCN-BODY-DOOR-030`).

**ECU documents:** [architecture.md](architecture.md) | [working-concept.md](working-concept.md) | [requirements-trace.md](requirements-trace.md) | [SWC-DDM-LOCK](swcs/SWC-DDM-LOCK.md) | [SWC-DDM-WIN](swcs/SWC-DDM-WIN.md) | [SWC-DDM-MIR](swcs/SWC-DDM-MIR.md) | [SWC-DDM-DIAG](swcs/SWC-DDM-DIAG.md)
