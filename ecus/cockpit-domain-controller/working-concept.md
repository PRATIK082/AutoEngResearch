# ECU-IVI-CDC Working Concept

> **Status:** Draft for review (2026-12-25).
> **Scope:** Working concept for `ECU-IVI-CDC`: power modes and budget, startup, driving, parking/charging and OTA operation, chime and warning handling, degradation, diagnostics, cybersecurity and safety.
> **Companions:** [ECU README](README.md) - [Architecture](architecture.md) - [Requirements trace](requirements-trace.md) - SWCs: [HMI](swcs/SWC-CDC-HMI.md), [AUDIO](swcs/SWC-CDC-AUDIO.md), [NAV](swcs/SWC-CDC-NAV.md), [VSTATE](swcs/SWC-CDC-VSTATE.md).
> **Conventions:** **normative** = standard or regulation; **vendor** = supplier/OEM claim; **assumption** = engineering estimate; *(illustrative)* = example value not sourced from a standard. All URLs accessed 2026-12-25. All power, timing and latency figures are illustrative engineering assumptions unless a source is cited.

## 1. Purpose and Scope

This working concept explains how the illustrative cockpit domain controller behaves across the vehicle lifecycle: from parked standby through startup, driving, parking and charging, OTA updates and shutdown. It connects the requirement IDs (`REQ-CDC-*`) and scenarios (`SCN-CDC-*`) in the SWC pages with the safety, security and diagnostic mechanisms used to make the design credible. It is a concept for review, not a released specification; OEM requirements, HARA, TARA and timing analysis take precedence.

Design invariants used throughout:

- Safety telltales, safety chimes and the backup-camera path never depend on the QM infotainment guest.
- The vehicle state is owned by `SWC-CDC-VSTATE` in `VM-SAFE` and cross-checked by the safety island; no QM app can spoof or change it.
- A function that loses its data or its QM service degrades visibly and safely rather than silently continuing.
- Every externally reachable interface and every update path is authenticated, access-controlled and logged as required by the cybersecurity concept.

## 2. Operating Modes and Power Concept

| Mode | What runs | Entry / exit | Display and audio | Wake sources | Budget *(illustrative)* |
|---|---|---|---|---|---|
| `Off` / deep standby | Safety island wake domain, CAN/Ethernet wake logic, retained wake reasons; SoC off | Entry: sleep timeout after `SleepReady`; exit: wake event | Displays off, amplifier muted and in low-power state | CAN partial networking, Ethernet wake, door/hood via body network, hard-key wake, timer (charging, preconditioning, OTA) | 60-150 mW at KL30 |
| `Standby` | Safety island full function, minimal retention; SoC off or in deepest retention | Entry: key-off after guests saved state; exit: wake event | Displays off, amplifier muted | Same wake sources plus timer | 60-150 mW at KL30 |
| `Suspend` | SoC suspend-to-RAM; safety island active; `VM-SAFE` reduced or suspended with SoC | Entry: short stop or idle timeout with navigation/phone state kept; exit: wake event | Displays off, amplifier muted | CAN, Ethernet, door, touch, timer | 1-3 W |
| `Active` | Safety island, hypervisor, `VM-SAFE`, `VM-AUDIO`, `VM-IVI` | Entry: wake + boot; exit: key-off and shutdown handshake, or fault | Displays on, amplifier active, all features available | n/a | 15-40 W (SoC and peripherals, excluding speaker load) |
| `Degraded` | Safety island and healthy guests; safety telltales, safety chimes and camera path continue | Entry: guest crash/hang, signal loss, over-temperature, audio/display path fault; exit: recovery and self-test | Defined fallback screens; audio limited to working channels or safety path | n/a | 8-25 W depending on active guests |
| `Fault` | Safety-island safe presentation only, or wake domain if the safety island itself fails | Entry: safety-island self-test failure, persistent plausibility fault, critical display/audio fault; exit: power cycle or service reset | Required telltales/chimes/camera path via safety island where available; driver indication of failure | n/a | Safety-island only |

**Power and thermal notes:**

- Supply is KL30 with a virtual ignition/KL15 state derived from the body power mode; the ECU must tolerate the OEM supply profile, cranking dips and load-dump transients (engineering assumption; see the repository [power modes](../../book/01-vehicle-ee-architecture/power-modes.md) page and [HPC power modes](../../book/01-vehicle-ee-architecture/central-hpc.md)).
- Wake logic must stay alive outside the application SoC so the vehicle can wake even when the SoC is unpowered; the safety island owns the power/reset sequencing (see [architecture](architecture.md)).
- Thermal management: high-performance SoCs need a heatsink or active cooling; the concept assumes temperature sensors on the board and in the SoC. Above the warning threshold the platform reduces QM CPU/GPU load (for example lower map detail, suspended background apps) and reports high temperature in diagnostics; above the critical threshold it requests a controlled shutdown while keeping safety telltales through the safety island *(illustrative thresholds, OEM-specific)*.
- Parked energy: periodic wakes (remote services, OTA, charging) must be budgeted; the vehicle must not be kept awake by the infotainment stack after its work is done. UN R156 requires sufficient power for an update to complete or recover ([UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update), accessed 2026-12-25).

## 3. Startup Concept

Startup is safety-first: the safety island runs before the SoC is released, and `VM-SAFE` publishes state before the QM infotainment stack is needed. The user-visible contract is that telltales and the reversing image are available within seconds, long before the full infotainment stack is ready. Android Automotive's own documentation describes an equivalent separation between safety-critical cluster rendering and the main infotainment system ([AAOS Display Safety](https://source.android.com/docs/automotive/sdv/display-safety), [AAOS DriverUI](https://source.android.com/docs/automotive/sdv/display-safety/driverui), accessed 2026-12-25).

| Time after power-on *(illustrative)* | Event | Owner | Failure handling |
|---|---|---|---|
| 0-100 ms | Wake detection, safety-island reset release, HSM verifies safety firmware | Safety island, HSM | Failed verification keeps safe outputs and sets a DTC; wake source logged |
| 100-300 ms | Safety-island self-test (RAM, ROM, clock, watchdog, supply), CAN/Ethernet bring-up, default telltales on | Safety island | Self-test fail -> `Fault` presentation, SoC not released |
| 300-500 ms | SoC released; HSM verifies hypervisor; hypervisor starts | HSM, hypervisor | Image verification fail -> safety island keeps display/audio safe path; recovery slot tried |
| ~0.5-1 s | `VM-SAFE` (OS + Adaptive AUTOSAR) starts; VSTATE `Init` -> `Parked`; heartbeat to safety island | `VM-SAFE` | `VM-SAFE` fail -> safety island keeps telltales/chime/camera and resets SoC |
| ~1-2 s | First cluster frame from `VM-SAFE`; safety layer content ready; lamp check completes | `VM-SAFE`, HMI safety layer | Late frame -> fallback surface; telltale overlay already live |
| ~1-3 s | `VM-AUDIO` starts; A2B discovery, amplifier init, pop-free unmute after clock stable | `VM-AUDIO` | Audio fail -> muted, DTC; safety chime via safety island |
| ~3-15 s | `VM-IVI` starts (Android Automotive or Linux); HMI UI and apps; center-display home screen | `VM-IVI` | Late guest -> fallback screen, background restart; cluster unaffected |
| ~10-30 s | Navigation map and services available | `VM-IVI`, `SWC-CDC-NAV` | Map failure -> map unavailable state, previous map slot or DTC |

**Wake-specific behaviour:** reverse camera availability is checked on every wake if the gear is `R` or becomes `R`; if `VM-IVI` is still booting, the safety island presents the camera path directly (`REQ-CDC-HMI-013`). Wake chatter is debounced (50 ms illustrative in `REQ-CDC-VSTATE-005` / `SCN-CDC-VSTATE-007`). Wake reasons are recorded for diagnostics.

## 4. Driving Concept

While driving, the system runs in the `Driving` state of `SWC-CDC-VSTATE` when gear `D` or `R` is engaged and valid speed is above 5 km/h *(illustrative, debounced)*. In this state:

- **Cluster and safety:** `VM-SAFE` and the safety island render speed, gear, ADAS status and mandatory telltales. The safety island overlay keeps telltales above any QM content. The HMI safety layer enforces lockout rules and shares warning state.
- **Driver distraction restrictions:** `SWC-CDC-VSTATE` sets `videoLockout`, `settingsLockout` and `keyboardLockout` via `VehicleState` (ACL: `REQ-CDC-VSTATE-006`). The HMI blocks video and restricted UI while moving, and keeps the lockout when speed validity is lost (`REQ-CDC-HMI-006`). This mirrors common driver-distraction guidance such as the NHTSA visual-manual guidelines ([NHTSA Driver Distraction Guidelines](https://www.federalregister.gov/documents/2013/04/26/2013-09883/visual-manual-nhtsa-driver-distraction-guidelines-for-in-vehicle-electronic-devices), accessed 2026-12-25), while exact OEM rules remain project-specific.
- **Warnings and chimes:** warnings from body, powertrain, chassis and ADAS are classified by priority. The HMI shows the notification and requests a chime through `SWC-CDC-AUDIO`; safety chimes pre-empt media, prompts and calls and fall back to the safety island if the QM audio path misses its deadline (`REQ-CDC-HMI-007`, `REQ-CDC-AUDIO-002`).
- **Navigation:** `SWC-CDC-NAV` consumes GNSS and vehicle motion, displays map and guidance, supplies lane/HUD cues and charging plans, and flags position or guidance as stale instead of showing outdated cues (`REQ-CDC-NAV-001`, `REQ-CDC-NAV-003`).
- **Audio:** media, phone/voice and prompts follow the focus and priority rules; volume compensation uses valid speed; microphone capture requires an authorised session and follows the physical mute switch (`REQ-CDC-AUDIO-008` to `REQ-CDC-AUDIO-012`).
- **Reverse:** engaging `R` triggers the rear-camera view through the safety path; if the camera feed fails, a defined indication and DTC result (`REQ-CDC-HMI-013`).

**Loss of service while driving:** every fault is contained. If `VM-IVI` crashes, the HMI safety layer enters `GuestFallback`, shows cluster content and restarts the guest; telltales and the camera path continue (`SCN-CDC-HMI-003`). If speed validity is lost, `SWC-CDC-VSTATE` enters `Degraded`, restrictions remain active and the safety island raises the required warning (`SCN-CDC-VSTATE-005`). If `VM-AUDIO` fails, the safety island produces safety chimes directly (`SCN-CDC-AUDIO-002`).

## 5. Parking, Charging and OTA Concept

### 5.1 Parking and sleep

Parking is the `Parked` state with valid standstill, gear `P` and parking brake. Parking enables non-driving features (video, settings), charging display and OTA gating. When the body domain requests power-off, `SWC-CDC-VSTATE` sends `ShutdownCommand` to HMI, AUDIO and NAV, waits for save-state acknowledgements up to 2 s *(illustrative)*, then grants sleep to the safety island (`SCN-CDC-VSTATE-006`). On timeout the guest is logged and forcibly stopped; a new wake aborts the shutdown and returns to `Parked`.

### 5.2 Charging

`SWC-CDC-VSTATE` acquires `ChargingStatus` (charger connected, charging active, power, SOC) from the powertrain/BMS via the gateway, validates ranges and staleness (1 s illustrative), and enters `Charging` only from `Parked`. It publishes `EnergyState` with validity and stale flags to HMI, navigation and diagnostics (`REQ-CDC-VSTATE-007`). `SWC-CDC-NAV` uses this data for EV charging plans with an arrival SOC reserve and falls back to conservative consumption when data is stale (`REQ-CDC-NAV-004`, `SCN-CDC-NAV-005`). The cockpit never commands charging; it only displays and plans.

### 5.3 OTA and map updates

OTA is gated by `SWC-CDC-VSTATE` and coordinated with the OTA manager / UCM and the connectivity TCU (see [architecture](architecture.md) and the repository [HPC software stack](../../book/03-platform/hpc/hpc-software-stack.md)).

1. The OTA manager requests an update session.
2. `SWC-CDC-VSTATE` confirms the state is `Parked`, standstill is confirmed by gateway signals and the safety-island cross-check, parking brake is applied, gear is `P`, and supply/SOC is sufficient for the update and recovery path.
3. While all conditions hold, `OtaReadiness` is granted and the state becomes `OTA`; HMI shows update status; safety functions remain with the safety island.
4. Any condition change (door opens, gear leaves `P`, brake released, charger conflict, SOC drops, cross-check disagreement) withdraws readiness immediately and requests abort (`SCN-CDC-VSTATE-011`).
5. Packages are verified (authenticity and integrity), installed to the inactive slot, activated, and rolled back on failure. Version and result are reported; the vehicle must be able to restore the previous version or enter a safe state, and updates must be protected against manipulation as required by UN R156 ([UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update), accessed 2026-12-25) and ISO 24089 ([ISO 24089:2023](https://www.iso.org/standard/77796.html), accessed 2026-12-25).
6. Map data is updated separately by `SWC-CDC-NAV` using signed map packages into an inactive map slot with rollback (`REQ-CDC-NAV-005`, `SCN-CDC-NAV-006`). A map update does not update any safety-relevant software.

**Update safety constraints:** the vehicle must not be driven during software installation; `SWC-CDC-VSTATE` and the OTA manager enforce this; if an emergency drive-off occurs, the update is aborted and rollback/safe-state handling applies. The vehicle's low-voltage power supply must support the update or the update is denied. The cockpit controller's own update uses A/B slots for hypervisor, `VM-SAFE`, `VM-AUDIO` and `VM-IVI`; the safety island follows its own A/B or SOTA scheme where supported.

## 6. Chime and Warning Concept

Warnings have a visual and an audible component, coordinated by `SWC-CDC-HMI` and `SWC-CDC-AUDIO` and supervised by the safety island.

| Priority | Class | Examples *(illustrative)* | Typical visual | Typical audible | Fallback |
|---|---|---|---|---|---|
| 1 | Safety critical | Door ajar while driving, seatbelt/ADAS safety alert allocated to a chime | Trusted overlay warning + telltale | Safety chime over all audio | Safety-island direct chime |
| 2 | Emergency call | eCall status/prompt tones generated by the cockpit | Full-screen or banner (non-blocking for telltales) | Call audio and tones | TCU keeps call audio path; HMI shows status |
| 3 | Warning | Low charge/range, service due, park-distance warning tone | Notification/banner | Warning chime, ducks media | QM audio; if unavailable, DTC and visual only unless safety |
| 4 | Info/navigation | Speed-limit exceedance prompt (if enabled), lane guidance prompt | Map/HUD cue | Prompt, ducks media | QM audio |
| 5 | Media/notification | App notifications, media | In-app | Normal media volume | QM audio |

**Flow (normal):** `SWC-CDC-VSTATE` publishes warning-relevant state (for example door ajar, gear, speed). `SWC-CDC-HMI` classifies the warning, presents the visual notification and sends a `ChimeRequest` (chime ID, priority, deadline, request ID) to `SWC-CDC-AUDIO`. `SWC-CDC-AUDIO` acknowledges within 50 ms *(illustrative)*, arbitrates against current audio, ducks or pauses lower priorities, mixes the chime and reports `played`. The HMI clears or cancels the notification when the condition ends or the request expires.

**Fallback:** if the QM audio service does not acknowledge within the deadline, its heartbeat is stale, or the amplifier/A2B chain reports a fault, the HMI escalates safety-priority chimes to the safety island, which triggers the chime through its dedicated path. The event is stored as a DTC and the audio state is marked degraded. The full sequence and table are in [architecture](architecture.md) section 12.

**Volume and hearing protection:** startup volume is limited to an OEM-configured level; maximum output is limited; speed-dependent volume uses valid speed only and falls back conservatively when speed is invalid (`REQ-CDC-AUDIO-010`). **AVAS:** where allocated to the cockpit, the AVAS sound profile is generated from speed, gear and ready state in the low-speed range and its output is supervised (`REQ-CDC-AUDIO-007`); otherwise an external AVAS controller owns the function.

## 7. Degradation, Fail-Safe and Recovery Concept

| Fault / trigger | Detection | Immediate reaction | Degraded capability | Recovery / exit |
|---|---|---|---|---|
| `VM-IVI` crash or hang | Guest heartbeat lost (3 x 100 ms) | HMI safety layer -> `GuestFallback`; fallback cluster/home surface; hypervisor restarts guest; DTC | Center display reduced to fallback; cluster speed/telltales via safety path; camera via safety island; navigation unavailable | Guest healthy and UI reconnects; fallback removed; DTC heals after stable period |
| `VM-IVI` boot hang at startup | Boot deadline missed in HMI safety layer | Fallback surface shown; background restart; DTC | No center UI; cluster and camera available | Retry with backoff; repeated failures keep limited mode |
| `VM-AUDIO` crash, hang or A2B loss | Audio heartbeat lost; A2B error counters; chime ack timeout | Safety island triggers safety chimes; audio outputs muted; DTC; HMI marks audio unavailable | No media/phone audio; safety chime path remains | Guest restart; A2B rediscovery; amplifier re-init; DTC heals |
| Amplifier channel fault / over-temperature | `AmplifierStatus`; test tone | Mute/attenuate affected channels; keep safety chime on healthy path; DTC | Reduced audio channels; UI notice | Fault clears and re-init passes; DTC heals |
| Display link fault (cluster) | Display status / safety-island overlay ack missing | HMI safety layer -> `Fault`; safety island drives what remains; DTC | Limited warning presentation | Power cycle or link recovery |
| Display link fault (center or HUD) | Display status missing | Center display unavailable fallback; HUD blanked; DTC | Cluster and safety telltales unaffected; HUD off | Link recovery re-syncs content |
| Rear camera feed lost | Camera status / video signal monitor | Camera-unavailable indication; DTC; message | Reversing view replaced by defined indication | Feed returns; DTC heals |
| QM guest attempts overlay or input injection | Trusted surface and input ownership checks | Reject and log security event; terminate offending app; DTC | Safety layer unaffected | QM guest restart if needed; event retained |
| CAN/Ethernet signal timeout or E2E failure | Receive timeout / E2E status | Mark signal invalid; VSTATE enters `Degraded`; conservative restrictions; DTC | HMI warnings from safety island; OTA blocked; restrictions stay active | Valid signals for confirmation period; power cycle if `Fault` |
| Speed/gear/standstill implausible | Cross-check with IMU, wheel speeds, safety island | `Degraded`; speed invalid means moving; DTC with snapshot | Video lockout stays; OTA blocked; driver warning | Signals consistent + power cycle or secured reset |
| Charging/energy data stale or invalid | Stale timer and range/plausibility checks | Mark stale/invalid; conservative consumption in NAV; DTC | Range/charging plan shown with reduced confidence | Valid data for confirmation time |
| Safety-island alarm or heartbeat fault | Safety-island status / VSTATE cross-check | VSTATE -> `Fault`; HMI -> `Fault`; hypervisor resets guest or SoC as needed | Safety-island presentation only | Power cycle and self-test pass |
| GNSS loss, jamming or spoofing | Fix age, quality, cross-check with dead reckoning | NAV rejects fix, dead reckoning, HMI degraded position, security event/DTC | Guidance may be unavailable or reduced confidence | Consistent fixes for confirmation period |
| OTA/map update failure | Signature, install or activation check | Roll back to previous software or map slot; DTC; report to OTA manager | Previous version remains usable | Re-attempt with fresh gating |
| Over-temperature | Board and SoC sensors | Reduce QM load; notify driver via HMI; request controlled shutdown if critical | Infotainment throttled; safety functions retained | Temperature returns within limits |

**Recovery principles:** safety functions must be available before QM recovery completes; recovery never bypasses authentication or integrity checks; every automatic restart is rate-limited and counted; repeated failures escalate to a persistent limited mode with a DTC rather than a restart loop.

## 8. Diagnostics Concept

**Transports and access:** UDS over DoIP (ISO 13400-2) on Ethernet and UDS over CAN (ISO 15765-2) through the gateway; diagnostic requests are routed via `VM-SAFE` to the safety island and guests where required. Diagnostic access requires a valid session; SecurityAccess (0x27) or Authentication (0x29) is required for writes, routines, coding and protected data; diagnostic requests that could change state or actuate outputs are rejected while the vehicle is moving (see `REQ-BODY-SYS-014`). The repository [UDS services](../../book/03-platform/diagnostics/uds-services.md) and [diagnostics README](../../book/03-platform/diagnostics/README.md) pages give the service details; the service layer follows ISO 14229-1 ([ISO 14229-1:2026](https://www.iso.org/standard/87962.html), accessed 2026-12-25).

| Service / mechanism | Use on `ECU-IVI-CDC` *(illustrative set)* | Access / gating |
|---|---|---|
| 0x10 DiagnosticSessionControl | Default, extended, programming sessions for guests and safety island | Session timeouts; programming session requires precondition checks |
| 0x11 ECUReset | Reset of a guest, `VM-SAFE` or safety island | Security access; state and safety preconditions for full reset |
| 0x14 / 0x19 Clear/ReadDTCInformation | Read and clear DTCs and snapshots across partitions | Clear requires security access; DTCs are retained across resets as configured |
| 0x22 ReadDataByIdentifier | Part numbers, software versions, variant, VSTATE state, audio status, map version, GNSS status, last fix age | Read allowed in default session; sensitive DIDs access-controlled |
| 0x2E WriteDataByIdentifier | Variant coding, market telltale set, language/units, display/audio calibration where OEM permits | Security access; standstill required; integrity check and reboot |
| 0x27 SecurityAccess / 0x29 Authentication | Unlock protected services; certificate-based authentication where supported | Anti-brute-force delay; attempt counter; security event logging |
| 0x31 RoutineControl | Display test, audio test tone, state simulation (standstill only), self-test, GNSS status, map integrity check | Security access; standstill check for actuator/state routines; timeout stop |
| 0x34 / 0x36 / 0x37 | Transfer of software/map data where direct flashing is used instead of UCM | Programming session + security access + voltage/power precondition |
| 0x28 CommunicationControl / 0x3E TesterPresent | Enable/disable normal communication for test; session keep-alive | Access-controlled; restricted while driving |
| DTC status and snapshots | Freeze frame: state, speed, gear, supply voltage, last transition, time-base flag, guest and heartbeat state | Snapshot stored with occurrence counter |

**DTC classes on this ECU (illustrative names):**

- **Platform:** hypervisor boot failure, `VM-IVI` crash, `VM-AUDIO` crash, `VM-SAFE` watchdog reset, storage error.
- **Safety path:** safety-island heartbeat lost, telltale overlay fault, safety chime path fault, camera path fault, cross-check disagreement.
- **Communication:** CAN/Ethernet signal timeout, E2E/MAC failure, A2B link loss, gPTP time-base loss, SOME/IP service unavailable.
- **Functional:** speed/standstill plausibility fault, charging data implausible, GNSS loss/spoofing suspicion, map integrity/update failure, NVM corruption, invalid variant.
- **Audio and display:** amplifier channel open/short, over-temperature, microphone fault, HUD/display link fault, input source fault.

**Diagnostic behaviour in the field:** faults set DTCs with snapshot and occurrence counters, heal after configured stable periods, and are readable through the gateway. Safety-island faults are reported through the diagnostic bridge; the safety island keeps its own fault memory and reset cause. Diagnostic logs and security events are retained for incident analysis within data-retention rules.

## 9. Cybersecurity Concept

The cybersecurity concept follows ISO/SAE 21434 engineering and the UN R155 management-system requirements; a project-specific threat analysis and risk assessment (TARA) must refine it ([ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security), accessed 2026-12-25).

**Assets to protect:** safety telltale/overlay path, safety chime path, backup-camera path, vehicle state and restriction flags, audio/microphone capture, location data, navigation/map data, update packages and software images, diagnostic services and configuration, cryptographic keys.

| Threat (illustrative) | Risk if realized | Security controls |
|---|---|---|
| Compromised QM app or guest tries to corrupt safety layer, overlay or vehicle state | Masked telltales, spoofed vehicle state, unlocked video or OTA | Hypervisor spatial/temporal isolation, trusted overlay, read-only VehicleState, QM input rejected, signed verified guest images, integrity monitoring and guest restart |
| Malicious or tampered software/map update | Persistent compromise, wrong guidance, bricked ECU | Signature and integrity verification before install, A/B slots, rollback, hardware root of trust, secure boot chain ([Android verified boot](https://source.android.com/docs/security/features/verifiedboot)) |
| Diagnostic abuse: unauthorised coding, test tone, state simulation, actuator override | Wrong configuration, unsafe state, nuisance actuation | SecurityAccess/Authentication, standstill gating, session timeouts, diagnostic firewall at gateway/CDC, rate limiting, logging, debug port lockout |
| Network injection/spoofing of vehicle signals or services | Wrong speed/gear/state, false warnings, blocked warnings | E2E/MAC on safety-relevant signals, service allow-list and authentication, VLAN/network separation, gPTP time-base checks, plausibility checks in VSTATE |
| Malicious map or GNSS spoofing | Wrong route guidance, false charging plan | Map signature checks, GNSS/DR plausibility, conservative fallback, security events |
| Microphone or location privacy breach | Surveillance, regulatory/privacy violation | Session-gated microphone capture, physical mute priority, in-use indicator, consent-gated off-board location, data minimisation |
| Denial of service from QM workloads | Safety display or chime starved, watchdog resets | Reserved CPU/display/audio resources, hypervisor budgets, independent safety-island output paths, rate-limited restart |
| Physical access to debug or storage interfaces | Firmware extraction, key theft, tampering | Production debug lockout, secure boot, encrypted or authenticated storage where required, tamper detection as per OEM |

**Security architecture:** hardware root of trust verifies boot stages; the hypervisor isolates guests; the infotainment guest uses verified boot and read-only system partitions where supported; cross-guest services are allow-listed and authenticated; safety-relevant signals use E2E or MAC; update packages are signed and rolled back on failure; security events (unauthorised input, state spoofing, consent violation, diagnostic authentication failures, update verification failures) are logged with timestamps for incident response. The concept relies on a CSMS and SUMS as required by UN R155/R156, and on secure development and monitoring processes from ISO/SAE 21434.

## 10. Safety Concept Summary

- **Safety scope (illustrative ASIL B baseline):** cluster telltale overlay and warnings, safety-critical chime path, rear-camera display path, vehicle-state plausibility and restriction flags, OTA standstill/power gating, and the isolation of these from QM software. Media, navigation, comfort HMI and connected features are QM unless an OEM HARA allocates higher.
- **Safety standards:** ISO 26262-3 for HARA and ASIL determination, ISO 26262-4/6/9 for system/software safety and FFI, ISO 21448 for SOTIF ([ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), [ISO 21448:2022](https://www.iso.org/standard/77490.html), accessed 2026-12-25).
- **Safe state:** safety island (or direct hardware) retains required telltales, safety chimes and the reversing image, or presents the defined safe indication; QM functions may be lost. The safety island monitors and can reset the SoC.
- **Fault-tolerant time intervals (illustrative):** telltale reaction <= 200 ms, safety chime <= 100 ms from trigger, camera view <= 2 s after reverse engagement, state-publication staleness 200 ms, guest-loss detection 300 ms. Each must be confirmed by OEM FTTI analysis; they are not derived from the standards.
- **FFI and monitoring:** see [architecture](architecture.md) sections 2-3: hypervisor partitioning, trusted overlay, dedicated chime/camera paths, safety-island cross-check, watchdog and heartbeat supervision, E2E.
- **SOTIF:** warning correctness (false/missing warnings, lateness), display readability, video lockout reliability, guidance and charging-plan quality, speed-limit staleness and driver-distraction risks are treated as SOTIF items with validation and field-monitoring feedback (ISO 21448).
- **Assumptions:** ASIL allocation, FTTI values and HARA ownership are illustrative baselines; the OEM HARA, technical safety concept and DIA define final values.

## 11. Configuration, Variant Coding and Calibration

- **Variant configuration:** market (UN R121/R48 telltale set versus national variants such as FMVSS 101), language, units, display layout, audio channel mapping, speaker/amplifier topology, HUD fitted or not, AVAS allocation, microphone count, ANC fitted or not. Variant data is stored with integrity protection and checked at startup.
- **Change path:** diagnostic coding (0x2E) or authorised configuration at standstill, with SecurityAccess/Authentication; minimum vehicle state `Parked`; integrity check and reboot with lamp check; invalid variant falls back to a default market-safe variant with a DTC (`REQ-CDC-HMI-010`, `REQ-BODY-SYS-029`).
- **Calibration:** display brightness curves, audio equalisation and gain, chime timing/volume; stored in protected calibration partitions and versioned. Calibration changes require security access and are logged.
- **Traceability:** software version, calibration version, map version and configuration version are readable via diagnostic DIDs and reported after updates.

## 12. Open Issues and Assumptions

1. **ASIL and FTTI values** are illustrative and must be replaced by the OEM HARA and FTTI analysis; if telltale/chime safety goals are higher, the safety-island and `VM-SAFE` allocation must be revisited.
2. **Safety-island hardware ownership** (overlay, camera mux, chime path) is assumed inside the ECU; if the display or amplifier owns them, FFI evidence and interfaces change.
3. **AVAS allocation** between cockpit controller and external AVAS controller is unresolved; requirements apply only where the cockpit generates AVAS.
4. **OTA mechanism for `VM-SAFE` and safety island** (UCM on Adaptive versus OEM updater versus direct flashing) and the exact fallback strategy need OEM confirmation.
5. **Power budget and thermal design** are illustrative; parked quiescent current and active power depend on SoC, memory and cooling.
6. **Diagnostic edge and access-control policy** (gateway vs CDC, authentication method, logging retention) must align with the vehicle CSMS/SUMS.
7. **Map data format and supplier** (for example NDS-based or proprietary) and the exact EV charging-planner data ownership between navigation, powertrain and connectivity are open.
8. **Harmonised regulation mapping:** UN R48/R46/R138/R158 URLs point to UNECE document pages; clause-level interpretation and national variants (for example FMVSS 101/111) must be confirmed during type approval.

## 13. References and Reality Cross-Check

| Claim | Reality / source | Notes |
|---|---|---|
| Safety-critical cluster content can be separated from the QM infotainment guest | [Android Automotive Display Safety](https://source.android.com/docs/automotive/sdv/display-safety); [AAOS DriverUI](https://source.android.com/docs/automotive/sdv/display-safety/driverui); [QNX Hypervisor for Safety](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety) | Platform and vendor documentation; accessed 2026-12-25. |
| Mixed-criticality cockpit platforms pair QM and safety guests on one SoC | [Qualcomm onQ](https://www.qualcomm.com/news/onq/2023/01/snapdragon-ride-flex-soc-central-compute-solution-bringing-software-defined-vehicle-vision-to-reality); [Arm/OpenSynergy case study](https://armkeil.blob.core.windows.net/developer/Files/pdf/case-study/opensynergy-fusa-case-study.pdf) | Vendor claims; accessed 2026-12-25. |
| Software updates require integrity, power sufficiency, safe-state gating and rollback | [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update); [ISO 24089:2023](https://www.iso.org/standard/77796.html); [AUTOSAR AP UCM R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf) | Normative and platform specifications; accessed 2026-12-25. |
| Cybersecurity requires a managed process and engineering controls | [UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security); [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) | Normative; accessed 2026-12-25. |
| Telltales, reversing visibility and AVAS are regulated | [UN R121](https://unece.org/sites/default/files/2023-01/R121r2a5e.pdf); [UN R46](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-46-uniform-provisions-approval-devices-indirect); [UN R158](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-158-reversing-visibility); [49 CFR 571.111](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.111); [UN R138](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-138-uniform-provisions-approval-quiet-road) | Normative; accessed 2026-12-25. |
| Driver distraction guidance influences video lockout rules | [NHTSA Visual-Manual Driver Distraction Guidelines](https://www.federalregister.gov/documents/2013/04/26/2013-09883/visual-manual-nhtsa-driver-distraction-guidelines-for-in-vehicle-electronic-devices); [UN R121](https://unece.org/sites/default/files/2023-01/R121r2a5e.pdf) | Guidance and regulation; accessed 2026-12-25. Exact OEM lockout policy is project-specific. |

**Numbered references**

1. [UNECE - UN Regulation No. 155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) (accessed 2026-12-25)
2. [UNECE - UN Regulation No. 156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) (accessed 2026-12-25)
3. [ISO 24089:2023](https://www.iso.org/standard/77796.html) (accessed 2026-12-25)
4. [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) (accessed 2026-12-25)
5. [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) (accessed 2026-12-25)
6. [ISO 21448:2022](https://www.iso.org/standard/77490.html) (accessed 2026-12-25)
7. [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [ISO 13400-2:2025](https://www.iso.org/standard/13400-2), [ISO 15765-2:2024](https://www.iso.org/standard/84211.html) (accessed 2026-12-25)
8. [UN R121 Rev.2 Amend.5](https://unece.org/sites/default/files/2023-01/R121r2a5e.pdf) (accessed 2026-12-25)
9. [UN R48](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-48-uniform-provisions-approval-vehicles), [UN R46](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-46-uniform-provisions-approval-devices-indirect), [UN R158](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-158-reversing-visibility), [UN R138](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-138-uniform-provisions-approval-quiet-road) (accessed 2026-12-25)
10. [49 CFR 571.111 - Rear visibility](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.111) (accessed 2026-12-25)
11. [Android Automotive Display Safety](https://source.android.com/docs/automotive/sdv/display-safety), [DriverUI](https://source.android.com/docs/automotive/sdv/display-safety/driverui) (accessed 2026-12-25)
12. [Android verified boot](https://source.android.com/docs/security/features/verifiedboot) (accessed 2026-12-25)
13. [AUTOSAR AP UCM R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf) (accessed 2026-12-25)
14. [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform) (accessed 2026-12-25)
15. [NHTSA Visual-Manual Driver Distraction Guidelines](https://www.federalregister.gov/documents/2013/04/26/2013-09883/visual-manual-nhtsa-driver-distraction-guidelines-for-in-vehicle-electronic-devices) (accessed 2026-12-25)
16. [Qualcomm onQ - Snapdragon Ride Flex SoC](https://www.qualcomm.com/news/onq/2023/01/snapdragon-ride-flex-soc-central-compute-solution-bringing-software-defined-vehicle-vision-to-reality) (accessed 2026-12-25)
17. [QNX Hypervisor for Safety](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety) (accessed 2026-12-25)
18. [Arm/OpenSynergy FuSa case study](https://armkeil.blob.core.windows.net/developer/Files/pdf/case-study/opensynergy-fusa-case-study.pdf) (accessed 2026-12-25)
19. [Repository - UDS services](../../book/03-platform/diagnostics/uds-services.md)
20. [Repository - Power modes](../../book/01-vehicle-ee-architecture/power-modes.md)
