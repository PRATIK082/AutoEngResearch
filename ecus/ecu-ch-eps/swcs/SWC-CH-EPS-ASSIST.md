# SWC-CH-EPS-ASSIST

**Parent ECU:** `ECU-CH-EPS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-eps.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-eps.md).

### 6.2 `SWC-CH-EPS-ASSIST` — Steering-Assist Torque Control

**Inputs / outputs and scheduling:** `EPS_TorqValid` (Nm), `EPS_AngValid` (deg), `EPS_VehSpd` (km/h), `EPS_ADAS_TorqueReq` (Nm), `EPS_ADAS_Active` (bool), `EPS_AssistLimit` (Nm) from `MCTR`, `EPS_SensorHealth` from `TORQ`. Outputs `EPS_AssistTrqReq` (Nm), `EPS_ReturnTrqReq` (Nm), `EPS_AssistEnable_Magic` (`0xA55A`) and `EPS_AssistEnable_Inverse` (`0x5AA5`) dual-inverted enable, `EPS_AssistFadeSts`. Runnable `RE_AssistCtrl` at 5 ms *(illustrative)* on Core0 lockstep, WCET <= 600 us *(illustrative)*.

**Calibration ledger *(illustrative)*:** speed-breakpoint assist gain map (0–120 km/h), return-to-centre gain 0.8–2.5 Nm/deg, damping coefficient vs speed, `FADE_RAMP_MS` = 200 ms, `OVERRIDE_TORQ_NM` = 3.5 Nm, `ADAS_ASSIST_CAP_NM` = 3.0 Nm. Map interpolation uses static const tables with bounded indices.

```mermaid
flowchart LR
  TV["EPS_TorqValid"] --> GATE["Assist enable gate and sensor health"]
  SPD["EPS_VehSpd"] --> MAP["Speed dependent assist map"]
  ANG["EPS_AngValid"] --> RTC["Active return to centre and damping"]
  GATE --> MAP
  ADAS["EPS_ADAS_TorqueReq"] --> ARB["Driver ADAS torque arbitration"]
  MAP --> ARB
  ARB --> RTC
  RTC --> LIM["Assist limit clamp from MCTR"]
  LIM --> FADE["Monotonic fade out branch"]
  FADE --> DEN["Dual inverted enable magic and inverse"]
  DEN --> OUT["EPS_AssistTrqReq to MCTR"]
  GATE -->|"Sensor fail"| FADE
  ARB -->|"Driver override"| FADE
```

```mermaid
flowchart TD
  ENTRY["RE_AssistCtrl 5 ms"] --> HLT["Sensor health DUAL_OK or SINGLE_CH"]
  HLT -->|"FAIL"| FADE["Fade target to zero Nm"]
  HLT -->|"OK"| ADAS_ON["EPS_ADAS_Active true"]
  ADAS_ON -->|"Yes"| OVR["Driver torque above OVERRIDE_TORQ_NM"]
  OVR -->|"Yes"| CANCEL["Cancel ADAS request and fade ADAS torque"]
  OVR -->|"No"| ADD["Add bounded ADAS torque to assist map"]
  ADAS_ON -->|"No"| BASE["Compute driver assist map"]
  CANCEL --> BASE
  ADD --> RTC["Return to centre and damping"]
  BASE --> RTC
  RTC --> CLAMP["Clamp to EPS_AssistLimit"]
  CLAMP --> RATE["Rate limit and fade ramp"]
  RATE --> CHECK["Dual inverted enable consistency"]
  CHECK -->|"Consistent"| SEND["Write EPS_AssistTrqReq and enable"]
  CHECK -->|"Inconsistent"| FADE
  FADE --> SEND
```

```mermaid
sequenceDiagram
  participant RTE as RTE
  participant TORQ as SWC-CH-EPS-TORQ
  participant ASSIST as SWC-CH-EPS-ASSIST
  participant ADAS as SWC-CH-EPS-ADAS
  participant MCTR as SWC-CH-EPS-MCTR
  participant DEM as Dem
  RTE->>TORQ: Deliver raw dual torque and angle
  TORQ->>ASSIST: EPS_TorqValid and EPS_SensorHealth
  MCTR->>ASSIST: EPS_AssistLimit thermal and current bound
  ADAS->>ASSIST: EPS_ADAS_TorqueReq bounded request
  ASSIST->>ASSIST: Arbitrate map return damping and clamp
  ASSIST->>MCTR: EPS_AssistTrqReq plus dual inverted enable
  Note over TORQ,DEM: Fault injection sensor divergence for 30 ms illustrative
  TORQ->>ASSIST: EPS_SensorHealth FAIL
  ASSIST->>MCTR: Monotonic fade target to zero over FADE_RAMP_MS
  ASSIST->>DEM: Dem_ReportErrorStatus C0460 and red warning
  MCTR-->>RTE: Safing relay state and assist faded status
```

```mermaid
stateDiagram-v2
  [*] --> OFF
  OFF --> INIT : ignition_on
  INIT --> ASSIST_ACTIVE : self_test_ok
  INIT --> MECHANICAL_ONLY : self_test_failed
  ASSIST_ACTIVE --> ADAS_SHARED : adas_authorized
  ADAS_SHARED --> ASSIST_ACTIVE : adas_cancelled
  ADAS_SHARED --> DRIVER_OVERRIDE : driver_torque_exceeds_threshold
  DRIVER_OVERRIDE --> ASSIST_ACTIVE : override_released
  ASSIST_ACTIVE --> FADE_OUT : sensor_or_inverter_fault
  ADAS_SHARED --> FADE_OUT : sensor_or_inverter_fault
  FADE_OUT --> MECHANICAL_ONLY : assist_current_below_threshold
  MECHANICAL_ONLY --> SERVICE : diagnostic_session
  SERVICE --> INIT : key_cycle
  MECHANICAL_ONLY --> [*] : ignition_off
```

**Failure modes and DTC / UDS:** assist torque outside calibrated envelope (`C0465` *(illustrative)*), fade-out or dual-inverted enable mismatch (`C0466` *(illustrative)*), ADAS torque timeout (`U0121` *(baseline D2 code)*), return-to-centre oscillation *(illustrative)*. UDS `0x22` reads assist state and applied torque; `0x14` clears non-latched history; `0x31` verifies fade ramp on standstill bench.

---
