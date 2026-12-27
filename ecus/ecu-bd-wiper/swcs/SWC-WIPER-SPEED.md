# SWC-WIPER-SPEED

**Parent ECU:** `ECU-BD-WIPER`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-wiper.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-wiper.md).

### 5.1 `SWC-WIPER-SPEED` — Speed, Rain-AUTO and Wash-Wipe Arbitration

**Responsibility.** Map validated stalk positions and RLS rain intensity to regulatory sweep frequencies and intermittent dwell, coordinate wash-wipe cycles and headlamp-cleaner interlock [Ref 2, Ref 3].

#### 5.1.1 Block architecture

```mermaid
flowchart LR
  STALK["Debounced stalk OFF INT LOW HIGH MIST"] --> VAL["SecOC and E2EXf validation"]
  RLS["LIN RainIntensity and AmbientLux"] --> PLAUS["Rain plausibility and timeout monitor"]
  VAL --> ARB["Mode and dwell arbiter"]
  PLAUS --> ARB
  NVM["Sensitivity and dwell calibration"] --> ARB
  PWR["PowerModeState and SupplyVoltage"] --> ARB
  ARB --> CMD["WiperModeCmd and speed target"]
  ARB --> WASH["Washer pump and headlamp cleaner interlock"]
  LAMP["ECU-BD-LCM headlamp ON"] --> WASH
  CMD --> PRK["To SWC-WIPER-PARK"]
  CMD --> STL["To SWC-WIPER-STALL"]
  ARB --> FAULT["RLS fallback fixed intermittent and Dem"]
  FAULT --> DIAG["To SWC-WIPER-DIAG"]
```

Traces: `REQ-BODY-WIP-001`, `REQ-BODY-WIP-002`, `REQ-BODY-WIP-004`, `REQ-BODY-WIP-007`.

#### 5.1.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["10 ms runnable entry"] --> SUP["Power mode valid and supply in 9 to 16 V"]
  SUP -->|"No"| SAFE["Inhibit AUTO and wash, command park, Dem event"]
  SUP -->|"Yes"| E2E["CAN FD SecOC MAC and E2E OK"]
  E2E -->|"No"| SAFE
  E2E -->|"Yes"| MODE["Stalk MANUAL or AUTO"]
  MODE -->|"Manual"| SPEED["Map LOW 10 to 55 or HIGH at least 45 cycles per min"]
  MODE -->|"AUTO"| RLS["RLS frame valid and plausible"]
  RLS -->|"No"| FALL["Fixed-interval intermittent and degraded indication"]
  RLS -->|"Yes"| DWELL["Map rain intensity and sensitivity to dwell"]
  SPEED --> WASH["Washer request active"]
  DWELL --> WASH
  FALL --> WASH
  WASH -->|"Yes"| PUMP["Pump within voltage range, wash-wipe, headlamp interlock"]
  WASH -->|"No"| PUBLISH["Publish WiperModeCmd and status"]
  PUMP --> PUBLISH
```

Traces: `REQ-BODY-WIP-001`, `REQ-BODY-WIP-002`, `REQ-BODY-WIP-004`; sweep frequencies normative [Ref 2], supply window *(illustrative)*.

#### 5.1.3 Interaction sequence (AUTO fading to fixed intermittent)

```mermaid
sequenceDiagram
  participant "ECU-BD-RLS" as RLS
  participant "SWC-WIPER-SPEED" as SPD
  participant "SWC-WIPER-PARK" as PRK
  participant "SWC-WIPER-DIAG" as DIAG
  participant "Dem" as DEM
  RLS->>SPD: "RainIntensity 7 with counter"
  SPD->>PRK: "AUTO intermittent dwell 2 s assumption"
  RLS--xSPD: "LIN timeout 60 ms or 1 s per coded profile"
  SPD->>SPD: "Qualify timeout and switch to fixed intermittent"
  SPD->>PRK: "Fixed dwell 4 s assumption, manual LOW or HIGH retained"
  SPD->>DIAG: "RLS degraded status"
  DIAG->>DEM: "Dem_SetEventStatus RLS LIN timeout with snapshot"
```

Traces: `REQ-BODY-WIP-002`, `REQ-BODY-WIP-006`, `SCN-BODY-WIP-003`.

#### 5.1.4 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | Stalk switch matrix, `RainIntensity`, `AmbientLux`, `PowerModeState`, `ShedCommand`, headlamp ON status, NVM sensitivity and dwell table, SecOC/E2E status. |
| **Outputs** | `WiperModeCmd`, `DwellTime`, `WasherPumpCmd`, `HeadlampCleanerReq`, `AutoDegraded`, Dem events. |
| **Scheduling** | 10 ms cyclic runnable; immediate wash-wipe sequence step table *(illustrative)*; WCET <= 30 % of period *(illustrative)*. |
| **Calibration** | Low 10–55 cycles/min, High ≥45 with ≥15 separation [Ref 2], intermittent dwell map, RLS timeout 60 ms or 1 s *(profile-dependent per [ECU-BD-RLS](./ecu-bd-rls.md))*, wash-wipe final wipe count, headlamp cleaner ≥1 period / ≥70 % efficiency [Ref 3]. |
| **Failure modes / DTC / UDS** | RLS LIN timeout `B2214-01` *(illustrative)*; stalk switch plausibility `B2214-02` *(illustrative)*; washer pump open/short `B2214-03` *(illustrative)*; low fluid `B2214-04` *(illustrative)*; `0x19`, `0x22`, `0x2F` under `0x27`/`0x29` [Ref 7]. |

---
