# SWC-EN-IMD-GATE

**Parent ECU:** `ECU-EN-IMD`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-imd.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-imd.md).

### 6.3 `SWC-EN-IMD-GATE` — Regulatory Floor Comparison and Hard-Wired Inhibit Gate

**ASIL:** ASIL-B(D) *(illustrative; SG2 shock ASIL-B / FTTI ≤ 30 ms sourced [S-06])* · **Partition:** AUTOSAR CP R26-11 on `EDGE-LOCAL` IMD card plus hard-wired output stage · **Function:** compare qualified resistance estimates against voltage-scaled UN R100 / ISO 6469-3 floors with uncertainty margin and drive the dual-channel hard-wired HV inhibit.

#### Block architecture

```mermaid
flowchart LR
    RISO["Qualified Riso vector from EST"] --> FLOOR["U_max scaled floor evaluator 100 and 500 ohm per V"]
    CAL["Signed calibration and AC protection flag"] --> FLOOR
    FLOOR --> DUAL["Dual window confirmation and dual inverted latch"]
    SELF["ACQ and EST validity and WdgM status"] --> DUAL
    DUAL --> OUTA["Hard wired inhibit channel A to ECU PT HV JB"]
    DUAL --> OUTB["Hard wired inhibit channel B to ECU SY SAFE"]
    DUAL -->|"breach fault or mismatch"| SAFE["Fail safe inhibit asserted and trip latch set"]
    SUP["12 V critical supply and capacitor ride through"] --> OUTA
    SUP --> OUTB
```

#### Decision flowchart

```mermaid
flowchart TD
    START["ImdGate_Evaluate 100 ms"] --> BOOT["Signed calibration valid and HSM ok"]
    BOOT -->|no| SAFE["Assert hard wired inhibit and set ImdCalibrationMismatch"]
    BOOT -->|yes| VALID["RisoValid true and self test ok"]
    VALID -->|no| SAFE
    VALID -->|yes| FLOOR["Riso DC above 100 ohm V and AC or combined above 500 ohm V including margin"]
    FLOOR -->|no| SAFE
    FLOOR -->|yes| WDG["WdgM alive and dual inverted enable words agree"]
    WDG -->|no| SAFE
    WDG -->|yes| CLEAR["Allow HV enable only after dual window confirmation"]
    SAFE --> LATCH["Latch trip until authenticated deenergised reset"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant EST as "SWC EN IMD EST"
    participant GATE as "SWC EN IMD GATE"
    participant JB as "ECU PT HV JB contactors"
    participant SAFE as "ECU SY SAFE"
    participant WARN as "SWC EN IMD WARN"
    EST->>GATE: "Riso DC AC Combined and RisoValid"
    alt Floor breach or RisoValid false
        GATE->>JB: "Hard wired inhibit asserted within shock FTTI"
        GATE->>SAFE: "Hard wired safe state demand"
        GATE->>WARN: "Trip latch and driver warning request"
    else Above floor and dual window confirmed
        GATE->>JB: "Inhibit released only if HVIL closed and BMS permits"
        GATE-->>EST: "HvEnableAllowed true"
    end
```

#### State / timing view (inhibit cage)

```mermaid
stateDiagram-v2
    [*] --> INHIBIT_DEFAULT
    INHIBIT_DEFAULT --> MONITORING : calibration_ok_and_self_test_ok
    MONITORING --> WARN_DEGRADED : resistance_near_floor
    WARN_DEGRADED --> MONITORING : resistance_recovered
    WARN_DEGRADED --> TRIP_LATCHED : floor_breach_confirmed
    MONITORING --> TRIP_LATCHED : floor_breach_or_invalid_estimate
    MONITORING --> TRIP_LATCHED : supply_loss_or_enable_mismatch
    TRIP_LATCHED --> SERVICE_RESET : hv_deenergised_and_authenticated
    SERVICE_RESET --> INHIBIT_DEFAULT : self_test_passed
```

| Aspect | Specification |
|---|---|
| Inputs | `R_iso_DC`, `R_iso_AC`, `R_iso_Combined`, `RisoValid`, `U_max`, `AcProtectionFlag`, `UncertaintyMargin`, `WdgM_Status`, `SupplyVoltage_V` |
| Outputs | Dual-channel hard-wired `ImdHvInhibit_A/B`, `ImdTripLatch`, `HvEnableAllowed`, `ImdInhibitPathFault`, `ImdCalibrationMismatch` |
| Scheduling | 100 ms decision cage *(assumption)*; hard-wired comparator reaction <= 30 ms *(sourced SG2 shock FTTI applied as allocation assumption)*; WCET 1.0 ms *(assumption)* |
| Calibration | Uncertainty margin *(illustrative 15 percent)*, dual-window count *(assumption 2)*, `U_max` and AC-protection flag from signed type-approval dataset |
| Failure modes | Spurious trip on transient Y-capacitance charging, stuck-at inhibit driver, common-cause 12 V loss, calibration/voltage-class mismatch, unauthenticated latch clear |
| DTC / UDS | Local Dem `ImdIsoBelowDcLimit`, `ImdIsoBelowAcLimit`, `ImdInhibitPathFault`, `ImdCalibrationMismatch`; RID `0x0631` *(illustrative)* inhibit loopback at HV de-energised standstill |
