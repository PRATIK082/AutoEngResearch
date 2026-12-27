# ECU-PT-HV-JB Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-hv-jb.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-hv-jb.md).

## 5. ECU Context and Software Architecture

**Diagram 1 — Functional and block architecture.**

```mermaid
flowchart TD
    BMS["ECU PT BMS HVIL source and command master"] -->|"Dual hard wired command and 5 V 10 mA HVIL loop"| HJB["ECU PT HV JB"]
    BMS -->|"CAN FD E2E and SecOC mirror"| HJB
    HJB --> MAIN["Main positive and negative contactors"]
    HJB --> PRE["Precharge contactor and resistor"]
    HJB --> CHG["DC charge contactors"]
    HJB --> DIS["Active discharge switch and sense"]
    HJB --> PYRO["Pyrofuse firing path"]
    PACK["HV RESS pack"] --> MAIN
    PACK --> PRE
    PACK --> PYRO
    MAIN --> DC["HV DC link"]
    PRE --> DC
    CHG --> DC
    DIS --> DC
    DC --> MCU["ECU PT MCU and inverter DC link"]
    DC --> OBC["ECU EN OBC and charge port"]
    LOOP["HV connectors service disconnect"] -->|"Break before make HVIL pins"| HJB
    HJB -->|"CAN FD E2E contactor HVIL weld status"| BMS
    HJB -->|"CAN FD E2E HV state"| MCU
    ZCU["ZCU RL tell tale gateway"] -. "QM status mirror only" .-> HJB
```

**Diagram 2 — Power and signal path with redundancy topology.**

```mermaid
flowchart LR
    subgraph SAFETY["Independent hardware safety path"]
      SEND["BMS 12 V to 5 V LDO and 10 mA constant source"] --> WIN["Send and return window comparators"]
      WIN --> SHUNT["Redundant shunt current sense"]
      SHUNT --> GATE["Hardware contactor disable AND gate"]
      VDEC["Contactor voltage decay sense"] --> WELD["Weld comparator and debounce"]
      WELD --> PYRO["Independent pyrofuse driver"]
    end
    subgraph CONTROL["ASIL D MCU and CP R24 11"]
      CDRV["ContactorDrv_SW"] --> PCHG["PrechargeSup_SW"]
      HVIL["HvilGuard_SW"] --> CDRV
      PYRG["PyroGuard_SW"] --> CDRV
      CAN["CAN FD E2E and SecOC"] --> CDRV
    end
    GATE -->|"Hardware disable overrides MCU"| COIL["Dual channel coil drivers with read back"]
    CDRV --> COIL
    COIL --> CONT["Main charge and precharge contactors"]
    CONT --> VDEC
    PYRO --> FUSE["Pyrofuse in pack trunk"]
    WIN --> HVIL
    SHUNT --> HVIL
    VDEC --> PYRG
```

**Diagram 3 — Operating-mode state machine.**

```mermaid
stateDiagram-v2
  state "HV_DEENERGISED" as HV_DEENERGISED
  state "HVIL_CHECK" as HVIL_CHECK
  state "PRECHARGE" as PRECHARGE
  state "ENERGISED_DRIVE" as ENERGISED_DRIVE
  state "ENERGISED_CHARGE" as ENERGISED_CHARGE
  state "ACTIVE_DISCHARGE" as ACTIVE_DISCHARGE
  state "WELD_CONTAINMENT" as WELD_CONTAINMENT
  state "SERVICE" as SERVICE
  [*] --> HV_DEENERGISED
  HV_DEENERGISED --> HVIL_CHECK: "Boot self test and closed HVIL window"
  HVIL_CHECK --> PRECHARGE: "Dual command and IMD OK"
  PRECHARGE --> ENERGISED_DRIVE: "DC link convergence and main closure confirmed"
  PRECHARGE --> ENERGISED_CHARGE: "Charge command and convergence confirmed"
  ENERGISED_DRIVE --> ACTIVE_DISCHARGE: "IG_OFF or fault"
  ENERGISED_CHARGE --> ACTIVE_DISCHARGE: "Charge stop or fault"
  ENERGISED_DRIVE --> WELD_CONTAINMENT: "Contactor weld confirmed"
  ENERGISED_CHARGE --> WELD_CONTAINMENT: "Contactor weld confirmed"
  ACTIVE_DISCHARGE --> HV_DEENERGISED: "DC link below safe threshold"
  WELD_CONTAINMENT --> HV_DEENERGISED: "Pyrofuse fired and discharge confirmed"
  HVIL_CHECK --> HV_DEENERGISED: "HVIL open or short or variant mismatch"
  PRECHARGE --> ACTIVE_DISCHARGE: "Convergence timeout"
  HV_DEENERGISED --> SERVICE: "UDS session and discharge confirmed"
  SERVICE --> HV_DEENERGISED: "Routines complete or reset"
```

**Software partitioning and interfaces (`SWE2-HVJB-001`).**

| SWC ID | Role | Partition | Principal ports / services | Scheduling *(illustrative)* |
|---|---|---|---|---|
| `SWC-PT-HVJB-HVIL` | `HvilGuard_SW` | ASIL-D CP safety partition | `HVIL_Send_Window`, `HVIL_Return_Window`, `HVIL_Shunt_mA`, `HVIL_State`, hardware `Disable_Req` | 2 ms runnable + hardware interrupt |
| `SWC-PT-HVJB-CDRV` | `ContactorDrv_SW` | ASIL-D CP safety partition | Dual BMS command, `Coil_I_Readback_A`, `Contactor_V_V`, `PT_HVJB_ContactorState` | 2 ms runnable |
| `SWC-PT-HVJB-PCHG` | `PrechargeSup_SW` | ASIL-D CP safety partition | `Precharge_En`, `V_Pack_V`, `V_DCLink_V`, `Discharge_Req`, `Precharge_R_Therm` | 2 ms runnable + 10 ms thermal |
| `SWC-PT-HVJB-PYRO` | `PyroGuard_SW` | ASIL-D CP safety partition + independent hardware latch | `Weld_Debounce_ms`, `Pyro_Fire_Req`, `IMD_Status`, `SafeState_Latch` | 2 ms runnable + hardware weld comparator |

---
