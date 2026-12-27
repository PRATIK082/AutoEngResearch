# SWC-3

**Parent ECU:** `ECU-AD-DMS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-dms.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-dms.md).

### 6.3 SWC-3: `DMS-Availability` — Attention Warning, Escalation and DTC

**Responsibility.** Arbitrate driver availability from classification plus independent vehicle-control criteria, issue ISO 15005-compliant warnings, request adaptive support sensitivity and L3 transition demand, and report failure/DTC state with dual-inverted safety enable.

**Inputs / outputs.**

| Direction | Name | Type / unit | Protection |
|---|---|---|---|
| IN | `DriverStateClass`, `StateConfidence`, `SOTIFDegradation` | From `DMS-GazeInfer` | E2E CRC + counter + freshness |
| IN | `SteeringInput`, `BrakeInput`, `SeatBelt`, `ODDStatus`, `ALKSActive` | Vehicle-control and ADS status | SecOC / E2E Profile 5 |
| IN | `HMI Ack`, `WarningActuatorStatus` | Acknowledgement enum | Timeout monitor |
| OUT | `DriverAvailabilityState` | AVAILABLE / UNAVAILABLE / UNKNOWN | Dual-inverted storage + E2E Profile 5 |
| OUT | `DARS_CriteriaVector`, `TransitionDemand`, `MRM_Request` | 30 s criteria bitmap, demand flag, MRM flag | E2E CRC-16 + counter to `ECU-AD-ADS` / `SAFETY-ISLAND` |
| OUT | `WarningRequest`, `InterventionRequest`, `DSSAD_Event` | Urgency enum, sensitivity enum, timestamped record | SOME/IP + DDS QoS deadline |

**Scheduling and calibration.** Periodic `RE_AvailabilityArbiter` at 20 ms *(illustrative)* with event-triggered escalation on state-change; watchdog 50 ms *(assumption)*; FTTI 150 ms *(assumption)* to UNAVAILABLE on loss of inputs. Calibrations: two-of-criteria mapping over 30 s *(sourced: UN R157)*, transition-demand window *(OEM-calibrated assumption)*, occlusion warning 10 s *(sourced: Euro NCAP v1.2)*, HMI suppression/reinstatement at journey start *(sourced)*.

**Failure modes and DTC/UDS.** Stale classification `U1A30` *(illustrative)*, conflicting availability criteria `U1A31` *(illustrative)*, warning actuator failure `U1A32` *(illustrative)*, dual-inverted enable mismatch `U1A33` *(illustrative)*, watchdog/E2E loss `U1A34` *(illustrative)*. Safe state is `UNAVAILABLE` plus transition-demand/MRM request; no path to `AVAILABLE` on fault.

```mermaid
flowchart LR
  ST["DriverStateClass and confidence"] --> CRIT["Two-criteria DARS evaluation over 30 s"]
  VEH["Steering brake and seat belt"] --> CRIT
  ODD["ODDStatus and ALKSActive"] --> ARB["Availability arbitration dual-inverted"]
  CRIT --> ARB
  WDG["Watchdog and E2E monitor"] --> ARB
  ARB --> WARN["Warning escalation ISO 15005 urgency"]
  ARB --> INT["Forward and Lane Support Sensitivity request"]
  ARB --> TD["Transition demand to ECU-AD-ADS"]
  ARB --> ISL["Fail-safe unavailable to SAFETY-ISLAND"]
  ARB --> EDR["DSSAD event to ECU-SY-EDR"]
  ARB --> DEM["Dem DTC U1A30 to U1A34"]
```

```mermaid
flowchart TD
  IN["Arbitration tick 20 ms"] --> WDG{"Watchdog E2E and freshness OK?"}
  WDG -->|"no"| FS["Force UNAVAILABLE and set U1A34"]
  WDG -->|"yes"| INV{"Dual-inverted enable words agree?"}
  INV -->|"no"| FS
  INV -->|"yes"| L3{"ALKS active?"}
  L3 -->|"yes"| DARS{"At least two criteria available in 30 s?"}
  DARS -->|"no"| TD["Publish UNAVAILABLE and transition demand"]
  DARS -->|"yes"| CHK{"Non-transient or unresponsive state?"}
  CHK -->|"yes"| TD
  CHK -->|"no"| L2{"Transient state or occlusion?"}
  L3 -->|"no"| L2
  L2 -->|"yes"| ESC["Warn and request support sensitivity"]
  L2 -->|"no"| AVAIL["Publish AVAILABLE"]
  TD --> MRM{"Recovery inside calibrated window?"}
  MRM -->|"no"| MRMO["Request MRM through ECU-AD-ADS"]
```

```mermaid
sequenceDiagram
  participant INF as "DMS-GazeInfer"
  participant AVA as "DMS-Availability"
  participant HMI as "HPC-COCKPIT HMI"
  participant DC as "ECU-AD-DC"
  participant ADS as "ECU-AD-ADS"
  participant ISL as "SAFETY-ISLAND"
  participant EDR as "ECU-SY-EDR"
  INF->>AVA: "Unresponsive state with high confidence"
  AVA->>AVA: "Check dual-inverted enable and criteria bitmap"
  AVA->>HMI: "Distinct urgent warning within 1 s"
  HMI-->>AVA: "Warning actuator acknowledgement"
  AVA->>DC: "Emergency Function and sensitivity request"
  AVA->>ADS: "Driver unavailable and transition demand"
  AVA->>EDR: "DARS unavailable event with timestamp"
  Note over INF,ISL: "Fault injection: supply watchdog expiry"
  INF-->>AVA: "No publication for 50 ms"
  AVA->>AVA: "Dual-inverted enable forced to fail-safe"
  AVA->>ISL: "UNAVAILABLE and MRM supervision request"
  AVA->>EDR: "DMS fault and transition demand reason"
```

```mermaid
stateDiagram-v2
  state "AVAILABLE two criteria satisfied" as AVAIL
  state "WARN transient escalation" as WARN
  state "SUPPORT sensitivity intervention active" as SUP
  state "UNAVAILABLE transition demand" as UNAV
  state "MRM_REQUEST handover expired" as MRM
  state "FAIL_SAFE internal fault" as FS
  state "SERVICE diagnostics and calibration" as SVC
  [*] --> AVAIL
  AVAIL --> WARN : "long distraction VATS phone or occlusion"
  WARN --> SUP : "within 1 s of off-road glance"
  SUP --> AVAIL : "state ended plus 2 s debounce"
  AVAIL --> UNAV : "criteria below two or non-transient state"
  WARN --> UNAV : "unresponsive after warning"
  UNAV --> AVAIL : "driver response inside window and criteria restored"
  UNAV --> MRM : "window expired without response"
  AVAIL --> FS : "watchdog E2E or dual-inverted mismatch"
  WARN --> FS : "actuator fault and no acknowledgement"
  FS --> UNAV : "force transition demand"
  FS --> SVC : "authenticated diagnostic session"
  SVC --> AVAIL : "fault cleared and signed calibration committed"
```
