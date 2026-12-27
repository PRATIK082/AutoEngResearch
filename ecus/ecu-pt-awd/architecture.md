# ECU-PT-AWD Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-awd.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-awd.md).

## 5. ECU Context and Software Architecture

```mermaid
flowchart TD
  ESC["ECU CH ESC and VDC stability authority"] --> VCU["ECU PT VCU powertrain coordinator"]
  VLC["Velocity limiter VLC"] --> VCU
  DRV["Driver pedal and drive mode"] --> VCU
  VCU --> ARB["SWC PT AWD ESCARB"]
  ESC -->|"EscTqWhlPtMaxFast MinFast CluPtMaxFast E2E"| ARB
  IMU["Independent yaw IMU and wheel speeds"] --> PLAUS["SWC PT AWD YAWPLAUS"]
  ESC --> PLAUS
  PLAUS --> ARB
  ARB --> VEC["SWC PT AWD VECTQ"]
  TH["SWC PT AWD CLUTHTH actuator potential"] --> VEC
  VEC --> CL["Hang on coupling and L R vectoring clutches"]
  CL --> TH
  VEC --> DEM["Dem and DCM UDS DoIP"]
  DEM --> TEST["Authorised workshop tester"]
  VEC --> ESC
  VEC --> VCU
```

```mermaid
flowchart LR
  subgraph APP["AUTOSAR CP R24-11 Application Layer"]
    ARB["SWC PT AWD ESCARB ASIL D"]
    PLAUS["SWC PT AWD YAWPLAUS ASIL D"]
    VEC["SWC PT AWD VECTQ ASIL D"]
    TH["SWC PT AWD CLUTHTH ASIL B D"]
  end
  subgraph RTE["RTE and VFB with E2E Transformer"]
    E2E["E2E Profile 4 and 11"]
    SECOC["SecOC MAC and freshness"]
  end
  subgraph BSW["Basic Software"]
    WDGM["WdgM logical and alive"]
    DEM["Dem and DCM"]
    COM["CAN FD COM and PduR"]
    HSM["HSM secure boot and keys"]
  end
  subgraph HW["Hardware"]
    YAW["Dual yaw and wheel speed inputs"]
    DRV["Dual clutch current drivers and readback"]
    CUT["Independent hardware current cutoff"]
    WDG["External watchdog"]
  end
  ARB --> E2E
  PLAUS --> YAW
  VEC --> DRV
  DRV --> CUT
  VEC --> WDGM
  ARB --> WDGM
  E2E --> SECOC
  SECOC --> COM
  WDGM --> WDG
  HSM --> SECOC
  DEM --> COM
```

```mermaid
stateDiagram-v2
  [*] --> BOOT
  BOOT --> SAFE_PASSIVE : boot_or_signature_fail
  BOOT --> STANDBY : config_ok_and_e2e_alive
  STANDBY --> ESC_LIMITED : esc_or_vlc_limit_active
  STANDBY --> VECTOR_ACTIVE : dual_yaw_plausible_and_no_limit
  ESC_LIMITED --> VECTOR_ACTIVE : esc_limits_released
  ESC_LIMITED --> SAFE_PASSIVE : esc_limit_contradiction_or_e2e_loss
  VECTOR_ACTIVE --> ESC_LIMITED : esc_truncation_active
  VECTOR_ACTIVE --> DERATE : clutch_actuator_potential_reduced
  DERATE --> SAFE_PASSIVE : clutch_overheat_or_current_fault
  DERATE --> VECTOR_ACTIVE : thermal_recovered
  SAFE_PASSIVE --> STANDBY : fault_cleared_and_service_reset
  SAFE_PASSIVE --> [*]
```

**Trace:** `REQ-PT-AWD-SAF-001`..`003`, `REQ-PT-AWD-IF-001`, `UC-AWD-01`..`UC-AWD-05`.

---
