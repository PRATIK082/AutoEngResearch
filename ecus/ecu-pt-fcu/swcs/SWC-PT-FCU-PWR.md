# SWC-PT-FCU-PWR

**Parent ECU:** `ECU-PT-FCU`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-fcu.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-fcu.md).

### 6.3 `SWC-PT-FCU-PWR` — Stack Power Limit and Hybrid HV Bus Arbitration

**ASIL:** ASIL-B *(illustrative)* with ASIL-D containment override from `SWC-PT-FCU-SAFE` · **Partition:** AUTOSAR CP R24-11 ASIL-B partition on `ECU-PT-FCU` · **Function:** compute instantaneous stack current and power limits from hydrogen availability, stack health, thermal margin, `ECU-PT-BMS` RESS limits and `ECU-PT-VCU` demand, and publish E2E-protected limits to `ECU-EN-DCDC`.

#### Block architecture

```mermaid
flowchart LR
    VCU["ECU PT VCU target power E2E"] --> ARB["Hybrid power arbitrator"]
    BMS["ECU PT BMS charge and discharge limits E2E"] --> ARB
    H2["Verified hydrogen state from H2SENS"] --> CAPEST["Stack capability estimator"]
    DEG["Stack degradation and cell spread"] --> CAPEST
    THERM["ECU PT TMS coolant margin"] --> CAPEST
    CAPEST --> ARB
    ARB --> LIMIT["E2E stack power and current limit"]
    LIMIT --> DCDC["ECU EN DCDC via CAN FD"]
    LIMIT --> VCUOUT["ECU PT VCU and BMS mirror"]
    SAFEOV["ASIL D zero power override from SAFE"] --> ARB
    ARB -->|"E2E or limit conflict"| ZERO["Zero stack power limit"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["PowerLimit_Run 10 ms"] --> SAFE["SAFE containment override active"]
    SAFE -->|"yes"| ZERO["Publish zero stack power limit"]
    SAFE -->|"no"| E2E["VCU BMS and DC DC PDUs E2E and SecOC valid"]
    E2E -->|"no"| ZERO
    E2E -->|"yes"| H2OK["Hydrogen pressure and concentration nominal"]
    H2OK -->|"no"| DERATE["Apply H2 availability derate curve"]
    H2OK -->|"yes"| THERM["Coolant and cell voltage margin nominal"]
    THERM -->|"no"| DERATE
    THERM -->|"yes"| CAP["Limit to min of VCU demand BMS limit and stack capability"]
    DERATE --> CAP
    CAP --> PUB["Publish E2E stack power limit and tracking status"]
    ZERO --> PUB
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant VCU as "ECU PT VCU"
    participant BMS as "ECU PT BMS"
    participant PWR as "SWC PT FCU PWR"
    participant SAFE as "SWC PT FCU SAFE"
    participant DCDC as "ECU EN DCDC"
    VCU->>PWR: "Vehicle power demand E2E P4"
    BMS->>PWR: "RESS charge and discharge power limits E2E P4"
    SAFE->>PWR: "Containment state and override"
    alt Containment fault or E2E failure
        PWR->>DCDC: "StackPowerLimit zero E2E"
        PWR->>VCU: "FC_UNAVAILABLE battery only arbitration"
    else Limits valid
        PWR->>DCDC: "Bounded stack power limit E2E P4"
        DCDC-->>PWR: "Converter tracking feedback"
    end
```

#### State / timing view (10 ms limit cage)

```mermaid
stateDiagram-v2
    [*] --> LIMIT_ZERO
    LIMIT_ZERO --> LIMIT_ACTIVE : containment_ok_and_e2e_valid
    LIMIT_ACTIVE --> LIMIT_DERATE : h2_or_thermal_or_degradation_constraint
    LIMIT_DERATE --> LIMIT_ACTIVE : constraint_cleared
    LIMIT_ACTIVE --> LIMIT_ZERO : containment_fault_or_e2e_fail
    LIMIT_DERATE --> LIMIT_ZERO : supervisor_override
    LIMIT_ZERO --> LIMIT_ZERO : undervoltage_hold
```

| Aspect | Specification |
|---|---|
| Inputs | `FcuHydrogenState`, `StackCurrent_A`, `CellVoltageSpread_mV`, `CoolantTemp_degC`, `Vcu_PowerRequest_kW`, `BMS_DischargeLimit_kW`, `BMS_ChargeLimit_kW`, `Dcdc_TrackingStatus`, `SafeContainmentState` |
| Outputs | `Fcu_StackPowerLimit_kW`, `Fcu_StackCurrentLimit_A`, `FC_UNAVAILABLE` state, DC/DC and VCU E2E mirror |
| Scheduling | 10 ms periodic *(illustrative)*; WCET 1.0 ms *(assumption)*; limit-update reaction 20 ms *(illustrative)* |
| Calibration | Stack derate curves versus tank pressure, coolant temperature and cell-voltage spread *(all illustrative or assumption pending stack supplier calibration)* |
| Failure modes | Stale VCU/BMS limit, conflicting DC/DC tracking feedback, stack current sensor offset, unsigned derate calibration |
| DTC / UDS | `P1A65` stack power limit implausible *(illustrative)*; local Dem `FcuPowerArbitrationFault`; DID `0xF6A0` status *(illustrative)* |
