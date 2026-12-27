# SWC-WIPER-STALL

**Parent ECU:** `ECU-BD-WIPER`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-wiper.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-wiper.md).

### 5.3 `SWC-WIPER-STALL` — Stall, Block and Thermal Protection

**Responsibility.** Detect stalled or blocked wipers from motor current and Hall/angle speed, cut current before thermal overload, attempt a calibrated reverse retry, and enforce 15 s stall withstand and I2t thermal protection [Ref 2, Ref 4].

#### 5.3.1 Block architecture

```mermaid
flowchart LR
  CMD["H-bridge drive request"] --> GATE["Dual-inverted enable gate"]
  CUR["Shunt motor current"] --> DET["Stall classifier current high and speed low"]
  HALL["Hall edges and angle speed"] --> DET
  TEMP["Temperature and I2t model"] --> TH["Thermal derate and shutdown"]
  DET -->|"Block"| CUT["Hardware current cut-off"]
  TH -->|"Overheat"| CUT
  CUT --> GATE
  DET --> RETRY["Reverse retry counter and latch"]
  RETRY --> GATE
  CUT --> DEM["Dem event with current Hall and voltage snapshot"]
  GATE --> MOT["Wiper motor and linkage"]
```

Traces: `REQ-BODY-WIP-005`, `REQ-WIP-SF-002`, `REQ-WIP-EN-003`.

#### 5.3.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["2 ms stall runnable"] --> SUP["Supply within validated 9 to 16 V"]
  SUP -->|"No"| SAFE["Hardware cut-off, latch supply DTC, inhibit AUTO"]
  SUP -->|"Yes"| CUR["Current above stall threshold"]
  CUR -->|"No"| TH["I2t below thermal shutdown"]
  CUR -->|"Yes"| HALL["Hall speed below minimum or no edges"]
  HALL -->|"No"| TH
  HALL -->|"Yes"| CUT["Cut motor current within 1 s assumption"]
  CUT --> RETRY["Reverse retry attempts remaining"]
  RETRY -->|"Yes"| REV["Reverse sweep and re-arm detection"]
  RETRY -->|"No"| LATCH["Latch block fault, inhibit AUTO and wash, keep manual if valid"]
  TH -->|"No"| DERATE["Thermal derate or shutdown and cooldown"]
  TH -->|"Yes"| DRIVE["Allow dual-inverted H-bridge drive"]
  LATCH --> DEM["Dem event and snapshot"]
  DERATE --> DEM
```

Traces: `REQ-BODY-WIP-005`, `REQ-BODY-WIP-007`; 15 s stall normative [Ref 2], cut-off timing *(illustrative)*.

#### 5.3.3 Interaction sequence (ice-block stall and recovery)

```mermaid
sequenceDiagram
  participant "SWC-WIPER-SPEED" as SPD
  participant "SWC-WIPER-STALL" as STL
  participant "Current Hall and Thermal HW" as HW
  participant "SWC-WIPER-DIAG" as DIAG
  participant "Dem" as DEM
  SPD->>STL: "LOW wipe request with dual-inverted enable"
  STL->>HW: "H-bridge drive and soft start"
  HW-->>STL: "Current high and Hall edges absent"
  STL->>HW: "Hardware current cut-off within 1 s assumption"
  STL->>HW: "Reverse retry sweep once"
  HW-->>STL: "Block persists"
  STL->>HW: "Latch motor off and release torque"
  STL->>DIAG: "Stall fault with current Hall voltage and temperature"
  DIAG->>DEM: "Dem_SetEventStatus and UDS 0x19 readback"
  STL-->>SPD: "AUTO and wash inhibited until new driver request"
```

Traces: `REQ-BODY-WIP-005`, `REQ-BODY-WIP-007`, `SCN-BODY-WIP-004`.

#### 5.3.4 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `WiperModeCmd`, shunt motor current, Hall edges/angle speed, temperature, I2t state, supply voltage, park switch. |
| **Outputs** | `StallFault`, `ThermalState`, hardware cut-off command, reverse-retry direction, dual-inverted enable word, Dem events. |
| **Scheduling** | 2 ms cyclic runnable in ASIL A *(canonical provisional)* partition; hardware comparator cut-off independent of MCU software; WCET <= 30 % of period *(illustrative)*. |
| **Calibration** | Stall current threshold, Hall minimum speed, detection window *(illustrative 1 s)*, reverse retry count *(illustrative 1)*, 15 s stall withstand and 120 s dry wipe at −18 °C [Ref 2], I2t thermal shutdown *(150 °C illustrative)* and cooldown. |
| **Failure modes / DTC / UDS** | Stall/block `B2214-08` *(illustrative)*; motor open/short `B2214-09` *(illustrative)*; thermal cut-back `B2214-10` *(illustrative)*; `0x19`, `0x14`, `0x31` stall self-test [Ref 7]. |

---
