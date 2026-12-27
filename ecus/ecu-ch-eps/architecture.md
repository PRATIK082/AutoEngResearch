# ECU-CH-EPS Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-eps.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-eps.md).

## 5. Software Architecture Overview

`ECU-CH-EPS` uses AUTOSAR CP R24-11 with hard real-time OS tasks, RTE/VFB communication, the E2E Transformer and E2E Library for safety-related I-signals, and SecOC at the PduR boundary for authenticated PDUs ([AUTOSAR CP SWS E2E Transformer](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf), accessed 2026-12-26; [AUTOSAR CP SWS RTE](https://autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_RTE.pdf), accessed 2026-12-26). The receiver SWC must evaluate E2E transformer return codes, otherwise corrupted data could be consumed.

```mermaid
flowchart TD
  CAN["CAN FD and direct ADAS channel"] --> IF["CanIf CanTp PduR"]
  IF --> SEC["SecOC MAC and freshness check"]
  SEC --> COM["AUTOSAR COM and E2E Transformer"]
  COM --> RTE["RTE VFB and OS scheduler"]
  RTE --> TORQ["SWC-CH-EPS-TORQ 5 ms ASIL D"]
  RTE --> ASSIST["SWC-CH-EPS-ASSIST 5 ms ASIL D"]
  RTE --> ADAS["SWC-CH-EPS-ADAS 10 ms ASIL D"]
  TORQ -->|"EPS_TorqValid EPS_AngValid"| ASSIST
  ADAS -->|"EPS_ADAS_TorqueReq CancelReason"| ASSIST
  ASSIST -->|"EPS_AssistTrqReq dual inverted enable"| MCTR["SWC-CH-EPS-MCTR 2 ms ASIL D"]
  MCTR -->|"EPS_AssistLimit thermal derate"| ASSIST
  MCTR --> DRV["Gate driver PWM and safing relay"]
  TORQ --> DEM["Dem and DCM UDS"]
  ASSIST --> DEM
  MCTR --> DEM
  ADAS --> DEM
  ADAS -->|"0x22 0x29 0x31 0x2E"| DCM["DCM UDS over CAN FD and DoIP"]
  DEM --> Warn["Cluster red and yellow telltale"]
```

| SWC | Core / task *(illustrative)* | Cycle *(illustrative)* | Key outputs | ASIL *(illustrative pending OEM HARA)* |
|---|---|---|---|---|
| `SWC-CH-EPS-TORQ` | Core0 lockstep / 5 ms Task_5ms | 5 ms | `EPS_TorqValid`, `EPS_AngValid`, `EPS_SensorHealth` | ASIL D |
| `SWC-CH-EPS-ASSIST` | Core0 lockstep / 5 ms Task_5ms | 5 ms | `EPS_AssistTrqReq`, `EPS_AssistEnable` dual-inverted | ASIL D |
| `SWC-CH-EPS-MCTR` | Core1 lockstep / 2 ms Task_2ms | 2 ms | `EPS_PWM_Duty_UVW`, `EPS_SafingRelayCmd`, `EPS_AssistLimit` | ASIL D |
| `SWC-CH-EPS-ADAS` | Core1 / 10 ms Task_10ms | 10 ms | `EPS_ADAS_TorqueReq`, `EPS_ADAS_Active`, `EPS_WarnReq` | ASIL D *(conditional decomposition)* |

---
