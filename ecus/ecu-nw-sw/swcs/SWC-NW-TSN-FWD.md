# SWC-NW-TSN-FWD

**Parent ECU:** `ECU-NW-SW`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-sw.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-sw.md).

### 4.2 `SWC-NW-TSN-FWD` — Time-Aware Forwarding & Preemption Scheduler

**Role:** Controls 802.1Qbv time-aware shaper gates and 802.1Qbu/802.3br frame preemption on the PHC timebase, enforcing class A–D separation so critical control/gPTP frames are not blocked by QM bursts. **Safety/security:** ASIL-B. **Status**: Approved · `**Implements**: REQ-SW-FR-001, REQ-SW-PERF-002, REQ-SW-PERF-003, REQ-SW-SF-003`.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Time | PHC/gPTP time from `SWC-NW-TSN-PTIME`, GCL from `SWC-NW-TSN-CFG` | Gate open/close events, preemption arming | IEEE 802.1Qbv / 802.1Qbu; CRC-protected GCL |
| Frames | Classified ingress frames from Qci stage | Express / preemptable queue assignment | VLAN PCP + signed class map |
| Health | Queue occupancy, preemption event counters | Starvation alarm, Dem DFC, SEv | Class-A starvation detection threshold *(illustrative)* |

**Scheduling:** Gate-state event-driven on PHC compare match; queue monitor 10 ms *(illustrative)*; TCAM/GCL lookup in hardware.

```mermaid
flowchart LR
  subgraph IN["Inputs"]
    PHC["PHC time and gPTP sync"]
    GCL["Signed 802.1Qbv GCL"]
    FRM["Qci filtered ingress frames"]
  end
  subgraph CORE["SWC-NW-TSN-FWD"]
    CLASS["PCP and stream class map"]
    GATE["Time aware shaper gate state"]
    PRE["802.1Qbu express preemption"]
    MON["Queue occupancy and starvation monitor"]
  end
  subgraph OUT["Outputs"]
    EXP["Express queues class A and B"]
    PRQ["Preemptable queues class C and D"]
    ALM["Dem DFC and SEv"]
  end
  PHC --> GATE
  GCL --> GATE
  FRM --> CLASS
  CLASS --> GATE
  GATE --> PRE
  PRE --> EXP
  PRE --> PRQ
  GATE --> MON
  MON --> ALM
```

```mermaid
flowchart TD
  START["Frame ready at egress"]
  SYNC{"PHC gPTP sync status valid"}
  GCL{"Active GCL CRC valid"}
  CLASS{"Frame class A or B"}
  GATE{"Scheduled gate open for class"}
  PRE{"Preemptable frame in transmission and preemption enabled"}
  TX["Transmit express frame"]
  WAIT["Hold in class queue until next gate window"]
  SAFE["Use LKG GCL and flag degraded schedule"]
  DROP["Drop or bound queue starvation and report Dem"]
  START --> SYNC
  SYNC -->|"No"| SAFE
  SYNC -->|"Yes"| GCL
  GCL -->|"No"| SAFE
  GCL -->|"Yes"| CLASS
  CLASS -->|"Yes"| GATE
  CLASS -->|"No"| GATE
  GATE -->|"Yes"| TX
  GATE -->|"No"| WAIT
  PRE -->|"Yes"| TX
  WAIT --> DROP
  SAFE --> GATE
```

```mermaid
sequenceDiagram
  participant TALK as "ZCU-FL class-A talker"
  participant QCI as "802.1Qci ingress"
  participant TAS as "SWC-NW-TSN-FWD TAS"
  participant QM as "QM class-D talker"
  participant LIST as "HPC-ADAS listener"
  QM->>TAS: "Long preemptable frame started"
  TALK->>QCI: "Class-A gPTP stamped control frame"
  QCI->>TAS: "Policing passed class-A"
  TAS->>TAS: "PHC gate open and 802.1Qbu preempt"
  TAS->>LIST: "Express frame delivered within class-A window"
  TAS->>QM: "Resume preemptable frame fragment"
  Note over TAS,LIST: "Fault injection: PHC sync invalid"
  TAS->>TAS: "Apply LKG GCL and publish degraded syncStatus"
```

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> SCHEDULED: "GCL CRC OK and PHC locked"
  SCHEDULED --> EXPRESS_WINDOW: "Class-A gate open"
  EXPRESS_WINDOW --> SCHEDULED: "Window closed"
  SCHEDULED --> PREEMPT_ACTIVE: "Express frame preempts class-D"
  PREEMPT_ACTIVE --> SCHEDULED: "Preemptable frame resumed"
  SCHEDULED --> LKG_SCHEDULE: "PHC sync or GCL CRC lost"
  LKG_SCHEDULE --> SCHEDULED: "Sync and signed schedule requalified"
  SCHEDULED --> STARVATION_ALARM: "Class-A queue exceeds bounded dwell"
  STARVATION_ALARM --> SCHEDULED: "Policer contained offending stream"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| PHC sync loss | `syncStatus` from `SWC-NW-TSN-PTIME` | Apply LKG GCL, publish degraded flag | `SW_PHC_SYNC_LOST` |
| Class-A starvation by QM burst | Queue dwell monitor *(illustrative)* | Close offending Qci stream gate, preserve class-A | `SW_QCI_STREAM_VIOLATION` |
| GCL drift vs gPTP | PHC compare mismatch | Realign at next epoch, report drift | `SW_GCL_DRIFT` |

---
