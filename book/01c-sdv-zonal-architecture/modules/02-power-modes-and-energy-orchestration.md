# MOD-02 — Power Modes and Energy Orchestration

**Level:** SYS.1 / SYS.2 / SWE.1 / SWE.2 / SWE.3  
**Parent:** [book/01c-sdv-zonal-architecture/README.md](../README.md) · [sdv-architecture-overview.md](../sdv-architecture-overview.md) · [module-application-catalogue.md](../module-application-catalogue.md)  
**Anchors:** [ecu-master-catalogue.md](../ecu-master-catalogue.md) · [level-chain.md](../level-chain.md) · [user-ecu-derivation-trace.md](../user-ecu-derivation-trace.md)  
**Related:** [Vehicle power modes](../../01-vehicle-ee-architecture/power-modes.md) · [docs/SDV_ZONAL_ECU_RESEARCH_SCOPE.md](../../../docs/SDV_ZONAL_ECU_RESEARCH_SCOPE.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)

---

## 1. Scope and requirement trace

MOD-02 owns vehicle-level power-mode arbitration, torque/regen arbitration, HV battery and charging energy budgeting, and thermal derate/heat-pump arbitration. It implements `ALG-SDV-003` (safety braking > driver demand > ADS demand > energy optimisation), `NFR-SDV-003` (quiescent budgets), `NFR-SDV-001` (ASIL-D FTTI independent of the Ethernet backbone), `DOM-SDV-003` (G1–G5 placement), `SF-SDV-001`/`SF-SDV-002` and `SEC-SDV-001` (update integrity guard on energy orchestration).

Placement rule: deterministic torque, regen, HV contactor and battery safety paths stay on **edge ECUs (G1 + G4)** with independent power and clock; cross-vehicle sleep/wake policy, charging session orchestration and thermal optimisation run on **`HPC-CENTRAL` (G3)** with zone-level power actuation on **`ZCU-*` (G2)**. Every numeric voltage, SOC, temperature, power and time threshold below is *(illustrative)* or *(assumption)* unless attributed to a cited standard, pending OEM HARA/TARA and calibration.

## 2. Cross-cutting scenario path map

| Cross-cutting scenario | Concrete path through MOD-02 applications |
|---|---|
| Cold start, wake/sleep and low-voltage recovery | `APP-02-01` authenticated wake, partial networking and staged boot; `APP-02-03` cold-SOC power limits; `APP-02-04` battery/cabin preconditioning; `APP-02-02` crank torque and 12 V droop clamp; `APP-02-01` interfaces with `APP-01-03` recovery |
| Fail-silent / limp-home / minimum-risk manoeuvre | `APP-02-02` driver-demand fallback, torque derate and safe stop on arbitration loss; `APP-02-03` HV contactor opening on isolation fault; `APP-02-01` `SAFE_STOP` power-mode transition |
| Zone failover and central HPC degradation | `APP-02-01` local ZCU autonomy on `HPC-CENTRAL` loss; `APP-02-02` edge-local torque arbitration independent of HPC; `APP-02-04` zone thermal cutoffs executed locally when TSN is lost |
| OTA campaign, A/B slot switch and rollback | `APP-02-01` update-mode lock and parking/battery guard; `APP-02-03` charging and HV action inhibited during flash; `APP-02-04` thermal state retained across A/B switch with rollback guard |
| Cyber incident, secure diagnostic unlock and key rotation | `APP-02-03` ISO 15118 TLS 1.3 certificate / PKI validation and SecOC charging commands; `APP-02-02` SecOC on pedal/torque CAN FD; `APP-02-01` authenticated PEPS wake and diagnostic `0x27` unlock for power-mode overrides |
| Thermal derate and energy/torque arbitration | `APP-02-04` heat-pump and coolant priority arbitration; `APP-02-02` BMS/MCU torque clamp; `APP-02-03` charge-power derate from cell temperature and grid limit |

**Handoff contracts to peer modules and backbone services:**

- **Power modes:** `APP-02-01` is the authoritative `PowerMode` publisher (`OFF`, `BOOT_VEHICLE`, `ACCESSORY`, `ACTIVE`, `DEGRADED_ZONE`, `DEGRADED_HPC`, `ZONE_AUTONOMY`, `SAFE_STOP`, `PARK`, `QUIESCENT`) to `APP-01-01`/`APP-01-03`, `APP-04-01` and `APP-07-02`; `APP-02-02` enforces drive-enable and zero-torque on `SAFE_STOP` without waiting for `HPC-CENTRAL`.
- **OTA / rollback:** `ECU-SY-OTA` and `APP-07-01` set the update guard so `APP-02-01` cannot leave `PARK`, `APP-02-03` inhibits charging/V2L and `APP-02-04` freezes non-safety thermal reconfiguration; rollback preserves verified torque maps, BMS contactor policy and thermal protection limits.
- **Diagnostics routing:** `ECU-SY-DCM` on `HPC-CENTRAL` and `ZCU-*` routes UDS `0x19`/`0x22`/`0x2F`/`0x31` over `ECU-NW-DIAG` DoIP, confirms faults in `ECU-SY-DEM` and sends power/energy freeze frames to `ECU-SY-VHM` and `ECU-SY-EDR`.
- **Security:** `APP-09-02`/`ECU-SY-PKI` supply SecOC keys and ISO 15118 TLS 1.3 contract certificates; `APP-02-01`/`APP-02-02`/`APP-02-03` reject unauthenticated wake, spoofed pedal/torque frames and invalid EVSE chains, reporting to `ECU-SY-SEC` and `APP-09-04`.
- **Thermal / failover:** `APP-02-04` thermal derate factors and `APP-02-03` charge-acceptance limits clamp `APP-02-02` torque/regen; on zone or `HPC-CENTRAL` loss, `ECU-EN-EFUSE`, `ECU-PT-VCU`, `ECU-PT-BMS` and local `ZCU-*` thermal cutoffs continue autonomously under `ECU-SY-SAFE` supervision.

---

## 3. APP-02-01 — Wake/sleep, ignition/off and power-mode state arbitration

**Host / gate:** `HPC-CENTRAL` + `ZCU-FL/FR/RL/RR`; **G3** (cross-vehicle orchestration) + **G2** (per-zone power gating), realised with `ECU-EN-PWR` as a **SHARED** supervisor; **G4** where `ECU-SY-SAFE` provides an independent safe-stop power gate.  
**Canonical ID anchors:** `HPC-CENTRAL`, `ECU-EN-PWR`, `ECU-EN-IBS`, `ECU-PT-VCU`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `ECU-BD-PEPS`, `ECU-IF-DKEY`, `ECU-NW-CGW`, `ECU-NW-SW`, `ECU-NW-TSYNC`, `ECU-NW-DIAG`, `ECU-SY-SAFE`, `ECU-SY-DCM`, `ECU-SY-EDR`, `ECU-SY-SEC`, `ECU-SY-VHM`, `ECU-SY-OTA`.

### 3.1 Architecture

```mermaid
flowchart LR
  subgraph WAKE["Wake and request sources"]
    PEPS["ECU-BD-PEPS and ECU-IF-DKEY authenticated wake"]
    TIMER["Scheduled charge and cabin preconditioning timer"]
    PNC["Partial networking CAN FD PNC vector"]
    DIAG["ECU-NW-DIAG DoIP diagnostic wake"]
  end
  subgraph ORCH["HPC-CENTRAL AUTOSAR AP power orchestration"]
    ARB["PowerModeArbiter state machine"]
    NM["Ethernet NM and SOME/IP SD lifecycle"]
    BUD["Quiescent current budget and attribution"]
    GUARD["OTA guard and parking guard"]
    DEM["Dem and power event log"]
  end
  subgraph ZONES["Zone execution AUTOSAR CP"]
    ZFL["ZCU-FL wake gating"]
    ZFR["ZCU-FR wake gating"]
    ZRL["ZCU-RL wake gating"]
    ZRR["ZCU-RR wake gating"]
    PWR["ECU-EN-PWR shared supervisor"]
  end
  subgraph SAFETY["Safety island"]
    SAFE["ECU-SY-SAFE independent safe stop power gate"]
    VCU["ECU-PT-VCU deterministic drive enable"]
  end
  PEPS --> ARB
  TIMER --> ARB
  PNC --> ZFL
  ZFL --> CGW["ECU-NW-CGW NM aggregation"]
  CGW --> NM
  DIAG --> CGW
  ARB --> GUARD
  GUARD --> NM
  ARB --> BUD
  NM -- "SOME/IP PowerMode and PNC" --> ZFL
  NM -- "SOME/IP PowerMode and PNC" --> ZFR
  NM -- "SOME/IP PowerMode and PNC" --> ZRL
  NM -- "SOME/IP PowerMode and PNC" --> ZRR
  PWR -- "Quiescent budget" --> ARB
  ARB -- "Drive enable and torque availability" --> VCU
  SAFE -- "Hardwired safe stop override" --> VCU
  ARB --> DEM
  DEM --> EDR["ECU-SY-EDR"]
```

### 3.2 Decision and fail-safe flow

```mermaid
flowchart TD
  WAKE["Wake source detected"] --> AUTH{"Wake source authenticated PEPS PNC or timer"}
  AUTH -- "No" --> IGNORE["Discard wake add IDS event and stay quiescent"]
  AUTH -- "Yes" --> OTA{"OTA campaign active and rollback guard OK"}
  OTA -- "No" --> BLOCK["Inhibit non-essential boot and report OTA guard"]
  OTA -- "Yes" --> LV{"12V voltage above 9.5 V illustrative"}
  LV -- "No" --> RECOV["Wake only ECU-EN-IBS and safety island request recovery"]
  LV -- "Yes" --> HB{"All four ZCU and HPC heartbeats OK"}
  HB -- "No" --> DEG["Enter DEGRADED_ZONE and preserve safety island supply"]
  HB -- "Yes" --> MODE{"Ignition and driver presence state"}
  MODE -- "IG_OFF" --> PARK["Enter PARK and start stay alive timer"]
  MODE -- "IG_ON" --> ACTIVE["Enter ACTIVE enable drive and comfort"]
  DEG --> SAFECHK{"Braking steering or HV path lost"}
  SAFECHK -- "Yes" --> SSTOP["ECU-SY-SAFE asserts safe stop power gate"]
  SAFECHK -- "No" --> LOCAL["Zone autonomy resume on heartbeat recovery"]
  ACTIVE --> SSTOP
  PARK --> SLEEP{"Quiescent timer expired and no wake source"}
  SLEEP -- "Yes" --> QUIESCENT["Disable PNC consumers and meet 30 mA budget illustrative"]
  SLEEP -- "No" --> PARK
```

### 3.3 Sequence — cold-start boot and ignition-off sleep

```mermaid
sequenceDiagram
  participant PEPS as ECU-BD-PEPS
  participant ZFL as ZCU-FL and ECU-NW-CGW
  participant SW as ECU-NW-SW and ECU-NW-TSYNC
  participant HPC as HPC-CENTRAL and ECU-EN-PWR
  participant SAFE as ECU-SY-SAFE
  participant ZCU as ZCU-FR ZCU-RL ZCU-RR
  participant VCU as ECU-PT-VCU
  PEPS->>ZFL: Authenticated LF UWB wake with key challenge response
  ZFL->>HPC: Ethernet NM wake with wake source attribution
  HPC->>SW: Request gPTP grandmaster sync and TSN schedule
  SW-->>HPC: Time sync valid within 1 us illustrative
  HPC->>ZCU: SOME/IP PowerMode BOOT_VEHICLE and PNC vector
  ZCU-->>HPC: ZoneHeartbeat and slot verification OK
  HPC->>SAFE: Confirm all zone and safety island heartbeats
  SAFE-->>HPC: Safety supervision gate released
  HPC->>VCU: Drive enable permitted and torque interface active
  loop Every 20 ms illustrative
    ZCU->>SAFE: ZoneHeartbeat with E2E counter
  end
  PEPS->>HPC: IG_OFF request with driver presence false
  HPC->>VCU: Drive inhibit and torque zero request
  HPC->>ZCU: SOME/IP PowerMode PARK with stay alive retention
  HPC->>HPC: Quiescent timer 600 s illustrative with no wake source
  HPC->>ZCU: Ethernet NM sleep and PNC arm
  ZCU-->>HPC: Quiescent current report within 5 mA per zone illustrative
```

### 3.4 Power-mode state machine

```mermaid
stateDiagram-v2
  [*] --> OFF
  OFF --> BOOT_VEHICLE: Authenticated wake or charge timer
  BOOT_VEHICLE --> ACCESSORY: IG_ON without drive enable
  BOOT_VEHICLE --> ACTIVE: All heartbeats OK and drive enable
  ACCESSORY --> ACTIVE: Driver ready and brake validated
  ACTIVE --> DEGRADED_ZONE: ZCU heartbeat loss or eFuse trip
  ACTIVE --> DEGRADED_HPC: HPC-CENTRAL supervisor loss
  DEGRADED_ZONE --> ACTIVE: Zone restart and state resync
  DEGRADED_HPC --> ZONE_AUTONOMY: Local power and drive policy retained
  DEGRADED_HPC --> SAFE_STOP: Safety island power gate asserted
  ZONE_AUTONOMY --> ACTIVE: Orchestration restored and state reconciled
  ACTIVE --> SAFE_STOP: Safety goal violation or EDR trigger
  DEGRADED_ZONE --> SAFE_STOP: Braking steering or HV path lost
  SAFE_STOP --> PARK: Hazard cleared and driver acknowledgement
  ACTIVE --> PARK: IG_OFF with stay alive retention
  ACCESSORY --> PARK: IG_OFF
  PARK --> QUIESCENT: Quiescent timer expired and no wake source
  QUIESCENT --> OFF: 12V below retention floor illustrative
  QUIESCENT --> BOOT_VEHICLE: Authenticated wake or scheduled charge
```

### 3.5 Trigger, inhibit, fallback and DTC/UDS behaviour

- **Trigger conditions:** authenticated PEPS/digital-key wake, PNC vector, scheduled charging/preconditioning timer, DoIP diagnostic wake, IG_ON/IG_OFF transition, heartbeat timeout *(illustrative: 3 missed frames / 60 ms)*, OTA campaign start/end, low-voltage threshold crossing.
- **Inhibit conditions:** unauthenticated wake source, `HPC-CENTRAL` or `ECU-SY-OTA` update active without parking/battery guard, LV bus below crank floor, failed A/B slot verification, safe-stop latch not cleared.
- **Fallback / degradation:** loss of `HPC-CENTRAL` moves zone wake/sleep and power gating to `ZCU-*` local NM and `ECU-EN-PWR` supervisor (`ZONE_AUTONOMY`); `ECU-SY-SAFE` hardwired gate always retains brake, steering and HV contactor supplies; safe-stop requires explicit hazard clearance before `PARK`.
- **DTC / UDS:** illustrative DTCs `0xE001` wake source authentication failure, `0xE002` zone heartbeat timeout, `0xE003` quiescent current over budget, `0xE004` power mode transition denied by OTA guard, `0xE005` safe-stop latch active. UDS `0x19` freeze frame records power mode, wake-source ID, PNC vector, voltage and zone heartbeat mask; `0x22` reads power-mode history and quiescent attribution; `0x2F` forced power-mode control requires `0x27` unlock and is disabled while driving.

### 3.6 Inputs, outputs, protocols and stacks

| Direction | Signal / service | Protocol and stack | Timing / safety |
|---|---|---|---|
| In | PEPS and digital-key wake, PNC vector | LIN/CAN FD partial networking, SecOC, `ECU-BD-PEPS` | Event-driven, ASIL-B |
| In | Battery and zone power status | SOME/IP over TSN, CAN FD from `ECU-EN-IBS` | 50–100 ms *(illustrative)* |
| Out | PowerMode, PNC vector, drive enable | SOME/IP + SOME/IP-SD, Ethernet NM, CAN FD to `ECU-PT-VCU` | Mode change <= 500 ms *(illustrative)* |
| Safety | Safe-stop gate and heartbeat | CAN FD to `ECU-SY-SAFE`, hardwired discrete | Independent of HPC and Ethernet, ASIL-D |
| Diagnostic | Mode read and service override | UDS ISO 14229, DoIP ISO 13400 via `ECU-SY-DCM` | `0x27` unlock for write/control |

### 3.7 Cross-cutting paths

- **Cold start / low-voltage recovery:** `ECU-EN-IBS` low-voltage recovery enables only the safety island and `ECU-EN-PWR` before full `BOOT_VEHICLE`; aligns with `APP-01-03` staged re-enable.
- **Fail-silent / limp-home:** on `DEGRADED_ZONE` or `DEGRADED_HPC`, drive may continue in limp-home with reduced function while `ECU-SY-SAFE` can force `SAFE_STOP`.
- **OTA rollback:** `ECU-SY-OTA` sets the update guard; power mode cannot leave `PARK` during activation, and rollback boot keeps zone PNC disabled until slots are verified (`ALG-SDV-004`).
- **Cyber incident:** replayed wake frames fail SecOC/challenge-response and are logged by `ECU-SY-SEC`; `0x27` unlock attempts for power-mode override are rate-limited and reported to `ECU-SY-VHM`.

---

## 4. APP-02-02 — Torque request and regenerative-braking arbitration

**Host / gate:** `EDGE-LOCAL` (`ECU-PT-VCU` on safety island supply) + **G1** (ASIL-D, FTTI < 20 ms *(illustrative)*) + **G4** (shared supervisor with `HPC-CENTRAL`/`HPC-ADAS` and `ECU-SY-SAFE`).  
**Canonical ID anchors:** `ECU-PT-VCU`, `ECU-PT-MCU`, `ECU-CH-ESC`, `ECU-CH-BBW`, `ECU-CH-BBW-RED`, `ECU-CH-PED`, `ECU-EN-REGEN`, `ECU-PT-BMS`, `ECU-PT-EAXLE`, `ECU-PT-AWD`, `ECU-PT-HCU`, `ECU-PT-ISG`, `HPC-ADAS`, `HPC-CENTRAL`, `ECU-SY-SAFE`, `ECU-SY-EDR`.

### 4.1 Architecture

```mermaid
flowchart LR
  subgraph REQ["Torque and brake request sources"]
    PED["ECU-CH-PED redundant pedal sensors"]
    ADS["HPC-ADAS acceleration and deceleration request"]
    OPT["HPC-CENTRAL eco and energy optimisation request"]
    TCS["ECU-CH-ESC traction and stability intervention"]
    AEB["ECU-CH-BBW and ECU-CH-BBW-RED brake demand"]
  end
  subgraph ARB["ECU-PT-VCU ASIL-D arbitration AUTOSAR CP"]
    VAL["E2E and SecOC plausibility gate"]
    PRIO["Priority and plausibility arbiter"]
    CLAMP["BMS and MCU torque and power clamp"]
    REGEN["Regen split front rear and blend with friction brake"]
    MON["Independent torque monitor and safe state"]
  end
  subgraph ACT["Deterministic actuators"]
    MCU["ECU-PT-MCU traction inverter"]
    EAX["ECU-PT-EAXLE and ECU-PT-AWD"]
    ISG["ECU-PT-ISG or ECU-PT-HCU"]
    ESC["ECU-CH-ESC and ECU-CH-BBW"]
  end
  PED -- "CAN FD dual channel E2E" --> VAL
  ADS -- "DDS to CAN FD safety gateway" --> VAL
  OPT -- "SOME/IP via HPC-CENTRAL" --> VAL
  TCS -- "CAN FD ASIL-D" --> PRIO
  AEB -- "CAN FD and direct safety channel" --> PRIO
  VAL --> PRIO
  PRIO --> CLAMP
  CLAMP --> REGEN
  REGEN -- "CAN FD E2E torque command" --> MCU
  REGEN --> EAX
  REGEN --> ISG
  REGEN -- "Friction blend request" --> ESC
  MON -- "Independent plausibility check" --> CLAMP
  MON -- "Safe state" --> SAFE["ECU-SY-SAFE and ECU-SY-EDR"]
```

### 4.2 Decision and fail-safe flow

```mermaid
flowchart TD
  SAMPLE["Cyclic 5 ms torque arbitration illustrative"] --> E2E{"All torque brake and pedal PDUs pass E2E and SecOC"}
  E2E -- "No" --> FALL["Ignore implausible source and raise Dem event"]
  E2E -- "Yes" --> SAFETY{"ESC BBW or AEB safety braking active"}
  SAFETY -- "Yes" --> PRIO_S["Priority 1 safety braking overrides all drive torque"]
  SAFETY -- "No" --> DRV{"Driver pedal plausible and active"}
  DRV -- "Yes" --> PRIO_D["Priority 2 driver demand with pedal plausibility"]
  DRV -- "No" --> ADS{"ADS request valid and ODD active"}
  ADS -- "Yes" --> PRIO_A["Priority 3 ADS demand bounded by driver override"]
  ADS -- "No" --> PRIO_E["Priority 4 energy optimisation regen or eco clamp only"]
  PRIO_S --> BLEND["Friction and regen brake blending"]
  PRIO_D --> CLAMP
  PRIO_A --> CLAMP
  PRIO_E --> CLAMP{"BMS charge power SOC temp and MCU thermal limits"}
  CLAMP -- "Limit violated" --> DERATE["Clamp torque and power report derate reason"]
  CLAMP -- "Within limits" --> OUT["Issue torque and regen commands with E2E counter"]
  DERATE --> OUT
  BLEND --> OUT
  OUT --> MON{"Independent torque monitor agrees within tolerance"}
  MON -- "No" --> SAFESTOP["Zero torque request and safe state via ECU-SY-SAFE"]
  MON -- "Yes" --> OK["Publish TorqueArbiterStatus and RegenBlendStatus"]
  FALL --> DEG{"Any valid driver or safety channel remains"}
  DEG -- "No" --> SAFESTOP
  DEG -- "Yes" --> DERATE
```

### 4.3 Sequence — ADS deceleration overridden by safety braking

```mermaid
sequenceDiagram
  participant PED as ECU-CH-PED
  participant ADS as HPC-ADAS
  participant ESC as ECU-CH-ESC and ECU-CH-BBW
  participant VCU as ECU-PT-VCU
  participant BMS as ECU-PT-BMS
  participant MCU as ECU-PT-MCU
  participant SAFE as ECU-SY-SAFE
  loop Every 5 ms illustrative
    PED->>VCU: Dual pedal position with E2E and SecOC
    ADS->>VCU: ADS acceleration request capped by ODD
    VCU->>BMS: Query charge power and cell temperature limits
    BMS-->>VCU: Regen acceptance limit kW illustrative
  end
  ESC->>VCU: Priority 1 AEB deceleration request within 10 ms illustrative
  VCU->>VCU: Override ADS and driver demand clamp regen to BMS limit
  VCU->>MCU: Negative torque command and friction blend request
  VCU->>ESC: Friction brake pressure request with E2E
  MCU-->>VCU: Actual torque and inverter temperature
  VCU->>VCU: Independent monitor compares actual versus requested
  VCU->>SAFE: Torque plausibility OK or safe state trigger
  VCU->>SAFE: EDR snapshot on override with torque source mask
```

### 4.4 State machine

```mermaid
stateDiagram-v2
  [*] --> IDLE
  IDLE --> DRIVER_TORQUE: IG_ON and pedal plausible
  DRIVER_TORQUE --> REGEN: Deceleration demand and BMS accepts charge
  REGEN --> DRIVER_TORQUE: Accelerator or low speed exit
  DRIVER_TORQUE --> ADS_TORQUE: ADS engaged with valid ODD
  ADS_TORQUE --> DRIVER_TORQUE: Driver override or ADS exit
  DRIVER_TORQUE --> SAFETY_OVERRIDE: ESC BBW or AEB intervention
  ADS_TORQUE --> SAFETY_OVERRIDE: ESC BBW or AEB intervention
  REGEN --> SAFETY_OVERRIDE: ABS activation inhibits regen
  SAFETY_OVERRIDE --> DRIVER_TORQUE: Brake released and plausibility OK
  DRIVER_TORQUE --> DERATE_LIMP: BMS MCU or thermal limit reduced
  DERATE_LIMP --> SAFE_STOP: Torque monitor mismatch or supply loss
  SAFETY_OVERRIDE --> SAFE_STOP: Braking path unavailable
  SAFE_STOP --> IDLE: Fault cleared and safe state acknowledged
```

### 4.5 Trigger, inhibit, fallback and DTC/UDS behaviour

- **Trigger conditions:** pedal sensor change, ADS longitudinal acceleration request, ESC/TCS/BBW intervention, BMS charge-power limit change, regen availability change (SOC, cell temperature, speed), gear and parking state.
- **Inhibit conditions:** regen inhibited at ABS activity, full battery SOC *(illustrative: > 98 %)*, cell temperature below charge-acceptance floor *(illustrative: < 0 C without preconditioning)*, HV contactor open, failed E2E/SecOC on any torque source, torque monitor disagreement *(illustrative: > 10 % or > 20 ms)*.
- **Fallback / degradation:** priority hierarchy `safety braking > driver demand > ADS demand > energy optimisation` (`ALG-SDV-003`) is enforced locally in `ECU-PT-VCU` without `HPC-CENTRAL`; on loss of ADS request revert to driver demand; on loss of all valid demands zero torque and engage friction braking via `ECU-CH-BBW-RED` if needed; limp-home torque cap *(illustrative: 30 %)* on BMS/MCU derate.
- **DTC / UDS:** illustrative DTCs `0xF001` torque request plausibility conflict, `0xF002` E2E or SecOC failure on brake/pedal bus, `0xF003` regen inhibited by BMS charge limit, `0xF004` independent torque monitor mismatch, `0xF005` limp-home torque derate active. Freeze frame stores requested/actual torque, priority source mask, SOC, cell temperature and vehicle speed; `0x19`/`0x22` read via UDS, `0x31` runs torque-arbitration plausibility routine under `0x27` unlock.

### 4.6 Inputs, outputs, protocols and stacks

| Direction | Signal / service | Protocol and stack | Timing / safety |
|---|---|---|---|
| In | Pedal position, wheel speed, ESC/TCS request | CAN FD, E2E Profile 4/2, SecOC, AUTOSAR CP | 5 ms cyclic *(illustrative)*, ASIL-D |
| In | ADS acceleration and energy optimisation | DDS on `HPC-ADAS` via safety gateway to CAN FD, SOME/IP on `HPC-CENTRAL` | <= 20 ms FTTI *(illustrative)* |
| In | BMS charge power, SOC, temperature, HVIL | CAN FD, ISO 15118 gate at BMS | 10 ms *(illustrative)*, ASIL-D |
| Out | Torque and regen command, friction blend | CAN FD E2E to `ECU-PT-MCU`, `ECU-PT-EAXLE`, `ECU-CH-ESC`, `ECU-CH-BBW` | <= 10–20 ms *(illustrative)* |
| Safety | Safe state and EDR evidence | Hardwired + CAN FD to `ECU-SY-SAFE` and `ECU-SY-EDR` | Independent of Ethernet |

### 4.7 Cross-cutting paths

- **Cold start / low-voltage recovery:** regen inhibited until BMS contactor closed and 12 V stable; `APP-01-03` undervoltage shed never removes `ECU-PT-VCU`, `ECU-PT-MCU` or `ECU-CH-ESC` supply.
- **Fail-silent / limp-home / MRM:** priority 1 safety braking and independent torque monitor enforce fail-safe even if `HPC-ADAS` or `HPC-CENTRAL` is silent; `ECU-SY-SAFE` can command zero torque via hardwired path.
- **Zone failover:** torque arbitration does not traverse any ZCU; CAN FD rim remains available as long as its local supply is intact.
- **OTA rollback:** `ECU-PT-VCU` A/B slot switch holds safe state during reboot with `ECU-CH-BBW-RED` maintaining braking availability; rollback reverts torque maps to the last verified calibration.
- **Thermal/energy arbitration / cyber:** BMS and MCU thermal limits clamp torque; SecOC prevents spoofed pedal/ADS torque requests from reaching the inverter.

---

## 5. APP-02-03 — HV battery state estimation, charging and energy budgeting

**Host / gate:** `EDGE-LOCAL` for `ECU-PT-BMS`, `ECU-PT-HV-JB`, `ECU-EN-OBC`, `ECU-EN-V2L`, `ECU-EN-WPT` (**G1 + G5** certified HV safety boundary); `ZCU-RR` for `ECU-EN-CCM` charge port/lock and `ZCU-FL` for `ECU-EN-SOLAR` (**G2 + G4**, with hardwired port lock and HVIL gate to `ECU-PT-HV-JB` per `R7` in [zonal-allocation-matrix.md](../zonal-allocation-matrix.md)); **`HPC-CENTRAL`** for `ECU-EN-ISO15118` session orchestration and energy budgeting (**G3**).  
**Canonical ID anchors:** `ECU-PT-BMS`, `ECU-PT-CMU`, `ECU-PT-HV-JB`, `ECU-EN-OBC`, `ECU-EN-CCM`, `ECU-EN-ISO15118`, `ECU-EN-V2L`, `ECU-EN-WPT`, `ECU-EN-SOLAR`, `HPC-CENTRAL`, `ECU-PT-VCU`, `ECU-EN-PWR`, `ECU-SY-HSM`, `ECU-SY-PKI`, `ECU-SY-SAFE`, `ECU-SY-OTA`, `ECU-SY-SEC`, `ECU-NW-FW`, `ZCU-FL`, `ZCU-RR`.

### 5.1 Architecture

```mermaid
flowchart LR
  subgraph CELL["Battery cell and HV interface"]
    CMU["ECU-PT-CMU cell monitoring slaves"]
    BMS["ECU-PT-BMS SOC SOH insulation and contactor control"]
    JB["ECU-PT-HV-JB contactors pyrofuse and HVIL"]
  end
  subgraph CHARGE["Charging and bidirectional ports"]
    CCM["ECU-EN-CCM charge port and lock"]
    OBC["ECU-EN-OBC AC onboard charger"]
    V2L["ECU-EN-V2L bidirectional inverter"]
    WPT["ECU-EN-WPT and ECU-EN-SOLAR auxiliary sources"]
  end
  subgraph ORCH["HPC-CENTRAL energy and PKI"]
    ISO["ECU-EN-ISO15118 EVCC TLS 1.3"]
    PKI["ECU-SY-HSM and ECU-SY-PKI Plug and Charge certs"]
    BUD["Energy budget propulsion cabin charging V2L"]
  end
  subgraph SAFETY["Safety and diagnostic"]
    SAFE["ECU-SY-SAFE HV safe state"]
    VCU["ECU-PT-VCU torque and regen clamp"]
  end
  CMU -- "IsoSPI or daisy chain with CRC" --> BMS
  BMS -- "CAN FD E2E and HVIL" --> JB
  BMS -- "SOC SOH charge power limits" --> VCU
  BMS -- "HV status and energy" --> BUD
  CCM -- "CAN FD SecOC and port lock" --> BMS
  CCM -- "ISO 15118-2 or -20 EVCC" --> ISO
  ISO --> PKI
  ISO -- "Charge limits and schedule" --> BUD
  BUD -- "Power allocation" --> OBC
  BUD --> V2L
  BUD --> WPT
  BMS -- "HV fault and isolation event" --> SAFE
```

### 5.2 Decision and fail-safe flow

```mermaid
flowchart TD
  INIT["HV state check and cell monitor CRC"] --> ISO_CHK{"Insulation resistance above threshold and HVIL closed"}
  ISO_CHK -- "No" --> OPEN["Open contactors and latch HV isolation DTC"]
  OPEN --> SAFE["Command safe state via ECU-SY-SAFE and EDR snapshot"]
  ISO_CHK -- "Yes" --> SOC{"Cell voltage temp and SOC within window"}
  SOC -- "No" --> LIMIT["Clamp charge discharge power and request thermal conditioning"]
  SOC -- "Yes" --> SESS{"Charging session requested"}
  SESS -- "No" --> DRIVE["HV_ACTIVE supply VCU and DCDC"]
  SESS -- "Yes" --> TLS{"ISO 15118 TLS 1.3 cert and SecOC port auth valid"}
  TLS -- "No" --> QUAR["Reject charging session log security event and keep charge contactors open"]
  TLS -- "Yes" --> GRP{"OEM grid limit and EVSE max power"}
  GRP --> ENERGY["Energy budget split propulsion cabin battery thermal and V2L"]
  ENERGY --> CUR{"Cell temp or grid power limit exceeded"}
  CUR -- "Yes" --> DERATE["Derates charge power and inform HPC-CENTRAL"]
  CUR -- "No" --> CHARGE["Close contactors precharge and charge with cyclic monitoring"]
  DERATE -- "Cell limit still violated or HV fault" --> OPEN
  LIMIT --> VCU["Send torque and regen clamp to ECU-PT-VCU"]
  LIMIT -- "Cell limit unrecoverable" --> OPEN
```

### 5.3 Sequence — Plug and Charge session with thermal derate

```mermaid
sequenceDiagram
  participant EVSE as External EVSE ISO 15118
  participant CCM as ECU-EN-CCM
  participant ISO as ECU-EN-ISO15118 and ECU-SY-PKI
  participant BMS as ECU-PT-BMS and ECU-PT-CMU
  participant HPC as HPC-CENTRAL
  participant OBC as ECU-EN-OBC
  participant SAFE as ECU-SY-SAFE
  CCM->>ISO: Plug-in detection and connector lock confirmed
  ISO->>EVSE: TLS 1.3 handshake with contract certificate from ECU-SY-HSM
  EVSE-->>ISO: Certificate valid and max grid power illustrative
  ISO->>HPC: Session authorised with EVSE power limit
  HPC->>BMS: Request permissible charge power
  BMS->>BMS: Check cell voltage temperature and insulation resistance
  BMS-->>HPC: Charge acceptance limit derated by cell temperature illustrative
  HPC->>OBC: Allocate charge power within EVSE and BMS limits
  OBC->>CCM: Precharge and contactor close sequence
  loop Every 100 ms illustrative
    CCM->>BMS: HVIL and connector temperature with SecOC
    BMS->>SAFE: Insulation and contactor weld supervision
  end
  BMS->>HPC: Cell temperature above threshold illustrative derate to 50 percent
  HPC->>OBC: Reduced charge power setpoint
  BMS->>SAFE: HV fault or weld detection would open contactors and latch EDR
```

### 5.4 State machine

```mermaid
stateDiagram-v2
  [*] --> HV_IDLE
  HV_IDLE --> PRECHARGE: HVIL closed and insulation OK
  PRECHARGE --> HV_ACTIVE: Contactors closed and precharge complete
  HV_ACTIVE --> CHARGING_AC: ISO 15118 AC session authorised
  HV_ACTIVE --> CHARGING_DC: ISO 15118 DC session authorised
  HV_ACTIVE --> V2L_DISCHARGE: Bidirectional authorisation valid
  CHARGING_AC --> DERATE_CHARGE: Cell temp or grid limit
  CHARGING_DC --> DERATE_CHARGE: Cell temp or grid limit
  DERATE_CHARGE --> HV_ACTIVE: Session end and contactors open
  DERATE_CHARGE --> HV_FAULT_OPEN: Cell limit violated isolation fault or HVIL open
  HV_ACTIVE --> HV_FAULT_OPEN: Isolation fault HVIL open or weld detected
  CHARGING_AC --> HV_FAULT_OPEN: Charge fault or auth failure
  CHARGING_DC --> HV_FAULT_OPEN: Charge fault or auth failure
  HV_FAULT_OPEN --> SERVICE: Safe state latched and EDR recorded
  HV_ACTIVE --> HV_IDLE: IG_OFF and HV shutdown complete
  SERVICE --> HV_IDLE: Service clearance and insulation retest
```

### 5.5 Trigger, inhibit, fallback and DTC/UDS behaviour

- **Trigger conditions:** plug-in/connector lock, ISO 15118 EVCC/PnC authentication, cell voltage or temperature excursion, insulation resistance drop, HVIL opening, SOC/SOH estimation update, OTA/energy-budget request.
- **Inhibit conditions:** failed TLS certificate or PKI chain, insulation below threshold *(illustrative: 500 ohm/V AC or 100 ohm/V DC per IEC 61557-8 style monitoring, OEM-calibrated)*, HVIL open, contactor weld detected, cell overvoltage/undervoltage, charging during OTA flash window, V2L while HV fault latched.
- **Fallback / degradation:** reduce AC/DC charge power in stages, disable V2L first, limit regenerative charge acceptance via `ECU-PT-VCU`, open HV contactors and request safe stop on isolation/HVIL fault; pyrofuse as last-resort HV disconnection.
- **DTC / UDS:** illustrative DTCs `0x1011` insulation resistance below limit, `0x1012` HVIL open or interlock fault, `0x1013` contactor weld detected, `0x1014` cell overvoltage or overtemperature, `0x1015` ISO 15118 TLS/PnC authentication failed, `0x1016` charge power derated. Freeze frame stores cell min/max voltage, min/max temperature, SOC, insulation resistance and HVIL state; `0x19`/`0x22` via DoIP/UDS, `0x31` insulation and contactor self-test requires `0x27` unlock and HV safety prerequisites.

### 5.6 Inputs, outputs, protocols and stacks

| Direction | Signal / service | Protocol and stack | Timing / safety |
|---|---|---|---|
| In | Cell voltages and temperatures | IsoSPI or daisy-chain cell monitor with CRC to `ECU-PT-CMU` | 10–100 ms *(illustrative)*, ASIL-D |
| In | ISO 15118 EVSE messages | ISO 15118-2 / -20 over PLC or Ethernet, TLS 1.3, X.509 via `ECU-SY-PKI` | Session handshake seconds *(assumption)*, SEC |
| In | Charge port and connector temp | CAN FD with SecOC from `ECU-EN-CCM` (ZCU-RR) | 20 ms *(illustrative)*, ASIL-D |
| Out | SOC SOH power limits and energy budget | CAN FD E2E to `ECU-PT-VCU`; SOME/IP over TSN to `HPC-CENTRAL` | 10–100 ms *(illustrative)* |
| Safety | Contactor open request and HV fault | Hardwired HVIL + CAN FD to `ECU-SY-SAFE` | Independent of Ethernet, ASIL-D |

### 5.7 Cross-cutting paths

- **Cold start:** cold-cell charge/discharge power limited until `APP-02-04` battery preconditioning; SOC estimation re-converges after rest-period open-circuit voltage measurement.
- **Fail-silent / limp-home:** BMS loss or isolation fault opens contactors and commands safe state; HV system never relies on `HPC-CENTRAL` to open contactors.
- **OTA rollback:** `ECU-SY-OTA` inhibits charging and V2L during flash, requires SOC > 30 % *(illustrative)* and parked state; `ECU-EN-ISO15118` certificate slot is bound to the A/B software slot to avoid rollback to an expired contract certificate.
- **Cyber incident:** invalid X.509 chain, replayed ISO 15118 SessionSetup or unsigned charge-port commands are rejected by `ECU-SY-HSM`/`ECU-NW-FW`, and `ECU-SY-SEC` logs the incident with certificate serial and key rotation state.
- **Thermal/energy arbitration:** BMS charge power is the hard upper bound for `APP-02-02` regen and `APP-02-04` battery heating/cooling demand.

---

## 6. APP-02-04 — Thermal derate, cabin/battery heat-pump arbitration

**Host / gate:** `ZCU-FL`, `ZCU-FR`, `ZCU-RR` for local thermal actuators (**G2**) + `HPC-CENTRAL` for `ECU-EN-TSUP` and `ECU-PT-TMS` cross-loop optimisation (**G3**); **G4** where `ECU-SY-SAFE`/edge thermal supervisors enforce independent cutoffs.  
**Canonical ID anchors:** `ECU-EN-TSUP`, `ECU-PT-TMS`, `ECU-EN-HEAT`, `ECU-EN-BTHERM`, `ECU-EN-CTHERM`, `ECU-EN-COOLP`, `ECU-BD-HVAC`, `ECU-BD-CLIM-Z`, `ZCU-FL`, `ZCU-FR`, `ZCU-RR`, `HPC-CENTRAL`, `HPC-COCKPIT`, `ECU-PT-BMS`, `ECU-PT-MCU`, `ECU-PT-VCU`, `ECU-EN-PWR`, `ECU-EN-EFUSE`, `ECU-EN-IBS`, `ECU-SY-DCM`, `ECU-SY-SAFE`.

### 6.1 Architecture

```mermaid
flowchart LR
  subgraph SENS["Thermal sensors"]
    CELLT["Cell and coolant temperature via ECU-PT-BMS"]
    CABT["Cabin ambient humidity and sun load via ZCU-FL"]
    PWR_T["MCU inverter and OBC temperature"]
  end
  subgraph ORCH["HPC-CENTRAL thermal supervisor"]
    TSUP["ECU-EN-TSUP loop arbitration"]
    TMS["ECU-PT-TMS refrigerant and coolant policy"]
    DERATE["Powertrain and charge derate advisor"]
  end
  subgraph ZONAL["Zone thermal actuation AUTOSAR CP"]
    ZFL["ZCU-FL ECU-BD-HVAC ECU-BD-CLIM-Z and ECU-EN-CTHERM PTC"]
    ZFR["ZCU-FR ECU-EN-HEAT heat pump and ECU-EN-COOLP"]
    ZRR["ZCU-RR battery thermal loop and rear climate"]
    BTH["ECU-EN-BTHERM battery loop edge supervisor"]
  end
  subgraph CONSUMER["Power consumers and limits"]
    VCU["ECU-PT-VCU torque clamp"]
    BMS["ECU-PT-BMS charge power clamp"]
    IBS["ECU-EN-IBS and ECU-EN-EFUSE power budget"]
  end
  CELLT --> TSUP
  CABT --> ZFL
  PWR_T --> TSUP
  TSUP --> TMS
  TMS --> DERATE
  TMS -- "SOME/IP heat pump and valve commands" --> ZFL
  TMS --> ZFR
  TMS --> ZRR
  BTH -- "CAN FD battery loop interlock" --> ZFR
  DERATE -- "SOME/IP derate request" --> VCU
  DERATE --> BMS
  ZFL -- "HVAC PTC power request" --> IBS
  ZFR -- "Compressor power request" --> IBS
```

### 6.2 Decision and fail-safe flow

```mermaid
flowchart TD
  INPUT["Sample cabin battery and powertrain temperatures 100 ms illustrative"] --> SAFE{"Windscreen defrost or battery safety limit active"}
  SAFE -- "Yes" --> PRIO["Priority 1 defrost and battery protection override comfort"]
  SAFE -- "No" --> COLD{"Battery below conditioning floor illustrative"}
  COLD -- "Yes" --> BATT["Priority 2 battery preconditioning from heat pump or PTC"]
  COLD -- "No" --> HOT{"Battery or inverter above derate threshold illustrative"}
  HOT -- "Yes" --> COOL["Priority 2 cooling loop max pump and radiator"]
  HOT -- "No" --> CAB["Priority 3 cabin heat pump and multi-zone comfort"]
  PRIO --> BUDGET{"LV and HV thermal power within budget"}
  BATT --> BUDGET
  COOL --> BUDGET
  CAB --> BUDGET
  BUDGET -- "No" --> SHED["Reduce PTC and comfort compressor power hold safety loops"]
  BUDGET -- "Yes" --> CMD["Issue compressor valve pump and PTC commands with E2E"]
  CMD --> VERIFY{"Actuator feedback and coolant flow plausible"}
  VERIFY -- "No" --> FALL["Local zone thermal cutoff and derate torque or charge"]
  VERIFY -- "Yes" --> OUT["Publish ThermalStatus and derate factors"]
  FALL --> DERATE["ECU-PT-VCU and ECU-PT-BMS clamp power"]
  SHED --> OUT
```

### 6.3 Sequence — cold-weather battery preconditioning and cabin defrost arbitration

```mermaid
sequenceDiagram
  participant BMS as ECU-PT-BMS
  participant HPC as HPC-CENTRAL and ECU-EN-TSUP
  participant ZFL as ZCU-FL HVAC and PTC
  participant ZFR as ZCU-FR heat pump and coolant pump
  participant ZRR as ZCU-RR rear climate
  participant IBS as ECU-EN-IBS and ECU-EN-EFUSE
  participant VCU as ECU-PT-VCU
  BMS->>HPC: Cell temperature -10 C illustrative charge power limited
  ZFL->>HPC: Windscreen fog risk and defrost request
  HPC->>HPC: Priority 1 defrost then priority 2 battery conditioning
  HPC->>IBS: Query available thermal power budget
  IBS-->>HPC: eFuse and 12V budget available illustrative
  HPC->>ZFR: SOME/IP heat pump mode battery heating and pump duty
  HPC->>ZFL: Enable defrost PTC stage 1 limited power
  HPC->>ZRR: Cabin comfort deferred until defrost cleared
  ZFR-->>HPC: Compressor speed coolant flow and temperature feedback
  BMS->>HPC: Cell temperature reaches 5 C illustrative charge acceptance increased
  HPC->>VCU: Remove cold torque derate factor
  HPC->>ZRR: Resume rear cabin comfort setpoint
  ZFL->>HPC: Defrost cleared release priority override
```

### 6.4 State machine

```mermaid
stateDiagram-v2
  [*] --> THERMAL_INIT
  THERMAL_INIT --> CABIN_HEAT: Ambient below setpoint and battery in window
  THERMAL_INIT --> CABIN_COOL: Ambient above setpoint
  THERMAL_INIT --> BATTERY_PRECONDITION: Cell temperature outside conditioning window
  CABIN_HEAT --> DEFROST_PRIORITY: Windscreen fog or ice risk
  CABIN_COOL --> DEFROST_PRIORITY: Windscreen fog risk
  BATTERY_PRECONDITION --> DEFROST_PRIORITY: Defrost safety override
  DEFROST_PRIORITY --> CABIN_HEAT: Defrost cleared and battery nominal
  DEFROST_PRIORITY --> CABIN_COOL: Defrost cleared and battery nominal
  CABIN_HEAT --> DERATE_ACTIVE: Thermal power budget exhausted
  CABIN_COOL --> DERATE_ACTIVE: Inverter or battery overtemperature
  BATTERY_PRECONDITION --> DERATE_ACTIVE: Compressor or PTC fault
  DERATE_ACTIVE --> THERMAL_FAULT_LIMIT: Actuator feedback implausible
  DERATE_ACTIVE --> CABIN_HEAT: Budget and temperatures recovered
  THERMAL_FAULT_LIMIT --> THERMAL_INIT: Fault cleared with service confirmation
```

### 6.5 Trigger, inhibit, fallback and DTC/UDS behaviour

- **Trigger conditions:** cabin setpoint or climate control request, cell/inverter temperature crossing *(illustrative: battery conditioning window 0–35 C, derate above 45 C)*, windscreen humidity/fog prediction, planned charging preconditioning timer, eFuse/LV power budget change.
- **Inhibit conditions:** refrigerant pressure out of range, coolant pump no-flow or stalled, PTC overtemperature, `ECU-EN-IBS` low-voltage shed active, compressor HV interlock open, unauthenticated SOME/IP thermal command, OTA flash window for non-safety thermal reconfiguration.
- **Fallback / degradation:** local `ZCU-*` thermal cutoff if `HPC-CENTRAL` TSN link fails; staged PTC and compressor power reduction; torque/charge derate propagated via `ECU-PT-VCU` and `ECU-PT-BMS`; defrost and battery safety loops always outrank cabin comfort.
- **DTC / UDS:** illustrative DTCs `0xD201` refrigerant pressure implausible, `0xD202` coolant pump no flow, `0xD203` PTC overtemperature cutoff, `0xD204` heat pump compressor communication timeout, `0xD205` thermal derate active due to battery temperature. UDS `0x19` freeze frame records zone, temperatures, compressor/PWM duty and power budget; `0x31` actuator and leak self-test with `0x27` unlock.

### 6.6 Inputs, outputs, protocols and stacks

| Direction | Signal / service | Protocol and stack | Timing / safety |
|---|---|---|---|
| In | Cell/inverter/cabin temperatures, humidity | CAN FD and LIN 2.2A from `ECU-PT-BMS`, `ZCU-*` | 100 ms *(illustrative)* |
| In | Thermal setpoints, charge schedule | SOME/IP over TSN from `HPC-COCKPIT` via `HPC-CENTRAL` | 200–1000 ms *(illustrative)* |
| Out | Heat pump, valve, pump, PTC commands | SOME/IP + E2E to ZCUs; CAN FD/LIN/PWM locally | 100 ms *(illustrative)*, ASIL-B |
| Out | Derate factors and thermal power request | CAN FD E2E to `ECU-PT-VCU`/`ECU-PT-BMS`; SOME/IP to `ECU-EN-PWR` | 50–100 ms *(illustrative)* |
| Diagnostic | Thermal actuator and pressure tests | UDS ISO 14229, DoIP ISO 13400 via `ECU-SY-DCM` | `0x27` unlock for control/routines |

### 6.7 Cross-cutting paths

- **Cold start / low-voltage recovery:** battery preconditioning may draw from grid before drive; during LV recovery `APP-01-03` defers PTC and blower while preserving defrost where voltage allows.
- **Fail-silent / limp-home:** loss of `ECU-EN-TSUP` leaves local zone thermal cutoffs and BMS hard temperature limits active; limp-home disables comfort heating to preserve propulsion power.
- **Zone failover:** `ZCU-FR` owns compressor and coolant pump; on `ZCU-FR` loss `ZCU-RR` battery loop and BMS independent cutoff prevent inverter/battery overtemperature.
- **OTA rollback:** thermal derate factors and setpoints are stored in the verified A/B slot; rollback must preserve battery protection limits before allowing drive or charging.
- **Cyber incident / thermal-energy arbitration:** MACsec/E2E blocks forged defrost or PTC power requests; thermal budget is arbitrated with `APP-02-02` torque and `APP-02-03` charge power through `HPC-CENTRAL`/`ECU-EN-PWR`.

---

## Reality Cross-Check

- **Standards-backed:** ISO 15118-2/-20 charging communication and TLS certificate handling, ISO 26262 ASIL-D decomposition and independent safety monitoring, AUTOSAR CP/AP service and DEM conventions, UDS ISO 14229-1, DoIP ISO 13400, SOME/IP over Automotive Ethernet/TSN, and UNECE R155/R156 update/authentication requirements are standards-backed (public standards, accessed 2026-12-26). Priority ordering of safety braking over driver and ADS torque requests follows `ALG-SDV-003` in [level-chain.md](../level-chain.md).
- **Illustrative / open calibration:** 5 ms arbitration, 10–20 ms FTTI, 20 ms heartbeats, 100 ms thermal sampling, voltage thresholds (9.5/11.0/12.2 V), SOC > 30 % update guard, SOC > 98 % regen inhibit, 0–35 C conditioning window, 45 C derate threshold, 30 % limp-home torque cap, 30 mA/5 mA quiescent budgets, 600 s stay-alive timer and all DTC hex codes are *(illustrative)* or *(assumption)*. Insulation-resistance thresholds must be aligned to the applicable HV safety standard and OEM measurement method; ISO 15118 EVSE timing and certificate provisioning require conformance test with certified chargers.
- **Architecture-level claim:** the placement of `ECU-PT-VCU`/`ECU-PT-BMS` on dedicated ASIL-D edge hardware is a design derivation, not a statement about any specific production ECU; see [REALITY_CHECK_REPORT.md](../../../docs/reality-check/REALITY_CHECK_REPORT.md).

## References

- ISO 26262:2018 Road vehicles — Functional safety, Parts 3–6; ISO/SAE 21434:2021; UNECE R155 and R156; ISO 15118-2 and ISO 15118-20 Road vehicles — Vehicle-to-Grid Communication Interface; ISO 14229-1 (UDS); ISO 13400 (DoIP).
- AUTOSAR Classic Platform and Adaptive Platform specifications: SWS Com, SWS Dem, SWS SecOC, SWS E2E, AUTOSAR AP UCM and State Management (autosar.org, accessed 2026-12-26).
- IEEE 802.1AS / 802.1Qbv / 802.1Qci (TSN), IEEE 802.3bp / 802.3ch Automotive Ethernet; public silicon documentation: Infineon AURIX TC3x/TC4x, NXP S32G/S32K3, battery monitor AFE and intelligent battery sensor datasheets (accessed 2026-12-26).
