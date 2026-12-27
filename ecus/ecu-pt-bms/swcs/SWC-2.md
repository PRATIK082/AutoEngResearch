# SWC-2

**Parent ECU:** `ECU-PT-BMS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-bms.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-bms.md).

### 6.2 SWC-2 `HvSafety_Contactor_SW` — HV Safety, Contactor & Isolation Supervision

**ASIL:** D *(illustrative)* · **Function:** HVIL and IMD supervision, precharge sequence, main/charge contactor command with dual-inverted safety enable, weld detection, active-discharge request and pyrofuse escalation.

#### Block architecture

```mermaid
flowchart LR
    subgraph SENS["Hardware inputs"]
        HVIL["HVIL dual input"]
        IMD["IMD resistance"]
        DCLINK["DC link and contactor voltage"]
    end
    subgraph SAFE["ASIL D supervision"]
        ISOL["Isolation debounce"]
        PRECH["Precharge supervisor"]
        WELD["Weld detection"]
        ENABLE["Dual inverted safety enable"]
    end
    subgraph OUT["Actuator path"]
        DRV["Dual contactor driver"]
        RDBK["Independent read-back"]
        PYRO["Pyrofuse escalation"]
        DIS["Active discharge request"]
    end
    HVIL --> ENABLE
    IMD --> ISOL --> ENABLE
    DCLINK --> PRECH --> ENABLE
    DCLINK --> WELD --> PYRO
    ENABLE --> DRV --> RDBK --> WELD
    ENABLE --> DIS
    WELD --> PYRO
```

#### Decision flowchart

```mermaid
flowchart TD
    REQ["HV energisation request"] --> IL["HVIL closed and IMD above threshold"]
    IL -->|no| OPEN["Contactors open and active discharge on"]
    IL -->|yes| PRE["Command precharge contactor"]
    PRE --> CONV["DC link converged before timeout"]
    CONV -->|no| OPEN
    CONV -->|yes| MAIN["Close main contactors with dual enable"]
    MAIN --> RDBK["Read-back matches command"]
    RDBK -->|no| FAULT["Contactor fault and safe state"]
    RDBK -->|yes| MON["Monitor HVIL IMD and weld voltage"]
    MON -->|weld over 100 ms| PYRO["Pyrofuse path and DTC"]
    MON -->|isolation or HVIL fault| OPEN
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant DRV as "Driver IG_ON"
    participant BMS as "HvSafety_Contactor_SW"
    participant JB as "ECU PT HV JB"
    participant IMD as "IMD and HVIL hardware"
    participant MCU as "ECU PT MCU"
    DRV->>BMS: "HV energisation request"
    BMS->>IMD: "Read HVIL and isolation resistance"
    alt interlock or isolation fail
        BMS->>JB: "Contactors open and active discharge"
        BMS->>DRV: "READY inhibited and tell-tale"
    else interlocks valid
        BMS->>JB: "Precharge contactor close with dual enable"
        JB->>MCU: "DC link ramp"
        MCU-->>BMS: "DC link voltage feedback"
        BMS->>JB: "Main contactors close after convergence"
        JB-->>BMS: "Independent contactor read-back"
        BMS->>DRV: "READY asserted"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> OPEN_SAFE
    OPEN_SAFE --> PRECHARGE : hv_request_and_interlocks_ok
    PRECHARGE --> CLOSED : dclink_converged
    PRECHARGE --> OPEN_SAFE : timeout_or_imd_fault
    CLOSED --> WELD_CHECK : contactor_open_commanded
    WELD_CHECK --> OPEN_SAFE : readback_open_and_voltage_fell
    WELD_CHECK --> PYRO_FIRE : voltage_near_dclink_over_100ms
    CLOSED --> OPEN_SAFE : hvil_open_or_cell_fault
    PYRO_FIRE --> OPEN_SAFE : pyrofuse_confirmed
```

| Aspect | Specification |
|---|---|
| Inputs | Hardware HVIL dual input, IMD resistance, DC-link voltage, contactor sense voltage, `CellFault_Flag`, `READY_Request`, `Charge_Allow` from `ChargeGate_Iso15118_SW` |
| Outputs | Dual-channel contactor enable words (`Enable_A`, inverted `Enable_B`), precharge command, active-discharge request, pyrofuse trigger, `HV_State`, `PropulsionUnavailable_Flag` |
| Scheduling | 2 ms *(illustrative)* ASIL-D cyclic + hardware interrupt for HVIL within 10 ms *(illustrative)*; weld debounce 100 ms *(illustrative)*; WCET 1.5 ms *(assumption)*; external watchdog service only after all safety runnables pass |
| Calibration | `IMD_Threshold_kOhm` (sourced floor 100 ohm/V per UN R100), `HVIL_Debounce_ms`, `Precharge_Timeout_ms = 500` *(illustrative)*, `Weld_Debounce_ms = 100` *(illustrative)*, `DCLink_Converge_pct` *(illustrative)* |
| Failure modes | Stuck-closed contactor weld, precharge resistor overload, HVIL bypass, IMD measurement drift, dual-enable stuck-at, read-back ADC fault, active-discharge path open |
| DTC / UDS | `P0AA6` High Voltage Isolation Fault, `P0A93` HV battery cooling system performance *(thermal follow-on)*, `P1A01` Contactor weld *(illustrative)*, `P1A02` Precharge timeout *(illustrative)*; RID `0x0301` contactor test only in `SERVICE` with HV de-energised |
