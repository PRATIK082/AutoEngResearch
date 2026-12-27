# ECU-PT-ISG Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-isg.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-isg.md).

## 5. ECU Context and Software Architecture

```mermaid
flowchart TD
  HCU["ECU PT HCU and SSS crank restart"] --> VCU["ECU PT VCU torque coordinator"]
  VCU --> FOC["SWC PT ISG FOC"]
  HCU --> CRANK["SWC PT ISG CRANK"]
  BMS["ECU PT BMS power limits and HVIL"] --> SAFE["SWC PT ISG SAFEGATE"]
  HJB["ECU PT HV JB contactors"] --> SAFE
  ESC["ECU CH ESC regen truncation"] --> CRANK
  CRANK --> FOC
  SAFE --> FOC
  DESAT["SWC PT ISG DESAT"] --> SAFE
  FOC --> INV["48 V MOS or HV SiC inverter and e-machine"]
  INV --> DESAT
  INV --> CRANK
  SAFE --> DEM["Dem and DCM UDS DoIP"]
  DEM --> TEST["Authorised workshop tester"]
```

```mermaid
flowchart LR
  subgraph APP["AUTOSAR CP R24-11 Application Layer"]
    FOC["SWC PT ISG FOC ASIL D"]
    CRANK["SWC PT ISG CRANK ASIL D"]
    SAFE["SWC PT ISG SAFEGATE ASIL D"]
    DESAT["SWC PT ISG DESAT ASIL D"]
  end
  subgraph RTE["RTE and VFB with E2E Transformer"]
    E2E["E2E Profile 4 and 11"]
    SECOC["SecOC MAC and freshness"]
  end
  subgraph BSW["Basic Software"]
    WDGM["WdgM and WdgIf"]
    DEM["Dem and DCM"]
    COM["CAN FD COM and PduR"]
    HSM["HSM secure boot and keys"]
  end
  subgraph HW["Hardware"]
    RES["Resolver and phase current AFE"]
    GD["Isolated gate driver DESAT and soft turn off"]
    PWR["48 V MOS or HV SiC power stage"]
    ACT["Active discharge and hardware gate inhibit"]
  end
  CRANK --> E2E
  SAFE --> E2E
  FOC --> GD
  GD --> PWR
  PWR --> RES
  DESAT --> GD
  DESAT --> ACT
  SAFE --> ACT
  E2E --> SECOC
  SECOC --> COM
  WDGM --> SAFE
  WDGM --> GD
  HSM --> SECOC
  DEM --> COM
```

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> SAFE_STATE : boot_or_variant_or_hvil_fail
  INIT --> IDLE : config_ok_and_dclink_valid
  IDLE --> CRANK : hcu_restart_request
  IDLE --> ASSIST_REGEN : vcu_torque_request_and_bms_limits_ok
  CRANK --> ASSIST_REGEN : engine_start_confirmed
  ASSIST_REGEN --> DC_REG : dclink_regulation_active
  DC_REG --> ASSIST_REGEN : dclink_recovered
  CRANK --> SAFE_STATE : crank_abort_or_resolver_loss
  ASSIST_REGEN --> SAFE_STATE : torque_deviation_or_desat_or_e2e_loss
  DC_REG --> SAFE_STATE : overcurrent_or_coolant_loss
  SAFE_STATE --> INIT : fault_cleared_and_service_reset
  SAFE_STATE --> [*]
```

**Trace:** `REQ-PT-ISG-SAF-001`..`003`, `REQ-PT-ISG-IF-001`, `UC-ISG-01`..`UC-ISG-06`.

---
