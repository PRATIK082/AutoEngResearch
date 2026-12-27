# SWC-PT-EAXLE-SPLT

**Parent ECU:** `ECU-PT-EAXLE`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-eaxle.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-eaxle.md).

### 6.1 `SWC-PT-EAXLE-SPLT` — `AxleSplit_SW` (Axle Torque Split and ESC Arbitration)

**Role (ASIL-D *(illustrative)*):** Computes left/right inverter torque commands from the VCU axle request under ESC stability truncation, BMS power limits and per-channel capability, with dual-inverted enable and explicit fail-safe zero torque. Traces `REQ-PT-EAXLE-FUN-001`, `REQ-PT-EAXLE-SAF-003`, `REQ-PT-EAXLE-IF-001`, `REQ-PT-EAXLE-IF-003`.

**Diagram 4 — Block architecture.**

```mermaid
flowchart LR
    REQ["VCU axle torque request E2E"] --> GATE["E2E SecOC and timeout gate"]
    ESC["ESC max min wheel torque"] --> ARB["ESC and BMS precedence arbiter"]
    BMS["BMS charge discharge limits"] --> ARB
    GATE --> ARB
    CAP["Per motor capability and thermal cap"] --> SPLIT["Bounded torque split calculator"]
    ARB --> SPLIT
    SPLIT --> EN["Dual inverted enable words"]
    EN --> L["Left inverter torque command E2E"]
    EN --> R["Right inverter torque command E2E"]
    SPLIT --> PUB["PT_EAXLE_ActualTorque and split ratio"]
```

**Diagram 5 — Decision flowchart with fail-safe branch.**

```mermaid
flowchart TD
    START["2 ms split supervision tick"] --> CFG{"Supervised mode selected"}
    CFG -- "No" --> FB["Suppress split output fallback owned by VCU"]
    CFG -- "Yes" --> E2E{"E2E CRC counter Data ID and SecOC OK"}
    E2E -- "No" --> ZERO["Zero axle torque request and safe state"]
    E2E -- "Yes" --> ESC{"ESC truncation and BMS limit valid"}
    ESC -- "No" --> ZERO
    ESC -- "Yes" --> CAP{"Requested split within per motor capability"}
    CAP -- "No" --> CLAMP["Saturate split to min of capability and thermal cap"]
    CAP -- "Yes" --> VEC{"Vectoring or asymmetric adhesion demand"}
    VEC -- "Yes" --> VECALC["Apply bounded left right delta with yaw check"]
    VEC -- "No" --> SYM["Apply symmetric split"]
    CLAMP --> CHK{"Dual inverted enable readback OK"}
    VECALC --> CHK
    SYM --> CHK
    CHK -- "No" --> ZERO
    CHK -- "Yes" --> OUT["Publish left right commands E2E"]
    ZERO --> DTC["Report U0100 or U0293 or P1A50 and unlock diff"]
```

**Diagram 6 — Interaction sequence.**

```mermaid
sequenceDiagram
    participant VCU as "ECU PT VCU"
    participant ESC as "ECU CH ESC"
    participant BMS as "ECU PT BMS"
    participant SPLT as "AxleSplit_SW"
    participant MCUL as "ECU PT MCU left"
    participant MCUR as "ECU PT MCU right"
    VCU->>SPLT: "Axle torque request E2E Profile 4 and SecOC"
    ESC->>SPLT: "EscTqCluPtMaxFast E2E"
    BMS->>SPLT: "Power limits E2E"
    SPLT->>SPLT: "Arbitrate min of VCU ESC BMS thermal caps"
    SPLT->>MCUL: "Left torque command E2E"
    SPLT->>MCUR: "Right torque command E2E"
    MCUL-->>SPLT: "Actual torque and inverter fault word"
    MCUR-->>SPLT: "Actual torque and inverter fault word"
    SPLT-->>VCU: "PT_EAXLE_ActualTorque E2E"
    alt E2E or ESC or divergence fault
      SPLT->>MCUL: "Zero torque request"
      SPLT->>MCUR: "Zero torque request"
      SPLT-->>VCU: "Propulsion unavailable and DTC"
    end
```

**Diagram 7 — State view.**

```mermaid
stateDiagram-v2
  state "INIT" as INIT
  state "IDLE" as IDLE
  state "SPLIT_ACTIVE" as SPLIT_ACTIVE
  state "VECTORING" as VECTORING
  state "ESC_CLAMPED" as ESC_CLAMPED
  state "DERATE_CLAMPED" as DERATE_CLAMPED
  state "SAFE_ZERO" as SAFE_ZERO
  [*] --> INIT
  INIT --> IDLE: "Supervised mode and self test passed"
  IDLE --> SPLIT_ACTIVE: "Valid axle request"
  SPLIT_ACTIVE --> VECTORING: "Yaw or adhesion vectoring demand"
  VECTORING --> SPLIT_ACTIVE: "Symmetric demand"
  SPLIT_ACTIVE --> ESC_CLAMPED: "ESC truncation active"
  VECTORING --> ESC_CLAMPED: "ESC truncation active"
  SPLIT_ACTIVE --> DERATE_CLAMPED: "Thermal cap lower than request"
  ESC_CLAMPED --> SPLIT_ACTIVE: "ESC released"
  DERATE_CLAMPED --> SPLIT_ACTIVE: "Thermal cap restored"
  SPLIT_ACTIVE --> SAFE_ZERO: "E2E or enable or plausibility fault"
  VECTORING --> SAFE_ZERO: "Cross motor divergence"
  ESC_CLAMPED --> SAFE_ZERO: "ESC timeout"
  SAFE_ZERO --> IDLE: "Diagnosed reset"
```

**Inputs / outputs, scheduling and calibration (`MOD-EAXLE-001`).**

| Item | Detail |
|---|---|
| Inputs | `PT_VCU_AxleReq`, `EscTqCluPtMaxFast`/`MinFast`, `PT_BMS_PowerLimits`, `Thermal_Cap_Nm`, dual inverter actual torque, signed mode config |
| Outputs | `Split_L_Nm`, `Split_R_Nm`, `PT_EAXLE_ActualTorque`, `Zero_Torque_Req`, Dem `P1A50`/`U0100`/`U0293` |
| Scheduling | `TASK_AXLE_2MS` 2 ms *(illustrative)*; WCET < 60 us *(assumption)* |
| Calibration *(illustrative)* | Torque command tolerance band derived per SAE 2023-01-0548 methodology, split delta limit, yaw-rate plausibility bound, ESC precedence hysteresis |
| Failure modes and DTC/UDS | E2E loss, ESC timeout, capability mismatch, dual-enable read-back fault → zero axle torque + unlock diff; `0x22` DID `0xF430`/`0xF431`, `0x19`/`0x14` |
