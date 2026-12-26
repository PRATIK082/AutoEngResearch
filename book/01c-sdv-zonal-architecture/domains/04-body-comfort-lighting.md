# D4 — Body, Comfort & Lighting Domain Derivation

**Level:** DOM / SYS.1 / SYS.2 / HWE / SWE.1–SWE.4  
**Parent:** [book/01c-sdv-zonal-architecture/README.md](../README.md)  
**Baseline:** [SDV zonal architecture overview](../sdv-architecture-overview.md) · [Canonical ECU master catalogue](../ecu-master-catalogue.md) · [User ECU derivation trace](../user-ecu-derivation-trace.md) · [Protocol and stack matrix](../protocol-and-stack-matrix.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)  
**Domain scope:** 29 canonical IDs `ECU-BD-*` (D4), physically hosted across `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` with supervisory interaction from `HPC-CENTRAL` and `HPC-COCKPIT`. Date: 2026-12-26.

---

## 1. Architecture thesis and placement gates

D4 is the highest-channel-count, lowest-unit-cost domain in the vehicle: switches, latches, motors, LEDs, heaters, sensors and cabin actuators distributed around all four corners. In the legacy architecture these were standalone body ECUs linked by a central body controller. In the SDV zonal architecture, the 29 canonical IDs are **functions and logical ECUs allocated to four zonal controllers** rather than 29 independent metal boxes:

- **Zone-local I/O and actuator termination:** `ZCU-FL` owns front cabin and driver-side loads (BCM aggregate, HVAC, PEPS, driver seat, sunroof, smart glass, interior lighting, wiper, column controls, left matrix headlamp, ambient lighting, mirror, horn, air quality, sunshade, rain/light sensor); `ZCU-FR` owns passenger door, passenger seat and right matrix headlamp; `ZCU-RL` owns rear-left door and rear seat; `ZCU-RR` owns rear-right door, power tailgate and kick sensor.
- **LIN 2.2A sub-buses per zone:** each ZCU acts as LIN master for its local smart switches, latch/window nodes, lighting drivers and sensors. The established door-module package pattern (`ECU-BODY-DDM` with `SWC-DDM-LOCK`, `SWC-DDM-WIN`, `SWC-DDM-MIR`, `SWC-DDM-DIAG`, body LIN frames `0x20`–`0x25`, diagnostic frames `0x3C`/`0x3D`, UDSonLIN) maps directly onto `ECU-BD-DCM-FL/FR/RL/RR` and the aggregate `ECU-BD-DOOR`.
- **Cross-zone coordination:** `HPC-CENTRAL` owns vehicle-level policy (power mode, access authorisation, alarm state, OTA campaign, welcome/farewell choreography), while `HPC-COCKPIT` supplies HMI control requests via SOME/IP. Zone ZCU-to-ZCU and ZCU-to-HPC traffic uses 1000BASE-T1 with SOME/IP and CAN FD gateway bridges.
- **Safety boundary:** most D4 functions are QM or ASIL-A/B *(illustrative)*; pinching and trapping hazards (window anti-pinch, sunroof/tailgate anti-pinch, power sunshade) and exterior lighting availability are the safety-relevant exceptions. Anti-pinch reversal and motor cut-off are executed locally in the ZCU or smart motor node so that the FTTI does not depend on Ethernet or HPC availability.

```mermaid
flowchart TD
  subgraph CENTRAL["Central and cockpit orchestration"]
    HPC["HPC-CENTRAL power mode, access policy, OTA"]
    COCK["HPC-COCKPIT HMI and comfort requests"]
  end
  subgraph BACKBONE["1000BASE-T1 and CAN FD zone backbone"]
    GW["Central gateway and TSN fabric"]
  end
  subgraph ZFL["ZCU-FL front-left zone"]
    BCM["ECU-BD-BCM body logic"]
    HVAC["ECU-BD-HVAC"]
    PEPS["ECU-BD-PEPS UWB and BLE"]
    SEAT["ECU-BD-SEAT and ECU-BD-SCM-D"]
    SRF["ECU-BD-SRF and ECU-BD-SUNSH"]
    SG["ECU-BD-SG"]
    IL["ECU-BD-IL and ECU-BD-AMB"]
    WIP["ECU-BD-WIPER and ECU-BD-RLS"]
    DCMFL["ECU-BD-DCM-FL"]
    HLD["ECU-BD-HLD-L"]
    MIR["ECU-BD-MIRROR"]
    HORN["ECU-BD-HORN"]
    AQ["ECU-BD-AQ"]
    COL["ECU-BD-COL"]
    LINFL["Front-left LIN 2.2A sub-bus"]
  end
  subgraph ZFR["ZCU-FR front-right zone"]
    DCMFR["ECU-BD-DCM-FR"]
    SCM["ECU-BD-SCM-P"]
    HRD["ECU-BD-HLD-R"]
    LINFR["Front-right LIN 2.2A sub-bus"]
  end
  subgraph ZRL["ZCU-RL rear-left zone"]
    DCMRL["ECU-BD-DCM-RL"]
    SCMRL["ECU-BD-SCM-R"]
    LINRL["Rear-left LIN 2.2A sub-bus"]
  end
  subgraph ZRR["ZCU-RR rear-right zone"]
    DCMRR["ECU-BD-DCM-RR"]
    PTG["ECU-BD-PTG"]
    KICK["ECU-BD-KICK"]
    LINRR["Rear-right LIN 2.2A sub-bus"]
  end
  subgraph LOADS["Local loads and smart nodes"]
    DOORACT["Latches, window motors with Hall, mirrors, switches"]
    LIGHTACT["LED matrix drivers, ambient channels, telltales"]
    HVACACT["Blend and recirculation actuators, blower, seat heaters"]
    ROOFACT["Sunroof, sunshade, tailgate motors with pinch strips"]
  end

  HPC --> GW
  COCK --> GW
  GW --> ZFL
  GW --> ZFR
  GW --> ZRL
  GW --> ZRR
  BCM --> LINFL
  DCMFL --> LINFL
  DCMFR --> LINFR
  HRD --> LINFR
  DCMRL --> LINRL
  DCMRR --> LINRR
  PTG --> LINRR
  LINFL --> DOORACT
  LINFL --> LIGHTACT
  LINFL --> HVACACT
  LINFL --> ROOFACT
  LINFR --> DOORACT
  LINFR --> LIGHTACT
  LINRL --> DOORACT
  LINRR --> ROOFACT
  LINRR --> KICK
```

## 2. Per-ECU canonical inventory (all 29 D4 IDs)

Safety ratings, currents, power and timing values are *(illustrative)* pending OEM HARA, thermal and quiescent-current budgets. `Host`, `SoC class` and `Safety` align with [ecu-master-catalogue.md](../ecu-master-catalogue.md).

| ID | Role | Physical host | SoC class *(illustrative)* | Components | Bus / stack | Safety *(illustrative)* | Placement rationale |
|---|---|---|---|---|---|---|---|
| ECU-BD-BCM | Body control aggregate: power-mode distribution, central lock policy, telltales, alarm supervision | ZCU-FL / ZCU-RL | S32K3 | MCU, SBC, high-side drivers, LIN master channels, eFuse control | CAN FD, LIN, AUTOSAR CP | ASIL-B | ZCU: high I/O count and regional power switching; legacy `ecus/bcm/` package mapped here |
| ECU-BD-HVAC | Cabin HVAC control: blower, blend doors, recirculation, defrost request | ZCU-FL | S32K3 | Blower MOSFET/pre-driver, stepper/H-bridge drivers, temp and humidity inputs | LIN, CAN FD | ASIL-B | ZCU-FL: dashboard plenum and blower harness terminate in front-left zone |
| ECU-BD-PEPS | Passive entry and start, smart-key/UWB/BLE localisation, immobiliser | ZCU-FL | S32K3 plus UWB/BLE | UWB anchors/BLE radio, LF antennas, HSM, wake inputs | LIN, CAN FD, SecOC | ASIL-B | ZCU-FL: antenna cabling and cabin localisation are front-cabin functions; auth policy on HPC-CENTRAL |
| ECU-BD-SEAT | Seat aggregate function: occupancy, position, heating and ventilation command routing | ZCU-FL/FR/RL/RR | S32K3 | Occupancy sensor interface, heater drivers, LIN master to seat nodes | LIN, CAN FD | ASIL-B | ZCU: per-seat regional wiring avoids cross-vehicle harness |
| ECU-BD-SRF | Sunroof control: tilt, slide, obstacle detection and anti-pinch reversal | ZCU-FL | S32K3 | Motor H-bridge, Hall position, current sense, pinch strip input | LIN, CAN FD | ASIL-B | ZCU-FL: roof harness and local pinch FTTI stay inside the front zone |
| ECU-BD-PTG | Power tailgate: motor drive, latch, height memory and anti-pinch | ZCU-RR | S32K3 | Dual H-bridge or relay drive, Hall sensors, pinch strip, latch switch | LIN, CAN FD, anti-pinch | ASIL-B | ZCU-RR: rear aperture actuator and pinch supervision local to rear-right zone |
| ECU-BD-SG | Smart glass: electrochromic rear-view mirror, privacy glass tint ramp | ZCU-FL | S32K3 | High-voltage tint driver, ambient light input, ramp controller | LIN | QM | ZCU-FL: cabin optical sensor and mirror supply are front-left loads |
| ECU-BD-IL | Interior lighting: dome, reading, footwell, door courtesy and welcome fade | ZCU-FL/RL | S32K3 | LED current sinks, PWM drivers, switch multiplexing | LIN, CAN FD | QM | ZCU: distributed cabin LED groups split between front and rear zones |
| ECU-BD-DOOR | Door control aggregate entry: lock, window, mirror and ajar policy across corners | ZCU-FL/FR/RL/RR | S32K3 | LIN master channels, latch/window/mirror node interfaces, eFuse outputs | LIN, CAN FD | ASIL-B | ZCU: aggregate catalogue entry resolved into four physical DCM instances |
| ECU-BD-WIPER | Wiper control: speed mapping, park position, rain auto-mode, wash and winter park | ZCU-FL | S32K3 | Wiper motor driver, park switch, washer pump, heating output | LIN, CAN FD | ASIL-B | ZCU-FL: cowl motor and `ECU-BD-RLS` input are both front-left |
| ECU-BD-LCM | Exterior lighting control aggregate: lamps, turn/hazard, ADB request routing | ZCU-FL / ZCU-RR | S32K3 | High-side LED drivers, bulb diagnostics, LIN to headlamp and tail modules | LIN, CAN FD | ASIL-B | ZCU: front lighting on ZCU-FL and rear lighting on ZCU-RR |
| ECU-BD-DCM-FL | Door Control Module — Front Left: latch, lock, window anti-pinch, mirror, switch panel | ZCU-FL | S32K3 | `SWC-DDM-LOCK`, `SWC-DDM-WIN`, `SWC-DDM-MIR`, `SWC-DDM-DIAG`, H-bridges, Hall | LIN, CAN FD | ASIL-B | ZCU-FL: aligns with `ecus/door-module/` LIN slave pattern and walk-away lock veto |
| ECU-BD-DCM-FR | Door Control Module — Front Right: latch, lock, window anti-pinch, mirror | ZCU-FR | S32K3 | Latch and lock drivers, window H-bridge with Hall, mirror node interface | LIN, CAN FD | ASIL-B | ZCU-FR: right-side door wiring localised |
| ECU-BD-DCM-RL | Door Control Module — Rear Left: latch, lock, window anti-pinch, child lock | ZCU-RL | S32K3 | Latch and lock drivers, window H-bridge, child-lock enable | LIN, CAN FD | ASIL-B | ZCU-RL: rear-left door functions and child-lock supervision |
| ECU-BD-DCM-RR | Door Control Module — Rear Right: latch, lock, window anti-pinch, child lock | ZCU-RR | S32K3 | Latch and lock drivers, window H-bridge, child-lock enable | LIN, CAN FD | ASIL-B | ZCU-RR: rear-right door functions and child-lock supervision |
| ECU-BD-SCM-D | Seat Control Module — Driver: memory, massage, lumbar, heated/ventilated seat, mirror link | ZCU-FL | S32K3 | Seat adjustment H-bridges, memory potentiometers, massage pump driver | LIN, CAN FD | ASIL-B | ZCU-FL: high-current seat harness and memory switch inputs are driver-zone loads |
| ECU-BD-SCM-P | Seat Control Module — Passenger: memory, massage, heating, occupancy interface | ZCU-FR | S32K3 | Seat motor drivers, heater outputs, occupancy sensor interface | LIN, CAN FD | ASIL-B | ZCU-FR: passenger seat wiring terminates in front-right zone |
| ECU-BD-SCM-R | Seat Control Module — Rear: heating, recline/fold, rear occupancy | ZCU-RL / ZCU-RR | S32K3 | Seat heater drivers, fold/fold-flat latch sensors | LIN, CAN FD | ASIL-B | ZCU: split left/right rear seat loads across rear zones |
| ECU-BD-AMB | Ambient lighting controller: RGB strips, theming, sync with drive mode | ZCU-FL | S32K3 | Multi-channel constant-current LED drivers, colour mixing, CAN FD gateway | LIN | QM | ZCU-FL: cabin lighting controller shares ZCU power and HMI service client |
| ECU-BD-HLD-L | Adaptive Matrix Headlight ECU — Left: ADB bean control, DRL, turn, leveling | ZCU-FL | S32K3 plus LED matrix driver | Matrix LED driver ASIC, stepper leveling, thermal monitor | CAN FD, LIN | ASIL-B | ZCU-FL: left headlamp load and ADB request feed from `HPC-ADAS` via gateway |
| ECU-BD-HLD-R | Adaptive Matrix Headlight ECU — Right: ADB bean control, DRL, turn, leveling | ZCU-FR | S32K3 plus LED matrix driver | Matrix LED driver ASIC, stepper leveling, thermal monitor | CAN FD, LIN | ASIL-B | ZCU-FR: right headlamp load with symmetric ADB arbitration |
| ECU-BD-CLIM-Z | Multi-Zone Climate Control ECU: driver/passenger/rear setpoints and air distribution | ZCU-FL | S32K3 | Blend-door steppers, rear-zone LIN gateway, cabin sensors | LIN, CAN FD, SOME/IP | ASIL-B | ZCU-FL: HVAC air-handling unit and cockpit climate HMI bridge |
| ECU-BD-RLS | Rain / Light Sensor ECU: optical rain intensity, ambient lux, auto-wiper and auto-lamp requests | ZCU-FL | S32K3 | IR/optical rain head, photodiode array, LIN transceiver | LIN | ASIL-B | ZCU-FL: windscreen mount; maps to `ecus/rain-light-sensor/` package |
| ECU-BD-MIRROR | Mirror fold, dimming, heating and camera-mirror control | ZCU-FL / ZCU-FR | S32K3 | Fold motor H-bridge, electrochromic driver, heater MOSFET, camera interface | LIN, CAN FD | QM / ASIL-B | ZCU: left and right mirror wiring stay with their door zone |
| ECU-BD-HORN | Horn and acoustic alert actuator ECU: dual-tone horn, pedestrian alert, lock confirmation chirp | ZCU-FL | S32K3 | Relay or MOSFET driver, current sense, EMI filter | LIN, PWM | ASIL-B | ZCU-FL: front horn load; acoustic alert requests from `ECU-AD-DMS`/`ECU-AD-PA` |
| ECU-BD-AQ | Air quality, fragrance and ioniser ECU: cabin PM/VOC sensing and air treatment | ZCU-FL | S32K3 | Particle/VOC sensor, fragrance dosing pump, ioniser HV stage | LIN, SOME/IP | QM | ZCU-FL: HVAC plenum integration and cockpit air-quality HMI service |
| ECU-BD-COL | Steering column and wheel controls ECU: stalks, paddle/switch matrix, column adjust | ZCU-FL | S32K3 | Switch matrix, column motor drivers, LIN/CAN FD transceiver | LIN, CAN FD | ASIL-B | ZCU-FL: steering column is a front-left physical load and driver-input source |
| ECU-BD-KICK | Kick sensor and power trunk access ECU: capacitive kick gesture detection and authentication gate | ZCU-RR | S32K3 | Capacitive electrode driver, DSP classifier, wake logic | LIN | QM | ZCU-RR: rear bumper sensor local to ZCU-RR and `ECU-BD-PTG` |
| ECU-BD-SUNSH | Power sunshade and panoramic roof ECU: shade motor, pinch reversal, roof tint coordination | ZCU-FL | S32K3 | Motor H-bridge, Hall feedback, current pinch detection | LIN | QM | ZCU-FL: roof-channel wiring shared with `ECU-BD-SRF` |

## 3. Component and BOM inventory (illustrative engineering baseline)

| Assembly group | Representative hardware *(illustrative)* | Quantity per full variant *(assumption)* | Nominal / peak power *(illustrative)* | Notes |
|---|---|---:|---:|---|
| Zonal controller boards `ZCU-FL/FR/RL/RR` | S32K3-class MCU, SBC with watchdog, 2–4 LIN transceivers, 2 CAN FD transceivers, 1000BASE-T1 PHY, eFuse array, high-side switches | 4 *(assumption)* | 6–12 W cruise, 25–40 W peak *(illustrative)* | Hosts D4 functions plus D3/D6/D7 zone I/O |
| Door modules `ECU-BD-DCM-*` and `ECU-BD-DOOR` | Latch/window smart motor nodes, Hall sensors, H-bridges, LIN slave transceivers | 4 doors *(assumption)* | 3–8 W idle, 60–120 W peak per window motor *(illustrative)* | Peak during one-touch close; staggered starts to protect 12 V |
| Seat modules `ECU-BD-SCM-D/P/R` | Motor H-bridges, memory sensors, heater drivers, massage pump | 3–4 seats *(assumption)* | 2–5 W idle, 80–150 W peak per seat with heaters *(illustrative)* | eFuse current limit and thermal foldback required |
| Exterior lighting `ECU-BD-HLD-L/R`, `ECU-BD-LCM` | Matrix LED driver ASICs, high-side MOSFETs, leveling stepper, DRL channels | 2 heads plus rear lamp drivers *(assumption)* | 5–12 W standby, 60–100 W peak per head *(illustrative)* | ADB matrix thermal derate above ambient threshold |
| Interior and ambient lighting `ECU-BD-IL`, `ECU-BD-AMB`, `ECU-BD-SG` | Constant-current LED sinks, RGB driver channels, electrochromic HV driver | 1 controller plus distributed nodes *(assumption)* | 1–10 W *(illustrative)* | Welcome/farewell ramp current budget *(illustrative)* |
| HVAC and air quality `ECU-BD-HVAC`, `ECU-BD-CLIM-Z`, `ECU-BD-AQ` | Blower pre-driver, blend-door steppers, PM/VOC sensor, fragrance pump | 1 air-handling unit *(assumption)* | 5–20 W control plus blower motor up to 250 W *(illustrative)* | Blower motor served by dedicated high-current feed |
| Roof, sunshade and tailgate `ECU-BD-SRF`, `ECU-BD-SUNSH`, `ECU-BD-PTG`, `ECU-BD-KICK` | Motor H-bridges, Hall, pinch strip, capacitive electrodes | 1 sunroof, 1 shade, 1 tailgate *(assumption)* | 3–6 W idle, 80–180 W peak per motor *(illustrative)* | Dual-channel pinch sensing for tailgate and sunroof |
| Wiper, RLS, horn, column `ECU-BD-WIPER`, `ECU-BD-RLS`, `ECU-BD-HORN`, `ECU-BD-COL` | Wiper driver and park switch, optical rain/lux sensor, horn driver, switch matrix | 1 each *(assumption)* | 2–10 W idle, 60–120 W wiper stall peak *(illustrative)* | Stall detection cuts drive within stall time *(assumption: 2 s)* |

## 4. D4 protocol and stack matrix

All cycle, timeout, debounce and latency figures are *(illustrative)*; LIN bit rate of 19.2 kbit/s typical with 20 kbit/s maximum and 8-byte frames are normative per LIN 2.2A / ISO 17987.

| Link / interface | Physical and data link | Transport / middleware | E2E and security | Cycle / timeout / debounce *(illustrative)* | Primary IDs |
|---|---|---|---|---|---|
| Zone LIN sub-bus | LIN 2.2A / ISO 17987, single master, up to 16 slaves, 19.2 kbit/s typical, 8-byte frames *(normative)* | LIN schedule tables, NAD-based UDSonLIN `0x3C`/`0x3D` | LIN checksum, frame-counter in payload, SecOC over CAN FD upstream | 20–100 ms schedule slots; frame timeout 150 ms; switch debounce 20 ms *(illustrative)* | ECU-BD-DCM-*, ECU-BD-RLS, ECU-BD-AMB, ECU-BD-KICK, ECU-BD-SUNSH |
| Private LIN motor sub-bus | LIN 2.2A master from DCM to smart window/latch/mirror nodes | Proprietary node frames plus UDSonLIN | Checksum plus end-of-travel current signature | 10–20 ms; stall timeout 2 s; anti-pinch reversal <200 ms *(illustrative)* | ECU-BD-DCM-FL/FR/RL/RR |
| CAN FD zone access | ISO 11898-1/-2, 500 kbit/s arbitration and 2 Mbit/s data phase *(illustrative)* | AUTOSAR CP Com/PduR/CanIf, signal groups | AUTOSAR E2E Profile 1 or 2, SecOC MAC on lock and lighting commands *(illustrative)* | 20–100 ms; timeout 300 ms; debounce 3 frames *(illustrative)* | ECU-BD-BCM, ECU-BD-LCM, ECU-BD-HLD-L/R, ECU-BD-PEPS |
| Zone-to-HPC backbone | 1000BASE-T1 Automotive Ethernet with TSN VLAN | SOME/IP + SOME/IP-SD for comfort services; CAN FD gateway bridge | MACsec on backbone, TLS 1.3 for backend, UDS 0x29 for calibration | 100 ms status events; SOME/IP-SD TTL 3 s *(assumption)* | All D4 IDs via ZCU |
| Wake and partial networking | CAN FD wake/partial networking ISO 11898-2, LIN wake pulse 250 us–5 ms *(normative)*, KL30 local switches | Hardware wake qualification and SBC state machine | Wake-source logging and plausibility | Wake qualification 10 ms *(illustrative)*; sleep request 2–5 s *(assumption)* | All D4 IDs |
| Lighting control link | CAN FD from `HPC-ADAS` ADB to `ZCU-FL/FR`, LIN from ZCU to headlamp drivers | E2E-protected ADB shading request plus LIN bean commands | E2E Profile 2 with sequence counter and timeout; lamp-open diagnostics *(illustrative)* | 20 ms ADB cycle; timeout 100 ms; fail to low beam *(illustrative)* | ECU-BD-HLD-L/R, ECU-BD-LCM |
| Diagnostics and flashing | DoIP ISO 13400 to ZCU, UDS ISO 14229-1 and -7 to LIN slaves | DCM/DoIp router, UDSonLIN via NAD, UCM staged update | 0x29 Authentication, signed update image, HSM verification | P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(standard)* | All D4 IDs |

See [protocol-and-stack-matrix.md](../protocol-and-stack-matrix.md) for E2E profiles, frame layouts and bus-load topology.

```mermaid
flowchart TD
  REQ["Comfort request from HMI or PEPS or sensor"] --> AUTH{"Access and power-mode gate"}
  AUTH -->|"Unauthorised"| DENY["Reject and log security event"]
  AUTH -->|"Authorised"| ZCU["ZCU policy and eFuse check"]
  ZCU --> SAFETY{"Pinch or trap or thermal hazard"}
  SAFETY -->|"Detected"| REV["Reverse or cut motor drive"]
  SAFETY -->|"Clear"| E2E["Encode CAN FD or LIN command with counter"]
  E2E --> ACT["Local actuator driver"]
  ACT --> FB["Current, Hall and switch feedback"]
  FB --> STALL{"Stall or open load or overcurrent"}
  STALL -->|"Yes"| CUT["Cut output and set Dem DTC"]
  STALL -->|"No"| END["Confirm state and publish status"]
  REV --> CUT
  CUT --> SLEEPCHK{"No activity for sleep delay"}
  END --> SLEEPCHK
  SLEEPCHK -->|"Yes and no wake"| SLEEP["Enter zone sleep with wake qualification"]
  SLEEPCHK -->|"No"| REQ
```

## 5. Operating modes and conditions

| Mode | Entry conditions *(illustrative)* | Active D4 functions | Exit conditions |
|---|---|---|---|
| `OFF_TRANSIT` | Vehicle shipping or transport mode, KL30 connected | Minimal wake logic, transport cut-off of high-current loads | Dealer transport-mode disable via authenticated UDS routine |
| `SLEEP` | No wake source for 2–5 s *(assumption)*, all motors idle, IG_OFF | LIN/CAN partial-networking wake detection, PEPS LF/UWB wake, kick-sensor wake | Local wake, CAN wake, LIN wake, timer |
| `ACC_STANDBY` | IG_ON or wake without crank/run | Interior lighting, radio/ventilation fan request, mirror dimming, PEPS localisation | KL15 RUN or sleep timer |
| `RUN_ACTIVE` | KL15 RUN, power mode from `ECU-PT-VCU`/`HPC-CENTRAL` | All D4 functions: HVAC, ADB, wipers, doors, seats, sunroof, ambient lighting | IG_OFF, fault, or emergency power cut |
| `WELCOME_FAREWELL` | PEPS authenticated approach or exit | Exterior and interior lighting ramps, mirror unfold, seat easy-entry, tailgate kick | Ramp complete or new lock/unlock command |
| `PINCH_or_TRAP` | Current/Hall/pinch-strip threshold exceeded on roof, window, shade or tailgate | Immediate motor reversal or cut-off, DTC snapshot | Reversal complete and switch released |
| `DEGRADED_ZONE` | ZCU heartbeat loss, eFuse trip, LIN node timeout | Local fail-safe outputs off; adjacent ZCU takes configurable non-safety loads | ZCU restart and state resync |
| `EMERGENCY` | Crash signal from `ECU-CH-SRS` or HV isolation fault | Unlock doors, interior lamps on, hazard lamps on, disable motor pinch hazards | Reset after hazard cleared |

## 6. Interaction sequence: walk-away locking with ajar veto

```mermaid
sequenceDiagram
  participant PEPS as ECU-BD-PEPS and HPC-CENTRAL
  participant ZCU as ZCU-FL policy gateway
  participant DCM as ECU-BD-DCM-FL LIN slave
  participant LATCH as Latch and lock actuator
  participant MIR as ECU-BD-MIRROR
  participant DIAG as Dem and HMI telltale

  PEPS->>PEPS: Confirm all key fobs outside interior zone, doors closed, SecOC fresh
  PEPS->>ZCU: WalkAwayLockReq with counter and MAC
  ZCU->>DCM: DDM_LockCmd frame 0x20 with WalkAwayLockReq and CRC
  DCM->>LATCH: Read latch and handle switches, debounce 20 ms
  alt Latch ajar or handle pulled
    DCM->>ZCU: DDM_DoorStatus frame 0x21 with LockResult VETO_AJAR
    ZCU->>DIAG: Suppress walk-away confirm and report ajar status
  else All latches fully latched
    DCM->>LATCH: Drive lock actuator up to 350 ms with end-of-travel current cut-off
    LATCH-->>DCM: End-of-travel signature and locked latch state
    DCM->>ZCU: DDM_DoorStatus LOCKED with LockResult OK
    ZCU->>PEPS: Confirm lock within 2 s budget
    DCM->>MIR: Publish LockState LOCKED on local LIN
    MIR->>MIR: Auto-fold mirrors and dim glass
    ZCU->>DIAG: Log confirmation and lock feedback chirp request to ECU-BD-HORN
  end
  Note over ZCU,DCM: This flow mirrors the ECU-BODY-DDM walk-away locking pattern and REQ-BODY-DOOR-014
```

## 7. State machine: door, window and lighting body state

```mermaid
stateDiagram-v2
  [*] --> SLEEP
  SLEEP --> WAKE_AUTH: PEPS or local switch wake pulse
  SLEEP --> ACC_STANDBY: Ignition wake
  WAKE_AUTH --> RUN_ACTIVE: Power mode RUN and access granted
  WAKE_AUTH --> SLEEP: Auth fail and wake timer expired
  RUN_ACTIVE --> DOOR_MOVING: Lock or window command with E2E valid
  DOOR_MOVING --> RUN_ACTIVE: End-of-travel confirmed
  DOOR_MOVING --> PINCH_or_TRAP: Current or Hall or pinch strip threshold
  PINCH_or_TRAP --> RUN_ACTIVE: Reversal complete and DTC stored
  RUN_ACTIVE --> LIGHTING_RAMP: Welcome or farewell or ADB command
  LIGHTING_RAMP --> RUN_ACTIVE: Ramp complete or lamp fault fallback to low beam
  RUN_ACTIVE --> DEGRADED_ZONE: LIN timeout or eFuse trip
  DEGRADED_ZONE --> RUN_ACTIVE: Node recovery and state resync
  RUN_ACTIVE --> EMERGENCY: Crash or HV isolation event
  EMERGENCY --> RUN_ACTIVE: Hazard cleared and diagnostic reset
  RUN_ACTIVE --> SLEEP: IG_OFF and no activity for sleep delay
```

## 8. Power and thermal budgets

| Zone / load group | Quiescent target *(illustrative)* | Active power *(illustrative)* | Protection and thermal strategy |
|---|---:|---:|---|
| `ZCU-FL` with D4 front loads | <5 mA at 12 V *(assumption)* | 25–40 W peak | eFuse per load group, thermal foldback, LIN sleep |
| `ZCU-FR` / `ZCU-RL` / `ZCU-RR` | <4 mA each at 12 V *(assumption)* | 15–30 W peak | eFuse per door/seat/lighting group |
| Door modules `ECU-BD-DCM-*` | <1 mA each at 12 V *(assumption)* | 60–120 W per window motor peak | Window motor stagger, stall cut-off, current-sense thermal model |
| Matrix headlamps `ECU-BD-HLD-L/R` | <2 mA each at 12 V *(assumption)* | 60–100 W peak per head | LED thermal derate, matrix segment shutoff |
| Seat heaters `ECU-BD-SCM-D/P/R` | <1 mA each at 12 V *(assumption)* | 80–150 W peak per seat | Duty-cycle thermal control, eFuse trip on short |
| HVAC blower `ECU-BD-HVAC` | <2 mA *(assumption)* | up to 250 W motor | Separate high-current feed, overcurrent and stall protection |

**Total parked-current rule:** aggregate D4 quiescent current across four zones must fit the OEM parked-current allocation, e.g. <25 mA total at 12 V *(illustrative)*, with PEPS wake and telematics retention handled by `HPC-CENTRAL` budgeting.

## 9. Safety and security mechanisms

- **Functional safety (ISO 26262:2018):** anti-pinch and anti-trap protection for power windows, sunroof, sunshade and tailgate; ASIL-B *(illustrative)* local force/current limit and reversal executed in ZCU/DCM without waiting for HPC; exterior lighting failure detection (open load, short to battery/ground) with telltale request; wiper stall cut-off to prevent motor fire; driver-override priority for column/wheel switches.
- **Regulatory context:** UN R21 (glazing and window safety / anti-pinch), FMVSS No. 118 (power-window auto-reverser), UN R48 (lighting installation), UN R7 / R112 (headlamp and ADB provisions), UNECE R155/R156 (cybersecurity and software updates) — applicability is *(assumption)* by market and variant.
- **Access security (ISO/SAE 21434:2021):** UWB ranging with distance-bound checks to defeat relay attacks, rolling-code key authentication in `ECU-BD-PEPS` backed by HSM, SecOC freshness/MAC on CAN FD lock commands, diagnostic Authentication `0x29` before writing immobiliser or calibration data, and secure boot of ZCU firmware with signed A/B update staging via `ECU-SY-UCM`.

## 10. Diagnostics: UDS services and DTC strategy

D4 diagnostics use CAN FD UDS over DoIP to the ZCU gateway and UDSonLIN (`0x3C`/`0x3D` segmented transport, NAD per slave) on zone LIN buses. All DTC hex values and NADs below are *(illustrative)*.

| Service / DTC | Scope | Trigger and data |
|---|---|---|
| UDS `0x10`, `0x3E`, `0x28`, `0x85` | All D4 ZCU functions and LIN slaves | Session control, tester present, communication control and DTC-suppression for EOL |
| UDS `0x22` ReadDataByIdentifier | Switch states, latch states, motor current, LED open/short bitmap, LIN node NAD, sleep/wake counters | Supports service diagnostics and quiescent-current root-cause analysis |
| UDS `0x2E` with `0x29` SecurityAccess | Sunroof/tailgate pinch thresholds, ADB calibration, PEPS antenna trims | Protected writes with HSM-backed key derivation |
| UDS `0x31` RoutineControl | Window anti-pinch learning, sunroof pinch calibration, headlamp leveling, lamp sweep, eFuse self-test | Stores pass/fail and calibration checksum in NVM |
| UDS `0x19` / `0x14` DTC read and clear | All D4 IDs | DTC status byte, snapshot of battery voltage, ambient temperature, motor current |
| UDSonLIN `0x3C`/`0x3D` | `ECU-BD-DCM-*`, `ECU-BD-RLS`, `ECU-BD-AMB`, `ECU-BD-SUNSH`, `ECU-BD-KICK` | Single-frame and multi-frame segmented UDS transport via LIN master |
| UDS `0x34`–`0x37` TransferData | ZCU-hosted D4 functions | Signed A/B slot installation with rollback on power loss |
| DTC `B2210` *(illustrative)* | `ECU-BD-DCM-FL/FR/RL/RR` | Window motor stall, open load or anti-pinch reversal count exceeded |
| DTC `B2211` *(illustrative)* | `ECU-BD-SRF`, `ECU-BD-PTG`, `ECU-BD-SUNSH` | Pinch strip fault or reversal timeout |
| DTC `B2212` *(illustrative)* | `ECU-BD-HLD-L/R`, `ECU-BD-LCM` | LED matrix segment open/short or thermal derate active |
| DTC `B2213` *(illustrative)* | `ECU-BD-PEPS` | UWB ranging anomaly, rolling-code replay attempt, LF antenna fault |
| DTC `B2214` *(illustrative)* | `ECU-BD-WIPER`, `ECU-BD-RLS` | Wiper stall or rain/light sensor LIN timeout |
| DTC `U0140` *(illustrative)* | `ZCU-*` | Lost communication with body or LIN node, 3 consecutive timeout windows |

## 11. Failure modes and safe states

| Failure mode | Detection | Safe state | Affected IDs |
|---|---|---|---|
| LIN slave timeout or checksum error | Missing scheduled frame or 3 bad checksums *(illustrative)* | De-energise dependent motor outputs, report DTC, keep non-safety lamps available | ECU-BD-DCM-*, ECU-BD-RLS, ECU-BD-AMB |
| Window or sunroof anti-pinch sensor fault | Pinch strip open/short or current sense out of range | Inhibit one-touch auto-close; allow manual close only with sustained switch input | ECU-BD-DCM-*, ECU-BD-SRF, ECU-BD-SUNSH |
| Tailgate motor stall or obstruction | Current threshold or Hall no-progress | Reverse 50–100 mm *(illustrative)*, then stop and set DTC | ECU-BD-PTG |
| eFuse overcurrent trip | Hardware current comparator | Latch off affected output group, allow authenticated reset after fault clear | All ZCU-hosted D4 functions |
| Headlamp matrix driver thermal overrun | Driver junction temperature sensor | Reduce matrix segment current, fall back to compliant low beam | ECU-BD-HLD-L/R |
| PEPS authentication or relay-attack anomaly | Rolling-code failure, UWB range inconsistency | Deny unlock/start, log security event, permit mechanical key fallback | ECU-BD-PEPS |
| CAN FD E2E error on lock or lighting command | CRC/counter check in ZCU | Ignore command, hold last safe output, request resync | ECU-BD-BCM, ECU-BD-LCM |
| ZCU power loss or heartbeat loss | Watchdog/supervisor in adjacent ZCU and `HPC-CENTRAL` | Enter `DEGRADED_ZONE`; adjacent ZCU keeps safety-relevant exterior lighting and door unlock paths available | ZCU-FL/FR/RL/RR |
| Cold-crank / low-voltage dip or 12 V recovery | `ECU-EN-IBS` voltage supervision, `ECU-EN-EFUSE` undervoltage trip and `ECU-EN-PWR` shed commands | Shed seats, HVAC blower, ambient and sunroof loads first; retain PEPS wake, lock state, exterior lighting and emergency unlock; resume only after rail recovery and state resync | All ZCU-hosted D4 functions, `ECU-EN-PWR`, `ECU-EN-EFUSE` |
| Signed ZCU image rollback or A/B install failure | HSM signature check, anti-rollback counter and secure-boot failure flag | Revert to golden ZCU slot; hold comfort outputs in safe-off and preserve door-lock/crash-unlock state | `ECU-BD-BCM`, `ECU-BD-DCM-*`, `ECU-BD-PEPS`, `ECU-SY-OTA` |
| Cyber incident on PEPS or lock lighting commands | UWB range inconsistency, rolling-code replay alert, SecOC MAC failure, `ECU-SY-SEC` IDS event | Deny unlock/start, ignore unauthenticated lock/ADB commands, rotate HSM keys, log security DTC; physical key fallback retained | `ECU-BD-PEPS`, `ECU-BD-BCM`, `ECU-BD-LCM`, `ECU-NW-FW` |
| Diagnostics routing failure or UDSonLIN timeout | DoIP routing activation denial or LIN schedule starvation | Preserve local anti-pinch and lighting outputs; block calibration writes until authenticated route restored | `ECU-NW-DIAG`, `ECU-SY-DCM`, `ECU-BD-DCM-*` |

## 12. Use-case coverage matrix

| Use case | Lead canonical IDs | Supporting interfaces |
|---|---|---|
| Walk-away locking with ajar veto and mirror auto-fold | `ECU-BD-PEPS`, `ECU-BD-BCM`, `ECU-BD-DCM-FL/FR/RL/RR`, `ECU-BD-MIRROR` | `HPC-CENTRAL` access policy, `ECU-BD-HORN` chirp |
| One-touch window close with anti-pinch reversal and child lock | `ECU-BD-DCM-FL/FR/RL/RR`, `ECU-BD-DOOR` | `HPC-COCKPIT` switch/HMI status |
| Adaptive driving beam with glaring-vehicle shading | `ECU-BD-HLD-L/R`, `ECU-BD-LCM` | `HPC-ADAS` object feed via `ZCU-FL/FR` |
| Automatic wipers and automatic headlamps | `ECU-BD-RLS`, `ECU-BD-WIPER`, `ECU-BD-LCM` | `HPC-CENTRAL` ambient and power-mode service |
| Multi-zone climate and air-quality management | `ECU-BD-HVAC`, `ECU-BD-CLIM-Z`, `ECU-BD-AQ` | `HPC-COCKPIT` climate HMI, D6 thermal loops |
| Seat memory, massage, heating and easy-entry | `ECU-BD-SCM-D/P`, `ECU-BD-SEAT`, `ECU-BD-COL` | `ECU-BD-PEPS` key-linked profile |
| Power sunroof, sunshade and smart glass tinting | `ECU-BD-SRF`, `ECU-BD-SUNSH`, `ECU-BD-SG` | `ECU-BD-RLS` ambient light |
| Power tailgate with kick gesture and height memory | `ECU-BD-KICK`, `ECU-BD-PTG` | `ECU-BD-PEPS` authorisation |
| Welcome and farewell lighting choreography | `ECU-BD-IL`, `ECU-BD-AMB`, `ECU-BD-LCM` | `HPC-CENTRAL` power-mode event |
| Crash unlock and emergency lighting | `ECU-BD-BCM`, `ECU-BD-DCM-*`, `ECU-BD-IL`, `ECU-BD-LCM` | `ECU-CH-SRS` crash signal over CAN FD |
| Cold start, crank load shedding and low-voltage recovery | `ECU-BD-BCM`, `ECU-BD-PEPS`, `ECU-BD-LCM` | `ECU-EN-EFUSE`/`ECU-EN-PWR` shed order, `ECU-EN-IBS` state, peer ZCU state resync |
| Zone failover and adjacent-ZCU load takeover | `ECU-BD-BCM`, `ECU-BD-DCM-*`, `ECU-BD-HLD-L/R` | Adjacent ZCU heartbeat, `HPC-CENTRAL` policy rebind, crash-unlock path retention |
| Fail-silent and limp-home body state | `ECU-BD-BCM`, `ECU-BD-LCM`, `ECU-BD-DCM-*` | Motor cut-off, compliant low beam, mechanical key fallback, `DEGRADED_ZONE` telltale |
| OTA A/B rollback of ZCU body image | `ECU-BD-BCM`, `ECU-BD-PEPS`, `ECU-BD-DCM-*` | `ECU-SY-OTA`/`ECU-SY-UCM` signed slot rollback, golden boot, NVM lock-state retention |
| Cyber incident and relay-attack response | `ECU-BD-PEPS`, `ECU-BD-BCM`, `ECU-BD-HORN` | UWB distance-bound check, rolling-code and SecOC freshness, `ECU-SY-SEC` audit log |
| Diagnostics routing and UDSonLIN calibration | `ECU-BD-DCM-*`, `ECU-BD-RLS`, `ECU-BD-HLD-L/R` | `ECU-NW-DIAG`/`ECU-SY-DCM` DoIP allow-list, UDS `0x29`, NAD and LIN schedule tables |
| Thermal derate and energy arbitration | `ECU-BD-HLD-L/R`, `ECU-BD-SCM-D/P/R`, `ECU-BD-HVAC` | `ECU-EN-TSUP` thermal priority, eFuse trip curves, `ECU-EN-PWR` parked-current budget |

## 13. Open calibration items

1. Confirm ASIL assignments for window/sunroof/tailgate anti-pinch, ADB and horn acoustic alerts through OEM HARA and market regulatory analysis *(all illustrative here)*.
2. Calibrate anti-pinch force/current thresholds, reversal travel and debounce against FMVSS No. 118 and UN R21 test procedures.
3. Confirm per-zone and total parked-current allocation, wake-source matrix and sleep-delay timing *(assumption: 2–5 s)*.
4. Verify LIN schedule tables, NAD assignments, UDSonLIN timing and private LIN sub-bus node counts per door variant.
5. Confirm eFuse trip curves, wire gauge, inrush limits and motor-start stagger policy for simultaneous window/seat/tailgate operation.
6. Confirm UWB/BLE localisation zones, rolling-code key lifecycle, SecOC keys and diagnostic security levels with the security TARA.
7. Assign production DTC numbers, DIDs, RIDs and EOL routine IDs; confirm data retention for quiescent-current and nuisance-reversal diagnostics.

## 14. Cross-domain interface handoffs and lifecycle contracts

All currents, powers, delays and budgets in this section are *(illustrative)* or *(assumption)* pending OEM electrical validation, regulatory testing and TARA/HARA review. D4 closes the loop between cabin requests, four ZCUs, central/cockpit HPCs and the D8 lifecycle services.

| Handoff class | Source → target | Interface and payload | Protection / safe default | Calibration backlog link |
|---|---|---|---|---|
| Signal: HPC comfort and access policy | `HPC-CENTRAL` / `HPC-COCKPIT` → `ZCU-FL/FR/RL/RR` | 1000BASE-T1 TSN with SOME/IP + SOME/IP-SD comfort, power-mode, welcome/farewell and climate requests | MACsec + sequence counter; timeout → hold last safe local state, no actuator runaway | Items 1, 4 |
| Signal: ADB and crash-unlock cross-domain feed | `HPC-ADAS` → `ZCU-FL/FR` (`ECU-BD-HLD-L/R`); `ECU-CH-SRS` → `ZCU-*` | E2E Profile 2 ADB shading at 20 ms cycle *(illustrative)*; crash signal over CAN FD | ADB timeout → compliant low beam; crash unlock bypasses comfort authentication | Items 1, 2, 4 |
| Zonal I/O and LIN master | `ZCU-*` → `ECU-BD-DCM-*`, `ECU-BD-RLS`, `ECU-BD-SUNSH`, `ECU-BD-KICK`, `ECU-BD-AMB` | LIN 2.2A scheduled frames, UDSonLIN `0x3C`/`0x3D` with NAD, local CAN FD high-side drivers | Checksum + payload counter, local anti-pinch reversal and stall cut-off without HPC | Items 2, 4, 5 |
| LV power and sleeping/wake | `ECU-EN-EFUSE`/`ECU-EN-PWR`/`ECU-EN-IBS` → D4 loads via four `ZCU-*` | `PWR-ZCU-*` switched eFuse groups, KL30 wake, PEPS LF/UWB and kick-sensor wake sources | Crank/low-voltage → shed comfort seats, blower and ambient first; retain exterior lighting, lock state and emergency unlock | Items 3, 5 |
| Thermal derate | `ECU-EN-TSUP` / ZCU thermal monitors → `ECU-BD-HLD-L/R`, `ECU-BD-SCM-*`, `ECU-BD-HVAC` | LED matrix segment derate, seat-heater duty cycle, blower current limit | Over-temperature → low beam and heater cutback, DTC snapshot | Item 5 |
| OTA, diagnostics and security | `ECU-SY-OTA`/`ECU-SY-UCM`/`ECU-SY-DCM`/`ECU-SY-SEC`/`ECU-SY-HSM` → ZCU-hosted D4 IDs | Signed A/B ZCU image, UDS `0x22`/`0x2E`/`0x31`/`0x19` over DoIP and UDSonLIN, SecOC/MACsec keys, UWB rolling-code lifecycle | Write protection via UDS `0x29`; rollback keeps lock/crash-unlock state; relay-attack denial with mechanical key fallback | Items 6, 7 |

**Lifecycle use-case contract.** Cold start and crank dips shed high-current comfort loads while keeping PEPS wake, lock state and compliant exterior lighting alive; low-voltage recovery resyncs ZCU/LIN node state before re-enabling motors. Zone failover in `DEGRADED_ZONE` lets an adjacent ZCU take configurable non-safety loads while preserving crash unlock. Fail-silent/limp-home cuts pinching motors and falls back to low beam, OTA rollback restores a signed ZCU image, cyber incidents deny unauthenticated access commands, diagnostics routing is bounded by DoIP allow-lists and NAD-based UDSonLIN, and thermal/energy arbitration enforces the parked-current rule (item 3).

## Reality Cross-Check

- The 29 D4 canonical entries represent a derived engineering superset from `USER-21..30`, `WEB-A17`, `WEB-B` body modules and derived body extras in [user-ecu-derivation-trace.md](../user-ecu-derivation-trace.md); a specific vehicle variant implements a subset (for example rear doors without mirrors or rear seats without massage).
- `ECU-BD-DOOR` is the aggregate catalogue entry for `USER-29`; production BOMs resolve it into `ECU-BD-DCM-FL/FR/RL/RR` with shared software components, consistent with the `ecus/door-module/` package alignment (`REQ-BODY-DOOR-014` walk-away locking, `DDM_LockCmd`/`DDM_DoorStatus`, UDSonLIN).
- Physical LIN/CAN FD termination stays in the ZCU; D4 functions are software partitions and local I/O groups rather than 29 separate metal ECUs in most SDV variants.
- All numeric currents, powers, timings, debounce values, NADs and DTC codes are *(illustrative)* or *(assumption)* until OEM calibration, regulatory testing and bench electrical validation.

## References

- LIN 2.2A Specification Package and ISO 17987 series (LIN protocol, 20 kbit/s maximum, 19.2 kbit/s typical, 8-byte frames, wake-up pulse); ISO 11898-1/-2 (CAN FD); IEEE 802.3bp (1000BASE-T1); IEEE 802.1AS/802.1Qbv/802.1Qci/802.1CB — accessed 2026-12-26.
- ISO 14229-1 and ISO 14229-7 (UDS and UDSonLIN), ISO 13400 (DoIP), ISO 16750-2 (electrical loads), ISO 26262:2018, ISO/SAE 21434:2021, ISO 15118 / ISO 18013 family where relevant to access credentials, AUTOSAR Classic Platform and E2E Protocol specifications — accessed 2026-12-26.
- UN R21, UN R48, UN R155, UN R156, FMVSS No. 118, Regulation (EU) 2019/2144 — accessed 2026-12-26.
- Public silicon documentation: NXP S32K3 family, Infineon AURIX/Traveo body MCUs, Renesas R-Car/RH850, Melexis/NXP LIN transceivers and LED driver public datasheets — accessed 2026-12-26.
- Repository baseline: [book/01c-sdv-zonal-architecture/README.md](../README.md), [sdv-architecture-overview.md](../sdv-architecture-overview.md), [ecu-master-catalogue.md](../ecu-master-catalogue.md), [user-ecu-derivation-trace.md](../user-ecu-derivation-trace.md), [protocol-and-stack-matrix.md](../protocol-and-stack-matrix.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) — accessed 2026-12-26.
