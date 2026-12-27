# SWC-CH-ESC-MON

**Parent ECU:** `ECU-CH-ESC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-esc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-esc.md).

### 6.3 `SWC-CH-ESC-MON` — Safety Monitor and Fallback

**Purpose:** run an independent monitor path on the lockstep/secondary core that verifies `WSS` sensor plausibility, `MOD` pressure request vs pedal demand and yaw-moment direction, E2E/SecOC status, watchdog and supply health; gate every solenoid and pump enable with dual-inverted storage; and drive the regulated yellow warning plus safe-state transition. This SWC is the primary technical-safety mechanism for `SG-CH-01` / `SG-CH-02`.

```mermaid
flowchart LR
  WSS["WSS sensor state"] --> CHK["Independent plausibility checks"]
  MOD["MOD raw valve request"] --> CHK
  DIA["DIA E2E SecOC and supply status"] --> CHK
  WDG["WdgM alive supervision"] --> CHK
  CURRENT["Valve and pump current feedback"] --> CHK
  CHK --> DEC{"All ASIL D gates pass"}
  DEC -->|"YES"| DUAL["Dual inverted enable magic word"]
  DEC -->|"NO"| SAFE["De energise valves and pump"]
  DUAL --> DRV["Guarded PWM output enable"]
  SAFE --> FALL["Conventional hydraulic braking retained"]
  SAFE --> WARN["Yellow ABS ESC warning and Dem freeze frame"]
  FALL --> DRV
```

```mermaid
flowchart TD
  TOP["5 ms monitor runnable"] --> E2E{"E2E CRC counter and Data ID OK"}
  E2E -->|"NO"| FAIL["Set safe state"]
  E2E -->|"YES"| WDG{"WdgM and lockstep OK"}
  WDG -->|"NO"| FAIL
  WDG -->|"YES"| PED{"Dual pedal divergence within limit"}
  PED -->|"NO"| FAIL
  PED -->|"YES"| YAW{"ESC pressure direction reduces yaw error"}
  YAW -->|"NO"| FAIL
  YAW -->|"YES"| CUR{"Valve current within expected window"}
  CUR -->|"NO"| FAIL
  CUR -->|"YES"| THERM{"Pump thermal derate active"}
  THERM -->|"YES"| LIMIT["Inhibit pump, retain normal ABS valve control"]
  THERM -->|"NO"| PASS["Write enable=0xA55A and enable_inv=0x5AA5"]
  LIMIT --> PASS
  FAIL --> CLEAR["Write safe state and clear both enable words"]
  PASS --> OUT["Release guarded PWM to solenoid drivers"]
  CLEAR --> DEM["Dem event and yellow warning lamp"]
```

```mermaid
sequenceDiagram
  autonumber
  participant SENS as Sensors and E2E
  participant WSS as SWC CH ESC WSS
  participant MOD as SWC CH ESC MOD
  participant MON as SWC CH ESC MON
  participant DIA as SWC CH ESC DIA
  participant DRV as Solenoid drivers
  WSS->>MOD: Slip and yaw error
  MOD->>MON: Raw valve and pump request
  SENS->>DIA: E2E protected PDU
  DIA->>MON: E2E status and SecOC status
  MON->>MON: Independent yaw direction and pedal plausibility check
  MON->>DRV: Dual inverted enable plus guarded PWM
  DRV-->>MON: Valve current feedback
  Note over SENS,DRV: Inject yaw IMU CRC error and loss of SecOC freshness
  DIA->>MON: E2E FAIL and SecOC FAIL
  MON->>DRV: Clear enable words and de energise valves
  MON->>DIA: Request Dem C1145 and yellow warning
  DIA->>DIA: Freeze frame and EDR safety snapshot
  Note over MON,DRV: Driver pedal remains mechanically or hydraulically connected
```

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> ARMED: Power on self test and E2E healthy
  INIT --> DEGRADED: Self test failure
  ARMED --> MONITORING: Guarded hydraulic modulation enabled
  MONITORING --> MONITORING: Dual inverted enable word refreshed each cycle
  MONITORING --> DEGRADED: Sensor or E2E fault detected within FTTI
  MONITORING --> SAFE_STATE: Valve current or yaw direction fault
  DEGRADED --> MONITORING: Fault cleared and diagnostic reset pass
  DEGRADED --> SAFE_STATE: Second independent fault
  SAFE_STATE --> SERVICE: Fault confirmed and workshop repair
  SERVICE --> INIT: Authenticated repair and ignition cycle
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_ESC_RawValveReq_1..8`, `CH_ESC_PumpReq` | duty %, bool | Internal VFB from `MOD` | 2–5 ms *(illustrative)* |
| In | `CH_ESC_SensorState`, `CH_E2E_Status`, `CH_SecOC_Status`, `CH_Pwr_Status` | bitfields | From `WSS` / `DIA` / HW | 5 ms *(illustrative)* |
| In | `CH_ValveCurrent_1..8`, `CH_PumpCurrent`, `WdgM_Mode` | A, enum | MCAL ADC / WdgM | 1–5 ms *(illustrative)* |
| Out | `CH_ESC_Enable`, `CH_ESC_EnableInv`, `CH_ESC_PWM_1..8` | 0xA55A / 0x5AA5, duty % | Dual-inverted storage + hardware monitor | 2–5 ms *(illustrative)* |
| Out | `CH_ESC_WarningLamp`, `CH_ESC_SafeState`, `CH_Dem_EventReq` | bool, enum, event | Dem/FiM via `DIA` | Event / 5 ms *(illustrative)* |

**Scheduling & calibration:** `Task_Mon` 5 ms on independent monitor core *(illustrative)*, WCET 0.8 ms *(illustrative)*; watchdog alive/timeout window 10–20 ms *(illustrative)*; valve current window and current-sense debounce *(illustrative)*; yaw-direction plausibility gain margins *(illustrative)*; warning-lamp activation obeying UN R13-H Annex 6 §4.1.

**Failure modes and DTC / UDS** *(hex codes illustrative)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Monitor core / lockstep mismatch | Hardware lockstep and WdgM | Hardware reset, valves de-energised, passive hydraulic braking | `B1342` ECU internal fault |
| E2E or SecOC integrity violation on ADAS channel | CRC/counter/Data ID or MAC/freshness fail | Cancel ADAS request, keep ESC active for driver braking | `U0100`, `U0121`, `C1A10` *(illustrative)* |
| Supply undervoltage / eFuse trip | Rail supervision | Fail-silent modulation, yellow warning, preserve critical feed to backup path | `C1A00` *(illustrative)*, `0x19` |
| Valve current feedback mismatch | Current window violation > debounce | De-energise affected circuit, conventional braking | `C1070`–`C1099` |
