# ECU-PT-MCU Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-mcu.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-mcu.md).

## 5. Software Architecture and SWC Partitioning

`ECU-PT-MCU` runs AUTOSAR CP [S7] on a lockstep ASIL-D core with a diverse monitor core *(illustrative allocation)*. The three application SWCs own the inverter behaviour; E2E Transformer, SecOC, Dem, Dcm, NvM and WdgM are BSW modules [S4], [S5], [S6]. A Complex Driver handles resolver decode and gate-driver SPI because those paths require deterministic low-latency access to MCAL peripherals.

**Diagram 3 — AUTOSAR CP layered SW architecture (traces `SWE2-MCU-001`, `REQ-MCU-IF-001`..`004`).**

```mermaid
flowchart TD
  subgraph ASW["Application Layer ASIL-D and QM"]
    FOC["FocTorqueCtl_SW ASIL-D"]
    GATE["GateDriverDesatGuard_SW ASIL-D"]
    THERM["ThermalDeratingDiag_SW ASIL-D"]
    DIAG["DemProxy_SW QM"]
  end
  subgraph RTE_L["Runtime Environment"]
    RTE["RTE and VFB ports"]
    E2ET["E2E Transformer and E2E Library"]
    SECOC["SecOC"]
  end
  subgraph BSW["Basic Software"]
    COM["Com PduR CanIf CanNm"]
    DEM["Dem Dcm FiM NvM"]
    WDG["WdgM WdgIf EcuM BswM"]
  end
  subgraph CDD_M["Complex Drivers and MCAL"]
    CDD["Cdd_Resolver and Cdd_GateDrv"]
    MCAL["ADC GTM PWM SPI DIO CAN WDG MCU"]
  end
  FOC -- "torque and current" --> RTE
  GATE -- "PWM and STO request" --> RTE
  THERM -- "derate cap and DTC" --> RTE
  RTE -- "protected I-signals" --> E2ET
  E2ET --> SECOC
  SECOC --> COM
  RTE -- "diagnostic events" --> DEM
  RTE -- "supervision" --> WDG
  RTE --> CDD
  CDD --> MCAL
  COM --> MCAL
  DEM --> MCAL
  WDG --> MCAL
```

### 5.1 Task scheduling and core allocation *(illustrative)*

| Task | Core / ASIL | Period | Priority | WCET budget *(illustrative)* | Runnables |
|---|---|---|---|---|---|
| `TASK_CURRENT_10KHZ` | Core0 lockstep / ASIL-D | 100 us *(illustrative)* | Highest | < 40 us *(illustrative)* | `ResolverDecode_Run`, `FocTorqueCtl_Run`, `DesatGuard_Run` |
| `TASK_PWM_ISR` | Core0 / ASIL-D | PWM sync 10–20 kHz *(illustrative)* | Interrupt | < 10 us *(illustrative)* | `PwmShadowUpdate_Run`, `CrossConductionCheck_Run` |
| `TASK_SAFETY_MON` | Monitor core / ASIL-D | 1 ms *(illustrative)* | High | < 200 us *(illustrative)* | `IndependentTorqueCheck_Run`, `WdgService_Run` |
| `TASK_COM_10MS` | Core0 / ASIL-D | 10 ms *(illustrative)* | Medium | < 1 ms *(illustrative)* | `E2ECheck_Run`, `ActualTorqueTx_Run` |
| `TASK_THERM_100MS` | Core1 / ASIL-D | 100 ms *(illustrative)* | Low | < 2 ms *(illustrative)* | `JunctionEst_Run`, `ThermalDerating_Run`, `DemReport_Run` |
| `TASK_DIAG_1000MS` | Core1 / QM | 1000 ms *(illustrative)* | Lowest | < 5 ms *(illustrative)* | `DcmHandler_Run`, `NvmWrite_Run` |

Freedom from interference: ASIL-D tasks and QM diagnostic tasks are separated by OS-Application MPU boundaries, timing protection (execution-time and lock budgets) and HSM/BSW access control [S6].

### 5.2 Signal and port interface summary

| Interface | Direction | Content and units | Protection / cycle | Source ID |
|---|---|---|---|---|
| `PT_VCU_TorqueCmd` | In | Shaft torque Nm, speed limit rpm, limit flags; little-endian | E2E Profile 4 + SecOC; 2–10 ms *(illustrative)*; timeout 20 ms *(illustrative)* | `REQ-MCU-IF-001` |
| `PT_BMS_PowerLimits` | In | Charge/discharge kW, pack V, SOC percent, max cell deg C | E2E Profile 4/11; 10 ms *(illustrative)* | `REQ-MCU-IF-002` |
| `PT_MCU_ActualTorque` | Out | Realised torque Nm, DC-link V, inverter deg C, STO flag, E2E status | E2E Profile 4; 10 ms *(illustrative)* | `REQ-MCU-IF-003` |
| `Resolver_SinCos` / `Phase_Iuvw` | In (local) | Angle deg, speed rpm; phase currents A via dual ADC | ADC plausibility, offset/sinusoid monitor; 100 us *(illustrative)* | `REQ-MCU-FUN-001` |
| `Gate_Flt_n` / `Gate_SpiFault` | In (hard-wired) | DESAT, UVLO, OCP, bridge interlock, driver overtemperature | Hardware interrupt + SPI CRC; immediate | `REQ-MCU-IF-004` |
| `STO_Out` / `Discharge_Req` | Out (hard-wired) | Dual-inverted gate-enable pair; active-discharge enable | Hardware output with read-back | `REQ-MCU-SAF-003` |

---
