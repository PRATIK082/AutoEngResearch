# SWC-2

**Parent ECU:** `ECU-PT-ECM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-ecm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-ecm.md).

### 5.2 SWC-2 `InjIgnCtl_SW` — Injection and Ignition Control

**Role / ASIL:** ASIL-D *(illustrative)*. Converts air-charge and torque target into crank-synchronous injection pulse width/phase and spark advance with knock, lambda, rail-pressure and catalyst-protection limits. Domain trace: `IgnitionCtl_SW`, `InjTiming_SW` in [D1 domain](../domains/01-powertrain-propulsion.md) §6.

#### Block architecture

```mermaid
flowchart TD
  subgraph INPUTS2["Inputs"]
    AIR["Air charge and lambda target from AirPathTorq_SW"]
    ANG["Crank angle and rpm"]
    RAIL["Rail pressure and injector current"]
    KNOCK["Knock sensor and O2 feedback"]
    SUP["Fuel enable gate from EcmSafeSup_SW"]
  end
  subgraph SWC2["InjIgnCtl_SW ASIL-D OS-Application"]
    FUELCALC["FuelMass_Run injection duration and phase"]
    SPARKCALC["SparkCalc_Run base and knock retard"]
    RAILCOMP["RailComp_Run pressure compensation"]
    KNOCKCTL["KnockCtl_Run closed loop retard"]
    GATE["ActuatorGate_Run dual inverted enable"]
    DRV["GTIM and injector coil command"]
  end
  AIR --> FUELCALC
  ANG --> FUELCALC
  ANG --> SPARKCALC
  RAIL --> RAILCOMP
  KNOCK --> KNOCKCTL
  RAILCOMP --> FUELCALC
  KNOCKCTL --> SPARKCALC
  FUELCALC --> GATE
  SPARKCALC --> GATE
  SUP --> GATE
  GATE --> DRV
  GATE -->|"Gate mismatch"| CUT["Hardware fuel and spark cut"]
```

#### Sequence diagram

```mermaid
sequenceDiagram
  participant GTIM as "GTIM angle interrupt"
  participant II as "InjIgnCtl_SW"
  participant SUP as "EcmSafeSup_SW"
  participant DRV as "Injector and coil drivers"
  participant DEM as "Dem"
  GTIM->>II: Crank angle tooth event and rpm
  II->>II: Compute injection duration and spark advance
  II->>SUP: Request fuel enable for angle window
  SUP-->>II: Dual inverted enable valid
  II->>DRV: Injection pulse and coil charge at angle
  DRV-->>II: Injector current profile and coil current
  II->>II: Detect short open and misfire burn duration
  Note over II,DRV: Inject injector short to ground
  DRV->>II: Overcurrent and low current feedback
  II->>SUP: Revoke fuel and spark enable for affected bank
  II->>DEM: Report actuator fault and freeze frame
  II->>DRV: Disable affected channel and request limp torque
```

#### State machine / timing view

```mermaid
stateDiagram-v2
  state "DISABLED" as DISABLED
  state "SYNC_WAIT" as SYNC_WAIT
  state "ANGLE_ARMED" as ANGLE_ARMED
  state "FIRING" as FIRING
  state "KNOCK_RETARD" as KNOCK_RETARD
  state "BANK_CUT" as BANK_CUT
  state "HARD_CUT" as HARD_CUT
  [*] --> DISABLED
  DISABLED --> SYNC_WAIT: Fuel enable requested and sync pending
  SYNC_WAIT --> ANGLE_ARMED: Crank cam sync valid
  ANGLE_ARMED --> FIRING: Injection and spark angle reached
  FIRING --> ANGLE_ARMED: Tooth window complete
  FIRING --> KNOCK_RETARD: Knock detected
  KNOCK_RETARD --> ANGLE_ARMED: Retard decay complete
  FIRING --> BANK_CUT: Injector or coil channel fault
  BANK_CUT --> ANGLE_ARMED: Channel recovered and fault cleared
  ANGLE_ARMED --> HARD_CUT: Dual inverted enable mismatch or overcurrent
  BANK_CUT --> HARD_CUT: Safety supervisor revokes enable
  HARD_CUT --> DISABLED: IG_OFF and safe state latched
```

#### Inputs / outputs

| Direction | Name | Source / sink | Unit / encoding | Protection |
|---|---|---|---|---|
| IN | Air charge, lambda target, torque target | `AirPathTorq_SW` | mg/cyl, dimensionless, Nm | Range + freshness counter |
| IN | Rail pressure, injector current, coil current | MCAL ADC / driver IC | bar, A | Short/open current window |
| IN | Knock, O2, ECT, catalyst model | MCAL / `ObdEmDiag_SW` | filtered counts, lambda, deg C | Plausibility + sensor-heater status |
| IN | `fuel_en` / `fuel_en_inv` | `EcmSafeSup_SW` | dual inverted booleans | Independent read-back agreement |
| OUT | Injection pulse, coil dwell, bank cut | GTIM / power drivers | crank degrees, ms, enable bitmask | Hardware overcurrent shutdown |

#### Scheduling *(illustrative)*

| Runnable / task | Trigger | Period | Priority | ASIL | Max WCET |
|---|---|---|---|---|---|
| `FuelMass_Run` | 2 ms / angle-synchronous | 2 ms or per cylinder event | Highest bounded | ASIL-D | 0.15 ms |
| `SparkCalc_Run` | 2 ms / angle-synchronous | 2 ms or per cylinder event | Highest bounded | ASIL-D | 0.12 ms |
| `KnockCtl_Run` | 10 ms task | 10 ms | High | ASIL-D | 0.2 ms |
| `ActuatorGate_Run` | Angle pre-arm ISR | Per event | Highest bounded | ASIL-D | 0.05 ms |

#### Calibration parameters *(all illustrative)*

| Parameter | Meaning | Typical range *(illustrative)* | Safety bounds |
|---|---|---|---|
| `SparkBase_Table[Nrpm][Nload]` | Base spark advance | -10 to 45 deg BTDC *(illustrative)* | Knock + catalyst cap |
| `LambdaTarget_Table` | Target lambda vs load | 0.85-1.05 *(illustrative)* | Smoke and catalyst limit |
| `KnockRetardMax_deg` | Maximum knock retard | 0-25 deg *(illustrative)* | Excess retard triggers limp |
| `InjPeakHold_A` | Injector peak/hold current | 2-6 A peak, 1-2 A hold *(illustrative)* | Driver overcurrent trip |

#### Failure modes and DTC / UDS / J1979

| Failure mode | Detection | Safe reaction | Emission DTC | UDS / Dem handling |
|---|---|---|---|---|
| Injector open / short | Current-window compare | Bank cut + limp torque | `P0300`-`P0304` cylinder misfire *(illustrative)* | `0x19 0x02`/`0x04`; misfire maturity per UN R154 Annex C5 |
| Ignition coil primary fault | Dwell current and burn-time monitor | Cylinder cut + flash MI if catalyst risk | `P0300` *(illustrative)* | `0x19 0x06` extended data; UDS `0x31` coil test in `DIAG_SERVICE` |
| Fuel rail pressure deviation | Rail sensor vs fuel mass model | Derate fuel mass and torque | `P0190`/`P0087` *(illustrative)* | Dem OBD group `0x33`, freeze frame |
| Knock sensor fault | Signal plausibility and noise floor | Conservative spark retard + limp | `P0325` *(illustrative)* | `0x19 0x02`, `0x22` DID for knock counter |
