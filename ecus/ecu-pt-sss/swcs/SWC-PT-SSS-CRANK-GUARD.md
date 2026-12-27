# SWC-PT-SSS-CRANK-GUARD

**Parent ECU:** `ECU-PT-SSS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-sss.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-sss.md).

### 6.1 `SWC-PT-SSS-CRANK-GUARD` — Crank-Permit Envelope and Unintended-Crank Inhibition

**ASIL:** D *(illustrative)* · **Function:** evaluate dual-channel guard inputs and force crank enable false on any violation inside FTTI.

#### Block architecture

```mermaid
flowchart LR
    SPD["Dual speed channels"] --> PLAUS["Inverse slope and delta plausibility"]
    GEAR["Gear and clutch state"] --> ENVELOPE["Crank permit envelope"]
    BRK["Brake and standstill state"] --> ENVELOPE
    PLAUS --> ENVELOPE
    ENVELOPE --> INV["Dual inverted crank inhibit"]
    INV --> OUT["CrankEnable false or permit"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["CrankGuard_Run 10 ms"] --> E2E["E2E and SecOC valid on all guard inputs"]
    E2E -->|no| INHIBIT["Force CrankEnable false and Dem event"]
    E2E -->|yes| DUAL["Dual channel speed and brake agree"]
    DUAL -->|no| INHIBIT
    DUAL -->|yes| STAND["Standstill below threshold and gear neutral or clutch open"]
    STAND -->|no| INHIBIT
    STAND -->|yes| DOOR["Hood and door closed and no ASIL D fault"]
    DOOR -->|no| INHIBIT
    DOOR -->|yes| PERMIT["Assert dual inverted crank permit"]
    INHIBIT --> DEM["Report P251B context and local Dem"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant ESC as "ECU CH ESC and pedal sensors"
    participant VCU as "ECU PT VCU"
    participant GUARD as "SWC PT SSS CRANK GUARD"
    participant RELAY as "Dual starter enable hardware"
    ESC->>GUARD: "Dual speed and brake channels E2E P11 plus SecOC"
    VCU->>GUARD: "Gear torque state and propulsion fault flags E2E P4"
    alt Guard violation or E2E fail
        GUARD->>RELAY: "De energise dual inverted enable within 20 ms"
        GUARD->>VCU: "CrankInhibit active and local Dem"
    else Guards nominal
        GUARD->>RELAY: "Permit evaluation by RESTART CTL"
    end
```

#### State / timing view (10 ms ASIL-D cage)

```mermaid
stateDiagram-v2
    [*] --> INIT
    INIT --> EVALUATE : tick_10ms
    EVALUATE --> PERMIT : all_guards_true
    EVALUATE --> INHIBIT : guard_or_e2e_fail
    PERMIT --> EVALUATE : tick_10ms
    INHIBIT --> EVALUATE : guards_recovered
```

| Aspect | Specification |
|---|---|
| Inputs | Dual `VehicleSpeed_kph`, dual `BrakePedal_Pct`, `GearState`, `ClutchState`, `HoodDoor_State`, `VCU_FaultFlags`, `E2E_Status` |
| Outputs | `CrankPermit`, `CrankInhibit`, `StopPermit`, local Dem events |
| Scheduling | 10 ms periodic *(illustrative)*; WCET 2 ms *(assumption)*; WdgM alive and logical supervision |
| Calibration | `Standstill_Speed_kph` *(illustrative 2 km/h)*, `Brake_Min_Pct` *(illustrative 10 pct)*, `DualDelta_Max_Pct` *(illustrative 5 pct)*, `Guard_Debounce_ms` *(illustrative 20 ms)* |
| Failure modes | Stuck speed channel, E2E counter wrap, welded relay contact, gear sensor implausibility |
| DTC / UDS | `P251B` stop/start inhibit context reported via `ECM`; local Dem `CrankInhibitActive`; DID `0xF4S1` inhibit reasons |
