# SWC-CH-EPS-TORQ

**Parent ECU:** `ECU-CH-EPS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-eps.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-eps.md).

### 6.1 `SWC-CH-EPS-TORQ` — Angle / Torque Sensor Plausibility & Redundancy

**Inputs / outputs and scheduling:** `EPS_Torq_A`, `EPS_Torq_B` (Nm), `EPS_Ang_A`, `EPS_Ang_B` (deg), `EPS_VehSpd` (km/h), `EPS_IgnSw` (bool) from RTE; outputs `EPS_TorqValid` (Nm), `EPS_AngValid` (deg), `EPS_SensorHealth` (enum: `DUAL_OK`, `SINGLE_CH`, `FAIL`), Dem events `C0460`, `C0461`, `C0462`. Runnable `RE_TorqPlaus` at 5 ms *(illustrative)* on Core0 lockstep, WCET <= 400 us *(illustrative)*.

**Calibration ledger *(illustrative)*:** `TORQ_DIV_TOL_NM` = 0.8 Nm, `ANG_DIV_TOL_DEG` = 6 deg, `DIV_DEBOUNCE_MS` = 20 ms, `ZERO_OFFSET_MAX_NM` = 0.3 Nm, `ANG_RANGE_DEG` = +-750 deg. All values require OEM sensor-characterisation sign-off.

```mermaid
flowchart LR
  TA["Torque sensor channel A"] --> ADA["Dual ADC and ratiometric check"]
  TB["Torque sensor channel B"] --> ADA
  AA["Angle sensor channel A"] --> ADA
  AB["Angle sensor channel B"] --> ADA
  ADA --> RNG["Range and sign plausibility"]
  RNG --> DIV["A B divergence test"]
  DIV --> DEB["Debounce counter"]
  DEB --> SEL["Channel selection and monotonic limit"]
  SEL --> OUT["EPS_TorqValid EPS_AngValid EPS_SensorHealth"]
  DIV -->|"Hard fault"| FAIL["Fail silent and Dem event"]
  DEB -->|"Single channel"| DEG["Degraded single channel"]
  DEG --> OUT
  FAIL --> OUT
  OUT --> DEM["Dem and fade request to ASSIST"]
```

```mermaid
flowchart TD
  START["RE_TorqPlaus 5 ms"] --> ADC_OK["ADC and reference voltage OK"]
  ADC_OK -->|"No"| F_SENS["Sensor health FAIL"]
  ADC_OK -->|"Yes"| RANGE["Torque A B and angle A B in range"]
  RANGE -->|"No"| F_SENS
  RANGE -->|"Yes"| DIV_CHK["Absolute torque diff <= TORQ_DIV_TOL_NM and angle diff <= ANG_DIV_TOL_DEG"]
  DIV_CHK -->|"Both OK"| DUAL["DUAL_OK averaged value"]
  DIV_CHK -->|"One channel out of range"| SINGLE["SINGLE_CH after DIV_DEBOUNCE_MS"]
  DIV_CHK -->|"Both channels divergent"| DB["Increment debounce counter"]
  DB -->|"Counter >= threshold"| F_SENS
  DB -->|"Counter below threshold"| DUAL
  SINGLE --> CHK2["Second channel still plausible"]
  CHK2 -->|"No"| F_SENS
  CHK2 -->|"Yes"| SINGLE_OUT["Degraded output and yellow warning"]
```

```mermaid
sequenceDiagram
  participant SA as Sensor_A_B
  participant ADC as ADC_HAL
  participant TORQ as SWC-CH-EPS-TORQ
  participant RTE as RTE
  participant ASSIST as SWC-CH-EPS-ASSIST
  participant DEM as Dem
  SA->>ADC: Ratiometric torque and angle samples
  ADC->>TORQ: EPS_Torq_A EPS_Torq_B EPS_Ang_A EPS_Ang_B
  TORQ->>TORQ: Range sign divergence and debounce check
  TORQ->>RTE: Write EPS_TorqValid EPS_SensorHealth
  RTE->>ASSIST: Deliver validated torque and angle
  Note over TORQ,DEM: Fault injection channel B stuck high illustrative
  ADC->>TORQ: Divergent channel B sample
  TORQ->>DEM: Dem_ReportErrorStatus C0460
  TORQ->>RTE: Write EPS_SensorHealth SINGLE_CH
  RTE->>ASSIST: Deliver degraded or fail silent request
  ASSIST-->>DEM: Fade out request and red warning
```

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> LEARN_ZERO : ignition_on
  LEARN_ZERO --> DUAL_OK : zero_offset_valid
  LEARN_ZERO --> SENSOR_FAIL : offset_out_of_range
  DUAL_OK --> SINGLE_CH : one_channel_divergent
  DUAL_OK --> DUAL_OK : channels_agree
  SINGLE_CH --> DUAL_OK : divergence_cleared
  SINGLE_CH --> SENSOR_FAIL : debounce_elapsed
  SENSOR_FAIL --> DUAL_OK : fault_healed_and_standstill
  SENSOR_FAIL --> FADE_REQUEST : assist_fade_required
  FADE_REQUEST --> [*] : ignition_off
```

**Failure modes and DTC / UDS:** torque A/B divergence (`C0460` *(illustrative; baseline code)*), angle A/B divergence (`C0461` *(illustrative)*), zero-point learn not performed or offset out of range (`C0462` *(illustrative)*), loss of vehicle speed (`U0100` *(illustrative)*). UDS `0x19` reads freeze-frame, `0x22` reads DID `0xF101`–`0xF104` *(illustrative)* for raw/validated torque and angle, `0x31` executes zero learn only at standstill.

---
