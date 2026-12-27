# SWC-SEAT-OCCUP

**Parent ECU:** `ECU-BD-SEAT`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-seat.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-seat.md).

### 5.1 `SWC-SEAT-OCCUP` — Occupancy Classification and Plausibility

**Responsibility.** Classify seat occupancy from mat pressure/capacitive sensing plus buckle and seat-position plausibility and publish `OccupancyState` with validity to `ECU-CH-SRS` and `ECU-BD-BCM`; on any sensor or plausibility fault publish `UNKNOWN` with validity false so the restraint controller applies its own safe strategy [Ref 15].

**Implements**: `SWE1-SEAT-001`, `REQ-SEAT-FN-001`, `REQ-SEAT-SF-002`. **Status**: Approved.

#### 5.1.1 Block architecture

```mermaid
flowchart LR
  MAT["Pressure and capacitive mat ADC"] --> FILT["Filter and moisture compensation"]
  BUCKLE["Buckle switch and seat position"] --> PL["Plausibility and classifier"]
  FILT --> PL
  NVM["NVM occupancy thresholds"] --> PL
  PL --> VAL["Validity gate and dual-inverted state"]
  VAL --> SRS["OccupancyState to ECU-CH-SRS with E2E"]
  VAL --> DEM["Dem plausibility fault reporting"]
  WDG["SBC watchdog"] --> VAL
```

Traces: `REQ-SEAT-FN-001`, `REQ-SEAT-SF-002`, `REQ-SEAT-DI-002`, [Ref 15, Ref 18].

#### 5.1.2 Decision flowchart

```mermaid
flowchart TD
  START["10 ms occupancy runnable entry"] --> CFG["Variant and NVM CRC valid"]
  CFG -->|"No"| UNK["Publish UNKNOWN validity false and Dem"]
  CFG -->|"Yes"| ADC["Mat ADC within range and no moisture fault"]
  ADC -->|"No"| UNK
  ADC -->|"Yes"| PL["Buckle and seat-position plausibility OK"]
  PL -->|"No"| UNK
  PL -->|"Yes"| CLASS["Classify EMPTY ADULT SMALL or OBJECT"]
  CLASS --> STABLE["Hysteresis and debounce stable"]
  STABLE -->|"No"| HOLD["Hold last validated state with timestamp"]
  STABLE -->|"Yes"| PUB["Publish dual-inverted OccupancyState with E2E"]
  UNK --> DEM["Dem event with mat ADC and temperature snapshot"]
```

Traces: `REQ-SEAT-SF-002`, `REQ-SEAT-DI-002`; thresholds and debounce *(illustrative)*.

#### 5.1.3 Interaction sequence (mat fault and restraint interface fallback)

```mermaid
sequenceDiagram
  participant "Seat mat and buckle" as HW
  participant "SWC-SEAT-OCCUP" as OCC
  participant "ECU-CH-SRS" as SRS
  participant "Dem" as DEM
  HW-->>OCC: "Mat ADC and buckle state"
  OCC->>SRS: "OccupancyState OCCUPIED_ADULT validity true with E2E"
  HW-->>OCC: "Moisture induced ADC out of range"
  OCC->>OCC: "Plausibility fail, set UNKNOWN validity false"
  OCC->>SRS: "OccupancyState UNKNOWN validity false with E2E"
  OCC->>DEM: "Dem occupancy sensor fault with snapshot"
```

Traces: `REQ-SEAT-FN-001`, `REQ-SEAT-SF-003`, `REQ-SEAT-DI-002`, [Ref 18].

#### 5.1.4 State machine

```mermaid
stateDiagram-v2
  state "OCC_INIT" as INIT
  state "OCC_VALID" as VALID
  state "OCC_UNSTABLE" as UNSTABLE
  state "OCC_UNKNOWN" as UNKNOWN
  [*] --> INIT
  INIT --> UNKNOWN: "NVM or ADC invalid"
  INIT --> VALID: "Calibration and ADC valid"
  VALID --> UNSTABLE: "Classifier hysteresis pending"
  UNSTABLE --> VALID: "Stable classification confirmed"
  VALID --> UNKNOWN: "Sensor or plausibility fault"
  UNSTABLE --> UNKNOWN: "Fault during transition"
  UNKNOWN --> VALID: "Fault cleared and offset relearned"
```

Traces: `REQ-SEAT-FN-001`, `REQ-SEAT-SF-002`.

#### 5.1.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | Mat pressure/capacitive ADC, buckle switch, seat position, NVM thresholds, temperature compensation, `E2EXf` status. |
| **Outputs** | `OccupancyState`, `OccupancyValidity`, dual-inverted state word, `Dem` events. |
| **Scheduling** | 10 ms cyclic runnable in ASIL-B partition; WCET <=30 % of period *(illustrative)* [Ref 17]. |
| **Calibration** | Mat offset/gain, temperature and moisture compensation, class thresholds, hysteresis/debounce *(illustrative)*; CRC-protected NVM selected by `VAR-*`. |
| **Failure modes / DTC / UDS** | Mat ADC out of range `B2217-01` *(illustrative)*; moisture/plausibility fault `B2217-02` *(illustrative)*; buckle disagreement `B2217-03` *(illustrative)*; E2E invalid `U0140` *(illustrative)*; read via `0x19`, clear via `0x14`, mat learn via `0x31` [Ref 5, Ref 18]. |

---
