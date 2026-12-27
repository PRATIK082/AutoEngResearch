# SWC-BD-STALK-MUX

**Parent ECU:** `ECU-BD-COL`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-col.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-col.md).

### 5.1 `SWC-BD-STALK-MUX` — Switch Matrix Scan and Plausibility

**Responsibility.** Convert raw ADC/DIO switch-matrix samples into validated, debounced `StalkEvent` codes with mutual-exclusion checks and fail-silent suppression on short/stuck faults. Implements `SWE3-COL-001`, **Implements**: `ARCH-COL-001`, **Status**: Approved.

#### 5.1.1 Block architecture

```mermaid
flowchart LR
  ADC["Resistor ladder ADC and DIO matrix"] --> WIN["ADC window and mutual-exclusion decoder"]
  CFG["NVM switch map and variant coding"] --> WIN
  WIN --> DEB["Debounce and transition filter"]
  DEB --> ENC["StalkEvent encoder with counter"]
  WIN --> FAULT["Short and stuck-matrix classifier"]
  FAULT --> SILENT["Fail-silent output gate"]
  ENC --> SILENT
  SILENT --> OVR["DRV-OVERRIDE and DIAG ports"]
  FAULT --> DEM["Dem event reporting"]
```

Traces: `REQ-COL-FN-001`, `REQ-COL-SF-002`, `REQ-COL-PT-002`.

#### 5.1.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["5 ms runnable entry"] --> CFGOK["NVM switch map CRC valid"]
  CFGOK -->|"No"| SILENT["Suppress all StalkEvent outputs and Dem coding fault"]
  CFGOK -->|"Yes"| WIN["ADC code inside valid window and no mutual exclusion"]
  WIN -->|"No"| SHORT["Start stuck-short debounce counter"]
  SHORT --> CONF["Fault confirmed above debounce"]
  CONF -->|"Yes"| SILENT
  CONF -->|"No"| DEB
  WIN -->|"Yes"| DEB["Switch stable for calibrated debounce"]
  DEB -->|"No"| HOLD["Hold last valid state, emit no new event"]
  DEB -->|"Yes"| ENC["Encode StalkEvent with counter and E2E"]
  ENC --> OUT["Publish to DRV-OVERRIDE and DIAG"]
  HOLD --> OUT
  SILENT --> OUT
```

Traces: `REQ-COL-FN-001`, `REQ-COL-SF-003`; ADC windows and debounce *(illustrative)*.

#### 5.1.3 Interaction sequence (stalk event and matrix short)

```mermaid
sequenceDiagram
  participant "Switch Matrix ADC" as HW
  participant "SWC-BD-STALK-MUX" as MUX
  participant "SWC-BD-DRV-OVERRIDE" as OVR
  participant "SWC-BD-COL-DIAG" as DIAG
  participant "Dem" as DEM
  HW-->>MUX: "ADC code TURN_LEFT stable"
  MUX->>DIAG: "Diagnostic raw code OK"
  MUX->>OVR: "StalkEvent TURN_LEFT with counter"
  HW-->>MUX: "ADC code outside all valid windows"
  MUX->>MUX: "Stuck-short debounce counter increments"
  MUX->>DEM: "Dem_SetEventStatus switch matrix short"
  MUX->>OVR: "Fail-silent suppress all StalkEvent outputs"
  OVR->>DIAG: "OverrideOutputsSuppressed flag"
```

Traces: `REQ-COL-DI-003`, `REQ-COL-SF-003`.

#### 5.1.4 State machine

```mermaid
stateDiagram-v2
  state "IDLE_VALID" as IDLE
  state "DEBOUNCE_PENDING" as DEB
  state "EVENT_VALID" as EVENT
  state "MATRIX_SHORT" as SHORT
  state "FAIL_SILENT" as SILENT
  [*] --> IDLE
  IDLE --> DEB: "Switch transition detected"
  DEB --> EVENT: "Stable beyond debounce and valid window"
  DEB --> SHORT: "Invalid window or mutual exclusion"
  EVENT --> IDLE: "Event consumed"
  SHORT --> SILENT: "Fault confirmed"
  SHORT --> IDLE: "Transient glitch recovered below debounce"
  SILENT --> IDLE: "Matrix healthy after self-test and 0x14 clear"
```

Traces: `REQ-COL-FN-001`, `REQ-COL-SF-003`.

#### 5.1.5 Interface, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | Switch-matrix ADC channels and DIO lines; NVM switch-map table. |
| **Outputs** | `StalkEvent` with counter, `MatrixHealth`, `Dem` events. |
| **Scheduling** | 5 ms cyclic runnable in ASIL-B partition; WCET <= 30 % of period *(illustrative)*. |
| **Calibration** | ADC window bounds per switch state, debounce time, mutual-exclusion mask, stuck-short confirmation count *(illustrative)*. |
| **Failure modes / DTC / UDS** | Switch matrix short/stuck `B2223-01` *(illustrative)*; stalk stuck `B2223-02`; E2E invalid `U0140`; read via `0x19`, switch-map coding via `0x2E` behind `0x27`/`0x29`, matrix self-test via `0x31`. |
