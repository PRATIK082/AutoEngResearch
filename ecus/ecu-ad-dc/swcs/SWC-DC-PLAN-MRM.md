# SWC-DC-PLAN-MRM

**Parent ECU:** `ECU-AD-DC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-dc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-dc.md).

### 6.3 `SWC-DC-PLAN-MRM` — Planning / Control & MRM Supervisor

**Responsibility:** Select behaviour state and generate bounded longitudinal/lateral motion requests from the domain scene model, ODD status, DMS availability and V2X advisories; check requests against vehicle and actuator envelopes, driver override and dual-channel agreement before handing them to the `SAFETY-ISLAND` supervisor (`ECU-AD-CTRL` / `ECU-AD-CA` / `ECU-SY-SAFE`) for final E2E-encoded CAN FD transmission to D2/D1. ASIL-D *(illustrative)*; requests only, never direct actuator drive.

#### 6.3.1 Block Architecture

Traces `REQ-DCDC-FUN-003`, `REQ-DCDC-SAF-004`, `REQ-DCDC-IF-002`.

```mermaid
flowchart LR
  WORLD["DomainSceneModel"] --> BEH["BehaviourAndODDArbiter"]
  DMS["ECU-AD-DMS availability"] --> BEH
  V2X["Authenticated V2X advisory"] --> BEH
  TSR["ECU-AD-TSR speed limit"] --> BEH
  BEH --> PLAN["TrajectoryAndSpeedPlanner"]
  PLAN --> ENV["ActuatorEnvelopeAndOverrideGate"]
  ENV --> SUP["DualChannelAgreementGate"]
  ISL["SAFETY-ISLAND ECU-AD-CTRL"] --> SUP
  SUP -->|"Agreement"| REQ["BoundedMotionRequest to island"]
  SUP -->|"Mismatch or severe fault"| MRM["MRMCoordinator"]
  ENV -->|"OutOfEnvelope"| MRM
  BEH -->|"ODD exit"| TD["TransitionDemandGenerator"]
  TD --> MRM
  MRM --> EDR["EDR latch and hazard lights request"]
  REQ --> SVC["ModeArbitration and ODDStatus services"]
```

#### 6.3.2 Decision Flowchart

Traces `REQ-DCDC-SAF-001`, `REQ-DCDC-SAF-003`, `REQ-DCDC-SAF-004`, `UC-AD-010`.

```mermaid
flowchart TD
  IN["Scene model ODD and DMS inputs"] --> ODD{"ODD valid and DMS ready"}
  ODD -- "No planned or unplanned exit" --> TD["Issue transition demand and escalate within 4 s per UN R157"]
  ODD -- "No severe failure" --> MRM["Immediate MRM per UN R157 clause 5.4.4.1.1"]
  ODD -- "Yes" --> PLAN["Generate bounded trajectory and speed profile"]
  PLAN --> ENV{"Envelope driver override and brake capability pass"}
  ENV -- "No" --> SUPP["Suppress request and notify HMI"]
  ENV -- "Yes" --> AGREE{"Island diverse evaluator agrees"}
  AGREE -- "No" --> MRM
  AGREE -- "Yes" --> SEND["Forward E2E request to island for CAN FD encoding"]
  TD --> DRV{"Driver resumed before MRM start earliest 10 s"}
  DRV -- "Yes" --> IN
  DRV -- "No" --> MRM
  MRM --> STOP["Decelerate at most 4.0 m/s2 aim standstill hazard lights EDR"]
```

#### 6.3.3 Sequence Diagram

Traces `REQ-DCDC-SAF-004`, `REQ-DCDC-IF-002`, `STP-DCDC-004`.

```mermaid
sequenceDiagram
  participant FUS as "SWC-DC-FUSION-WORLD"
  participant DMS as "ECU-AD-DMS"
  participant PLN as "SWC-DC-PLAN-MRM"
  participant ISL as "ECU-AD-CTRL SAFETY-ISLAND"
  participant DRV as "Driver"
  participant ACT as "D2 ESC EPS BBW"
  participant EDR as "ECU-SY-EDR"
  FUS->>PLN: "DomainSceneModel ODD valid"
  DMS->>PLN: "Driver availability score"
  PLN->>ISL: "Bounded motion request and dual-channel hash"
  ISL-->>PLN: "Agreement verdict"
  ISL->>ACT: "E2E Profile 5 CAN FD request"
  Note over DRV,EDR: "Fault injection: ODD exit with no driver response"
  FUS->>PLN: "ODD invalid at planned highway exit"
  PLN->>DRV: "Transition demand and HMI escalation within 4 s"
  DRV-->>PLN: "No takeover response"
  PLN->>ISL: "MRM request earliest 10 s after transition demand"
  ISL->>ACT: "In-lane controlled braking to standstill"
  ISL->>EDR: "Latch MRM snapshot and hazard lights"
  ACT-->>ISL: "Standstill confirmed and move-away inhibited"
```

#### 6.3.4 MRM Supervisor State Machine

Traces `REQ-DCDC-FUN-003`, `REQ-DCDC-SAF-004`, `UN R157 Rev.1 clauses 5.4–5.5`.

```mermaid
stateDiagram-v2
  state "IDLE no automated control" as IDLE
  state "ACTIVE trajectory control" as ACTIVE
  state "TRANSITION_DEMAND driver takeover requested" as TRANSITION_DEMAND
  state "ESCALATED haptic and visual escalation" as ESCALATED
  state "MRM controlled in-lane stop" as MRM
  state "SAFE_STOP standstill hazard lights EDR" as SAFE_STOP
  state "REACTIVATION_LOCK new run cycle required" as REACTIVATION_LOCK
  [*] --> IDLE
  IDLE --> ACTIVE : "ODD valid and driver activation and DMS ready"
  ACTIVE --> TRANSITION_DEMAND : "planned exit or unplanned event or system failure"
  ACTIVE --> MRM : "severe ALKS or vehicle failure immediate"
  TRANSITION_DEMAND --> ACTIVE : "driver resumed and ODD valid"
  TRANSITION_DEMAND --> ESCALATED : "4 s escalation deadline per UN R157"
  ESCALATED --> MRM : "earliest 10 s after demand start without takeover"
  MRM --> SAFE_STOP : "deceleration aim <=4.0 m/s2 and standstill"
  SAFE_STOP --> REACTIVATION_LOCK : "system deactivated hazard lights remain on"
  REACTIVATION_LOCK --> IDLE : "new engine start or run cycle only"
```

#### 6.3.5 Interfaces, Scheduling, Calibration and Failure Modes

| Aspect | Design |
|---|---|
| Inputs | `DomainSceneModel`, `DegradationMask`, `ECU-AD-DMS` availability, `ECU-AD-TSR` limit, authenticated V2X advisory, driver override switches, island agreement verdict |
| Outputs | Bounded motion request to `ECU-AD-CTRL`, transition demand, MRM request, `ModeArbitration` and `ODDStatus` SOME/IP services, hazard-light and EDR trigger requests |
| Units / byte order | Acceleration in m/s2, curvature in 1/m, speed in m/s; CAN FD E2E Profile 5 with explicit byte order and signal scaling *(illustrative pending D2/D1 interface control document)* |
| Scheduling | 10 ms *(assumption)* periodic planning/MRM runnable, WCET *(assumption: <=4 ms)*; transition-demand escalation timer checked every cycle; hard state transitions with dual-inverted safety enable word *(ISO 26262-6:2018 defensive practice)* |
| Calibration | ODD polygon and road-class definitions, headway and lateral-acceleration limits, deceleration target <=4.0 m/s2 (UN R157 Rev.1 clause 5.5.2), transition and escalation timers (UN R157 clauses 5.4.3.2, 5.4.4.1); signed parameter set with hash check |
| Failure modes | Planner divergence, ODD supervisor deadlock, stale degradation mask, dual-channel mismatch, driver override lost, MRM timer overrun, E2E encode failure |
| DTC / UDS *(illustrative)* | `U1A1B` DC coordination fault, `U1A30` ODD supervisor deadlock, `U1A31` dual-channel mismatch, `U1A32` envelope rejection, `U1A33` MRM timeout, `U1A34` transition-demand supervision fault; DID `0xF1A2` active mode/ODD via `0x22`, `0x19` DTC read, `0x31` ODD parameter verification routine, `0x14` clear after `0x29` SecurityAccess |

---

## Reality Cross-Check

1. **ISO 23150 edition status.** ISO 23150:2023 is listed as withdrawn on 2026-06-29 and replaced by the published 2026 multi-part series (ISO 23150-1:2026 general principles, ISO 23150-2:2026 object-level interfaces, ISO 23150-20:2026 supportive and sensor input interfaces). Earlier repository prose citing ISO 23150:2023 as current is stale; this dossier uses the 2026 part structure while noting AUTOSAR AP R24-11 `SWS_SensorInterfaces` still references ISO 23150:2021 (accessed 2026-12-26).
2. **AUTOSAR AP R24-11 sensor-interface limits.** `SWS_ADI_00005` requires adaptive applications to process sensor data by embedded timestamp rather than arrival time; `SWS_ADI_00010` fixes optional signal presence at design time via a capability vector; section 4.1.2 states sensor control interfaces (reset, initialisation, calibration) are **not** supported. Therefore `SWC-DC-SENSOR-SYNC` cannot issue sensor calibration commands over `ara::adi::sensoritf`; calibration and reset must be routed through the separate diagnostic or UCM path, and this is reflected in the DTC/UDS tables above.
3. **SOTIF standard status.** ISO/PAS 21448:2019 was withdrawn and replaced by ISO 21448:2022, which is under revision as ISO/WD 21448. ISO 21448:2022 explicitly excludes faults covered by ISO 26262 and cybersecurity threats, so this dossier treats ISO 26262 as the fault baseline and ISO 21448 as the functional-insufficiency/ODD baseline rather than merging them (accessed 2026-12-26).
4. **UN R157 Rev.1 quantitative anchors.** MRM earliest 10 s after transition-demand start (clause 5.4.4.1), escalation latest 4 s after demand start (5.4.3.2), hazard lights within 5 s at standstill (5.4.3.1), aim for deceleration <=4.0 m/s2 (5.5.2), deactivation at end of MRM with hazard lights retained and move-away inhibited (5.5.4), reactivation only after each new engine start/run cycle (5.5.5), and immediate MRM permitted for severe ALKS or vehicle failure (5.4.4.1.1). These are sourced regulatory values, not estimates; transition timing inside a specific OEM HMI remains a calibration item *(assumption)*.
5. **UDS edition drift.** ISO 14229-1:2026 (Edition 4) supersedes ISO 14229-1:2020 and Amd 1:2022; service codes (`0x19`, `0x22`, `0x29`, `0x31`, `0x14`) remain stable but the edition citation in older handbook pages should be updated (accessed 2026-12-26).
6. **Safety-island nomenclature gap.** The canonical catalogue assigns `ECU-AD-SF` to `HPC-ADAS` as a Sensor Fusion vECU, not to `SAFETY-ISLAND`; independent safety-island supervision is carried by `ECU-AD-CTRL`, `ECU-AD-CA` (island instance) and `ECU-SY-SAFE`. The task phrasing "relation to ECU-AD-SF safety island" is resolved here as "ECU-AD-DC ↔ ECU-AD-SF world-model boundary plus ECU-AD-CTRL/ECU-SY-SAFE island supervisor" to avoid mis-declaring `ECU-AD-SF` as an independent safety MCU. This is a baseline terminology discrepancy for future catalogue review, not a renumbering.
7. **Open calibration ledger.** All ASIL/SIL ratings, the 100–150 ms FTTI, 20 ms/10 ms cycles, 12–45 W / 65 W power, -40 °C to +85 °C ambient, 95 °C/125 °C junction thresholds, DTC codes `U1A10`–`U1A34`, DID numbers and 500 ms recovery debounce are *(illustrative)* or *(assumption)* and require OEM HARA, SOTIF scenario validation, TARA, timing/WCET and thermal measurements on the target `HPC-ADAS` hardware. The 2 ms timestamp-skew compensation and 16–32 GB memory sizing are platform assumptions, not supplier specifications.
8. **Neutrality.** No exact-token forbidden proprietary organisation or vendor names appear in this page; silicon is described only by generic class names and `cockpit` is used solely as the neutral HMI domain substring.

---
`ECU-AD-DC` partitioning and acceptance coverage are grounded in `G5-013`, `G5-014`, `G2-033`, `W1-004` and `W3-018` on fusion, ODD exits, fallback ownership and ML traceability.

## References

- ISO 26262-2:2018 (functional safety management), ISO 26262-3:2018 (concept phase, HARA, safety goals), ISO 26262-4:2018 (system level, TSR and technical safety concept), ISO 26262-5:2018 (hardware level), ISO 26262-6:2018 (software level), ISO 26262-8:2018 (supporting processes, SEooC): https://www.iso.org/standard/68384.html · https://www.iso.org/standard/68385.html · https://www.iso.org/standard/68386.html · https://www.iso.org/standard/68387.html · https://www.iso.org/standard/68388.html · https://www.iso.org/standard/68390.html — accessed 2026-12-26.
- ISO 21448:2022 (Safety of the intended functionality, SOTIF) and withdrawn ISO/PAS 21448:2019; ISO/WD 21448 under development: https://www.iso.org/standard/77490.html · https://www.iso.org/standard/70939.html · https://www.iso.org/standard/93071.html — accessed 2026-12-26.
- ISO 23150 series: withdrawn ISO 23150:2023 and published 2026 parts ISO 23150-1:2026, ISO 23150-2:2026, ISO 23150-20:2026 (supportive and sensor input interfaces): https://www.iso.org/standard/83293.html · https://www.iso.org/standard/87975.html · https://www.iso.org/standard/87971.html · https://www.iso.org/standard/87976.html — accessed 2026-12-26.
- UNECE UN Regulation No. 157 Rev.1 (01 series, ALKS), official PDF and consolidated clause text: https://unece.org/sites/default/files/2025-06/R157r1e.pdf · https://eur-lex.europa.eu/eli/reg/2021/389/oj/eng — accessed 2026-12-26.
- AUTOSAR Adaptive Platform R24-11 Release Overview (DDS protocols, deterministic TSN/IEEE 1722 signal-to-service translation, stabilization release) and Specification of Sensor Interfaces (`ara::com`, ISO 23150 mapping, `SWS_ADI_00005`, `SWS_ADI_00010`, section 4.1.2): https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf · https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf — accessed 2026-12-26.
- ISO/SAE 21434:2021 (road vehicle cybersecurity engineering, Edition 2 work item in development): https://www.iso.org/standard/70918.html · https://www.iso.org/standard/95437.html — accessed 2026-12-26.
- ISO 14229-1:2026 (UDS application layer), ISO 14229-2:2021 (session layer), ISO 14229-3:2022 (UDSonCAN): https://www.iso.org/standard/87962.html · https://www.iso.org/standard/77322.html · https://www.iso.org/standard/77323.html — accessed 2026-12-26.
- ISO 16750-1:2023 (environmental conditions and testing for electrical and electronic equipment): https://www.iso.org/standard/77578.html — accessed 2026-12-26.
- Repository baseline (accessed 2026-12-26): [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [01d handbook](../README.md), [canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md), [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md), [G1–G5 placement gates](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md).
[Frozen research evidence index](../../../research/KNOWLEDGE_INDEX.md)
