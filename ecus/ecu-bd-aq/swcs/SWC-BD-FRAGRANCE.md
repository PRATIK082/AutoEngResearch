# SWC-BD-FRAGRANCE

**Parent ECU:** `ECU-BD-AQ`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-aq.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-aq.md).

### 5.2 `SWC-BD-FRAGRANCE` — Fragrance Dosing and Cartridge Supervision

**Responsibility.** Drive the dosing pump within a bounded dose-per-hour and occupancy/ventilation gate, detect pump stall and empty cartridge, and inhibit on defrost or ajar state. Implements `SWE3-AQ-001`, **Implements**: `ARCH-AQ-001`, **Status**: Approved.

#### 5.2.1 Block architecture

```mermaid
flowchart LR
  CMD["FragranceCmd and Profile via RTE"] --> AUTH["E2E and SecOC status gate"]
  OCC["OccupancyState and VentilationActive"] --> GATE["Dose gate and hourly limiter"]
  CFG["NVM fragrance duty and variant map"] --> GATE
  AUTH --> GATE
  SENS["Pump current and cartridge level"] --> SUP["Stall and empty supervision"]
  SUP --> GATE
  GATE --> HS["Dosing pump high-side and eFuse"]
  HS --> PUMP["Fragrance cartridge and dosing pump"]
  SUP --> DEM["Dem event reporting"]
  WDG["SBC independent watchdog"] --> HS
```

Traces: `REQ-AQ-FN-002`, `REQ-AQ-SF-002`, `REQ-AQ-EN-003`.

#### 5.2.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["50 ms runnable entry"] --> CFGOK["Variant coding CRC valid"]
  CFGOK -->|"No"| OFF["Dosing off, Dem coding fault"]
  CFGOK -->|"Yes"| AUTH["E2E CRC counter and SecOC OK"]
  AUTH -->|"No"| OFF2["Dosing off, Dem comm fault"]
  AUTH -->|"Yes"| GATE["Occupancy valid ventilation active no defrost no ajar"]
  GATE -->|"No"| OFF
  GATE -->|"Yes"| HOURLY["Hourly dose budget remaining"]
  HOURLY -->|"No"| OFF
  HOURLY -->|"Yes"| STALL["Pump current outside expected window or cartridge empty"]
  STALL -->|"Yes"| FAULT["E-fuse cut-off, latch DTC, disable dosing"]
  STALL -->|"No"| DRIVE["Gate pump pulse with bounded duty"]
  DRIVE --> OUT["Publish FragranceStatus and dose counter"]
  OFF --> OUT
  OFF2 --> OUT
  FAULT --> OUT
```

Traces: `REQ-AQ-FN-002`, `REQ-AQ-DI-003`; dose/time/current limits *(illustrative)*.

#### 5.2.3 Interaction sequence (dosing stall and defrost suspend)

```mermaid
sequenceDiagram
  participant "HPC-COCKPIT" as HPC
  participant "SWC-BD-AQ-DIAG" as DIAG
  participant "SWC-BD-FRAGRANCE" as FRAG
  participant "Dosing Pump and eFuse" as HW
  participant "ECU-BD-HVAC" as HVAC
  participant "Dem" as DEM
  HPC->>DIAG: "FragranceCmd SOME/IP with sequence counter"
  DIAG->>FRAG: "Validated dosing request and occupancy"
  FRAG->>HW: "Bounded pump pulse"
  HW-->>FRAG: "No current rise after debounce"
  FRAG->>HW: "E-fuse cut-off"
  FRAG->>DEM: "Dem_SetEventStatus dosing pump stall"
  HVAC->>DIAG: "DefrostReq ON"
  DIAG->>FRAG: "Suspend dosing"
  FRAG-->>DIAG: "FragranceStatus suspended and fresh-air purge"
```

Traces: `REQ-AQ-FN-002`, `REQ-AQ-SF-002`, `REQ-AQ-DI-003`.

#### 5.2.4 Interface, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `FragranceCmd`, `OccupancyState`, `VentilationActive`, `DefrostReq`, `AjarState` via RTE; pump current/cartridge sense; NVM dose limits. |
| **Outputs** | `FragranceStatus`, `DoseCounter`, pump high-side/eFuse command, `Dem` events. |
| **Scheduling** | 50 ms cyclic runnable in QM partition; eFuse cut-off independent of MCU software. |
| **Calibration** | Dose per pulse, maximum dose per hour, stall debounce, cartridge-empty threshold, purge time *(illustrative)*. |
| **Failure modes / DTC / UDS** | Dosing pump stall `B2222-03` *(illustrative)*; cartridge empty `B2222-04`; E2E invalid `U0140`; read via `0x19`, dosing coding via `0x2E` behind `0x27`/`0x29`, pump test via `0x31`. |
