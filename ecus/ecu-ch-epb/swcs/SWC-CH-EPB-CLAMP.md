# SWC-CH-EPB-CLAMP

**Parent ECU:** `ECU-CH-EPB`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-epb.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-epb.md).

### 6.2 `SWC-CH-EPB-CLAMP` — Current-to-Clamp Model and Motor Control

**Purpose:** infer clamp force from motor current using a temperature, voltage and ageing compensated map, drive left/right rear caliper motors to the commanded target, and detect current-to-clamp deviation without a clamp-load sensor. **Implements**: `REQ-EPB-FUN-002`, `REQ-EPB-PERF-001`.

```mermaid
flowchart LR
  TGT["CH_EPB_TargetClamp kN"] --> PI["Dual motor current PI control"]
  CUR["Left and right motor current"] --> MAP["Current to clamp compensated map"]
  TEMP["Caliper temp and supply voltage"] --> MAP
  AGE["NvM ageing learn factor"] --> MAP
  MAP --> DEV{"Estimated clamp deviation within tolerance"}
  DEV -->|"NO"| FAULT["Report clamp deviation and re apply or hold"]
  DEV -->|"YES"| DUTY["Left and right duty to SAFETY gate"]
  POS["Spindle travel feedback"] --> PI
  PI --> DUTY
```

```mermaid
flowchart TD
  START["10 ms clamp control runnable"] --> INV{"Dual inverted drive enable valid"}
  INV -->|"NO"| SAFE["Fail safe: zero motor duty, keep self locked clamp, Dem B1342"]
  INV -->|"YES"| CUR{"Motor current and position plausible"}
  CUR -->|"NO"| SAFE
  CUR -->|"YES"| MAP["Estimate clamp from compensated current map"]
  MAP --> DEV{"Estimated clamp meets target plus grade margin"}
  DEV -->|"NO"| REDRIVE["Extend apply within duty and thermal limits"]
  DEV -->|"YES"| HOLD["Stop motors, self locking spindle holds"]
  REDRIVE --> THERM{"Thermal and duty budget OK"}
  THERM -->|"NO"| SAFE
  THERM -->|"YES"| DUTY["Publish guarded duty to SAFETY"]
  HOLD --> DUTY
  SAFE --> DIA["Dem C1A10 and yellow park warning"]
```

```mermaid
sequenceDiagram
  autonumber
  participant CTRL as SWC CH EPB CTRL
  participant CLAMP as SWC CH EPB CLAMP
  participant NVM as NvM clamp map
  participant SAFETY as SWC CH EPB SAFETY
  participant CAL as Rear calipers
  CTRL->>CLAMP: Target clamp kN for 20 percent grade
  CLAMP->>NVM: Read temperature compensated map and ageing factor
  CLAMP->>SAFETY: Raw left and right motor duty
  SAFETY->>CAL: Guarded H bridge drive
  CAL-->>CLAMP: Motor current and spindle travel
  CLAMP->>CLAMP: Estimate clamp force and grade margin
  Note over CAL,CLAMP: Park at -25 C with unchanged 9 A current cut off
  CAL-->>CLAMP: Cold grease reduces gear efficiency giving about 30 percent clamp loss example
  CLAMP->>CTRL: Clamp margin insufficient, extend apply or request BBW hold
  CLAMP->>SAFETY: Duty within thermal budget and force limit
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_EPB_TargetClamp` | kN | Internal ASIL-D VFB | 10 ms *(illustrative)* |
| In | `CH_EPB_Current_L/R`, `CH_EPB_Travel_L/R`, `CH_EPB_CaliperTemp` | A, mm, C | ADC current sense / position / open-short detection | 10 ms *(illustrative)* |
| Out | `CH_EPB_ClampEst_L/R`, `CH_EPB_RawDuty_L/R`, `CH_EPB_Health` | kN, %, bitfield | Internal ASIL-D VFB -> `SAFETY` | 10 ms *(illustrative)* |

**Scheduling & calibration:** `Task_EpbClamp` 10 ms *(illustrative)*, WCET 1.1 ms *(illustrative)*; calibration: piecewise-linear current-to-clamp table over -40 to +85 C, voltage sag compensation, ageing learn factor, duty/thermal ceiling; production portfolio context 13.5–25 kN and 17 +/- 2 kN design example with 0.15 g dynamic hold ([web-evidence §1.4](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26).

**Failure modes and DTC / UDS** *(illustrative)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| H-bridge open/short or stall | Current out of range / travel timeout | Re-apply healthy caliper, request `BBW` hold | `C1A10` |
| Cold-grease / ageing current drift | Estimated clamp below grade margin | Extend apply with limited duty; if still low warn and request `BBW` | `C1A10` freeze frame |
| Residual drag after release | Travel or current offset | Re-run release learn, report warning | `C1A10` |
