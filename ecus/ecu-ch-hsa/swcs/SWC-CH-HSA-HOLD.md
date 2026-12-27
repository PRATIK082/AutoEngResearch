# SWC-CH-HSA-HOLD

**Parent ECU:** `ECU-CH-HSA`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-hsa.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-hsa.md).

### 6.2 `SWC-CH-HSA-HOLD` — Hold State and Guarded Arbitration

**Purpose:** own the HSA operating mode, verify all arming preconditions and E2E verdicts, maintain dual-inverted hold-enable storage and command ESC/EBCM valve isolation for pressure hold. Any plausibility loss immediately takes the fail-safe release branch. **Implements**: `REQ-HSA-FUN-001`, `REQ-HSA-SAF-003`, `REQ-HSA-SAF-004`.

```mermaid
flowchart LR
  GRADE["Grade and standstill valid"] --> ELIG["Hold eligibility AND gate"]
  PED["Dual pedal demand and selector"] --> ELIG
  E2E["E2E and SecOC verdicts"] --> ELIG
  REL["ReleaseOk from SWC CH HSA REL"] --> ELIG
  ELIG --> INV["Dual inverted enable gate"]
  INV --> CMD["Guarded CH_HSA_HoldCmd bar"]
  INV -->|"FAIL"| SAFE["Fail safe release hold keep service brake"]
  CMD --> VALVES["ESC EBCM inlet and outlet valves"]
  WDG["WdgM supervision"] --> INV
```

```mermaid
flowchart TD
  START["10 ms hold arbitration runnable"] --> INV{"Dual inverted hold enable words valid"}
  INV -->|"NO"| SAFE["Fail safe: zero hold command, service brake normal, yellow warning"]
  INV -->|"YES"| E2E{"All input E2E and SecOC verdicts OK"}
  E2E -->|"NO"| SAFE
  E2E -->|"YES"| ELIG{"Grade above deadband and standstill confirmed"}
  ELIG -->|"NO"| NOHOLD["Hold not armed"]
  ELIG -->|"YES"| PED{"Brake pedal released and drive selected"}
  PED -->|"NO"| ARM["Arm hold pressure request"]
  PED -->|"YES"| RELCHK{"ReleaseOk from SWC CH HSA REL"}
  ARM --> RELCHK
  RELCHK -->|"NO"| HOLD["Maintain guarded hold"]
  RELCHK -->|"YES"| RAMP["Request bounded release ramp"]
  SAFE --> DIA["Dem event and lamp via SWC CH HSA DIA"]
  NOHOLD --> DIA
  HOLD --> DIA
  RAMP --> DIA
```

```mermaid
sequenceDiagram
  autonumber
  participant DRV as Driver
  participant PED as ECU CH PED
  participant HOLD as SWC CH HSA HOLD
  participant REL as SWC CH HSA REL
  participant ESC as ESC EBCM hydraulic valves
  participant DIA as SWC CH HSA DIA
  DRV->>PED: Release brake pedal on upgrade
  PED->>HOLD: Dual demand drop E2E P05
  HOLD->>HOLD: Check dual-inverted enable and grade validity
  HOLD->>ESC: Guarded CH_HSA_HoldCmd isolation pressure
  REL->>HOLD: Launch torque below hysteresis, ReleaseOk false
  Note over PED,ESC: Inject pressure sensor plausibility fault
  DIA-->>HOLD: SensorState DEGRADED
  HOLD->>ESC: Clear both enable words and zero hold command
  HOLD->>DIA: Dem C1095 plus yellow HSA warning request
  ESC-->>DRV: Conventional service braking retained
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_HSA_GradeEst`, `CH_HSA_StandstillValid` | %, bool | Internal ASIL-D VFB | 10 ms *(illustrative)* |
| In | `CH_PED_Demand_a/b`, `CH_VCU_DriveTorqueAct`, `CH_HSA_ReleaseOk` | m/s², Nm, bool | E2E P05 + internal VFB | 10 ms *(illustrative)* |
| Out | `CH_HSA_HoldCmd`, `CH_HSA_State`, `CH_HSA_WarnReq` | bar, enum, bool | Guarded VFB -> ESC valve driver and `DIA` | 10 ms *(illustrative)* |

**Scheduling & calibration:** `Task_HsaMon` 10 ms *(illustrative)* on independent monitor core, WCET 0.5 ms *(illustrative)*; calibration: hold pressure ceiling, stuck-hold timeout 3 s *(illustrative)*, yellow-warning debounce 500 ms *(illustrative)*.

**Failure modes and DTC / UDS** *(illustrative)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Stuck hold / release timeout | `HOLD` active > 3 s after ReleaseOk *(illustrative)* | Clear enable words, release hold, warn | `C1095`, `0x19` freeze frame |
| Dual-inverted enable mismatch | `enable != MAGIC` or `enable_inv != INVERSE` | Force zero hold command, Dem report | `B1342` *(illustrative)* |
| Watchdog / task overrun | WdgM deadline miss | Fail-silent release, ESC base braking retained | `U0100`, `0x19` |
