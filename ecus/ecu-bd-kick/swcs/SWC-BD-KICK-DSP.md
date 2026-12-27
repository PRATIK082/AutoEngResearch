# SWC-BD-KICK-DSP

**Parent ECU:** `ECU-BD-KICK`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-kick.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-kick.md).

### 5.1 `SWC-BD-KICK-DSP` — Electrode Signal Conditioning and Gesture Classification

**Responsibility.** Convert raw differential capacitance (and optional radar micro-Doppler) into a bounded `KickGesture` quality estimate with temperature/drift compensation and false-positive rejection [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1.2. Interface: `Adc_RawElectrode[3]`, `Radar_Track` → `KickGesture`, `GestureQuality`, `ElectrodeFaultBitmap` via RTE sender-receiver ports.

#### 5.1.1 Block architecture

```mermaid
flowchart LR
  ADC["MCAL Adc differential electrodes and radar"] --> FILT["Baseline drift and low-pass filter"]
  TEMP["Ambient and die temperature"] --> FILT
  CFG["NVM gesture calibration and variant gate"] --> FILT
  FILT --> FEAT["Feature extraction sweep arc dwell and height"]
  FEAT --> CLS["Two-stage gesture classifier"]
  CLS --> QUAL["Quality and plausibility monitor"]
  QUAL -->|"KickGesture and GestureQuality"| AUTH["SWC-BD-KICK-AUTH-GATE"]
  QUAL -->|"ElectrodeFaultBitmap"| DIAG["SWC-BD-DIAG"]
  WDG["WdgM alive supervision"] --> CLS
```

Traces: `REQ-KICK-FN-001`, `REQ-KICK-PT-001`, `REQ-KICK-EN-003`.

#### 5.1.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["5 ms DSP runnable"] --> CFGOK["Variant and calibration CRC valid"]
  CFGOK -->|"No"| SAFE["Gesture INVALID, electrodes off, Dem coding fault"]
  CFGOK -->|"Yes"| HWOK["ADC range and electrode plausibility OK"]
  HWOK -->|"No"| FAULT["Gesture INVALID, latch electrode DTC"]
  HWOK -->|"Yes"| DRIFT["Update slow baseline drift estimate"]
  DRIFT --> FEAT["Compute sweep arc dwell and approach arc"]
  FEAT --> MATCH["Signature inside calibrated envelope"]
  MATCH -->|"No"| REJECT["Gesture INVALID, no wake escalation"]
  MATCH -->|"Yes"| WET["Wet and wash plausibility veto clear"]
  WET -->|"No"| REJECT
  WET -->|"Yes"| EMIT["Emit KickGesture with GestureQuality"]
```

Traces: `REQ-KICK-FN-003`, `REQ-KICK-EN-003`; thresholds *(illustrative)*.

#### 5.1.3 Interaction sequence (gesture and electrode fault)

```mermaid
sequenceDiagram
  participant "AFE and ADC" as HW
  participant "SWC-BD-KICK-DSP" as DSP
  participant "SWC-BD-KICK-AUTH-GATE" as AUTH
  participant "Dem and Dcm" as DEM
  HW-->>DSP: "Differential capacitance samples and temperature"
  DSP->>DSP: "Baseline update and feature extraction"
  DSP->>AUTH: "KickGesture valid and quality score"
  HW-->>DSP: "Open electrode signature on channel 2"
  DSP->>DEM: "Dem_SetEventStatus electrode open with voltage temperature snapshot"
  DSP->>AUTH: "KickGesture INVALID and ElectrodeFaultBitmap"
  AUTH-->>DSP: "Auth hold denied"
```

Traces: `REQ-KICK-DI-003`, `REQ-KICK-FN-003`.

#### 5.1.4 State machine

```mermaid
stateDiagram-v2
  state "BASELINE_LEARN" as BASELINE_LEARN
  state "IDLE_MONITOR" as IDLE_MONITOR
  state "CANDIDATE" as CANDIDATE
  state "CLASSIFIED" as CLASSIFIED
  state "REJECTED" as REJECTED
  state "ELECTRODE_FAULT" as ELECTRODE_FAULT
  [*] --> BASELINE_LEARN
  BASELINE_LEARN --> IDLE_MONITOR: "Stable baseline for calibrated settle time"
  IDLE_MONITOR --> CANDIDATE: "Differential above noise floor"
  CANDIDATE --> CLASSIFIED: "Signature envelope matched"
  CANDIDATE --> REJECTED: "Signature outside envelope"
  CLASSIFIED --> IDLE_MONITOR: "Gesture emitted"
  REJECTED --> IDLE_MONITOR: "Debounce elapsed"
  IDLE_MONITOR --> ELECTRODE_FAULT: "Open short or ADC saturation"
  ELECTRODE_FAULT --> BASELINE_LEARN: "Root cause cleared and 0x31 self-test"
```

Traces: `REQ-KICK-FN-001`, `REQ-KICK-FN-003`; settle time *(illustrative)*.

#### 5.1.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `Adc_RawElectrode[3]`, optional `Radar_Track`, ambient/die temperature, NVM calibration, WdgM alive. |
| **Outputs** | `KickGesture`, `GestureQuality`, `ElectrodeFaultBitmap`, `Dem` events. |
| **Scheduling** | 5 ms cyclic runnable in QM partition; WCET <= 30 % of period *(illustrative)*; independent of ASIL tailgate task scheduling [Ref 22]. |
| **Calibration** | Electrode noise floor, low-pass cutoff, drift time constant, sweep arc/dwell/height envelope, wet-film veto thresholds *(illustrative)*; CRC-protected NVM dataset selected by `VAR-*` [Ref 13]. |
| **Failure modes / DTC / UDS** | Electrode open `B2224-01` *(illustrative)*; short to ground `B2224-02` *(illustrative)*; short to battery / ADC saturation `B2224-03` *(illustrative)*; drift out of range `B2224-04` *(illustrative)*; calibration CRC `B2224-05` *(illustrative)*; read via `0x19`, clear via `0x14`, self-test/baseline learn via `0x31` [Ref 11]. |

---
