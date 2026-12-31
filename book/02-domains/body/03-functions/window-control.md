# Window and Sunroof Control (Power Windows)

**Domain:** Body | **Owning ECU:** Body Control Module (BCM, `ECU-BODY-BCM`) with LIN door/window modules or local H-bridge/relay outputs; sunroof/panoramic roof by roof module or BCM | **Status:** Draft research baseline (2026-12-25)

This page follows the [function template](../../../../templates/function-template.md) and the Spec Kit + V-Model playbook (`../../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only). Evidence labels: **Normative**, **Vendor**, **Assumption**, **Illustrative** (see [notation and conventions](../../../00-front-matter/notation-and-conventions.md)). All numbers marked *(illustrative)* are engineering examples, not production measurements.

## Purpose

The power window and sunroof function gives occupants one-touch up/down movement, manual hold-to-move control, a ventilation or partial-open position, global close/open from the key fob or lock switch, a driver-controlled window lockout (child lock), and motor thermal protection, while preventing crushing or pinching injuries through anti-pinch obstacle detection and reversal. The same safety principles apply to sliding and tilting sunroofs and panoramic roof panels.

Engineering purpose:

- **Comfort and convenience:** two-detent switches provide manual movement on the first detent and automatic (one-touch) full open/close on the second detent; a short opposite press stops automatic motion ([Hyundai 2025 owner's manual](https://ownersmanual.hyundai.com/full_webhelp/NE1N/2025/en_UK/id0c17f2730d5.html), [Honda HR-V 2024 owner's manual](https://techinfo.honda.com/rjanisis/pubs/OM/AH/A3V02424IOM/enu/details/131237047-24575.html)).
- **Pinch protection (safety):** closing must stop and reverse before the squeezing force exceeds 100 N in the 4 mm to 200 mm opening zone (**Normative**: [FMVSS 118](https://www.law.cornell.edu/cfr/text/49/571.118) S5.1; [UNECE R21](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX%3A42008X0716%2801%29) 5.8.3.1.1). FMVSS 118 applies to passenger cars, MPVs and trucks up to 4,536 kg GVWR and covers power-operated window, partition and roof panel systems.
- **Global close (unsupervised closing):** remote or lock-held closing is allowed only under the conditions of FMVSS 118 S4 or, when an auto-reversal system is fitted, FMVSS 118 S5 / UNECE R21 5.8.3 (**Normative**).
- **Child safety:** rear window, roof-panel and partition switches must be capable of being switched off by a driver-controlled switch located forward of the front seat R points, and that switch must not override the auto-reversing device (**Normative**: UNECE R21 5.8.4.2).
- **Motor and electronics protection:** stall, ice binding and repeated reversals heat the brushed DC motor and H-bridge; an integral thermal breaker or an electronic I2t model plus H-bridge thermal shutdown protects them (**Vendor**: [ST AN4892](https://www.st.com/resource/en/application_note/an4892-vipower-m05-hbridges--hardware-design-guide-stmicroelectronics.pdf); [FreeASEStudyGuides](https://www.freeasestudyguides.com/electrical-power-window-troubleshooting.html)).

Typical architecture: the BCM is the LIN commander (master) and CAN FD node, while each door/window module is a LIN responder (slave) that owns local motor drive, Hall/current acquisition and the anti-pinch algorithm close to the motor ([ST AN2334](https://www.st.com/resource/en/application_note/an2334-complete-car-door-module-stmicroelectronics.pdf), [TI E2E door-module FAQ](https://e2e.ti.com/support/motor-drivers-group/motor-drivers/f/motor-drivers-forum/1136471/faq-automotive-door-module-design-options), [GM TechLink LIN diagnostics](https://gm-techlink.com/?p=11835)). This page treats the BCM plus door/roof modules as one logical function; whether anti-pinch runs in the door module or in the BCM changes the ASIL and interface allocation (see [Open Questions](#open-questions)).

## Actors and Components

| Actor / Component | Role | Location (ECU / sensor / actuator) |
|---|---|---|
| Driver and occupants | Request window/sunroof motion (two-detent switches), select ventilation and child lock; may be the person at risk of pinching | Door switch panels, driver master switch panel, roof switch |
| BCM (`ECU-BODY-BCM`) | LIN commander, CAN FD node, power-mode and retained-accessory-power owner, global close/open coordinator, gateway to other ECUs | Body ECU |
| Door / window module | LIN responder; local motor control, Hall/current sensing, anti-pinch algorithm, thermal protection, local DTCs and normalization | Door module (driver, passenger, rear doors) |
| LIN switch panel or hardwired door switches | Sends manual and one-touch requests, lockout state; may be a separate LIN node or wired to the door module | Door trim |
| Key fob / RF receiver / door lock cylinder | Global close/open request via continuous button press; authenticated remote command | RF receiver, BCM, exterior lock switch |
| H-bridge driver or relay pair plus PWM switch | Bidirectional motor drive, current-sense output, diagnostic (DIAG/CS) flags for open load, short and over-temperature | Door module, roof module or BCM |
| Brushed DC motor (window regulator, sunroof) | Actuator; a typical 12 V window-lift motor draws under 2.5 A running and under 20 A stall (**Vendor**: ST AN2334) | Door or roof |
| Hall sensor A/B with multipole magnetic ring | Position from pulse count, speed from pulse frequency, direction from phase | Motor shaft / gearbox |
| Current-sense shunt or integrated current-sense amplifier | Motor current for torque/pinch estimation, stall and overcurrent detection, and optionally ripple counting | H-bridge stage |
| Sunroof / panoramic roof drive | Sliding and tilting panel motor, sunshade motor, leading/trailing edge anti-pinch | Roof module or BCM |
| Vehicle-state sources | Power mode, retained accessory timer, door-ajar/front-door status, vehicle speed, crash status | BCM, door latch switches, CAN FD ECUs |
| Diagnostic tester | UDS services for DTCs, data identifiers, forced control and normalization routine | Off-board via OBD-II gateway |

```mermaid
flowchart LR
    SW["Door and roof switches<br/>two-detent"] --> DM["Door / roof module<br/>LIN responder + local anti-pinch"]
    RF["Key fob / lock request"] --> BCM["BCM<br/>LIN commander, CAN FD node"]
    BCM -->|"commands, lockout, global close"| DM
    DM -->|"position, status, faults"| BCM
    GW["Gateway / other ECUs<br/>power mode, door ajar, crash, speed"] -->|"CAN FD ISO 11898-1:2015"| BCM
    BCM -->|"status and coordination"| GW
    DM --> HB["H-bridge or relay drive<br/>PWM + current sense"]
    HB --> MOT["Brushed DC motor<br/>window or sunroof"]
    MOT --> HALL["Hall sensors A/B"]
    HALL --> DM
    HB -->|"CS / DIAG"| DM
```

## Preconditions

- **Vehicle power mode:** power mode ON/READY, or ACC/OFF within the retained-accessory-power interval (e.g., about 3 minutes after ACC/OFF while front doors stay closed, OEM-specific and *(illustrative)*, **Vendor**: Hyundai owner's manual). Opening a front door ends the interval, matching FMVSS 118 S4(e) and UNECE R21 5.8.2.5 (**Normative**).
- **Supply voltage:** 12 V nominal board net inside the validated window (9.0 V to 16.0 V, *(illustrative)*); above or below the anti-pinch validity threshold the controller is in `DEGRADED_LV` and one-touch close/global close are inhibited.
- **Position valid (normalized):** top stop and bottom stop learned and stored in non-volatile memory; after battery disconnect, Hall/position fault or lost plausibility the window is `UNINIT` and one-touch up/global close are disabled until normalization completes.
- **Healthy signal path:** Hall sensors, current-sense path and H-bridge diagnostics free of active faults; no driver thermal latch; no overcurrent condition.
- **Anti-pinch armed for closing:** speed and current/power measurement valid, pinch monitoring active in the 4 mm to 200 mm zone; obstacle zones are measured from the top edge for windows and partitions, in front of the leading edge for sliding roofs and at the trailing edge for tilting roofs (**Normative**: UNECE R21 5.8.3.1.1).
- **No blocking lockout/thermal inhibit:** the requesting switch is not disabled by child lock; the affected window is not in `COOLDOWN`.
- **Global close only:** authenticated, continuous remote/lock request; vehicle stationary or at allowed speed; no door open, crash event or other configured inhibit; remote distance within 6 m, or within 11 m if closing requires a direct line of sight / opaque-surface blocking test per FMVSS 118 S4(d), S4(g) and UNECE R21 5.8.2.8 (**Normative**, details in Alternatives).
- **Sunroof/panoramic roof:** roof panel normalized, roof switch or remote request valid, no thermal or fault inhibit; anti-pinch active at the leading edge for sliding motion and trailing edge for tilting motion.

## Inputs and Outputs

| Direction | Signal / Interface | Source / Destination | Type | Notes |
|---|---|---|---|---|
| In | Window switch request (up/down, manual detent 1, auto detent 2) | Door switches / LIN switch panel -> door module or BCM | enum `IDLE`, `UP_MANUAL`, `UP_AUTO`, `DOWN_MANUAL`, `DOWN_AUTO` | Debounce about 10-20 ms *(illustrative)*; pull-to-close switch per FMVSS 118 S6(c); two-detent semantics per Hyundai/Honda manuals |
| In | Window lockout (child lock) switch | Driver switch panel -> BCM -> door modules | bool + indicator lamp | Status distributed over LIN/hardwired; must not disable driver master or override anti-pinch |
| In | Key fob lock/unlock, door lock cylinder | RF receiver / door lock -> BCM | enum `LOCK`, `UNLOCK`, `HOLD` | Authenticated, rolling code; global close requires continuous hold (about 2-3 s, *(illustrative)*, OEM-specific) |
| In | Power mode, retained accessory timer, front-door ajar | BCM, door latch switches | enum / bool | Ends closing permission when front door opens; RAP timer OEM-specific |
| In | Vehicle speed, crash status, hood/trunk status | ABS/ESC, airbag ECU, BCM | uint8, bool | Inhibit global close/one-touch while moving or after crash (Assumption; calibratable) |
| In | Hall sensor A/B pulses | Motor shaft sensors -> door module MCU | digital pulses | Edge capture in timer; position/speed/direction; plausibility against current/power |
| In | Motor current sense | H-bridge CS output or shunt amplifier -> MCU ADC | uint16 ADC counts | Pinch detection, stall/overcurrent, ripple counting; acquisition about 1 ms with 10 ms averaging and 100 ms power average is a vendor example (ST AN2334) |
| In | Driver diagnostics | H-bridge DIAG/CS pin -> MCU GPIO/ADC | fault flags | Open load, short circuit, thermal shutdown, under/overvoltage (vendor-specific) |
| In | Supply voltage and ambient temperature | ADC / LIN roof module / CAN | uint16, int8 | Low-voltage inhibit, thermal de-rating, freeze-frame data |
| In | Sunroof/pano switch and remote requests | Roof switch, BCM | enum | Slide open/close, tilt, shade; global close includes roof panels |
| In | UDS request messages | Tester via gateway -> BCM/door module | ISO 14229-1 frames | 0x10, 0x14, 0x19, 0x22, 0x27, 0x2F, 0x31, 0x3E |
| Out | H-bridge gate control / relay drive + PWM | Door/roof module MCU -> H-bridge or relays | PWM (for example 20 kHz, ST AN2334) + direction logic | Soft start/ramp, brake or coast, cross-conduction protection |
| Out | Window/sunroof position and speed estimate | Controller internal, reported on LIN/CAN | uint16 pulses/mm, uint16 mm/s | Lost or invalid after fault -> normalization required |
| Out | LIN responder status frames | Door module -> BCM | LIN frames | Position, direction, fault status, anti-pinch event, thermal state, lockout echo |
| Out | LIN command frames | BCM -> door module | LIN frames | Manual/auto move, stop, lockout, global close enable, normalization request |
| Out | CAN FD status and coordination frames | BCM <-> gateway/other ECUs | CAN FD frames | Global close state, window status, DTC/health for gateway |
| Out | Lockout indicator | BCM/driver switch -> local LED | bool | Mirrors active child-lock state |
| Out | DTCs, freeze frames, DID data | BCM/door module NVM -> tester | UDS | Read via 0x19/0x22, cleared via 0x14 |

## State Machine

The state machine below applies per window/roof drive (one instance per motor), including the anti-pinch reversal path, thermal cooldown, low-voltage degradation, fault and normalization paths. Anti-pinch monitoring is armed in `CLOSING_MANUAL` and `CLOSING_AUTO`; it is not required in `REVERSING`, `OPENING_*` or the last 4 mm of opening near the top seal (FMVSS 118 S4(f); UNECE R21 5.8.2.6).

```mermaid
stateDiagram-v2
    [*] --> UNINIT: Power-on
    UNINIT --> NORMALIZING: Normalization requested
    UNINIT --> IDLE: Stored position valid
    NORMALIZING --> IDLE: Top and bottom limits learned
    NORMALIZING --> FAULT: Hall invalid or timeout

    IDLE --> CLOSING_MANUAL: Up switch held
    IDLE --> CLOSING_AUTO: One-touch up or global close
    IDLE --> OPENING_MANUAL: Down switch held
    IDLE --> OPENING_AUTO: One-touch down

    CLOSING_MANUAL --> IDLE: Switch released or top stop
    CLOSING_MANUAL --> REVERSING: Pinch detected
    CLOSING_MANUAL --> COOLDOWN: Overcurrent or driver thermal shutdown

    CLOSING_AUTO --> IDLE: Top stop or stop request
    CLOSING_AUTO --> REVERSING: Pinch detected or speed implausible
    CLOSING_AUTO --> COOLDOWN: Overcurrent or driver thermal shutdown
    CLOSING_AUTO --> FAULT: LIN timeout during remote close

    OPENING_MANUAL --> IDLE: Switch released or bottom stop
    OPENING_MANUAL --> FAULT: Motor circuit fault
    OPENING_AUTO --> IDLE: Bottom stop or stop request
    OPENING_AUTO --> FAULT: Motor circuit fault

    REVERSING --> IDLE: Release travel complete
    REVERSING --> COOLDOWN: Reversal limit exceeded

    COOLDOWN --> IDLE: Cool-down complete

    IDLE --> FAULT: Hall fault or motor circuit fault
    IDLE --> DEGRADED_LV: Supply below threshold
    CLOSING_AUTO --> DEGRADED_LV: Supply below threshold
    DEGRADED_LV --> IDLE: Supply recovered
    FAULT --> IDLE: Fault healed and command reissued
    FAULT --> NORMALIZING: Position lost
```

| State | Meaning | Motor drive | Anti-pinch |
|---|---|---|---|
| `UNINIT` | Position unknown (first power-on, battery disconnect, position lost) | Off | Not available; one-touch close and global close inhibited |
| `NORMALIZING` | Learn top and bottom mechanical stops under controlled request; adaptation routine may run without pinch monitoring (Microchip AVR480; Hyundai reset note) | Up to top stop, then down to bottom stop | Inhibited during learning (Assumption; aperture must be clear) |
| `IDLE` | At rest, position valid, ready for commands | Off or brake | Armed on next closing command |
| `CLOSING_MANUAL` | Continuous switch hold (detent 1) upward | PWM soft start, current and Hall monitored | Armed; reversal on pinch or stall |
| `CLOSING_AUTO` | One-touch up, global close or comfort close | PWM soft start, position/speed tracked | Armed |
| `OPENING_MANUAL` | Continuous switch hold downward | PWM down | Not applicable; stall detection only |
| `OPENING_AUTO` | One-touch down | PWM down | Not applicable; stall detection only |
| `REVERSING` | Stop, then drive down to release the obstacle | Brake then PWM down | Inactive; release travel to release position |
| `COOLDOWN` | Thermal protection active (I2t model or H-bridge thermal flag); repeated-reversal limit | Off for affected window | Inactive while inhibited |
| `DEGRADED_LV` | Supply outside validated range; auto-up and global close inhibited | Off until supply valid; manual only if anti-pinch path valid | Must be valid for any permitted closing |
| `FAULT` | Latched Hall, motor-circuit or remote-close timeout fault; DTC stored | Off for affected drive | Inactive while fault latched; normalization after repair |

Guards and transitions:

- `UNINIT -> IDLE` requires a valid stored position checksum and plausible current/power and Hall readings at power-on. `IDLE -> CLOSING_AUTO` requires one-touch/global-close enable conditions (normalized, voltage valid, no child-lock block, no fault, no thermal inhibit).
- `CLOSING_* -> REVERSING` fires when obstacle detection declares a pinch: current/power rises above the position-dependent reference while speed drops (Hall pulse period increases), or speed is implausible versus motor drive ([Microchip AVR480](https://www.microchip.com/content/dam/mchp/documents/OTH/ApplicationNotes/ApplicationNotes/doc7559.pdf); [ST AN2334](https://www.st.com/resource/en/application_note/an2334-complete-car-door-module-stmicroelectronics.pdf)). The reversal command follows within the illustrative timing budget (detection to reversal command 100 ms, release travel started within 300 ms).
- Soft stop: the top and bottom stops are learned and applied before mechanical hard stop; anti-pinch is inhibited within the last 4 mm below the top edge to avoid nuisance reversal on the seal (**Normative**: FMVSS 118 S4(f); UNECE R21 5.8.2.6, 5.8.3.1.1).
- `REVERSING -> IDLE`: release travel ends at the release position; `REVERSING -> COOLDOWN` when more than N reversals occur within a time window (N = 5 in 60 s, *(illustrative)*).
- Any unhandled fault or loss of feedback in a closing state must de-energize the motor; fail-safe reaction is "motor off, no closing motion" rather than continued closing.

## Normal Flow

One-touch up on the driver window (representative for all windows and the sunroof):

1. Vehicle is in ON/READY, supply 12.6 V *(illustrative)*, driver window normalized, no DTC, no thermal inhibit, child lock does not block the driver master switch.
2. Driver pulls the window switch to the second (auto) detent and releases it within 300 ms *(illustrative)*. The door module (via hardwired switch or LIN switch frame) validates debounce and the request.
3. Controller checks preconditions: normalized position, Hall/current path healthy, supply in range, anti-pinch armed, no thermal or fault latch, direction not blocked by child lock.
4. MCU commands the H-bridge (or relay pair) with a soft-start PWM ramp in the close direction (for example 20 kHz PWM, vendor example ST AN2334). Motor current is sampled (for example 1 ms task, averaged over 10 ms; motor power = current x estimated speed averaged over 100 ms, vendor example ST AN2334).
5. Hall pulses (or current-ripple counts in a sensorless design) update position, speed and direction; the controller compares measured current/power against the learned position-dependent reference.
6. Closing continues through the anti-pinch zone (4 mm to 200 mm opening). In the final 4 mm the seal zone is entered; the motor is stopped at the learned top soft-stop.
7. Motor is braked/off, LIN status reports position and state to the BCM, no DTC is stored. A brief opposite switch action during motion stops the window within 100 ms *(illustrative)* and returns the state machine to `IDLE`.

## Alternative Flow

- **Manual hold-to-move (detent 1):** occupant holds the switch; window moves while held and stops when released. Pulling or pushing the switch continuously to the first detent gives manual control on Honda and Hyundai vehicles.
- **One-touch down and stop request:** momentary second-detent down opens fully; a short opposite press/pull stops motion at the desired position (Hyundai/Honda manuals). Stop response target 100 ms *(illustrative)*.
- **Ventilation / partial-open mode (Assumption, calibratable):** target opening 20 mm to 50 mm *(illustrative)* requested by a switch detent, HMI setting, or remote global-open; the controller moves the window or tilts the sunroof to the target and stops. Closing from the ventilation position is a powered closing and keeps anti-pinch active unless the remaining opening is under 4 mm (FMVSS 118 S4(f); UNECE R21 5.8.2.6).
- **Global close (remote comfort close):** driver holds the lock button on the key fob (Ford: at least 2 s to close all windows and sunroof; Hyundai: more than 3 s to raise front windows, *(illustrative and OEM-specific)*). BCM authenticates the command, checks configured inhibits (front door open, crash, vehicle speed; Assumption, calibratable), then commands each door module and the roof module over LIN/CAN. Closing continues only while the button stays active and stops immediately on release, any switch press, front-door opening, or obstacle detection. Remote range is limited to 6 m, or 11 m only when closing is inhibited by an opaque surface between fob and vehicle (FMVSS 118 S4(d), S4(g); UNECE R21 5.8.2.8, **Normative**).
- **Child lock (window lockout):** driver presses the lockout switch; indicator lights and rear window/roof switches are ignored while driver master control remains active. Hyundai keeps the front passenger window operable, Honda allows only the driver's window from other seats, and UNECE R21 5.8.4.2 requires only rear window, roof-panel and partition switches to be switchable off, so front-passenger behavior is OEM/market-specific (Vendor/Normative). The lockout never disables anti-pinch.
- **Sunroof / panoramic roof anti-pinch:** sliding roof anti-pinch acts in front of the leading edge; tilting roof anti-pinch acts at the trailing edge (**Normative**: UNECE R21 5.8.3.1.1). Reversal opens to at least the initial position, at least 50 mm more open (UNECE R21 5.8.3.1.2), at least 125 mm more open or the initial position (FMVSS 118 S5.2), or, for tilting roofs, to maximum angular opening (UNECE R21 5.8.3.1.2.4). Panoramic roofs with several movable panels or a powered shade need per-panel or per-motor pinch monitoring (Assumption) with the same 100 N limit.
- **Normalization / reset after position loss:** with power ON and the aperture clear, close the window and keep pulling the switch up for at least 1 s (Hyundai reset procedure). Auto-reverse does not operate during reset, so the procedure must only be initiated when no occupant is in the aperture (Vendor; safety constraint in [Safety and Security](#safety-and-security)).

## Fault Flow

- **Hall sensor invalid (no edges, stuck, implausible speed versus current/power):** stop the motor within 100 ms *(illustrative)*, inhibit one-touch up and global close for that window, set the Hall DTC and "normalization required", and block motion unless a validated degraded mode exists. The other windows keep working.
- **Motor circuit fault (open load, short to ground/battery, overcurrent):** H-bridge DIAG/CS reports open load, short circuit or overcurrent; the driver latches off, the controller stores the motor-circuit DTC, no repeated retries beyond a configured limit, and the affected window is inoperative until serviced.
- **Network loss:** on LIN timeout longer than 300 ms *(illustrative)*, the door module aborts remote/one-touch closing, keeps local hardwired manual control with local anti-pinch, and stores a LIN timeout DTC; the BCM logs the lost node. On CAN FD loss, global close and cross-ECU coordination are inhibited while local window functions continue.
- **Low voltage:** when supply drops below the anti-pinch validity threshold (for example 9.0 V, *(illustrative)*), inhibit one-touch up and global close, park the motor off, set the supply DTC; manual closing is permitted only while anti-pinch is valid. After recovery the window stays put until a new request, and normalization is requested if position validity was lost.
- **Thermal protection:** an I2t model and/or the H-bridge thermal flag (for example 150 deg C junction minimum, resuming after a 7 deg C to 15 deg C drop, vendor-specific, ST AN4892) moves the window to `COOLDOWN`, disables the affected drive, keeps other windows available, and stores the thermal DTC. Repeated reversals (for example 5 in 60 s, *(illustrative)*) also trigger cooldown, mirroring the integral thermal breaker used in window motors (FreeASEStudyGuides).
- **Anti-pinch event / reversal limit:** the pinch DTC or event record stores position, current, speed, direction and estimated obstacle location; the window reverses and stops. A subsequent close attempt remains subject to anti-pinch on every attempt (NHTSA interpretation aiam5547, **Normative**).
- **Position lost (battery disconnect, Hall repair, prolonged undervoltage):** state returns to `UNINIT`, one-touch and global close are disabled, and normalization is required (UDS routine 0x31 or the OEM reset sequence).
- **Conflicting switch requests:** simultaneous opposite requests from master and local switch stop the window (Hyundai manual), a plausible degradation that avoids motor fighting and excess current.

## Requirements

All requirements below are in the allocated block `REQ-BODY-WIN-001`..`010` and are **Draft**. ASIL values are engineering allocations pending the project HARA; see [Safety and Security](#safety-and-security).

| ID | Title | Requirement | Rationale | ASIL | Source | Verification | Scenarios | Status |
|---|---|---|---|---|---|---|---|---|
| REQ-BODY-WIN-001 | One-touch up and down | The window controller shall move the selected window fully up or fully down after a momentary second-detent switch actuation shorter than 300 ms (illustrative threshold) when the window is normalized, power mode is ON or retained accessory power is active, no child-lock, thermal or fault inhibit applies, and closing anti-pinch monitoring is available. | Customer comfort and single-tap operation offered by OEMs; auto-up is the hazardous closing mode that depends on anti-pinch. | B | Assumption; OEM manuals (Hyundai, Honda) | Test - HIL and vehicle one-touch timing, stop and position tests | SCN-BODY-WIN-001 | Draft |
| REQ-BODY-WIN-002 | Anti-pinch force limit and reversal | While closing a window or roof panel, the controller shall detect an obstacle and stop and reverse direction before the squeezing force on a test rod reaches 100 N anywhere in the 4 mm to 200 mm opening zone, and after reversal shall open to at least the position at closing initiation, or at least 125 mm more open than the reversal position (FMVSS 118 S5.2), or at least 50 mm more open (UNECE R21 5.8.3.1.2), with detection-to-reversal commanded within 100 ms and release travel started within 300 ms (illustrative timing budget; regulations limit force, not time). | Regulatory pinch protection (FMVSS 118 S5.1; UNECE R21 5.8.3.1.1) and injury prevention for fingers, hands and necks. | B | FMVSS 118 S5.1, S5.2; UNECE R21 5.8.3.1.1, 5.8.3.1.2 | Test - bench pinch-force test with force-deflection rods (65 N/mm for rods 25 mm or smaller per FMVSS 118 S8.1; 10 +/- 0.5 N/mm per UNECE R21 5.8.3.1.3), HIL fault injection, vehicle test | SCN-BODY-WIN-002 | Draft |
| REQ-BODY-WIN-003 | Global close with anti-pinch and authenticated request | On authenticated continuous remote or lock activation held for at least 2 s (illustrative, OEM-specific), the BCM shall close all windows and the sunroof or panoramic roof with anti-pinch active on every panel, shall stop closing when the button is released, when any switch is pressed, when a door opens, or when an obstacle is detected, and shall accept remote closing only within 6 m, or 11 m with an opaque-surface (direct line-of-sight) test (FMVSS 118 S4(g)); requests shall be freshness-protected and rejected unless issued by the vehicle key or lock system. | Unsupervised closing is the highest-risk mode; FMVSS 118 S4(c), S4(d), S4(g) and UNECE R21 5.8.2.4, 5.8.2.8 set the conditions; ISO/SAE 21434 requires access control for remote commands. | B | FMVSS 118 S4(c), S4(d), S4(g); UNECE R21 5.8.2.4, 5.8.2.8; ISO/SAE 21434:2021; OEM manuals (Ford, Hyundai) | Test - vehicle remote range, opaque-surface and release-stop tests; HIL obstacle injection; security negative tests | SCN-BODY-WIN-002, SCN-BODY-WIN-003 | Draft |
| REQ-BODY-WIN-004 | Ventilation and partial-open position | The window and sunroof controller shall support a ventilation or partial-open position (target opening 20 mm to 50 mm, illustrative and calibratable) requested by a dedicated switch, remote global-open or HMI setting, and shall keep anti-pinch and thermal protection active for every subsequent powered closing unless the remaining opening is less than 4 mm (FMVSS 118 S4(f); UNECE R21 5.8.2.6). | Cabin ventilation and comfort; preserves pinch protection when closing from a partial-open position. | QM | Assumption; FMVSS 118 S4(f); UNECE R21 5.8.2.6 | Test - HIL and vehicle position accuracy and closing-from-vent tests | SCN-BODY-WIN-001 | Draft |
| REQ-BODY-WIN-005 | Child lock (window lockout) | When the driver-controlled window lockout switch is active, the controller shall reject opening and closing requests from rear door window switches and rear roof switches, shall keep the driver master control and auto-reverse active, and the lockout shall not override or disable anti-pinch; the lockout state shall be shown by the switch indicator and restored after power cycle. | Child safety; UNECE R21 5.8.4.2 requires rear window, roof and partition switches to be switchable off by a driver-controlled switch forward of the front seat R points and that it shall not override auto-reverse. | A | UNECE R21 5.8.4.2; OEM manuals (Hyundai, Honda) | Test - HIL and vehicle child-lock functional and anti-pinch override tests | SCN-BODY-WIN-003 | Draft |
| REQ-BODY-WIN-006 | Thermal protection | The controller shall estimate motor and driver thermal load from current and run time (I2t model) and shall inhibit the affected window or roof drive when the thermal threshold is reached or when the H-bridge reports thermal shutdown (for example 150 deg C junction with about 7 deg C to 15 deg C hysteresis, vendor-specific), allowing motion again only after cool-down (for example 30 s, illustrative) while other windows remain available. | Protects motor windings, brushes and electronics from overheating during stall, ice binding or repeated reversal; OEMs use integral thermal breakers and smart H-bridges with thermal shutdown. | QM | ST AN4892 (H-bridge thermal shutdown); FreeASEStudyGuides (window circuit breaker); Assumption (I2t thresholds) | Test - stall and repeated-reversal heating tests, thermal chamber test, HIL fault injection | SCN-BODY-WIN-005 | Draft |
| REQ-BODY-WIN-007 | Hall and motor circuit fault reaction | The controller shall detect Hall sensor faults (no edges, stuck, implausible speed versus current or power), motor circuit faults (open load, short circuit, overcurrent) and LIN communication timeout, shall stop the affected motor within 100 ms (illustrative), shall inhibit one-touch auto-up and global close for the affected window, shall keep anti-pinch protection valid for any motion still permitted, and shall store a DTC. | Faults in the position or current feedback path can defeat anti-pinch; fail-safe reaction preserves the safety goal. | B | ST AN2334 (open load, short circuit, thermal diagnostics); Microchip AVR480; ISO 14229-1:2020 | Test - HIL fault injection (Hall stuck, open load, short to ground, LIN cut) and vehicle test | SCN-BODY-WIN-004 | Draft |
| REQ-BODY-WIN-008 | Diagnostics via UDS and DTC storage | The controller shall store and expose DTCs for Hall sensor fault, motor circuit fault, window normalization required, LIN timeout, thermal protection active, supply out of range and anti-pinch event, and shall support UDS services 0x19 ReadDTCInformation, 0x14 ClearDiagnosticInformation, 0x22 ReadDataByIdentifier, 0x2F InputOutputControlByIdentifier and 0x31 RoutineControl (normalization) per ISO 14229-1, with DTC format per SAE J2012 and ISO 15031-6. | Serviceability, fault isolation and verification of safety mechanisms; UDS is the standard diagnostic protocol. | QM | ISO 14229-1:2020; AUTOSAR Classic Platform (Dcm/Dem); SAE J2012 | Test - diagnostic tester conformance test, HIL fault injection, DTC read and clear tests | SCN-BODY-WIN-002, SCN-BODY-WIN-004, SCN-BODY-WIN-005 | Draft |
| REQ-BODY-WIN-009 | LIN switch and CAN coordination | The door/window module shall operate as a LIN responder per ISO 17987 accepting window and lockout commands and reporting position, status and faults to the BCM (LIN commander) with a cyclic schedule (for example 20 ms LIN frame cycle, illustrative), and the BCM shall coordinate global close and status over CAN FD per ISO 11898-1:2015; on LIN frame timeout longer than 300 ms (illustrative) the door module shall stop one-touch and remote closing, keep local manual operation with local anti-pinch, and set a LIN timeout DTC. | Real door architectures use LIN for switches and window motors and CAN for cross-ECU coordination; loss of network must not remove local pinch protection. | QM | ISO 17987 (LIN); ISO 11898-1:2015; TI E2E door-module FAQ; ST AN2334; GM TechLink LIN diagnostics; Assumption (timeouts) | Test - HIL LIN schedule and timeout injection, CAN FD gateway test, vehicle network test | SCN-BODY-WIN-001, SCN-BODY-WIN-003, SCN-BODY-WIN-004 | Draft |
| REQ-BODY-WIN-010 | Low-voltage behaviour and normalization | The controller shall operate on a 12 V nominal supply over the validated voltage range (9 V to 16 V, illustrative, to be confirmed against OEM electrical-load profiles), shall inhibit one-touch auto-up and global close when supply falls below the validity threshold for anti-pinch sensing (for example below 9 V, illustrative), shall park the motor off, shall set a supply DTC, and after recovery shall not move any window until a new request is received and shall require normalization if the stored position is invalid. | Low supply can corrupt Hall/current sensing and motor torque; fail-safe behaviour prevents unintended or unprotected closing. | A | Assumption; OEM 12 V electrical-load profile (to be confirmed) | Test - programmable supply ramp, cranking profile, HIL fault injection and vehicle test | SCN-BODY-WIN-005 | Draft |

Requirement types covered: functional (001, 003, 004, 005), performance/timing (001, 002, 006, 007, 009), safety (002, 003, 005, 007, 010), security (003 authentication/freshness; see [Safety and Security](#safety-and-security)), diagnostics (008), interface (009), configuration/calibration (004 ventilation target, 006 thermal thresholds, 010 voltage thresholds), environmental (006, 010).

## Scenarios

#### SCN-BODY-WIN-001 - Normal one-touch up/down and ventilation mode

- **Given (Preconditions):** Vehicle in ON/READY, driver window normalized (top and bottom limits learned), no active DTC, no thermal or child-lock inhibit, supply 12.6 V *(illustrative)*, ambient 20 deg C.
- **When (Trigger):** Driver pulls the driver switch to second detent and releases within 300 ms *(illustrative)*; later the driver stops a one-touch down with a brief opposite press; finally the driver selects ventilation mode from a partially open position.
- **Then (Expected Behaviour):** Window soft-starts upward, tracks position from Hall pulses, stops at the learned top soft-stop within the target closing time, and reports `IDLE` with position on LIN; one-touch down opens fully and stops on the brief opposite press; ventilation command moves the window to the 20-50 mm *(illustrative)* target opening and stops there without a DTC.
- **Fault Injection:** None (normal scenario); boundary check with supply at 9.5 V *(illustrative)* and switch actuation exactly at the 300 ms one-touch threshold.
- **Recovery:** Not applicable; any stop request during automatic motion shall bring the motor to rest within 100 ms *(illustrative)* and return to `IDLE`.
- **Linked Requirements:** REQ-BODY-WIN-001, REQ-BODY-WIN-004, REQ-BODY-WIN-009.

#### SCN-BODY-WIN-002 - Obstacle anti-pinch during one-touch up and global close

- **Given (Preconditions):** Driver window normalized and closing automatically (one-touch up, then repeated as part of global close), anti-pinch armed for the 4 mm to 200 mm zone, Hall and current-sense paths healthy.
- **When (Trigger):** A 25 mm test rod with 65 N/mm force-deflection (FMVSS 118 S8.1) or a test rod with 10 +/- 0.5 N/mm force-deflection (UNECE R21 5.8.3.1.3) is held in the aperture about 100 mm below the top edge during closing; a second run inserts a 4 mm rod near the top seal; a third run injects an obstacle at the 200 mm boundary.
- **Then (Expected Behaviour):** Controller detects the obstacle (current/power rise with falling speed), stops and reverses the motor within the timing budget (100 ms detection to reversal command, 300 ms to release travel, *(illustrative)*), keeps measured squeezing force below 100 N, opens at least to the closing-initiation position or at least 125 mm more open (FMVSS 118 S5.2) / at least 50 mm more open (UNECE R21 5.8.3.1.2), and records the anti-pinch event. Inside the last 4 mm no reversal is required (FMVSS 118 S4(f)) and seal contact does not falsely trip anti-pinch.
- **Fault Injection:** Obstacle at the 4 mm and 200 mm zone boundaries; Hall edge loss injected during reversal; frozen current reference during closing; 4 mm thin rod for boundary awareness.
- **Recovery:** Window stops in `IDLE` after release travel; the next closing request is accepted with anti-pinch armed on every attempt; five pinches within 60 s *(illustrative)* move the window to `COOLDOWN`; event data and DTC are readable with UDS 0x19/0x22.
- **Linked Requirements:** REQ-BODY-WIN-002, REQ-BODY-WIN-003, REQ-BODY-WIN-008.

#### SCN-BODY-WIN-003 - Child lock active with driver master and remote global close

- **Given (Preconditions):** Vehicle ON, child lock (window lockout) pressed by the driver with indicator on, rear door switches powered and reachable over LIN, anti-pinch healthy, rear left window partly open, sunroof closed.
- **When (Trigger):** Rear passenger presses the rear left window switch up; then the driver operates the rear left window from the master switch; then the driver locks the vehicle and holds the lock button on the key fob for more than 3 s *(illustrative, OEM-specific)* for global close.
- **Then (Expected Behaviour):** The rear switch request is ignored and no motor moves; the lockout indicator stays on; the driver master switch still moves the rear left window with anti-pinch active; global close requests closing of all windows and the sunroof with anti-pinch active on each panel, and stops immediately when the lock button is released or a front door opens.
- **Fault Injection:** Stale or replayed LIN closing request from a rear switch panel while lockout is active; unauthenticated remote close frame injected on CAN; obstacle placed in the left rear window during global close.
- **Recovery:** Faulty or unauthenticated requests are rejected without motion and without setting a false anti-pinch event (security event logged if configured); the obstacle causes reversal on the affected window, the anti-pinch event is stored, other panels stop or finish according to calibration, and the lockout state persists after a power cycle.
- **Linked Requirements:** REQ-BODY-WIN-003, REQ-BODY-WIN-005, REQ-BODY-WIN-009.

#### SCN-BODY-WIN-004 - Hall sensor fault, motor circuit fault and LIN timeout

- **Given (Preconditions):** Vehicle ON, driver window normalized and moving up under one-touch control, door module communicating with the BCM over LIN.
- **When (Trigger):** Fault injection runs in sequence: (a) Hall signal A is stuck low while the motor runs; (b) motor harness open load and then short to ground are applied on the bench; (c) the LIN bus is opened for longer than 300 ms *(illustrative)*.
- **Then (Expected Behaviour):** (a) The controller detects missing or implausible Hall edges within 100 ms *(illustrative)*, stops the motor, inhibits one-touch up and global close for that window, stores the Hall DTC and sets normalization required; (b) the H-bridge reports open load or short circuit, the driver latches off, the motor-circuit DTC is stored and no further drive is attempted; (c) the door module detects the LIN timeout, aborts one-touch/remote closing, keeps local manual operation with local anti-pinch, stores the LIN timeout DTC, and the BCM records the lost node.
- **Fault Injection:** Hall A stuck low; Hall B phase inversion; motor harness open; motor output short to ground (bench only); LIN wire open; corrupted LIN frame with bad checksum.
- **Recovery:** After repair, the tester clears DTCs with UDS 0x14 and runs the normalization routine 0x31 (top stop then bottom stop) to restore one-touch; after LIN restoration the next valid frame refreshes status and the timeout DTC heals after its debounce; the vehicle remains drivable with a degraded affected window.
- **Linked Requirements:** REQ-BODY-WIN-007, REQ-BODY-WIN-008, REQ-BODY-WIN-009.

#### SCN-BODY-WIN-005 - Low voltage and thermal protection

- **Given (Preconditions):** Vehicle ON, rear right window normalized and repeatedly closed against a blocked seal or operated continuously up/down, supply initially 12.5 V *(illustrative)*.
- **When (Trigger):** Supply is ramped from 12.5 V down to 8.0 V *(illustrative)* while one-touch up is requested; separately the rear right motor is stalled in repeated cycles (bench) until the I2t model reaches its limit or the H-bridge thermal flag is asserted (junction about 150 deg C, vendor example).
- **Then (Expected Behaviour):** Below the low-voltage threshold the controller inhibits one-touch up and global close, parks the motor off, stores the supply DTC, and permits manual close only while anti-pinch sensing remains valid; when the thermal limit is reached the affected window enters `COOLDOWN` with drive disabled and a thermal DTC, while the other windows remain operable. No closing motion occurs without valid anti-pinch protection.
- **Fault Injection:** Programmable supply ramp 12.5 V -> 8.0 V -> 12.5 V; repeated stall current pulses (bench); H-bridge thermal flag asserted via HIL; supply dip during closing.
- **Recovery:** After supply returns above 9.0 V *(illustrative)* and debounce, the controller returns to `IDLE` and requires a new user request; if position validity was lost, normalization is requested; after cool-down (30 s, *(illustrative)*) or H-bridge hysteresis clears, the affected window works again and the DTC heals or can be cleared.
- **Linked Requirements:** REQ-BODY-WIN-006, REQ-BODY-WIN-008, REQ-BODY-WIN-010.

## Diagnostics

DTC handling follows ISO 14229-1:2020 (3-byte DTC + status byte; status bits such as testFailed, pendingDTC, confirmedDTC, testNotCompletedThisOperationCycle, warningIndicatorRequested) and the OEM diagnostic specification. DTC codes below are illustrative placeholders in body-system `B` format and must be mapped to SAE J2012 / ISO 15031-6 aligned OEM DTCs before release; they are not SAE-defined codes.

| DTC (illustrative) | Description | Detection | Debounce / healing | Freeze frame / extended data | Safe reaction |
|---|---|---|---|---|---|
| `B0A10` | Hall sensor A circuit fault | No edges while motor driven, stuck level, or speed implausible versus current/power | Fail after 200 ms or 10 motor revolutions (illustrative); heal after 3 fault-free operation cycles | Window position, direction, current, PWM duty, supply voltage, ambient temperature | Stop motor within 100 ms, inhibit auto-up and global close, set normalization required |
| `B0A11` | Hall sensor B circuit fault | Phase/quadrature implausibility between Hall A and B | Same debounce as Hall A | Hall edge counts, direction estimate, supply voltage | Same as Hall A; affected window degraded |
| `B0B01` | Window motor circuit open load | H-bridge DIAG/CS reports open load at active drive | Fail after 200 ms of commanded drive (illustrative); heal after successful drive cycle | Commanded direction/duty, measured current, supply voltage | Latch off drive, inhibit auto-up, log DTC |
| `B0B02` | Window motor circuit short or overcurrent | H-bridge overcurrent/short flag or current above stall threshold | Fail within 10 ms (illustrative, hardware-level); heal after fault removed and confirmed cycle | Peak current, supply voltage, driver status | Latch off H-bridge, window inoperative, other windows unaffected |
| `B0C10` | Window normalization required | Position invalid: NVM checksum failure, battery disconnect, Hall fault, position plausibility failure | Set immediately on position loss; heal only after successful normalization routine | Stored position, checksum status, last normalization result | Disable one-touch up and global close; allow controlled normalization only |
| `B0D01` | LIN communication timeout | No valid LIN frame from commander for longer than 300 ms (illustrative) | Fail after timeout; heal after valid frames received for 3 cycles (illustrative) | Last received frame ID, timeout counter, local switch state | Abort remote/one-touch close, keep local manual with local anti-pinch, DTC |
| `B0E01` | Window motor thermal protection active | I2t model limit reached, driver thermal shutdown flag, or repeated-reversal limit | Fail at threshold; heal after cool-down timer or hysteresis and 3 clean cycles (illustrative) | Estimated motor temperature/thermal load, run time, stall time, ambient temperature | Enter `COOLDOWN`, inhibit affected window, keep other windows available |
| `B0E02` | Window supply voltage out of range | Supply below 9.0 V or above 16.0 V (illustrative thresholds) | Fail after 500 ms (illustrative); heal after 500 ms in valid range | Supply voltage min/max, power mode | Inhibit auto-up/global close, park motor off, require new request |
| `B0F01` | Anti-pinch protection triggered or reversal limit | Pinch detection event or reversal counter above limit | Event memory with counter; healing per OEM event policy | Position, speed, current/power at detection, direction, obstacle distance estimate, reversal count | Stop and reverse; cooldown after limit; never silently disable anti-pinch |

UDS services used (ISO 14229-1:2020):

| Service | SID | Typical use in this function |
|---|---|---|
| DiagnosticSessionControl | 0x10 | Default, extended and safety-system sessions for window diagnostics |
| ClearDiagnosticInformation | 0x14 | Clear DTCs after repair and successful re-test |
| ReadDTCInformation | 0x19 | Sub-functions 0x01, 0x02, 0x04, 0x06 to read DTCs by status mask, snapshot and extended data |
| ReadDataByIdentifier | 0x22 | Window position, Hall counts, motor current, PWM duty, supply voltage, thermal state, lockout state, anti-pinch counters |
| SecurityAccess | 0x27 | Unlock protected services such as 0x2F and 0x31 where required by OEM security policy |
| InputOutputControlByIdentifier | 0x2F | Short forced drive for service (speed/duration limited, anti-pinch and overcurrent still active, inhibited at vehicle speed) |
| RoutineControl | 0x31 | Normalization routine (start/stop/result) and anti-pinch/H-bridge self-test |
| TesterPresent | 0x3E | Keep extended session alive during diagnostics |

Diagnostic constraints: DTCs are stored in non-volatile memory, survive sleep/wake, and include freeze-frame data captured at first failure. Forced control and normalization (0x2F, 0x31) are inhibited while the vehicle is moving and require an unlock/security level so that a diagnostic tester cannot bypass anti-pinch or close windows on occupants. Setting/clearing DTCs and event memory should be available through AUTOSAR Classic Platform Dcm/Dem or equivalent ([AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/)).

## Safety and Security

### Safety

- **Hazard and safety goal:** the hazardous behaviour is unintended or unprotected closing of a power window, sunroof or panoramic roof panel on a person (finger, hand, arm or neck), especially by a child who cannot release the switch. The safety goal is to avoid injury by keeping closing force below the regulatory limit and reversing before harm. Hazard link: HAZ for "window/roof closes on occupant or obstacle with force above 100 N or fails to reverse"; safe state is motor de-energized/braked with no closing motion and anti-pinch valid for any permitted motion.
- **Regulatory pinch requirements (Normative):** FMVSS 118 S5.1 requires stop and reverse before contacting certain test rods or before exerting squeezing force of 100 N or more on a 4 mm to 200 mm test rod; S5.2 defines reversal opening (initial position, at least 125 mm more open, or a 200 mm rod fits); UNECE R21 5.8.3.1.1 requires reversal before pinch force above 100 N in the 200 mm to 4 mm opening (front leading edge of sliding roofs, trailing edge of tilting roofs), with opening options in 5.8.3.1.2 (200 mm rod, initial position, at least 50 mm more open, or maximum tilt angle). FMVSS 118 S5.1 applies to closing under any circumstances outside S4, and NHTSA interpretation aiam5547 states the S5 force limit applies to each closing attempt. UNECE R21 5.8.4.1 requires continuous actuation for closing except auto-reverse, one-touch (5.8.2.9) or door-closed cases, and 5.8.4.2 requires the child-lock switch not to override the auto-reversing device. EU type approval Regulation (EU) 2018/858 Annex II applies all UN R21 paragraph 5.8 requirements to power windows, roof-panel and partition systems.
- **ISO 26262 ASIL discussion:** ISO 26262-3 HARA assigns ASIL from severity (S), exposure (E) and controllability (C) for each hazardous event ([ISO 26262-3:2018 catalogue excerpt](https://standards.iteh.ai/catalog/standards/iso/311ece00-9696-4eb1-bd1a-aec2b4219d47/iso-26262-3-2018)). A public worked example rates "glass keeps closing with injurious force on a child's hand in the aperture" as S2, E2, C3, which yields ASIL A, and warns that an anti-pinch reverse must not be credited to improve controllability before the safety goal exists ([SDV Atlas HARA](https://sdvatlas.com/wiki/functional-safety/hara/)). A second public example also lists the window-lifter pinching-limit hazard as ASIL A with safety goal "avoid unintended closing" ([IJSART 2024 excerpt](https://ijsart.com/public/storage/paper/pdf/IJSARTV10I898392.pdf)). In contrast, a TI functional-safety whitepaper states that ASIL B has become the entry threshold for body control and comfort systems, lists anti-pinch windows under ASIL B and sunroof control under ASIL A, and cites >=90% single-point fault coverage for ASIL B (**Vendor claim**: [TI SPRADP9](https://www.ti.com/lit/wp/spradp9/spradp9.pdf)). This page therefore allocates ASIL B conservatively to anti-pinch force/reversal (REQ-BODY-WIN-002), global close (REQ-BODY-WIN-003), one-touch auto-up (REQ-BODY-WIN-001) and fault reaction (REQ-BODY-WIN-007), ASIL A to child lock (REQ-BODY-WIN-005) and low-voltage behaviour (REQ-BODY-WIN-010), and QM to comfort, thermal, diagnostics and interface requirements; the project HARA must confirm the final ASIL and FTTI (S2/E2/C3 would support ASIL A; higher exposure for rear windows, global close, or an OEM safety goal of ASIL B supports ASIL B).
- **Fault-tolerant time interval (Assumption):** the FTTI is the time from first obstacle contact to reaching 100 N, which depends on window speed, mechanical compliance and the test-rod force-deflection ratio. A detection-to-reversal budget of 100 ms plus release travel start within 300 ms *(illustrative)* must be shown to keep measured rod force below 100 N for all positions and supply voltages; regulations constrain force, not time. Bench pinch tests with the specified rods (FMVSS 118 S8.1 65 N/mm for rods 25 mm or smaller and 20 N/mm for larger rods; UNECE R21 5.8.3.1.3 10 +/- 0.5 N/mm) and fault injection are the verification of record.
- **Safe state and degradation:** safe state is motor de-energized/braked, no closing motion, and anti-pinch active for any still-permitted motion. On Hall/current/motor/network/low-voltage faults the function degrades by removing automatic/remote closing and retaining only manual motion with valid anti-pinch, or no motion for that window; other windows remain available. Normalization is the only mode in which anti-pinch may be inactive, and it must be restricted to a clear-aperture condition with the driver present (Assumption; Hyundai's reset note confirms auto-reverse does not operate while resetting).
- **SOTIF (ISO 21448) considerations:** sensing limitations such as objects thinner than 4 mm (not detected by auto-reverse, per Hyundai owner's manual and the 4 mm regulatory boundary), soft or compliant objects, ice/seal friction, aftermarket window tint or deflectors that change friction and force, and temperature/ageing effects require adaptive references, blocking-point learning and validation across environmental conditions. Microchip AVR480 describes learning blocking points to reduce false pinches; false negatives remain a SOTIF concern and are mitigated by diagnostics and end-of-line/periodic test coverage. Anti-pinch is not credited to lower the HARA controllability rating before the safety goal is set (SDV Atlas).
- **Freedom from interference:** anti-pinch monitoring and its current/Hall acquisition must be protected from QM comfort software (memory protection, timing monitoring, watchdog, independent ADC/timer paths); safety-relevant LIN/CAN signals need end-to-end protection and timeout supervision; state-of-the-art practice adds over/under-voltage, over-temperature and watchdog supervision in smart window-lift devices (**Vendor**: [EBV/Infineon functional safety page](https://my.avnet.com/ebv/products/product-highlights/infineon-functional-safety-iso26262)).

### Security

- **Remote command authentication:** global close/open and remote one-touch requests must be authenticated and freshness-protected (rolling code, counter or challenge-response) by the key fob/RF receiver and accepted only from the vehicle's paired key/lock system; replayed or injected CAN/LIN requests are rejected and logged where a security event logger exists. This follows ISO/SAE 21434:2021 access-control and threat-analysis practice for remote body functions ([ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html)).
- **LIN exposure:** LIN has no native authentication or encryption, so a switch panel or LIN wire is a plausible attack surface; mitigations are plausibility checks (frame IDs, checksums, state consistency), separation of safety anti-pinch in the local door module, and gateway filtering between CAN FD and LIN; a compromised LIN node must not be able to bypass anti-pinch or override child lock.
- **Diagnostics security:** 0x2F forced control, 0x31 normalization and 0x14 clear require an authenticated security level (0x27) and are inhibited while the vehicle is moving; audit/log anti-pinch override attempts and normalization runs (Assumption; align with OEM diagnostic security policy).
- **Relay and distance attacks:** remote closing range rules (6 m, or 11 m with opaque-surface blocking) and continuous activation reduce accidental and relay-assisted closing; relay attacks on remote keyless systems remain a residual risk that should be covered in the TARA.

## Failure Modes and Degradation

| Failure mode | Effect | Detection | Safe reaction / degradation |
|---|---|---|---|
| Hall sensor stuck, open or no pulses | Position/speed lost; anti-pinch speed signal invalid | Hall edge monitor versus motor drive and current/power | Stop motor within 100 ms, inhibit auto-up/global close, Hall DTC, normalization required after repair |
| Hall sensor noisy or EMI-disturbed | Spurious position or speed | Plausibility between Hall A/B and current/power; filter and debounce | Ignore implausible edges, fall back to debounced estimation; persistent fault -> Hall DTC and inhibit |
| Current-sense path drift or open | Torque/pinch estimation biased; possible false or missed pinch | Plausibility versus expected current/power or redundant sensing; H-bridge CS diagnostic | Inhibit auto-up/global close, motor-circuit DTC; manual motion only if independent speed-based pinch detection is validated |
| Motor open load | Window/roof inoperative | H-bridge open-load DIAG | Latch off, DTC, affected drive disabled, no retries beyond limit |
| Motor short circuit or overcurrent | Driver stress, overheating, possible unintended motion | H-bridge overcurrent/short flag, current threshold | Latch off H-bridge, DTC, affected window disabled, other windows unaffected |
| H-bridge thermal shutdown | Drive disabled at about 150 deg C junction (vendor example) | DIAG/CS thermal flag, junction temperature sensor | `COOLDOWN`, thermal DTC, resume after 7-15 deg C hysteresis and no repeated fault |
| Motor thermal overload (stall, ice, repeated reversal) | Motor/brushes overheat; integral breaker opens or I2t limit reached | I2t model from current and run time; motion absent despite drive | Inhibit affected window until cool-down (30 s, illustrative), thermal DTC, other windows available |
| Anti-pinch false positive (rough seal, ice, bumps, accessories) | Nuisance reversal, incomplete closing | Pinch event signature; repeated events at same position | Adaptive reference and blocking-point learning, seal-zone inhibit in last 4 mm; never disable anti-pinch globally |
| Anti-pinch false negative (object < 4 mm, soft object, sensor fault) | Unprotected closing with injury risk | Bench/vehicle pinch validation, diagnostics, periodic self-test | 4 mm exemption is regulatory boundary; diagnostics latch faults; SOTIF validation and warnings against accessories |
| LIN timeout, corruption or short | Loss of remote/one-touch commands and status | LIN frame timeout, checksum, schedule monitoring | Abort remote/one-touch closing, keep local manual with local anti-pinch, LIN timeout DTC |
| CAN FD loss or gateway failure | No global close coordination or vehicle-state signals | CAN timeout, BCM monitoring | Inhibit global close/remote close, local functions continue, communication DTC |
| Low supply voltage or cranking dip | Weak motor, invalid Hall/current sensing | Under-voltage monitor | `DEGRADED_LV`: inhibit auto-up/global close, park motor off, DTC, require new request after recovery |
| Overvoltage / load dump | Driver and sensor stress | Over-voltage monitor, H-bridge protection | Inhibit motor drive until supply valid, DTC, resume in `IDLE` |
| Position lost (battery disconnect, NVM corruption) | One-touch and pinch zone not calibrated | NVM checksum, position plausibility | `UNINIT`, disable auto-up/global close, require normalization |
| Conflicting or stuck switches | Motor direction fight, high current | Plausibility of switch inputs, both directions active | Stop motor, ignore conflicting request, DTC if persistent |
| Child-lock switch or indicator failure | Rear switches not disabled or indicator mismatch | Lockout state versus indicator feedback, LIN echo | Anti-pinch remains active; log DTC; default to locked or last valid state per OEM policy (Assumption) |
| Replayed or spoofed global close | Unintended closing without occupant awareness | Authentication/freshness check in RF receiver/BCM | Reject request, no motion, security event log |
| Normalization started with occupant in aperture | Closing without anti-pinch during learning | Normalization routine preconditions, switch hold pattern | Restrict normalization to clear aperture and service/low-speed conditions; warn in owner's manual; consider keeping anti-pinch active until top soft-stop learned |
| Ice or water binding in window/roof seal | Stall or false pinch at start of travel | Stall current, speed profile, blocking-point learning | Reverse/stop, cooldown after repeated stalls, prompt occupant; do not permanently disable anti-pinch |

## Interfaces

| Interface / Signal | Peer | Network / Bus | Direction | Notes |
|---|---|---|---|---|
| Window switch request (up/down manual and auto) | Door switch panel -> BCM or door module | Hardwired or LIN (ISO 17987) | In | Two-detent switch; pull-to-close per FMVSS 118 S6(c); debounce 10-20 ms (illustrative) |
| Window/lockout command frames | BCM (LIN commander) -> door module (responder) | LIN, 1-wire, 12 V | Out from BCM / In to module | Manual/auto, stop, lockout, global close, normalization; cyclic schedule about 20 ms (illustrative) |
| Window status frames | Door module -> BCM | LIN | In to BCM | Position, direction, state, fault, anti-pinch event, thermal state; timeout 300 ms (illustrative) |
| Global close/open request | Key fob / RF receiver -> BCM | RF link then CAN FD / private | In to BCM | Authenticated and freshness-protected; continuous hold 2-3 s (illustrative); release stops |
| Power mode, RAP timer, front-door ajar | BCM, door latch switches -> door modules | Hardwired / LIN / CAN FD | In | Closing allowed during RAP interval; ends when front door opens (FMVSS 118 S4(e); UNECE R21 5.8.2.5) |
| Vehicle speed, crash status, hood/trunk | ABS/ESC, airbag ECU, BCM -> BCM/door modules | CAN FD (ISO 11898-1:2015) | In | Inhibit global close and one-touch close when moving or after crash (Assumption; calibratable) |
| Motor drive (PWM, direction, brake) | Door/roof module MCU -> H-bridge or relays | Private PWM / GPIO | Out | Example 20 kHz PWM with soft start and cross-conduction protection (ST AN2334, ST AN4892) |
| Hall sensor A/B | Motor -> door module MCU | Private digital pulses | In | Position, speed, direction; timer capture; plausibility against current/power |
| Current sense and driver diagnostics | H-bridge CS/DIAG -> MCU ADC/GPIO | Private analog / digital | In | Pinch torque, stall, open load, short, thermal flag |
| Sunroof/panoramic roof commands and status | Roof switch, BCM <-> roof module | LIN or hardwired | In / Out | Slide, tilt, shade; leading-edge/trailing-edge anti-pinch; global close participation |
| Diagnostic communication | Tester -> gateway -> BCM/door module | CAN FD / DoIP then LIN or internal | Bidirectional | UDS ISO 14229-1: 0x10, 0x14, 0x19, 0x22, 0x27, 0x2F, 0x31, 0x3E |
| Power supply and ground | Battery / power distribution -> modules | 12 V private | In | 9-16 V validated range (illustrative); load-dump and reverse-battery protection in driver stage |

## Open Questions

- **Baseline architecture:** should the book present BCM-integrated relay/H-bridge outputs or LIN door modules with local anti-pinch as the default? Impact: ASIL allocation, LIN timeout behavior, DTC location, harness cost.
- **Market and regulation set:** FMVSS 118 only, UNECE R21 only, or both; which R21 amendment level applies (01 series plus later supplements, and the 2026 WP.29 proposal for automated driving systems to require auto-reverse and forbid ADS override)? Impact: one-touch eligibility, reversal release position (125 mm vs 50 mm vs initial position), remote range and line-of-sight rules.
- **Final ASIL and FTTI:** project HARA must confirm ASIL A vs ASIL B for anti-pinch (public HARA examples yield ASIL A; vendor whitepaper positions ASIL B as body/comfort baseline) and quantify FTTI and diagnostic coverage targets. Impact: safety architecture, lockstep/watchdog needs, SPFM/LFM targets, software partitioning.
- **Manual hold-to-close reversal semantics:** OEM manuals differ (Hyundai: about 30 cm release on auto-up vs about 2.5 cm when switch is held, and auto-reverse suppressed if switch is pulled again within 5 s after a reversal), while NHTSA interpretation aiam5547 states the FMVSS 118 S5 force limit applies to each closing attempt. Impact: legal compliance in US market and calibration of manual reversal travel.
- **Child-lock scope:** whether front passenger window is also disabled (Honda: only driver's window works when lockout is on; Hyundai: front passenger remains operable; UNECE R21 requires only rear switches to be switchable off). Impact: market-specific configuration and HMI indicator behavior.
- **Ventilation mode definition:** target opening, trigger source (switch detent, remote global-open, sunroof tilt, HMI/infotainment setting), and whether anti-pinch stays active when closing from the ventilation position. Impact: requirements 004 and HMI design.
- **Thermal model parameters:** motor I2t constants, stall current, cool-down times, sunroof duty cycle, and whether the H-bridge or the motor integral breaker dominates. Impact: REQ-BODY-WIN-006 calibration and test profiles; supplier data needed.
- **Sensing technology:** Hall sensors versus current-ripple counting versus sensorless BLDC control; note that low-side ripple sensing cannot detect short to ground (Microchip AN3049), which affects diagnostics coverage. Impact: safety concept, cost, connector/pin count, ASIL decomposition.
- **Normalization safety:** how to guarantee a clear aperture during normalization when anti-pinch is inactive (Hyundai notes auto-reverse does not operate while resetting); whether normalization should be service-only or retained with pinch monitoring armed after the top stop is learned.
- **Roof scope:** one motor or several (sliding panel, tilt, panoramic shade), which ECU owns anti-pinch, and how global close sequences roof panels with windows. Impact: interfaces, timing, and ASIL allocation per panel.
- **Cybersecurity details:** remote-close authentication scheme, LIN message authentication/plausibility, UDS security levels for 0x2F/0x31, and security event logging. Impact: compliance with ISO/SAE 21434 and UNECE R155 CSMS.
- **Voltage thresholds:** exact low-voltage inhibit threshold per OEM (9.0 V assumption) and whether anti-pinch remains available below it. Impact: REQ-BODY-WIN-010 and degraded-mode behavior.
- **DTC catalogue:** illustrative codes in this page must be replaced with OEM DTCs aligned to SAE J2012 / ISO 15031-6; freeze-frame contents and healing criteria need OEM diagnostic specification sign-off.
- **ISO 26262 references:** this page cites ISO 26262-3 and ISO/SAE 21434 through public catalogue or secondary pages; final safety plan should reference the controlled standard editions held by the organization.

## Reality Cross-Check

| Claim | Source | Notes |
|---|---|---|
| FMVSS 118 requires power-operated window, partition and roof panel systems that can close outside S4 conditions to stop and reverse before contacting a test rod or before exerting a squeezing force of 100 N or more on a semi-rigid cylindrical rod, tested with rods of 4 mm to 200 mm diameter. | [49 CFR 571.118, Cornell LII](https://www.law.cornell.edu/cfr/text/49/571.118); [NHTSA interpretation aiam5547](https://www.nhtsa.gov/interpretations/aiam5547) | **Normative**. eCFR page was bot-blocked; full text verified on Cornell LII mirror of 49 CFR 571.118 and NHTSA interpretation; accessed 2026-12-25. |
| FMVSS 118 S5.2 reversal options: at least as open as closing-initiation position, at least 125 mm more open than reversal position, or opening permitting a 200 mm rod; S4 permits closing with key ON/START/ACCESSORY, continuous exterior locking, continuous remote within 6 m (or 11 m with opaque surface blocking), or between ignition off and front door opening; S6(c) requires closing switches to operate by pulling away from the mounting surface. | [49 CFR 571.118, Cornell LII](https://www.law.cornell.edu/cfr/text/49/571.118) | **Normative**. Applies to passenger cars, MPVs and trucks up to 4,536 kg GVWR. accessed 2026-12-25. |
| NHTSA interpretation states the S5 squeezing-force limit applies to each closing attempt, and unsupervised closing must reverse for obstructions between 4 mm and 200 mm from the mating structure; reversal is not required within the last 4 mm. | [NHTSA interpretation aiam5547](https://www.nhtsa.gov/interpretations/aiam5547) | **Normative interpretation**; important counterpoint to OEM behavior that suppresses auto-reverse on a quick second pull. accessed 2026-12-25. |
| UNECE R21 5.8.3.1.1 requires reversal before pinch force above 100 N in the 200 mm to 4 mm opening above the top edge of a power window/partition, in front of the leading edge of a sliding roof panel and at the trailing edge of a tilting roof panel; 5.8.3.1.2 release options: 200 mm rod, initial position, at least 50 mm more open, or maximum tilt angle. | [UNECE R21, EUR-Lex consolidated text](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX%3A42008X0716%2801%29) | **Normative**. Text incorporates Supplement 3 to the 01 series (2008); check latest UNECE revision/amendments. accessed 2026-12-25. |
| UNECE R21 5.8.4.1 requires continuous actuation for closing except listed cases (auto-reverse, one-touch per 5.8.2.9, door-closed closing); 5.8.4.2 requires rear window, roof-panel and partition switches to be switchable off by a driver-controlled switch located forward of the front-seat R points and that it must not override the auto-reversing device; 5.8.2.9 limits one-touch closing without auto-reverse to the driver's door window and roof panel. | [UNECE R21, EUR-Lex consolidated text](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX%3A42008X0716%2801%29) | **Normative**. accessed 2026-12-25. |
| EU type approval requires all requirements of UN R21 paragraph 5.8 for power operation of windows, roof-panel and partition systems (Regulation (EU) 2018/858 Annex II, item 12A). | [Regulation (EU) 2018/858 Annex II](https://www.legislation.gov.uk/eur/2018/858/annex/II) | **Normative** (secondary consolidated copy; search-index excerpt). accessed 2026-12-25. |
| Microchip AVR480 implements anti-pinch with a brushed DC window motor, Hall-effect sensors, motor-current measurement and speed-derivative algorithm, with blocking-point learning; states rules as detection area 4-200 mm, maximum pinch force 100 N, reverse on pinch. | [Microchip AVR480](https://www.microchip.com/content/dam/mchp/documents/OTH/ApplicationNotes/ApplicationNotes/doc7559.pdf) | **Vendor** application note (2006). Note its quoted test-rod deflection range (5-20 N/mm) differs from current FMVSS 118 S8.1 (65 N/mm for rods 25 mm or smaller, 20 N/mm for larger) and UNECE R21 (10 +/- 0.5 N/mm); rely on current regulation text, not the application note, for test hardware. accessed 2026-12-25. |
| ST AN2334 door module uses LIN/CAN, VNH2SP30 H-bridge with 20 kHz PWM and current-sense anti-trap, averages current over 10 ms and motor power over 100 ms, reverses the window down for 800 ms on pinch, reports open load/short circuit/thermal shutdown via DIAG pins, and lists a 12 V window-lift motor with typical load under 2.5 A and stall under 20 A. | [ST AN2334](https://www.st.com/resource/en/application_note/an2334-complete-car-door-module-stmicroelectronics.pdf) | **Vendor** application note. Includes LIN message section and door-module hardware. accessed 2026-12-25. |
| ST AN4892 VIPower M0-5 H-bridges shut down a driver when junction temperature reaches 150 deg C minimum and resume after about 7 or 15 deg C drop; covers relay-driven versus H-bridge-driven window lift motors, current sensing and diagnostics. | [ST AN4892](https://www.st.com/resource/en/application_note/an4892-vipower-m05-hbridges--hardware-design-guide-stmicroelectronics.pdf) | **Vendor** application note (2016). Thermal thresholds are device-specific. accessed 2026-12-25. |
| Hall sensors with a multipole ring provide position from pulse count and speed from pulse frequency; sensorless ripple counting samples motor current ripple (TI TIDA-01421, INA240-Q1, TLV2316-Q1, LMV7275-Q1, DRV5013-Q1); Hall solutions dominate today while ripple counting reduces cost and allows one controller for multiple windows. | [TI E2E blog on Hall and current-ripple anti-pinch](https://e2echina.ti.com/blogs_/b/analogwire/posts/53279) | **Vendor** blog (Chinese; translated summary); accessed 2026-12-25. |
| A dual window door module uses two integrated current-sense amplifiers for torque control and ripple counting, a TLIN1431-Q1 system-basis chip with LIN transceiver, LDO, watchdog and high-side switch for switch-panel LEDs, and an MCU communicating over LIN. | [TI E2E door-module design FAQ](https://e2e.ti.com/support/motor-drivers-group/motor-drivers/f/motor-drivers-forum/1136471/faq-automotive-door-module-design-options) | **Vendor** forum FAQ; matches ST AN2334 LIN door-module pattern. accessed 2026-12-25. |
| In GM LIN window architecture, the driver's window motor is a LIN node to the BCM, and a hardwired door-ajar switch signals the window motor to send a LIN wake-up message to the BCM. | [GM TechLink LIN Bus Diagnosis](https://gm-techlink.com/?p=11835) | **Vendor/OEM** service publication; shows LIN window motors acting as wake-up sources. accessed 2026-12-25. |
| Hyundai owner's manual: two-detent switch with manual and auto positions; auto reverse lowers about 30 cm on auto-up and about 2.5 cm when the switch is held; auto reverse does not operate if the switch is pulled again within 5 s after a reversal; objects under 4 mm may not be detected; reset holds switch up at least 1 s with auto reverse inactive; lock button blocks rear switches while driver master and front passenger remain active; hold lock button over 3 s closes front windows and stops on release; windows work about 3 minutes after ACC/OFF while front doors stay closed. | [Hyundai 2025 owner's manual (NE1N)](https://ownersmanual.hyundai.com/full_webhelp/NE1N/2025/en_UK/id0c17f2730d5.html) | **Vendor/OEM**, market-specific (en_UK). The "no auto-reverse within 5 s of a previous reversal" behavior should be checked against FMVSS 118 / NHTSA aiam5547 for each market. accessed 2026-12-25. |
| Honda owner's manual: light push/pull is manual operation, firm push/pull is automatic one-touch, a brief push/pull stops automatic motion; with the power window lock button pushed in only the driver's window can be operated; lock button indicator comes on. | [Honda HR-V 2024 owner's manual](https://techinfo.honda.com/rjanisis/pubs/OM/AH/A3V02424IOM/enu/details/131237047-24575.html) | **Vendor/OEM**; differs from Hyundai on front-passenger availability under lockout. accessed 2026-12-25. |
| Ford global open/close: press and hold unlock at least 3 s to open all windows then the sunroof; press and hold lock at least 2 s to close all windows and the sunroof; press lock or unlock to stop movement. | [Ford Australia support page](https://www.ford.com.au/support/how-tos/more-vehicle-topics/mirrors-and-windows/how-do-i-use-the-global-open-or-close-windows-feature) | **Vendor/OEM** support page; verified through search-index content (direct automated fetch returned HTTP 403). accessed 2026-12-25. |
| Window circuits commonly use self-resetting circuit breakers instead of fuses; overload opens the breaker, which resets after cooling, and repeated tripping indicates binding regulator or high friction. | [FreeASEStudyGuides - Power Window Troubleshooting](https://www.freeasestudyguides.com/electrical-power-window-troubleshooting.html) | Trade/educational source; consistent with vendor thermal-shutdown behavior in ST AN4892. accessed 2026-12-25. |
| ISO 26262 HARA example rates "power window glass keeps closing with injurious force on a child's hand" as S2, E2, C3, yielding ASIL A, and cautions against crediting anti-pinch reversal when rating controllability. | [SDV Atlas - HARA worked examples](https://sdvatlas.com/wiki/functional-safety/hara/) | **Illustrative** public example, not a project HARA. accessed 2026-12-25. |
| TI whitepaper states ASIL B is the entry threshold for body control and comfort systems, lists anti-pinch windows under ASIL B and sunroof control under ASIL A, and cites >=90% single-point fault coverage for ASIL B. | [TI SPRADP9 - MSPM0 MCU Advantages in Automotive Application](https://www.ti.com/lit/wp/spradp9/spradp9.pdf) | **Vendor claim** (March 2025); contrasts with the ASIL A HARA example; project HARA decides. accessed 2026-12-25. |
| Infineon smart window-lift functional-safety concept highlights anti-pinch protection and integrated diagnosis: current sensing, over/under-voltage, over-temperature protection and device watchdog. | [EBV - Infineon Functional Safety ISO 26262](https://my.avnet.com/ebv/products/product-highlights/infineon-functional-safety-iso26262) | **Vendor/distributor** page. accessed 2026-12-25. |
| LIN is standardized internationally by ISO 17987 (seven OSI parts plus DC-LIN); Parts 1, 2, 3, 4, 6 and 7 were updated in 2025, Part 5 is a 2016 TR, Part 8 is 2019; revised terminology uses commander/responder; SAE J2602 provides recommended practices. | [LIN-CIA / CiA - LIN standards](https://www.lin-cia.org/standards) | **Normative** standard index (CiA administers LIN standards). accessed 2026-12-25. |
| ISO 14229-1:2020 defines Unified Diagnostic Services (UDS); ISO 11898-1:2015 defines the CAN data link layer including CAN FD; ISO/SAE 21434:2021 defines road-vehicle cybersecurity engineering. | [ISO 14229-1:2020](https://www.iso.org/standard/72439.html); [ISO 11898-1:2015](https://www.iso.org/standard/63648.html); [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) | **Normative** standards; iso.org blocks automated retrieval from this environment (HTTP 403), so catalogue links should be confirmed in a browser before publication. accessed 2026-12-25. |
| UNECE WP.29 proposal (May 2026) for UN R21 would require automated driving systems able to operate power windows, roof panels or partitions to be equipped with auto-reversing devices and forbid the ADS from overriding them. | [UNECE ECE-TRANS-WP.29-2026-63e](https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-63e.pdf) | **Proposal status** (search-index excerpt); verify adoption before citing as requirement. accessed 2026-12-25. |

## References

1. [49 CFR 571.118 - Standard No. 118; Power-operated window, partition, and roof panel systems (Cornell LII mirror)](https://www.law.cornell.edu/cfr/text/49/571.118) - accessed 2026-12-25.
2. [49 CFR 571.118 (eCFR official page)](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.118) - accessed 2026-12-25 (automated fetch was bot-blocked; text verified via reference 1).
3. [NHTSA Interpretation aiam5547 - squeezing force limitation applies to each closing attempt](https://www.nhtsa.gov/interpretations/aiam5547) - accessed 2026-12-25.
4. [NHTSA TP-118-06 test procedure for FMVSS 118](https://www.nhtsa.gov/sites/nhtsa.gov/files/documents/tp-118-06_tag.pdf) - accessed 2026-12-25 (search-index excerpt).
5. [UNECE Regulation No. 21 - Interior fittings, consolidated text (EUR-Lex CELEX 42008X0716(01))](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX%3A42008X0716%2801%29) - accessed 2026-12-25.
6. [UNECE Addenda to the 1958 Agreement, Regulations 21-40 (UN R21 index)](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-21-40) - accessed 2026-12-25.
7. [Regulation (EU) 2018/858, Annex II (type-approval requirements referencing UN R21 paragraph 5.8)](https://www.legislation.gov.uk/eur/2018/858/annex/II) - accessed 2026-12-25.
8. [UNECE ECE-TRANS-WP.29-2026-63e - proposal for supplement 6 to the 01 series of amendments to UN R21 (ADSF-2 auto-reverse)](https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-63e.pdf) - accessed 2026-12-25.
9. [Microchip AVR480 - Anti-Pinch System for Electrical Window](https://www.microchip.com/content/dam/mchp/documents/OTH/ApplicationNotes/ApplicationNotes/doc7559.pdf) - accessed 2026-12-25.
10. [Microchip AN3049 - Sensorless Position Control of Brushed DC Motor Using Ripple Counting Technique](https://ww1.microchip.com/downloads/aemDocuments/documents/OTH/ApplicationNotes/ApplicationNotes/Sensorless-Position-Control-of-Brushed-DC-Motor-Using-Ripple-Counting-Technique-00003049A.pdf) - accessed 2026-12-25.
11. [ST AN2334 - Complete car door module](https://www.st.com/resource/en/application_note/an2334-complete-car-door-module-stmicroelectronics.pdf) - accessed 2026-12-25.
12. [ST AN4892 - VIPower M0-5 H-bridges hardware design guide](https://www.st.com/resource/en/application_note/an4892-vipower-m05-hbridges--hardware-design-guide-stmicroelectronics.pdf) - accessed 2026-12-25.
13. [TI E2E blog - Hall sensor and current-ripple technologies in power-window anti-pinch (Chinese)](https://e2echina.ti.com/blogs_/b/analogwire/posts/53279) - accessed 2026-12-25.
14. [TI E2E FAQ - Automotive door module design options](https://e2e.ti.com/support/motor-drivers-group/motor-drivers/f/motor-drivers-forum/1136471/faq-automotive-door-module-design-options) - accessed 2026-12-25.
15. [TI SPRADP9 - MSPM0 MCU Advantages in Automotive Application (ASIL levels, anti-pinch windows)](https://www.ti.com/lit/wp/spradp9/spradp9.pdf) - accessed 2026-12-25.
16. [GM TechLink - LIN Bus Diagnosis](https://gm-techlink.com/?p=11835) - accessed 2026-12-25.
17. [Hyundai 2025 NE1N owner's manual - Power windows](https://ownersmanual.hyundai.com/full_webhelp/NE1N/2025/en_UK/id0c17f2730d5.html) - accessed 2026-12-25.
18. [Honda HR-V 2024 owner's manual - Opening/Closing the Power Windows](https://techinfo.honda.com/rjanisis/pubs/OM/AH/A3V02424IOM/enu/details/131237047-24575.html) - accessed 2026-12-25.
19. [Ford Australia support - How do I use the global open or close windows feature?](https://www.ford.com.au/support/how-tos/more-vehicle-topics/mirrors-and-windows/how-do-i-use-the-global-open-or-close-windows-feature) - accessed 2026-12-25.
20. [FreeASEStudyGuides - Power Window Troubleshooting (self-resetting circuit breakers)](https://www.freeasestudyguides.com/electrical-power-window-troubleshooting.html) - accessed 2026-12-25.
21. [SDV Atlas - HARA: hazard analysis and risk assessment with worked examples (power window example)](https://sdvatlas.com/wiki/functional-safety/hara/) - accessed 2026-12-25.
22. [ISO 26262-3:2018 catalogue excerpt (HARA and ASIL determination clauses)](https://standards.iteh.ai/catalog/standards/iso/311ece00-9696-4eb1-bd1a-aec2b4219d47/iso-26262-3-2018) - accessed 2026-12-25.
23. [IJSART 2024 - Safety concepts for body control modules (window lifter ASIL A example)](https://ijsart.com/public/storage/paper/pdf/IJSARTV10I898392.pdf) - accessed 2026-12-25.
24. [EBV - Infineon Functional Safety ISO 26262 (smart window lift, integrated diagnosis)](https://my.avnet.com/ebv/products/product-highlights/infineon-functional-safety-iso26262) - accessed 2026-12-25.
25. [LIN-CIA / CiA - LIN standards (ISO 17987 series)](https://www.lin-cia.org/standards) - accessed 2026-12-25.
26. [ISO 14229-1:2020 - Road vehicles - Unified diagnostic services (UDS) - Part 1: Application layer](https://www.iso.org/standard/72439.html) - accessed 2026-12-25 (catalogue page blocks automated fetch; confirm in browser).
27. [ISO 11898-1:2015 - Road vehicles - Controller area network (CAN) - Part 1: Data link layer and physical signalling](https://www.iso.org/standard/63648.html) - accessed 2026-12-25 (catalogue page blocks automated fetch; confirm in browser).
28. [ISO/SAE 21434:2021 - Road vehicles - Cybersecurity engineering](https://www.iso.org/standard/70918.html) - accessed 2026-12-25 (catalogue page blocks automated fetch; confirm in browser).
29. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) - accessed 2026-12-25.
