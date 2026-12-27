# SWC-CH-BBW-FORCE

**Parent ECU:** `ECU-CH-BBW`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-bbw.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-bbw.md).

### 5.2 `SWC-CH-BBW-FORCE` — Clamp Force / Pressure Control

**Block architecture.** `R_ClampRef` converts `CH_BBW_DecelReq` (m/s²) minus regenerative share into per-corner clamp reference (kN), scaled by variant mass/load and friction estimate. `R_ClampCtrl` executes feedforward + bounded PI closed-loop with position/pressure/clamp-load feedback; `R_ActMonitor` checks achieved-vs-commanded deviation, transverse asymmetry > 25 % of higher value for decelerations >= 2 m/s² [R2], motor stall and supply undervoltage; `R_ThermalDerate` applies the calibrated junction-temperature clamp ceiling.

```mermaid
flowchart TD
  A["CH_BBW_DecelReq and CH_VDC_RegenShare"] --> B["R_ClampRef per-corner force allocation"]
  C["Variant mass and friction estimate"] --> B
  B --> D["R_ThermalDerate clamp ceiling"]
  D --> E["R_ClampCtrl feedforward plus bounded PI"]
  F["Pressure position and clamp sensors"] --> E
  G["Motor current feedback"] --> E
  E --> H["Dual-inverted actuator enable and H-bridge command"]
  H --> I["Four wheel-corner brakes"]
  I --> J["R_ActMonitor deviation asymmetry stall checks"]
  J --> K["CH_BBW_ClampAct and CH_BBW_ActState"]
  J --> L["Dem events and SWITCH health flags"]
```

**Decision flowchart (control and deviation handling).**

```mermaid
flowchart TD
  A["5 ms clamp cycle"] --> B{"SWITCH enable gate active"}
  B -- "No" --> C["Dual-inverted enable off and zero torque"]
  B -- "Yes" --> D{"Supply and thermal within bounds"}
  D -- "No" --> E["Thermal or UV derate of clamp ceiling"]
  D -- "Yes" --> F["Compute clamp reference minus regen share"]
  E --> F
  F --> G{"Achieved minus reference within tolerance"}
  G -- "Yes" --> H["Continue closed-loop regulation"]
  G -- "No" --> I{"Deviation beyond fault threshold or 25 percent asymmetry"}
  I -- "No" --> J["Increase closed-loop gain within stability limit"]
  I -- "Yes" --> K["Latch clamp deviation Dem C1A00"]
  K --> L["Fail-silent primary and notify SWITCH"]
```

**Interaction sequence diagram.**

```mermaid
sequenceDiagram
  participant VDC as ECU-CH-VDC
  participant REQ as SWC-CH-BBW-PEDREQ
  participant FRC as SWC-CH-BBW-FORCE
  participant DRV as Power stage and actuators
  participant SW as SWC-CH-BBW-SWITCH
  participant DEM as Dem
  VDC->>REQ: Friction allocation and regen share E2E P04
  REQ->>FRC: CH_BBW_DecelReq 5 ms
  FRC->>DRV: Dual-inverted enable and four-corner current commands
  DRV-->>FRC: Pressure position current and clamp feedback
  FRC-->>VDC: CH_BBW_ClampAct within 120 to 200 ms illustrative
  Note over FRC,DEM: Inject one-corner actuator stall fault
  FRC->>DEM: Report C1A00 clamp deviation
  FRC->>SW: Primary actuator health NOT_OK
  SW->>DRV: Primary enable off via independent safety path
```

Wait — avoid non-ASCII in Mermaid label (`断`). I'll fix that in the final write/edit: use `Primary enable off via independent safety path`. Let me continue drafting and then correct.

**State machine (clamp actuator control).**

```mermaid
stateDiagram-v2
  state "RELEASED" as RELEASED
  state "PRECHARGE" as PRECHARGE
  state "REGULATING" as REGULATING
  state "ABS_SCAN" as ABS_SCAN
  state "THERMAL_DERATED" as THERMAL_DERATED
  state "FAIL_SILENT" as FAIL_SILENT
  state "SERVICE" as SERVICE
  [*] --> RELEASED
  RELEASED --> PRECHARGE: Enable gate and decel demand above zero
  PRECHARGE --> REGULATING: Pressure and position within window
  REGULATING --> ABS_SCAN: Wheel slip or ESC request from VDC
  ABS_SCAN --> REGULATING: Slip cleared
  REGULATING --> THERMAL_DERATED: Junction above 105 C assumption
  THERMAL_DERATED --> REGULATING: Temperature recovered
  REGULATING --> RELEASED: Demand zero and standstill release
  REGULATING --> FAIL_SILENT: Clamp deviation or asymmetry confirmed
  THERMAL_DERATED --> FAIL_SILENT: Supply undervoltage
  FAIL_SILENT --> SERVICE: Fault stored and tester clear
  SERVICE --> RELEASED: IG_ON after repair
```

**Inputs / outputs, scheduling, calibration.**

| Direction | Signal / port | Unit / protection | Cycle *(illustrative)* |
|---|---|---|---|
| IN | `CH_BBW_DecelReq`, `CH_VDC_RegenShare`, `CH_VDC_ABSMod` | m/s², fraction, per-wheel mask; E2E P04 [R5] | 5 ms |
| IN | Pressure, spindle position, motor current, clamp-load sensor *(if equipped)*, junction temperature | kPa, mm, A, kN, °C; redundant ADC | 5 ms |
| OUT | `CH_BBW_ClampAct` (per corner), `CH_BBW_ActState`, PWM + dual-inverted enable | kN, enum, digital | 5 ms |
| Calibration | `FeedforwardMassScale`, `PI_Kp`, `PI_Ki`, `ClampTolKpct` *(illustrative)*, `AsymThresholdPct` 25 % [R2], `DerateStartC` +105 °C *(assumption)* | `NvM` DIDs, variant-dependent | At `LV_INIT` / service |

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Reaction | DTC / UDS |
|---|---|---|---|
| Clamp force deviation / actuator stall | Achieved vs reference beyond calibrated window | Fail-silent, `BBW-RED` handover | `C1A00` (canonical), `0x19 0x02` |
| Thermal over-limit / overcurrent | Junction model + phase-current monitor | Graduated derate, then inhibit | `C1A04` *(illustrative)*, `0x22` DID live data |
| Transverse asymmetry > 25 % *(normative)* [R2] | Left/right clamp comparison above 2 m/s² | Fault latch and stability warning | `C1A05` *(illustrative)*, `0x19 0x02` |
