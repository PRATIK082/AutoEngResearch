# SWC-DCMFL-WIN

**Parent ECU:** `ECU-BD-DCM-FL`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-dcm-fl.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-dcm-fl.md).

### 5.2 `SWC-DCMFL-WIN` — Window Anti-Pinch and Motor Protection

**Responsibility.** Enforce ≤100 N reversal in the 4–200 mm opening zone using Hall position, shunt current and optional pinch strip, execute learned top/bottom soft stops, and inhibit unprotected closing on sensor or supply faults [Ref 2, Ref 3, Ref 4, Ref 9].

#### 5.2.1 Block architecture

```mermaid
flowchart LR
  CMD["WinCmd one-touch manual or global close"] --> ARM["Permission and anti-pinch arm gate"]
  POS["Hall position and normalisation"] --> ARM
  CUR["Shunt motor current"] --> EST["Force and slope estimator"]
  STRIP["Pinch strip pressure input"] --> EST
  SUP["Supply voltage and I2t thermal model"] --> ARM
  ARM --> DRV["H-bridge direction and PWM with dual-inverted enable"]
  EST --> CMP["Pinch threshold with bump discrimination"]
  CMP -->|"Pinch detected"| REV["Reverse command and travel counter"]
  CMP -->|"No pinch"| SOFT["Top soft-stop at learned 4 mm seal zone"]
  REV --> DRV
  SOFT --> DRV
  DRV --> MOT["Front-left window motor and regulator"]
  EST --> CUT["Hardware comparator cut-off and Dem"]
  CUT --> DRV
```

Traces: `REQ-BODY-WIN-002`, `REQ-BODY-WIN-006`, `REQ-BODY-WIN-007`.

#### 5.2.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["2 ms anti-pinch runnable"] --> NORM["Normalised and supply in 9 to 16 V"]
  NORM -->|"No"| SAFE["Motor off, inhibit auto-up and global close, Dem event"]
  NORM -->|"Yes"| HALL["Hall edges and current sense plausible"]
  HALL -->|"No"| SAFE
  HALL -->|"Yes"| ZONE["Opening in 4 to 200 mm anti-pinch zone"]
  ZONE -->|"No"| SOFT["Top or bottom learned soft-stop, motor off"]
  ZONE -->|"Yes"| FORCE["Estimated force above calibrated 100 N margin"]
  FORCE -->|"Yes"| REV["Reverse H-bridge within 100 ms assumption"]
  FORCE -->|"No"| STALL["Current over stall limit or Hall no-progress"]
  STALL -->|"Yes"| CUT["Cut motor, reverse retry once, latch fault"]
  STALL -->|"No"| DRIVE["Continue closing with dual-inverted enable"]
  REV --> TRAVEL["Confirm 50 or 125 mm reopening or 200 mm rod clearance"]
  DRIVE --> END["Publish WindowStatus to ZCU-FL and DIAG"]
  SOFT --> END
  CUT --> END
```

Traces: `REQ-BODY-WIN-002`, `REQ-BODY-WIN-005`, `REQ-BODY-WIN-007`, `REQ-BODY-WIN-010`; 100 N / 4–200 mm normative [Ref 2, Ref 3, Ref 4], timing *(assumption)*.

#### 5.2.3 Interaction sequence (obstacle reversal and Hall fault)

```mermaid
sequenceDiagram
  participant "ZCU-FL and BCM" as ZFL
  participant "SWC-DCMFL-WIN" as WIN
  participant "Hall Current Strip and H-bridge" as HW
  participant "SWC-DCMFL-DIAG" as DIAG
  participant "Dem" as DEM
  ZFL->>WIN: "WinCmd one-touch up with E2E counter"
  WIN->>HW: "Dual-inverted H-bridge enable and PWM"
  HW-->>WIN: "Hall position and motor current"
  HW-->>WIN: "Force threshold crossed in 4 to 200 mm zone"
  WIN->>HW: "Reverse H-bridge within 100 ms assumption"
  HW-->>WIN: "Hall confirms reversal travel"
  WIN->>DEM: "Dem_SetEventStatus anti-pinch event with snapshot"
  WIN-->>ZFL: "WindowStatus reversed"
  HW--xWIN: "Hall edges stop despite motor drive"
  WIN->>HW: "Hardware cut-off and inhibit auto-up"
  DIAG->>DEM: "UDS 0x19 Hall fault readback"
```

Traces: `REQ-BODY-WIN-002`, `REQ-BODY-WIN-007`, `SCN-BODY-WIN-002`, `SCN-BODY-WIN-004`.

#### 5.2.4 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `WinCmd`, `GlobalCloseActive`, `ChildLockState`, Hall position/edges, shunt current, pinch strip, supply voltage, temperature, NVM normalisation/top-stop learn. |
| **Outputs** | `WindowStatus`, `PinchEvent`, `ReversalTravel`, H-bridge PWM/direction, dual-inverted enable word, Dem events. |
| **Scheduling** | 2 ms cyclic runnable in ASIL A *(published HARA)* partition; hardware comparator cut-off independent of MCU software; WCET <= 30 % of period *(illustrative)* [Ref 8, Ref 9]. |
| **Calibration** | Force/current threshold calibrated against 100 N / 4–200 mm rods, road-bump discrimination over −30 °C to +80 °C and 9–16 V [Ref 4], reversal travel ≥50 mm (UN R21 / GB 11552) / ≥125 mm (FMVSS 118 S5.2) / 200 mm rod clearance, 4 mm seal soft stop, I2t thermal model *(150 °C illustrative)*. |
| **Failure modes / DTC / UDS** | Pinch reversal event `B2210-04` *(illustrative)*; Hall fault `B2210-05` *(illustrative)*; motor open/short `B2210-06` *(illustrative)*; thermal inhibit `B2210-07` *(illustrative)*; normalisation required `B2210-08` *(illustrative)*; `0x19`, `0x14`, `0x31` normalisation [Ref 7]. |

---
