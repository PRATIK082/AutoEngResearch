# ECU-AD-CA Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-ca.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-ca.md).

## 5. SWC Architecture Overview and Cross-SWC Behaviour (SWE.2)

| SWC | Role | ASIL *(illustrative)* | Hosting partition | Scheduling context | Primary inputs | Primary outputs |
|---|---|---|---|---|---|---|
| `CA-IndependentEval` | Diverse TTC and required-deceleration recomputation on lockstep MCU | ASIL-D | `SAFETY-ISLAND` lockstep core 0/1 | 10 ms periodic *(illustrative)* | Bounded front objects, ego speed, sensor-health bits | `IndependentTTC`, `RequiredDecel`, `Verdict` |
| `CA-DecelCheck` | Primary braking-request plausibility, UN R152 envelope and friction cap | ASIL-D | `SAFETY-ISLAND` lockstep core 0/1 | 10 ms periodic | `IndependentTTC`, primary decel request, friction estimate | `ValidatedDecel`, `DecelVeto`, `U1A1A` |
| `CA-SteerCheck` | Emergency-steering plausibility against lane, friction and EPS envelope | ASIL-D | `SAFETY-ISLAND` lockstep core 0/1 | 10 ms periodic | Lane/pose hint, primary steer request, friction | `ValidatedSteer`, `SteerVeto` |
| `CA-Watchdog` | Dual-inverted enable, lockstep/supply monitor, AEBS/ADS interlock, E2E CAN FD TX | ASIL-D | `SAFETY-ISLAND` supervisory core + HSM | 10 ms monitor + interrupt *(illustrative)* | All verdicts, `AEBS_ADS_Interlock`, supply/BIST status | `SafetyReqTx`, `MRMRequest`, DTC/EDR snapshot |

Diagram D5 — Cross-SWC functional decision flow (traces `REQ-CA-FUN-001..004`, `REQ-CA-SAF-002`, `REQ-CA-FUN-011`):

```mermaid
flowchart TD
  A["Primary decision and ISO 23150-derived front objects"] --> B{"Lockstep supply clock and BIST OK?"}
  B -->|"no"| Z["Open dual-inverted gate and report U1A80"]
  B -->|"yes"| C{"AEBS ADS interlock permits AEBS?"}
  C -->|"no"| Z
  C -->|"yes"| D["CA-IndependentEval diverse TTC"]
  D --> E{"Primary and independent verdict agree?"}
  E -->|"no"| Y["Veto and report U1A1A"]
  E -->|"yes"| F["CA-DecelCheck envelope and friction cap"]
  F --> G["CA-SteerCheck lane and EPS envelope"]
  G --> H{"All checks and E2E Profile 5 OK?"}
  H -->|"no"| Y
  H -->|"yes"| I["Dual-inverted enable and transmit CAN FD"]
  Y --> W["Cancel request and request MRM if L3 ADS active"]
```

Diagram D6 — AEBS decision and channel-disagreement sequence (traces `REQ-CA-PRF-001`, `REQ-CA-IF-003`, `STP-CA-008`):

```mermaid
sequenceDiagram
  participant SF as "ECU-AD-SF"
  participant HPC as "HPC-ADAS CA mirror"
  participant EVAL as "CA-IndependentEval"
  participant DEC as "CA-DecelCheck"
  participant WD as "CA-Watchdog"
  participant DC as "ECU-AD-DC"
  participant CH as "ECU-CH-CA and ECU-CH-ESC"
  participant EDR as "ECU-SY-EDR"
  SF->>HPC: "Front objects and primary TTC decision"
  HPC->>EVAL: "Bounded decision payload with E2E"
  EVAL->>DEC: "IndependentTTC and RequiredDecel"
  DEC->>WD: "ValidatedDecel"
  DC->>WD: "AEBS ADS interlock state ACTIVE_AEBS"
  WD->>CH: "Dual-inverted enable and CAN FD E2E Profile 5"
  Note over SF,EDR: "Fault injection: lockstep mismatch and ADS activation"
  HPC-->>EVAL: "Divergent primary TTC"
  EVAL->>WD: "Channel disagreement U1A1A"
  DC-->>WD: "ADS_ACTIVE"
  WD->>CH: "Cancel pending request and deactivate AEBS"
  WD->>EDR: "Pre-event snapshot and U1A1A U1A83"
```

Diagram D7 — `ECU-AD-CA` operating state machine (traces `REQ-CA-SAF-002`, `REQ-CA-DIA-001`, `UC-CA-003`):

```mermaid
stateDiagram-v2
  state "BOOT_BIST secure boot and lockstep BIST" as BOOT
  state "POLICY_CHECK signed thresholds and interlock config" as POLICY
  state "MONITORING evaluating but interlock inhibits AEBS" as MON
  state "ARMED_AEBS dual-inverted gate ready" as ARM
  state "ACTIVE_REQUEST validated request transmitted" as ACT
  state "FAIL_SAFE gate open and request cancelled" as FS
  state "SERVICE UDS diagnostics and calibration" as SVC
  [*] --> BOOT
  BOOT --> FS : "BIST lockstep or signature failed"
  BOOT --> POLICY : "BIST pass"
  POLICY --> FS : "threshold hash or manifest invalid"
  POLICY --> MON : "signed policy accepted"
  MON --> ARM : "AEBS enabled and ADS inactive"
  ARM --> ACT : "primary and independent verdicts agree"
  ACT --> ARM : "hazard cleared"
  ACT --> FS : "channel disagreement or E2E fault"
  ARM --> MON : "ADS activated per UN R152 Supp.6"
  MON --> ARM : "ADS deactivated and AEBS reactivated"
  MON --> FS : "supply loss or watchdog timeout"
  FS --> SVC : "authenticated diagnostic session"
  SVC --> BOOT : "signed A/B slot or calibration committed"
```

---
