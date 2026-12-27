# ECU-PT-AEX Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-aex.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-aex.md).

## 5. ECU Context and Software Architecture

```mermaid
flowchart TD
  ECM["ECU PT ECM or PCM emissions owner"] --> GW["ZCU RR CAN FD gateway"]
  THERM["Exhaust gas temp and backpressure"] --> ECM
  GW --> VAR["SWC PT AEX VARCFG"]
  VAR --> FLAP["SWC PT AEX FLAPCTL"]
  GW --> INH["SWC PT AEX THERMINH"]
  INH --> FLAP
  FLAP --> LIN["LIN 2.2A master"]
  LIN --> ACT["Exhaust flap actuator and position sensor"]
  FLAP --> DIAG["SWC PT AEX LINDIAG"]
  DIAG --> DEM["Dem and DCM DoCAN DoIP via ZCU RR"]
  DEM --> TEST["Authorised workshop tester"]
  DIAG --> ECM
```

```mermaid
flowchart LR
  subgraph APP["AUTOSAR CP R24-11 Application Layer on ZCU RR"]
    VAR["SWC PT AEX VARCFG QM"]
    FLAP["SWC PT AEX FLAPCTL ASIL A"]
    INH["SWC PT AEX THERMINH ASIL A"]
    DIAG["SWC PT AEX LINDIAG QM B"]
  end
  subgraph RTE["RTE and VFB with E2E Transformer"]
    E2E["E2E Profile 11 and 4"]
    SECOC["SecOC MAC and freshness"]
  end
  subgraph BSW["Basic Software"]
    LINIF["LinIf and LinNm"]
    WDGM["WdgM and WdgIf"]
    DEM["Dem and DCM"]
    HSM["HSM secure boot"]
  end
  subgraph HW["Hardware"]
    DRV["H bridge and current sense"]
    POS["Position and NTC inputs"]
    SPR["Passive open spring return"]
  end
  VAR --> E2E
  INH --> E2E
  FLAP --> DRV
  FLAP --> POS
  DRV --> SPR
  DIAG --> LINIF
  DIAG --> DEM
  E2E --> SECOC
  SECOC --> LINIF
  WDGM --> FLAP
  HSM --> VAR
```

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> SAFE_OPEN : boot_or_signature_fail
  INIT --> STANDBY : variant_ok_and_lin_alive
  STANDBY --> POS_CTRL : target_valid_and_inhibit_clear
  STANDBY --> SAFE_OPEN : heartbeat_timeout
  POS_CTRL --> THERMAL_OPEN : exhaust_inhibit_active
  POS_CTRL --> SAFE_OPEN : lin_timeout_or_stall_or_overcurrent
  THERMAL_OPEN --> POS_CTRL : inhibit_cleared_with_hysteresis
  THERMAL_OPEN --> SAFE_OPEN : sensor_plausibility_fault
  SAFE_OPEN --> STANDBY : fault_cleared_and_service_reset
  SAFE_OPEN --> [*]
```

**Trace:** `REQ-PT-AEX-SAF-001`, `REQ-PT-AEX-SAF-003`, `REQ-PT-AEX-IF-001`, `UC-AEX-01`..`UC-AEX-05`.

---
