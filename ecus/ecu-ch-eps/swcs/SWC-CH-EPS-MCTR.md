# SWC-CH-EPS-MCTR

**Parent ECU:** `ECU-CH-EPS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-eps.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-eps.md).

### 6.3 `SWC-CH-EPS-MCTR` — Motor Current, Inverter & Thermal Protection

**Inputs / outputs and scheduling:** `EPS_AssistTrqReq` (Nm), dual-inverted enable from `ASSIST`, `EPS_MtrCur_U/V/W` (A), `EPS_DcLinkV` (V), `EPS_MtrTemp` (C), `EPS_InverterTemp` (C), `EPS_SafingSts` (bool). Outputs `EPS_PWM_Duty_UVW` (%), `EPS_SafingRelayCmd` dual-inverted, `EPS_AssistLimit` (Nm), `EPS_ThermalDerate` (enum). Runnable `RE_MotorCtrl` at 2 ms *(illustrative)* on Core1 lockstep, WCET <= 350 us *(illustrative)*; hardware desat and overcurrent trip runs asynchronously outside software.

**Calibration ledger *(illustrative)*:** peak phase current 80 A, continuous current derate start 105 C junction, hardware safing trip 150 C, current PI gains, shunt offset trim, low-voltage assist clamp below 9 V.

```mermaid
flowchart LR
  TRQ["EPS_AssistTrqReq"] --> T2I["Torque to current command"]
  CUR["Phase current shunts U V W"] --> PL["Phase current plausibility and sum error"]
  T2I --> PI["Field oriented current PI and SVM"]
  PL --> PI
  PI --> CHK["Overcurrent desat and DC link check"]
  VTH["Voltage and temperature sensors"] --> TH["Thermal and voltage derate"]
  TH --> LIM["Assist limit feedback to ASSIST"]
  CHK -->|"OK"| PWM["PWM gate enable"]
  CHK -->|"Fault"| TRIP["Independent hardware safing relay open"]
  TRIP --> SAFE["Zero torque and mechanical linkage"]
  PWM --> MTR["Three phase assist motor"]
```

```mermaid
flowchart TD
  START["RE_MotorCtrl 2 ms"] --> EN["Dual inverted enable valid"]
  EN -->|"No"| TRIP["Open safing relay and zero PWM"]
  EN -->|"Yes"| SUM["Phase current sum near zero and shunts plausible"]
  SUM -->|"No"| TRIP
  SUM -->|"Yes"| DESAT["Desat flag clear and DC link in range"]
  DESAT -->|"No"| TRIP
  DESAT -->|"Yes"| TEMP["Junction temp below derate start"]
  TEMP -->|"No"| DER["Compute thermal derate and reduced assist limit"]
  TEMP -->|"Yes"| NOM["Nominal torque to current PI"]
  DER --> CLAMP["Clamp torque request to reduced limit"]
  NOM --> CLAMP
  CLAMP --> RATE["Slew rate limit PWM duty"]
  RATE --> OUT["Write PWM duty and feedback limit"]
  TRIP --> DEM["Report C0470 C0471 or C0472 and red warning"]
```

```mermaid
sequenceDiagram
  participant ASSIST as SWC-CH-EPS-ASSIST
  participant MCTR as SWC-CH-EPS-MCTR
  participant HW as Gate driver and hardware monitor
  participant MOT as Assist motor
  participant DEM as Dem
  ASSIST->>MCTR: EPS_AssistTrqReq and dual inverted enable
  MCTR->>MCTR: Torque to current PI and shunt plausibility
  MCTR->>HW: PWM duty UVW
  HW->>MOT: Three phase drive current
  HW-->>MCTR: Phase current shunts and desat status
  Note over HW,DEM: Fault injection phase U shunt short and desat
  HW->>HW: Analog overcurrent comparator trips independently
  HW->>MCTR: Desat flag and safing relay open
  MCTR->>DEM: Dem_ReportErrorStatus C0470
  MCTR-->>ASSIST: Assist limit zero and fade acknowledged
  ASSIST-->>DEM: Red telltale request
```

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> PWM_IDLE : shunt_offset_valid
  INIT --> LATCHED_FAULT : hardware_trip
  PWM_IDLE --> PWM_ACTIVE : enable_valid
  PWM_ACTIVE --> CURRENT_LIMIT : phase_current_near_limit
  CURRENT_LIMIT --> PWM_ACTIVE : demand_reduced
  PWM_ACTIVE --> THERMAL_DERATE : junction_above_derate_start
  THERMAL_DERATE --> PWM_ACTIVE : temperature_recovered
  PWM_ACTIVE --> SAFING_OPEN : desat_or_enable_mismatch
  CURRENT_LIMIT --> SAFING_OPEN : overcurrent_persistent
  THERMAL_DERATE --> SAFING_OPEN : junction_above_trip
  SAFING_OPEN --> LATCHED_FAULT : fault_confirmed
  LATCHED_FAULT --> INIT : key_cycle_after_clear
```

**Failure modes and DTC / UDS:** phase current imbalance or shunt fault (`C0470` *(illustrative)*), inverter over-temperature (`C0471` *(illustrative)*), safing relay stuck or dual-inverted enable mismatch (`C0472` *(illustrative)*), DC-link undervoltage (`C0473` *(illustrative)*). UDS `0x22` reads DID `0xF201`–`0xF204` *(illustrative)* (phase currents, junction temperature, DC-link voltage); `0x19` freeze-frame captures torque demand and temperatures at trip.

---
