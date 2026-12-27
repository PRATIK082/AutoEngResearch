# SWC-BD-HORN-DRIVE

**Parent ECU:** `ECU-BD-HORN`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-horn.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-horn.md).

### 5.1 `SWC-BD-HORN-DRIVE` — Horn Actuator Drive and Weld Supervision

**Responsibility.** Convert validated `AcousticDriveReq` into high-side/relay outputs with dual-inverted enables, coil current and relay-contact feedback, and hardware cut-off independent of MCU software. Implements `SWE3-HRN-001`, **Implements**: `ARCH-HRN-001`, **Status**: Approved.

#### 5.1.1 Block architecture

```mermaid
flowchart LR
  REQ["AcousticDriveReq from ALERT-ARB"] --> E2E["RTE E2EXf status gate"]
  CFG["NVM duty and variant map"] --> EN["Dual-inverted enable and duty limiter"]
  E2E --> EN
  SENS["Coil current and relay contact sense"] --> SUP["Weld open short and thermal supervisor"]
  SUP --> EN
  EN --> HS["High-side relay or solid-state H-bridge and eFuse"]
  HS --> LOAD["Dual-tone horn pair and alarm siren"]
  SUP --> FAULT["Fault classifier"]
  FAULT --> DEM["Dem event reporting"]
  WDG["SBC independent watchdog"] --> HS
```

Traces: `REQ-HRN-FN-001`, `REQ-HRN-SF-002`, `REQ-HRN-EN-003`.

#### 5.1.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["5 ms runnable entry"] --> CFGOK["NVM coding CRC valid"]
  CFGOK -->|"No"| SAFE["Mandatory-horn-only safe coding and Dem NVM fault"]
  CFGOK -->|"Yes"| E2EOK["E2E CRC counter Data-ID OK or local switch valid"]
  E2EOK -->|"No"| SILENT["De-energise network outputs and Dem comm fault"]
  E2EOK -->|"Yes"| WELD["Command OFF with residual current above threshold"]
  WELD -->|"Yes"| CUT["Hardware cut-off, latch weld DTC, warn driver"]
  WELD -->|"No"| OC["Coil current above trip or short signature"]
  OC -->|"Yes"| CUT
  OC -->|"No"| OPEN["Command ON with no current after debounce"]
  OPEN -->|"Yes"| FAULT["Latch coil open DTC, keep independent alarm path"]
  OPEN -->|"No"| TEMP["Junction above derate threshold"]
  TEMP -->|"Yes"| DERATE["Chirp duty derate, mandatory horn retained"]
  TEMP -->|"No"| DRIVE["Dual-inverted enable and drive output"]
  DERATE --> CONF["Current and contact readback"]
  DRIVE --> CONF
  CONF --> END["Publish HornDriveStatus to ARB and DIAG"]
```

Traces: `REQ-HRN-FN-001`, `REQ-HRN-DI-003`, `REQ-HRN-EN-003`; current and debounce thresholds *(illustrative)*.

#### 5.1.3 Interaction sequence (relay weld and independent alarm output)

```mermaid
sequenceDiagram
  participant "SWC-BD-ALERT-ARB" as ARB
  participant "SWC-BD-HORN-DRIVE" as DRV
  participant "Relay and Current Sense" as HW
  participant "Dem" as DEM
  participant "SWC-BD-ALERT-ARB" as ARB2
  ARB->>DRV: "Horn ON dual-inverted enable"
  DRV->>HW: "High-side gate ON"
  HW-->>DRV: "Coil current and contact closed"
  ARB->>DRV: "Horn OFF"
  HW-->>DRV: "Residual current above weld threshold"
  DRV->>HW: "Independent hardware cut-off"
  DRV->>DEM: "Dem_SetEventStatus relay weld with snapshot"
  DRV-->>ARB: "Horn path unavailable, alarm siren path healthy"
  ARB2->>HW: "Independent alarm siren output active per UN R116 6.2.8"
```

Traces: `REQ-HRN-SF-002`, `REQ-HRN-DI-003`, `REQ-BODY-ACC-007` [Ref 4].

#### 5.1.4 State machine

```mermaid
stateDiagram-v2
  state "HORN_OFF" as OFF
  state "HORN_DRIVE" as DRIVE
  state "DUTY_DERATE" as DERATE
  state "WELD_CUT_OFF" as WELD
  state "COIL_FAULT" as COIL
  state "LIMP_INDEPENDENT" as LIMP
  [*] --> OFF
  OFF --> DRIVE: "Valid drive request and dual-inverted enable"
  DRIVE --> DERATE: "Junction above derate threshold"
  DRIVE --> WELD: "Residual current with command OFF"
  DRIVE --> COIL: "Open load or short trip"
  DERATE --> DRIVE: "Temperature recovered"
  WELD --> LIMP: "Hardware cut-off and Dem stored"
  COIL --> LIMP: "Independent alarm path retained"
  LIMP --> OFF: "Fault healed or 0x14 clear and self-test pass"
  DRIVE --> OFF: "Command OFF and contact verified open"
```

Traces: `REQ-HRN-FN-001`, `REQ-HRN-SF-002`, `REQ-HRN-EN-003`.

#### 5.1.5 Interface, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `AcousticDriveReq`, `PowerModeState` via RTE; hardwired horn switch; coil current/contact/temperature ADC; NVM duty and variant map; `E2EXf` return code. |
| **Outputs** | `HornDriveStatus`, `HornFaultBitmap`, `Dem` events, high-side/relay command, dual-inverted safety word to SBC cut-off logic. |
| **Scheduling** | 5 ms cyclic runnable in ASIL-B partition; hardware interrupt/current comparator cut-off independent of MCU software; WCET <= 30 % of period *(illustrative)* [Ref 9]. |
| **Calibration** | Coil nominal current, weld threshold, open-load debounce, overcurrent trip curve, chirp duty, thermal derate/cut-off *(illustrative)*; CRC-protected NVM per `VAR-*` [Ref 18]. |
| **Failure modes / DTC / UDS** | Alarm/horn circuit open `B1A50-13` *(canonical diagnostic catalogue)*; relay weld `B2221-01` *(illustrative)*; coil open `B2221-02`; short to ground/battery `B2221-03`; overcurrent/thermal `B2221-04`; E2E invalid `U0140`; read via `0x19`, clear via `0x14`, output test via `0x2F`, self-test via `0x31` [Ref 12, Ref 20]. |
