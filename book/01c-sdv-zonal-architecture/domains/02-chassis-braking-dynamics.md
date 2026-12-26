# D2 — Chassis, Braking & Dynamics Domain Engineering Detail

**Level:** DOM / SYS.1 / SYS.2 / HWE / SWE.1–SWE.4  
**Parent:** [book/01c-sdv-zonal-architecture/README.md](../README.md)  
**Baseline:** [SDV architecture overview](../sdv-architecture-overview.md) · [Canonical ECU master catalogue](../ecu-master-catalogue.md) · [User ECU derivation trace](../user-ecu-derivation-trace.md) · [SoC and compute platforms](../soc-and-compute-platforms.md) · [Protocol and stack matrix](../protocol-and-stack-matrix.md) · [Zonal allocation matrix](../zonal-allocation-matrix.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [Domain vs zonal](../../01-vehicle-ee-architecture/domain-vs-zonal.md) · [D1 powertrain domain](./01-powertrain-propulsion.md)

**Scope:** ALL 22 canonical `ECU-CH-*` IDs from the [master catalogue](../ecu-master-catalogue.md) §3. Every numeric threshold, ASIL, FTTI, latency, power, current, bus-load and memory value in this page is *(illustrative)* or *(assumption)* unless traced to a cited standard or public datasheet; inline markers show the status pending OEM HARA, vehicle dynamics calibration and bench verification.

---

## 1. Domain thesis and safety topology

Chassis is the **safety island** of the SDV zonal architecture. Braking, steering, restraint and vehicle-dynamics stabilisation have the shortest FTTI in the vehicle (10–20 ms for ABS/ESC/BbW/EPS *(illustrative)*), so they stay on physically separate ASIL-D edge electronics with independent 12 V feeds, independent clocks and hard-wired sensor/actuator paths. Four-zone consolidation is applied selectively: suspension damping, ride-height, roll stabilisation, camber/toe, TPMS and EPB actuator I/O are hosted on the nearby ZCU, while the **pyrotechnic and braking safety channels** keep hardware-isolated partitions even when physically packaged inside a ZCU (`ECU-CH-EPB` on `ZCU-RL`, `ECU-CH-PED-PROT` on `ZCU-FL`). `ECU-CH-CA` is split (`SHARED`): high-level collision prediction and Minimal Risk Manoeuvre (MRM) planning run in `HPC-ADAS`, while final brake/steer actuation executes in the safety island via `ECU-CH-VDC`, `ECU-CH-BBW`, `ECU-CH-BBW-RED` and `ECU-CH-EPS`.

Production consolidation variants are explicit: `ECU-CH-ABS`, `ECU-CH-ESC` and `ECU-CH-TCS` can be consolidated into `ECU-CH-EBCM` (brake control module), and `ECU-CH-HSA` is commonly a software function inside `EBCM`/`ESC` rather than separate hardware. The 22 canonical IDs preserve the functional decomposition of [USER-11..20](../user-ecu-derivation-trace.md) plus web-inventory and derived redundancy channels so that an OEM can select either discrete or merged packaging without losing traceability.

| Variant | Chassis packaging choice | Safety argument |
|---|---|---|
| ICE / HEV | `EBCM` merge of ABS+ESC+TCS+HSA; hydraulic modulator with vacuum/electro-hydraulic boost; `EPS` hydraulic-electric or EPAS | Brake pedal to hydraulic modulator is deterministic; regen blend limited by `HCU` |
| BEV | BbW primary `ECU-CH-BBW` + independent `ECU-CH-BBW-RED`, pedal simulator `ECU-CH-PED`, `EAXLE`/`MCU` regen blend | Fail-operational deceleration requires independent supply and second brake actuator path |
| SDV / ADS-capable | Above plus `ECU-CH-CA` on `HPC-ADAS` with direct ASIL-D channel to `EPS`/`BBW`, `VDC` yaw authority over `AWD`/`EAXLE` | Redundant actuation for MRM; ISO 21448 SOTIF considerations for sensing and planning limits |

---

## 2. Per-ECU derivation and allocation table (all 22 D2 canonical IDs)

Host, SoC class and ASIL entries align with the [master catalogue](../ecu-master-catalogue.md) §3; all ASIL values are *(illustrative)* pending OEM HARA.

| ID | Role | Physical host | SoC class | Components | Bus / stack | Safety | Placement rationale |
|---|---|---|---|---|---|---|---|
| `ECU-CH-ABS` | Anti-lock braking: wheel slip regulation | `SAFETY-ISLAND` | AURIX TC3x | 4 wheel-speed inductive/Hall I/F, hydraulic modulator valve drivers (inlet/outlet), pump motor drive, pressure sensors, lockstep monitor | CAN FD, wheel-speed I/F, E2E | ASIL-D *(illustrative)* | G1: slip closed loop below 10 ms *(illustrative)*; cannot rely on ZCU or Ethernet |
| `ECU-CH-ESC` | Electronic stability control: yaw/lateral intervention | `SAFETY-ISLAND` | AURIX TC4x | IMU (yaw rate, lateral/longitudinal accel), steering-angle sensor I/F, 4-channel brake pressure modulation, brake torque estimator, HSM | CAN FD, E2E Profile 4 | ASIL-D *(illustrative)* | G1: stability torque truncation of `ECU-PT-VCU` must be deterministic and ASIL-D |
| `ECU-CH-TCS` | Traction control: drive-wheel slip regulation | `SAFETY-ISLAND` | AURIX TC3x | Wheel-speed comparison, engine/inverter torque reduction output, brake differential apply, slip target model | CAN FD | ASIL-D *(illustrative)* | G1: slip control interacts with powertrain torque at sub-20 ms *(illustrative)*; logically fused with `ESC`/`EBCM` in production |
| `ECU-CH-SRS` | Airbag control module / ACM / SRS | `SAFETY-ISLAND` | AURIX TC3x | Front/side/rear crash accelerometers, PSI5 peripheral sensor bus, seat-belt tensioner and airbag squib drivers, dual firing capacitors, safing sensor, crash algorithm | CAN FD, PSI5 | ASIL-D *(illustrative)* | G1: irreversible pyrotechnic deployment requires independent safing and isolated power |
| `ECU-CH-BBW` | Brake-by-Wire primary actuator control | `SAFETY-ISLAND` | AURIX TC4x dual-core lockstep | Pedal simulator interface, electromechanical caliper/block actuator drives, pressure/force/current feedback, redundant supply rails, hardware E2E checker | CAN FD + redundant Ethernet 100/1000BASE-T1 | ASIL-D *(illustrative)* | G1: decoupled pedal-to-brake actuation must meet fail-operational FTTI without HPC dependency |
| `ECU-CH-ASUS` | Adaptive suspension / ride actuation | `ZCU-RL/RR` | S32K3 | Air-spring valves, compressor/vent controls, height sensors, corner damping valves, CAN FD/LIN transceivers | CAN FD, LIN | ASIL-B *(illustrative)* | G2: rear-corner pneumatic and valve I/O aggregates in `ZCU-RL/RR`; comfort-dominant dynamics |
| `ECU-CH-EPS` | Electric power steering | `SAFETY-ISLAND` | AURIX TC4x | Torque/angle sensors (dual), BLDC/PMSM assist motor and 3-phase inverter, resolver, rack-position sensor, watchdog, direct ADAS command port | CAN FD, direct ADAS safety channel | ASIL-D *(illustrative)* | G1/G4: steering assist and ADAS lateral override require deterministic local loop and direct safety channel |
| `ECU-CH-CA` | Collision avoidance planning / supervision | `HPC-ADAS` | ADAS SoC + safety island | Prediction/fusion consumer, MRM trajectory selector, brake/steer request generator, safety-island supervisor, DDS/SOME/IP stack | DDS / SOME/IP, CAN FD | ASIL-D *(illustrative)* | G3/G4: cross-sensor prediction belongs in `HPC-ADAS`, actuation and final safety gate in D2 island |
| `ECU-CH-HSA` | Hill start assist | `EDGE-LOCAL` (merged in `ESC`/`EBCM`) | AURIX TC3x | Longitudinal accel / grade estimator, brake hold timer, clutch/release interlock, wheel-speed standstill detector | CAN FD | ASIL-D *(illustrative)* | G1: roll-back prevention couples brake hold and drive torque at launch; typically software on `ESC`/`EBCM` |
| `ECU-CH-EPB` | Electronic parking brake | `ZCU-RL` (safety partition / local safety MCU) | S32K3 | Two rear caliper motor H-bridges, cable/force or clamp-load sensors, clutch/pedal release interlock, independent 12 V hold | CAN FD, LIN | ASIL-D *(illustrative)* | G2/G4: rear-axle I/O on `ZCU-RL` with hardware-isolated ASIL-D partition; parking hold survives loss of front ZCU/HPC |
| `ECU-CH-RWS` | Rear-wheel steering control | `EDGE-LOCAL` | AURIX TC3x | Rear steering actuator motor/inverter, rack angle sensor (dual), end-stop protection, speed-dependent angle limiter | CAN FD | ASIL-D *(illustrative)* | G1: stability-critical rear angle authority requires local closed loop and plausibility against `VDC` |
| `ECU-CH-ARS` | Active roll stabilisation | `ZCU-RR` | S32K3 | Anti-roll bar actuator / hydraulic rotary vane, pressure and angle sensors, roll-rate feed from `VDC` | CAN FD | ASIL-B *(illustrative)* | G2: rear-axle actuator I/O on `ZCU-RR`; torque request bounded by `VDC` stability envelope |
| `ECU-CH-TPMS` | Tire pressure monitoring | `ZCU-RR` | S32K3 + RF | 433 MHz RF receiver *(illustrative)*, 4 wheel transmitter modules with pressure/temp sensors, LF wake coils, low-battery supervision | LIN / RF 433 MHz *(illustrative)* | ASIL-B *(illustrative)* | G2: RF receiver and wheel-ID registry hosted on `ZCU-RR`; pressure warning feeds `ESC`/`VDC` |
| `ECU-CH-VDC` | Vehicle dynamics control | `SAFETY-ISLAND` | AURIX TC4x | Sensor fusion of yaw/accel/steering/wheel speed, desired-yaw model, stability coordinator for brake/steer/drivetrain, E2E gateway to `HPC-ADAS` | CAN FD, Ethernet | ASIL-D *(illustrative)* | G1/G4: system-level yaw authority over `ESC`, `EPS`, `RWS`, `AWD`, `EAXLE` must stay deterministic |
| `ECU-CH-SCM` | Suspension control module (ride-height variant) | `ZCU-RL` | S32K3 | Air suspension supply unit, valve block, height calibration, load/level model, diagnostic pressure sensors | CAN FD / LIN | ASIL-B *(illustrative)* | G2: rear-left air-supply and valve I/O near tank/compressor; `ASUS` split by function |
| `ECU-CH-EBCM` | Brake control module (ABS+ESC merge, `WEB-A4`) | `SAFETY-ISLAND` | AURIX TC4x | Integrated ABS/ESC/TCS/HSA hydraulic modulator, pedal travel/pressure sensors, pump and isolation valves, unified dynamics SWCs | CAN FD | ASIL-D *(illustrative)* | G1/G5: production consolidation of three legacy ECUs with certified brake algorithm reuse |
| `ECU-CH-PED` | Pedal simulator / pedal feel (`DERIVED`) | `SAFETY-ISLAND` | AURIX TC3x | Dual-redundant travel/force sensors, force-feedback motor/spring emulator, electronic pedal plausibility, fail-silent cut-off | CAN FD, redundant pedal sensors | ASIL-D *(illustrative)* | G1/G4: for BbW, pedal-to-demand conversion is the primary ASIL-D sensor interface with independent supply |
| `ECU-CH-BBW-RED` | Brake-by-Wire redundancy / backup (`DERIVED`) | `SAFETY-ISLAND` | AURIX TC3x (independent supply) | Independent caliper/clamp actuator drive path, direct battery feed and separate 12 V rail, independent CAN FD channel, minimal brake demand interpreter | CAN FD, direct battery feed | ASIL-D *(illustrative)* | G1/G4: fail-operational braking when primary `BBW` loses power, compute or communication |
| `ECU-CH-CAMB` | Active camber / toe actuator (`DERIVED`) | `ZCU-RR` | S32K3 | Rear upright camber/toe electromechanical actuators, dual angle sensors, thermal and end-stop guard | CAN FD / LIN | ASIL-B *(illustrative)* | G2: rear-corner kinematic I/O on `ZCU-RR`; authority bounded by `VDC` stability envelope |
| `ECU-CH-CDC` | Continuous damping control (`DERIVED`) | `ZCU-RL` | S32K3 | 4-corner proportional damping valves, piston-velocity / body-accel inputs, skyhook/groundhook controller, current drivers | LIN / CAN FD | ASIL-B *(illustrative)* | G2: fast valve I/O aggregated in `ZCU-RL`; wheel/floor inputs distributed over LIN/CAN FD |
| `ECU-CH-CRASH` | Crash / restraint sensor interface (`DERIVED`) | `SAFETY-ISLAND` | AURIX TC3x | PSI5 satellite accelerometers (front/side/rear), pressure-based pedestrian/occupant sensors, crash classification preprocessing | PSI5, CAN FD | ASIL-D *(illustrative)* | G1: distributed crash sensing needs deterministic PSI5 timing and separation from body ZCU traffic |
| `ECU-CH-PED-PROT` | Pedestrian protection / active hood & AVAS (`WEB-B`) | `ZCU-FL` | S32K3 | Hood-lift pyrotechnic or spring actuator, bonnet hinge sensors, pedestrian impact sensing input, AVAS acoustic driver and speaker | CAN FD, pyro / acoustic driver | ASIL-D for pyro *(illustrative)*; AVAS QM/ASIL-A *(illustrative)* | G2 with hardware safety partition: front impact I/O terminates at `ZCU-FL`, pyro firing gated by independent safing and crash/impact plausibility |

**Isolation note.** Two D2 IDs with ASIL-D safety relevance are hosted in ZCUs (`ECU-CH-EPB` on `ZCU-RL`, `ECU-CH-PED-PROT` on `ZCU-FL`). Per [domain-vs-zonal](../../01-vehicle-ee-architecture/domain-vs-zonal.md) §5.4, attaching a high-ASIL function to a ZCU forces either developing the shared device to the highest ASIL or providing an ASIL-rated freedom-from-interference boundary; the recommendation is a separate lockstep safety MCU or hardware fire-walled partition inside the ZCU with independent power and eFuse feed, not a QM-only software task on the ZCU application CPU.

---

## 3. Domain architecture

```mermaid
flowchart TD
  subgraph SENS["Chassis and crash sensing"]
    WSS["Four wheel-speed sensors and tire pressure transmitters"]
    IMU["IMU yaw rate acceleration and steering angle"]
    PEDAL["Dual pedal travel and force sensors"]
    CRASH["PSI5 satellite crash sensors and hood impact"]
  end
  subgraph ISLAND["Deterministic ASIL-D safety island"]
    PEDS["ECU-CH-PED pedal simulator"]
    ABS["ECU-CH-ABS / TCS wheel slip"]
    ESC["ECU-CH-ESC / EBCM stability and HSA"]
    VDC["ECU-CH-VDC dynamics coordinator"]
    BBW["ECU-CH-BBW primary brake-by-wire"]
    BBR["ECU-CH-BBW-RED independent backup"]
    EPS["ECU-CH-EPS steering assist"]
    RWS["ECU-CH-RWS rear steering"]
    SRS["ECU-CH-SRS / CRASH restraint"]
    EPB["ECU-CH-EPB parking brake"]
  end
  subgraph HPC["ADAS compute tier"]
    CA["ECU-CH-CA prediction and MRM on HPC-ADAS"]
  end
  subgraph ZONES["Zonal chassis I/O"]
    ZFL["ZCU-FL: PED-PROT pyro and AVAS"]
    ZRL["ZCU-RL: EPB ASUS SCM CDC"]
    ZRR["ZCU-RR: ARS TPMS CAMB"]
  end
  subgraph PT["Powertrain linkage"]
    VCU["ECU-PT-VCU and EAXLE regen path"]
  end
  subgraph ACT["Actuators"]
    HYD["Hydraulic modulator and calipers"]
    EMC["Electromechanical brakes and rear EPB"]
    STR["Steering rack rear steering and camber actuators"]
    SUSP["Air springs damping valves and anti-roll bar"]
    PYRO["Airbags tensioners active hood and AVAS"]
  end
  WSS --> ABS
  WSS --> ESC
  WSS --> VDC
  IMU --> ESC
  IMU --> VDC
  PEDAL --> PEDS
  CRASH --> SRS
  CRASH --> ZFL
  PEDS -- "CAN FD dual channel E2E" --> BBW
  PEDS -- "CAN FD dual channel E2E" --> ESC
  CA -- "Direct ASIL-D request" --> VDC
  CA -- "Direct ASIL-D request" --> BBW
  CA -- "Direct ASIL-D request" --> EPS
  VDC -- "Stability and yaw constraints" --> ESC
  VDC -- "Steering angle limit" --> EPS
  VDC -- "Rear angle and camber limit" --> RWS
  VDC -- "Torque truncation" --> VCU
  ESC -- "Hydraulic pressure command" --> HYD
  ABS -- "Slip valve command" --> HYD
  BBW -- "Primary clamp force command" --> EMC
  BBR -- "Backup clamp command independent bus" --> EMC
  EPS --> STR
  RWS --> STR
  SRS --> PYRO
  ZFL -- "Gated pyro and acoustic drive" --> PYRO
  ZRL -- "LIN / CAN FD local I/O" --> EMC
  ZRL -- "Valve and damping I/O" --> SUSP
  ZRR -- "Valve actuator and RF I/O" --> SUSP
  EPB --> EMC
  VCU -- "Regen torque availability" --> ESC
```

---

## 4. Component and BOM inventory

Quantities and ratings are *(illustrative)* for one vehicle derivative; safety-rated parts require ISO 26262 capability evidence and part-specific diagnostic coverage.

| Subsystem | Component classes | Quantity *(illustrative)* | Key ratings / constraints *(illustrative)* | Owning IDs |
|---|---|---|---|---|
| Safety MCUs | TriCore-class ASIL-D MCU, dual-core lockstep, HSM, window watchdog, independent clock | 8–10 units | -40...125 C junction class; independent 12 V rail and reset supervisor | `ABS`, `ESC`, `TCS`, `SRS`, `BBW`, `BBW-RED`, `EPS`, `HSA`, `VDC`, `EBCM`, `PED`, `CRASH` |
| Chassis sensors | Wheel-speed active Hall/inductive, IMU 6-DoF, steering-angle/torque dual, brake pressure, ride-height, air-spring pressure | 4 WSS + 1 IMU + 4 pressure + 4 height | Redundant sensing for ASIL-D paths; SENT/PSI5 or analog ratiometric | `ABS`, `ESC`, `VDC`, `EPS`, `ASUS`, `SCM` |
| Braking hydraulics / BbW | Hydraulic modulator block, inlet/outlet valves, return pump, accumulator, electromechanical calipers, pedal simulator | 1 modulator or 4 EMC calipers + 1 pedal unit | Pressure class and clamp force sized by vehicle mass and deceleration target *(assumption)* | `ABS`, `ESC`, `TCS`, `EBCM`, `HSA`, `BBW`, `BBW-RED`, `PED`, `EPB` |
| Restraint pyrotechnics | Airbag and seat-belt pretensioner squibs, firing capacitors, safing sensor, PSI5 satellites | 6–12 squib channels *(illustrative)* | Dual-channel firing with independent safing logic; pyro handling qualification | `SRS`, `CRASH`, `PED-PROT` |
| Steering and kinematics | EPAS assist motor/inverter, torque/angle sensors, RWS actuator, camber/toe actuators | 1 EPAS + 1 RWS + 2 camber *(illustrative)* | Dual angle channels, end-stop current cut-off, thermal derate | `EPS`, `RWS`, `CAMB` |
| Suspension and roll | Air springs, compressor/valve block, CDC proportional valves, ARS actuator, height sensors | 4 corners + 1 supply unit | Valve current control with short/open diagnostics | `ASUS`, `SCM`, `CDC`, `ARS` |
| Tire and acoustic | 433 MHz RF receiver, 4 wheel transmitters, LF wake coils, AVAS speaker/amplifier *(illustrative)* | 1 receiver + 4 sensors | Battery life and RF regulatory compliance | `TPMS`, `PED-PROT` |
| Networking | CAN FD transceivers, redundant 100/1000BASE-T1 PHY, PSI5 transceivers, LIN, TSN switch port | Per ECU and ZCU | Latency class for ASIL-D channels; MACsec/SecOC boundary | All D2 IDs |

---

## 5. Protocol and stack matrix

| Interface | Physical / standard | Representative signals *(illustrative)* | Cycle / latency *(illustrative)* | Protection |
|---|---|---|---|---|
| Chassis CAN FD (CH-CAN) | ISO 11898-1, 500 kbit/s arbitration / 2 Mbit/s data *(illustrative)* | `CH_WSS_Speed[1..4]`, `CH_ESC_YawRate`, `CH_VDC_TorqueLimit`, `CH_PED_Demand`, `CH_BBW_ClampActual`, `CH_EPB_State` | 2–5 ms for brake/steer, 10–20 ms for suspension *(illustrative)* | E2E Profile 4 CRC/counter, timeout supervision, SecOC at gateway |
| Redundant BbW channel | 100/1000BASE-T1 redundant path + independent CAN FD for `BBW-RED` | `BBW_ClampCmd_A`, `BBW_ClampCmd_B`, `BBW_FaultFlags` | < 10 ms *(illustrative)*, independent power/clock | Dual E2E, hardware comparator, frame replication/elimination (802.1CB) where Ethernet used |
| Direct ADAS safety channel | Point-to-point CAN FD or dedicated Ethernet VLAN from `HPC-ADAS` safety island | `CA_AEB_DecelReq`, `CA_MRM_SteerReq`, `CA_InterventionActive` | < 20 ms *(illustrative)* | E2E Profile 4 + command plausibility in `VDC`/`BBW` |
| PSI5 sensor bus | PSI5 (peripheral sensor interface) 125 kbit/s / 189 kbit/s *(illustrative)* | Crash acceleration satellites, occupant/pressure sensors | 1–2 ms frame *(illustrative)* | CRC, sensor ID, plausibility against internal accelerometer |
| LIN / RF local buses | LIN 2.2A (ISO 17987), 433 MHz RF *(illustrative)* | CDC valve commands, height sensor values, TPMS pressure/temp/wheel ID | 20–100 ms *(illustrative)* | LIN checksum/counter, RF rolling ID and authentication |
| Service layer | SOME/IP + SOME/IP-SD (status/health), DDS (ADS planning-side traffic) | `CH.VehicleDynamicsState`, `CH.BrakeCapability`, `CA.CollisionRisk` | 10–50 ms *(illustrative)* | VLAN isolation, MACsec on backbone, safety payloads duplicated over CH-CAN |
| Diagnostics | UDS ISO 14229-1 over DoIP / CAN FD; OBD where applicable | `0x10`, `0x19`, `0x22`, `0x27`, `0x29`, `0x31` (valve/actuator tests) | Workshop timing *(illustrative)* | SecurityAccess `0x27`, Authentication `0x29`, audit events, HV/LV interlock for pyro tests |

---

## 6. Braking demand and stability control logic

All braking requests — driver pedal via `ECU-CH-PED`, regenerative braking via `ECU-PT-VCU`, AEB/MRM via `ECU-CH-CA`, and stability intervention via `ECU-CH-VDC`/`ESC` — are arbitrated with fixed priority: **safety/collision and stability truncation > driver pedal > regen**. The flowchart shows plausibility gates, regen-to-friction blending, BbW primary/backup switchover and the final safe state.

```mermaid
flowchart TD
  START["Acquire pedal dual sensors WSS IMU and steering angle"] --> PL["Pedal and sensor plausibility OK"]
  PL -- "No" --> PEDSAFE["Inhibit BbW driver demand and report pedal DTC"]
  PL -- "Yes" --> PRIO["Arbitrate CA MRM VDC ESC and driver demand"]
  PRIO --> REGEN["Compute regen share from BMS charge limit and ESC margin"]
  REGEN --> REGOK["Regen path healthy and battery accepts charge"]
  REGOK -- "Yes" --> BLEND["Blend friction clamp force with regen torque"]
  REGOK -- "No" --> FULLF["Assign full deceleration to friction path"]
  BLEND --> BBWCHK["Primary BBW actuator force and E2E healthy"]
  FULLF --> BBWCHK
  BBWCHK -- "Yes" --> SLIP["ABS TCS slip regulator and ESC yaw check"]
  BBWCHK -- "No" --> RED["Switch to ECU-CH-BBW-RED independent supply and bus"]
  RED --> REDCHK["Backup clamp force reaches demand"]
  REDCHK -- "No" --> STOP["Minimal Risk Manoeuvre then safe stop with EPB"]
  SLIP --> ABSACT["Modulate hydraulic or electromechanical brake pressure"]
  ABSACT --> FB["Verify wheel deceleration yaw and stopping distance trend"]
  FB -- "Instability detected" --> PRIO
  FB -- "Nominal" --> START
  PEDSAFE --> STOP
```

Concrete logic conditions *(illustrative)*: pedal channel divergence > 5 percent full scale for > 20 ms inhibits electronic brake demand; wheel-speed sensor dropout or implausible wheel-speed difference > 15 percent for > 40 ms disables ABS for that wheel and reports DTC; `BBW` primary actuator force deviation > 10 percent of command for > 30 ms triggers switchover to `BBW-RED` with independent power; missing `CA` heartbeat for > 100 ms cancels ADAS intervention without affecting driver braking; SRS firing requires crash algorithm confirmation AND safing sensor AND pyro capacitor charge verification within a calibrated window.

---

## 7. Interaction sequence: AEB intervention with primary brake fault

```mermaid
sequenceDiagram
  participant SENS as ADAS sensors and HPC-ADAS
  participant CA as ECU-CH-CA
  participant VDC as ECU-CH-VDC
  participant ESC as ECU-CH-ESC
  participant PED as ECU-CH-PED
  participant BBW as ECU-CH-BBW
  participant RED as ECU-CH-BBW-RED
  participant EPS as ECU-CH-EPS
  participant VCU as ECU-PT-VCU
  SENS->>CA: Obstacle track and time-to-collision estimate
  CA->>VDC: CAN FD AEB deceleration and path request E2E
  VDC->>ESC: Validate yaw stability and wheel adhesion envelope
  VDC->>VCU: Truncate drive torque and request regen release
  PED->>BBW: Dual pedal demand channels with E2E
  VDC->>BBW: Final friction deceleration command
  VDC->>EPS: Lateral avoidance assist torque limit
  BBW-->>VDC: Clamp force actual and actuator health
  Note over BBW,RED: Inject primary BBW supply loss
  BBW-->>VDC: Loss of supply and communication fail-silent
  VDC->>RED: Independent backup deceleration request
  RED-->>VDC: Backup clamp force actual on independent channel
  ESC-->>VDC: ABS and yaw stabilization status
  VDC-->>CA: Intervention active and achieved deceleration
  CA->>SENS: Update MRM state and driver warning request
```

The sequence demonstrates that `HPC-ADAS` never commands calipers directly without `VDC`/`ESC` plausibility, and that the redundant brake path uses an independent supply and communication channel so a common-cause ZCU or backbone fault cannot remove all deceleration.

---

## 8. Operating modes and conditions

| Mode | Entry conditions | Active D2 functions | Exit / fallback |
|---|---|---|---|
| `OFF` | IG_OFF, park brake applied, quiescent timer elapsed | `SRS` crash monitoring, `EPB` hold, `TPMS` low-duty wake *(assumption)* | Wake on CAN FD / IG_ON / crash event |
| `LV_INIT` | 12 V wake, IG_ON | Secure boot, PSI5 satellite enumeration, sensor offset learn, E2E counter sync | Self-test failure → `DEGRADED` or `SERVICE` |
| `ARMED` | All ASIL-D channels healthy, EPB released by driver | Full brake, steering, suspension, VDC, SRS armed; `CA` intervention enabled if ADS active | Driver request → `NORMAL_BRAKE` |
| `NORMAL_BRAKE` | Pedal demand > 0 or AEB/MRM active, no slip/stability event | `PED` → `BBW`/`EBCM`, regen blend with `VCU`, `EPS` assist | Slip or yaw deviation → `ABS_ACTIVE`/`ESC_ACTIVE` |
| `ABS_ACTIVE` | Wheel slip above threshold on one or more wheels *(illustrative)* | `ABS`/`EBCM` pressure modulation, pump and valve control | Slip cleared → `ARMED` |
| `ESC_ACTIVE` | Yaw rate vs desired-yaw model deviation or oversteer/understeer *(illustrative)* | Differential braking, `EPS` counter-steer assist, drivetrain torque truncation via `VDC` | Yaw converged → `ARMED` |
| `BBW_DEGRADED` | Primary `BBW` channel fault with backup available | `BBW-RED` assumes deceleration, reduced regenerated blend, driver warning | Backup fault → `MRM` |
| `MRM` | Fail-operational ADS event or dual brake-channel degradation | Controlled deceleration to standstill, lane/steering hold by `EPS`, `EPB` apply at stop | Standstill → `SAFE_STOP` |
| `SAFE_STOP` | Vehicle stationary, hazard latched, EPB applied | Brakes held, drive torque inhibited, diagnostic freeze frames | Hazard cleared and service reset → `ARMED` |
| `CRASH_RESTRAINT` | Crash algorithm + safing sensor confirmation | `SRS` squib firing, belt tensioners, post-crash brake hold and hazard call | Post-crash inspection → `SERVICE` |
| `SERVICE` | Workshop diagnostic session, HV/LV interlocks, pyro safing disengaged | UDS actuator tests, sensor calibration, DTC clear | Exit session → `LV_INIT` |

```mermaid
stateDiagram-v2
  [*] --> OFF
  OFF --> LV_INIT: IG_ON or crash wake
  LV_INIT --> ARMED: All ASIL-D channels healthy
  LV_INIT --> DEGRADED: Sensor or channel self-test failure
  ARMED --> NORMAL_BRAKE: Pedal or CA demand
  NORMAL_BRAKE --> ABS_ACTIVE: Wheel slip above limit
  NORMAL_BRAKE --> ESC_ACTIVE: Yaw deviation above limit
  ABS_ACTIVE --> ARMED: Slip cleared
  ESC_ACTIVE --> ARMED: Yaw converged
  ARMED --> BBW_DEGRADED: Primary BBW fault
  BBW_DEGRADED --> MRM: Backup brake fault or ADS fail-operational event
  NORMAL_BRAKE --> MRM: Unrecoverable instability
  MRM --> SAFE_STOP: Standstill and EPB applied
  ARMED --> CRASH_RESTRAINT: Crash confirmed with safing
  CRASH_RESTRAINT --> SERVICE: Post-crash inspection lockout
  DEGRADED --> SERVICE: Fault confirmed
  SAFE_STOP --> SERVICE: Diagnostic reset and repair
  SERVICE --> LV_INIT: Service complete
  ARMED --> OFF: IG_OFF and quiescent timer
```

---

## 9. Power and thermal budgets

Figures are *(illustrative)* engineering placeholders to be replaced by supplier measurements and worst-case ambient thermal validation.

| ECU group | Typical steady 12 V power *(illustrative)* | Peak 12 V power *(illustrative)* | Quiescent 12 V current *(illustrative)* | Cooling / packaging | Thermal constraint *(illustrative)* |
|---|---|---|---|---|---|
| `ABS` / `ESC` / `TCS` / `EBCM` / `HSA` | 8–20 W | 45–80 W (pump + valve peak) | 2–6 mA | Under-hood/underbody with airflow and thermal mass | Hydraulic fluid and valve-coil temperature limit |
| `BBW` / `BBW-RED` / `PED` | 10–25 W | 60–120 W (clamp motor peak) | 3–8 mA | Dedicated safety-island rail, chassis conduction | Independent rail must survive single eFuse trip |
| `EPS` / `RWS` | 8–20 W electronics | Motor phase power from dedicated HV/12 V feed *(assumption)* | 2–5 mA | Rack-mounted liquid or conduction cooling | Assist motor thermal derate curve |
| `SRS` / `CRASH` | 3–8 W | Capacitor charge pulse *(illustrative)* | 1–3 mA | Cabin central tunnel | Capacitor readiness monitored continuously |
| `VDC` | 5–12 W | 20–35 W | 2–4 mA | Safety island enclosure | 105 C ambient class *(illustrative)* |
| Zonal chassis functions (`ASUS`, `SCM`, `CDC`, `ARS`, `CAMB`, `TPMS`, `EPB`, `PED-PROT`) | 2–10 W each | 20–60 W per corner actuator | Shared ZCU budget | ZCU heatsink / corner actuator housings | ZCU thermal budget shared with D4 body loads |
| `ECU-CH-CA` on `HPC-ADAS` | Shared HPC partition | Shared HPC partition | HPC sleep state | HPC liquid cold plate | CPU/GPU thermal throttling must not delay safety path |

Safety-island 12 V feeds are sized so that loss of any one zone eFuse or ZCU does not remove both `BBW` and `BBW-RED`, and `SRS` capacitor readiness survives crank dips down to 6 V *(illustrative)*.

---

## 10. Functional safety and cybersecurity mechanisms

**ISO 26262 mechanisms.** Dual-core lockstep and diverse supervision *(illustrative)* in `BBW`, `ESC`, `VDC`, `EPS`, `EBCM`; independent power/clock for `BBW-RED`; hardware E2E CRC/counter and timeout checks on every brake/steer command; sensor redundancy (dual pedal channels, dual steering torque/angle, 4-wheel speed cross-plausibility, internal + satellite crash accelerometers); dual-inverted storage for pyro-enable and BbW-release flags per SWE.4 practice in the [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md); safe-state definitions for every ASIL-D path (torque zero, brake hold, fail-silent transmitter). Freedom from interference is designed by physical separation of the safety island from ZCU QM/I/O traffic, and by hardware partitioning for `ECU-CH-EPB` and `ECU-CH-PED-PROT` hosted in ZCUs. ISO 21448 (SOTIF) governs `ECU-CH-CA` prediction limits, sensor performance degradation and safe fallback when ADS confidence is insufficient.

**ISO/SAE 21434 and UNECE R155/R156 mechanisms.** Secure boot and HSM-backed key storage on ASIL-D MCUs and `HPC-ADAS`; SecOC for CH-CAN frames at gateway boundaries, MACsec on Ethernet carrying safety status; UDS `0x27`/`0x29` authentication for actuator tests and calibration; **pyrotechnic circuits are never enabled in a diagnostic session until a workshop safing interlock and HV/LV de-energisation are verified** *(assumption)*; signed OTA A/B slots with rollback and golden-image fallback for chassis software, with no over-the-air update permitted while `ABS_ACTIVE`, `ESC_ACTIVE`, `BBW_DEGRADED`, `MRM` or `CRASH_RESTRAINT` is active *(assumption)*.

---

## 11. Diagnostics: UDS services and DTC inventory

UDS (ISO 14229-1) over DoIP / CAN FD is supported across D2 ECUs; `0x31` RoutineControl covers hydraulic valve self-test, EPS angle learn, TPMS wheel-ID relearn, CDC valve characterization and SRS capacitor tests under safing conditions. DTC codes below are *(illustrative)* representative families rather than a supplier conformance claim.

| DTC family *(illustrative)* | Owning ID(s) | Trigger condition | Safe reaction |
|---|---|---|---|
| `C0035`–`C0048` wheel-speed circuit / performance | `ABS`, `ESC`, `EBCM`, `VDC` | Open/short or cross-wheel speed implausibility over debounce | ABS disabled for affected wheel, driver warning |
| `C0040`–`C0042` brake pedal switch / pressure plausibility | `PED`, `ESC`, `EBCM` | Dual-channel divergence or stuck signal | Electronic brake demand inhibited, fallback hydraulic path where fitted |
| `C1095` hydraulic pump motor / accumulator fault | `ABS`, `ESC`, `EBCM` | Pump over-current or pressure build timeout | ABS/ESC degraded, reduced stability function, warning |
| `C1A00` BbW primary actuator / supply fault | `BBW` | Clamp force deviation, rail undervoltage, E2E loss | Switchover to `BBW-RED` |
| `C1A01` BbW redundant channel fault | `BBW-RED` | Backup actuator or independent supply failure | MRM to safe stop, EPB apply at standstill |
| `C0460` steering angle / torque sensor plausibility | `EPS`, `VDC` | Dual sensor divergence or angle offset drift | Assist reduced or OFF, driver warning |
| `C1B00` rear steering or camber actuator range fault | `RWS`, `CAMB` | Angle feedback outside command envelope or end-stop | Center/neutral command, speed-dependent inhibit |
| `C1C00` suspension / damping valve circuit fault | `ASUS`, `SCM`, `CDC`, `ARS` | Valve open/short or height sensor implausible | Hold current level, inhibit active roll/damping |
| `C0750`–`C0765` TPMS sensor or pressure low | `TPMS` | Missing RF ID, low pressure, sensor battery low | Pressure warning to cluster, `ESC` tire-radius adaptation |
| `B0001`–`B0050` SRS squib / safing circuit fault | `SRS`, `CRASH` | Squib resistance out of range, capacitor charge fail | Airbag warning, affected deployment path inhibited |
| `U0121` lost communication with brake/ESC module | `VDC`, `BBW`, `CA`, ZCUs | E2E timeout / bus-off | Degrade to independent backup channel or MRM |
| `U0293` lost communication with ADAS / VCU | `VDC`, `ESC`, `BBW` | Stale CA or regen availability message | Cancel ADAS intervention, friction-only braking |

---

## 12. Failure modes and safe state

| Failure mode | Detection mechanism | Safe state | Affected IDs |
|---|---|---|---|
| Pedal sensor divergence / stuck pedal | Dual-channel plausibility, independent force sensor | Inhibit electronic brake demand, isolate via `BBW-RED` path if driver brake still needed | `PED`, `BBW`, `ESC` |
| Primary BbW power or compute loss | Independent rail monitor, watchdog, E2E timeout | `BBW-RED` takes over with independent battery feed and CAN FD; driver warning | `BBW`, `BBW-RED`, `VDC` |
| Wheel-speed sensor dropout | Signal open/short detection, cross-wheel comparison | ABS disabled for affected channel, stability model uses estimated speed | `ABS`, `ESC`, `VDC` |
| IMU or steering-angle implausibility | Redundant sensor / model residual check | ESC and VDC intervention limited to conservative friction braking; ADAS MRM | `ESC`, `VDC`, `CA` |
| EPS assist motor inverter or torque-sensor fault | Phase-current plausibility, dual torque sensor | Assist fade-out with increasing steering effort warning; retain mechanical linkage | `EPS`, `VDC` |
| SRS squib short or unintended firing risk | Squib resistance/capacitor discharge monitoring, safing sensor | Disable affected firing loop, latch airbag warning, lockout pyro diagnostic until service | `SRS`, `CRASH`, `PED-PROT` |
| EPB clamp loss on ZCU-RL | Motor current/force feedback and independent 12 V hold | Re-apply EPB, request `BBW`/`BBW-RED` hold, warn driver | `EPB`, `BBW`, `ZCU-RL` |
| ZCU-FL / ZCU-RL / ZCU-RR loss | ZCU heartbeat and local feedback timeout | Suspension/roll/TPMS auxiliaries go passive-safe; safety island braking/steering unaffected | `ASUS`, `SCM`, `CDC`, `ARS`, `CAMB`, `TPMS`, `PED-PROT` |
| `HPC-ADAS` / `ECU-CH-CA` loss | DDS/SOME/IP and direct-channel heartbeat | Cancel AEB/MRM requests, retain all driver-controlled braking and stability | `CA`, `VDC`, `EPS` |
| Regen torque unavailable or battery full | `BMS` power limit zero, `MCU` torque status | Full friction deceleration via `BBW`/`EBCM`, no pedal feel discontinuity | `ESC`, `BBW`, `ECU-PT-VCU` |
| Cold-crank / low-voltage dip or single eFuse trip | Independent rail supervisor, undervoltage comparator, `ECU-EN-IBS` state | Shed non-safety suspension/comfort outputs; keep `BBW`, `BBW-RED`, `SRS`, `EPS`, `VDC` on `PWR-LV-CRITICAL` | All safety-island D2 ECUs, `ECU-EN-EFUSE`, `ECU-EN-PWR` |
| Signed brake or steering OTA image rollback | A/B slot CRC, anti-rollback counter and secure-boot verification | Revert to last certified brake/steer image; inhibit ADS/MRM automation until self-test passes | `BBW`, `BBW-RED`, `EPS`, `VDC`, `EBCM`, `ECU-SY-OTA` |
| SecOC / MACsec authentication failure on CH-CAN or direct ADAS channel | Authentication failure counter and IDS event from `ECU-SY-SEC` | Reject unauthenticated brake/steer commands, fail-silent at gateway, rotate HSM keys, latch security DTC | `VDC`, `BBW`, `EPS`, `CA`, `ECU-NW-FW`, `ECU-SY-SEC` |
| Diagnostics routing timeout or gateway isolation | DoIP routing activation failure or `0x28` CommunicationControl | Retain active brake/steer safety functions; block pyro/actuator routines until authenticated session restored | `ECU-NW-DIAG`, `ECU-SY-DCM`, `SRS`, `BBW` |

---

## 13. Use-case coverage across ICE, HEV, BEV and SDV

| Use case | ICE | HEV / PHEV | BEV | SDV zonal |
|---|---|---|---|---|
| Driver braking, ABS, ESC, TCS | `ABS`/`ESC`/`TCS` or `EBCM` | Same + hybrid torque truncation | Same + regen blend with `ECU-PT-VCU` | Deterministic safety island, HPC supervisory only |
| Brake-by-Wire fail-operational | Optional | Optional | `BBW` + `BBW-RED` + `PED` | Redundant independent power/clock/bus channel |
| Hill start assist | `HSA` on `ESC`/`EBCM` | `HSA` + `HCU` launch torque | `HSA` + `EAXLE` launch torque | Calibration-changeable via signed OTA |
| Parking brake | `EPB` on `ZCU-RL` | `EPB` on `ZCU-RL` | `EPB` on `ZCU-RL` | ASIL-D hardware partition inside ZCU |
| Steering assist and RWS | `EPS` (± `RWS`) | `EPS` (± `RWS`) | `EPS` + `RWS` + `CAMB` | Direct ADAS safety channel into `EPS` |
| Crash restraint and pedestrian protection | `SRS` + `CRASH` + `PED-PROT` | Same + HV crash contactor opening | Same + HV isolation and pyrofuse | Pyro safety gating independent of ZCU QM tasks |
| Active suspension, damping, roll | `ASUS`/`SCM`/`CDC`/`ARS` | Same | Same | Zonal I/O on `ZCU-RL/RR` bounded by `VDC` |
| Tire pressure monitoring | `TPMS` on `ZCU-RR` | `TPMS` on `ZCU-RR` | `TPMS` on `ZCU-RR` | Wheel-ID relearn service routine |
| AEB / MRM / collision avoidance | `CA` request to `ESC`/`EPS` | `CA` + regen release | `CA` + `BBW` fail-operational | `SHARED` between `HPC-ADAS` and safety island |
| Cold start / sensor self-test before launch | `ABS`/`ESC` wheel-speed and hydraulic self-test | Same + `HCU` torque interlock | `PED`/`BBW`/`BBW-RED` clamp-zero learn + `VDC` IMU offset learn | `ARMED` only after all ASIL-D channels healthy |
| Low-voltage recovery after crank dip or 12 V jump-start | `CRIT-1`/`CRIT-2` rail restore and `SRS` capacitor recharge | Same + `BBW-RED` independent feed verify | Independent supply check before `ARMED`; EPB hold maintained | Secondary channel unavailable → `BBW_DEGRADED` / `MRM` |
| Zone failover (`ZCU-FL`/`RL`/`RR` loss) | `PED-PROT` pyro/AVAS isolated | Same | `EPB`, `ASUS`, `SCM`, `CDC`, `ARS`, `CAMB`, `TPMS` go passive-safe | Adjacent ZCU keeps non-safety lighting; braking/steering stay in safety island |
| Fail-silent and limp-home braking | Hydraulic fallback retained with `ESC`/`EBCM` | Same | `BBW-RED` independent clamp path → `MRM` → `SAFE_STOP` with EPB | Driver warning and DTC freeze frame |
| OTA A/B rollback of brake/steer software | Signed revert to certified `EBCM`/`ESC` slot | Same | Revert `BBW`/`BBW-RED`/`EPS` slot; no update during `ABS_ACTIVE`/`ESC_ACTIVE`/`MRM` | `ECU-SY-OTA`/`ECU-SY-UCM` gate activation on safe state |
| Cyber incident on CH-CAN or ADAS direct channel | SecOC reject and `U0121` security DTC | Same | MACsec/SecOC key rotation; cancel unauthenticated `CA` request without losing driver braking | `ECU-NW-FW`/`ECU-SY-SEC` quarantine and audit log |
| Diagnostics routing and pyro safing | UDS over DoIP via `ECU-NW-DIAG` | Same + `0x31` valve/pump routine | Workshop safing interlock and HV/LV de-energisation before pyro or BbW actuator tests | `ECU-SY-DCM` allow-list and `ECU-SY-DEM` freeze frames |
| Thermal derate and energy arbitration | Hydraulic valve thermal foldback | Same | `EPS`/`RWS`/`CAMB` assist derate bounded by `VDC`; regen share cut back when `BMS` charge limit falls | `ECU-EN-TSUP` derate setpoints; friction-only braking handover |

---

## 14. Open calibration items

1. **FTTI and timing partition** for `PED` → `BBW`/`EBCM` → wheel deceleration, including Ethernet vs CAN FD path selection and `BBW-RED` switchover time *(illustrative < 20 ms)*.
2. **Regen-to-friction blend map** with `ECU-PT-BMS`, `ECU-PT-MCU`/`EAXLE` and `ECU-CH-ESC`, covering ABS cut-out, low-speed, cold battery and uneven road adhesion.
3. **ABS/ESC/TCS slip and yaw thresholds**, desired-yaw model gains, and RWS/CAMB/ARS authority limits across vehicle load and tire variants.
4. **BbW actuator force sensor tolerances**, pedal simulator feel map, and independent backup activation hysteresis.
5. **SRS crash algorithm threshold and safing window**, PSI5 satellite placement, and `PED-PROT` active-hood firing criteria versus pedestrian impact confidence.
6. **ZCU ASIL-D partition evidence** for `ECU-CH-EPB` and `ECU-CH-PED-PROT`, including eFuse independence, memory protection and diagnostic lockouts.
7. **TPMS RF threshold and wheel-ID auto-location** strategy, including spare-wheel and winter-wheel cases.
8. **12 V / 48 V safety-island supply sizing** for crank dips, dual eFuse faults and post-crash brake hold duration.
9. **UDS routine safety interlocks**, pyro safing verification, and DTC debounce/freeze-frame content per regional type approval.
10. **SOTIF trigger conditions** for `ECU-CH-CA` when perception confidence or actuator availability constrains MRM.

---

## 15. Cross-domain interface handoffs and lifecycle contracts

All timing, rail and force figures in this section are *(illustrative)* or *(assumption)* pending OEM HARA, HIL timing measurement and supply sizing. The table closes the explicit handoffs between the D2 safety island, the four ZCUs, the three HPCs and the D8 lifecycle services.

| Handoff class | Source → target | Interface and payload | Protection / safe default | Calibration backlog link |
|---|---|---|---|---|
| Signal: ADAS request to safety island | `HPC-ADAS` `ECU-CH-CA` → `ECU-CH-VDC`/`BBW`/`EPS` | Direct ASIL-D CAN FD or dedicated Ethernet VLAN carrying `CA_AEB_DecelReq`, `CA_MRM_SteerReq` at < 20 ms *(illustrative)* | E2E Profile 4/5 + `VDC` plausibility; heartbeat loss > 100 ms cancels ADAS intervention | Items 1, 3, 10 |
| Signal: powertrain regen and torque truncation | `ECU-PT-VCU`/`EAXLE` ↔ `ECU-CH-ESC`/`VDC` | CH-CAN FD `CH_VDC_TorqueLimit`, regen availability and friction-blend request at 2–5 ms *(illustrative)* | E2E Profile 4; regen unavailable → full friction braking without pedal-feel step | Items 1, 2 |
| Zonal chassis I/O | `ZCU-FL/RL/RR` → `PED-PROT`, `EPB`, `ASUS`, `SCM`, `CDC`, `ARS`, `CAMB`, `TPMS` | LIN/CAN FD local valve, motor and RF I/O; heartbeat to `VDC` and `HPC-CENTRAL` | ASIL-D hardware partition for `EPB`/`PED-PROT`; ZCU loss → auxiliaries passive-safe, safety island unaffected | Items 3, 6, 7 |
| Independent brake redundancy | `ECU-CH-PED` → `ECU-CH-BBW` and `ECU-CH-BBW-RED` | Dual pedal channels E2E at < 10 ms *(illustrative)*; independent CAN FD and battery feed for backup | Primary deviation > 10 percent for > 30 ms → switchover to `BBW-RED` | Items 1, 4, 8 |
| LV power and eFuse | `ECU-EN-EFUSE`/`ECU-EN-PWR`/`ECU-EN-IBS` → D2 safety island and ZCUs | `PWR-LV-CRITICAL` (`CRIT-1`/`CRIT-2`) plus `PWR-ZCU-*`; shed comfort/suspension loads on low 12 V | One eFuse trip cannot remove both `BBW` and `BBW-RED`; `SRS` capacitor survives crank dip to 6 V *(illustrative)* | Item 8 |
| Thermal derate | `ECU-EN-TSUP`/`ECU-PT-TMS` → `EPS`, `RWS`, `BBW`, `HPC-ADAS` | Assist-motor and caliper thermal derate setpoints; cooling priority for brake and steering over QM compute | Thermal shedding never delays the ASIL-D safety path | Items 3, 4 |
| OTA, diagnostics and security | `ECU-SY-OTA`/`ECU-SY-UCM`/`ECU-SY-DCM`/`ECU-SY-SEC` → D2 ECUs | Signed A/B brake/steer images, UDS `0x22`/`0x2E`/`0x31`/`0x19` over DoIP/CAN FD, SecOC/MACsec key rotation, pyro safing interlocks | No OTA activation in `ABS_ACTIVE`/`ESC_ACTIVE`/`BBW_DEGRADED`/`MRM`/`CRASH_RESTRAINT`; pyro routines locked out without workshop safing | Item 9 |

**Lifecycle use-case contract.** Cold start and low-voltage recovery re-arm brake/steering only after pedal plausibility, wheel-speed, IMU, steering-angle and `BBW-RED` independent supply self-tests pass. Fail-silent and limp-home preserve driver braking through `EBCM` or `BBW-RED`; zone failover de-energises zonal suspension/TPMS loads without touching the safety island. OTA rollback rejects uncertified brake/steer slots, cyber incidents drop unauthenticated motion commands while keeping driver control, diagnostics routing enforces pyro safing, and thermal/energy arbitration gives braking and steering priority over suspension comfort and regen.

---

## Reality Cross-Check

- The 22 `ECU-CH-*` IDs are an architecture-level superset; `ABS`, `TCS`, `HSA` and `EBCM` frequently collapse into one supplier brake control module in production, and `SCM`/`ASUS`/`CDC` may be consolidated into one suspension ECU. Functional IDs remain distinct so safety goals and requirements survive packaging changes; see [user-ecu-derivation-trace.md](../user-ecu-derivation-trace.md).
- Publishing BOM figures and safety-island partitions for a four-zone SDV is a design derivation, not a claim about a specific production car. Public zonal E/E analyses note that chassis functions are suitable for zonal I/O aggregation but that ASIL propagation into a ZCU can force the ZCU to the highest attached ASIL, supporting the hardware-island recommendation for `EPB` and `PED-PROT` ([Bandur et al., IEEE TVT 2021](https://www.researchgate.net/publication/348825146_Making_the_Case_for_Centralized_Automotive_EE_Architectures), accessed 2026-12-26; [McKinsey zonal compute](https://www.mckinsey.com/industries/semiconductors/our-insights/getting-ready-for-next-generation-ee-architecture-with-zonal-compute), accessed 2026-12-26).
- Simulation studies of zonal delay show sensitivity to topology and traffic assumptions ([Sensors 2024](https://pmc.ncbi.nlm.nih.gov/articles/PMC11125951/), [Sensors 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC9863377/), both accessed 2026-12-26); therefore the 2–20 ms timing targets here are explicitly *(illustrative)* and require vehicle network simulation plus HIL timing measurement before sign-off.
- All ASIL classes, FTTI values, bus cycles, RF frequency examples, currents, powers and temperatures are *(illustrative)* or *(assumption)* pending OEM HARA, supplier datasheets, regional type approval and vehicle calibration.

## References

1. ISO 26262:2018 (Road vehicles — Functional safety, Parts 1–12) and ISO 21448:2022 (SOTIF) — [iso.org](https://www.iso.org/standard/68383.html) — accessed 2026-12-26.
2. ISO/SAE 21434:2021 (Cybersecurity engineering), UNECE R155 (CSMS) and UNECE R156 (SUMS, [PDF](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf)) — accessed 2026-12-26.
3. ISO 14229-1 (UDS), ISO 13400 (DoIP), ISO 11898-1 (CAN FD / CAN XL), ISO 17987 (LIN), IEEE 802.1AS / 802.1Qbv / 802.1Qci / 802.1CB (TSN), PSI5 peripheral sensor interface specification — accessed 2026-12-26.
4. UNECE R13 / R13-H (braking) and UNECE R100 (electrically propelled road vehicles safety) — [unece.org](https://unece.org/transport/vehicle-regulations) — accessed 2026-12-26.
5. AUTOSAR Classic Platform & Adaptive Platform specifications (E2E, Dem, SecOC, UCM, Timing Extensions) — [autosar.org](https://www.autosar.org/standards/) — accessed 2026-12-26.
6. Infineon AURIX TC3x/TC4x and NXP S32K3 public product documentation (lockstep cores, hardware safety monitor, HSM) — [infineon.com](https://www.infineon.com/cms/en/product/microcontroller/32-bit-tricore-microcontroller/) and [nxp.com](https://www.nxp.com/products/processors-and-microcontrollers/arm-microcontrollers/s32-automotive-platform) — accessed 2026-12-26.
7. Bandur et al. — Making the Case for Centralized Automotive E/E Architectures, IEEE TVT 2021 — [researchgate.net](https://www.researchgate.net/publication/348825146_Making_the_Case_for_Centralized_Automotive_EE_Architectures) — accessed 2026-12-26.
8. McKinsey — Getting ready for next-generation E/E architecture with zonal compute — [mckinsey.com](https://www.mckinsey.com/industries/semiconductors/our-insights/getting-ready-for-next-generation-ee-architecture-with-zonal-compute) — accessed 2026-12-26.
9. Sensors 2023 / 2024 — zone-based in-vehicle network delay and harness studies — [PMC9863377](https://pmc.ncbi.nlm.nih.gov/articles/PMC9863377/) and [PMC11125951](https://pmc.ncbi.nlm.nih.gov/articles/PMC11125951/) — accessed 2026-12-26.
10. [SoC and compute platforms](../soc-and-compute-platforms.md), [SDV architecture overview](../sdv-architecture-overview.md), [master catalogue](../ecu-master-catalogue.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) — accessed 2026-12-26.
