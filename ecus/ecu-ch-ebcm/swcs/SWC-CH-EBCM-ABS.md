# SWC-CH-EBCM-ABS

**Parent ECU:** `ECU-CH-EBCM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-ebcm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-ebcm.md).

### 6.1 `SWC-CH-EBCM-ABS` — Wheel-Speed, Slip and ABS Phase Control

**Purpose:** convert four wheel-speed pulse trains into angular velocities, select a plausibilised reference speed, estimate slip/adhesion and execute ABS full cycling with sensor-anomaly detection by 10 km/h (15 km/h when non-rotation delays verification) per UN R13-H Annex 6.

```mermaid
flowchart LR
  P1["WSS FL pulse"] --> F1["Tooth debounce and period"]
  P2["WSS FR pulse"] --> F1
  P3["WSS RL pulse"] --> F1
  P4["WSS RR pulse"] --> F1
  F1 --> OMEGA["Four wheel omega"]
  OMEGA --> REF["Reference speed select high"]
  REF --> SLIP["Slip lambda and wheel accel"]
  SLIP --> ABS["ABS inlet hold outlet dump inlet build"]
  ABS --> OUT["Port CH_WSS_1 to 4 and CH_EBCM_ABS_Active"]
```

```mermaid
flowchart TD
  START["5 ms estimation and 2 ms phase runnable"] --> TOOTH{"Pulse period within max tooth gap"}
  TOOTH -->|"NO"| OPEN["Open or short suspect debounce"]
  OPEN --> DB{"Fault persistent over calibration debounce"}
  DB -->|"YES"| DTC["Set wheel DTC C0035 to C0050 and exclude wheel"]
  DB -->|"NO"| START
  TOOTH -->|"YES"| OMEGA["Compute omega and wheel accel"]
  OMEGA --> REF{"All 4 wheels plausible"}
  REF -->|"YES"| SEL["Reference speed = max wheel speed"]
  REF -->|"NO"| FALL["Reference speed = IMU longitudinal integration plus remaining wheels"]
  SEL --> SLIP{"Slip lambda above ABS limit"}
  FALL --> SLIP
  SLIP -->|"YES"| ABS["ABS full cycling with adhesion epsilon at least 0.75"]
  SLIP -->|"NO"| NORM["Graduated service brake"]
  DTC --> SAFE["Publish degraded sensor state to HYD and SAFETY"]
  ABS --> SAFE
  NORM --> SAFE
```

```mermaid
sequenceDiagram
  autonumber
  participant ISR as WSS pulse ISR
  participant ABS as SWC CH EBCM ABS
  participant HYD as SWC CH EBCM HYD
  participant SAF as SWC CH EBCM SAFETY
  ISR->>ABS: Capture 4 wheel pulse timestamps
  ABS->>ABS: Compute omega slip and reference speed
  ABS->>HYD: Wheel slip and ABS ceiling
  Note over ISR,SAF: Inject single wheel open circuit
  ISR-->>ABS: Zero pulses beyond debounce
  ABS->>SAF: Dem C0035 wheel fault and degraded state
  SAF->>HYD: Limit ABS to remaining 3 wheels and keep base braking
```

| Aspect | Specification |
|---|---|
| Inputs | Four WSS pulses, IMU longitudinal acceleration, pressure sensor feedback, pedal demand via VFB |
| Outputs | `CH_WSS_1..4` (rad/s), `CH_EBCM_ABS_Active`, ABS ceiling and phase request to `HYD`, sensor state to `SAFETY` |
| Scheduling | 1 ms pulse ISR, 5 ms estimation, 2 ms ABS phase *(illustrative)*; WCET 1.3 ms *(illustrative)* |
| Calibration | Wheel radius, pole tooth count, slip lambda threshold, sensor-anomaly debounce, ABS low-speed inhibit 15 km/h *(illustrative)*, epsilon >= 0.75 (sourced) |
| Failure modes | WSS open/short, diameter mismatch, tooth gap dropout, pump timeout |
| DTC / UDS | `C0035`–`C0050`, `C0055`, `C1095` *(illustrative)*; `0x19`, `0x31` valve self-test in SERVICE |

**Implements:** `SWE1-EBCM-001`, `REQ-EBCM-FUN-001`, `REQ-EBCM-DIA-002`. **Status**: Approved *(pending track/HIL sign-off)*.
