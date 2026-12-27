# SWC-DOOR-ANTIPINCH

**Parent ECU:** `ECU-BD-DOOR`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-door.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-door.md).

### 5.2 `SWC-DOOR-ANTIPINCH` — Window Anti-Pinch and Motor Protection

**Responsibility.** Enforce the ≤100 N pinch limit in the 4–200 mm opening zone using current, Hall and optional pinch-strip inputs, command reversal before force is exceeded, execute learned top/bottom soft stops, and inhibit unprotected closing on any sensor or supply fault [Ref 2, Ref 3, Ref 4, Ref 9].

#### 5.2.1 Block architecture

```mermaid
flowchart LR
  CMD["WinCmd one-touch manual or global close"] --> ARM["Permission and anti-pinch arm gate"]
  POS["Hall position and normalisation"] --> ARM
  CUR["Shunt motor current"] --> EST["Force and slope estimator"]
  STRIP["Pinch strip pressure input"] --> EST
  SUP["Supply voltage and I2t thermal model"] --> ARM
  ARM --> DRV["H-bridge direction and PWM"]
  EST --> CMP["Pinch threshold with bump discrimination"]
  CMP -->|"Pinch detected"| REV["Reverse command and travel counter"]
  CMP -->|"No pinch"| SOFT["Soft-stop at 4 mm seal zone"]
  REV --> DRV
  SOFT --> DRV
  DRV --> MOT["Window motor and regulator"]
  EST --> CUT["Hardware cut-off and Dem reporter"]
  CUT --> DRV
```

Traces: `REQ-DOOR-FN-003`, `REQ-DOOR-SF-002`, `REQ-DOOR-SF-003`.

#### 5.2.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["2 ms anti-pinch runnable"] --> NORM["Position normalised and supply in 9 to 16 V"]
  NORM -->|"No"| SAFE["Motor off, inhibit auto-up and global close, Dem event"]
  NORM -->|"Yes"| HALL["Hall edges and current sense plausible"]
  HALL -->|"No"| SAFE
  HALL -->|"Yes"| ZONE["Opening in 4 to 200 mm anti-pinch zone"]
  ZONE -->|"No"| SOFT["Top or bottom learned soft-stop, motor off"]
  ZONE -->|"Yes"| FORCE["Estimated force above calibrated 100 N margin"]
  FORCE -->|"Yes"| REV["H-bridge reverse within 100 ms assumption"]
  FORCE -->|"No"| STALL["Current over stall limit or Hall no-progress"]
  STALL -->|"Yes"| CUT["Cut motor, reverse retry once, then latch fault"]
  STALL -->|"No"| DRIVE["Continue closing with dual-inverted enable"]
  REV --> TRAVEL["Confirm reversal travel 50 or 125 mm or 200 mm rod clearance"]
  DRIVE --> END["Publish WindowStatus to POLICY and DIAG"]
  SOFT --> END
  CUT --> END
```

Traces: `REQ-BODY-WIN-002`, `REQ-BODY-WIN-005`, `REQ-BODY-WIN-007`, `REQ-BODY-WIN-010`; 100 N / 4–200 mm normative [Ref 2, Ref 3, Ref 4], timing *(assumption)*.

#### 5.2.3 Interaction sequence (obstacle reversal and fault latch)

```mermaid
sequenceDiagram
  participant "SWC-DOOR-POLICY" as POL
  participant "SWC-DOOR-ANTIPINCH" as AP
  participant "Hall Current and Pinch Strip" as HW
  participant "Dem" as DEM
  participant "SWC-DOOR-GW-DIAG" as GW
  POL->>AP: "WinCmd one-touch up with E2E counter"
  AP->>HW: "Dual-inverted H-bridge enable and PWM"
  HW-->>AP: "Hall edges and motor current"
  HW-->>AP: "Pinch-strip or current-slope threshold crossed"
  AP->>HW: "Reverse H-bridge within 100 ms assumption"
  HW-->>AP: "Hall confirms 50 mm reopening"
  AP->>DEM: "Dem_SetEventStatus anti-pinch reversal with force snapshot"
  AP-->>POL: "WindowStatus reversed and auto-up armed"
  GW->>DEM: "UDS 0x19 snapshot readback and 0x14 clear"
```

Traces: `REQ-BODY-WIN-002`, `REQ-BODY-WIN-008`, `SCN-BODY-WIN-002`.

#### 5.2.4 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `WinCmd`, `GlobalCloseActive`, `ChildLockState`, Hall position/edges, shunt current, pinch-strip signal, supply voltage, temperature, NVM normalisation/top-stop learn. |
| **Outputs** | `WindowStatus`, `PinchEvent`, `ReversalTravel`, H-bridge PWM/direction, dual-inverted enable word, Dem events. |
| **Scheduling** | 2 ms cyclic runnable in ASIL A *(published HARA)* partition; hardware comparator current cut-off independent of MCU software; WCET <= 30 % of period *(illustrative)* [Ref 8, Ref 9]. |
| **Calibration** | Force/current threshold calibrated against 100 N / 4–200 mm rod tests, road-bump discrimination over −30 °C to +80 °C and 9–16 V [Ref 4], reversal travel ≥50 mm (UN R21 / GB 11552) / ≥125 mm (FMVSS 118 S5.2) / 200 mm rod clearance, 4 mm seal soft stop, I2t thermal model *(150 °C illustrative)*. |
| **Failure modes / DTC / UDS** | Pinch reversal event `B2210-04` *(illustrative)*; Hall fault `B2210-05` *(illustrative)*; motor open/short `B2210-06` *(illustrative)*; thermal inhibit `B2210-07` *(illustrative)*; normalisation required `B2210-08` *(illustrative)*; `0x19`, `0x14`, `0x31` normalisation routine [Ref 7]. |

---
