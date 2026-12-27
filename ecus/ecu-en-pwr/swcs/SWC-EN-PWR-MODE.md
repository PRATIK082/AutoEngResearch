# SWC-EN-PWR-MODE

**Parent ECU:** `ECU-EN-PWR`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-pwr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-pwr.md).

### 6.1 `SWC-EN-PWR-MODE` — Power-Mode State Machine and Stay-Alive Supervisor

**Responsibility:** deterministic `OFF`..`ACTIVE` mode transitions, charge/export session reservation, stay-alive timer supervision and `SAFE_STANDBY` fallback. ASIL-B *(illustrative)*.  
**AUTOSAR partition:** AP safety partition with cyclic 100 ms *(illustrative)* `ModeStep` and event-driven `OnWakeReason` / `OnSafeState`.  
**Interface contract:** consumes `BatteryState` (SOME/IP from IBS gateway), `DcdcStatus`, `SafeState`, `WakeReason`; publishes `PowerMode`, `StayAliveValid`, Dem events.

#### 6.1.1 Block architecture (SWE.2)

```mermaid
flowchart TD
    WR["OnWakeReason event"] --> TC["Transition condition evaluator"]
    BS["BatteryState and DcdcStatus from SOME/IP"] --> TC
    SS["OnSafeState G4 notification"] --> TC
    AL["100 ms stay-alive timer bank"] --> TC
    CFG["Authenticated mode config CRC"] --> TC
    TC --> SM["Mode state machine with guarded transitions"]
    SM --> DUAL["Dual-inverted mode validity storage A B"]
    DUAL --> PUB["ara::com PowerMode service with MACsec"]
    SM --> DEM["AP Dem event reporting"]
```

#### 6.1.2 Decision flowchart (SWE.3)

```mermaid
flowchart TD
    A["ModeStep 100 ms"] --> B{"Config CRC and MACsec valid?"}
    B -->|"no"| SF["Transition to SAFE_STANDBY and log DTC"]
    B -->|"yes"| C{"G4 safe-state or HPC degradation?"}
    C -->|"yes"| SF
    C -->|"no"| D{"Stay-alive timers expired?"}
    D -->|"yes"| R["Transition toward REST"]
    D -->|"no"| E{"Wake reason valid?"}
    E -->|"no"| R
    E -->|"yes"| F{"Charge or export reservation active?"}
    F -->|"yes"| G["Hold CHARGE or EXPORT mode"]
    F -->|"no"| H["Transition to WAKE then ACTIVE"]
    R --> I["Publish PowerMode and StayAliveValid"]
    G --> I
    H --> I
```

#### 6.1.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
    participant WAKE as "SWC-EN-PWR-WAKE"
    participant MODE as "SWC-EN-PWR-MODE"
    participant IBS as "ECU-EN-IBS via Gateway"
    participant SHED as "SWC-EN-PWR-SHED"
    participant DEM as "AP Dem"
    WAKE->>MODE: "OnWakeReason IG_ON with freshness token"
    IBS->>MODE: "BatteryState lv_soc startability_ok"
    MODE->>MODE: "Evaluate transition guards and update stay-alive"
    alt "Guards satisfied"
        MODE->>SHED: "Publish PowerMode ACTIVE and ShedStage target"
    else "Stay-alive expired or safe-state active"
        MODE->>SHED: "Publish SAFE_STANDBY and hold zonal defaults"
        MODE->>DEM: "Dem_SetEventStatus FAILED"
    end
```

#### 6.1.4 State machine (SWE.3)

```mermaid
stateDiagram-v2
    state "REST" as R0
    state "STANDBY" as R1
    state "WAKE" as R2
    state "ACTIVE" as R3
    state "CHARGE" as R4
    state "EXPORT" as R5
    state "SAFE_STANDBY" as SF
    [*] --> R0
    R0 --> R1 : "Valid wake reason"
    R1 --> R2 : "Stay-alive armed and battery OK"
    R2 --> R3 : "HV ready and critical rail confirmed"
    R3 --> R4 : "Charge reservation"
    R3 --> R5 : "Export reservation"
    R4 --> R3 : "Charge ended"
    R5 --> R3 : "Export ended"
    R3 --> R0 : "Stay-alive expired"
    SF --> R0 : "Safe-state cleared and reset"
    R3 --> SF : "G4 safe-state or config CRC fault"
```

#### 6.1.5 I/O, scheduling, calibration and failure modes

- **Inputs:** `wake_reason`, `stay_alive`, `lv_soc`, `startability_ok`, `hv_ready`, `safe_state`, `config_crc_ok`.
- **Outputs:** `power_mode`, `stay_alive_valid`, `safer_mode_req`, Dem events.
- **Scheduling:** 100 ms *(illustrative)* cyclic `ModeStep`, event-driven `OnWakeReason` / `OnSafeState`; gPTP-synchronised timestamps.
- **Calibration (`MOD-EN-PWR-MODE`):** mode dwell times, stay-alive timeouts, charge/export reservation priorities — *(illustrative)*, CRC-protected.
- **Failure modes / DTC/UDS:** `DTC-EN-PWR-01` (stay-alive expiry), `DTC-EN-PWR-04` (shed command loss / zonal fallback), `DTC-EN-PWR-05` (config CRC), `DTC-EN-PWR-06` (MACsec/SecOC failure). UDS `0x22` `power_mode`, `0x19` freeze frame.
