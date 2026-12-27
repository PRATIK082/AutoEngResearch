# SWC-NV-BOLOMETER-CTRL

**Parent ECU:** `ECU-AD-NV`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-nv.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-nv.md).

### 6.1 `SWC-NV-BOLOMETER-CTRL` — Bolometer & Shutter Control

**Responsibility:** Run the G5 supplier SEooC sensor front-end control loop: bolometer bias and thermoelectric stabilisation, periodic shutter non-uniformity correction, dead-pixel and flat-field map verification, lens-heater demand, and radiometric status reporting. ASIL-B *(illustrative)* health wrapper around QM sensor control; isolated by FFI from central inference.

#### 6.1.1 Block Architecture

Traces `REQ-NV-FUN-001`, `REQ-NV-ENV-002`, `SWE2-NV-001`.

```mermaid
flowchart LR
  CFG["Signed calibration and variant manifest"] --> MAP["DeadPixelAndFlatFieldMap"]
  SH["Shutter and bias command scheduler"] --> SEN["LWIR bolometer and TEC"]
  TMP["Thermal and condensation sensors"] --> SH
  SEN --> RAW["Raw 14 bit radiometric frames"]
  SEN --> NUC["Shutter NUC executor"]
  MAP --> NUC
  NUC --> STATUS["RadiometricStatus and HeaterDemand"]
  EF["ECU-EN-EFUSE heater gate"] --> SH
  STATUS --> DEM["Dem event reporter"]
```

#### 6.1.2 Decision Flowchart

Traces `REQ-NV-SAF-002`, `REQ-NV-CFG-001`, `SWE3-NV-001`.

```mermaid
flowchart TD
  START["Periodic bolometer control 10 Hz assumption"] --> VER{"Calibration hash and map valid"}
  VER -- "No" --> FS["Inhibit NUC publish and set U1A1D"]
  VER -- "Yes" --> THERM{"Sensor temperature within assumption window"}
  THERM -- "No" --> HEAT["Request heater and derate confidence"]
  THERM -- "Yes" --> SHUT{"Shutter NUC due and feedback ok"}
  SHUT -- "No" --> STALL["Report shutter stall DTC"]
  SHUT -- "Yes" --> NUC["Capture shutter reference and refresh FPN map"]
  NUC --> DEAD{"Dead pixel cluster below threshold"}
  DEAD -- "No" --> FS
  DEAD -- "Yes" --> OK["Publish RadiometricStatus and HeaterDemand"]
  HEAT --> OK
  STALL --> FS
```

#### 6.1.3 Sequence Diagram

Traces `REQ-NV-FUN-001`, `REQ-NV-DIA-002`, `UTP-NV-001`.

```mermaid
sequenceDiagram
  participant HSM as "HSM and calibration store"
  participant CTRL as "SWC-NV-BOLOMETER-CTRL"
  participant SEN as "LWIR bolometer and shutter"
  participant EF as "ECU-EN-EFUSE"
  participant DEM as "ECU-SY-DEM"
  HSM->>CTRL: "Signed NUC and dead pixel map hash"
  CTRL->>CTRL: "Verify hash against variant manifest"
  CTRL->>SEN: "Bias TEC setpoint and shutter trigger"
  SEN-->>CTRL: "Shutter feedback and die temperature"
  EF-->>CTRL: "Heater supply availability"
  SEN-->>CTRL: "Dead pixel cluster above threshold"
  CTRL->>DEM: "Report U1A1D assumption NUC integrity DTC"
  CTRL-->>SEN: "Inhibit advisories and hold heater within budget"
```

#### 6.1.4 Source State Machine

Traces `REQ-NV-ENV-002`, `SWE3-NV-001`.

```mermaid
stateDiagram-v2
  state "UNINIT no calibration hash" as UNINIT
  state "CAL_OK map verified" as CAL_OK
  state "NUC_ACTIVE shutter running" as NUC_ACTIVE
  state "HEATER_DEMAND condensation mitigation" as HEATER_DEMAND
  state "DRIFT_WARN FPN drift detected" as DRIFT_WARN
  state "LOCKED_OUT NUC or map fault" as LOCKED_OUT
  [*] --> UNINIT
  UNINIT --> CAL_OK : "signed hash verified"
  UNINIT --> LOCKED_OUT : "tampered calibration"
  CAL_OK --> NUC_ACTIVE : "periodic NUC trigger"
  NUC_ACTIVE --> CAL_OK : "shutter reference accepted"
  NUC_ACTIVE --> LOCKED_OUT : "shutter stall"
  CAL_OK --> HEATER_DEMAND : "condensation or icing detected"
  HEATER_DEMAND --> CAL_OK : "lens clear and supply nominal"
  CAL_OK --> DRIFT_WARN : "FPN drift above limit"
  DRIFT_WARN --> NUC_ACTIVE : "recalibration requested"
  DRIFT_WARN --> LOCKED_OUT : "recalibration failed"
  LOCKED_OUT --> UNINIT : "authenticated service recovery"
```

#### 6.1.5 Interfaces, Scheduling, Calibration and Failure Modes

| Aspect | Design |
|---|---|
| Inputs | Signed NUC/flat-field/dead-pixel calibration dataset, die and lens temperature, shutter end-stop feedback, e-fuse heater availability, KL30 supply status |
| Outputs | Bolometer bias/TEC/shutter commands, heater demand, `RadiometricStatus`, Dem events |
| Units / byte order | Temperature in degC, bias in V, frame depth 14 bit *(assumption)*; internal integer fixed-point, little-endian over 1000BASE-T1 link |
| Scheduling | 10 Hz bounded control runnable *(assumption)*, WCET *(assumption: <=2 ms)*, NUC burst *(assumption: <=40 ms)* on ASIL-B health resource group separate from QM inference |
| Calibration | Flat-field and dead-pixel maps signed and stored in A/B slots; writes require UDS `0x2E`/`0x31` with `0x29` Authentication or `0x27` SecurityAccess (ISO 14229-1:2026) |
| Failure modes | Shutter motor stall, bolometer dead-pixel cluster, TEC runaway, calibration hash mismatch, heater e-fuse trip, crank dip |
| DTC / UDS *(illustrative)* | `U1A1D` NV function disabled, `U1A1E` NUC integrity, `U1A1F` shutter stall, `U1A20` dead-pixel cluster, `U1A21` TEC thermal out of range; DID `0xF1C0` radiometric status via `0x22`; routine `0x31` NUC verify; clear `0x14` after authenticated session |

---
