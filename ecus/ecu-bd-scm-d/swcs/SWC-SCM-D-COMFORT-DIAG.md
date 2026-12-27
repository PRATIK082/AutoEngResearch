# SWC-SCM-D-COMFORT-DIAG

**Parent ECU:** `ECU-BD-SCM-D`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-scm-d.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-scm-d.md).

### 5.3 `SWC-SCM-D-COMFORT-DIAG` — Heater/Comfort Control and Diagnostics Gateway

**Responsibility.** Regulate cushion/backrest heater PWM with NTC feedback and independent hardware thermal cut-off, supervise massage/lumbar/ventilation duty and run time, and provide UDS/UDSonLIN diagnostics, Dem reporting and NVM calibration services [Ref 4, Ref 5, Ref 6, Ref 7].

#### 5.3.1 Block architecture

```mermaid
flowchart LR
  HEATCMD["CAN FD SeatHeatCmd and comfort requests"] --> SEC["SecOC and E2EXf gate"]
  SEC --> AUTH["0x27 and 0x29 UDS gate"]
  AUTH --> PWM["Heater PWM and comfort duty controller"]
  NTC["Cushion and backrest NTC"] --> PL["NTC plausibility"]
  CUR["Heater current sense"] --> PL
  PL --> PWM
  HCO["Independent hardware thermal comparator"] --> CUTOFF["Hardware heater cut-off"]
  PWM --> HS["Heater high-side and comfort drivers"]
  CUTOFF --> HS
  DIAG["Dcm and Dem"] --> NVM["NVM calibration and variant coding"]
  DIAG --> LINIF["LinIf and LinTp 0x3C 0x3D"]
```

#### 5.3.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["10 ms comfort and diagnostic task"] --> AUTH["Protected write authenticated"]
  AUTH -->|"No"| DENY["Negative response 0x33, log security event"]
  AUTH -->|"Yes"| NVMCRC["NVM coding and calibration CRC valid"]
  NVMCRC -->|"No"| SAFE["Safe coding, heater off, Dem NVM DTC"]
  NVMCRC -->|"Yes"| NTC["NTC open short implausible or above limit"]
  NTC -->|"Yes"| CUT["Hardware heater cut-off within 1 s, latch off"]
  NTC -->|"No"| HCUR["Heater current out of range"]
  HCUR -->|"Yes"| CUT
  HCUR -->|"No"| DUTY["Massage lumbar ventilation within duty and run time"]
  DUTY -->|"No"| STOP["De-energise comfort output, Dem DTC"]
  DUTY -->|"Yes"| DRIVE["Regulate PWM and publish SeatHeatStatus"]
```

#### 5.3.3 Interaction sequence (UDS authentication and NTC thermal cut-off)

```mermaid
sequenceDiagram
  participant "Tester via DoIP" as TST
  participant "ECU-SY-DCM and ZCU-FL" as ZCU
  participant "SWC-SCM-D-COMFORT-DIAG" as COMFORT
  participant "NTC and heater hardware" as HW
  participant "Dem" as DEM
  TST->>ZCU: "DoIP routing activation and UDS 0x10 extended"
  TST->>COMFORT: "UDS 0x27 SecurityAccess or 0x29 Authentication"
  COMFORT-->>TST: "Seed or authentication challenge"
  TST->>COMFORT: "Key or certificate proof for 0x2E calibration"
  COMFORT->>HW: "PWM heater high-side drive and NTC readback"
  HW-->>COMFORT: "NTC above calibrated limit"
  HW->>HW: "Independent hardware thermal cut-off"
  COMFORT->>DEM: "Dem_SetEventStatus heater over-temperature with snapshot"
  COMFORT-->>TST: "UDS 0x19 DTC read or 0x31 calibration result"
```

#### 5.3.4 State machine

```mermaid
stateDiagram-v2
  state "COMFORT_IDLE" as COMFORT_IDLE
  state "HEATER_REGULATE" as HEATER_REGULATE
  state "MASSAGE_ACTIVE" as MASSAGE_ACTIVE
  state "THERMAL_LATCH" as THERMAL_LATCH
  state "DIAG_SESSION" as DIAG_SESSION
  [*] --> COMFORT_IDLE
  COMFORT_IDLE --> HEATER_REGULATE: "Valid SeatHeatCmd and NTC plausible"
  COMFORT_IDLE --> MASSAGE_ACTIVE: "Valid comfort request within duty"
  MASSAGE_ACTIVE --> COMFORT_IDLE: "Run time or duty limit reached"
  HEATER_REGULATE --> THERMAL_LATCH: "NTC over-temp fault or hardware cut-off"
  THERMAL_LATCH --> COMFORT_IDLE: "Cool-down below hysteresis and new request"
  HEATER_REGULATE --> COMFORT_IDLE: "Heat level OFF"
  COMFORT_IDLE --> DIAG_SESSION: "UDS 0x10 extended session"
  DIAG_SESSION --> COMFORT_IDLE: "S3Server timeout"
```

**Inputs, outputs, scheduling, calibration and failure modes.** Inputs: `SeatHeatCmd`, comfort requests, NTC, heater current, UDS frames, NVM coding. Outputs: heater/ventilation/massage/lumbar drives, `SeatHeatStatus`, Dem/security events, UDSonLIN frames. Scheduling: 10 ms cyclic + event-driven diagnostic task *(illustrative)*. Calibration: NTC limit 65 °C *(illustrative, OEM-calibrated)*, hysteresis, massage duty/run time/pressure limits, P2 50 ms / P2* 5000 ms / S3 5000 ms *(illustrative)*. Failure modes: NTC open/short/implausible, heater overcurrent, massage stall, authentication bypass, NVM CRC failure -> hardware heater cut-off, latch affected channel off until cool-down, deny writes, DTC `B2217-07` / `U0140` *(illustrative)*.

---

## 6. Failure Mode, DTC/UDS and Diagnostics Summary

| Failure mode | Detection mechanism | Safe state | DTC *(illustrative)* | UDS service | Trace |
|---|---|---|---|---|---|
| Seat-axis obstruction | Current above position-dependent reference + Hall rate drop | Cut H-bridge, reverse up to 20 mm or 2 s, de-energise | `B2217-03` | `0x19`, `0x31` | `REQ-SCMD-FN-002`, `REQ-SCMD-SF-002` |
| Hall or potentiometer implausible | Position plausibility vs current and end-stop model | De-energise affected axis, inhibit recall | `B2217-01` | `0x19`, `0x22`, `0x31` | `REQ-SCMD-SF-003` |
| Memory NVM CRC or sequence fail | Double-buffer CRC on start-up and recall | Reject profile, retain last valid, inhibit auto recall | `B2217-04` | `0x19`, `0x31` profile validate | `REQ-SCMD-FN-003` |
| Recall stationary interlock violated | Vehicle speed and gear E2E check | Abort recall within 100 ms, hold position | `B2217-05` | `0x19`, `0x22` | `REQ-BODY-SEAT-005` |
| Heater NTC open/short or over-temp | ADC plausibility + independent hardware thermal comparator | Hardware cut-off within 1 s, latch off until cool-down | `B2217-07` | `0x19`, `0x22` | `REQ-SCMD-EN-003` |
| Heater or comfort overcurrent / stall | Current sense and duty/run-time monitor | De-energise affected channel, Dem snapshot | `B2217-08` | `0x19`, `0x14` | `REQ-BODY-SEAT-008` |
| Axis or supply out of range | ADC supply monitor + LV 124 profile | Park all axes off, inhibit recall | `B2217-02` | `0x19`, `0x22` | `REQ-BODY-SEAT-010` |
| E2E/SecOC replay or MAC mismatch | PduR/CSM freshness and RTE E2EXf status | Reject PDU, hold position, log event | `U0100` | `0x19`, `0x27` gate | `REQ-SCMD-SE-001` |
| LIN starvation or NAD collision | Commander schedule watchdog | Hold last confirmed seat state, deny writes | `B2217-10`, `U0140` | UDSonLIN `0x3C`/`0x3D`, `0x19` | `REQ-SCMD-DI-002` |

---

## Reality Cross-Check

- **Per-seat ECU persists as metal.** Production seat control modules integrate multi-axis motor drivers, memory potentiometers, seat heating/ventilation, massage bladders/valves, occupancy interface and CAN/LIN transceivers with load dump and overcurrent protection; high-current heater and motor harnesses terminate inside the seat [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1, G-02 [Ref 12, Ref 13]. `ECU-BD-SCM-D` is therefore a logical function allocated to a persistent driver-seat edge ECU on LIN/CAN to `ZCU-FL`, not a pure ZCU software partition. A `ZCU-FL` reset cannot hot-swap seat power stages without duplicated high-current drivers (G-11).
- **ASIL attribution is split by function.** Canonical body requirements allocate ASIL A to memory profile integrity (`REQ-BODY-SEAT-004`) and recall/easy-entry interlocks (`REQ-BODY-SEAT-005`), and ASIL B to travel limits, anti-pinch and heater over-temperature (`REQ-BODY-SEAT-002`, `003`, `007`); the catalogue ASIL-B is an aggregate placeholder pending OEM HARA [Ref 7] (G-03).
- **µA quiescent budget vs 01c mA allocation.** Multiple OEMs target < 100 uA per 12 V ECU [Ref 11], while LV 124 E-19 states <= 0.1 mA averaged over 12 h at `T <= 40 °C` for wake-capable Terminal 30 supply [Ref 14]. The 01c mA-class per-module assumption cannot be treated as compliant without an OEM closed-circuit exemption; measure after 2 h soak with seat switch/LIN wake polling active (G-01).
- **AUTOSAR mechanism precision and diagnostics hierarchy.** E2EXf is invoked by the RTE and requires the receiving SWC to evaluate the check return code [Ref 2]; SecOC integrates at PduR with CSM and an external Freshness Manager [Ref 3]; `0x27` is SecurityAccess and `0x29` is Authentication in ISO 14229-1:2026 [Ref 4]; `0x3C`/`0x3D` diagnostic frames always use classic checksum [Ref 5]. Where the seat module commands LIN switch/actuator satellites, `ZCU-FL` routes DoIP/UDS to the seat module as diagnostic gateway (G-10).
- **Open calibration ledger.** Confirm OEM HARA ASIL A/B split and obstruction/thermal reaction budgets; axis travel envelopes, simultaneous-axis current budget and obstruction thresholds; NTC limit (65 °C *(illustrative)*) and hysteresis with independent hardware cut-off proof; massage/lumbar/ventilation duty and pressure limits; eFuse trip curves and LV 124 E-22 class; E-19 exemption vs µA budget; LIN NAD/schedule map and seat gateway routing; `0x27`/`0x29` key provisioning and SecOC freshness sync; production DID/RID/DTC numbers; 24 V code E qualification; mirror-memory profile ownership with `ECU-BD-MIRROR`.

---

## References

1. AUTOSAR. [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture, Classic Platform R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) (accessed 2026-12-26).
2. AUTOSAR. [AUTOSAR_CP_SWS_E2ETransformer, Classic Platform R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) (accessed 2026-12-26).
3. AUTOSAR. [AUTOSAR_CP_SWS_SecureOnboardCommunication, Classic Platform R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) (accessed 2026-12-26).
4. ISO. [ISO 14229-1:2026 — Unified diagnostic services application layer](https://www.iso.org/standard/87962.html) and [AUTOSAR_CP_SWS_DiagnosticCommunicationManager R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) (accessed 2026-12-26).
5. ISO. [ISO 14229-7:2022 — UDSonLIN sample](https://cdn.standards.iteh.ai/samples/61221/bad8039520e34b67b92d9f6150f0a100/ISO-14229-7-2015.pdf) and [UDSonLIN transport and NAD reference](https://uds.readthedocs.io/en/latest/pages/knowledge_base/lin.html) (accessed 2026-12-26).
6. LIN-CiA. [LIN 2.2A Specification Package mirror](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf) and [LIN standards and specifications](https://lin-cia.org/standards); ISO. [ISO 17987-3:2025 — LIN protocol specification](https://www.iso.org/standard/85127.html) (accessed 2026-12-26).
7. ISO. [ISO 16750-2:2023 — Electrical loads](https://www.iso.org/standard/76119.html); [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses](https://www.iso.org/standard/68391.html); [ISO 26262-4:2018 — product development at the system level](https://www.iso.org/standard/68386.html?browse=ics) (accessed 2026-12-26).
8. CANONICAL BODY REQUIREMENTS. [Seat comfort requirements REQ-BODY-SEAT-001..010](../../02-domains/body/03-functions/seat-comfort.md) (accessed 2026-12-26).
9. AUTOSAR. [AUTOSAR_CP_SWS_DiagnosticEventManager R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) (accessed 2026-12-26).
10. QC/T 1210-2024. [Anti-pinch system for automobile (seat-adjacent motion reference)](https://www.chinesestandard.net/PDF.aspx/QCT1210-2024) (accessed 2026-12-26).
11. TI. [Low quiescent-current automotive design note SSZT115 (<100 uA per 12 V ECU target)](https://www.ti.com/lit/ta/sszt115/sszt115.pdf) and [SNVA780](https://www.ti.com/lit/an/snva780/snva780.pdf) (accessed 2026-12-26).
12. Molex. [Seat control module connector and architecture](https://www.content.molex.com/dxresources/24c2/24c21ec6-e98b-4a37-a584-f39a69aff215.pdf) (accessed 2026-12-26).
13. ICNavigator. [Seat control and comfort overview](https://icnavigator.com/applications/automotive-electronics-assemblies/seat-control-comfort) (accessed 2026-12-26).
14. LV 124. [Electric and electronic components in motor vehicles up to 3.5 t, Part I: Electrical requirements and tests (12 V), E-17 / E-19 / E-22](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) (accessed 2026-12-26).
15. UNECE / ISO. [UN R155 [2025/5] and UN R156 01 series](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng); [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) (accessed 2026-12-26).
