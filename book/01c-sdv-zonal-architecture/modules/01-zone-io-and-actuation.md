# MOD-01 — Zone I/O and Actuation

**Level:** SYS.2 / SWE.1 / SWE.2 / SWE.3  
**Parent:** [book/01c-sdv-zonal-architecture/README.md](../README.md) · [sdv-architecture-overview.md](../sdv-architecture-overview.md) · [module-application-catalogue.md](../module-application-catalogue.md)  
**Anchors:** [ecu-master-catalogue.md](../ecu-master-catalogue.md) · [user-ecu-derivation-trace.md](../user-ecu-derivation-trace.md) · [level-chain.md](../level-chain.md)  
**Protocol:** [docs/SDV_ZONAL_ECU_RESEARCH_SCOPE.md](../../../docs/SDV_ZONAL_ECU_RESEARCH_SCOPE.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)

---

## 1. Scope and requirement trace

MOD-01 realises the regional I/O termination and local actuation layer of the four-corner zonal architecture (`DOM-SDV-001`, `SYS2-SDV-001`, `IF-SDV-001`, `IF-SDV-002`, `SWE1-SDV-001`). Four physical zone controllers — `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` — terminate high-channel-count digital/analog I/O, LIN 2.2A clusters, CAN FD rims, PWM/H-bridge outputs and smart power switches (`ECU-EN-EFUSE`), while deterministic ASIL-D braking, steering, airbag and HV contactor loops remain on local safety-island ECUs (`SF-SDV-002`, `HWE-SDV-002`). The governing rule is **gate G2 for regional I/O and local actuation**, extended by **G4** wherever a peer ZCU or `ECU-SY-SAFE` provides a supervised failover or safe-state path.

Selected quantitative values below are architecture-level engineering estimates and are explicitly marked *(illustrative)* or *(assumption)* pending OEM HARA/TARA, load analysis and HIL calibration. All UDS service identifiers follow ISO 14229-1; specific DTC hex codes shown are *(illustrative)* vendor allocation examples, not standard-mandated numbers.

## 2. Cross-cutting scenario path map

| Cross-cutting scenario | Concrete path through MOD-01 applications |
|---|---|
| Cold start, wake/sleep and low-voltage recovery | `APP-01-01` partial-network wake and I/O init; `APP-01-02` default lamp/defrost state; `APP-01-03` crank-dip ride-through and staged load shedding; `APP-01-04` post-reset sensor plausibility gating |
| Fail-silent / limp-home / minimum-risk manoeuvre | `APP-01-01` output de-energise on supervision loss; `APP-01-02` wiper park, dipped-beam fallback, tailgate anti-pinch reverse; `APP-01-03` safety-load preservation; `APP-01-04` fail-silent quality flag to fusion |
| Zone failover and central HPC degradation | `APP-01-01` peer-ZCU ownership handover with output interlock and `ECU-SY-SAFE` heartbeat; `APP-01-03` local eFuse autonomy when `HPC-CENTRAL` is unreachable; `APP-01-04` local fault confinement without HPC arbitration |
| OTA campaign, A/B slot switch and rollback | `APP-01-01` and `APP-01-03` freeze actuator commands during flash window, require parking and battery guard, restore I/O configuration from the verified A/B slot |
| Cyber incident, secure diagnostic unlock and key rotation | `APP-01-01` SecOC freshness on LIN/CAN FD rim and MACsec on 1000BASE-T1 uplink; `APP-01-02` UDS `0x27` security access before `0x2F` IOControl; `APP-01-04` quarantine of replayed sensor frames |
| Thermal derate and energy/torque arbitration | `APP-01-02` thermal current limit on LED matrix and wiper motors; `APP-01-03` eFuse thermal derate and load-shed priority; `APP-01-04` temperature-compensated sensor offset correction |

**Handoff contracts to peer modules and backbone services:**

- **Power modes:** `APP-02-01` publishes `PowerMode` (`BOOT_VEHICLE`, `ACTIVE`, `PARK`, `QUIESCENT`) from `HPC-CENTRAL` via SOME/IP + Ethernet NM; `APP-01-01` gates output enable on `ACTIVE` and `APP-01-03` applies the matching eFuse shed mask. On `HPC-CENTRAL` loss, `ZONE_AUTONOMY` retains the last verified safe power mode and `ECU-SY-SAFE` keeps the hardwired safety-supply gate.
- **OTA / rollback:** `ECU-SY-OTA` and `APP-07-02` freeze actuator commands and hold the eFuse safety channel mask during flash; `APP-01-01`/`APP-01-03` re-load the verified A/B slot IO and calibration manifest before re-enabling outputs.
- **Diagnostics routing:** `ECU-SY-DCM` servers in `ZCU-*` and `HPC-CENTRAL` route UDS `0x19`/`0x22`/`0x2F`/`0x31` over `ECU-NW-DIAG` DoIP gateway, confirm faults in `ECU-SY-DEM` and retain power/IO freeze frames for `ECU-SY-VHM`.
- **Security:** `APP-09-02` supplies SecOC/MACsec keys and `0x27` unlock policy; `APP-01-01`/`APP-01-02`/`APP-01-04` quarantine failed frames and report events to `ECU-SY-SEC` and `APP-09-04` IDS.
- **Thermal / failover:** `APP-02-04` thermal budget and `APP-02-03` energy budget constrain `APP-01-02` loads and `APP-01-03` eFuse derate; peer-ZCU ownership handoff is supervised by `ECU-SY-SAFE` (see `APP-06-04` gateway routing).

---

## 3. APP-01-01 — Regional digital/analog I/O acquisition and actuator command

**Host / gate:** `SHARED` across `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`; governing gates **G2** (regional I/O, local power switching) + **G4** (peer-ZCU failover and independent `ECU-SY-SAFE` supervision).  
**Canonical ID anchors:** `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `ECU-ZC-REF`, `ECU-EN-EFUSE`, `ECU-EN-IBS`, `ECU-NW-SW`, `ECU-NW-TSYNC`, `ECU-NW-BGW`, `ECU-NW-DIAG`, `ECU-SY-DEM`, `ECU-SY-DCM`, `ECU-SY-SAFE`, `ECU-SY-SEC`, `ECU-SY-VHM`, `HPC-CENTRAL`, `ECU-CH-ESC`, `ECU-CH-EPS`, `ECU-PT-HV-JB`.

### 3.1 Architecture

```mermaid
flowchart LR
  subgraph FIELD["Regional field I/O"]
    DI["Digital inputs switches and latches"]
    AI["Analog inputs ADC thermistors and currents"]
    DO["Low-side high-side drivers and H bridges"]
    LINR["LIN 2.2A rim transceivers"]
    CANR["CAN FD rim transceivers"]
  end
  subgraph CP["AUTOSAR CP partition on each ZCU"]
    DRV["MCAL Dio Adc Pwm and Fls drivers"]
    IOAB["IoHwAb signal scaling and debounce"]
    SGW["Signal Gateway and PNC NM handler"]
    E2E["E2E profile and SecOC PDU layer"]
    DEM["Dem event manager and fault confinement"]
    WDG["Watchdog and safety island heartbeat"]
  end
  subgraph BACKBONE["Deterministic backbone"]
    TSN["ECU-NW-SW 1000BASE-T1 TSN ring A and B"]
    HPC["HPC-CENTRAL orchestration and SOME/IP SD"]
    SAFE["ECU-SY-SAFE independent supervisor"]
  end
  DI --> DRV
  AI --> DRV
  DRV --> IOAB
  IOAB --> SGW
  SGW --> E2E
  E2E -- "SOME/IP over TSN with E2E" --> TSN
  TSN -- "SOME/IP service and PNC vector" --> HPC
  HPC -- "Actuator command with E2E counter" --> TSN
  TSN --> E2E
  E2E --> SGW
  SGW -- "Filtered command" --> IOAB
  IOAB --> DRV
  DRV --> DO
  DRV --> LINR
  DRV --> CANR
  WDG -- "20 ms heartbeat illustrative" --> SAFE
  DEM -- "DTC and freeze frame" --> HPC
```

### 3.2 Decision and fail-safe flow

```mermaid
flowchart TD
  START["Wake event or cyclic 10 ms task illustrative"] --> SYNC{"gPTP sync valid and A/B slot verified"}
  SYNC -- "No" --> SAFE_INIT["Hold outputs de-energised and request safe state"]
  SYNC -- "Yes" --> E2ECHK{"Inbound SOME/IP E2E CRC counter and MACsec OK"}
  E2ECHK -- "No" --> QUAR["Discard PDU increment security or comm counter"]
  QUAR --> TIMEOUT{"Command timeout expired"}
  TIMEOUT -- "Yes" --> FAILSAFE["Apply configured fail-safe output table"]
  TIMEOUT -- "No" --> RANGE{"Command in calibrated range and interlock true"}
  E2ECHK -- "Yes" --> RANGE
  RANGE -- "No" --> CLAMP["Clamp to safe limit and report Dem event"]
  CLAMP --> EFUSE{"eFuse current and thermal within limit"}
  RANGE -- "Yes" --> EFUSE
  EFUSE -- "No" --> TRIP["Open channel latch overcurrent DTC and shed non-safety load"]
  EFUSE -- "Yes" --> DRIVE["Drive output and readback feedback"]
  DRIVE --> FB{"Readback matches commanded state"}
  FB -- "Yes" --> NOMINAL["Publish ZoneIOStatus OK with sequence counter"]
  FB -- "No" --> FAILSAFE
  FAILSAFE --> SAFE_OUT["De-energise non-safety loads hold brake and steering paths on edge ECUs"]
  SAFE_INIT --> REPORT["Notify ECU-SY-SAFE and latch EDR evidence"]
  TRIP --> REPORT
  FAILSAFE --> REPORT
```

### 3.3 Sequence — cold start and actuator command with loss of supervision

```mermaid
sequenceDiagram
  participant WAKE as Wake source PEPS timer or CAN PNC
  participant ZCU as ZCU-FL CP runnables
  participant EFUSE as ECU-EN-EFUSE local switches
  participant TSN as ECU-NW-SW TSN ring
  participant HPC as HPC-CENTRAL
  participant SAFE as ECU-SY-SAFE
  WAKE->>ZCU: Partial networking wake frame with PNC vector
  ZCU->>EFUSE: Verify supply and enable safety-priority channels first
  EFUSE-->>ZCU: Channel readiness and current sense nominal
  ZCU->>TSN: Announce ZoneIOStatus service via SOME/IP-SD
  TSN->>HPC: Service offer and gPTP slave sync valid
  HPC->>ZCU: ActuatorCommand with E2E counter and MACsec tag
  ZCU->>ZCU: Check CRC counter freshness and interlock table
  ZCU->>EFUSE: PWM or H bridge drive with local current limit
  EFUSE-->>ZCU: Readback and load current
  ZCU-->>HPC: ZoneIOStatus acknowledged with feedback
  loop Every 20 ms illustrative
    ZCU->>SAFE: ZoneHeartbeat with dual inverted counter
    SAFE-->>ZCU: Supervision acknowledge
  end
  HPC--xZCU: Heartbeat loss three consecutive windows illustrative
  ZCU->>SAFE: Link degradation reported before timeout
  SAFE->>EFUSE: Independent safe-state gate on non-safety outputs
  ZCU->>EFUSE: Hold safety-priority rim and local CAN FD gateway alive
  ZCU->>SAFE: Fail-safe state latched with Dem event and freeze frame
```

### 3.4 State machine

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> ACTIVE: Boot verified and gPTP sync valid
  INIT --> FAIL_SAFE: Boot or slot verification failed
  ACTIVE --> OUTPUT_LIMIT: eFuse current or thermal warning
  OUTPUT_LIMIT --> ACTIVE: Load current normal with hysteresis
  ACTIVE --> DEGRADED_BACKBONE: HPC or TSN uplink lost
  DEGRADED_BACKBONE --> ZONE_AUTONOMY: Local interlock table active
  DEGRADED_BACKBONE --> ACTIVE: Uplink restored and state resynced
  ZONE_AUTONOMY --> FAIL_SAFE: Local watchdog or supply fault
  ACTIVE --> SLEEP_PREP: Ignition off and no active wake source
  SLEEP_PREP --> QUIESCENT: All outputs off and PNC armed
  QUIESCENT --> INIT: Authenticated wake event
  FAIL_SAFE --> INIT: Fault cleared by service tool after UDS check
```

### 3.5 Trigger, inhibit, fallback and DTC/UDS behaviour

- **Trigger conditions:** authenticated wake/PNC vector, cyclic 10 ms IO task *(illustrative)*, HPC-CENTRAL actuator command with valid E2E counter, hard-wired switch edge, eFuse overcurrent interrupt.
- **Inhibit conditions:** failed secure boot or A/B slot mismatch, gPTP unsynchronised *(illustrative: > 100 us offset)*, MACsec/SecOC authentication failure, safety interlock open (door/hood where applicable), command outside calibrated envelope, eFuse thermal trip.
- **Fallback / degradation:** clamp non-safety current and shed stage-1 loads; on backbone loss continue local interlock and rim gateway (`ZONE_AUTONOMY`); on watchdog loss de-energise non-safety outputs while braking, steering and HV contactors stay under local safety-island control (`ECU-CH-ESC`, `ECU-CH-EPS`, `ECU-PT-HV-JB`).
- **DTC / UDS behaviour:** AUTOSAR `Dem` confirms faults after debounce *(illustrative: 3 consecutive cycles or 60 ms)* and stores freeze frame with supply voltage, command value and E2E counter. Illustrative DTCs: `0x9A11` supply undervoltage, `0x9A22` output short-to-ground, `0x9A33` PDU timeout, `0x9A44` E2E/SecOC freshness error, `0x9A55` eFuse overtemperature. UDS `0x19` ReadDTCInformation and `0x22` ReadDataByIdentifier served by `ECU-SY-DCM` in `ZCU-*`; `0x2F` IOControl and `0x14` ClearDiagnosticInformation require `0x27` security level unlock via `ECU-NW-DIAG` DoIP gateway, logged to `ECU-SY-VHM`.

### 3.6 Inputs, outputs, protocols and stacks

| Direction | Signal / service | Protocol and stack | Timing / safety |
|---|---|---|---|
| In | PNC wake vector, switch and ADC signals | CAN FD partial networking, MCAL Dio/Adc, AUTOSAR CP | 10 ms cyclic *(illustrative)* |
| In | ActuatorCommand, PNC vector | SOME/IP + SOME/IP-SD over 1000BASE-T1 TSN, MACsec, E2E Profile 2 | <= 20 ms budget *(illustrative)*, ASIL-B/D supervision |
| Out | ZoneIOStatus, heartbeat, Dem events | SOME/IP, E2E, CAN FD to `ECU-SY-SAFE` | 10–20 ms *(illustrative)* |
| Local | Rim load drive and feedback | LIN 2.2A ISO 17987, CAN FD ISO 11898-1, PWM/H-bridge, local SPI to `ECU-EN-EFUSE` | Per-frame CRC and counter, timeout 50–100 ms *(illustrative)* |
| Diagnostic | UDS on LIN/CAN FD and DoIP routing | ISO 14229, ISO 13400, `ECU-SY-DCM` / `ECU-SY-DEM` | Security level unlock required for write/control |

### 3.7 Cross-cutting paths

- **Cold start / low-voltage recovery:** safety-priority channels enable first; non-safety loads remain gated until `ECU-EN-IBS` reports bus voltage above the crank-dip threshold *(illustrative: 11.0 V)*.
- **Zone failover:** peer ZCU takes ownership via `HPC-CENTRAL` after 3 missed heartbeats *(illustrative: 60 ms at 20 ms period)* with output interlock to avoid dual-drive; `ECU-SY-SAFE` holds the safe-state gate independently of `HPC-CENTRAL`.
- **OTA rollback:** actuator configuration manifest is bound to the active A/B slot; rollback restores the last verified IO map before outputs are enabled (`ALG-SDV-004`, `NFR-SDV-004`).
- **Cyber incident:** MACsec on backbone and SecOC on rim CAN FD reject replayed frames; diagnostic IOControl is locked until authenticated unlock, and `ECU-SY-SEC` receives the security event.

---

## 4. APP-01-02 — Local lighting, wiper, door/latch and HVAC actuation

**Host / gate:** `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`; **G2** with **G4** for cross-zone lighting synchronization and `ECU-SY-SAFE` anti-pinch supervision.  
**Canonical ID anchors:** `ECU-BD-BCM`, `ECU-BD-DOOR`, `ECU-BD-DCM-FL`, `ECU-BD-DCM-FR`, `ECU-BD-DCM-RL`, `ECU-BD-DCM-RR`, `ECU-BD-LCM`, `ECU-BD-HLD-L`, `ECU-BD-HLD-R`, `ECU-BD-WIPER`, `ECU-BD-RLS`, `ECU-BD-HVAC`, `ECU-BD-CLIM-Z`, `ECU-BD-PTG`, `ECU-BD-SEAT`, `ECU-BD-SCM-D`, `ECU-BD-SCM-P`, `ECU-BD-SCM-R`, `ECU-BD-SRF`, `ECU-BD-SUNSH`, `ECU-BD-SG`, `ECU-BD-IL`, `ECU-BD-AMB`, `ECU-BD-MIRROR`, `ECU-BD-HORN`, `ECU-BD-AQ`, `ECU-BD-KICK`, `ECU-CH-PED-PROT`, `ECU-EN-EFUSE`, `ECU-EN-CTHERM`, `ECU-SY-SAFE`, `ECU-SY-DEM`, `ECU-SY-SEC`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `HPC-CENTRAL`.

### 4.1 Architecture

```mermaid
flowchart LR
  subgraph SENS["Body sensors and user inputs"]
    RLS["ECU-BD-RLS rain and light sensor"]
    SWI["Steering column and door switches"]
    KICK["ECU-BD-KICK and ECU-BD-PTG hall sensors"]
    CLIM["Cabin temperature and humidity sensors"]
  end
  subgraph ZCU["Zonal body logic AUTOSAR CP"]
    BCM["ECU-BD-BCM body state coordinator"]
    LIGHT["ECU-BD-LCM and matrix beam request"]
    WIP["ECU-BD-WIPER rain and park logic"]
    DOOR["ECU-BD-DOOR latch anti pinch and mirror"]
    HVAC["ECU-BD-HVAC and ECU-BD-CLIM-Z"]
    SAFETY["Anti pinch supervisor and current model"]
  end
  subgraph ACT["Zone LIN and CAN FD actuator rims"]
    HL["ECU-BD-HLD-L and ECU-BD-HLD-R"]
    DCM["Door window and latch motors"]
    PTC["ECU-EN-CTHERM cabin PTC heater and flap motors"]
    SEAT["Seat sunroof ambient and horn loads"]
  end
  subgraph ORCH["Central and safety"]
    HPC["HPC-CENTRAL comfort policy and energy budget"]
    SAFE["ECU-SY-SAFE safe state gate"]
    BCM -- "SOME/IP status" --> HPC
    HPC -- "Comfort and energy command" --> BCM
    SAFETY -- "Supervision" --> SAFE
  end
  RLS -- "LIN 2.2A" --> BCM
  SWI -- "Hardwire and CAN FD" --> BCM
  KICK --> DOOR
  CLIM --> HVAC
  BCM --> LIGHT
  BCM --> WIP
  BCM --> DOOR
  BCM --> HVAC
  LIGHT -- "CAN FD matrix request" --> HL
  WIP -- "LIN motor and park switch" --> ACT
  DOOR -- "LIN window and latch" --> DCM
  HVAC -- "LIN flaps and PWM blower" --> PTC
  BCM --> SEAT
```

### 4.2 Decision and fail-safe flow

```mermaid
flowchart TD
  REQ["Lighting wiper door or HVAC request"] --> AUTH{"Message E2E and SecOC valid"}
  AUTH -- "No" --> REJECT["Reject command and log security event"]
  AUTH -- "Yes" --> MODE{"Vehicle mode ACTIVE PARK or SERVICE"}
  MODE -- "SERVICE" --> SVC["Diagnostic only with UDS 0x27 unlock"]
  MODE -- "PARK" --> PARKCHK{"Wake and battery guard allow comfort run"}
  PARKCHK -- "No" --> DEFER["Defer load and publish comfort unavailable"]
  PARKCHK -- "Yes" --> CHECKS
  MODE -- "ACTIVE" --> CHECKS{"Rain light and obstruction plausibility OK"}
  CHECKS -- "No" --> FALL["Apply sensor fail-safe default"]
  CHECKS -- "Yes" --> PINCH{"Anti pinch force over threshold"}
  PINCH -- "Yes" --> REV["Reverse window or tailgate 100 mm illustrative"]
  PINCH -- "No" --> CUR{"Motor current and eFuse thermal OK"}
  CUR -- "No" --> LIMIT["Thermal current limit and blower or wiper derate"]
  CUR -- "Yes" --> EXEC["Drive LIN or CAN FD actuator and verify end stop"]
  FALL --> DEFAULT["Wiper park request dipped beam on if low light and defrost priority"]
  REV --> REPORT["Latch Dem event and publish actuator status"]
  LIMIT --> REPORT
  EXEC --> REPORT
  DEFER --> REPORT
```

### 4.3 Sequence — rain-driven wiper and lighting with anti-pinch event

```mermaid
sequenceDiagram
  participant RLS as ECU-BD-RLS
  participant ZFL as ZCU-FL BCM and Wiper
  participant HLD as ECU-BD-HLD-L and ECU-BD-HLD-R
  participant LIN as LIN cluster wiper and door
  participant ZRR as ZCU-RR tailgate logic
  participant HPC as HPC-CENTRAL
  RLS->>ZFL: LIN frame rain intensity and ambient lux
  ZFL->>ZFL: Debounce 200 ms illustrative and plausibility vs speed
  ZFL->>HLD: CAN FD matrix beam dimming request with E2E
  ZFL->>LIN: Wiper interval command and park supervision
  LIN-->>ZFL: Motor current and end stop feedback
  ZFL-->>HPC: SOME/IP BodyActuationStatus with rain intensity
  ZRR->>ZRR: Tailgate close current rises above anti pinch threshold illustrative
  ZRR->>LIN: Immediate reverse command within 100 ms illustrative
  ZRR->>ZFL: Cross zone anti pinch and safe state notification
  ZFL->>HPC: Comfort degradation and Dem event report
  HPC->>ZRR: Energy budget update and diagnostic log request
```

### 4.4 State machine

```mermaid
stateDiagram-v2
  [*] --> OFF
  OFF --> AUTO: Ignition on and RLS calibration valid
  OFF --> FAIL_SAFE: Actuator fault or eFuse trip
  AUTO --> ACTIVE: Rain or darkness condition met
  ACTIVE --> ANTI_PINCH_REVERSE: Overforce detected on window or tailgate
  ANTI_PINCH_REVERSE --> AUTO: Obstruction cleared and end stop confirmed
  ACTIVE --> THERMAL_LIMIT: Motor or LED driver overtemperature
  THERMAL_LIMIT --> ACTIVE: Temperature hysteresis recovered
  ACTIVE --> PARK_SAFE: Ignition off with wiper out of park
  PARK_SAFE --> OFF: Wiper reached park position
  ACTIVE --> FAIL_SAFE: LIN timeout or supply undervoltage
  FAIL_SAFE --> OFF: Fault cleared with service confirmation
```

### 4.5 Trigger, inhibit, fallback and DTC/UDS behaviour

- **Trigger conditions:** RLS rain/lux threshold crossing *(illustrative: 200 lx dark, 3 rain-intensity levels)*, driver switch or PEPS authenticated command, door latch state change, tailgate kick sensor, HVAC setpoint deviation *(illustrative: +/- 0.5 K deadband)*.
- **Inhibit conditions:** anti-pinch force above calibrated limit *(illustrative: 100 N at window edge, 150 N tailgate)*, eFuse thermal/current limit, LIN bus timeout *(illustrative: 100 ms, 3 frames)*, low-voltage shed stage active, unauthenticated SOME/IP command, frozen wiper park switch fault.
- **Fallback / degradation:** wiper runs to park with reduced duty, matrix headlight falls back to dipped beam if matrix driver or CAN FD fails, HVAC blower derates to 50 % *(illustrative)* on eFuse thermal warning, door latch holds last valid safe lock state without remote actuation.
- **DTC / UDS:** illustrative DTCs `0xB101` LIN no-response wiper, `0xB102` anti-pinch activation above threshold count, `0xB103` matrix LED channel short, `0xB104` HVAC blower stall, `0xB105` unauthorized actuator command. Freeze frame stores LIN node address, supply voltage, motor current and ambient temperature. UDS `0x19`/`0x22` read via DoIP; `0x2F` IOControl for end-of-line actuator test requires `0x27` unlock; `0x31` RoutineControl runs anti-pinch self-check.

### 4.6 Inputs, outputs, protocols and stacks

| Direction | Signal / service | Protocol and stack | Timing / safety |
|---|---|---|---|
| In | Rain intensity, ambient lux, temperature | LIN 2.2A ISO 17987 to `ZCU-FL` | 100 ms cyclic *(illustrative)*, ASIL-B |
| In | ComfortCommand, energy budget | SOME/IP + SOME/IP-SD over TSN, MACsec, E2E | 100–300 ms *(illustrative)* |
| Out | Lighting, wiper, latch, HVAC commands | LIN 2.2A + CAN FD with CRC and frame counter | Timeout 100 ms *(illustrative)* |
| Local | Motor H-bridge, LED matrix, PTC, blower PWM | MCAL Pwm / Dio, `ECU-EN-EFUSE` SPI | Anti-pinch loop <= 20 ms *(illustrative)* |
| Diagnostic | Actuator test and fault memory | UDS ISO 14229 on LIN/CAN FD, DoIP ISO 13400 | `0x27` unlock + authenticated logging |

### 4.7 Cross-cutting paths

- **Cold start / low-voltage recovery:** non-safety comfort loads deferred until `APP-01-03` exits shed stage; defrost and exterior lighting get priority over seat and ambient lighting.
- **Zone failover:** `ZCU-FL` loss moves front lighting commands to `ZCU-FR` after peer heartbeat timeout, with matrix driver ownership interlock; tailgate is owned by `ZCU-RR` with `ZCU-RL` supervision.
- **OTA rollback:** actuator calibration map and LIN node configuration are bound to the A/B slot; rollback re-provisions wiper park and pinch thresholds before enabling motors.
- **Cyber incident:** remote comfort commands from `HPC-CENTRAL` are authenticated with MACsec and E2E; failed unlock attempts increment `ECU-SY-SEC` IDS counter and can lock `0x2F` for a cooldown *(illustrative: 60 s)*.

---

## 5. APP-01-03 — Power distribution, fuse/load shedding and low-voltage recovery

**Host / gate:** `ZCU-FL/FR/RL/RR` with `ECU-EN-EFUSE` and `ECU-EN-IBS`; **G2** + **G4** (local autonomy plus `ECU-SY-SAFE` independent safety-load gate).  
**Canonical ID anchors:** `ECU-EN-EFUSE`, `ECU-EN-IBS`, `ECU-EN-PWR`, `ECU-EN-DCDC`, `ECU-PT-HV-JB`, `ECU-SY-SAFE`, `ECU-SY-EDR`, `ECU-EN-TSUP`, `HPC-COCKPIT`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `HPC-CENTRAL`.

### 5.1 Architecture

```mermaid
flowchart LR
  subgraph SUPPLY["Low voltage supply"]
    BAT["12V battery and ECU-EN-IBS sensor"]
    DCDC["ECU-EN-DCDC HV to 12V converter"]
    EF["ECU-EN-EFUSE smart switches per zone"]
  end
  subgraph ZONAL["Zone power arbiter AUTOSAR CP"]
    MON["Voltage current and die temperature monitor"]
    SHED["Load shed priority table"]
    REC["Recovery hysteresis and inrush limiter"]
    COM["SOME/IP power status and Dem"]
  end
  subgraph CTRL["Orchestration and safety"]
    HPC["HPC-CENTRAL and ECU-EN-PWR energy budget"]
    SAFE["ECU-SY-SAFE independent safety gate"]
    EDR["ECU-SY-EDR event recorder"]
  end
  BAT -- "LIN and CAN FD voltage SOC" --> COM
  DCDC -- "Boost request" --> COM
  EF -- "Channel current and temperature SPI" --> MON
  MON --> SHED
  SHED --> COM
  COM -- "PowerState and ShedLevel" --> HPC
  HPC -- "Budget and shed policy" --> COM
  COM --> REC
  REC -- "Channel enable with slew limit" --> EF
  SAFE -- "Hardwired override for brake steering and HV contactor supply" --> EF
  SHED -- "Undervoltage or trip event" --> EDR
```

### 5.2 Decision and fail-safe flow

```mermaid
flowchart TD
  SENSE["Sample LV bus voltage and eFuse channels 10 ms illustrative"] --> VT{"Voltage above 11.0 V illustrative"}
  VT -- "No low voltage" --> ST1["Shed stage 1 comfort loads seats ambient rear entertainment"]
  ST1 --> VT2{"Voltage above 9.5 V illustrative"}
  VT2 -- "No" --> ST2["Shed stage 2 HVAC blower matrix high current non-safety loads"]
  ST2 --> VT3{"Voltage above 8.0 V illustrative and DCDC boost OK"}
  VT3 -- "No" --> SAFE["Hold only safety island brake steering SRS and HV contactor supplies"]
  SAFE --> EDR["Latch undervoltage event in ECU-SY-EDR"]
  VT3 -- "Yes" --> REC["Recovery hysteresis above 12.2 V illustrative and inrush limit"]
  REC --> RAMP["Re-enable shed loads one channel at a time"]
  VT -- "Yes" --> CUR{"Any eFuse overcurrent or thermal trip"}
  CUR -- "Yes" --> TRIP["Open affected channel latch DTC and isolate short"]
  TRIP --> PRIO{"Channel is safety priority"}
  PRIO -- "Yes" --> ALERT["Request safe stop via ECU-SY-SAFE and reduce non-safety draw"]
  PRIO -- "No" --> RAMP
  CUR -- "No" --> NOM["Publish PowerDistributionStatus nominal"]
```

### 5.3 Sequence — crank dip and low-voltage recovery

```mermaid
sequenceDiagram
  participant IBS as ECU-EN-IBS
  participant ZRR as ZCU-RR and ECU-EN-EFUSE
  participant HPC as HPC-CENTRAL and ECU-EN-PWR
  participant DCDC as ECU-EN-DCDC
  participant SAFE as ECU-SY-SAFE
  participant LOAD as Zone comfort and lighting loads
  IBS->>ZRR: LIN frame bus voltage 10.6 V illustrative crank dip
  ZRR->>HPC: SOME/IP LowVoltageWarning stage 1 candidate
  HPC->>ZRR: Approved shed list stage 1 comfort deferred
  ZRR->>LOAD: eFuse slew limited disable of deferred channels
  IBS->>ZRR: LIN frame bus voltage 9.2 V illustrative sustained dip
  ZRR->>SAFE: Request safety supply priority guard
  SAFE-->>ZRR: Hardwired safety channel gate confirmed
  ZRR->>DCDC: CAN FD boost output request
  DCDC-->>ZRR: Boost active with current limit
  IBS->>ZRR: LIN frame bus voltage 12.4 V illustrative recovered
  ZRR->>ZRR: Hysteresis timer 5 s illustrative and inrush check
  ZRR->>LOAD: Re-enable channels staggered 50 ms illustrative
  ZRR-->>HPC: PowerDistributionStatus recovered with Dem snapshot
```

### 5.4 State machine

```mermaid
stateDiagram-v2
  [*] --> NOMINAL
  NOMINAL --> CRANK_DIP: Starter or transient below 11.0 V illustrative
  CRANK_DIP --> NOMINAL: Voltage recovers within debounce
  CRANK_DIP --> SHED_STAGE_1: Sustained below 11.0 V illustrative
  SHED_STAGE_1 --> RECOVERY: Voltage above 12.2 V illustrative
  SHED_STAGE_1 --> SHED_STAGE_2: Sustained below 9.5 V illustrative
  SHED_STAGE_2 --> SAFE_PRIORITY_ONLY: Below 8.0 V illustrative or DCDC unavailable
  SHED_STAGE_2 --> RECOVERY: Voltage above 12.2 V illustrative
  SAFE_PRIORITY_ONLY --> RECOVERY: Supply restored and safety island nominal
  RECOVERY --> NOMINAL: All channels re-enabled with inrush OK
  NOMINAL --> CHANNEL_TRIP: eFuse overcurrent or thermal trip
  CHANNEL_TRIP --> RECOVERY: Fault isolated or service reset permitted
  SAFE_PRIORITY_ONLY --> SAFE_STOP: Safety supply degraded and EDR latched
```

### 5.5 Trigger, inhibit, fallback and DTC/UDS behaviour

- **Trigger conditions:** `ECU-EN-IBS` voltage below thresholds, eFuse current or die-temperature interrupt, `HPC-CENTRAL` energy budget update, ignition-off wake/timer, `ECU-EN-DCDC` boost availability change.
- **Inhibit conditions:** re-enable blocked until hysteresis timer and inrush budget satisfied, tripped short-circuit channel requires diagnostic reset after load isolation, safety-priority channels cannot be shed by `HPC-CENTRAL` policy alone, OTA flash window inhibits load re-enable.
- **Fallback / degradation:** local zone arbiter continues staged shedding if `HPC-CENTRAL` or TSN is lost; `ECU-SY-SAFE` hardwired gate preserves brake, steering, SRS and HV contactor supply; limp-home reduces non-safety loads and informs driver via `HPC-COCKPIT` telltale.
- **DTC / UDS:** illustrative DTCs `0xC001` LV undervoltage below 9.5 V, `0xC002` eFuse channel overcurrent trip, `0xC003` eFuse overtemperature derate, `0xC004` DCDC boost request rejected, `0xC005` safety supply priority gate asserted. UDS `0x19` freeze frame records voltage, shed level, channel mask and DCDC state; `0x2F` channel control and `0x14` clear require `0x27` unlock; `0x31` routine verifies eFuse self-test and inrush profile.

### 5.6 Inputs, outputs, protocols and stacks

| Direction | Signal / service | Protocol and stack | Timing / safety |
|---|---|---|---|
| In | Battery voltage, SOC, temperature | LIN 2.2A / CAN FD from `ECU-EN-IBS` | 20 ms cyclic *(illustrative)*, ASIL-B |
| In | Energy budget, shed policy, OTA guard | SOME/IP over TSN from `HPC-CENTRAL` / `ECU-EN-PWR` | 100 ms *(illustrative)* |
| Out | PowerState, ShedLevel, channel faults | SOME/IP + E2E, CAN FD to `ECU-SY-SAFE` | Event + 50 ms cyclic *(illustrative)* |
| Local | eFuse SPI control, current and temperature | Local SPI and MCAL Dio, `ECU-EN-EFUSE` | Trip reaction <= 1 ms hardware *(assumption)* |
| Safety | Hardwired safety-supply override | Direct discrete to `ECU-SY-SAFE` and safety island | Independent of Ethernet and ZCU software |

### 5.7 Cross-cutting paths

- **Cold start / low-voltage recovery:** staged shedding and staggered inrush re-enable protect 12 V battery during crank and post-crank recovery; aligns with `NFR-SDV-003` quiescent budget *(illustrative: zone <= 5 mA, vehicle <= 30 mA)*.
- **Fail-silent / limp-home:** safety-priority-only state keeps deterministic braking and steering alive while body comfort is unavailable.
- **Zone failover:** if the owning ZCU resets, `ECU-EN-EFUSE` holds last safe channel state under local hardware protection until peer ZCU or `ECU-SY-SAFE` assumes control.
- **OTA rollback:** power guard blocks activation when LV voltage or SOC is outside the update envelope *(illustrative: SOC > 30 %, LV > 12.0 V)*; rollback retains eFuse channel safety mask from the verified slot.
- **Thermal/energy arbitration:** eFuse die-temperature derate reduces channel current budget and informs `ECU-EN-TSUP` via `HPC-CENTRAL`.

---

## 6. APP-01-04 — Sensor de-noising, plausibility and local fault reaction

**Host / gate:** `ZCU-FL/FR/RL/RR` for low-rate regional body/tire/ultrasonic/battery-health sensor conditioning; **G2** with **G4** where quality flags and cross-checked sensor data feed `HPC-ADAS` and `ECU-SY-SAFE`. **Gate boundary:** G1 `ECU-PT-CMU`/`ECU-PT-BMS` cell measurements stay on `EDGE-LOCAL` (only derived health/status is exported to the ZCU); high-rate `ECU-AD-CAM-F`, `ECU-AD-CAM-R` and `ECU-AD-FR` perception streams are terminated by the ZCU front-end but processed in `HPC-ADAS` under G3 by `APP-03-01`, never in ZCU CP filtering.  
**Canonical ID anchors:** `ECU-BD-RLS`, `ECU-AD-USS`, `ECU-CH-TPMS`, `ECU-PT-CMU`, `ECU-PT-BMS`, `ECU-EN-IBS`, `ECU-AD-CAM-F`, `ECU-AD-CAM-R`, `ECU-AD-FR`, `ECU-NW-TSYNC`, `ECU-SY-SAFE`, `ECU-SY-DEM`, `ECU-SY-EDR`, `ECU-SY-SEC`, `HPC-CENTRAL`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `HPC-ADAS`.

### 6.1 Architecture

```mermaid
flowchart LR
  subgraph RAW["Low rate regional sensor sources G2"]
    RLS["ECU-BD-RLS rain and light"]
    USS["ECU-AD-USS ultrasonic array"]
    TPMS["ECU-CH-TPMS tire pressure"]
    IBS["ECU-EN-IBS battery sensor"]
  end
  subgraph EDGE["G1 edge safety sensors not ZCU conditioned"]
    CMU["ECU-PT-CMU cell monitor on EDGE-LOCAL BMS"]
    CAM["ECU-AD-CAM-F and ECU-AD-CAM-R"]
    RAD["ECU-AD-FR front and corner radar"]
  end
  subgraph ZCU["Zonal signal conditioning AUTOSAR CP"]
    FILT["Debounce median and low pass filter"]
    RANGE["Range rate-of-change and stuck-at check"]
    CORR["Temperature and supply compensation"]
    XCHK["Cross sensor plausibility vs wheel speed and gear"]
    QUAL["Quality flag and dead reckoning substitution"]
    DEM["Dem and SecOC freshness check"]
  end
  subgraph CONSUMERS["Consumers"]
    HPC["HPC-ADAS fusion and HPC-CENTRAL body"]
    SAFE["ECU-SY-SAFE and ECU-SY-EDR"]
  end
  RLS -- "LIN 2.2A" --> FILT
  USS -- "LIN or CAN FD" --> FILT
  TPMS -- "RF gateway and CAN FD" --> FILT
  IBS -- "LIN" --> FILT
  CMU -- "Health and status only over CAN FD E2E" --> DEM
  CAM -- "GMSL2 and MACsec to APP-03-01 not ZCU filter" --> HPC
  RAD -- "100BASE-T1 and MACsec to APP-03-01 not ZCU filter" --> HPC
  FILT --> RANGE
  RANGE --> CORR
  CORR --> XCHK
  XCHK --> QUAL
  DEM -- "Freshness and CRC" --> FILT
  QUAL -- "SOME/IP or DDS quality tagged signals" --> HPC
  QUAL -- "Safety fault flag" --> SAFE
```

### 6.2 Decision and fail-safe flow

```mermaid
flowchart TD
  FRAME["Sensor frame received with CRC counter and timestamp"] --> AUTH{"SecOC or frame CRC and freshness OK"}
  AUTH -- "No" --> QUAR["Quarantine frame report security or comm DTC"]
  QUAR --> SUB{"Substitution available from peer sensor or model"}
  SUB -- "Yes" --> DEG["Publish value with quality DEGRADED_SUBSTITUTED"]
  SUB -- "No" --> SILENT["Publish fail silent INVALID and inhibit dependent function"]
  AUTH -- "Yes" --> RANGE{"Within calibrated physical range and slew limit"}
  RANGE -- "No" --> STUCK{"Stuck at or drift detected over debounce"}
  STUCK -- "Yes" --> SILENT
  STUCK -- "No" --> FILT["Apply median and temperature compensation"]
  RANGE -- "Yes" --> FILT
  FILT --> XCHK{"Cross check vs wheel speed yaw or peer sensor"}
  XCHK -- "Disagreement beyond threshold illustrative" --> DEG
  XCHK -- "Consistent" --> OK["Publish quality OK with gPTP timestamp"]
  DEG --> EDR["Report Dem event and EDR snapshot"]
  SILENT --> EDR
  EDR --> SAFE["Gate safety relevant consumers via ECU-SY-SAFE"]
```

### 6.3 Sequence — sensor plausibility failure and fail-silent reaction

```mermaid
sequenceDiagram
  participant SENS as ECU-AD-USS and ECU-BD-RLS
  participant ZCU as ZCU-FL filtering and plausibility
  participant TSYNC as ECU-NW-TSYNC gPTP
  participant HPC as HPC-ADAS fusion
  participant SAFE as ECU-SY-SAFE
  participant DEM as ECU-SY-DEM
  SENS->>ZCU: LIN frame with CRC counter and raw measurement
  TSYNC-->>ZCU: gPTP timestamp epoch and sync state
  ZCU->>ZCU: Debounce 3 frames and range check illustrative
  SENS->>ZCU: Frame reports implausible constant value over 500 ms illustrative
  ZCU->>ZCU: Cross check vs vehicle speed shows disagreement
  ZCU->>HPC: SOME/IP SensorQuality flag INVALID fail silent
  ZCU->>SAFE: Safety relevant sensor loss flag
  SAFE-->>HPC: Confirm dependent ADS feature inhibited
  ZCU->>DEM: Confirm DTC with freeze frame sensor ID and voltage
  HPC->>DEM: Correlate fusion degradation event
```

### 6.4 State table — sensor quality states

| Quality state | Entry condition | Published signal behaviour | Exit / recovery |
|---|---|---|---|
| `INIT` | Boot or ZCU reset | No signal published, quality `NOT_READY` | Calibration valid and 5 valid frames *(illustrative)* |
| `OK` | Range, slew, CRC and cross-check pass | Raw filtered value + gPTP timestamp, quality `OK` | Any plausibility or auth failure |
| `NOISY_FILTERED` | Single-sample jitter above limit *(illustrative: 3 sigma)* | Median-filtered value with elevated variance | 10 consecutive clean frames *(illustrative)* |
| `DEGRADED_SUBSTITUTED` | Peer sensor or model substitution active | Substituted value with `DEGRADED` flag and confidence | Peer sensor healthy for debounce window |
| `IMPLAUSIBLE_FAIL_SILENT` | Stuck-at, drift or cross-check fail | Value withheld, quality `INVALID`, dependent feature gated | Service reset or confirmed self-test |
| `SECURITY_QUARANTINE` | SecOC/MACsec or freshness failure | Frame discarded, IDS event raised | Key resync and authenticated re-init |

### 6.5 Trigger, inhibit, fallback and DTC/UDS behaviour

- **Trigger conditions:** cyclic sensor frames *(illustrative: 10–100 ms by class)*, ignition-on calibration load, temperature change requiring offset compensation, gPTP sync state change.
- **Inhibit conditions:** uncalibrated sensor after cold start, missing timebase, SecOC freshness window violation *(illustrative: 3 frames or 60 ms)*, cross-sensor disagreement beyond calibrated envelope, sensor heating/condensation fault.
- **Fallback / degradation:** substitute from redundant peer sensor or vehicle-dynamics model with degraded quality flag; fail-silent on safety-relevant signals so fusion cannot consume stale data; inhibit dependent ADS or comfort function until recovery debounce.
- **DTC / UDS:** illustrative DTCs `0xD101` sensor no signal, `0xD102` signal implausible or stuck-at, `0xD103` cross-sensor correlation failure, `0xD104` calibration data invalid or version mismatch, `0xD105` SecOC freshness failure. UDS `0x19` freeze frame captures raw value, filtered value, temperature, supply voltage and frame counter; `0x22` reads calibration ID and quality history; `0x31` runs sensor self-test; `0x2F` sensor simulation requires `0x27` unlock.

### 6.6 Inputs, outputs, protocols and stacks

| Direction | Signal / service | Protocol and stack | Timing / safety |
|---|---|---|---|
| In | Low-rate regional sensor frames; G1 CMU/BMS health; G3 camera/radar front-end status | LIN 2.2A, CAN FD, local ADC/SPI; GMSL2/100BASE-T1 handed to `HPC-ADAS` via `APP-03-01` | 10–100 ms *(illustrative)*, CRC + counter |
| In | Common timebase | IEEE 802.1AS gPTP via `ECU-NW-TSYNC` and TSN | Sync <= 1 us *(illustrative, `NFR-SDV-002`)* |
| Out | Quality-tagged signals | SOME/IP over TSN for body, DDS for `HPC-ADAS` fusion, E2E | <= 20 ms ASIL-relevant *(illustrative)* |
| Out | Safety fault flags | CAN FD to `ECU-SY-SAFE`, Dem to `ECU-SY-DEM` | Event-driven + cyclic supervision |
| Diagnostic | Calibration and self-test | UDS ISO 14229, DoIP ISO 13400 | Authenticated write and routine control |

### 6.7 Cross-cutting paths

- **Cold start:** sensors report `NOT_READY` until warm-up and calibration validation complete; ADS feature availability is gated by `APP-03-01` and `APP-03-03`.
- **Zone failover:** when a ZCU fails, sensors physically attached to its rims become unavailable; peer fusion path reconfigures sensor set and raises `DEGRADED_SUBSTITUTED` instead of propagating stale values.
- **Cyber incident:** replayed or spoofed LIN/CAN FD sensor frames fail SecOC freshness and enter `SECURITY_QUARANTINE`, with `ECU-SY-SEC` correlation.
- **Thermal/energy arbitration:** temperature compensation prevents thermal drift misclassification; supply droop during `APP-01-03` shedding triggers temporary `DEGRADED_SUBSTITUTED` rather than false hard fault.

---

## Reality Cross-Check

- **Standards-backed:** four-zone I/O consolidation, G2/G4 placement gates, AUTOSAR CP `IoHwAb`/`Dem`/`Dio`/`Adc`/`Pwm` architecture, CAN FD (ISO 11898-1), LIN 2.2A (ISO 17987), SOME/IP and SOME/IP-SD, IEEE 802.1AS gPTP, TSN 802.1Qbv/Qci/CB, UDS ISO 14229-1, DoIP ISO 13400, SecOC/MACsec, and ISO 26262 freedom-from-interference principles are published standards and public specifications.
- **Illustrative / open calibration:** all numeric thresholds (10 ms IO task, 20 ms heartbeat, 100 ms LIN timeout, 11.0/9.5/8.0/12.2 V voltage levels, 100 N/150 N anti-pinch forces, 3-frame debounce, 1 us sync, 200 lx light threshold, 50 % blower derate, quiescent 5 mA/30 mA) and DTC hex codes are *(illustrative)* or *(assumption)* and must be calibrated against OEM HARA, load-dump/ISO 16750-2 tests, eFuse datasheets, anti-pinch regulation and HIL fault-injection campaigns.
- **Architecture-level claim:** the 153-entry catalogue is an engineering superset for ICE/HEV/BEV/SDV variants; no single production vehicle is asserted to implement every ID. See [REALITY_CHECK_REPORT.md](../../../docs/reality-check/REALITY_CHECK_REPORT.md) and [level-chain.md](../level-chain.md) for `ALG-SDV-002`, `IF-SDV-002`, `SWE1-SDV-001` and `NFR-SDV-003`.

## References

- AUTOSAR Classic Platform specifications: SWS IOC, SWS Dio, SWS Adc, SWS Pwm, SWS Dem, SWS FiM, SWS Com, SWS SecOC, SWS NM, SWS E2E Protection (autosar.org, accessed 2026-12-26).
- ISO 26262:2018 Road vehicles — Functional safety, Parts 3–6; ISO/SAE 21434:2021 Road vehicles — Cybersecurity engineering; UNECE R155 (CSMS) and R156 (SUMS) (public standards, accessed 2026-12-26).
- ISO 14229-1 (UDS), ISO 13400 (DoIP), ISO 11898-1 (CAN FD), ISO 17987 (LIN 2.2A), ISO 16750-2 (electrical loads), IEEE 802.1AS / 802.1Qbv / 802.1Qci / 802.1CB.
- Public silicon documentation: Infineon AURIX TC3x/TC4x, NXP S32K3 / S32G / S32Z, Renesas R-Car; public smart-power eFuse and intelligent battery sensor datasheets (accessed 2026-12-26).
