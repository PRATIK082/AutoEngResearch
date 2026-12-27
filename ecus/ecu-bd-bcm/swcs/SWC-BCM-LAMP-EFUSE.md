# SWC-BCM-LAMP-EFUSE

**Parent ECU:** `ECU-BD-BCM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-bcm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-bcm.md).

### 5.1 `SWC-BCM-LAMP-EFUSE` — Lamp / Actuator Driver and eFuse Supervision

**Responsibility.** Convert validated `LampCmd`, `LockActuatorCmd` and `CrashLampReq` into high-side/PWM outputs with eFuse current and temperature supervision. Safety-relevant outputs use dual-inverted enables and hardware cut-off independent of MCU software [Ref 5, Ref 6].

#### 5.1.1 Block architecture

```mermaid
flowchart LR
  IN1["LampCmd and CrashLampReq from PWRMODE"] --> E2E["RTE E2EXf check"]
  IN2["LockActuatorCmd from GW-DIAG"] --> E2E
  SENS["ADC current sense and die temperature"] --> SUP["eFuse supervisor"]
  CFG["NVM eFuse trip curves and variant map"] --> SUP
  E2E --> DRV["Output arbitration and dual-inverted enable"]
  SUP --> DRV
  DRV --> HS["High-side and PWM pre-driver"]
  HS --> LOAD["Exterior lamps, interior lamps and lock actuators"]
  SUP --> FAULT["Fault classifier and derate controller"]
  FAULT --> DEM["Dem event reporting"]
  FAULT --> DRV
  WDG["SBC independent watchdog"] --> HS
```

Traces: `REQ-BCM-FN-003`, `REQ-BCM-SF-002`, `REQ-BCM-EN-003`.

#### 5.1.2 Decision flowchart

```mermaid
flowchart TD
  START["5 ms runnable entry"] --> CFGOK["Variant and NVM CRC valid"]
  CFGOK -->|"No"| SAFE["Safe-off and Dem NVM fault"]
  CFGOK -->|"Yes"| E2EOK["E2E CRC counter Data-ID OK"]
  E2EOK -->|"No"| HOLD["Hold last safe state and Dem E2E fault"]
  E2EOK -->|"Yes"| TRIP["eFuse current above trip threshold"]
  TRIP -->|"Yes"| CUT["Hardware cut-off and Dem overcurrent"]
  TRIP -->|"No"| SHORT["Short-to-ground or open-load signature"]
  SHORT -->|"Yes"| REPORT["Classify fault, latch DTC, disable group"]
  SHORT -->|"No"| TEMP["Junction above derate threshold"]
  TEMP -->|"Yes"| DERATE["PWM duty derate, lighting compliance check"]
  TEMP -->|"No"| DRIVE["Apply dual-inverted enable and drive output"]
  DERATE --> CONF["Read back current and output status"]
  DRIVE --> CONF
  CONF --> END["Publish output status to PWRMODE and GW-DIAG"]
```

Traces: `REQ-BCM-FN-003`, `REQ-BCM-DI-003`, `REQ-BCM-EN-003`; current and temperature thresholds *(illustrative)*.

#### 5.1.3 Interaction sequence (lamp fault and diagnostic readback)

```mermaid
sequenceDiagram
  participant "SWC-BCM-PWRMODE" as PM
  participant "SWC-BCM-LAMP-EFUSE" as LAMP
  participant "ADC and eFuse" as HW
  participant "Dem" as DEM
  participant "Dcm and Tester" as DCM
  PM->>LAMP: "LampCmd low beam ON with E2E"
  LAMP->>HW: "Dual-inverted enable and PWM"
  HW-->>LAMP: "Current sense and temperature"
  HW-->>LAMP: "Overcurrent trip on group 2"
  LAMP->>HW: "Hardware cut-off group 2"
  LAMP->>DEM: "Dem_SetEventStatus overcurrent with snapshot"
  DCM->>DEM: "UDS 0x19 ReadDTCInformation"
  DEM-->>DCM: "DTC and snapshot voltage temperature current"
  LAMP-->>PM: "LampStatus degraded compliant fallback"
```

Traces: `REQ-BCM-DI-001`, `REQ-BCM-DI-003`, `REQ-BCM-SF-002`.

#### 5.1.4 State machine

```mermaid
stateDiagram-v2
  state "LAMP_OFF" as LAMP_OFF
  state "DRIVE" as DRIVE
  state "CURRENT_LIMIT" as CURRENT_LIMIT
  state "THERMAL_DERATE" as THERMAL_DERATE
  state "EFUSE_TRIP" as EFUSE_TRIP
  state "SAFE_FALLBACK" as SAFE_FALLBACK
  [*] --> LAMP_OFF
  LAMP_OFF --> DRIVE: "E2E OK and enable valid"
  DRIVE --> THERMAL_DERATE: "Junction above derate threshold"
  DRIVE --> CURRENT_LIMIT: "Current above soft limit"
  DRIVE --> EFUSE_TRIP: "Hardware comparator trip"
  THERMAL_DERATE --> DRIVE: "Temperature recovered"
  CURRENT_LIMIT --> DRIVE: "Current normal for 2 cycles"
  EFUSE_TRIP --> SAFE_FALLBACK: "Dem stored and ignition cycle or 0x14 clear"
  SAFE_FALLBACK --> DRIVE: "Root cause cleared and calibrated retry"
  DRIVE --> LAMP_OFF: "Command OFF"
  EFUSE_TRIP --> SAFE_FALLBACK: "CrashLampReq overrides non-faulted groups"
```

Traces: `REQ-BCM-FN-001`, `REQ-BCM-FN-003`, `REQ-BCM-EN-003`.

#### 5.1.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `LampCmd`, `CrashLampReq`, `LockActuatorCmd`, `ShedCommand` via RTE; `PowerModeState`; ADC current/temperature; NVM eFuse curves; `E2EXf` return code. |
| **Outputs** | `LampStatus`, `OutputFaultBitmap`, `Dem` events, high-side/PWM command to pre-driver, dual-inverted safety word to SBC cut-off logic. |
| **Scheduling** | 5 ms cyclic runnable in ASIL-B partition; immediate interrupt path for eFuse comparator hardware cut-off;WCET <= 30 % of period *(illustrative)* [Ref 1, Ref 8]. |
| **Calibration** | Per-channel nominal current, soft limit, eFuse trip curve, derate start/cut-off temperature, open-load detection window and debounce *(illustrative)*; CRC-protected NVM dataset selected by `VAR-*` [Ref 6]. |
| **Failure modes / DTC / UDS** | Open load `B2215-01` *(illustrative)*; short to ground `B2215-02` *(illustrative)*; short to battery / overcurrent `B2215-03` *(illustrative)*; thermal cut-back `B2215-04` *(illustrative)*; E2E invalid `U0140` *(illustrative)*; read via `0x19`, clear via `0x14`, eFuse self-test via `0x31` RoutineControl [Ref 4, Ref 5, Ref 9]. |

---
