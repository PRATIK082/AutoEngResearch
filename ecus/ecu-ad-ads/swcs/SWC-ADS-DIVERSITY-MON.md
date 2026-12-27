# SWC-ADS-DIVERSITY-MON

**Parent ECU:** `ECU-AD-ADS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-ads.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-ads.md).

### 6.1 `SWC-ADS-DIVERSITY-MON` — Dual-Channel Diversity Monitor

**Responsibility:** Ingest primary and diverse perception/planning outputs, compare trajectory and object-set envelopes using calibrated divergence thresholds, monitor hypervisor/resource-group health and gPTP alignment, and publish a channel-agreement verdict plus diversity fault mask. SIL-3 / ASIL-D *(illustrative)*; diverse inference models remain G5 SEooC behind FFI.

#### 6.1.1 Block Architecture

Traces `REQ-ADS-FUN-001`, `REQ-ADS-SAF-003`, `SWE2-ADS-001`.

```mermaid
flowchart LR
  A["Channel A primary inference"] --> CMP["Trajectory and object set comparator"]
  B["Channel B diverse inference"] --> CMP
  GP["802.1AS gPTP alignment"] --> CMP
  THR["Signed divergence thresholds"] --> CMP
  HV["Hypervisor and resource health"] --> WDG["Watchdog and deadline monitor"]
  CMP --> VERDICT["AgreementVerdict and DivergenceMask"]
  WDG --> VERDICT
  WDG -->|"Timeout or lockstep fault"| MRM["MRM escalation"]
  CMP -->|"Divergence above threshold"| MRM
  VERDICT --> ODD["SWC-ADS-ODD-SUPERVISOR"]
```

#### 6.1.2 Decision Flowchart

Traces `REQ-ADS-SAF-001`, `REQ-ADS-SAF-003`, `SWE3-ADS-001`.

```mermaid
flowchart TD
  IN["Aligned channel A and B outputs"] --> FRESH{"Both channels fresh and E2E valid"}
  FRESH -- "No" --> ESC["Escalate diversity fault to MRM"]
  FRESH -- "Yes" --> TIME{"Capture timestamps within calibrated skew"}
  TIME -- "No" --> ESC
  TIME -- "Yes" --> DIV{"Trajectory and object divergence within threshold"}
  DIV -- "No" --> ESC
  DIV -- "Yes" --> WDG{"Watchdog and resource budgets nominal"}
  WDG -- "No" --> ESC
  WDG -- "Yes" --> OK["Publish AgreementVerdict to ODD supervisor"]
  ESC --> DEM["Report U1A1E assumption DTC and EDR trigger"]
```

#### 6.1.3 Sequence Diagram

Traces `REQ-ADS-PRF-001`, `REQ-ADS-DIA-002`, `UTP-ADS-001`.

```mermaid
sequenceDiagram
  participant TSN as "ECU-NW-TSYNC gPTP"
  participant CHA as "Channel A primary"
  participant CHB as "Channel B diverse"
  participant DIV as "SWC-ADS-DIVERSITY-MON"
  participant ODD as "SWC-ADS-ODD-SUPERVISOR"
  participant DEM as "ECU-SY-DEM"
  TSN->>DIV: "802.1AS timebase and holdover status"
  CHA->>DIV: "Trajectory and object set with capture time"
  CHB->>DIV: "Diverse trajectory and object set with capture time"
  DIV->>DIV: "Align compare divergence and watchdog"
  DIV->>ODD: "AgreementVerdict nominal"
  CHB-->>DIV: "Divergent trajectory after model fault injection"
  DIV->>DEM: "Report U1A1E assumption divergence DTC"
  DIV-->>ODD: "DivergenceMask severe failure"
  ODD->>ODD: "Escalate to transition demand and MRM"
```

#### 6.1.4 Monitor State Machine

Traces `REQ-ADS-FUN-001`, `SWE3-ADS-001`.

```mermaid
stateDiagram-v2
  state "INIT channels not yet subscribed" as INIT
  state "SYNC_ALIGN gPTP and capability verified" as SYNC_ALIGN
  state "AGREE dual channels within threshold" as AGREE
  state "SINGLE_CHANNEL degraded but fail operational" as SINGLE_CHANNEL
  state "DIVERGENCE severe disagreement" as DIVERGENCE
  state "WATCHDOG_TIMEOUT deadline or hypervisor fault" as WATCHDOG_TIMEOUT
  state "LOCKED_OUT MRM and ADS inhibited" as LOCKED_OUT
  [*] --> INIT
  INIT --> SYNC_ALIGN : "both channels discovered and IAM authorised"
  INIT --> LOCKED_OUT : "capability or signature mismatch"
  SYNC_ALIGN --> AGREE : "divergence within threshold"
  SYNC_ALIGN --> DIVERGENCE : "initial mismatch"
  AGREE --> SINGLE_CHANNEL : "one channel stale and failover allowed"
  SINGLE_CHANNEL --> AGREE : "both channels recovered"
  SINGLE_CHANNEL --> DIVERGENCE : "surviving channel envelope violation"
  AGREE --> DIVERGENCE : "divergence above threshold"
  AGREE --> WATCHDOG_TIMEOUT : "deadline or hypervisor fault"
  DIVERGENCE --> LOCKED_OUT : "MRM completed"
  WATCHDOG_TIMEOUT --> LOCKED_OUT : "MRM completed"
```

#### 6.1.5 Interfaces, Scheduling, Calibration and Failure Modes

| Aspect | Design |
|---|---|
| Inputs | Channel A/B trajectory and object sets, ISO 23150-20 health flags, 802.1AS timebase, signed divergence thresholds, hypervisor resource telemetry |
| Outputs | `AgreementVerdict`, `DivergenceMask`, Dem events, EDR trigger request |
| Units / byte order | Position m, velocity m/s, lateral deviation m, yaw rate deg/s, SI units; big-endian SOME/IP, little-endian DDS |
| Scheduling | 20 ms *(assumption)* arbitration cycle, WCET *(assumption: <=6 ms)*, ASIL-D resource group with temporal isolation from QM inference |
| Calibration | Divergence thresholds derived from ISO 34505:2025 scenario evaluation and per-channel sensor error propagation; signed and versioned in ODD catalogue |
| Failure modes | Common-cause model defect, timestamp skew, one-channel deadline miss, hypervisor fault, lockstep error, divergence threshold tampering |
| DTC / UDS *(illustrative)* | `U1A1E` ADS MRM triggered, `U1A2D` dual-channel divergence, `U1A2E` channel deadline miss, `U1A2F` hypervisor resource violation; DID `0xF1D0` diversity status via `0x22`; routine `0x31` divergence threshold verify |

---
