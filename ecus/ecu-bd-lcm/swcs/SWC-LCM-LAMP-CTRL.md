# SWC-LCM-LAMP-CTRL

**Parent ECU:** `ECU-BD-LCM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-lcm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-lcm.md).

### 5.1 `SWC-LCM-LAMP-CTRL` — Exterior Lamp and Automatic Low Beam Control

**Responsibility.** Arbitrate manual stalk and AUTO requests, apply UN R48 Annex 13 thresholds with debounce and exit delay, and drive regional high-side lamp outputs with dual-inverted enables [Ref 1, Ref 4].

#### 5.1.1 Block architecture

```mermaid
flowchart LR
  STALK["Manual stalk OFF POS LOW AUTO"] --> VAL["SecOC and E2EXf validation"]
  RLS["LIN AmbientLux"] --> DEB["Debounce and hysteresis 3 of 5"]
  VAL --> ARB["Manual priority and AUTO arbiter"]
  DEB --> ARB
  NVM["Annex 13 thresholds and exit delay"] --> ARB
  PWR["PowerModeState and ShedCommand"] --> ARB
  ARB --> OUT["Dual-inverted lamp enable and PWM"]
  OUT --> HS["Regional high-side lamp drivers"]
  HS --> LAMPS["Position DRL low high stop reverse lamps"]
  HS --> CUR["Current and temperature feedback"]
  CUR --> DIAG["To SWC-LCM-DIAG"]
  ARB --> FALL["RLS fault fail-to-ON low beam and Dem"]
  FALL --> DIAG
```

Traces: `REQ-BODY-EXT-011`, `REQ-BODY-EXT-012`, `REQ-BODY-EXT-036`, `REQ-BODY-EXT-037`.

#### 5.1.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["10 ms runnable entry"] --> SUP["Supply above 6.5 V and NVM CRC valid"]
  SUP -->|"No"| SAFE["Outputs off above keep-alive, Dem undervoltage or NVM fault"]
  SUP -->|"Yes"| E2E["CAN FD SecOC MAC and E2E OK"]
  E2E -->|"No"| HOLD["Hold last safe lamp state and Dem E2E fault"]
  E2E -->|"Yes"| MANUAL["Manual LOW or POS selected"]
  MANUAL -->|"Yes"| DRIVE["Manual priority within one cycle, enable lamp group"]
  MANUAL -->|"No"| RLS["RLS LIN frame valid and plausible"]
  RLS -->|"No"| FAILON["Fail-to-ON low beam in AUTO, manual retained, Dem"]
  RLS -->|"Yes"| THR["Lux below 1000 or above 7000 with debounce"]
  THR -->|"Below 1000"| ON["Low beam ON within 2 s norm"]
  THR -->|"Above 7000"| DELAY["Exit delay 5 to 300 s norm"]
  THR -->|"Mid band"| HOLD
  ON --> DRIVE
  DELAY --> HOLD
  FAILON --> DRIVE
  DRIVE --> PUBLISH["Publish LampStatus to DIAG and ADB"]
```

Traces: `REQ-BODY-EXT-011`, `REQ-BODY-EXT-012`, `REQ-BODY-EXT-036`, `REQ-BODY-EXT-037`; Annex 13 limits normative [Ref 1], debounce *(illustrative)*.

#### 5.1.3 Interaction sequence (tunnel entry and RLS failure)

```mermaid
sequenceDiagram
  participant "ECU-BD-RLS" as RLS
  participant "SWC-LCM-LAMP-CTRL" as LCTL
  participant "High-side Lamp Drivers" as HS
  participant "SWC-LCM-DIAG" as DIAG
  participant "Dem" as DEM
  RLS->>LCTL: "AmbientLux 600 lx with LIN counter"
  LCTL->>LCTL: "3 of 5 samples below 1000 lx assumption"
  LCTL->>HS: "Dual-inverted low beam enable within 2 s norm"
  RLS--xLCTL: "LIN timeout 60 ms or 1 s per coded profile"
  LCTL->>HS: "Fail-to-ON low beam, manual switch retained"
  LCTL->>DIAG: "Auto lighting fault status"
  DIAG->>DEM: "Dem_SetEventStatus with lux and voltage snapshot"
```

Traces: `REQ-BODY-EXT-036`, `REQ-BODY-EXT-037`, `SCN-BODY-EXT-021`, `SCN-BODY-EXT-022`.

#### 5.1.4 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | Manual stalk, `AmbientLux`, `PowerModeState`, `ShedCommand`, `BrakeRequest`, `ReverseGear`, NVM Annex 13 calibration, SecOC/E2E status. |
| **Outputs** | `LampCmd` (position/DRL/low/high/stop/reverse), dual-inverted safety word, `AutoLowBeamState`, Dem events. |
| **Scheduling** | 10 ms cyclic runnable in ASIL-B *(illustrative)* partition; WCET <= 30 % of period *(illustrative)*. |
| **Calibration** | ON <1,000 lx ≤2 s, OFF >7,000 lx 5–300 s [Ref 1], debounce 3 of 5 at 100 ms and exit delay 15–60 s *(illustrative)*, undervoltage shed/safe thresholds 9 V / 6.5 V *(illustrative)*. |
| **Failure modes / DTC / UDS** | Low-beam output failure `B2212-01` *(illustrative)*; DRL/position fault `B2212-02` *(illustrative)*; RLS LIN timeout `B2212-03` *(illustrative)*; E2E invalid `U0140` *(illustrative)*; `0x19`, `0x14`, `0x22` DID [Ref 6]. |

---
