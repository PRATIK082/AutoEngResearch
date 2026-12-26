# MOD-04 — ADAS Control and Fail-Operational

**Level:** SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Parent:** [module-application-catalogue.md](../module-application-catalogue.md) · [sdv-architecture-overview.md](../sdv-architecture-overview.md) · [ecu-master-catalogue.md](../ecu-master-catalogue.md)  
**Related:** [domains/03-adas-autonomous-driving.md](../domains/03-adas-autonomous-driving.md) · [protocol-and-stack-matrix.md](../protocol-and-stack-matrix.md) · [vehicle-flows-and-sequence-diagrams.md](../vehicle-flows-and-sequence-diagrams.md)

---

## 1. Module charter and placement boundary

MOD-04 converts the fused world model of MOD-03 into **longitudinal and lateral motion requests**, **emergency braking and minimum-risk manoeuvres**, **low-speed automated parking**, and **independent fail-operational supervision**. The governing architectural rule is that `HPC-ADAS` computes intent, while the deterministic safety island (`ECU-AD-CTRL`, `ECU-AD-CA`, `ECU-CH-CA`, `ECU-SY-SAFE`) and the chassis edge ECUs (`ECU-CH-ESC`, `ECU-CH-BBW`, `ECU-CH-BBW-RED`, `ECU-CH-EPS`, `ECU-CH-EPB`) own actuator authority and safe state. No Ethernet-only command may be the sole path to a brake or steering actuator.

| Application | Name | Host / gate | Canonical ECU/vECU ID anchors |
|---|---|---|---|
| `APP-04-01` | Adaptive cruise, lane centering and speed/heading planning | `HPC-ADAS` / **G3** | `HPC-ADAS`, `ECU-AD-ACC`, `ECU-AD-LKA`, `ECU-AD-PLN`, `ECU-AD-SF`, `ECU-AD-TSR`, `ECU-PT-VCU`, `ECU-CH-EPS`, `ECU-CH-ESC` |
| `APP-04-02` | AEB / collision mitigation and minimum-risk manoeuvre (MRM) | `HPC-ADAS` + edge / **G3 + G1** | `HPC-ADAS`, `ECU-AD-CA`, `ECU-AD-CTRL`, `ECU-CH-CA`, `ECU-CH-ESC`, `ECU-CH-BBW`, `ECU-CH-BBW-RED`, `ECU-CH-EPS`, `ECU-SY-SAFE`, `ECU-SY-EDR` |
| `APP-04-03` | Automated/valet parking and surround-view trajectory | `HPC-ADAS` / **G3** | `HPC-ADAS`, `ECU-AD-PA`, `ECU-AD-SVC`, `ECU-AD-USS`, `ECU-AD-CAM-R`, `ECU-AD-SF`, `ECU-CH-EPS`, `ECU-CH-BBW`, `ECU-CH-EPB`, `ECU-BD-HLD-L`, `ECU-BD-HLD-R`, `HPC-COCKPIT` |
| `APP-04-04` | Fail-operational supervision, degradation and independent safety monitor | `SHARED` / **G4 + G1** | `HPC-ADAS`, `ECU-AD-CTRL`, `ECU-AD-CA`, `ECU-CH-CA`, `ECU-SY-SAFE`, `ECU-CH-BBW-RED`, `ECU-SY-EDR`, `ECU-CH-ESC`, `ECU-CH-EPS`, `ZCU-FL`, `ZCU-FR` |

Shared safety budget *(illustrative)*: sensor-to-actuator FTTI 100–150 ms for AEB/MRM, ASIL-D sub-chain from safety-island evaluator to CAN FD actuator frame <20 ms, planning cycle 20 ms, vehicle-control cycle 10 ms, watchdog supervision 50 ms. Unless explicitly attributed to a cited standard, every numeric timing, voltage, temperature, distance, probability and debounce figure in this page, including Mermaid labels, is *(illustrative)* or *(assumption)* and requires OEM HARA, SOTIF and timing calibration.

---

## 2. APP-04-01 — Adaptive cruise, lane centering and speed/heading planning

**Placement:** `HPC-ADAS`, gate **G3** (cross-zone fusion, trajectory optimisation, ODD supervision). Actuator execution is delegated over the direct ASIL-D CAN FD safety channel to `ECU-CH-ESC`, `ECU-CH-EPS` and `ECU-PT-VCU`, so **G1** governs the closed loop at the edge.

**Canonical anchors:** `HPC-ADAS`, `ECU-AD-ACC`, `ECU-AD-LKA`, `ECU-AD-PLN`, `ECU-AD-SF`, `ECU-AD-TSR`, `ECU-AD-MAP`, `ECU-CH-EPS`, `ECU-CH-ESC`, `ECU-PT-VCU`, `ECU-BD-COL`, `HPC-COCKPIT`.

### 2.1 Architecture diagram

```mermaid
flowchart TB
  subgraph ADAS_PART["HPC-ADAS ASIL-D partition"]
    SF["ECU-AD-SF world model<br/>DDS deadline 50 ms"]
    PLN["ECU-AD-PLN behaviour and trajectory"]
    ACC["ECU-AD-ACC gap and speed controller"]
    LKA["ECU-AD-LKA lateral controller"]
    ENV["Envelope and override arbiter"]
    E2E["AUTOSAR E2E Profile 5 encoder"]
    WDG["Application deadline and heartbeat monitor"]
  end
  subgraph EDGE_SAFETY["Deterministic safety island and edge"]
    MON["ECU-AD-CTRL independent plausibility"]
    ESC["ECU-CH-ESC longitudinal execution"]
    EPS["ECU-CH-EPS lateral execution"]
    VCU["ECU-PT-VCU torque and regen arbitration"]
    SAFE["ECU-SY-SAFE safe-state supervisor"]
  end
  subgraph HMI_ENERGY["Cockpit and energy interfaces"]
    CDC["ECU-IF-CDC status and tell-tales"]
    TSR["ECU-AD-TSR speed-limit advisory"]
    COL["ECU-BD-COL steering wheel override"]
    PWR["ECU-EN-PWR thermal and energy budget"]
  end
  ZFL["ZCU-FL front radar and camera aggregation"]
  ZFR["ZCU-FR corner radar aggregation"]
  SF --> PLN
  TSR --> ACC
  CDC --> ACC
  ZFL --> SF
  ZFR --> SF
  PLN --> ACC
  PLN --> LKA
  ACC --> ENV
  LKA --> ENV
  COL --> ENV
  PWR --> ENV
  ENV --> E2E
  E2E --> MON
  MON -->|"Plausible"| ESC
  MON -->|"Plausible"| EPS
  MON -->|"Plausible"| VCU
  MON -->|"Mismatch"| SAFE
  WDG --> ENV
  ESC --> CDC
  EPS --> CDC
```

### 2.2 Decision flowchart with fail-safe branch

```mermaid
flowchart TD
  IN["Receive fused target lane lead and TSR inputs"] --> GATE{"gPTP lock and ODD valid and sensors healthy"}
  GATE -- "No" --> DEG["Enter DEGRADED and notify HMI"]
  ENG{"Driver engagement switch and speed inside ODD"} -->|"No"| STBY["STANDBY with supervision only"]
  GATE -- "Yes" --> ENG
  ENG -- "Yes" --> CALC["Compute a_req and delta_req at 20 ms"]
  CALC --> OVR{"Driver brake or steering override active"}
  OVR -- "Yes" --> CANCEL["Suppress request and enter OVERRIDE"]
  OVR -- "No" --> LIM{"Within actuator and energy envelope"}
  LIM -- "No" --> CLAMP["Clamp accel and lateral jerk and flag limit"]
  CLAMP --> E2E["Encode E2E Profile 5 counter and CRC"]
  LIM -- "Yes" --> E2E
  E2E --> MON{"Safety-island plausibility and deadline OK"}
  MON -- "No" --> SAFE["Fail-safe branch abort request and issue disengage chime"]
  MON -- "Yes" --> ACT["CAN FD direct 10 ms to ESC EPS VCU"]
  ACT --> ACK{"Actuator achieved status matches request"}
  ACK -- "No" --> DEG
  ACK -- "Yes" --> ACTIVE["Maintain ACTIVE_ACC or ACTIVE_LCC"]
  DEG --> REC{"Sources recover for 500 ms"}
  REC -- "Yes" --> STBY
  REC -- "No" --> MRM["Hand over to APP-04-02 MRM"]
  SAFE --> MRM
```

### 2.3 Trigger, inhibit, fallback and diagnostic contract

| Aspect | Concrete engineering definition |
|---|---|
| Inputs and sources | `ECU-AD-SF` fused world model, lead track and lane polynomial over DDS from `HPC-ADAS`; gPTP-timestamped front radar/camera objects aggregated by `ZCU-FL` and `ZCU-FR`; `ECU-AD-TSR` speed-limit advisory; `ECU-BD-COL` driver override torque via `ZCU-FL`; `ECU-AD-DMS` driver-supervision flag from `HPC-COCKPIT`; `ECU-IF-CDC` switch and set-speed status; `ECU-EN-PWR` energy and thermal budget from `HPC-CENTRAL`. |
| Trigger conditions | ACC switch ON, gear D, `v_ego` above 30 km/h *(illustrative)*, `lead_confidence` above 0.75 *(assumption)*, gPTP offset below 1 ms *(illustrative)*, `dds_deadline_miss` false. LCC engages above 60 km/h *(illustrative)* with `lane_confidence` above 0.8 *(assumption)* and driver-supervision flag from `ECU-AD-DMS` for L2. |
| Inhibit conditions | Brake pedal >10 percent travel *(illustrative)* for >100 ms; driver steering torque >2.5 Nm *(illustrative)* for >150 ms; `tsr_speed_limit_kmh` conflict unresolved; `soc_pct` under 8 percent *(assumption)* with energy arbitration from `ECU-EN-PWR`; `hpc_adas_temp` derate above 95 degC *(illustrative)*; any `ECU-AD-SF` modality veto; OTA active on ADAS A/B slot. |
| Fallback / degradation | Loss of lead target: hold `set_speed` for 2 s *(assumption)* then disengage with amber tell-tale. Lane confidence loss: lateral request ramped to zero over 300 ms *(illustrative)* then disengage. ISOLATED sensor fault: continue ACC-only or LKA-only at reduced authority. Dual-channel or actuator rejection: hand over to `APP-04-02` MRM. |
| Outputs and signals | `a_req_mps2` clamped to -3.5..+2.0 m/s2 *(illustrative)*; `delta_req_deg` clamped to +/-3 deg *(illustrative)*; `acc_set_speed_kmh`, `acc_time_gap_s` 1.0–2.0 s *(illustrative)*; `v_target_mps`, `jerk_limit_mps3` 2.5 *(illustrative)*; `adas_status`, `override_flag`, `hmi_limit_reason`. |
| Protocols and stacks | `HPC-ADAS` AUTOSAR Adaptive Platform with DDS RTPS for world model and SOME/IP for status; CAN FD ISO 11898-1 at 2 Mbit/s data phase *(illustrative)* to safety island with AUTOSAR E2E Profile 5, CRC-16 and 4-bit rolling counter; SecOC MAC on chassis CAN FD; TSN 802.1Qbv scheduled backbone to `ZCU-FL/FR`; DoIP/UDS diagnostics via `ECU-NW-DIAG`. |
| DTC / UDS behaviour | `B1401` *(illustrative)* lead target lost >2 s; `B1402` *(illustrative)* lane confidence below threshold 3 cycles; `B1403` *(illustrative)* planning deadline overrun >50 ms; `B1304` *(illustrative)* E2E counter jump or CRC mismatch; `U0101` *(illustrative)* lost communication with `ECU-PT-VCU`. UDS `0x19` freeze-frame stores `v_ego`, `a_req`, `lane_confidence`, `gPTP_offset`; `0x2E` with `0x29` Authentication gates gap/accel calibration writes; `0x31` runs envelope self-test; `0x85` suppresses non-safety DTCs only at end-of-line. |

### 2.4 Interaction sequence

```mermaid
sequenceDiagram
  participant ZCU as ZCU-FL and ZCU-FR
  participant SF as ECU-AD-SF
  participant PLN as ECU-AD-PLN and ECU-AD-ACC
  participant MON as ECU-AD-CTRL
  participant CH as ESC and EPS and VCU
  participant HMI as HPC-COCKPIT
  ZCU->>SF: Radar objects and camera lanes with gPTP timestamp
  SF->>PLN: Fused lead track and lane polynomial over DDS
  PLN->>PLN: Check ODD time gap and speed limit and envelope
  alt Plausibility or deadline failure
    PLN->>HMI: Publish DEGRADED and limitation tell-tale
    PLN->>MON: Request controlled disengage ramp
  else Valid trajectory
    PLN->>MON: a_req and delta_req with E2E Profile 5 counter
    MON->>MON: Independent range and lateral plausibility check
    MON->>CH: CAN FD 10 ms brake accel steer and torque requests
    CH-->>MON: Achieved accel yaw and torque status
    MON->>HMI: Active status and set-speed confirmation
  end
  Note over MON,CH: Driver torque above 2.5 Nm for 150 ms cancels request before E2E encoding
```

### 2.5 Mode state machine

```mermaid
stateDiagram-v2
  [*] --> OFF
  OFF --> STANDBY: KL15 on and secure boot OK
  STANDBY --> ACTIVE_ACC: Switch on and speed above 30 km/h
  ACTIVE_ACC --> ACTIVE_LCC: Lane confidence and driver supervision OK
  ACTIVE_LCC --> ACTIVE_ACC: Lane loss with valid lead target
  ACTIVE_ACC --> OVERRIDE: Brake or steering torque override
  ACTIVE_LCC --> OVERRIDE: Brake or steering torque override
  OVERRIDE --> STANDBY: Driver releases and re-enables
  ACTIVE_ACC --> DEGRADED: Sensor timeout or energy limit
  ACTIVE_LCC --> DEGRADED: Sensor timeout or thermal derate
  DEGRADED --> STANDBY: Sources recover for 500 ms
  DEGRADED --> DISENGAGING: Recovery timeout expired
  DISENGAGING --> STANDBY: Ramp complete and no safety hazard
  DISENGAGING --> MRM_HANDOVER: Actuator rejection or L3 active
  MRM_HANDOVER --> SAFE_STOP: APP-04-02 completes stop
```

---

## 3. APP-04-02 — AEB / collision mitigation and minimum-risk manoeuvre (MRM)

**Placement:** `HPC-ADAS` + edge, gates **G3 + G1** with **G4** redundancy. Primary TTC estimation runs on `HPC-ADAS` via `ECU-CH-CA` and the `ECU-AD-CA` HPC instance (catalogue host `HPC-ADAS`, G3+G4 SHARED); an independent diverse recomputation executes in the `SAFETY-ISLAND` on `ECU-AD-CTRL` and the redundant `ECU-AD-CA` island instance with a separate power feed, clock and CAN FD transceiver, so `ECU-CH-CA` is never the sole safety-island authority.

**Canonical anchors:** `HPC-ADAS`, `ECU-AD-CA`, `ECU-AD-CTRL`, `ECU-CH-CA`, `ECU-CH-ESC`, `ECU-CH-BBW`, `ECU-CH-BBW-RED`, `ECU-CH-EPS`, `ECU-CH-EPB`, `ECU-SY-SAFE`, `ECU-SY-EDR`, `HPC-COCKPIT`.

### 3.1 Architecture diagram

```mermaid
flowchart TB
  subgraph PRIMARY["HPC-ADAS primary channel ASIL-D"]
    SEN["Raw front camera and radar tracks"]
    TTC["ECU-CH-CA and ECU-AD-CA primary TTC and collision probability"]
    AEB["AEB stage arbiter FCW partial full"]
    MRMP["MRM trajectory planner"]
    E2EP["E2E Profile 5 primary encoder"]
  end
  subgraph INDEP["SAFETY-ISLAND independent channel ASIL-D"]
    RAW["Direct sensor feed bypassing HPC"]
    VER["ECU-AD-CTRL diverse TTC recompute"]
    CHCA["ECU-AD-CA island redundant collision evaluator"]
    E2ES["E2E Profile 5 backup encoder"]
    SAFE["ECU-SY-SAFE watchdog and safe-state"]
    EDR["ECU-SY-EDR tamper-proof snapshot"]
  end
  subgraph ACT["Chassis actuator layer"]
    ESC["ECU-CH-ESC hydraulic and stability"]
    BBW["ECU-CH-BBW primary brake-by-wire"]
    BBR["ECU-CH-BBW-RED redundant brake"]
    EPS["ECU-CH-EPS steering"]
    EPB["ECU-CH-EPB parking brake"]
  end
  SEN --> TTC
  TTC --> AEB
  AEB --> MRMP
  MRMP --> E2EP
  RAW --> VER
  VER --> CHCA
  CHCA --> E2ES
  E2EP --> CHCA
  CHCA -->|"Agreement"| ESC
  CHCA -->|"Agreement"| BBW
  CHCA -->|"Primary fault"| BBR
  CHCA -->|"Straight-line MRM"| EPS
  CHCA --> EPB
  SAFE --> CHCA
  SAFE --> EDR
  ESC --> EDR
  BBW --> EDR
```

### 3.2 Decision flowchart with fail-safe branch

```mermaid
flowchart TD
  RAW["Acquire obstacle track and ego speed at 10 ms"] --> VETO{"Sensor plausibility and time sync OK"}
  VETO -- "No" --> QUAR["Quarantine faulty modality and flag degraded"]
  VETO -- "Yes" --> CALC["Primary TTC and independent TTC recompute"]
  CALC --> FCW{"TTC below 2.5 s and probability above 0.4"}
  FCW -- "No" --> ARM["ARMED monitoring only"]
  FCW -- "Yes" --> WARN["FCW visual acoustic and haptic alert"]
  WARN --> P1{"TTC below 1.5 s"}
  P1 -- "Yes" --> PARTIAL["AEB partial brake 4 m/s2"]
  P1 -- "No" --> ARM
  PARTIAL --> P2{"TTC below 0.9 s or driver no reaction"}
  P2 -- "Yes" --> FULL["AEB full brake 8 m/s2"]
  P2 -- "No" --> ARM
  FULL --> CHK{"Dual-channel agreement and actuator OK"}
  CHK -- "No" --> RED["Fail-safe branch ECU-CH-BBW-RED and ESC emergency brake"]
  CHK -- "Yes" --> STOP["Decelerate to standstill and hold EPB"]
  MRMTRIG{"HPC heartbeat loss or ODD exit or compute fault"} -->|"Yes"| MRM["MRM lateral centre plus 4 m/s2 decel"]
  QUAR --> MRMTRIG
  MRM --> ACTCHK{"Steering and braking path available"}
  ACTCHK -- "No" --> STRAIGHT["Straight-line brake only and hazard lamps"]
  ACTCHK -- "Yes" --> STOP
  RED --> SAFESTOP["SAFE_STOP and EDR snapshot"]
  STOP --> SAFESTOP
  STRAIGHT --> SAFESTOP
```

### 3.3 Trigger, inhibit, fallback and diagnostic contract

| Aspect | Concrete engineering definition |
|---|---|
| Inputs and sources | Direct front camera and radar object feed into the `SAFETY-ISLAND` bypassing `ZCU-FL`/`ZCU-FR`; `ECU-CH-CA` and `ECU-AD-CA` primary TTC and stage decision from `HPC-ADAS`; `ECU-CH-SRS` crash-deployment inhibit and `ECU-CH-EPB`/`ECU-CH-ESC` standstill feedback; `ECU-NW-TSYNC` gPTP timebase; `ECU-SY-SAFE` watchdog and independent supply status. |
| Trigger conditions | FCW when `ttc_s` below 2.5 s *(illustrative)* and collision probability above 0.4 *(assumption)*; AEB stage 1 partial decel 4.0 m/s2 *(illustrative)* below 1.5 s; stage 2 full decel 8.0 m/s2 *(illustrative)* below 0.9 s and speed above 10 km/h *(illustrative)*; VRU and crossing-object profiles use separate TTC lookup calibrated to UNECE R152. MRM triggers on `HPC-ADAS` heartbeat loss >50 ms *(illustrative)*, dual-channel disagreement, ODD exit in L3, or actuator rejection. |
| Inhibit conditions | AEB stage 2 inhibited below 10 km/h *(illustrative)* where false-positive cost dominates; inhibited on `ECU-CH-SRS` crash already deployed; inhibited if seat-belt and occupant classification path inhibits brake-only mitigation *(assumption)*; MRM lateral planning inhibited when `ECU-CH-EPS` availability false; no V2X-only AEB trigger permitted. |
| Fallback / degradation | `ECU-CH-BBW` fault → `ECU-CH-BBW-RED` plus hydraulic `ECU-CH-ESC` fallback within 20 ms *(illustrative)*. `ECU-CH-EPS` fault → straight-line braking MRM, lateral limit 0 deg. `ZCU-FL` or `ZCU-FR` loss → direct sensor feed into safety island remains supplied for at least 10 s hold-over *(assumption)*. Unrecoverable actuator loss → `SAFE_STOP`, EPB apply at standstill, hazard lamps via `ZCU-RR`, EDR snapshot. |
| Outputs and signals | `aeb_decel_req_mps2`, `mrm_decel_mps2` 4.0 *(illustrative)*, `mrm_lateral_limit_mps2` 2.0 *(illustrative)*, `ttc_s`, `collision_prob`, `mrm_state`, `standstill_flag`, `hazard_lamp_req`, `edr_trigger`, `driver_takeover_req`. |
| Protocols and stacks | Safety-island internal dual-core lockstep on AURIX-class MCU with AUTOSAR Classic Platform; CAN FD E2E Profile 5 with CRC-16, rolling counter and timeout supervision at 10 ms TX / 30 ms timeout *(illustrative)*; direct hard-wired safe-state enable to `ECU-CH-BBW-RED`; MACsec on backbone status mirroring, SecOC on chassis CAN FD; DDS best-effort advisory to `HPC-COCKPIT`; DoIP/UDS requests routed by `ECU-NW-DIAG` and `ECU-SY-DCM` with `0x29` Authentication for AEB map writes and `0x31` AEB loopback and E2E stress routine. |
| DTC / UDS behaviour | `B1411` *(illustrative)* AEB sensor veto 3 cycles; `B1412` *(illustrative)* primary-versus-independent TTC disagreement >0.3 s *(assumption)*; `B1413` *(illustrative)* MRM actuator rejection or saturation; `B1414` *(illustrative)* EDR snapshot latched; `B1433` *(illustrative)* watchdog reset. UDS `0x19` snapshot captures pre-brake speed, TTC, both channel decisions, E2E counters and supply voltage; `0x2E` + `0x29` protects AEB calibration maps; `0x14` clear is blocked while `mrm_state` is non-idle. |

### 3.4 Interaction sequence

```mermaid
sequenceDiagram
  participant RAD as Front camera and radar
  participant HPC as ECU-CH-CA and ECU-AD-CA on HPC-ADAS
  participant IND as ECU-AD-CTRL and ECU-AD-CA island channel
  participant CH as ESC BBW BBW-RED EPS
  participant EDR as ECU-SY-EDR
  participant HMI as HPC-COCKPIT
  RAD->>HPC: Raw object list and gPTP timestamp
  RAD->>IND: Direct redundant object feed
  HPC->>IND: Proposed aeb_decel_req with E2E counter
  IND->>IND: Diverse TTC recompute and cross-check
  alt Channels agree above collision threshold
    IND->>CH: CAN FD 10 ms full decel and steering centre
    CH-->>IND: Achieved decel and yaw rate
    IND->>HMI: AEB intervention tell-tale
  else Primary HPC heartbeat lost or disagreement
    IND->>CH: Independent MRM brake via BBW-RED and ESC
    IND->>HMI: Takeover and hazard status
  end
  IND->>EDR: Write timestamped pre-event snapshot
  CH-->>IND: Standstill confirmed
  IND->>CH: Hold EPB and keep hazard lamps
```

### 3.5 Mode state machine

```mermaid
stateDiagram-v2
  [*] --> ARMED
  ARMED --> FCW: TTC below 2.5 s
  FCW --> ARMED: Driver reacts and TTC increases
  FCW --> AEB_PARTIAL: TTC below 1.5 s
  AEB_PARTIAL --> AEB_FULL: TTC below 0.9 s
  AEB_PARTIAL --> ARMED: Obstacle cleared
  AEB_FULL --> SAFE_STOP: Standstill reached
  ARMED --> MRM_ACTIVE: ODD exit or HPC fault in L3
  MRM_ACTIVE --> SAFE_STOP: Controlled stop complete
  AEB_FULL --> REDUNDANT_BRAKE: BBW fault detected
  REDUNDANT_BRAKE --> SAFE_STOP: BBW-RED and ESC hold
  SAFE_STOP --> RECOVERY_INHIBIT: Latched until diagnosis
  RECOVERY_INHIBIT --> ARMED: UDS clear and ignition cycle
```

---

## 4. APP-04-03 — Automated/valet parking and surround-view trajectory

**Placement:** `HPC-ADAS`, gate **G3**; low-speed steering/brake loops close on `ECU-CH-EPS`, `ECU-CH-BBW`, `ECU-CH-EPB` under **G1**.

**Canonical anchors:** `HPC-ADAS`, `ECU-AD-PA`, `ECU-AD-SVC`, `ECU-AD-USS`, `ECU-AD-CAM-R`, `ECU-AD-FR`, `ECU-AD-SF`, `ECU-CH-EPS`, `ECU-CH-BBW`, `ECU-CH-EPB`, `ECU-BD-HLD-L`, `ECU-BD-HLD-R`, `ECU-BD-DOOR`, `ECU-IF-DKEY`, `HPC-COCKPIT`.

### 4.1 Architecture diagram

```mermaid
flowchart TB
  subgraph ZONES["Zone sensor rim"]
    USS["ECU-AD-USS 4-zone ultrasonic bank"]
    CAM["ECU-AD-CAM-R and ECU-AD-SVC surround cameras"]
    RAD["ECU-AD-FR corner radar"]
    DOOR["ECU-BD-DOOR latch and mirror status"]
  end
  subgraph ADAS["HPC-ADAS parking partition"]
    SLAM["Local SLAM and wheel odometry"]
    FUSE["ECU-AD-SF occupancy grid"]
    PA["ECU-AD-PA trajectory generator"]
    TRK["Path tracking and speed limit"]
    SAFE["Parking safety envelope"]
  end
  subgraph EXEC["Actuator safe state"]
    EPS["ECU-CH-EPS low-speed steering"]
    BBW["ECU-CH-BBW and ECU-CH-EPB"]
    HMI["HPC-COCKPIT surround view and remote status"]
    LGT["ECU-BD-HLD-L and HLD-R maneuver lamps"]
  end
  USS --> ZCU["ZCU-FL FR RL RR CAN FD and LIN"]
  CAM --> ZCU
  RAD --> ZCU
  ZCU --> FUSE
  DOOR --> ZCU
  FUSE --> SLAM
  SLAM --> PA
  PA --> TRK
  TRK --> SAFE
  SAFE --> EPS
  SAFE --> BBW
  SAFE --> HMI
  SAFE --> LGT
  DKEY["ECU-IF-DKEY authenticated command"] --> PA
```

### 4.2 Decision flowchart with fail-safe branch

```mermaid
flowchart TD
  REQ["In-car or authenticated valet park request"] --> AUTH{"Digital key and UDS security context OK"}
  AUTH -- "No" --> DENY["Deny command and log security event"]
  AUTH -- "Yes" --> PRE{"Gear P R D and speed below 5 km/h and all doors closed"}
  PRE -- "No" --> IDLE["PARK_IDLE with HMI reason"]
  PRE -- "Yes" --> INIT["SLAM init from surround view and USS"]
  INIT --> SLOT{"Free slot with clearance above 0.2 m and USS healthy"}
  SLOT -- "No" --> HALT["SAFE_HALT apply EPB and notify user"]
  SLOT -- "Yes" --> PATH["Generate trajectory at 50 ms with steering limit 1.5 Nm"]
  PATH --> MON{"Tracking error below 0.15 m and no obstacle intrusion"}
  MON -- "No" --> HOLD["OBSTACLE_HOLD brake to standstill"]
  MON -- "Yes" --> ACT["CAN FD steering and brake request"]
  ACT --> OVR{"Driver or remote cancel or USS fault"}
  OVR -- "Yes" --> SAFE["Fail-safe branch EPB hold and hazard lamps"]
  OVR -- "No" --> DONE{"Slot reached and shift to P"}
  DONE -- "Yes" --> COMP["COMPLETE and release control"]
  DONE -- "No" --> PATH
  HOLD --> RES{"Path replan available within 1 s"}
  RES -- "Yes" --> PATH
  RES -- "No" --> HALT
  SAFE --> HALT
```

### 4.3 Trigger, inhibit, fallback and diagnostic contract

| Aspect | Concrete engineering definition |
|---|---|
| Inputs and sources | `ECU-AD-USS` 4-zone ultrasonic distance bank and `ECU-AD-SVC`/`ECU-AD-CAM-R` surround views plus `ECU-AD-FR` corner radar via `ZCU-FL/FR/RL/RR`; wheel-speed odometry from `ECU-CH-ESC`; `ECU-BD-DOOR` latch and mirror status; `ECU-AD-DMS` in-cabin occupancy; `ECU-IF-DKEY` signed valet command with timestamp and nonce via `APP-06-03` and `HPC-CENTRAL`; `ECU-CH-EPB`/`ECU-CH-EPS` achieved angle and standstill feedback. |
| Trigger conditions | Ignition on or authenticated valet command from `ECU-IF-DKEY` via `APP-06-03`; `v_ego` below 5 km/h *(illustrative)*; gear P/R/D; all latches closed; `uss_fault_count` 0; `12V_battery` above 12.2 V *(illustrative)*; `HPC-ADAS` thermal below 90 degC *(illustrative)*. |
| Inhibit conditions | Any door or tailgate open; occupant or pet in-cabin detection from `ECU-AD-DMS` where fitted; more than 1 USS channel fault *(illustrative)*; surround-camera calibration invalid; wheel-speed odometry plausibility error >3 percent *(illustrative)*; remote command older than 5 s *(assumption)*; cyber quarantine or failed key revocation check; eFuse shed of `ZCU-FL` sensor group. |
| Fallback / degradation | Obstacle intrusion: brake to standstill within 200 ms *(illustrative)*, hold EPB, request path replan once; second intrusion → `SAFE_HALT` and driver confirmation. Camera occlusion: USS-and-corner-radar-only crawl below 3 km/h *(assumption)* with proximity limit 0.5 m. Zone failover: `ZCU-RL` loss removes left USS bank → inhibit automated parking rather than continue with blind side. |
| Outputs and signals | `park_path_x_y_theta`, `park_v_target_mps` max 1.5 m/s *(illustrative)*, `park_delta_req_deg` max 25 deg *(illustrative)*, `park_steer_torque_nm` max 1.5 Nm *(illustrative)*, `uss_min_dist_m`, `clearance_margin_m` 0.2 *(illustrative)*, `park_state`, `remote_session_id`. |
| Protocols and stacks | Zone CAN FD and LIN 2.2A to `ECU-AD-USS` with E2E Profile 1 and LIN checksum; 1000BASE-T1 TSN to `HPC-ADAS` with SOME/IP + SOME/IP-SD service `ParkingAssist` and DDS occupancy grid; CAN FD E2E Profile 5 steering/brake requests to `ECU-CH-EPS`/`ECU-CH-BBW`; SecOC on remote-command proxy; TLS 1.3 backend tunnel via `APP-06-01`; DoIP/UDS diagnostics and camera calibration routed by `ECU-NW-DIAG` and `ECU-SY-DCM` with `0x29` Authentication. |
| DTC / UDS behaviour | `B1421` *(illustrative)* USS channel no-response or echo implausible; `B1422` *(illustrative)* surround-view extrinsic calibration CRC invalid; `B1423` *(illustrative)* trajectory tracking error >0.15 m; `B1424` *(illustrative)* EPB hold request rejected; `U0140` *(illustrative)* lost body latch status. UDS `0x19` stores slot geometry, USS bitmask and remote-session nonce; `0x31` runs USS loopback and EPB hold test; `0x10` extended session required for calibration write. |

### 4.4 Interaction sequence

```mermaid
sequenceDiagram
  participant KEY as ECU-IF-DKEY and HPC-CENTRAL
  participant ZCU as ZCU-FL RL RR
  participant USS as ECU-AD-USS and ECU-AD-SVC
  participant PA as ECU-AD-PA on HPC-ADAS
  participant CH as ECU-CH-EPS BBW EPB
  participant HMI as HPC-COCKPIT
  KEY->>PA: Signed valet command with timestamp and nonce
  PA->>PA: Verify certificate and freshness window 5 s
  ZCU->>USS: LIN scheduled echo request and camera trigger
  USS->>PA: SOME/IP occupancy grid and USS distance bank
  PA->>PA: SLAM initialise and generate path
  alt Obstacle or door event during execution
    USS->>PA: Intrusion flag and min distance
    PA->>CH: Standstill brake and EPB hold
    PA->>HMI: PARK_HOLD reason and owner notification
  else Path clear
    PA->>CH: CAN FD steering and brake request with E2E counter
    CH-->>PA: Steering angle and standstill feedback
    PA->>HMI: Progress and surround-view overlay
  end
  PA->>KEY: Completion status and slot coordinates
```

### 4.5 Mode state table

| Mode | Entry condition | Active outputs | Exit / fail-safe |
|---|---|---|---|
| `PARK_IDLE` | No valid request or precondition false | Status only | Authenticated request + preconditions |
| `SLAM_INIT` | Authenticated request + low speed | Camera/USS fusion, odometry reset | Map confidence OK → `PATH_EXEC`; else `SAFE_HALT` |
| `PATH_EXEC` | Slot and clearance validated | 50 ms path, EPS/BBW E2E requests | Obstacle → `OBSTACLE_HOLD`; cancel → `SAFE_HALT` |
| `OBSTACLE_HOLD` | Intrusion or tracking error | Brake to zero, EPB pending | Replan within 1 s → `PATH_EXEC`; else `SAFE_HALT` |
| `PAUSE_REMOTE` | Remote user pause or connectivity loss | Hold position, session heartbeat | Re-auth within 5 s → `PATH_EXEC`; else `SAFE_HALT` |
| `SAFE_HALT` | Fail-safe branch or inhibit | EPB apply, hazard lamps, HMI/owner notice | Driver acknowledgement and new request |
| `COMPLETE` | Slot reached, gear P, EPB applied | Release authority, confirmation | Ignition/off or new request |

---

## 5. APP-04-04 — Fail-operational supervision, degradation and independent safety monitor

**Placement:** `SHARED`, gates **G4 + G1**. Primary supervision executes as an ASIL-D partition on `HPC-ADAS` alongside `ECU-CH-CA`; the independent monitor runs on `ECU-AD-CTRL` / `ECU-AD-CA` island instance / `ECU-SY-SAFE` in the `SAFETY-ISLAND` with independent KL30 branch, clock, watchdog and CAN FD channel.

**Canonical anchors:** `HPC-ADAS`, `ECU-AD-CTRL`, `ECU-AD-CA`, `ECU-CH-CA`, `ECU-SY-SAFE`, `ECU-CH-BBW-RED`, `ECU-SY-EDR`, `ECU-CH-ESC`, `ECU-CH-EPS`, `ECU-NW-TSYNC`, `ZCU-FL`, `ZCU-FR`.

### 5.1 Architecture diagram

```mermaid
flowchart TB
  subgraph HPC["HPC-ADAS partition A and B"]
    CHA["Channel A planning and control"]
    CHB["Channel B diverse recompute"]
    SUP["Local safety supervisor and heartbeat TX"]
    CRY["HSM signature and calibration hash check"]
  end
  subgraph ISLAND["SAFETY-ISLAND independent hardware"]
    MON["ECU-AD-CTRL cross-channel comparator"]
    WDG["ECU-SY-SAFE window watchdog and supply monitor"]
    RED["ECU-AD-CA island channel and ECU-CH-BBW-RED fallback path"]
    EDR["ECU-SY-EDR event recorder"]
  end
  subgraph NET["Backbone and zones"]
    TSYNC["ECU-NW-TSYNC gPTP grandmaster"]
    ZFL["ZCU-FL sensor power and eFuse"]
    ZFR["ZCU-FR sensor power and eFuse"]
    SEC["ECU-SY-SEC and ECU-NW-FW IDS"]
  end
  CHA --> SUP
  CHB --> SUP
  CRY --> SUP
  SUP -->|"10 ms heartbeat over isolated CAN FD"| MON
  TSYNC --> MON
  WDG --> MON
  MON -->|"Degradation ladder"| RED
  MON --> EDR
  ZFL --> MON
  ZFR --> MON
  SEC --> MON
  RED -->|"Direct safe-state lines"| ESC["ECU-CH-ESC and EPS and BBW"]
```

### 5.2 Decision flowchart with fail-safe branch

```mermaid
flowchart TD
  BOOT["Secure boot and calibration hash verification"] --> HASH{"A/B slot signature and both-channel hash match"}
  HASH -- "No" --> ROLL["Veto activation and trigger OTA rollback"]
  HASH -- "Yes" --> L3{"Dual channel heartbeat and gPTP and supply OK"}
  L3 -- "No" --> REDUCE["Degrade to L2 fallback and inform HMI"]
  L3 -- "Yes" --> FULL["FULL_L3 with redundant braking and steering"]
  FULL --> CMP{"Cross-channel motion delta within tolerance"}
  CMP -- "No" --> DIS["Dual-channel disagreement latch"]
  CMP -- "Yes" --> FULL
  DIS --> MRM["Invoke APP-04-02 MRM"]
  REDUCE --> ZFAIL{"Zone or power failure removes sensor group"}
  ZFAIL -- "Yes" --> L2DEG["DEGRADED_REDUNDANCY then L2_FALLBACK"]
  ZFAIL -- "No" --> RECOV{"Heartbeat and supply stable 2 s"}
  RECOV -- "Yes" --> FULL
  RECOV -- "No" --> MRM
  L2DEG --> CYB{"IDS quarantine or MACsec auth failure"}
  CYB -- "Yes" --> ISO["Isolate compromised partition keep supervisor"]
  CYB -- "No" --> MRM
  ISO --> SAFESTOP["Fail-safe branch SAFE_STOP and EDR snapshot"]
  MRM --> SAFESTOP
  ROLL --> SAFESTOP
```

### 5.3 Trigger, inhibit, fallback and diagnostic contract

| Aspect | Concrete engineering definition |
|---|---|
| Inputs and sources | `HPC-ADAS` channel A and B heartbeats, motion vectors and calibration hash over the isolated CAN FD channel; `ECU-NW-TSYNC` gPTP time; `ZCU-FL`/`ZCU-FR` sensor power and eFuse group status; `ECU-SY-SAFE` window-watchdog kicks and independent KL30 rail voltage; `ECU-SY-SEC` and `ECU-NW-FW` IDS/quarantine alerts; `ECU-SY-UCM`/`ECU-SY-BOOT` proposed A/B image hash and monotonic version counter. |
| Trigger conditions | Heartbeat at 10 ms *(illustrative)* from `HPC-ADAS` channel A and B; window watchdog 50 ms *(illustrative)*; gPTP offset supervision <1 ms *(illustrative)* with 100 ms holdover *(assumption)*; independent supply undervoltage trip at 9.0 V *(illustrative)*; calibration hash cross-check at every A/B slot activation; IDS alert ingestion from `ECU-SY-SEC`. |
| Inhibit conditions | L3 inhibited when `ECU-AD-DMS` fallback-ready flag false, when `ECU-CH-BBW-RED` availability false, when `ECU-CH-EPS` redundant power feed faulted, or during signed OTA staging; remote parking inhibited while safety supervisor is in `RECOVERY_INHIBIT`. |
| Fallback / degradation | Ladder `FULL_L3` → `DEGRADED_REDUNDANCY` → `L2_FALLBACK` → `MRM` → `SAFE_STOP`. Zone failover: loss of `ZCU-FL` removes front sensor power; supervisor forces immediate degradation and `APP-04-02` holds braking authority on `SAFETY-ISLAND`. OTA rollback: activation vetoed unless A/B signature, monotonic version counter and both-channel calibration hash agree; 3 failed boot attempts *(assumption)* revert to golden image. Cyber incident: isolate the compromised `HPC-ADAS` vECU partition via `ECU-NW-FW` while retaining `ECU-SY-SAFE` and chassis direct channel. |
| Outputs and signals | `sup_mode`, `hb_counter_a`, `hb_counter_b`, `wdg_kick_ok`, `indep_supply_v`, `cal_hash_a_b`, `balance_of_degradation`, `mrm_arm`, `safe_state_enable`, `edr_snapshot_req`. |
| Protocols and stacks | AUTOSAR CP on safety MCU with E2E Profile 5 and Profile 11 on independent CAN FD; AUTOSAR AP on `HPC-ADAS` with DDS QoS deadline and liveliness; MACsec on TSN backbone, SecOC on zone CAN FD, HSM-backed signature verification via `ECU-SY-HSM`; DoIP/UDS routed by `ECU-NW-DIAG` and `ECU-SY-DCM`; EDR storage authenticated with gPTP timestamps. |
| DTC / UDS behaviour | `B1431` *(illustrative)* heartbeat loss >50 ms; `B1432` *(illustrative)* dual-channel disagreement; `B1433` *(illustrative)* watchdog reset; `B1434` *(illustrative)* independent supply undervoltage; `B1435` *(illustrative)* E2E counter jump; `B1436` *(illustrative)* calibration hash mismatch or rollback veto. UDS `0x22` reads `sup_mode`, `cal_hash_a_b`, `gPTP_offset`; `0x31` executes independent cross-check routine; `0x19` stores freeze-frame of both channels and power rails; `0x14` requires supervisor in non-safety state. |

### 5.4 Interaction sequence

```mermaid
sequenceDiagram
  participant AP as HPC-ADAS channels A and B
  participant SUP as ECU-AD-CTRL comparator
  participant SAFE as ECU-SY-SAFE
  participant UCM as ECU-SY-UCM and ECU-SY-BOOT
  participant SEC as ECU-SY-SEC and ECU-NW-FW
  participant CH as ESC BBW BBW-RED EPS
  AP->>SUP: Heartbeat and motion vector with E2E counter every 10 ms
  SUP->>SUP: Diverse recompute and cross-channel delta check
  alt OTA A/B activation attempt
    UCM->>SUP: Proposed image hash and monotonic version
    SUP->>UCM: Veto or accept after dual-channel hash match
  else Cyber anomaly or zone loss
    SEC->>SUP: Quarantine alert and MACsec failure flag
    SUP->>SAFE: Assert degraded ladder step
  end
  alt Agreement OK
    SUP->>CH: Enable primary actuation path
  else Heartbeat loss or disagreement
    SUP->>CH: MRM brake and centre steer via BBW-RED
    SAFE->>CH: Direct safe-state lines if comparator fails
  end
  SUP->>SAFE: Timestamped fault record for EDR
```

### 5.5 Mode state machine

```mermaid
stateDiagram-v2
  [*] --> BOOT_VERIFY
  BOOT_VERIFY --> FULL_L3: Dual-channel hash and heartbeat OK
  BOOT_VERIFY --> ROLLBACK_VETO: Signature or hash mismatch
  ROLLBACK_VETO --> BOOT_VERIFY: Golden image restored
  FULL_L3 --> DEGRADED_REDUNDANCY: Single redundant channel or sensor group lost
  DEGRADED_REDUNDANCY --> L2_FALLBACK: Driver supervision confirmed
  DEGRADED_REDUNDANCY --> MRM: Recovery timeout or second fault
  L2_FALLBACK --> FULL_L3: Redundancy restored for 2 s
  L2_FALLBACK --> MRM: ODD exit or driver non-response
  FULL_L3 --> CYBER_ISOLATE: IDS quarantine or MACsec failure
  CYBER_ISOLATE --> MRM: Untrusted compute removed
  MRM --> SAFE_STOP: Standstill and EPB hold
  SAFE_STOP --> RECOVERY_INHIBIT: Fault latched
  RECOVERY_INHIBIT --> BOOT_VERIFY: Diagnostic clear and ignition cycle
```

---

## 6. Cross-cutting scenario mapping (section 3 of the catalogue)

| Scenario | Concrete path in MOD-04 | Governing applications |
|---|---|---|
| Cold start, wake/sleep and low-voltage recovery | `ECU-EN-PWR` releases the ADAS HPC branch of `PWR-LV-HPC` after `ECU-EN-IBS` confirms 12V headroom; `ECU-SY-BOOT` verifies signed A/B image and calibration hash before `ECU-AD-CTRL` enables supervision; `ECU-NW-TSYNC` must reach gPTP lock before `ECU-AD-SF` timestamps fusion; `APP-04-01` holds `STANDBY` until boot and time checks pass; low 12V or `ECU-EN-EFUSE` shed inhibits L3/parking while `ECU-SY-SAFE` and `ECU-CH-BBW-RED` remain on `PWR-LV-CRITICAL`; recovery requires `ECU-SY-EDR` fault capture and diagnostic clear | `APP-04-01`, `APP-04-02`, `APP-04-03`, `APP-04-04` |
| Fail-silent / limp-home / MRM | `ECU-AD-CTRL` detects `HPC-ADAS` heartbeat loss >50 ms, asserts `mrm_arm`, commands 4 m/s2 deceleration and lane centring via `ECU-CH-BBW-RED` and `ECU-CH-EPS`; straight-line fallback if steering unavailable; EPB hold at standstill | `APP-04-01`, `APP-04-02`, `APP-04-04` |
| Zone failover and central HPC degradation | `ZCU-FL` eFuse trip drops front radar/camera feed; `ECU-AD-SF` flags modality invalid; `APP-04-01` disengages LCC, `APP-04-04` steps down `FULL_L3` → `DEGRADED_REDUNDANCY`; safety-island direct sensor feed survives | `APP-04-01`, `APP-04-02`, `APP-04-04` |
| OTA campaign, A/B slot switch and rollback | `ECU-SY-UCM` proposes new ADAS slot; `APP-04-04` vetoes unless `cal_hash_a_b` matches across both channels; 3 failed boot attempts revert to golden image; parking functions stay inhibited until verification passes | `APP-04-03`, `APP-04-04` |
| Cyber incident, secure diagnostic unlock and key rotation | MACsec or SecOC failure or IDS quarantine on `HPC-ADAS` partition triggers `CYBER_ISOLATE` while `ECU-SY-SAFE` retains actuator authority; valet park rejects remote command on revoked certificate; UDS `0x29` unlock required for calibration | `APP-04-03`, `APP-04-04` |
| Sensor / actuator faults | Camera glare and radar timeout degrade `APP-04-01` to ACC-only; USS channel fault inhibits `APP-04-03`; `ECU-CH-BBW` fault switches `APP-04-02` to `ECU-CH-BBW-RED` plus `ECU-CH-ESC` | `APP-04-01`, `APP-04-02`, `APP-04-03` |
| Thermal derate and energy / torque arbitration | `HPC-ADAS` DVFS above 95 degC *(illustrative)* lengthens planning cycle and disables L3; `ECU-EN-PWR` torque budget clamps `a_req` in `APP-04-01`; MRM braking retains priority over regenerative braking from `ECU-PT-VCU` | `APP-04-01`, `APP-04-02`, `APP-04-04` |

---

## Reality Cross-Check

- **Standards-backed:** ISO 26262:2018 ASIL decomposition and freedom from interference between `HPC-ADAS` and `SAFETY-ISLAND`; ISO 21448:2022 SOTIF ODD and sensor-degradation handling; UNECE R152 AEBS, R157 ALKS, R155/R156 cybersecurity and software updates; AUTOSAR E2E Profile 5/11, SOME/IP, DDS, DoIP/UDS ISO 14229 and ISO 13400; IEEE 802.1AS/Qbv/Qci/CB TSN; CAN FD ISO 11898-1; LIN 2.2A ISO 17987.
- **Illustrative / assumption:** every explicit numeric threshold in this page — FTTI 100–150 ms, <20 ms safety sub-chain, 20 ms planning cycle, 10 ms control cycle, 50 ms watchdog, 1 ms gPTP offset, 2.5/1.5/0.9 s TTC stages, 4.0/8.0 m/s2 decel, 2.5 Nm override, 5 km/h parking limit, 0.2 m clearance, 12.2 V battery floor, 95 degC thermal derate, 3 boot-failure rollback count, and all `B14xx`/`U01xx` DTC codes — is *(illustrative)* or *(assumption)* pending OEM HARA, SOTIF, TARA, timing analysis and vehicle calibration.
- **Architecture reality:** `HPC-ADAS` never directly drives brake or steering motors; actuation authority stays with `ECU-CH-ESC`, `ECU-CH-BBW`, `ECU-CH-BBW-RED`, `ECU-CH-EPS` and `ECU-CH-EPB`. Production vehicles may not expose L3 or valet parking on all variants; these are architecture-level capability paths anchored to `ecu-master-catalogue.md` and [domains/03-adas-autonomous-driving.md](../domains/03-adas-autonomous-driving.md).
- **Open calibration items:** confirm ASIL decomposition and FFI evidence for shared SoC resources; calibrate TTC/probability maps against UNECE R152 and OEM SOTIF trigger conditions; measure end-to-end camera-to-brake latency on target hardware; validate hold-over storage duration for independent safety supply; finalise DTC numbering, DID/RID assignments, security levels and EDR trigger set.

## References

- ISO 26262:2018 (Road vehicles — Functional safety), Parts 3, 4, 5, 6, 8; ISO 21448:2022 (SOTIF); ISO/SAE 21434:2021 — accessed 2026-12-26.
- UNECE R152 (AEBS), R157 (ALKS), R151 (BSIS), R155 (Cybersecurity), R156 (Software Updates); Regulation (EU) 2019/2144 (GSR) — accessed 2026-12-26.
- ISO 14229-1/-7 (UDS), ISO 13400 (DoIP), ISO 11898-1/-2 (CAN FD), ISO 17987 (LIN), ISO 15031-6 (DTC convention); AUTOSAR Classic Platform, Adaptive Platform, E2E Protocol and UCM specifications — accessed 2026-12-26.
- IEEE 802.1AS (gPTP), 802.1Qbv, 802.1Qci, 802.1CB; IEEE 802.3bp (1000BASE-T1), 802.3cy (10GBASE-T1), 802.3bw (100BASE-T1) — accessed 2026-12-26.
- Public silicon and platform documentation: Infineon AURIX TC3x/TC4x, NXP S32E/S32G/S32Z, Renesas R-Car, Texas Instruments Jacinto, NVIDIA DRIVE Orin/Thor, Qualcomm Snapdragon Ride; MIPI A-PHY and GMSL/FPD-Link public interface specifications — accessed 2026-12-26.
