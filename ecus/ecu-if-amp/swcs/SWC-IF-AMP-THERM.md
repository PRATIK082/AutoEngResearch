# SWC-IF-AMP-THERM

**Parent ECU:** `ECU-IF-AMP`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-amp.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-amp.md).

### 5.3 `SWC-IF-AMP-THERM` — Thermal Derate & Power Guard

**Block architecture (Diagram D14).** Traces `REQ-IF-AMP-E02`, `REQ-IF-AMP-E03`.

```mermaid
flowchart LR
  SENS["On-die thermal diodes and current sense"] --> TM["R_ThermalModel"]
  PWR["E2E power_mode and shed_level"] --> SG["R_SupplyGuard"]
  SG --> TM
  TM --> DR["R_DerateRamp gain cap"]
  DR --> CH["SWC-IF-AMP-CH"]
  DR --> EF["ECU-EN-TSUP eFuse coordination"]
  TM --> DEM["B1342 and U2103 with amp_temp snapshot"]
```

**Decision flowchart (Diagram D15).** Traces `REQ-IF-AMP-P02`, `REQ-IF-AMP-E03`.

```mermaid
flowchart TD
  TICK["10 ms thermal tick illustrative"] --> SUP{"Crank dip or shed_level active"}
  SUP -- "Yes" --> SHED["Shed media channels second after RSE"]
  SUP -- "No" --> TEMP{"amp_temp above 85 degC illustrative"}
  TEMP -- "Yes" --> CAP["Ramp gain cap before shutdown"]
  TEMP -- "No" --> LIM{"Junction above 125 degC illustrative"}
  LIM -- "Yes" --> OFF["Output shutdown and eFuse request"]
  LIM -- "No" --> NOM["Nominal power stage"]
  SHED --> SAFE["Retain chime lane and cluster eCall key wake"]
  CAP --> SAFE
  OFF --> SAFE
```

**Sequence diagram (Diagram D16).** Thermal derate before shutdown (traces `UC-IF-AMP-05`).

```mermaid
sequenceDiagram
  participant SENS as "Thermal sensor"
  participant THERM as "SWC-IF-AMP-THERM"
  participant CH as "SWC-IF-AMP-CH"
  participant EF as "ECU-EN-TSUP"
  SENS->>THERM: amp_temp rising above 85 degC illustrative
  THERM->>CH: Progressive gain cap and derate ramp
  CH->>CH: Retain chime lane at audible level assumption
  SENS->>THERM: amp_temp above 125 degC illustrative
  THERM->>EF: Request eFuse shed of media stage
  THERM->>CH: Shutdown media channels after derate ramp
```

**State machine (Diagram D17).** Traces `REQ-IF-AMP-E02`, `REQ-IF-AMP-E03`.

```mermaid
stateDiagram-v2
  [*] --> PWR_INIT
  PWR_INIT --> NOMINAL: Sensor parity and supply ok
  NOMINAL --> DERATE: amp_temp above 85 degC illustrative
  DERATE --> NOMINAL: Hysteresis band reached
  DERATE --> SHUTDOWN: Junction above 125 degC illustrative
  NOMINAL --> SHED_MEDIA: Crank dip or shed_level
  SHED_MEDIA --> NOMINAL: Supply restored
  SHUTDOWN --> PWR_INIT: Thermal recovery and signed restart
```

**Inputs / outputs and failure handling.** `CH_TempSense` (10 ms, hardware sensor parity), `CH_VehState` (E2E from `ECU-IF-CDC`), `CH_GainCap` (out), `CH_EFuseReq` (out), `CH_DemEvent` (out). DTCs `B1342`, `U2103`, `U2101` *(illustrative)*; occurrence and ageing counters plus `amp_temp` snapshot per `DIAG-IF-002`.
