# SWC-3

**Parent ECU:** `ECU-PT-ECM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-ecm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-ecm.md).

### 5.3 SWC-3 `ObdEmDiag_SW` — Diagnostics and OBD Emissions

**Role / QM (legislated).** Implements OBD monitors, misfire detection, readiness/IUPR bookkeeping, freeze frames and interfaces to AUTOSAR Dem/Dcm/FiM. Domain trace: `ObdMon_SW` in [D1 domain](../domains/01-powertrain-propulsion.md) §6. Legislated monitoring cadence is quoted from [UN R154 Annex C5 §3.3.3.2.1](https://unece.org/sites/default/files/2025-02/R154r3am1E_0.pdf) (accessed 2026-12-26): catalyst-protection misfire every 200 revolutions with 5 percent minimum limit and emission-threshold misfire every 1,000 revolutions with 1 percent minimum limit; [UN R83](https://unece.org/sites/default/files/2024-07/R083r5am17e.pdf) (accessed 2026-12-26) adds IUPR reporting.

#### Block architecture

```mermaid
flowchart TD
  subgraph INPUTS3["Inputs"]
    CRANK["Crank angular speed and firing events"]
    O2S["Upstream and downstream O2"]
    AUX["Auxiliary DTC and readiness flags"]
    TEMP["Coolant and catalyst temperature"]
    TESTER["UDS and SAE J1979 tester frames"]
  end
  subgraph SWC3["ObdEmDiag_SW QM OS-Application"]
    ENABLE["EnableConditions_Run UN R154 window and masks"]
    MIS["MisfireMon_Run 200 and 1000 revolution windows"]
    CAT["CatMon_Run O2 efficiency"]
    O2MON["O2Mon_Run sensor response"]
    READY["ReadinessIupr_Run status and denominators"]
    FFRAME["FreezeFrame_Run snapshot capture"]
  end
  subgraph BSW["AUTOSAR CP R24-11 BSW"]
    DEM["Dem OBD group 0x33 and event memory"]
    DCM["Dcm UDS and ISO 15031-5 prioritisation"]
    FIM["FiM function inhibition"]
  end
  CRANK --> ENABLE
  O2S --> ENABLE
  AUX --> ENABLE
  TEMP --> ENABLE
  ENABLE --> MIS
  ENABLE --> CAT
  ENABLE --> O2MON
  MIS --> READY
  CAT --> READY
  O2MON --> READY
  MIS --> FFRAME
  CAT --> FFRAME
  FFRAME --> DEM
  READY --> DEM
  DEM --> DCM
  DCM --> TESTER
  DCM --> FIM
```

#### Sequence diagram

```mermaid
sequenceDiagram
  participant TST as "OBD scan tool"
  participant DCM as "Dcm prioritisation"
  participant OBD as "ObdEmDiag_SW"
  participant DEM as "Dem"
  participant MIL as "Malfunction indicator"
  TST->>DCM: Service 01 PID 00 supported PIDs
  DCM->>OBD: Map to OBD DID and status
  OBD-->>DCM: Supported PID bitmap and readiness
  DCM-->>TST: Response 41 PID bitmap
  Note over OBD,DEM: Inject catalyst damaging misfire
  OBD->>OBD: Evaluate 200 revolution window above 5 percent
  OBD->>DEM: Report Dem event with freeze frame
  DEM->>MIL: Command flashing distinct warning mode
  DEM-->>OBD: Pending then confirmed and permanent DTC state
  TST->>DCM: Service 03 confirmed DTCs and service 07 pending DTCs
  DCM->>DEM: Read emission DTC memory
  DEM-->>DCM: P0300 and status byte
  DCM-->>TST: Response 43 DTC bytes
```

#### State machine

```mermaid
stateDiagram-v2
  state "MONITOR_DISABLED" as MONITOR_DISABLED
  state "ENABLE_CONDITIONS_OK" as ENABLE_CONDITIONS_OK
  state "MONITOR_RUNNING" as MONITOR_RUNNING
  state "FDC_ACCUMULATING" as FDC_ACCUMULATING
  state "PENDING_DTC" as PENDING_DTC
  state "CONFIRMED_MIL" as CONFIRMED_MIL
  state "PERMANENT_LOCK" as PERMANENT_LOCK
  [*] --> MONITOR_DISABLED: Conditions not met or variant has no engine
  MONITOR_DISABLED --> ENABLE_CONDITIONS_OK: UN R154 window and coolant and masks OK
  ENABLE_CONDITIONS_OK --> MONITOR_RUNNING: Monitor enabled
  MONITOR_RUNNING --> FDC_ACCUMULATING: Fault detected within 200 or 1000 revolutions
  FDC_ACCUMULATING --> MONITOR_RUNNING: Fault not repeated
  FDC_ACCUMULATING --> PENDING_DTC: Debounce threshold reached
  PENDING_DTC --> CONFIRMED_MIL: Consecutive drive cycle failure and MI activation
  CONFIRMED_MIL --> PERMANENT_LOCK: Confirmation after clear and verification drive cycle
  CONFIRMED_MIL --> MONITOR_RUNNING: Self healing verified
  PERMANENT_LOCK --> MONITOR_DISABLED: OBD clear after monitor pass
```

#### Inputs / outputs

| Direction | Name | Source / sink | Unit / encoding | Protection |
|---|---|---|---|---|
| IN | Firing events, crank speed/load | `AirPathTorq_SW`, GTIM | rpm, crank degrees | Sanity range + enable window |
| IN | Upstream/downstream O2, ECT, catalyst temp | MCAL / `AirPathTorq_SW` | lambda, deg C | Heater and open-circuit checks |
| IN | Assist/enable flags | `InjIgnCtl_SW`, zonal auxiliaries | bitfield | Timeouts |
| OUT | OBD readiness, IUPR, MIL, DTC, freeze frame | Dem/Dcm | ISO 15031-5 PIDs, UDS DTC bytes | Event memory CRC in NvM |
| OUT | Inhibitions | FiM | Function inhibition bitmask | QM-to-ASIL boundary via guarded RTE port |

#### Scheduling *(illustrative)*

| Runnable / task | Trigger | Period | Priority | ASIL | Max WCET |
|---|---|---|---|---|---|
| `EnableConditions_Run` | 100 ms OS task (QM) | 100 ms | Low | QM (legislated) | 0.3 ms |
| `MisfireMon_Run` | 200/1000 revolution window | Event-driven | Medium bounded | QM (legislated) | 0.4 ms |
| `CatMon_Run` / `O2Mon_Run` | 100 ms OS task (QM) | 100 ms | Low | QM (legislated) | 0.3 ms |
| `ReadinessIupr_Run` | 1 s + NvM write cycle | 1 s | Low | QM (legislated) | 0.2 ms |

#### Calibration parameters

| Parameter | Meaning | Value / range | Source |
|---|---|---|---|
| `MisfireCatWindow_rev` | Catalyst protection evaluation window | 200 revolutions; 5 percent minimum limit | [UN R154 Annex C5 §3.3.3.2.1](https://unece.org/sites/default/files/2025-02/R154r3am1E_0.pdf), accessed 2026-12-26 |
| `MisfireEmWindow_rev` | Emission threshold evaluation window | 1,000 revolutions; 1 percent minimum limit | Same clause, accessed 2026-12-26 |
| `MisfireMaxSpeed_rpm` | Upper speed bound of monitoring region | 4,500 min-1 or 1,000 min-1 above highest Type 1 speed, whichever is lower | Same clause, accessed 2026-12-26 |
| `MI_AvgDriveCyclesMax` | Maximum average cycles before MI activation | 10 driving cycles | [UN R154 Annex C5 §3.5.2](https://unece.org/sites/default/files/2025-02/R154r3am1E_0.pdf), accessed 2026-12-26 |
| `RoughRoadMask`, `ShiftMask`, `CrankMask` | Misfire masking windows | OEM calibration *(illustrative)* | [UN R154 Annex C5 §3.2.2.2](https://unece.org/sites/default/files/2025-02/R154r3am1E_0.pdf), accessed 2026-12-26 |

#### Failure modes and DTC / UDS / J1979

| Failure mode | Detection | Safe reaction | Emission DTC | UDS / J1979 service |
|---|---|---|---|---|
| Catalyst efficiency below threshold | Upstream/downstream O2 ratio vs aged model | MI on after maturity, torque unchanged | `P0420` *(illustrative)* | `$03`/`$07`/`$0A`; `0x19 0x02` |
| O2 sensor response slow / open | Switching time and rich/lean lean-in test | Fallback lambda open loop with derate | `P0130`-`P0135` *(illustrative)* | `0x19 0x04` freeze frame |
| Misfire catalyst-damaging | 200-revolution window | Flashing distinct MI and fuel/spark cut per bank | `P0300` *(illustrative)* | `$01` PID `$01` MIL/DTC count; `$03`; `0x19 0x15` permanent |
| IUPR numerator/denominator stuck | Monitor completion audit | Type-approval non-conformance flag | No single DTC *(assumption)* | UN R83 IUPR report |
