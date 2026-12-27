# ECU-AD-CTRL Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-ctrl.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-ctrl.md).

## 5. SWC Architecture Overview and Cross-SWC Behaviour (SWE.2)

| SWC ID | Responsibility | ASIL *(illustrative)* | Partition | Period / trigger | Key inputs | Key outputs |
|---|---|---|---|---|---|---|
| `CTRL-RequestFirewall` | Envelope, dynamics and arbitration check on primary motion requests | ASIL-D | `HPC-ADAS` AP + `SAFETY-ISLAND` CP independent evaluator | 10 ms *(illustrative)* | `MotionRequest`, `EgoDynamics`, `ODDStatus`, `TimeStamp_gPTP` | `VerifiedRequest`, `RejectReason`, `DecisionHash` |
| `CTRL-DualInvertEnable` | Dual-inverted enable gate, lockstep compare, independent power/clock supervision | ASIL-D | `SAFETY-ISLAND` CP RTE | 10 ms + event *(illustrative)* | `VerifiedRequest`, `IndependentVerdict`, `SupplyStatus` | `SafetyEnable`, `FaultLatch`, `EDRTrigger` |
| `CTRL-E2ETx` | E2E Profile 5 protect, SecOC MAC, CAN FD transmit and timeout/liveliness supervision | ASIL-D | `SAFETY-ISLAND` CP + AP status bridge | 10 ms TX *(illustrative)* | `SafetyEnable`, `VerifiedRequest`, `MRMRequest` | CAN FD `BrakeSteerTorqueReq`, `TxStatus` DDS |
| `CTRL-MRM` | UN R157 Rev.1 MRM coordination, hazard lamps, standstill and restart lock, AEBS/ADS interlock | ASIL-D | `HPC-ADAS` AP + `SAFETY-ISLAND` CP | event + 10 ms *(illustrative)* | `ODDStatus`, `MapFreshness`, `TransitionDemand`, `AEBSState` | `MRMRequest`, `HazardLampReq`, `MRMReason` DID |

Diagram D5 — Cross-SWC functional decision flow (traces `REQ-CTRL-FUN-001..004`, `REQ-CTRL-SAF-002`, `REQ-CTRL-SAF-004`):

```mermaid
flowchart TD
  A["Receive primary MotionRequest and ODDStatus"] --> B{"E2E CRC counter and 30 ms timeout OK?"}
  B -->|"no"| Y["Cancel request and report U1A31"]
  B -->|"yes"| C{"gPTP package timestamp valid?"}
  C -->|"no"| Y
  C -->|"yes"| D["CTRL-RequestFirewall envelope and dynamics check"]
  D --> E{"Primary and independent verdict agree?"}
  E -->|"no"| F{"L3 active inside ISO 34503 ODD?"}
  E -->|"yes"| G{"Map freshness and ODD exit clear?"}
  G -->|"no"| F
  G -->|"yes"| H{"Dual-inverted enable words consistent?"}
  H -->|"no"| Y
  H -->|"yes"| I["CTRL-E2ETx publish E2E Profile 5 CAN FD"]
  F -->|"yes"| J["CTRL-MRM controlled stop <=4.0 m/s2 aim and hazard lamps"]
  F -->|"no"| Y
  J --> K{"Standstill and restart lock set?"}
  K -->|"no"| J
  K -->|"yes"| L["Publish MRMReason and EDR trigger"]
```

Diagram D6 — Request-to-actuation and disagreement sequence (traces `REQ-CTRL-PRF-001`, `REQ-CTRL-IF-002`, `STP-CTRL-003`):

```mermaid
sequenceDiagram
  participant PLN as "ECU-AD-PLN and ECU-AD-MAP"
  participant FW as "CTRL-RequestFirewall"
  participant ISL as "CTRL-DualInvertEnable"
  participant TX as "CTRL-E2ETx"
  participant ACT as "D2 and D1 actuators"
  participant EDR as "ECU-SY-EDR"
  PLN->>FW: "MotionRequest and ODDStatus with gPTP stamp"
  FW->>ISL: "VerifiedRequest and decision hash"
  ISL->>ISL: "Independent lockstep evaluation and dual-inverted enable"
  ISL->>TX: "SafetyEnable asserted"
  TX->>ACT: "CAN FD E2E Profile 5 and SecOC MAC"
  Note over PLN,ACT: "Fault injection: map stale or primary independent verdict mismatch"
  PLN-->>FW: "ODDStatus map age beyond TTL assumption"
  FW->>ISL: "Reject and MRM demand"
  ISL->>TX: "MRM request and hazard lamp command"
  TX->>ACT: "Controlled decel <=4.0 m/s2 aim"
  ISL->>EDR: "EDR trigger and MRM reason DID"
```

Diagram D7 — `ECU-AD-CTRL` operating modes (traces `UC-CTRL-001..006`, `REQ-CTRL-SAF-003`):

```mermaid
stateDiagram-v2
  state "INIT lockstep self test and golden slot check" as INIT
  state "ACTIVE L2 firewall fail silent" as L2
  state "ACTIVE L3 dual channel inside ODD" as L3
  state "TRANSITION_DEMAND driver takeover" as TD
  state "MRM controlled stop and hazard lamps" as MRM
  state "STANDSTILL restart lock" as STOP
  state "FAIL_SILENT request cancellation" as FS
  [*] --> INIT
  INIT --> L2 : "enable words valid"
  L2 --> L3 : "ADS activated and ODD valid"
  L3 --> L2 : "ADS deactivated and AEBS reactivated"
  L3 --> TD : "ODD exit or map staleness"
  TD --> L3 : "driver takeover accepted"
  TD --> MRM : "timeout or severe failure"
  L3 --> MRM : "dual channel disagreement"
  L2 --> FS : "E2E or timeout fault"
  L3 --> FS : "supervisor supply loss"
  MRM --> STOP : "standstill reached"
  STOP --> INIT : "new engine start run cycle"
  FS --> L2 : "fault cleared and 3 healthy cycles"
```

---
