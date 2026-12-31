# Body Interfaces and Networks

This page is the interface architecture overview for the body domain. It describes how body ECUs, sensors and actuators exchange signals over the CAN FD backbone, LIN sub-buses, private LIN links, discrete hard-wired signals and the Ethernet backbone reached through the zone controller. Companion pages: [signal catalogue](signal-catalogue.md), [interface matrix](interface-matrix.md), [body domain](../README.md), [body ECU and component map](../02-ecus-and-components.md) and [notation and conventions](../../../00-front-matter/notation-and-conventions.md).

> **Illustrative content:** all project-specific signal names, frame/PDU names, CAN identifiers, LIN frame identifiers, cycle times, timeouts and bit-rate examples in this interface chapter are **illustrative** AutoEngResearch conventions. They are not a real OEM communication matrix, DBC/ARXML file or supplier specification. Sourced protocol facts carry an inline citation with an access date of 2026-12-25.

## 1. Scope and interface principles

The body domain owns the interface behaviour between the BCM, door modules, seat modules, lighting drivers, rain/light sensor, HVAC panel, latch and motor actuators, the zone controller and the body power supply. It does not own chassis, powertrain, restraint or ADAS signals that share the backbone; those enter the body domain through the zone controller/gateway and are treated as external inputs.

| Principle | What it means in practice | Linked requirements |
|---|---|---|
| Deterministic body coordination | The BCM owns lighting, wiper, locking and body-state coordination; time-critical safety reactions such as window/seat anti-pinch stay local to the actuator ECU to avoid depending on network latency | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-027` |
| Layered network segmentation | CAN FD carries cross-ECU body coordination, LIN carries cost-sensitive sensors/actuators, private LIN and hardwire stay at the edge, and Ethernet terminates at the zone controller/gateway | `REQ-BODY-SYS-021`, `REQ-BODY-SYS-023` |
| Safety-relevant signals are protected end to end | Safety-relevant body signals use an AUTOSAR E2E profile with CRC, sequence counter and Data ID; receivers evaluate the check status on every reception | `REQ-BODY-SYS-021` |
| Fail-safe by default | Missing, invalid or stale signals time out to a defined safe default; actuators de-energise, lamps fall back to the legal minimum or manual switch path, and no function unlocks or moves unintentionally | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-027` |
| Hard-wired backup for critical functions | Hazard lamps, latch switches, brake-lamp backup, wake lines and motor H-bridge drives remain hard-wired so they work while buses are asleep or failed | `REQ-BODY-EXT-017`, `REQ-BODY-EXT-019`, `REQ-BODY-WIP-003` |
| Security at trust boundaries | Lock/unlock, phone-as-key, immobilizer, alarm and diagnostic writes are authenticated and filtered at the gateway; diagnostics require security access before writes or actuator routines | `REQ-BODY-SYS-014`, `REQ-BODY-SYS-017` |

## 2. Body network topology

The body network is a two-tier topology: a body CAN FD backbone below the zone controller, and LIN sub-buses plus private LIN and hard-wired links below the BCM/door/seat modules. The zone controller is the only body-side node that connects to the vehicle Ethernet backbone and central compute.

```mermaid
flowchart TB
    HPC["Central compute or HPC"]
    ZC["Zone controller - gateway and power node"]
    BCM["BCM - body control module"]
    DM["Door modules FL FR RL RR"]
    SM["Seat modules driver and passenger"]
    LD["Lighting drivers front and rear"]
    RLS["Rain and light sensor"]
    HVACP["HVAC panel"]
    LATCH["Latch switches"]
    WM["Window and mirror motors"]
    SEATM["Seat motors and occupant sensor"]
    LAMPS["Lamps and lighting loads"]
    PSU["Power supply KL30 KL15 GND"]

    HPC <-->|"Ethernet 100BASE-T1 or 1000BASE-T1"| ZC
    ZC <-->|"Body CAN FD backbone"| BCM
    ZC <-->|"Body CAN FD backbone"| DM
    ZC <-->|"Body CAN FD backbone"| SM
    BCM <-->|"LIN-Light"| LD
    BCM <-->|"LIN-RLS"| RLS
    BCM <-->|"LIN-HVAC"| HVACP
    BCM <-->|"LIN-Door low-content variant"| DM
    BCM <-->|"LIN-Seat low-content variant"| SM
    DM <-->|"Private LIN or hardwire"| LATCH
    DM -->|"H-bridge and PWM"| WM
    SM -->|"H-bridge and PWM"| SEATM
    LD -->|"Lamp outputs and diagnostics"| LAMPS
    PSU -->|"12 V KL30 and wake"| ZC
    PSU -->|"KL15 and wake"| BCM
```

| Tier | Members | Primary interface | Role |
|---|---|---|---|
| Vehicle backbone | Central compute/HPC, zone controller | Automotive Ethernet 100BASE-T1/1000BASE-T1 (architecture assumption aligned with the [body ECU map](../02-ecus-and-components.md)) | Service-oriented traffic, OTA packages, remote/phone-as-key requests, diagnostic sessions (DoIP) and vehicle-state coordination |
| Body backbone | Zone controller, BCM, door modules, seat modules | CAN FD (ISO 11898-1:2015 data link layer and ISO 11898-2:2016 high-speed physical layer, accessed 2026-12-25: [ISO 11898-1](https://www.iso.org/standard/63648.html), [ISO 11898-2](https://www.iso.org/standard/67244.html)) | Cross-ECU body coordination: lock/latch state, power mode, seat state, safety-relevant status |
| Body sub-buses | BCM master; lighting drivers, rain/light sensor, HVAC panel, low-content door/seat modules as responders | LIN per ISO 17987-3:2016 protocol and ISO 17987-4:2016 physical layer ([ISO 17987-3](https://www.iso.org/standard/61224.html), [ISO 17987-4](https://www.iso.org/standard/61225.html), accessed 2026-12-25) | Low-cost deterministic sensor/actuator clusters: lamp switching, ambient/rain sensing, climate HMI, window/mirror and seat commands on LIN variants |
| Edge links | Door/seat modules to latches, motors, occupant sensors, switches | Private LIN (ISO 17987-2/-3, accessed 2026-12-25: [ISO 17987-2](https://www.iso.org/standard/61223.html)) or discrete hard-wire/PWM | Keep low-level actuator and wake signals local, isolate faults, and keep safety reactions independent of the backbone |
| Power and wake | Power supply, zone controller, BCM, all body ECUs | 12 V KL30/KL15/GND, hard-wired wake lines, CAN/LIN wake frames | Supply voltage monitoring, sleep/wake propagation and quiescent-current control |

## 3. Protocol choices and rationale

| Segment | Protocol and standard basis | Typical body payload | Why this choice | Practical limits and mitigations |
|---|---|---|---|---|
| Body CAN FD backbone | CAN FD as specified in ISO 11898-1:2015 ([ISO 11898-1](https://www.iso.org/standard/63648.html), accessed 2026-12-25); CAN FD supports payloads up to 64 bytes and a higher data-phase bit rate while arbitration remains at classic CAN rates ([CAN FD - Wikipedia](https://en.wikipedia.org/wiki/CAN_FD), accessed 2026-12-25) | Door/latch status, seat commands, power mode, battery voltage, gateway requests, E2E-protected safety signals | Multi-master broadcast with priority arbitration fits cross-ECU body coordination; larger payload carries several signals and E2E fields per frame; mature AUTOSAR Classic CAN stack | Shared bus needs E2E (`REQ-BODY-SYS-021`), timeout handling (`REQ-BODY-SYS-020`), bus-off recovery (`REQ-BODY-SYS-022`) and network management (`REQ-BODY-SYS-023`). Illustrative backbone rates: 500 kbit/s arbitration phase and 2 Mbit/s data phase |
| Body LIN sub-buses | LIN per ISO 17987-3:2016 and ISO 17987-4:2016 ([ISO 17987-3](https://www.iso.org/standard/61224.html), [ISO 17987-4](https://www.iso.org/standard/61225.html), accessed 2026-12-25); LIN 2.x lineage, including the LIN 2.2A consortium specification, published by the LIN Consortium ([LIN-CIA](https://www.lin-cia.org/), accessed 2026-12-25). A LIN cluster is single-master with up to 16 slaves, single-wire, 1-20 kbit/s, 2/4/8-byte frames, deterministic schedule and checksum/error detection ([LIN - Wikipedia](https://en.wikipedia.org/wiki/Local_Interconnect_Network), accessed 2026-12-25) | Lamp commands/status, ambient light and rain data, HVAC setpoint/mode, window/mirror commands and status on low-content nodes | Lowest cost per node; single-wire 12 V physical layer, no crystal in responders, deterministic schedule tables; ideal for sensors and smart actuators that do not need CAN bandwidth | Up to about 20 kbit/s and 8-byte frames; no bus arbitration, so the BCM master owns the schedule; supervision timeout and LIN checksum are mandatory; diagnostic access must be routed through the master (`REQ-BODY-WIP-006`, `REQ-BODY-INT-007`) |
| LIN-Light | Dedicated LIN sub-bus, BCM master, lighting drivers as responders | Exterior and interior lamp requests, fade times, channel diagnostics | Lighting drivers are simple PWM/high-side switches; LIN keeps the BCM as single lamp-logic owner and reports open/short/thermal faults | If a high-content variant puts lighting drivers on CAN FD, the same logical signals are carried in the CAN FD variant frame; local SPI/UART is also used where the driver is on the BCM board or close to it |
| LIN-RLS | Dedicated LIN sub-bus from the BCM to the rain/light sensor | Ambient illuminance, rain intensity, sensor validity and fault status | Sensor is a small LIN responder; dedicated segment keeps sensor polling deterministic and isolates it from actuator traffic | Automatic light and rain-wipe functions must degrade to manual control on timeout or invalid sensor data (`REQ-BODY-EXT-027`, `REQ-BODY-WIP-006`) |
| LIN-HVAC | LIN sub-bus from BCM/climate control to HVAC panel, blower and damper actuators | Temperature setpoint, blower level, mode, defrost, recirculation, cabin temperature and actuator feedback | Climate HMI and actuators are cost-sensitive, slow-changing signals; LIN schedule matches the 100 ms-class control loop | Panel loss must not move dampers or blower unexpectedly; last valid setpoint or defrost-safe default applies (`REQ-BODY-SYS-020`) |
| LIN-Door / LIN-Seat (optional) | Body LIN sub-bus for low-content door and seat variants; CAN FD for high-content variants | Window and mirror commands/status; seat position, heating and memory on lower-content seats | Cost-optimised variants can keep door/seat modules as LIN responders while the same logical interface is mapped to CAN FD on high-content vehicles | Variant choice is a vehicle configuration item (`REQ-BODY-SYS-029`); CAN FD is the baseline for lock/latch and safety-relevant seat state in this handbook |
| Private LIN | Point-to-point or small local LIN clusters behind the door, seat or HVAC module | Smart latch, occupant detection/classification sensor, motor-integrated electronics, local switches | Keeps short local harness and fault containment; local sensor faults do not load the backbone | Local LIN is not routed directly to diagnostics; the controlling ECU reports faults and performs plausibility checks |
| Discrete hard-wired and PWM | Switch inputs, wake lines, H-bridge control and current sense, lamp load diagnostics, KL30/KL15/GND | Latch switches, hazard switch, brake-switch backup, motor PWM, park switch, motor Hall/current feedback, wake pulses | Works with buses asleep or failed; deterministic low latency; required for safety/regulatory functions and for wake detection | No E2E; rely on debounce, plausibility, open/short circuit diagnostics and redundant paths where required (`REQ-BODY-EXT-017`, `REQ-BODY-WIP-003`) |
| Ethernet backbone | 100BASE-T1/1000BASE-T1 Automotive Ethernet between zone controller and central compute; SOME/IP for service-oriented traffic per AUTOSAR SOME/IP Protocol Specification R25-11 ([AUTOSAR SOME/IP](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf), accessed 2026-12-25) and DoIP for diagnostics | Remote/phone-as-key requests, OTA packages, diagnostic sessions and gatewayed status | High bandwidth and service discovery for central compute, OTA and cross-domain features; Ethernet does not replace low-cost CAN/LIN at the edge | The zone controller is the security and routing boundary; latency and routing behaviour must be bounded for any safety-related routed signal |

The rationale in one sentence: use **CAN FD** where several body ECUs need reliable, priority-arbitrated shared state; use **LIN** where a single master polls low-bandwidth sensors and actuators cost-effectively; use **hard-wire** where the function must survive bus sleep or bus failure; and use **Ethernet** only above the zone controller where bandwidth, services or OTA justify it.

## 4. Signal ownership and frame conventions

### 4.1 Signal ownership

Each body signal has exactly one owning ECU/software component that owns its value, validity and E2E protection. Other ECUs consume copies; gateway-routed consumers see the same signal only after the zone controller's routing and filtering rules.

| Function area | Owning ECU (signal owner) | Publishers | Consumers | Primary interface | Function page |
|---|---|---|---|---|---|
| Exterior lighting | BCM (lighting SWC) | BCM, lighting drivers, rain/light sensor | Lighting drivers, BCM, instrument cluster via gateway | LIN-Light, CAN FD variant, hard-wired hazard/brake backup | [exterior-lighting.md](../03-functions/exterior-lighting.md) |
| Interior lighting | BCM (interior lighting SWC) | BCM, door modules, lighting drivers | BCM, lighting drivers | LIN-Light, LIN-Door, hard-wired PWM/high-side | [interior-lighting.md](../03-functions/interior-lighting.md) |
| Door control and locking | BCM (access/door SWC) and door modules | BCM, door modules, latch switches, PEPS | BCM, door modules, gateway/TCU | CAN FD (primary), LIN-Door variant, private LIN/hardwire | [door-control.md](../03-functions/door-control.md) |
| Windows and sunroof | Door modules (window SWC) with BCM coordination | Door modules, BCM | Door modules, BCM | LIN-Door or CAN FD, local H-bridge/Hall | [window-control.md](../03-functions/window-control.md) |
| Mirrors | Front door modules (mirror SWC) | BCM, front door modules | Front door modules, BCM | LIN-Door or CAN FD, private LIN/hardwire | [mirror-control.md](../03-functions/mirror-control.md) |
| Seats and comfort | Seat module (seat SWC) | Seat module, BCM | Seat module, BCM, restraint controller via gateway | CAN FD or LIN-Seat, private LIN/hardwire | [seat-comfort.md](../03-functions/seat-comfort.md) |
| Climate control | BCM or climate-control ECU (with HVAC panel as HMI) | HVAC panel, climate control, cabin sensors | HVAC panel, blower/damper actuators, BCM | LIN-HVAC, CAN FD/Ethernet for remote preconditioning | [climate-control.md](../03-functions/climate-control.md) |
| Wipers and washers | BCM (wiper SWC) | BCM, rain/light sensor, wiper motor control | Wiper motor control, washer pump, BCM | LIN-RLS, LIN or hard-wired wiper, hard-wired switches | [wiper-and-washer.md](../03-functions/wiper-and-washer.md) |
| Access and security | BCM (access/security SWC); PEPS/TCU via gateway | BCM, PEPS/TCU, immobilizer authority | BCM, gateway, powertrain immobilizer | CAN FD, LIN/hardwire, Ethernet via zone controller | [access-and-security.md](../03-functions/access-and-security.md) |
| Power mode, sleep and wake | Zone controller (vehicle power and network mode); BCM (body/LIN coordination) | Zone controller, BCM, power supply | All body ECUs and LIN responders | CAN FD, hard-wired wake, LIN go-to-sleep | [power-modes.md](../../../01-vehicle-ee-architecture/power-modes.md) |
| Diagnostics | Each ECU's diagnostic communication manager; zone controller routes external sessions | External tester/gateway, body ECUs | External tester, body ECUs | Ethernet DoIP, then CAN FD DoCAN or LIN UDS | [diagnostics platform](../../../03-platform/diagnostics/README.md) |

### 4.2 Frame and PDU conventions (illustrative)

| Convention | CAN FD backbone | LIN sub-bus | Private LIN / hardwire |
|---|---|---|---|
| Identifier | 11-bit CAN identifier (illustrative range `0x200`-`0x3FF` for body frames and `0x400` for network management) | LIN frame identifier from the master schedule table; `0x3C` is the go-to-sleep command used by the LIN master ([LIN - Wikipedia](https://en.wikipedia.org/wiki/Local_Interconnect_Network), accessed 2026-12-25) | Local frame ID or discrete channel; not visible to the backbone |
| Payload | Up to 64 bytes per CAN FD frame; several signals and E2E control fields per frame | 2, 4 or 8 data bytes per frame ([LIN - Wikipedia](https://en.wikipedia.org/wiki/Local_Interconnect_Network), accessed 2026-12-25) | Single bit, PWM duty, analog/current-sense or small sensor frame |
| Timing | Event-triggered on state change plus cyclic refresh (for example 20-100 ms, illustrative) | Master schedule table (LDF) with periodic frame slots (for example 20-100 ms, illustrative) | Edge/event interrupt plus software debounce; PWM continuous |
| Integrity | AUTOSAR E2E profile in the payload plus CAN CRC at data-link layer | LIN checksum plus timeout and application counter where needed | Circuit diagnostics, debounce and plausibility checks |
| Diagnostic access | UDS over CAN via ISO 15765-2 transport | UDSonLIN (ISO 14229-7) routed through the LIN commander | Not directly diagnosable; reported by the controlling ECU |

Signal naming follows `Owner_Function_Item` with suffixes `Req`, `Cmd`, `Status`, `Feedback` or `Diag` (for example `BCM_Door_LockReq`, `DM_Door_LatchStatus`). All concrete signal names, frame names, lengths, cycles and ranges are listed in the [signal catalogue](signal-catalogue.md) and remain illustrative.

## 5. End-to-end protection and safety mechanisms

### 5.1 AUTOSAR E2E protection

The AUTOSAR E2E Protocol Specification R25-11 describes E2E communication protection as a runtime protection of safety-related data exchange: the sender adds control data, the receiver verifies the protected data and the E2E Supervision returns a check result that the receiver must handle ([AUTOSAR E2E Protocol Specification R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-25). The specification states that the mechanisms are adequate for safety-related communication with requirements up to ASIL D, and that each E2E profile defines a fixed set of mechanisms plus configuration options for header layout and receiver-side evaluation ([AUTOSAR E2E Protocol Specification R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-25).

| E2E profile (R25-11 control fields) | Illustrative body use | Example signals | Notes |
|---|---|---|---|
| Profile 11: 4-bit counter, CRC-8-SAE J1850, 16-bit or 12-bit Data ID | Default for small cyclic body signals on CAN FD; optional on LIN for safety-relevant requests | Lamp requests/status, climate requests, wiper and power-mode frames | The R25-11 specification marks Profile 1 as legacy and states new projects shall use Profile 11 ([AUTOSAR E2E](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-25) |
| Profile 22: 4-bit counter, CRC-8 polynomial `0x2F`, 16-entry Data ID list indexed by counter | Alternative modern profile for status frames where a counter-dependent Data ID is preferred | Optional for seat/door status frames | R25-11 marks Profile 2 as legacy and states new projects shall use Profile 22 ([AUTOSAR E2E](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-25) |
| Profile 5: 8-bit counter, CRC-16 polynomial `0x1021`, 16-bit Data ID | Safety-relevant actuator commands and status with higher integrity needs | Window/seat anti-pinch coordination, power sliding door, seat position, occupancy status | Selected for signals linked to `REQ-BODY-SYS-021` and `REQ-BODY-SYS-027`; actual profile selection must be justified against the safety goal |
| Profile 4: 16-bit length, 16-bit counter, CRC-32 polynomial `0xF4ACFB13`, 32-bit Data ID | Larger protected payloads and safety-related aggregates routed over Ethernet/zone controller | Zone-controller-to-central-compute safety-related aggregates | Verify gateway latency and re-protection or pass-through behaviour at the zone controller |
| LIN checksum plus timeout and application counter | LIN sub-bus frames (lighting, RLS, HVAC, low-content door/seat) | `LIN_LIGHT_CMD`, `RLS_Ambient`, `LIN_HVAC_REQ` | LIN includes data checksum and error detection ([LIN - Wikipedia](https://en.wikipedia.org/wiki/Local_Interconnect_Network), accessed 2026-12-25); profile 11 can be layered on LIN for safety-relevant payloads *(illustrative)* |
| Hard-wired debounce and circuit diagnostics | Discrete switches, latch switches, Hall sensors, H-bridge current sense | Latch switches, wiper park switch, window Hall feedback | No E2E; use time debounce, range/plausibility checks, open/short detection and redundant paths where required |

E2E protection complements, but does not replace, signal plausibility and range checks. The receiver must treat an E2E failure exactly like a missing or invalid signal and apply the safe default in `REQ-BODY-SYS-020`.

### 5.2 E2E fault detection and receiver reactions

| Detected condition | Mechanism | Receiver reaction (illustrative) | Linked requirements |
|---|---|---|---|
| Corrupted payload | CRC mismatch | Discard frame, keep last valid safe state, increment fault counter, set DTC after debounce | `REQ-BODY-SYS-021`, `REQ-BODY-SYS-013` |
| Repetition, loss, delay or out-of-order frame | Sequence/alive counter, timeout monitoring | Discard stale frame; after timeout substitute the safe default and inhibit dependent functions | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021` |
| Wrong sender or masquerading frame | Data ID, CAN identifier and gateway allow-list | Reject frame, log security/communication fault, keep outputs in safe state | `REQ-BODY-SYS-021`, `REQ-BODY-SYS-017` |
| Implausible value | Range, rate-of-change and cross-signal plausibility | Clamp or reject; fall back to manual/default path; store DTC | `REQ-BODY-SYS-020`, `REQ-BODY-EXT-027` |
| Missing signal or invalid E2E status | Per-signal timeout and E2E check status | Apply safe default within the configured reaction time (illustrative 100-300 ms depending on function) | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-027` |
| Bus-off or repeated bus errors | AUTOSAR CanSM fast/slow recovery strategy | De-energise affected actuator outputs, attempt recovery per CanSM, set DTC when retries are exhausted, avoid unintended motion | `REQ-BODY-SYS-022` |

### 5.3 Timeout, debounce and safe-default matrix (illustrative)

The values below align with the function pages and are illustrative engineering assumptions until confirmed by a vehicle communication matrix. Default loss handling is governed by `REQ-BODY-SYS-020`; the generic default timeout in the body requirements catalogue is 200 ms *(illustrative)*.

| Signal group | Cycle (illustrative) | Timeout (illustrative) | Debounce/filter (illustrative) | Safe default on timeout or invalid | Linked requirements |
|---|---|---|---|---|---|
| Door lock/latch (CAN FD) | 20 ms | 200 ms | Latch switches 20-50 ms | Hold last confirmed lock state; reject new transitions; show door-ajar warning; no unintended unlock | `REQ-BODY-DOOR-001`, `REQ-BODY-DOOR-007`, `REQ-BODY-DOOR-009` |
| Window commands/status (LIN-Door or CAN FD) | 20 ms schedule | 300 ms status | Switch 10-20 ms | Stop the affected window motion; keep current position; inhibit closing until valid state returns | `REQ-BODY-WIN-002`, `REQ-BODY-WIN-007`, `REQ-BODY-WIN-009` |
| Seat command/status (CAN FD or LIN-Seat) | 20-50 ms | 200 ms | Switch 20-50 ms | Stop motion, hold position, switch heaters off after a short hold, set DTC | `REQ-BODY-SEAT-005`, `REQ-BODY-SEAT-006`, `REQ-BODY-SEAT-010` |
| Exterior lighting commands/status | 20-50 ms | 200 ms | Light switch 50 ms | Manual switch fallback; lamps off or legal minimum where required; lamp-out telltale set | `REQ-BODY-EXT-022`, `REQ-BODY-EXT-027`, `REQ-BODY-SYS-028` |
| Rain/light sensor (LIN-RLS) | 100 ms | 500 ms ambient light; 1 s rain supervision | Median/plausibility filter, 3 samples | Disable automatic light control and automatic wiping; manual switch only; DTC | `REQ-BODY-EXT-011`, `REQ-BODY-WIP-002`, `REQ-BODY-WIP-006` |
| HVAC panel/actuators (LIN-HVAC) | 100 ms | 500 ms | 2 consecutive samples | Hold last valid setpoint; default to defrost-safe mode if invalid persists; no damper jump | `REQ-BODY-SYS-020` |
| Wiper command/status | 20-50 ms | 200 ms command; 1 s rain supervision | Stalk 20-50 ms | Park wipers, stop washer pump, inhibit service position | `REQ-BODY-WIP-003`, `REQ-BODY-WIP-005` |
| Power mode / battery voltage | 10-50 ms / 100 ms | 300 ms / 500 ms | 3 samples (50 ms) | Enter limp power-down or safe power mode; no automatic actuator movement | `REQ-BODY-SYS-001`, `REQ-BODY-SYS-006`, `REQ-BODY-SYS-007` |
| Network management (CAN NM) | 500 ms NM cycle | 1 s (illustrative) | NM state machine | Release network; no orphan node keeps the bus awake | `REQ-BODY-SYS-004`, `REQ-BODY-SYS-023` |
| Diagnostic session (UDS) | Event | P2Server 50 ms, P2*Server 5000 ms, S3Server 5 s (ISO 14229-2:2021 defaults cited by `REQ-BODY-SYS-015`) | n/a | Negative response or session timeout | `REQ-BODY-SYS-015` |

### 5.4 Network fault and gateway behaviour

- **Bus-off recovery:** on CAN bus-off, the ECU de-energises affected outputs, runs the AUTOSAR CAN State Manager recovery strategy (fast recovery followed by slow recovery) and sets a DTC after configured retries are exhausted, without unintended actuator motion (`REQ-BODY-SYS-022`; [AUTOSAR CanSM SWS R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_CANStateManager.pdf), accessed 2026-12-25).
- **Partial networking:** CAN partial-networking nodes remain asleep until a wake-up frame matches the configured wake-up filter; non-matching traffic must not wake the application (`REQ-BODY-SYS-004`; [AUTOSAR CAN NM SWS R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_CANNetworkManagement.pdf), accessed 2026-12-25).
- **Gateway routing:** the zone controller routes allowed frames between CAN FD, LIN and Ethernet, enforces allow-lists and rate limits, and preserves or re-protects E2E information. Safety-relevant routed signals must account for gateway latency in the timeout budget; the gateway must not silently refresh a stale signal.
- **Gateway security:** the zone controller filters external requests (phone-as-key, remote commands, diagnostics) before they reach body CAN/LIN segments; security-relevant commands require authentication and replay protection (`REQ-BODY-SYS-017`).

## 6. Sleep and wake behaviour

### 6.1 Power modes and bus state

| Power mode (illustrative) | CAN FD backbone | LIN sub-buses | Body functions available | Entry condition | Linked requirements |
|---|---|---|---|---|---|
| SLEEP / OFF | Bus asleep; transceivers in standby or partial-networking sleep | Master sends go-to-sleep; responders enter sleep | Wake detection only; hazard switch, latch switches and KL15/KL30 wake inputs remain valid | Last network request withdrawn and all body timers expired | `REQ-BODY-SYS-002`, `REQ-BODY-SYS-023` |
| WAKE / VALIDATE | Wake-up frame or partial-networking wake; ECU boot and wake validation | BCM wakes LIN responders after validation | No actuator movement during validation; wake source is debounced and authenticated where applicable | Valid wake event detected | `REQ-BODY-SYS-003`, `REQ-BODY-SYS-004` |
| ACC | Network active as needed; non-essential nodes may sleep via partial networking | Only requested LIN sub-buses active | Accessory loads, interior lighting, HVAC panel, windows if enabled | Valid wake with ignition off, or ignition switched to ACC | `REQ-BODY-SYS-001`, `REQ-BODY-SYS-004` |
| RUN / READY | All body nodes active; cyclic frames running | All LIN sub-buses scheduled | Full body functionality | Ignition on / vehicle ready | `REQ-BODY-SYS-001` |
| CRANK | Network maintained; non-essential lighting loads may be shed | Critical LIN sub-buses maintained | Supply-voltage ride-through and load shedding; no spurious actuator motion | Starter request with valid supply profile | `REQ-BODY-SYS-008`, `REQ-BODY-EXT-026` |

### 6.2 Sleep/wake state flow

```mermaid
stateDiagram-v2
    [*] --> SLEEP
    SLEEP --> WAKE_VALIDATE: wake event or CAN NM wake frame
    WAKE_VALIDATE --> SLEEP: debounce fails or no valid request
    WAKE_VALIDATE --> ACC: valid wake with ignition off
    WAKE_VALIDATE --> RUN: valid wake with ignition on
    ACC --> RUN: ignition on
    RUN --> ACC: ignition off
    ACC --> SLEEP: network released and timers expired
    RUN --> SLEEP: power down complete
```

### 6.3 Wake sources and propagation

| Wake source | Detected by | Propagation | Functions restored | Linked requirements |
|---|---|---|---|---|
| Door handle switch or passive key approach | Door module / PEPS / BCM | Hard-wired wake line to zone controller and BCM; CAN NM wake frame | Welcome lighting, interior lighting, locking/unlocking after authentication | `REQ-BODY-SYS-003`, `REQ-BODY-SYS-017` |
| Key fob RKE or phone-as-key request | RF/BLE/UWB receiver or TCU via gateway | Gateway/zone controller wakes body CAN FD; BCM validates request | Lock/unlock, welcome lighting, preconditioning if requested | `REQ-BODY-DOOR-002`, `REQ-BODY-DOOR-014` |
| Ignition KL15 or start request | Power supply / zone controller | Hard-wired KL15 to BCM; CAN FD power-mode frame | Body functions for ACC/RUN, instrument telltales | `REQ-BODY-SYS-001` |
| Charger connection or remote preconditioning | Power supply / TCU via gateway | Zone controller wakes; BCM wakes LIN-HVAC and LIN-Light as needed | Climate preconditioning, charge-state indication | `REQ-BODY-SYS-003` |
| Hazard switch or brake-switch backup | BCM local hard-wire input | BCM wakes locally and requests network if needed | Hazard flashing, stop lamps (hard-wired backup) | `REQ-BODY-EXT-017`, `REQ-BODY-EXT-019` |
| CAN FD wake-up frame or partial-networking frame | CAN transceiver / CAN NM | Wake-up frame filtered by configured wake-up filter; node wakes only when matched | Only the functions assigned to that partial network | `REQ-BODY-SYS-004` |
| Rain/light sensor event | RLS slave -> BCM after LIN wake | BCM wakes the LIN-RLS sub-bus, not the whole vehicle unless needed | Automatic light/wiper only in wake-validated states | `REQ-BODY-EXT-011`, `REQ-BODY-WIP-002` |

### 6.4 Sleep/wake rules

- **Coordinated sleep:** body ECUs on CAN use AUTOSAR CAN NM-compatible network management; no node keeps the bus awake without an active network request, and the network is released within 500 ms *(illustrative)* after the last local network request is withdrawn (`REQ-BODY-SYS-023`; [AUTOSAR CAN NM SWS R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_CANNetworkManagement.pdf), accessed 2026-12-25).
- **LIN sleep:** the BCM master sends the go-to-sleep command in the schedule; LIN responders enter sleep only after the master commands it or the bus stays idle for the defined timeout; the BCM cuts battery-protection timers before sleep (`REQ-BODY-INT-009`, `REQ-BODY-EXT-025`).
- **Wake debounce and false-wake protection:** wake inputs are debounced (illustrative 20-50 ms) and validated before the zone controller latches power; non-matching CAN traffic must not wake partial-networking nodes (`REQ-BODY-SYS-004`).
- **No unintended actuation on wake:** after reset or wake, actuators remain de-energised and lamps stay off until a valid command is received; window/seat position is restored from non-volatile memory without motion (`REQ-BODY-SYS-027`, `REQ-BODY-WIN-010`, `REQ-BODY-SEAT-004`).
- **Supply-voltage behaviour:** if battery voltage leaves the validated range, non-essential loads are shed and the body enters a deterministic low-voltage state; reset behaviour must not cause unintended actuator motion (`REQ-BODY-SYS-006`, `REQ-BODY-SYS-007`).

## 7. Diagnostic interfaces

### 7.1 Diagnostic paths

| Path | Transport | Routed by | Typical body use | Notes |
|---|---|---|---|---|
| External tester -> vehicle gateway -> zone controller | DoIP over Automotive Ethernet, ISO 13400-2 (cited with [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), accessed 2026-12-25; AUTOSAR DoIP SWS R25-11: [AUTOSAR DoIP](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf), accessed 2026-12-25) | Central gateway and zone controller | UDS sessions, DTC reading, data identifiers, actuator tests and software update sessions | Gateway authenticates/authorizes external sessions and enforces diagnostic firewall rules |
| Zone controller -> CAN FD body ECUs | UDS over CAN (DoCAN) with ISO 15765-2 transport ([ISO 15765-2:2016](https://www.iso.org/standard/66574.html), accessed 2026-12-25; [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), accessed 2026-12-25) | Zone controller as gateway/PDU router | Diagnostics for BCM, door modules, seat modules and other CAN FD nodes | Frame segmentation handles payloads longer than classic CAN; keep diagnostic traffic within bus-load budget |
| Zone controller/BCM -> LIN responders | UDSonLIN per ISO 14229-7:2022 ([ISO 14229-7](https://www.iso.org/standard/81381.html), accessed 2026-12-25), routed through the LIN master | BCM as LIN commander/PDU router | Diagnostics for lighting drivers, RLS, HVAC panel and LIN door/seat variants | Uses LIN diagnostic frames and schedule slots; timeout and response-pending handling per ISO 14229-2:2021 |
| Local hard-wired/private LIN nodes | No direct diagnostic transport | Controlling door/seat/HVAC ECU | Faults reported as DTCs and measured values by the controlling ECU | The master ECU performs open/short and plausibility diagnostics on behalf of the local node |

### 7.2 UDS services used on body ECUs

Body ECUs are UDS servers per ISO 14229-1:2026 ([ISO 14229-1](https://www.iso.org/standard/87962.html), accessed 2026-12-25). The minimum service set in `REQ-BODY-SYS-012` is listed below; service identifiers are from ISO 14229-1 and implementation scope varies by variant. The body-specific service inventory, request/response formats and negative response codes are in [diagnostic services](../07-diagnostics/diagnostic-services.md).

| Service | Name | Body usage | Security/relevant requirements |
|---|---|---|---|
| `0x10` | DiagnosticSessionControl | Switch between default, extended and programming sessions | `REQ-BODY-SYS-012` |
| `0x11` | ECUReset | Reboot an ECU after service or update | `REQ-BODY-SYS-012` |
| `0x14` | ClearDiagnosticInformation | Clear DTCs after repair | `REQ-BODY-SYS-013` |
| `0x19` | ReadDTCInformation | Read DTC status, snapshot and extended data | `REQ-BODY-SYS-013` |
| `0x22` | ReadDataByIdentifier | Read lamp states, latch states, voltages, versions and configuration | `REQ-BODY-SYS-012` |
| `0x27` / `0x29` | SecurityAccess / Authentication | Unlock protected writes and actuator routines | `REQ-BODY-SYS-014` |
| `0x28` | CommunicationControl | Enable/disable normal and network-management communication | `REQ-BODY-SYS-012` |
| `0x2E` | WriteDataByIdentifier | Write variant coding or configuration where permitted | `REQ-BODY-SYS-014`, `REQ-BODY-SYS-029` |
| `0x2F` | InputOutputControlByIdentifier | Actuator tests for lamps, wipers, locks, windows and seats | `REQ-BODY-SYS-014` |
| `0x31` | RoutineControl | Self-test, calibration, normalization or erase routines | `REQ-BODY-SYS-014` |
| `0x3E` | TesterPresent | Keep a non-default session alive | `REQ-BODY-SYS-015` |
| `0x85` | ControlDTCSetting | Suspend/resume DTC storage during tests or update | `REQ-BODY-SYS-013` |

### 7.3 Diagnostic timing, DTCs and access control

- **Timing (ISO 14229-2:2021 defaults as recorded in `REQ-BODY-SYS-015`):** `P2Server = 50 ms`, `P2*Server = 5000 ms` with response pending `0x78`, `S3Server = 5 s` with TesterPresent keep-alive ([ISO 14229-2:2021](https://www.iso.org/standard/77322.html), accessed 2026-12-25).
- **DTC management:** each body ECU stores DTCs with freeze-frame data, debounce and healing criteria; UDS `0x19` exposes status and snapshot data (`REQ-BODY-SYS-013`). DTCs for LIN timeout, lamp open/short, motor stall, Hall fault, sensor invalid and undervoltage are defined on the function pages.
- **Access control:** SecurityAccess (`0x27`) or Authentication (`0x29`) is required before writes to configuration/coding or before actuator routines; actuator control is rejected while vehicle speed exceeds 5 km/h *(illustrative)* except in approved test modes (`REQ-BODY-SYS-014`). Diagnostic access is part of the ISO/SAE 21434 and UNECE R155 cybersecurity scope ([ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), accessed 2026-12-25; [UN Regulation No. 155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security), accessed 2026-12-25).
- **AUTOSAR diagnostic stack:** Dcm routes diagnostic services, Dem manages event memory, DTC status, debounce and healing, and the PDU Router routes diagnostic PDUs between buses ([AUTOSAR Dcm SWS R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf); [AUTOSAR PDU Router SWS R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_PDURouter.pdf), accessed 2026-12-25). See also the [body diagnostics pages](../07-diagnostics/README.md) and the [diagnostics platform](../../../03-platform/diagnostics/README.md).
- **OTA and update:** software updates are delivered through the gateway/zone controller with rollback and version reporting under UNECE R156 and ISO 24089; update activity must not actuate body outputs (`REQ-BODY-SYS-030`).

## 8. Security at body interfaces

- **Attack surface:** RF key fob, BLE/UWB phone-as-key, remote/TCU requests through the gateway, CAN/LIN diagnostic access, service-tool routines `0x2F`/`0x31`, variant coding and OTA delivery. These are in scope of ISO/SAE 21434 and UNECE R155 ([ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), accessed 2026-12-25; [UN Regulation No. 155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security), accessed 2026-12-25).
- **Command authentication:** lock/unlock, phone-as-key and remote preconditioning commands are authenticated and freshness-protected before the BCM accepts them (`REQ-BODY-SYS-017`); see the [access and security page](../03-functions/access-and-security.md).
- **On-board protection:** the zone controller filters and rate-limits messages crossing between Ethernet, CAN FD and LIN; AUTOSAR SecOC or equivalent message authentication may protect lock/unlock and security-relevant frames on the body CAN FD backbone (AUTOSAR Classic Platform: [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/), accessed 2026-12-25).
- **ECU hardening:** secure boot, debug protection and secure key storage protect immobilizer, alarm and access credentials (`REQ-BODY-SYS-018`); key lifecycle and revocation are managed for fobs and digital keys (`REQ-BODY-SYS-019`).
- **Diagnostics:** diagnostic writes and actuator tests require security access and are inhibited in motion (`REQ-BODY-SYS-014`); diagnostic sessions at the gateway are authenticated and logged where required by the cybersecurity concept.

## 9. Assumptions and open questions

- **Bus rates and timing:** the CAN FD rates (500 kbit/s arbitration, 2 Mbit/s data phase), LIN rate (19.2 kbit/s) and all cycle/timeout/debounce values are illustrative engineering assumptions and must be replaced by values from the vehicle communication matrix and supplier specifications.
- **Lighting driver attachment:** this handbook models lighting drivers as LIN-Light responders on the baseline and as CAN FD nodes on a high-content variant; the lighting function page also allows local SPI/UART between the BCM and a driver. The chosen attachment per lamp group is an open vehicle architecture decision.
- **Door and seat module attachment:** CAN FD is the baseline for lock/latch and safety-relevant seat state; LIN-Door/LIN-Seat variants are cost-optimised options. The split must be confirmed against diagnostic coverage (UDSonCAN versus UDSonLIN) and anti-pinch timing budgets.
- **PEPS integration:** passive entry/passive start may be integrated in the BCM, in a separate PEPS ECU or in the connectivity TCU; the interface description treats key authorization as an authenticated signal into the BCM and must be refined once the access/security architecture is fixed.
- **E2E profile mapping:** the assignment of Profile 11/22/5/4 to individual signals is illustrative. The safety case must justify each profile against the signal's ASIL, cycle time, payload size and gateway path.
- **Gateway latency:** end-to-end timeout budgets for signals routed through the zone controller to Ethernet/central compute require measured worst-case routing latency, which is not available in this baseline.
- **DoIP security:** TLS, authentication and diagnostic firewall details at the central gateway are platform decisions covered by the diagnostics and cybersecurity concepts, not fixed in this handbook.

## Reality cross-check

| Claim | Reality / source | Notes |
|---|---|---|
| CAN FD is specified in ISO 11898-1:2015 and supports payloads up to 64 bytes with a higher data-phase bit rate while arbitration stays at classic CAN rates | [ISO 11898-1:2015](https://www.iso.org/standard/63648.html); [CAN FD - Wikipedia](https://en.wikipedia.org/wiki/CAN_FD) | accessed 2026-12-25; verify exact bit-rate and transceiver limits against the chosen physical layer and supplier datasheets |
| LIN is a single-master bus with up to 16 slaves, 1-20 kbit/s, 2/4/8-byte frames and checksum/error detection; LIN 2.2 is specified up to 20 kbit/s | [LIN - Wikipedia](https://en.wikipedia.org/wiki/Local_Interconnect_Network); [ISO 17987-3:2016](https://www.iso.org/standard/61224.html); [TI SLLA383A](https://www.ti.com/lit/an/slla383a/slla383a.pdf) | accessed 2026-12-25; ISO 17987 is the international LIN standard, LIN-CIA publishes the consortium specification |
| AUTOSAR E2E profiles add control data (CRC, counter, Data ID) and provide receiver check results; E2E Supervision is adequate for safety-related communication up to ASIL D | [AUTOSAR E2E Protocol Specification R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) | accessed 2026-12-25; profile control-field widths quoted from sections 6.5-6.13 and 6.8-6.9 of the specification |
| UDS (ISO 14229) is commonly carried over CAN via ISO 15765-2 DoCAN and can operate over Ethernet via ISO 13400 DoIP | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html); [ISO 15765-2:2016](https://www.iso.org/standard/66574.html); [ISO 15765-2 - Wikipedia](https://en.wikipedia.org/wiki/ISO_15765-2) | accessed 2026-12-25; DoIP is standardized in the ISO 13400 series and implemented by AUTOSAR DoIP SWS |
| AUTOSAR CAN NM supports network management and partial networking; CanSM defines bus-off recovery | [AUTOSAR CAN NM SWS R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_CANNetworkManagement.pdf); [AUTOSAR CanSM SWS R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_CANStateManager.pdf) | accessed 2026-12-25; specific recovery timers are project configuration |
| A body control module commonly integrates lighting, locking, wipers, mirrors, windows, seats and climate-related functions with multiple bus interfaces | [STMicroelectronics - Body Control Module](https://www.st.com/en/applications/body-and-convenience/body-control-module-bcm.html) | vendor application overview; accessed 2026-12-25 |

## References

All URLs accessed 2026-12-25.

1. [ISO 11898-1:2015 - CAN data link layer and physical signalling](https://www.iso.org/standard/63648.html)
2. [ISO 11898-2:2016 - CAN high-speed medium access unit](https://www.iso.org/standard/67244.html)
3. [CAN FD - Wikipedia](https://en.wikipedia.org/wiki/CAN_FD)
4. [ISO 17987-1:2025 - LIN Part 1: General information and use case definition](https://www.iso.org/standard/85125.html)
5. [ISO 17987-2:2016 - LIN Part 2: Transport protocol and network layer services](https://www.iso.org/standard/61223.html)
6. [ISO 17987-3:2016 - LIN Part 3: Protocol specification](https://www.iso.org/standard/61224.html)
7. [ISO 17987-4:2016 - LIN Part 4: Electrical physical layer specification](https://www.iso.org/standard/61225.html)
8. [LIN Consortium (LIN-CIA)](https://www.lin-cia.org/)
9. [Local Interconnect Network - Wikipedia](https://en.wikipedia.org/wiki/Local_Interconnect_Network)
10. [Texas Instruments SLLA383A - LIN Protocol and Physical Layer Requirements](https://www.ti.com/lit/an/slla383a/slla383a.pdf)
11. [AUTOSAR E2E Protocol Specification R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf)
12. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/)
13. [AUTOSAR CAN Network Management SWS R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_CANNetworkManagement.pdf)
14. [AUTOSAR CAN State Manager SWS R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_CANStateManager.pdf)
15. [AUTOSAR ECU State Manager SWS R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_ECUStateManager.pdf)
16. [AUTOSAR Diagnostic Communication Manager SWS R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf)
17. [AUTOSAR PDU Router SWS R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_PDURouter.pdf)
18. [AUTOSAR Diagnostic over IP SWS R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf)
19. [AUTOSAR SOME/IP Protocol Specification R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf)
20. [ISO 14229-1:2026 - Unified diagnostic services Part 1](https://www.iso.org/standard/87962.html)
21. [ISO 14229-2:2021 - Unified diagnostic services Part 2](https://www.iso.org/standard/77322.html)
22. [ISO 14229-7:2022 - UDSonLIN](https://www.iso.org/standard/81381.html)
23. [ISO 15765-2:2016 - Diagnostic communication over CAN](https://www.iso.org/standard/66574.html)
24. [ISO 13400-2 - Diagnostic communication over Internet Protocol](https://www.iso.org/standard/13400-2)
25. [ISO 26262-3:2018 - Functional safety concept phase](https://www.iso.org/standard/68385.html)
26. [ISO 26262-6:2018 - Product development at the software level](https://www.iso.org/standard/68388.html)
27. [ISO/SAE 21434:2021 - Road vehicles cybersecurity engineering](https://www.iso.org/standard/70918.html)
28. [UN Regulation No. 155 - Cyber security and CSMS](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security)
29. [STMicroelectronics - Body Control Module (BCM)](https://www.st.com/en/applications/body-and-convenience/body-control-module-bcm.html)
