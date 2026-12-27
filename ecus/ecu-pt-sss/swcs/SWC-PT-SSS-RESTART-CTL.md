# SWC-PT-SSS-RESTART-CTL

**Parent ECU:** `ECU-PT-SSS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-sss.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-sss.md).

### 6.2 `SWC-PT-SSS-RESTART-CTL` — Crank Execution and Combustion Confirmation

**ASIL:** D *(illustrative)* · **Function:** sequence starter activation, supervise combustion confirmation and handle crank timeout/cool-down.

#### Block architecture

```mermaid
flowchart LR
    REQ["Restart demand from VCU ECM HVAC"] --> ARB["Restart reason arbiter"]
    PERMIT["CrankPermit from GUARD"] --> INV["Dual inverted starter enable"]
    ARB --> INV
    INV --> DRV["Hard wired starter relay or BSG crank"]
    DRV --> MON["Crank timer and combustion confirmation"]
    MON --> COOL["Starter thermal and retry counter"]
    COOL --> OUT["SSS_CrankState E2E P4"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["RestartCtl_Run 10 ms"] --> PERMIT["CrankPermit and dual inverted enable agree"]
    PERMIT -->|no| ABORT["De energise starter and log inhibit"]
    PERMIT -->|yes| BUDGET["Starter thermal and 12 V budget available"]
    BUDGET -->|no| LIMP["LIMP HOME and starter cool down"]
    BUDGET -->|yes| CRANK["Assert starter enable and start crank timer"]
    CRANK --> CONF["ECM combustion confirmed before timeout"]
    CONF -->|yes| RUN["Release starter and publish engine running"]
    CONF -->|no| ABORT
    ABORT --> DEM["Report crank abort and retry counter"]
    LIMP --> DEM
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant VCU as "ECU PT VCU"
    participant CTL as "SWC PT SSS RESTART CTL"
    participant ECM as "ECU PT ECM"
    participant STR as "Starter relay or 48 V BSG"
    VCU->>CTL: "Driver torque demand restart request E2E P4"
    CTL->>CTL: "Check CrankPermit and thermal budget"
    alt Permit denied
        CTL->>VCU: "CrankInhibit and no start reason"
    else Permit granted
        CTL->>STR: "Dual inverted hard wired crank enable"
        CTL->>ECM: "CrankActive over CAN FD E2E"
        ECM-->>CTL: "CombustionConfirmed or CrankTimeout"
        alt Combustion confirmed
            CTL->>STR: "Release starter enable"
            CTL->>VCU: "EngineRunning"
        else Crank timeout
            CTL->>STR: "Release starter and enforce cool down"
            CTL->>VCU: "CrankAbort and LIMP HOME request"
        end
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> CRANKING : permit_budget_and_request_ok
    IDLE --> INHIBITED : permit_or_budget_fail
    CRANKING --> RUNNING : combustion_confirmed
    CRANKING --> ABORT : crank_timeout_or_relay_fault
    ABORT --> COOLDOWN : retry_count_below_limit
    ABORT --> LIMP_HOME : retry_limit_reached
    COOLDOWN --> IDLE : thermal_budget_recovered
    RUNNING --> IDLE : engine_running_ack
```

| Aspect | Specification |
|---|---|
| Inputs | `CrankPermit`, restart reasons, `ECM_CombustionOk`, `SupplyVoltage_V`, `StarterTemp_Est_degC`, crank history |
| Outputs | `CrankEnable` / `CrankEnableInv`, `SSS_CrankState` (E2E P4 + SecOC), `CrankAbort`, `LimpHome_Request` |
| Scheduling | 10 ms periodic *(illustrative)* plus 1 ms hard-interrupt abort *(assumption)*; WCET 3 ms *(assumption)* |
| Calibration | `CrankTimeout_ms` *(illustrative 1500–3000 ms)*, `MaxCrankAttempts` *(illustrative 3)*, `StarterCoolDown_s` *(illustrative 30 s)*, `BSG_CrankTorque_Nm` *(illustrative)* |
| Failure modes | Starter relay weld, BSG inverter fault, battery sag, no combustion (fuel/ignition), crank timeout |
| DTC / UDS | `P0617`, `P0618`, `P251B`; RID `0x0306` relay test at neutral/engine-off; DID `0xF4S2` starter thermal counter |
