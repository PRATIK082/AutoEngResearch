# SWC-CH-ARS-ACT

**Parent ECU:** `ECU-CH-ARS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-ars.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-ars.md).

### 6.3 `SWC-CH-ARS-ACT` — 48 V Inverter Drive and Passive-Safe Gate

**Purpose:** drive the 48 V Terminal 40 rear roll actuator to the angle/torque target with phase-current and angle feedback, hold dual-inverted inverter-enable words and command passive-safe zero torque on any violation. **Implements**: `REQ-ARS-FUN-004`, `REQ-ARS-SAF-003`, `REQ-ARS-ENV-003`.

```mermaid
flowchart LR
  CMD["CH_ARS_TorqueCmd and angle target"] --> PI["Angle and current PI control"]
  FB["Actuator angle and phase current"] --> PI
  PWR["48 V Terminal 40 and 12 V Terminal 30 status"] --> INV["Dual inverted enable AND gate"]
  E2E["E2E SecOC and MPU FFI status"] --> INV
  PI --> INV
  INV -->|"PASS"| OUT["Guarded 48 V inverter duty"]
  INV -->|"FAIL"| SAFE["Zero duty and passive safe zero torque with passive bar"]
```

```mermaid
flowchart TD
  START["5 ms inverter control runnable"] --> INV{"Enable and enable_inv match inverted magic"}
  INV -->|"NO"| SAFE["Fail safe: zero duty, clear enables, passive bar retained, Dem B1342"]
  INV -->|"YES"| PWR{"48 V Terminal 40 and 12 V Terminal 30 healthy"}
  PWR -->|"NO"| SAFE
  PWR -->|"YES"| E2E{"E2E SecOC and MPU FFI pass"}
  E2E -->|"NO"| SAFE
  E2E -->|"YES"| CUR{"Actuator angle and phase current within window"}
  CUR -->|"NO"| SAFE
  CUR -->|"YES"| THERM{"Inverter temperature within limit"}
  THERM -->|"NO"| DERATE["Derate duty toward zero torque"]
  THERM -->|"YES"| PASS["Publish guarded 48 V inverter duty"]
  DERATE --> PASS
  SAFE --> WARN["Yellow chassis warning and Dem C1C00 via DIAG"]
  PASS --> END["Report torque actual and health"]
  WARN --> END
```

```mermaid
sequenceDiagram
  autonumber
  participant TORQ as SWC CH ARS TORQ
  participant ACT as SWC CH ARS ACT
  participant MPU as MPU and WdgM
  participant MTR as 48 V brushless roll motor
  participant DIAG as SWC CH ARS DIAG
  TORQ->>ACT: Torque cmd and split bar angle target
  MPU->>ACT: FFI and deadline status OK
  ACT->>MTR: Guarded 48 V phase duty
  MTR-->>ACT: Actuator angle and phase current feedback
  Note over MPU,MTR: Inject 48 V Terminal 40 undervoltage
  ACT->>MTR: Clear dual inverted enable words and zero duty
  ACT->>DIAG: Dem C1C00 plus freeze frame and yellow warning
  MTR-->>ACT: Passive stabiliser bar retained mechanical roll path
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_ARS_TorqueCmd`, `CH_ARS_AngleTarget`, `CH_ARS_AngleAct`, `CH_ARS_PhaseCurrent`, `PWR48_Health`, `PWR12_Health` | Nm, deg, deg, A, bool, bool | Internal ASIL-B VFB + ADC | 5 ms *(sourced)* |
| Out | `CH_ARS_TorqueAct`, `CH_ARS_DriveEnable`, `CH_ARS_Health` | Nm, bool, bitfield | Guarded VFB / CAN FD E2E P05 -> `DIAG` | 5 ms *(sourced)* |

**Scheduling & calibration:** `Task_ArsAct` 5 ms *(sourced)* on monitor core, WCET 0.8 ms *(illustrative)*; calibration: current ceiling, angle end-stop window, 48 V undervoltage threshold, thermal derate above 105 C *(illustrative)*.

**Failure modes and DTC / UDS** *(illustrative)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Inverter over-current / gearbox jam | Phase current above ceiling or angle stall | Zero duty, passive bar retained | `C1C00` |
| 48 V Terminal 40 loss | 48 V undervoltage with 12 V alive | Zero duty, keep 12 V warning path alive | `C1C00` freeze frame |
| MPU / timing FFI violation | Hardware MPU or WdgM deadline fault | Zero torque until authenticated repair | `U0121` |
