# SWC-PT-SSS-PWR-MON

**Parent ECU:** `ECU-PT-SSS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-sss.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-sss.md).

### 6.3 `SWC-PT-SSS-PWR-MON` — Crank-Voltage Guard and Low-Voltage Survival

**ASIL:** D *(illustrative)* · **Function:** monitor `PWR-LV-CRITICAL`, inhibit auto-stop under low supply and keep SSS alive through cold-crank dip.

#### Block architecture

```mermaid
flowchart LR
    SUP["12 V rail and PMIC status"] --> FILT["Window comparator and filtered ADC"]
    FILT --> GUARD["Crank voltage guard"]
    GUARD --> SHED["Non safety load shed request"]
    GUARD --> STOPINH["Auto stop inhibit flag"]
    PMIC["Hold up capacitance"] --> FILT
```

#### Decision flowchart

```mermaid
flowchart TD
    START["SupplyMon_Run 10 ms"] --> UV["Supply above 6 V hold up floor"]
    UV -->|no| SAFE["Open starter enable and inhibit auto stop"]
    UV -->|yes| CG["Supply above crank guard voltage"]
    CG -->|no| INH["Inhibit auto stop and request load shed"]
    CG -->|yes| OK["Permit normal stop and restart budget"]
    SAFE --> DEM["Report local undervoltage event"]
    INH --> DEM
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant PWR as "ECU EN EFUSE and PWR LV CRITICAL"
    participant MON as "SWC PT SSS PWR MON"
    participant CTL as "SWC PT SSS RESTART CTL"
    PWR->>MON: "Supply voltage V and eFuse load shed status"
    alt Dip below hold up floor
        MON->>CTL: "CrankInhibit and starter de energise"
        MON->>PWR: "Shed non safety loads"
    else Below crank guard
        MON->>CTL: "Auto stop inhibit"
    else Nominal
        MON->>CTL: "Supply budget OK"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> NOMINAL
    NOMINAL --> CRANK_GUARD : voltage_below_guard
    NOMINAL --> UNDERVOLTAGE : voltage_below_holdup
    CRANK_GUARD --> NOMINAL : voltage_recovered
    CRANK_GUARD --> UNDERVOLTAGE : voltage_below_holdup
    UNDERVOLTAGE --> NOMINAL : supply_recovered_and_self_test_ok
```

| Aspect | Specification |
|---|---|
| Inputs | `SupplyVoltage_V`, PMIC reset status, `ECU-EN-EFUSE` shed acknowledgement, `CrankActive` |
| Outputs | `AutoStopInhibit`, `CrankVoltageGuardOk`, `LoadShed_Request`, local Dem events |
| Scheduling | 10 ms task plus hardware window comparator *(assumption)*; undervoltage relay disable in hardware |
| Calibration | `HoldUpFloor_V` *(illustrative 6 V)*, `CrankGuard_V` *(illustrative 11.5 V)*, `LoadShed_Debounce_ms` *(illustrative 50 ms)* |
| Failure modes | Battery ageing, alternator failure, jump-start transient, eFuse nuisance trip |
| DTC / UDS | Local `SssSupplyUndervoltage`; contributes context to `P0617`/`P251B` freeze frame |
