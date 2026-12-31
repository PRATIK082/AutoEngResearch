# Body Interface Matrix

This page maps the ECU-to-ECU interfaces of the body domain: interface type, protocol, key signals, E2E/safety treatment, supervision timeout and the related function pages. It complements the [interface architecture overview](README.md) and the [signal catalogue](signal-catalogue.md).

> **Illustrative disclaimer:** all project-specific signal names, frame/PDU names, interface reference numbers (`IFM-01` to `IFM-18`), identifiers, cycles, timeouts and E2E profile selections in this matrix are **illustrative** AutoEngResearch conventions, not a real OEM communication matrix. Sourced protocol facts are cited inline with access date 2026-12-25.

## 1. How to read the matrix

- **Interface types:** `Backbone` - body CAN FD backbone; `Sub-bus` - LIN sub-bus mastered by the BCM; `Local` - private LIN, discrete hard-wire or PWM/H-bridge link; `Uplink` - Automotive Ethernet to central compute; `Diagnostic` - external tester path; `Power` - supply, ground and wake distribution.
- **Protocol facts:** CAN FD data link layer per ISO 11898-1:2015 and high-speed physical layer per ISO 11898-2:2016 ([ISO 11898-1](https://www.iso.org/standard/63648.html); [ISO 11898-2](https://www.iso.org/standard/67244.html), accessed 2026-12-25); LIN per ISO 17987-3:2016 and ISO 17987-4:2016 ([ISO 17987-3](https://www.iso.org/standard/61224.html); [ISO 17987-4](https://www.iso.org/standard/61225.html), accessed 2026-12-25); E2E per AUTOSAR E2E Protocol Specification R25-11 ([AUTOSAR E2E](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-25); diagnostics per ISO 14229-1:2026, ISO 15765-2:2016, ISO 14229-7:2022 and ISO 13400-2 ([ISO 14229-1](https://www.iso.org/standard/87962.html); [ISO 15765-2](https://www.iso.org/standard/66574.html); [ISO 14229-7](https://www.iso.org/standard/81381.html), accessed 2026-12-25).
- **Safety notation:** `ASIL A/B candidate` means illustrative until the vehicle HARA confirms the allocation (`REQ-BODY-SYS-024`); `QM` means no safety goal is assumed but quality and diagnostic mechanisms still apply.
- **Timeouts** are illustrative values aligned with the signal catalogue and function pages; the default loss handling is `REQ-BODY-SYS-020`.

## 2. ECU-to-ECU adjacency matrix

Legend: `CF` = CAN FD backbone; `LD` = LIN-Door; `LL` = LIN-Light; `LR` = LIN-RLS; `LH` = LIN-HVAC; `LS` = LIN-Seat; `ETH` = Automotive Ethernet (through zone controller unless directly connected); `HW` = discrete hard-wire, PWM or private LIN; `PWR` = 12 V supply, ground and wake; `-` = no direct body-owned interface.

| From / To | BCM | Door module | Seat module | Lighting driver | Rain/light sensor | HVAC panel | Zone controller | Gateway/central compute | Power supply |
|---|---|---|---|---|---|---|---|---|---|
| **BCM** | - | CF, LD | CF, LS | LL, CF | LR | LH | CF | via ZC | HW, PWR |
| **Door module** | CF, LD | - | - | - | - | - | CF | via ZC | PWR |
| **Seat module** | CF, LS | - | - | - | - | - | CF | via ZC | PWR |
| **Lighting driver** | LL, CF | - | - | - | - | - | CF (variant) | via ZC | PWR |
| **Rain/light sensor** | LR | - | - | - | - | - | - | - | PWR |
| **HVAC panel** | LH | - | - | - | - | - | CF (variant) | via ZC | PWR |
| **Zone controller** | CF | CF | CF | CF (variant) | - | CF (variant) | - | ETH | PWR, HW |
| **Gateway/central compute** | via ZC | via ZC | via ZC | via ZC | via ZC | via ZC | ETH | - | - |
| **Power supply** | HW, PWR | PWR | PWR | PWR | PWR | PWR | PWR, HW | - | - |

Notes: door/seat modules and lighting drivers can be CAN FD nodes or LIN responders depending on vehicle content; the adjacency matrix shows both options. HVAC panel and lighting drivers are LIN responders on the baseline and CAN FD nodes on the high-content variant. Ethernet traffic reaches body ECUs only through the zone controller's routing and filtering rules.

## 3. ECU-to-ECU interface matrix (detailed)

| Ref (illustrative) | From -> To | Interface type | Protocol | Key signals (illustrative) | E2E / safety | Timeout (illustrative) | Related function pages |
|---|---|---|---|---|---|---|---|
| `IFM-01` | BCM <-> Zone controller | Backbone | CAN FD (ISO 11898-1/-2) | `ZC_PowerMode`, `ZC_BatteryVoltage`, `ZC_PowerSupplyStatus`, `BCM_WakeRequest`, `BCM_Alarm_State` | E2E P11 (`REQ-BODY-SYS-021`); QM; alarm state is security-relevant (`REQ-BODY-SYS-017`) | 300 ms power mode; 500 ms battery voltage | [power modes](../../../01-vehicle-ee-architecture/power-modes.md), [exterior lighting](../03-functions/exterior-lighting.md), [door control](../03-functions/door-control.md), [access and security](../03-functions/access-and-security.md) |
| `IFM-02` | Zone controller <-> Central compute/gateway | Uplink | Automotive Ethernet 100BASE-T1/1000BASE-T1; SOME/IP for services, DoIP for diagnostics ([AUTOSAR SOME/IP](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf); [AUTOSAR DoIP](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf), accessed 2026-12-25) | `BCM_Climate_PreconditionReq`, alarm/immobilizer status, OTA packages, `DIAG_UDS_Request` and `DIAG_UDS_Response` | E2E P4 for routed safety-relevant aggregates; authentication/TLS for remote commands and diagnostic sessions; QM baseline | 500 ms for routed body status; UDS P2Server 50 ms / P2*Server 5000 ms | [climate control](../03-functions/climate-control.md), [access and security](../03-functions/access-and-security.md), [diagnostics platform](../../../03-platform/diagnostics/README.md) |
| `IFM-03` | BCM <-> Door modules (lock/latch) | Backbone (LIN-Door variant) | CAN FD (primary); LIN-Door | `BCM_Door_LockReq`, `BCM_Door_UnlockReq`, `DM_Door_LockStatus`, `DM_Door_LatchStatus`, `DM_Door_ChildLockStatus`, `DM_Door_PowerSlidingDoorStatus` | Lock/child-lock frames: E2E P11 plus authentication (SecOC or equivalent); power sliding door: E2E P5, ASIL A/B candidate; QM for locking feedback | 200 ms (100 ms for power sliding door) | [door control](../03-functions/door-control.md), [access and security](../03-functions/access-and-security.md) |
| `IFM-04` | BCM <-> Door modules (window/mirror) | Sub-bus or backbone | LIN-Door or CAN FD | `BCM_Window_GlobalCloseReq`, `BCM_Window_ChildLockReq`, `DM_Window_PositionStatus`, `DM_Window_MotionStatus`, `DM_Window_AntiPinchEvent`, `BCM_Mirror_AdjustReq`, `BCM_Mirror_FoldReq`, `DM_Mirror_Status` | Window safety path: E2E P5, ASIL A/B candidate, safe stop on loss; mirror/comfort: E2E P11 or LIN checksum, QM | 300 ms window status; 200 ms mirror commands; 300 ms mirror status | [window control](../03-functions/window-control.md), [mirror control](../03-functions/mirror-control.md) |
| `IFM-05` | BCM <-> Seat modules | Backbone (LIN-Seat variant) | CAN FD (primary); LIN-Seat | `BCM_Seat_PositionCmd`, `BCM_Seat_HeatVentReq`, `SM_Seat_PositionStatus`, `SM_Seat_MotionStatus`, `SM_Seat_OccupancyStatus`, `SM_Seat_HeaterTemp` | Position/motion/occupancy: E2E P5, ASIL A/B candidate for unintended motion and safety-relevant occupancy output; heating/comfort: E2E P11, QM | 200 ms position/motion/occupancy; 500 ms heater temperature | [seat comfort](../03-functions/seat-comfort.md), [seat and comfort deep dive](../deep-dives/seat-and-comfort.md) |
| `IFM-06` | BCM <-> Lighting drivers | Sub-bus (backbone variant) | LIN-Light; CAN FD variant; local SPI/UART where the driver is integrated | `BCM_Light_LowBeamReq`, `BCM_Light_HighBeamReq`, `BCM_Light_DRLReq`, `BCM_Light_TurnIndicatorReq`, `BCM_Light_BrakeReq`, `BCM_Light_HazardReq`, `LD_Light_LowBeamStatus`, `LD_Light_DiagStatus`, `BCM_IntLight_*` | E2E P11 on CAN FD; LIN checksum on LIN-light; QM; lamp-out telltale and degradation (`REQ-BODY-SYS-028`) | 200 ms command/status | [exterior lighting](../03-functions/exterior-lighting.md), [interior lighting](../03-functions/interior-lighting.md) |
| `IFM-07` | BCM <-> Rain/light sensor | Sub-bus | LIN-RLS (BCM master) | `RLS_AmbientLightLevel`, `RLS_RainIntensity`, `RLS_SensorStatus` | LIN checksum; QM; SOTIF-relevant sensing; automatic light/wipe disabled on invalid data | 500 ms ambient light; 1 s rain supervision | [exterior lighting](../03-functions/exterior-lighting.md), [wiper and washer](../03-functions/wiper-and-washer.md) |
| `IFM-08` | BCM <-> HVAC panel / climate control | Sub-bus | LIN-HVAC (CAN FD variant) | `HVACP_TempSetpointReq`, `HVACP_BlowerLevelReq`, `HVACP_ModeDefrostReq`, `HVAC_ClimateStatus` | LIN checksum; QM; defrost/demist visibility is regulatory; hold last valid setpoint on timeout | 500 ms (300 ms defrost/defog request) | [climate control](../03-functions/climate-control.md) |
| `IFM-09` | Climate control <-> Blower/damper actuators and cabin sensor | Sub-bus / local | LIN-HVAC or private LIN | `HVAC_BlowerFeedback`, `HVAC_CabinTemp` | LIN checksum; QM; actuator feedback plausibility; no damper jump on loss | 500 ms blower feedback; 1 s cabin temperature | [climate control](../03-functions/climate-control.md) |
| `IFM-10` | Door module <-> Latch switches and lock motor | Local | Discrete hard-wire (switch inputs) plus H-bridge/relay drive | Latch half/full/ratchet switches, child-lock switch, lock motor drive, actuator current sense | No serial E2E; debounce 20-50 ms, open/short circuit diagnostics and plausibility; QM to ASIL B candidate for latch/door-ajar | 20-50 ms switch debounce; 200 ms status supervision at BCM | [door control](../03-functions/door-control.md) |
| `IFM-11` | Door module <-> Window and mirror motors | Local | H-bridge/PWM and Hall sensor pulses; mirror potentiometer/Hall feedback | `WM_Window_HallFeedback`, motor current/thermal feedback, mirror position feedback | No serial E2E; current and Hall plausibility, stall detection; ASIL A/B candidate for anti-pinch | 50 ms Hall supervision; 500 ms mirror jam detection | [window control](../03-functions/window-control.md), [mirror control](../03-functions/mirror-control.md) |
| `IFM-12` | Seat module <-> Seat motors, heater and occupant sensor | Local | H-bridge/PWM, heater high-side and NTC, private LIN for occupant detection | `ODS_OccupantSensorStatus`, Hall pulses, heater NTC temperature, motor current | LIN checksum on private LIN; plausibility and thermal protection; ASIL A/B candidate for anti-pinch and occupant classification | 300 ms occupancy; 500 ms heater temperature | [seat comfort](../03-functions/seat-comfort.md), [seat and comfort deep dive](../deep-dives/seat-and-comfort.md) |
| `IFM-13` | BCM <-> PEPS / connectivity TCU (access requests) | Backbone or uplink via zone controller | CAN FD (PEPS) or Ethernet via zone controller (TCU/phone-as-key) | `PEPS_KeyAuthStatus`, `BCM_Immobilizer_AuthStatus`, `BCM_Alarm_State` | Authenticated request (SecOC, challenge/response or equivalent); E2E P5 for authorization status; security-critical | 150 ms key authorization; 300 ms immobilizer status; 500 ms alarm status | [access and security](../03-functions/access-and-security.md), [door control](../03-functions/door-control.md) |
| `IFM-14` | Lighting driver <-> Lamps and lighting loads | Local | PWM, high-side/low-side switching and load diagnostics | Lamp outputs (low beam, high beam, DRL, position, indicator, brake, reverse, fog, interior lamps), open/short/thermal feedback | No serial E2E; hardware current/thermal diagnostics; QM; telltale and degradation | Detection and reaction within 100 ms (illustrative) | [exterior lighting](../03-functions/exterior-lighting.md), [interior lighting](../03-functions/interior-lighting.md) |
| `IFM-15` | Power supply <-> Zone controller and body ECUs | Power | 12 V KL30, KL15 and GND; battery voltage sense; hard-wired wake lines | `ZC_BatteryVoltage`, `ZC_PowerSupplyStatus`, `PWR_IgnitionTerminal`, `BCM_WakeRequest` | No serial E2E; voltage range and plausibility checks; QM; supply range and reset behaviour `REQ-BODY-SYS-006` and `REQ-BODY-SYS-007` | 50 ms terminal response; 500 ms voltage supervision | [body domain](../README.md), [power modes](../../../01-vehicle-ee-architecture/power-modes.md), [requirements catalogue](../04-requirements/requirements-catalogue.md) |
| `IFM-16` | Zone controller/gateway <-> External diagnostic tester | Diagnostic | Ethernet DoIP (ISO 13400-2) then CAN FD DoCAN (ISO 15765-2) or LIN UDS (ISO 14229-7) | `DIAG_UDS_Request`, `DIAG_UDS_Response`, `DIAG_DoIP_Announcement`, `DIAG_ActuatorTestReq` | No E2E; UDS SecurityAccess `0x27` or Authentication `0x29` for writes and actuator routines; diagnostic timing and access control (`REQ-BODY-SYS-014`, `REQ-BODY-SYS-015`) | P2Server 50 ms; P2*Server 5000 ms; S3Server 5 s | [requirements catalogue](../04-requirements/requirements-catalogue.md), [diagnostic services](../07-diagnostics/diagnostic-services.md), [diagnostics platform](../../../03-platform/diagnostics/README.md) |
| `IFM-17` | BCM <-> Local switches and stalks | Local | Hard-wired discrete or LIN switch panel | Light switch position, turn/high-beam stalk, hazard switch, wiper stalk, washer switch, window switch requests | No serial E2E on hard-wire; LIN checksum on LIN; debounce 10-50 ms; QM | 200 ms LIN switch frame; 50 ms debounce | [exterior lighting](../03-functions/exterior-lighting.md), [wiper and washer](../03-functions/wiper-and-washer.md), [window control](../03-functions/window-control.md) |
| `IFM-18` | BCM <-> LIN sub-bus responders (sleep/wake) | Sub-bus management | LIN go-to-sleep command `0x3C`, wake-up pulse and schedule restart | `BCM_LinSleepCmd` | LIN checksum; QM; coordinated sleep/wake and no unintended actuation on wake (`REQ-BODY-SYS-003`, `REQ-BODY-SYS-023`) | Schedule dependent; bus idle timeout 1-4 s (illustrative) | [body domain](../README.md), [power modes](../../../01-vehicle-ee-architecture/power-modes.md), [interior lighting](../03-functions/interior-lighting.md) |

## 4. Critical exchange: central locking command BCM -> door module

This sequence shows the baseline lock command from an authenticated request through the BCM and door module to the latch, including the E2E/timeout fault path. It is the interface most directly tied to `REQ-BODY-DOOR-001`, `REQ-BODY-DOOR-014`, `REQ-BODY-SYS-017`, `REQ-BODY-SYS-020` and `REQ-BODY-SYS-021`.

```mermaid
sequenceDiagram
    participant PEPS as PEPS or key fob
    participant BCM as BCM access and door SWC
    participant DM as Door module FL
    participant LATCH as Latch motor and switches
    participant IC as Instrument cluster via gateway

    PEPS->>BCM: Authenticated lock request
    Note over BCM: Validate authorization, vehicle speed and power mode
    BCM->>DM: BCM_Door_LockReq over CAN FD
    Note over BCM,DM: E2E P11 plus SecOC or equivalent, 20 ms refresh
    DM->>DM: Check E2E, counter freshness and timeout
    DM->>LATCH: Drive lock motor
    LATCH-->>DM: Latch and lock switch feedback
    DM-->>BCM: DM_Door_LockStatus and DM_Door_LatchStatus
    BCM-->>IC: Lock feedback and telltale request
    alt E2E failure or timeout
        BCM->>DM: Retry once then set DTC
        Note over BCM,DM: Hold safe state, do not unlock
    end
```

| Step | Interface / signal (illustrative) | Timing / supervision | Fault handling | Linked requirements |
|---|---|---|---|---|
| 1. Request and authorization | PEPS/key fob -> BCM (`PEPS_KeyAuthStatus`) | Event; authorization timeout 150 ms (illustrative) | Reject unauthenticated, replayed or out-of-range request; log security event; no lock/unlock movement | `REQ-BODY-DOOR-002`, `REQ-BODY-DOOR-014`, `REQ-BODY-SYS-017` |
| 2. BCM command | `BCM_Door_LockReq` over CAN FD, 20 ms refresh | E2E P11; receiver timeout 200 ms | CRC/counter/Data ID failure or timeout -> receiver holds safe state and does not unlock | `REQ-BODY-DOOR-001`, `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021` |
| 3. Door module actuation | Door module -> latch motor and switch inputs | Local debounce 20-50 ms; motor drive current-limited; stall detection | Actuator fault, supply out of range or latch switch implausibility -> stop motor, set DTC, keep safe state | `REQ-BODY-DOOR-008`, `REQ-BODY-DOOR-009`, `REQ-BODY-SYS-027` |
| 4. Status feedback | `DM_Door_LockStatus`, `DM_Door_LatchStatus` over CAN FD, 20 ms | E2E P11; BCM timeout 200 ms | Missing status -> BCM keeps last confirmed state, flags fault and shows warning; no automatic retry loop | `REQ-BODY-DOOR-001`, `REQ-BODY-DOOR-007`, `REQ-BODY-SYS-028` |
| 5. User feedback | Lock feedback/telltale request via gateway to instrument cluster | Event; status timeout 500 ms (illustrative) | Telltale shows fault/degraded feedback rather than false confirmation | `REQ-BODY-SYS-028` |

## 5. Gateway and routing rules

| Rule | Behaviour | Rationale / requirement |
|---|---|---|
| Allow-listed routing | The zone controller routes only configured CAN FD/LIN frames and Ethernet services; unknown identifiers and services are dropped and rate-limited | Limits attack surface and prevents bus flooding (`REQ-BODY-SYS-016`, `REQ-BODY-SYS-017`) |
| E2E preservation | For routed safety-relevant signals, the gateway either preserves end-to-end E2E semantics or re-protects on the egress segment with a defined mapping; it must never refresh a stale counter or substitute a value | E2E protection must hold across the gateway path (`REQ-BODY-SYS-021`) |
| Bounded latency | Routing latency is part of every routed signal's timeout budget; time-sensitive body signals such as lock/latch and anti-pinch coordination stay on the body CAN FD/LIN segment rather than crossing Ethernet | Prevents timeout-induced degradation (`REQ-BODY-SYS-020`) |
| Diagnostic routing | External UDS over DoIP is routed to CAN FD (DoCAN) and LIN (UDSonLIN) only in authenticated diagnostic sessions; actuator routines require SecurityAccess or Authentication | Diagnostic access control and timing (`REQ-BODY-SYS-012`, `REQ-BODY-SYS-014`, `REQ-BODY-SYS-015`) |
| Network management | The zone controller and body nodes participate in AUTOSAR CAN NM-compatible sleep/wake; LIN sleep is driven by the BCM master; partial networking filters wake frames | Coordinated sleep and quiescent current (`REQ-BODY-SYS-004`, `REQ-BODY-SYS-023`) |
| Update routing | OTA packages are distributed from the gateway/zone controller to body ECUs with rollback and version reporting; outputs remain safe during update | UNECE R156 and ISO 24089 update coordination (`REQ-BODY-SYS-030`) |

## 6. Assumptions and open questions

- **CAN FD versus LIN node assignment:** door, seat, lighting and HVAC nodes can be CAN FD or LIN responders. The matrix lists CAN FD as the baseline for lock/latch and safety-relevant seat state, and LIN as the cost-optimised variant; variant coding (`REQ-BODY-SYS-029`) must select the correct interface.
- **PEPS/TCU ownership:** `PEPS_KeyAuthStatus` may originate in the BCM, a separate PEPS ECU or the connectivity TCU through the gateway; authentication mechanism (SecOC, challenge/response, certificate-based) is an open architecture decision.
- **Gateway latency and E2E mapping:** the end-to-end timeout budget for routed signals (for example remote preconditioning or diagnostic requests) requires measured gateway latency and a defined E2E mapping at the zone controller.
- **Timeout values:** all timeouts in this page are illustrative; they must be replaced by values derived from the communication matrix, signal cycle times and safety analysis.
- **HVAC control location:** climate control logic may run in the BCM, a dedicated climate ECU or the zone controller; the matrix assumes a climate-control function reachable on LIN-HVAC and CAN FD, and must be refined when the climate page and ECU allocation are finalized.
- **Power distribution architecture:** the matrix models a power supply/distribution node feeding KL30/KL15/GND and wake lines; the physical e-fuse/smart-switch partitioning between the zone controller and the battery distribution box is vehicle-specific.

## Reality cross-check

| Claim | Reality / source | Notes |
|---|---|---|
| CAN FD is standardized in ISO 11898-1:2015 (data link layer) with high-speed physical layer in ISO 11898-2:2016 and payloads up to 64 bytes | [ISO 11898-1:2015](https://www.iso.org/standard/63648.html); [ISO 11898-2:2016](https://www.iso.org/standard/67244.html); [CAN FD - Wikipedia](https://en.wikipedia.org/wiki/CAN_FD) | accessed 2026-12-25; interface references and frame identifiers in this page are illustrative |
| LIN uses single-master schedule tables, 2/4/8-byte frames, 1-20 kbit/s and checksum/error detection; ISO 17987-3/-4 specify protocol and physical layer | [ISO 17987-3:2016](https://www.iso.org/standard/61224.html); [ISO 17987-4:2016](https://www.iso.org/standard/61225.html); [LIN - Wikipedia](https://en.wikipedia.org/wiki/Local_Interconnect_Network) | accessed 2026-12-25 |
| AUTOSAR E2E protection adds CRC, sequence counter and Data ID control fields and returns a receiver check status; it is adequate for ASIL D communication per the specification | [AUTOSAR E2E Protocol Specification R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) | accessed 2026-12-25; profile-to-signal mapping here is illustrative |
| UDS diagnostic traffic uses ISO 14229-1 services over ISO 15765-2 (CAN), ISO 14229-7 (LIN) and ISO 13400-2 (DoIP) transports | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html); [ISO 15765-2:2016](https://www.iso.org/standard/66574.html); [ISO 14229-7:2022](https://www.iso.org/standard/81381.html); [AUTOSAR DoIP SWS R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf) | accessed 2026-12-25 |
| The zone controller as a zonal gateway and power node aggregating CAN FD/LIN segments toward Ethernet is a described industry direction | [Infineon/Continental zone control units](https://www.infineon.com/press-release/2023/infatv202303-080); [Body ECU and component map](../02-ecus-and-components.md) | vendor press release and internal body architecture map; accessed 2026-12-25 |

## References

All URLs accessed 2026-12-25.

1. [ISO 11898-1:2015 - CAN data link layer and physical signalling](https://www.iso.org/standard/63648.html)
2. [ISO 11898-2:2016 - CAN high-speed medium access unit](https://www.iso.org/standard/67244.html)
3. [CAN FD - Wikipedia](https://en.wikipedia.org/wiki/CAN_FD)
4. [ISO 17987-3:2016 - LIN Part 3: Protocol specification](https://www.iso.org/standard/61224.html)
5. [ISO 17987-4:2016 - LIN Part 4: Electrical physical layer specification](https://www.iso.org/standard/61225.html)
6. [LIN - Wikipedia](https://en.wikipedia.org/wiki/Local_Interconnect_Network)
7. [AUTOSAR E2E Protocol Specification R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf)
8. [AUTOSAR SOME/IP Protocol Specification R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf)
9. [AUTOSAR Diagnostic over IP SWS R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf)
10. [ISO 14229-1:2026 - Unified diagnostic services Part 1](https://www.iso.org/standard/87962.html)
11. [ISO 14229-7:2022 - UDSonLIN](https://www.iso.org/standard/81381.html)
12. [ISO 15765-2:2016 - Diagnostic communication over CAN](https://www.iso.org/standard/66574.html)
13. [ISO 13400-2 - Diagnostic communication over Internet Protocol](https://www.iso.org/standard/13400-2)
14. [ISO 24089:2023 - Road vehicles software update engineering](https://www.iso.org/standard/77796.html)
15. [ISO/SAE 21434:2021 - Road vehicles cybersecurity engineering](https://www.iso.org/standard/70918.html)
16. [UN Regulation No. 155 - Cyber security and CSMS](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security)
17. [UN Regulation No. 156 - Software update and SUMS](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update)
18. [Infineon - Continental and Infineon collaborate on zone control units](https://www.infineon.com/press-release/2023/infatv202303-080)
