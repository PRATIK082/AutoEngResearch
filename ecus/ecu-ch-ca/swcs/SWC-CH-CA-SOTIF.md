# SWC-CH-CA-SOTIF

**Parent ECU:** `ECU-CH-CA`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-ca.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-ca.md).

### 6.3 `SWC-CH-CA-SOTIF` — ODD, Confidence and Triggering-Condition Monitor

**Purpose:** implement ISO 21448:2022 SOTIF supervision on the safety island: evaluate ODD validity, perception confidence and triggering conditions (low-confidence perception, split-mu, false-positive obstacle in a curve), and command immediate cancellation of AEB/MRM without removing driver braking.

```mermaid
flowchart LR
  ODD["Map weather and road ODD"] --> SOTIF["ODD confidence and trigger evaluation"]
  CONF["Perception and prediction confidence"] --> SOTIF
  TRIG["Split mu occlusion curve trigger flags"] --> SOTIF
  VDC["Execution deviation feedback"] --> SOTIF
  SOTIF --> OK["CA_SOTIF_OK"]
  SOTIF -->|"Triggered"| CANCEL["CA_SOTIF_Trigger and request cancellation"]
```

```mermaid
flowchart TD
  TOP["20 to 50 ms SOTIF runnable"] --> ODD{"ODD valid"}
  ODD -->|"NO"| CANCEL["Set CA_SOTIF_RESTRICTED and cancel requests"]
  ODD -->|"YES"| CONF{"Confidence above threshold"}
  CONF -->|"NO"| CANCEL
  CONF -->|"YES"| TRIG{"Triggering condition detected"}
  TRIG -->|"YES"| CANCEL
  TRIG -->|"NO"| ACK{"VDC execution acknowledged"}
  ACK -->|"NO"| CANCEL
  ACK -->|"YES"| OK["Publish CA_SOTIF_OK"]
  CANCEL --> LOG["Log scenario trigger and Dem event"]
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | ODD status, perception confidence, split-mu / occlusion / curve flags, `VDC_AuthAck` | enum, ratio, bitfield | E2E P04 + SecOC for external signals | 20–50 ms *(illustrative)* |
| Out | `CA_SOTIF_OK`, `CA_SOTIF_Trigger`, `CA_ODD_Status`, `CA_Confidence` DID | bool, bitfield, enum, ratio | Internal VFB -> `REQ`; DID via `Dcm` | 20–50 ms *(illustrative)* |

**Scheduling & calibration:** 20–50 ms *(illustrative)*, WCET 1.1 ms *(illustrative)*; calibration: confidence thresholds, trigger-condition catalogue, residual-risk acceptance criteria per ISO 21448:2022; scenario catalogue remains OEM-confidential.

**Failure modes and DTC / UDS**

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| False-positive obstacle in curve / split-mu trigger | SOTIF scenario trigger detector | Cancel AEB/MRM, preserve driver braking, log trigger | `CA_SOTIF_Trigger`, `0x19` freeze frame |
| ODD mismatch between HPC and island | Cross-partition ODD consistency check | Inhibit AEB/MRM, restrict ODD | `U0300` *(illustrative)* |
