# SWC-LCM-ADB-ROUTE

**Parent ECU:** `ECU-BD-LCM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-lcm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-lcm.md).

### 5.3 `SWC-LCM-ADB-ROUTE` — ADB Shading Validation and Glare Cut-Off

**Responsibility.** Validate E2E-protected `AdbShadingMask` from `HPC-ADAS`, enforce the 7,000 lx ambient ADB cut-off, route segment masks to `ECU-BD-HLD-L/R`, and fail to basic passing beam on timeout or implausibility [Ref 1, Ref 2, Ref 3].

#### 5.3.1 Block architecture

```mermaid
flowchart LR
  ADAS["HPC-ADAS AdbShadingMask and object list"] --> E2E["RTE E2EXf and SecOC check"]
  RLS["LIN AmbientLux from RLS"] --> LUX["7000 lx cut-off gate"]
  SW["Manual high beam and low beam state"] --> EN["ADB enable gate"]
  E2E --> PLAUS["Mask plausibility and symmetric bounds"]
  LUX --> EN
  EN --> PLAUS
  PLAUS --> ROUTE["Left and right segment mask split"]
  ROUTE --> HLD["ECU-BD-HLD-L and ECU-BD-HLD-R CAN FD"]
  PLAUS -->|"Invalid or timeout"| FALL["Fail to basic passing beam"]
  FALL --> HLD
  FALL --> DEM["Dem and SOTIF glare event log"]
```

Traces: `REQ-BD-FN-005`, `REQ-BODY-EXT-043`, `REQ-LCM-SF-003`.

#### 5.3.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["10 ms ADB runnable"] --> EN["Low beam active and high beam AUTO requested"]
  EN -->|"No"| OFF["ADB OFF, basic beam state only"]
  EN -->|"Yes"| LUX["Ambient lux below 7000 and RLS valid"]
  LUX -->|"No"| FALL["ADB OFF above 7000 lx or invalid RLS"]
  LUX -->|"Yes"| E2E["E2E CRC counter Data-ID and SecOC OK"]
  E2E -->|"No"| FALL
  E2E -->|"Yes"| FRESH["Mask age below 100 ms assumption"]
  FRESH -->|"No"| FALL
  FRESH -->|"Yes"| PLAUS["Mask bounds and left right symmetry OK"]
  PLAUS -->|"No"| FALL
  PLAUS -->|"Yes"| ROUTE["Route ADF shading masks to HLD-L and HLD-R"]
  FALL --> BEAM["Command basic passing beam and AFS failure tell-tale"]
  OFF --> END["Publish AdbState to DIAG"]
  ROUTE --> END
  BEAM --> END
```

Traces: `REQ-BD-FN-005`, `REQ-BODY-EXT-043`; 7,000 lx normative [Ref 1], 100 ms timeout *(illustrative)*.

#### 5.3.3 Interaction sequence (ADB cut-off on 7,000 lx and E2E timeout)

```mermaid
sequenceDiagram
  participant "ECU-BD-RLS" as RLS
  participant "HPC-ADAS" as ADAS
  participant "SWC-LCM-ADB-ROUTE" as ADB
  participant "ECU-BD-HLD-L and R" as HLD
  participant "SWC-LCM-DIAG" as DIAG
  participant "Dem" as DEM
  ADAS->>ADB: "AdbShadingMask with E2E counter and Data-ID"
  ADB->>HLD: "Validated left and right shading masks"
  RLS->>ADB: "AmbientLux 7200 lx above normative cut-off"
  ADB->>HLD: "ADB OFF and basic passing beam"
  ADB->>DIAG: "ADB deactivation reason ambient high"
  ADAS--xADB: "E2E control-plane timeout 100 ms assumption"
  ADB->>HLD: "Fail to basic passing beam and AFS failure tell-tale"
  DIAG->>DEM: "Dem_SetEventStatus with lux and E2E counters"
```

Traces: `REQ-BD-FN-005`, `REQ-BODY-EXT-043`, `REQ-BODY-EXT-035`, `SCN-BODY-EXT-022`.

#### 5.3.4 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `AdbShadingMask` (CAN FD/SOME/IP), `AmbientLux`, `LowBeamState`, `HighBeamAUTO`, E2EXf/SecOC status, HLD `LampFaultBitmap`. |
| **Outputs** | `AdbShadingMask` to `ECU-BD-HLD-L/R`, `AdbState`, `AfsFailureTellTaleReq`, Dem events. |
| **Scheduling** | 10 ms cyclic control-plane task, 20 ms E2E request cycle and 100 ms timeout *(illustrative)*; seconds-scale adaptation governed by SAE J3069 ≤2.5 s [Ref 2, Ref 3]. |
| **Calibration** | 7,000 lx ADB cut-off normative [Ref 1], mask plausibility bounds, E2E timeout, market ADB adaptation target (~1.1 s typical / ≤2.5 s maximum) [Ref 2, Ref 3], SOTIF glare margin *(assumption)*. |
| **Failure modes / DTC / UDS** | ADB E2E timeout `B2212-07` *(illustrative)*; asymmetric shading `B2212-08` *(illustrative)*; AFS degradation tell-tale `B2212-09` *(illustrative)*; RLS lux implausible `B2212-03` *(illustrative)*; `0x19`, `0x22`, `0x2E` under `0x27`/`0x29` [Ref 6]. |

---
