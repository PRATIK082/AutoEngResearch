# Body Signal Catalogue

This catalogue lists the body-domain signals exchanged over the CAN FD backbone, LIN sub-buses, private LIN, discrete hard-wired links and the Ethernet/zone-controller boundary. Each signal is listed with its owning source ECU, consumers, interface, illustrative frame/PDU, timing, type and range, E2E protection, timeout, safety relevance and linked requirements.

> **Illustrative disclaimer:** every signal name, frame/PDU name, CAN identifier, LIN frame identifier, cycle time, timeout, range, length and E2E profile assignment in this file is an **illustrative** AutoEngResearch convention. None represents a real OEM signal layout, DBC/ARXML database or supplier interface specification. Sourced protocol facts carry an inline citation with access date 2026-12-25. See the [interface architecture overview](README.md) for the protocol rationale and the [interface matrix](interface-matrix.md) for ECU-to-ECU pairings.

## 1. Conventions

### 1.1 Signal naming and bus codes

- **Signal names** follow `Owner_Function_Item` with suffixes `Req`, `Cmd`, `Status`, `Feedback`, `Level` or `Diag` (for example `BCM_Door_LockReq`, `DM_Door_LatchStatus`). Owner prefixes used here are `BCM` (body control module), `DM` (door module), `SM` (seat module), `LD` (lighting driver), `RLS` (rain/light sensor), `HVACP` (HVAC panel), `HVAC` (climate-control function), `ZC` (zone controller), `PWR` (power supply/sensor), `PEPS` (passive entry/passive start function), `WM` (window motor feedback), `ODS` (occupant detection sensor) and `DIAG` (diagnostic tester/gateway).
- **Bus codes:** `CAN FD` is the body CAN FD backbone; `LIN-Light`, `LIN-RLS`, `LIN-HVAC`, `LIN-Door` and `LIN-Seat` are body LIN sub-buses mastered by the BCM; `Private LIN` is a local sub-bus behind a body ECU; `Hardwire` is a discrete input/output, PWM or H-bridge link; `Ethernet/DoIP` is the vehicle Ethernet backbone reached through the zone controller.
- **LIN basics:** LIN clusters are single-master with deterministic schedule tables, single-wire 1-20 kbit/s signalling, 2/4/8-byte frames and checksum/error detection ([LIN - Wikipedia](https://en.wikipedia.org/wiki/Local_Interconnect_Network), accessed 2026-12-25; [ISO 17987-3:2016](https://www.iso.org/standard/61224.html), accessed 2026-12-25). LIN frame identifiers and cycle times below are illustrative.
- **CAN FD basics:** CAN FD is specified in ISO 11898-1:2015 and supports payloads up to 64 bytes with a higher data-phase bit rate ([ISO 11898-1:2015](https://www.iso.org/standard/63648.html), accessed 2026-12-25; [CAN FD - Wikipedia](https://en.wikipedia.org/wiki/CAN_FD), accessed 2026-12-25). CAN identifiers, frame names and payload layouts below are illustrative.
- **Timeouts:** a timeout is the configured duration of missing, invalid or E2E-failed reception after which the receiver applies the safe default (`REQ-BODY-SYS-020`). Values in the tables are illustrative and align with the function pages where those pages specify a value.
- **Ranges:** enum values and numeric ranges are illustrative; `0..100 %` means a normalized position, `0..255` an 8-bit unsigned value, and temperature/voltage ranges are marked with their nominal unit.

### 1.2 E2E protection codes

The E2E profiles below are taken from the AUTOSAR E2E Protocol Specification R25-11 ([AUTOSAR E2E Protocol Specification R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-25). The mapping of profiles to body signals is illustrative.

| Code | Profile and control fields (R25-11) | Typical use in this catalogue |
|---|---|---|
| `E2E P11` | Profile 11: 4-bit counter, CRC-8-SAE J1850, 16-bit or 12-bit Data ID | Default for small cyclic body signals |
| `E2E P22` | Profile 22: 4-bit counter, CRC-8 polynomial `0x2F`, 16-entry Data ID list indexed by counter | Alternative modern status-frame profile |
| `E2E P5` | Profile 5: 8-bit counter, CRC-16 polynomial `0x1021`, 16-bit Data ID | Safety-relevant actuator commands/status |
| `E2E P4` | Profile 4: 16-bit length, 16-bit counter, CRC-32 polynomial `0xF4ACFB13`, 32-bit Data ID | Larger protected payloads or routed aggregates |
| `LIN checksum` | LIN frame checksum plus timeout; application counter or E2E P11 optional | LIN sub-bus frames |
| `None (HW)` | No serial E2E; debounce, range/plausibility and open/short circuit diagnostics | Discrete hard-wired signals |
| `None (UDS)` | No E2E; UDS session, security access and transport timeouts apply | Diagnostic request/response traffic |

R25-11 marks Profiles 1 and 2 as legacy and states that new projects shall use Profiles 11 and 22 respectively ([AUTOSAR E2E Protocol Specification R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-25).

### 1.3 Signal inventory summary

| Category | Signals | Primary interfaces |
|---|---|---|
| Exterior lighting | 15 | LIN-Light, CAN FD variant, hard-wired switch inputs |
| Interior lighting | 4 | LIN-Light, LIN-Door, LIN-Door status |
| Door, access and security | 12 | CAN FD, LIN-Door variant, private LIN, hardwire |
| Windows and sunroof | 6 | LIN-Door/CAN FD, private hardwire/Hall |
| Mirrors | 4 | CAN FD/LIN-Door, hardwired switches |
| Seats and comfort | 7 | CAN FD/LIN-Seat, private LIN/hardwire |
| Climate control | 7 | LIN-HVAC, CAN FD/Ethernet |
| Wipers, washers and rain | 7 | LIN-RLS, LIN or hardwire, discrete switch |
| Power, sleep/wake and battery | 7 | CAN FD, hardwire, LIN go-to-sleep |
| Diagnostics | 4 | DoIP, CAN FD DoCAN, LIN UDS |
| **Total** | **73** | |

## 2. Exterior lighting signals (illustrative)

| Signal | Source ECU | Destination ECU(s) | Bus/Interface | Frame/PDU (illustrative) | Cycle/Event | Length/Type | Range | E2E protection | Timeout | Safety relevance | Linked requirements |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `BCM_Light_LowBeamReq` | BCM | Lighting driver front | LIN-Light or CAN FD variant | `LIN_LIGHT_CMD` 0x10 / `FR_LIGHT_CMD` 0x210 | Event + 20 ms cyclic | 2-bit enum | 0 OFF, 1 ON, 2 NOT_VALID | E2E P11 | 200 ms | QM; regulatory visibility/telltale | REQ-BODY-EXT-011, REQ-BODY-EXT-013 |
| `BCM_Light_HighBeamReq` | BCM | Lighting driver front | LIN-Light or CAN FD variant | `LIN_LIGHT_CMD` 0x10 / `FR_LIGHT_CMD` 0x210 | Event + 20 ms cyclic | 2-bit enum | 0 OFF, 1 ON, 2 NOT_VALID | E2E P11 | 200 ms | QM; glare prevention | REQ-BODY-EXT-018 |
| `BCM_Light_DRLReq` | BCM | Lighting driver front | LIN-Light or CAN FD variant | `LIN_LIGHT_CMD` 0x10 / `FR_LIGHT_CMD` 0x210 | Event + 20 ms cyclic | 2-bit enum | 0 OFF, 1 ON, 2 NOT_VALID | E2E P11 | 200 ms | QM; regulatory daytime visibility | REQ-BODY-EXT-014, REQ-BODY-EXT-015 |
| `BCM_Light_PositionReq` | BCM | Lighting driver front/rear | LIN-Light or CAN FD variant | `LIN_LIGHT_CMD` 0x10 / `FR_LIGHT_CMD` 0x210 | Event + 20 ms cyclic | 2-bit enum | 0 OFF, 1 ON, 2 NOT_VALID | E2E P11 | 200 ms | QM; regulatory position lamps | REQ-BODY-EXT-014 |
| `BCM_Light_TurnIndicatorReq` | BCM | Lighting driver front/rear | LIN-Light or CAN FD variant | `LIN_LIGHT_CMD` 0x10 / `FR_LIGHT_CMD` 0x210 | Event + 20 ms cyclic | 3-bit enum | 0 OFF, 1 LEFT, 2 RIGHT, 3 HAZARD, 4 NOT_VALID | E2E P11 | 200 ms | QM; regulatory direction indicator | REQ-BODY-EXT-016 |
| `BCM_Light_BrakeReq` | BCM | Lighting driver rear | LIN-Light or CAN FD variant | `LIN_LIGHT_CMD` 0x10 / `FR_LIGHT_CMD` 0x210 | Event + 20 ms cyclic | 2-bit enum | 0 OFF, 1 ON, 2 NOT_VALID | E2E P11 | 200 ms | QM; regulatory stop lamps | REQ-BODY-EXT-019 |
| `BCM_Light_ReverseReq` | BCM | Lighting driver rear | LIN-Light or CAN FD variant | `LIN_LIGHT_CMD` 0x10 / `FR_LIGHT_CMD` 0x210 | Event + 20 ms cyclic | 2-bit enum | 0 OFF, 1 ON, 2 NOT_VALID | E2E P11 | 200 ms | QM; regulatory reversing lamps | REQ-BODY-EXT-020 |
| `BCM_Light_RearFogReq` | BCM | Lighting driver rear | LIN-Light or CAN FD variant | `LIN_LIGHT_CMD` 0x10 / `FR_LIGHT_CMD` 0x210 | Event + 20 ms cyclic | 2-bit enum | 0 OFF, 1 ON, 2 NOT_VALID | E2E P11 | 200 ms | QM; glare/latching interlock | REQ-BODY-EXT-021 |
| `BCM_Light_FrontFogReq` | BCM | Lighting driver front | LIN-Light or CAN FD variant | `LIN_LIGHT_CMD` 0x10 / `FR_LIGHT_CMD` 0x210 | Event + 20 ms cyclic | 2-bit enum | 0 OFF, 1 ON, 2 NOT_VALID | E2E P11 | 200 ms | QM; optional front fog lamps | REQ-BODY-EXT-014, REQ-BODY-EXT-021 |
| `BCM_Light_HazardReq` | BCM | Lighting driver front/rear | LIN-Light or CAN FD variant | `LIN_LIGHT_CMD` 0x10 / `FR_LIGHT_CMD` 0x210 | Event + 20 ms cyclic | 2-bit enum | 0 OFF, 1 ON, 2 NOT_VALID | E2E P11 | 200 ms | QM; regulatory hazard warning; hard-wired switch backup | REQ-BODY-EXT-017 |
| `BCM_Light_WelcomeReq` | BCM | Lighting driver front/rear | LIN-Light or CAN FD variant | `LIN_LIGHT_CMD` 0x10 / `FR_LIGHT_CMD` 0x210 | Event | 3-bit enum | 0 OFF, 1 WELCOME, 2 GOODBYE, 3 NOT_VALID | E2E P11 | 200 ms | QM; courtesy lighting | REQ-BODY-EXT-024 |
| `LD_Light_LowBeamStatus` | Lighting driver front | BCM | LIN-Light or CAN FD variant | `LIN_LIGHT_STATUS` 0x11 / `FR_LIGHT_STATUS` 0x211 | 20 ms cyclic | 2-bit state + 2-bit fault | 0 OFF, 1 ON, 2 FAULT, 3 UNKNOWN | E2E P11 | 200 ms | QM; lamp-out telltale | REQ-BODY-EXT-022, REQ-BODY-EXT-023, REQ-BODY-SYS-028 |
| `LD_Light_DiagStatus` | Lighting driver front/rear | BCM | LIN-Light or CAN FD variant | `LIN_LIGHT_STATUS` 0x11 / `FR_LIGHT_STATUS` 0x211 | 20 ms cyclic + event | 16-bit bitmask | Bit 0 open load, bit 1 short ground, bit 2 short supply, bit 3 overtemperature, bits 4-15 reserved | E2E P11 | 300 ms | QM; degradation and DTC | REQ-BODY-EXT-022, REQ-BODY-EXT-023, REQ-BODY-SYS-013 |
| `RLS_AmbientLightLevel` | Rain/light sensor | BCM | LIN-RLS | `LIN_RLS_AMB` 0x20 | 100 ms cyclic | 8-bit unsigned index | 0 dark .. 255 bright (illustrative lux bins) | LIN checksum | 500 ms | QM; SOTIF-relevant sensor input | REQ-BODY-EXT-011, REQ-BODY-SYS-020 |
| `RLS_SensorStatus` | Rain/light sensor | BCM | LIN-RLS | `LIN_RLS_STATUS` 0x22 | 100 ms cyclic | 8-bit bitmask | Bit 0 ambient valid, bit 1 rain valid, bit 2 sensor fault, bit 3 supply fault, bits 4-7 reserved | LIN checksum | 500 ms ambient; 1 s rain supervision | QM; sensor degradation and DTC | REQ-BODY-EXT-027, REQ-BODY-WIP-006, REQ-BODY-SYS-021 |

## 3. Interior lighting signals (illustrative)

| Signal | Source ECU | Destination ECU(s) | Bus/Interface | Frame/PDU (illustrative) | Cycle/Event | Length/Type | Range | E2E protection | Timeout | Safety relevance | Linked requirements |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `BCM_IntLight_DomeReq` | BCM | Lighting driver / interior LIN node | LIN-Light | `LIN_LIGHT_CMD` 0x10 | Event + 50 ms cyclic | 2-bit enum + 8-bit fade | 0 OFF, 1 ON, 2 DOOR; fade 0..255 (illustrative) | E2E P11 | 300 ms | QM; courtesy lighting | REQ-BODY-INT-001, REQ-BODY-INT-002 |
| `BCM_IntLight_ReadingReq` | BCM | Overhead console / reading lamp node | LIN-Light or hardwire high-side | `LIN_LIGHT_CMD` 0x10 | Event | 4-bit bitmask | Bit per reading zone; bit 4..7 reserved | E2E P11 | 300 ms | QM | REQ-BODY-INT-003 |
| `BCM_IntLight_AmbientLevelReq` | BCM | Ambient lighting LIN node | LIN-Light | `LIN_LIGHT_CMD` 0x10 | Event + 50 ms cyclic | 8-bit + 24-bit RGB | 0..100 % brightness; RGB 0..255 per channel | E2E P11 | 300 ms | QM | REQ-BODY-INT-005, REQ-BODY-INT-006 |
| `LD_IntLight_Status` | Lighting driver / interior LIN node | BCM | LIN-Light | `LIN_LIGHT_STATUS` 0x11 | 50 ms cyclic | 8-bit state + 8-bit fault | 0..100 % actual level; fault bits open/short/overtemperature | E2E P11 | 300 ms | QM; LIN supervision | REQ-BODY-INT-007 |

## 4. Door, access and security signals (illustrative)

| Signal | Source ECU | Destination ECU(s) | Bus/Interface | Frame/PDU (illustrative) | Cycle/Event | Length/Type | Range | E2E protection | Timeout | Safety relevance | Linked requirements |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `BCM_Door_LockReq` | BCM | Door modules FL/FR/RL/RR, power sliding door controller | CAN FD (primary); LIN-Door variant | `FR_DOOR_CMD` 0x220 / `LIN_DOOR_CMD` 0x30 | Event + 20 ms cyclic | 2-bit command + 4-bit door mask | 0 NO_REQ, 1 LOCK, 2 UNLOCK, 3 TOGGLE; mask bit per door | E2E P11 on CAN FD; LIN checksum on LIN variant | 200 ms | QM; security-critical | REQ-BODY-DOOR-001, REQ-BODY-DOOR-014, REQ-BODY-DOOR-031, REQ-BODY-SYS-017 |
| `BCM_Door_UnlockReq` | BCM | Door modules FL/FR/RL/RR, power sliding door controller | CAN FD (primary); LIN-Door variant | `FR_DOOR_CMD` 0x220 / `LIN_DOOR_CMD` 0x30 | Event + 20 ms cyclic | 2-bit command + 4-bit door mask | 0 NO_REQ, 1 UNLOCK, 2 UNLOCK_DRIVER_ONLY, 3 NOT_VALID | E2E P11 on CAN FD; LIN checksum on LIN variant | 200 ms | QM; security-critical | REQ-BODY-DOOR-001, REQ-BODY-DOOR-002, REQ-BODY-DOOR-031, REQ-BODY-SYS-017 |
| `DM_Door_LockStatus` | Door module | BCM | CAN FD (primary); LIN-Door variant | `FR_DOOR_STATUS` 0x221 / `LIN_DOOR_STATUS` 0x31 | 20 ms cyclic + event | 2-bit state + 1-bit valid | 0 UNLOCKED, 1 LOCKED, 2 UNKNOWN, 3 FAULT | E2E P11 on CAN FD; LIN checksum on LIN variant | 200 ms | QM; locking feedback | REQ-BODY-DOOR-001, REQ-BODY-SYS-021 |
| `DM_Door_LatchStatus` | Door module | BCM | CAN FD (primary); LIN-Door variant | `FR_DOOR_STATUS` 0x221 / `LIN_DOOR_STATUS` 0x31 | 20 ms cyclic + event | 2-bit state per latch + 1-bit switch fault | 0 OPEN, 1 AJAR/HALF, 2 LATCHED, 3 UNKNOWN | E2E P11 on CAN FD; LIN checksum on LIN variant | 200 ms | QM to ASIL B candidate; door-ajar warning | REQ-BODY-DOOR-007, REQ-BODY-DOOR-008, REQ-BODY-DOOR-037, REQ-BODY-DOOR-038, REQ-BODY-SYS-028 |
| `DM_Door_ChildLockStatus` | Door module rear | BCM | CAN FD (primary); LIN-Door variant | `FR_DOOR_STATUS` 0x221 / `LIN_DOOR_STATUS` 0x31 | 50 ms cyclic | 2-bit state + 1-bit valid | 0 RELEASED, 1 ENGAGED, 2 UNKNOWN, 3 FAULT | E2E P11 on CAN FD; LIN checksum on LIN variant | 300 ms | QM | REQ-BODY-DOOR-003, REQ-BODY-DOOR-008, REQ-BODY-DOOR-036 |
| `BCM_Door_ChildLockReq` | BCM | Door module rear | CAN FD (primary); LIN-Door variant | `FR_DOOR_CMD` 0x220 / `LIN_DOOR_CMD` 0x30 | Event | 2-bit enum | 0 NO_REQ, 1 RELEASE, 2 ENGAGE, 3 NOT_VALID | E2E P11 on CAN FD; LIN checksum on LIN variant | 200 ms | QM; child safety | REQ-BODY-DOOR-003, REQ-BODY-DOOR-010, REQ-BODY-DOOR-036 |
| `BCM_Door_PowerSlidingDoorReq` | BCM | Power sliding door controller / door module | CAN FD | `FR_DOOR_CMD` 0x220 | Event + 50 ms cyclic | 3-bit enum | 0 STOP, 1 OPEN, 2 CLOSE, 3 INHIBIT, 4 NOT_VALID | E2E P5 | 100 ms | ASIL A/B candidate; obstruction protection | REQ-BODY-DOOR-005, REQ-BODY-DOOR-006, REQ-BODY-DOOR-040, REQ-BODY-SYS-027 |
| `DM_Door_PowerSlidingDoorStatus` | Power sliding door controller / door module | BCM | CAN FD | `FR_DOOR_STATUS` 0x221 | 20 ms cyclic + event | 3-bit state + 1-bit obstruction flag | 0 CLOSED, 1 OPENING, 2 CLOSING, 3 STOPPED, 4 OBSTRUCTION, 5 FAULT | E2E P5 | 100 ms | ASIL A/B candidate; state/obstruction feedback | REQ-BODY-DOOR-006, REQ-BODY-DOOR-009, REQ-BODY-DOOR-041, REQ-BODY-SYS-027 |
| `DM_Door_CinchStatus` | Door module | BCM | CAN FD (primary); LIN-Door variant | `FR_DOOR_STATUS` 0x221 / `LIN_DOOR_STATUS` 0x31 | 50 ms cyclic + event | 3-bit enum + 1-bit fault | 0 IDLE, 1 CINCHING, 2 CINCHED, 3 FAULT | E2E P11 on CAN FD; LIN checksum on LIN variant | 200 ms | QM; soft-close feedback | REQ-BODY-DOOR-004, REQ-BODY-DOOR-008, REQ-BODY-DOOR-039 |
| `PEPS_KeyAuthStatus` | PEPS function / access controller (BCM or separate ECU) | BCM door SWC, gateway | CAN FD or Ethernet via zone controller | `FR_ACCESS_STATUS` 0x310 | Event + 50 ms cyclic | 3-bit enum + 8-bit key ID | 0 NO_KEY, 1 DENIED, 2 AUTHORIZED_DRIVER, 3 AUTHORIZED_PASSENGER, 4 KEY_VALID_INSIDE, 5 KEY_VALID_OUTSIDE | E2E P5 + authenticated message (SecOC or equivalent) | 150 ms | Security-critical; QM safety | REQ-BODY-DOOR-002, REQ-BODY-DOOR-014, REQ-BODY-DOOR-033, REQ-BODY-DOOR-034, REQ-BODY-SYS-017 |
| `BCM_Alarm_State` | BCM access/security SWC | Zone controller, connectivity TCU, instrument cluster | CAN FD then Ethernet via zone controller | `FR_ALARM_STATUS` 0x311 | Event + 100 ms cyclic | 3-bit enum + 8-bit cause | 0 DISARMED, 1 ARMED, 2 ALARM, 3 TRIGGERED; cause bitmask | E2E P11 + authenticated external status | 500 ms | Security-critical (theft alarm) | REQ-BODY-DOOR-042, REQ-BODY-DOOR-043, REQ-BODY-SYS-016, REQ-BODY-SYS-017 |
| `BCM_Immobilizer_AuthStatus` | BCM immobilizer authority | Zone controller; powertrain immobilizer via gateway | CAN FD then Ethernet via zone controller | `FR_IMMO_AUTH` 0x312 | Event + 100 ms cyclic | 2-bit enum + 8-bit key ID | 0 NOT_AUTHORIZED, 1 AUTHORIZED, 2 AUTH_IN_PROGRESS, 3 FAULT | E2E P5 + authenticated challenge/response | 300 ms | Security-critical; theft protection | REQ-BODY-DOOR-032, REQ-BODY-DOOR-045, REQ-BODY-SYS-017, REQ-BODY-SYS-018, REQ-BODY-SYS-019 |

## 5. Window and sunroof signals (illustrative)

| Signal | Source ECU | Destination ECU(s) | Bus/Interface | Frame/PDU (illustrative) | Cycle/Event | Length/Type | Range | E2E protection | Timeout | Safety relevance | Linked requirements |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `BCM_Window_GlobalCloseReq` | BCM | Door modules FL/FR/RL/RR, sunroof module | CAN FD (primary); LIN-Door variant | `FR_WIN_CMD` 0x222 / `LIN_DOOR_CMD` 0x30 | Event + 50 ms cyclic while active | 3-bit enum + door mask | 0 STOP, 1 GLOBAL_CLOSE, 2 GLOBAL_OPEN, 3 VENT, 4 NOT_VALID | E2E P5 | 200 ms | ASIL A/B candidate; anti-pinch coordination | REQ-BODY-WIN-002, REQ-BODY-WIN-003, REQ-BODY-SYS-027 |
| `BCM_Window_ChildLockReq` | BCM | Rear door modules | CAN FD (primary); LIN-Door variant | `FR_WIN_CMD` 0x222 / `LIN_DOOR_CMD` 0x30 | Event | 2-bit enum | 0 NO_REQ, 1 RELEASE, 2 LOCK_REAR, 3 NOT_VALID | E2E P11 | 200 ms | QM; child safety | REQ-BODY-WIN-005 |
| `DM_Window_PositionStatus` | Door module | BCM | CAN FD (primary); LIN-Door variant | `FR_WIN_STATUS` 0x223 / `LIN_DOOR_STATUS` 0x31 | 20 ms cyclic | 8-bit unsigned + 1-bit valid + 1-bit normalized | 0..100 % open; validity and normalization flags | E2E P5 on CAN FD; LIN checksum on LIN variant | 300 ms | ASIL A/B candidate; position feedback | REQ-BODY-WIN-001, REQ-BODY-WIN-004, REQ-BODY-SYS-021 |
| `DM_Window_MotionStatus` | Door module | BCM | CAN FD (primary); LIN-Door variant | `FR_WIN_STATUS` 0x223 / `LIN_DOOR_STATUS` 0x31 | 20 ms cyclic | 3-bit enum + 1-bit fault | 0 STOPPED, 1 OPENING, 2 CLOSING, 3 REVERSING, 4 THERMAL_HOLD, 5 FAULT | E2E P5 on CAN FD; LIN checksum on LIN variant | 300 ms | ASIL A/B candidate; unintended motion | REQ-BODY-WIN-002, REQ-BODY-WIN-006, REQ-BODY-WIN-007, REQ-BODY-SYS-027 |
| `DM_Window_AntiPinchEvent` | Door module | BCM | CAN FD (primary); LIN-Door variant | `FR_WIN_STATUS` 0x223 / `LIN_DOOR_STATUS` 0x31 | Event | 1-bit flag + 4-bit zone + 8-bit counter | Zone 0..3; event counter 0..255 | E2E P5 on CAN FD; LIN checksum on LIN variant | 200 ms | ASIL A/B candidate; anti-pinch event reporting | REQ-BODY-WIN-002, REQ-BODY-WIN-007, REQ-BODY-SYS-027 |
| `WM_Window_HallFeedback` | Window/sunroof motor Hall sensor | Door module / roof module | Private hardwire pulses | Local timer capture | Edge/1 ms sampling | 16-bit pulse count + direction bit | Count per revolution; direction 0 DOWN, 1 UP | None (HW); plausibility vs current | 50 ms | ASIL A/B candidate; anti-pinch position/speed | REQ-BODY-WIN-002, REQ-BODY-WIN-007 |

## 6. Mirror signals (illustrative)

| Signal | Source ECU | Destination ECU(s) | Bus/Interface | Frame/PDU (illustrative) | Cycle/Event | Length/Type | Range | E2E protection | Timeout | Safety relevance | Linked requirements |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `BCM_Mirror_AdjustReq` | BCM (mirror switch input) | Front door modules | CAN FD or LIN-Door; switch may be hardwired | `FR_MIRROR_CMD` 0x224 / `LIN_DOOR_CMD` 0x30 | Event + 50 ms cyclic while active | 2-bit side + 2-bit axis + 2-bit direction | Side 0 LEFT, 1 RIGHT; axis 0 X, 1 Y; dir 0 NEG, 1 POS | E2E P11 | 200 ms | QM; rearward visibility | REQ-BODY-MIR-001, REQ-BODY-MIR-006 |
| `BCM_Mirror_FoldReq` | BCM | Front door modules | CAN FD or LIN-Door | `FR_MIRROR_CMD` 0x224 / `LIN_DOOR_CMD` 0x30 | Event | 2-bit enum | 0 NO_REQ, 1 FOLD, 2 UNFOLD, 3 NOT_VALID | E2E P11 | 200 ms | QM; actuator protection | REQ-BODY-MIR-002, REQ-BODY-MIR-003 |
| `BCM_Mirror_HeatReq` | BCM | Front door modules | CAN FD or LIN-Door | `FR_MIRROR_CMD` 0x224 / `LIN_DOOR_CMD` 0x30 | Event + 100 ms cyclic | 1-bit enable + 4-bit timer | Enable 0/1; timer 0..15 min (illustrative) | E2E P11 | 300 ms | QM; visibility | REQ-BODY-MIR-004 |
| `DM_Mirror_Status` | Front door modules | BCM | CAN FD or LIN-Door | `FR_MIRROR_STATUS` 0x225 / `LIN_DOOR_STATUS` 0x31 | 50 ms cyclic + event | 8-bit X pos + 8-bit Y pos + 4-bit state + 8-bit fault | Position 0..255 per axis; state FOLDED/MOVING/STOPPED/JAMMED | E2E P11 | 300 ms | QM; fault and jam reporting | REQ-BODY-MIR-001, REQ-BODY-MIR-003, REQ-BODY-MIR-009 |

## 7. Seat and comfort signals (illustrative)

| Signal | Source ECU | Destination ECU(s) | Bus/Interface | Frame/PDU (illustrative) | Cycle/Event | Length/Type | Range | E2E protection | Timeout | Safety relevance | Linked requirements |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `BCM_Seat_PositionCmd` | BCM | Seat module | CAN FD (primary); LIN-Seat variant | `FR_SEAT_CMD` 0x230 / `LIN_SEAT_CMD` 0x40 | Event + 50 ms cyclic while active | 3-bit axis + 2-bit direction + 1-bit recall + 8-bit profile | Axis 0..7; direction 0 NEG, 1 POS; profile 0..3 | E2E P5 on CAN FD; LIN checksum + counter on LIN variant | 200 ms | ASIL A/B candidate; unintended motion | REQ-BODY-SEAT-001, REQ-BODY-SEAT-005, REQ-BODY-SYS-027 |
| `BCM_Seat_HeatVentReq` | BCM or climate control | Seat module | CAN FD (primary); LIN-Seat variant | `FR_SEAT_CMD` 0x230 / `LIN_SEAT_CMD` 0x40 | Event + 100 ms cyclic | 4-bit heat level + 4-bit vent level | 0 OFF, 1..3 levels; 0xF NOT_VALID | E2E P11 | 300 ms | QM; thermal protection | REQ-BODY-SEAT-006, REQ-BODY-SEAT-008 |
| `SM_Seat_PositionStatus` | Seat module | BCM | CAN FD (primary); LIN-Seat variant | `FR_SEAT_STATUS` 0x231 / `LIN_SEAT_STATUS` 0x41 | 20 ms cyclic + event | 16-bit per tracked axis + 1-bit valid + 1-bit calibrated | Axis position 0..65535 counts (illustrative) | E2E P5 on CAN FD; LIN checksum + counter on LIN variant | 200 ms | ASIL A/B candidate; memory/position feedback | REQ-BODY-SEAT-004, REQ-BODY-SEAT-005, REQ-BODY-SYS-021 |
| `SM_Seat_MotionStatus` | Seat module | BCM | CAN FD (primary); LIN-Seat variant | `FR_SEAT_STATUS` 0x231 / `LIN_SEAT_STATUS` 0x41 | 20 ms cyclic | 3-bit enum + 1-bit obstruction flag | 0 STOPPED, 1 MOVING, 2 REVERSING, 3 STALL, 4 FAULT | E2E P5 on CAN FD; LIN checksum + counter on LIN variant | 200 ms | ASIL A/B candidate; anti-pinch and safe state | REQ-BODY-SEAT-003, REQ-BODY-SEAT-010, REQ-BODY-SYS-027 |
| `SM_Seat_OccupancyStatus` | Seat module | BCM and zone controller (toward restraint controller) | CAN FD | `FR_SEAT_STATUS` 0x231 | 50 ms cyclic | 3-bit classification + 1-bit valid | 0 VACANT, 1 CHILD_RESTRAINT, 2 ADULT, 3 UNKNOWN, 4 FAULT | E2E P5 | 200 ms | Safety-relevant; restraint system input | REQ-BODY-SEAT-009, REQ-BODY-SYS-021 |
| `SM_Seat_HeaterTemp` | Seat module (NTC input) | BCM | CAN FD (primary); LIN-Seat variant | `FR_SEAT_STATUS` 0x231 / `LIN_SEAT_STATUS` 0x41 | 100 ms cyclic | 8-bit unsigned | 0..120 degC; 0xFF invalid | E2E P11 | 500 ms | QM; over-temperature protection | REQ-BODY-SEAT-007 |
| `ODS_OccupantSensorStatus` | Occupant detection sensor | Seat module | Private LIN | `LIN_OCC_STATUS` 0x70 | 100 ms cyclic | 8-bit classification + 8-bit fault | Class 0..4; fault bitmask | LIN checksum | 300 ms | Safety-relevant; occupant classification | REQ-BODY-SEAT-009, REQ-BODY-SEAT-010 |

## 8. Climate control signals (illustrative)

| Signal | Source ECU | Destination ECU(s) | Bus/Interface | Frame/PDU (illustrative) | Cycle/Event | Length/Type | Range | E2E protection | Timeout | Safety relevance | Linked requirements |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `HVACP_TempSetpointReq` | HVAC panel | BCM / climate control | LIN-HVAC | `LIN_HVAC_REQ` 0x50 | Event + 100 ms cyclic | 8-bit unsigned | 16.0..32.0 degC in 0.5 degC steps; 0xFF AUTO | LIN checksum | 500 ms | QM | REQ-BODY-CLI-001, REQ-BODY-CLI-002, REQ-BODY-SYS-020 |
| `HVACP_BlowerLevelReq` | HVAC panel | BCM / climate control | LIN-HVAC | `LIN_HVAC_REQ` 0x50 | Event + 100 ms cyclic | 4-bit enum | 0 OFF, 1..7 levels, 8 AUTO, 15 NOT_VALID | LIN checksum | 500 ms | QM | REQ-BODY-CLI-002, REQ-BODY-SYS-020 |
| `HVACP_ModeDefrostReq` | HVAC panel | BCM / climate control | LIN-HVAC | `LIN_HVAC_REQ` 0x50 | Event + 100 ms cyclic | 4-bit mode + 1-bit defrost + 1-bit recirc | Mode FACE/FEET/FACE_FEET/DEFROST; defrost 0/1; recirc 0/1 | LIN checksum | 300 ms | QM; defrost/demist visibility is regulatory | REQ-BODY-CLI-002, REQ-BODY-CLI-004, REQ-BODY-SYS-020, REQ-BODY-SYS-028 |
| `HVAC_ClimateStatus` | BCM / climate control | HVAC panel | LIN-HVAC | `LIN_HVAC_STATUS` 0x51 | 100 ms cyclic | 8-bit actual setpoint + 4-bit blower + 4-bit mode + 8-bit fault | Same ranges as requests; fault bitmask | LIN checksum | 500 ms | QM | REQ-BODY-CLI-001, REQ-BODY-CLI-009, REQ-BODY-SYS-020, REQ-BODY-SYS-021 |
| `HVAC_BlowerFeedback` | Blower actuator | BCM / climate control | LIN-HVAC or private LIN | `LIN_HVAC_FB` 0x55 | 100 ms cyclic | 8-bit unsigned + 1-bit valid | 0..100 % actual blower output | LIN checksum | 500 ms | QM; actuator fault detection | REQ-BODY-CLI-009, REQ-BODY-CLI-010 |
| `HVAC_CabinTemp` | Cabin temperature sensor / sensor cluster | BCM / climate control | LIN-HVAC or private LIN | `LIN_HVAC_FB` 0x55 | 100 ms cyclic | 8-bit signed | -40..+85 degC, 1 degC/LSB; 0x7F invalid | LIN checksum | 1 s | QM; control input plausibility | REQ-BODY-CLI-001, REQ-BODY-CLI-010 |
| `BCM_Climate_PreconditionReq` | Gateway / connectivity TCU (remote request) | BCM / climate control | Ethernet via zone controller then CAN FD | `FR_CLIMATE_CMD` 0x240 | Event | 1-bit enable + 8-bit target temperature + 4-bit duration | Enable 0/1; 16..32 degC; 1..30 min (illustrative) | E2E P11 + authenticated remote command | 300 ms | QM; security-relevant remote command | REQ-BODY-CLI-008, REQ-BODY-SYS-003, REQ-BODY-SYS-017, REQ-BODY-SYS-020 |

## 9. Wiper, washer and rain signals (illustrative)

| Signal | Source ECU | Destination ECU(s) | Bus/Interface | Frame/PDU (illustrative) | Cycle/Event | Length/Type | Range | E2E protection | Timeout | Safety relevance | Linked requirements |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `RLS_RainIntensity` | Rain/light sensor | BCM | LIN-RLS | `LIN_RLS_RAIN` 0x21 | 100 ms cyclic | 8-bit unsigned + 1-bit valid | 0 no rain .. 255 heavy rain (illustrative) | LIN checksum | 1 s | QM; SOTIF-relevant visibility input | REQ-BODY-WIP-002, REQ-BODY-WIP-006 |
| `BCM_Wiper_ModeReq` | BCM | Wiper motor control | LIN or hardwire (HSD/relay) | `LIN_WIPER_CMD` 0x60 / local outputs | Event + 50 ms cyclic | 4-bit mode + 4-bit speed | 0 OFF, 1 INT, 2 LOW, 3 HIGH, 4 MIST, 5 WASH; speed 0..15 | LIN checksum on LIN; none on hardwire | 200 ms command; 1 s rain supervision | QM; visibility-critical degradation | REQ-BODY-WIP-001, REQ-BODY-WIP-002, REQ-BODY-WIP-003 |
| `BCM_Wiper_WashReq` | BCM | Washer pump driver | Hardwire or LIN | Local output / `LIN_WIPER_CMD` 0x60 | Event | 1-bit request | 0 OFF, 1 ON | None (HW); LIN checksum if LIN | 200 ms | QM | REQ-BODY-WIP-004 |
| `BCM_Wiper_HeadlampWashReq` | BCM | Headlamp washer pump | Hardwire or LIN | Local output | Event | 1-bit request | 0 OFF, 1 ON | None (HW) | 200 ms | QM; interlock with headlamps | REQ-BODY-WIP-007 |
| `WM_Wiper_ParkSwitch` | Wiper motor park switch | BCM | Hardwire discrete | Local digital input | Edge/event | 1-bit switch | 0 NOT_PARKED, 1 PARKED | None (HW); debounce 10-20 ms | 100 ms | QM; wiper park position | REQ-BODY-WIP-003 |
| `WM_Wiper_StallStatus` | Wiper motor control | BCM | LIN or hardwire | `LIN_WIPER_STATUS` 0x61 / local current-sense | Event + 100 ms cyclic | 1-bit stall + 8-bit motor current | Stall 0/1; current 0..30 A (illustrative) | LIN checksum on LIN; none on hardwire | 300 ms | QM; stall/thermal protection | REQ-BODY-WIP-005, REQ-BODY-SYS-027 |
| `BCM_WasherFluidLevel` | Washer fluid level switch | BCM | Hardwire discrete | Local digital input | 100 ms sampling | 1-bit switch | 0 LEVEL_OK, 1 LOW | None (HW); debounce 3 consecutive low samples | 3 samples (illustrative) | QM; driver warning | REQ-BODY-WIP-009 |

## 10. Power, sleep/wake and battery signals (illustrative)

| Signal | Source ECU | Destination ECU(s) | Bus/Interface | Frame/PDU (illustrative) | Cycle/Event | Length/Type | Range | E2E protection | Timeout | Safety relevance | Linked requirements |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `ZC_PowerMode` | Zone controller | BCM, door modules, seat modules, lighting drivers, HVAC panel | CAN FD broadcast | `FR_PWR_MODE` 0x300 | Event + 100 ms cyclic | 3-bit enum | 0 SLEEP, 1 WAKE, 2 ACC, 3 RUN, 4 CRANK, 5 FAULT | E2E P11 | 300 ms | QM; coordinated power modes | REQ-BODY-SYS-001, REQ-BODY-SYS-003, REQ-BODY-EXT-025 |
| `ZC_NetworkMgmt_PN` | Zone controller / CAN NM nodes | All CAN FD nodes | CAN FD | `FR_NM` 0x400 | 500 ms cyclic + event | NM PDU (control bit vector, source node ID, PN filter) | NM state and wake-up reason per AUTOSAR CAN NM | None (NM protocol); bus CRC | 1 s (illustrative) | QM; partial networking and sleep | REQ-BODY-SYS-004, REQ-BODY-SYS-023 |
| `ZC_BatteryVoltage` | Zone controller / power supply | BCM, door modules, seat modules, lighting drivers | CAN FD broadcast | `FR_PWR_STATUS` 0x301 | 100 ms cyclic | 16-bit unsigned | 6000..18000 mV, 10 mV/LSB (illustrative) | E2E P11 | 500 ms | QM; low-voltage degradation | REQ-BODY-SYS-006, REQ-BODY-SYS-007, REQ-BODY-SYS-008 |
| `ZC_PowerSupplyStatus` | Zone controller / power supply | BCM | CAN FD | `FR_PWR_STATUS` 0x301 | Event + 100 ms cyclic | 8-bit bitmask | Bit 0 KL15, bit 1 KL30 ok, bit 2 low voltage, bit 3 overvoltage, bit 4 reverse polarity, bits 5-7 reserved | E2E P11 | 300 ms | QM; supply state | REQ-BODY-SYS-001, REQ-BODY-SYS-007, REQ-BODY-INT-008 |
| `PWR_IgnitionTerminal` | Power supply (KL15) | BCM, zone controller | Hardwire discrete | Local digital input | Edge/event | 1-bit terminal state | 0 OFF, 1 ON | None (HW); hardware and software debounce 20 ms | 50 ms response | QM; wake/sleep source | REQ-BODY-SYS-001, REQ-BODY-SYS-003 |
| `BCM_WakeRequest` | BCM, door module or PEPS | Zone controller | Hardwire wake line or CAN FD partial-networking wake frame | Local wake output / `FR_NM` 0x400 | Event | 1-bit request / wake frame | 0 NO_WAKE, 1 WAKE_REQUESTED | None (HW); wake filter on CAN | Event; debounce 20-50 ms | QM; false-wake prevention | REQ-BODY-SYS-003, REQ-BODY-SYS-004 |
| `BCM_LinSleepCmd` | BCM LIN master | All LIN responders (lighting, RLS, HVAC, LIN door/seat) | LIN sub-buses | `LIN_GO_TO_SLEEP` 0x3C | Event in master schedule | Command byte | 0x00 normal, 0x01 go-to-sleep | LIN checksum | Bus idle timeout (illustrative 1-4 s per LIN schedule) | QM; coordinated sleep | REQ-BODY-SYS-002, REQ-BODY-SYS-023, REQ-BODY-INT-009 |

## 11. Diagnostic signals (illustrative)

| Signal | Source ECU | Destination ECU(s) | Bus/Interface | Frame/PDU (illustrative) | Cycle/Event | Length/Type | Range | E2E protection | Timeout | Safety relevance | Linked requirements |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `DIAG_UDS_Request` | External diagnostic tester via gateway | Zone controller; BCM; door/seat/lighting/zone ECUs | Ethernet/DoIP then CAN FD DoCAN or LIN UDS | `ETH_DIAG` (DoIP) -> `FR_DIAG_REQ` 0x7xx / LIN diagnostic frames | Event | Variable UDS message (ISO-TP segmented) | Service ID 0x00..0xFF plus sub-function and data | None (UDS); transport CRC and session checks | P2Server 50 ms, P2*Server 5000 ms | QM; diagnostics/security | REQ-BODY-SYS-012, REQ-BODY-SYS-014, REQ-BODY-SYS-015 |
| `DIAG_UDS_Response` | Body ECU | External diagnostic tester via zone controller/gateway | CAN FD DoCAN or LIN UDS then Ethernet/DoIP | `FR_DIAG_RESP` 0x7xx / LIN diagnostic frames -> `ETH_DIAG` | Event | Variable UDS message (ISO-TP segmented) | Positive response, negative response code or response pending 0x78 | None (UDS) | S3Server 5 s while session kept alive by TesterPresent | QM | REQ-BODY-SYS-012, REQ-BODY-SYS-013, REQ-BODY-SYS-015 |
| `DIAG_DoIP_Announcement` | Zone controller / gateway | External tester on Ethernet | Ethernet/DoIP | `ETH_DIAG` vehicle announcement/identification | Event + 500 ms cyclic while active | DoIP payload (VIN, logical address, EID, GID) | Vehicle identification and diagnostic power mode | None (DoIP); gateway authentication/TLS optional (illustrative) | 500 ms cyclic | QM; diagnostic discovery | REQ-BODY-SYS-012, REQ-BODY-SYS-015 |
| `DIAG_ActuatorTestReq` | External diagnostic tester via gateway | BCM, door modules, lighting drivers, seat modules | Ethernet/DoIP then CAN FD/LIN UDS | UDS `0x2F` InputOutputControlByIdentifier / `0x31` RoutineControl | Event | UDS request with DID/RID and control option | Lamp, wiper, lock, window or seat actuator control | None (UDS); SecurityAccess 0x27 or Authentication 0x29 required | Session S3Server 5 s; actuator override inhibited above 5 km/h (illustrative) | QM; security/actuation safety | REQ-BODY-SYS-014, REQ-BODY-EXT-028, REQ-BODY-WIP-010 |

## 12. Trace notes and open questions

- **Signal to requirement trace:** all signals above link to at least one `REQ-BODY-*` requirement. Safety-relevant signals link to `REQ-BODY-SYS-021` (E2E protection) and `REQ-BODY-SYS-027` (safe state on actuator fault); signal-loss behaviour is governed by `REQ-BODY-SYS-020`. See the [requirements catalogue](../04-requirements/requirements-catalogue.md) and [traceability page](../04-requirements/traceability.md).
- **Signal to interface pairing:** ECU-to-ECU pairings, bus loads and sequence examples are in the [interface matrix](interface-matrix.md).
- **Open question - real signal definitions:** every frame layout, signal name and numeric range must be replaced by the vehicle communication matrix (DBC/ARXML/LDF) before software implementation or HIL test generation.
- **Open question - E2E profile selection:** the assignment of E2E P5 to seat/window/sliding-door signals and P11 to lamp/climate/power signals is an illustrative baseline; the safety case must confirm profile capability against each signal's ASIL, cycle time and gateway path.
- **Open question - LIN versus CAN FD variants:** door, seat and lighting modules can be LIN responders or CAN FD nodes depending on vehicle content. The CAN FD path defaults for lock/latch, seat safety state and safety-relevant feedback; the LIN variants shown are cost-optimised alternatives and must be reflected in variant coding (`REQ-BODY-SYS-029`).
- **Open question - PEPS integration:** `PEPS_KeyAuthStatus` may originate in the BCM, a separate PEPS ECU or the connectivity TCU; the owning ECU and authentication mechanism must be fixed by the access/security concept.

## Reality cross-check

| Claim | Reality / source | Notes |
|---|---|---|
| CAN FD supports payloads up to 64 bytes and a higher data-phase bit rate while arbitration remains compatible with classic CAN rates | [ISO 11898-1:2015](https://www.iso.org/standard/63648.html); [CAN FD - Wikipedia](https://en.wikipedia.org/wiki/CAN_FD) | accessed 2026-12-25; frame names and identifiers in this catalogue are illustrative |
| LIN is single-master with up to 16 slaves, 1-20 kbit/s, 2/4/8-byte frames and checksum/error detection | [LIN - Wikipedia](https://en.wikipedia.org/wiki/Local_Interconnect_Network); [ISO 17987-3:2016](https://www.iso.org/standard/61224.html); [TI SLLA383A](https://www.ti.com/lit/an/slla383a/slla383a.pdf) | accessed 2026-12-25; all LIN frame IDs, cycles and timeouts here are illustrative |
| E2E Profile 11 uses a 4-bit counter, CRC-8-SAE J1850 and 16-bit or 12-bit Data ID; Profile 5 uses an 8-bit counter, CRC-16 (0x1021) and 16-bit Data ID; Profile 4 uses 16-bit length, 16-bit counter, CRC-32 (0xF4ACFB13) and 32-bit Data ID | [AUTOSAR E2E Protocol Specification R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) | accessed 2026-12-25; sections 6.7-6.13 of the specification |
| UDS on CAN uses ISO 15765-2 transport; UDS services include 0x10, 0x11, 0x14, 0x19, 0x22, 0x27, 0x28, 0x29, 0x2E, 0x2F, 0x31, 0x3E and 0x85 | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html); [ISO 15765-2:2016](https://www.iso.org/standard/66574.html) | accessed 2026-12-25; service usage per body variant is defined by `REQ-BODY-SYS-012` and `REQ-BODY-SYS-014` |
| AUTOSAR CAN NM and CanSM provide network management and bus-off recovery mechanisms | [AUTOSAR CAN NM SWS R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_CANNetworkManagement.pdf); [AUTOSAR CanSM SWS R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_CANStateManager.pdf) | accessed 2026-12-25 |

## References

All URLs accessed 2026-12-25.

1. [ISO 11898-1:2015 - CAN data link layer and physical signalling](https://www.iso.org/standard/63648.html)
2. [ISO 11898-2:2016 - CAN high-speed medium access unit](https://www.iso.org/standard/67244.html)
3. [CAN FD - Wikipedia](https://en.wikipedia.org/wiki/CAN_FD)
4. [ISO 17987-3:2016 - LIN Part 3: Protocol specification](https://www.iso.org/standard/61224.html)
5. [ISO 17987-4:2016 - LIN Part 4: Electrical physical layer specification](https://www.iso.org/standard/61225.html)
6. [LIN - Wikipedia](https://en.wikipedia.org/wiki/Local_Interconnect_Network)
7. [Texas Instruments SLLA383A - LIN Protocol and Physical Layer Requirements](https://www.ti.com/lit/an/slla383a/slla383a.pdf)
8. [AUTOSAR E2E Protocol Specification R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf)
9. [AUTOSAR CAN Network Management SWS R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_CANNetworkManagement.pdf)
10. [AUTOSAR CAN State Manager SWS R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_CANStateManager.pdf)
11. [ISO 14229-1:2026 - Unified diagnostic services Part 1](https://www.iso.org/standard/87962.html)
12. [ISO 14229-2:2021 - Unified diagnostic services Part 2](https://www.iso.org/standard/77322.html)
13. [ISO 14229-7:2022 - UDSonLIN](https://www.iso.org/standard/81381.html)
14. [ISO 15765-2:2016 - Diagnostic communication over CAN](https://www.iso.org/standard/66574.html)
15. [ISO 13400-2 - Diagnostic communication over Internet Protocol](https://www.iso.org/standard/13400-2)
16. [ISO 26262-3:2018 - Functional safety concept phase](https://www.iso.org/standard/68385.html)
17. [ISO 26262-6:2018 - Product development at the software level](https://www.iso.org/standard/68388.html)
18. [ISO/SAE 21434:2021 - Road vehicles cybersecurity engineering](https://www.iso.org/standard/70918.html)
19. [UN Regulation No. 155 - Cyber security and CSMS](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security)
