# SWC-EN-TSUP-ARB

**Parent ECU:** `ECU-EN-TSUP`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-tsup.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-tsup.md).

### 6.1 `SWC-EN-TSUP-ARB` — Demand Aggregation and Deterministic Priority Arbitration

**Responsibility:** validates and time-filters incoming thermal demands from all loops, enforces G1/G4 hard constraints, selects the calibrated mode-dependent priority table with hysteresis, and emits the arbitrated demand vector. AUTOSAR AP ASIL-B *(illustrative)*. **Interface contract:** SOME/IP/CAN FD `battery_cooling_demand`, `cabin_heat_req`, `cool_req`, `charge_export_heat`, `shed_level`; `capacity_est` from `SWC-EN-TSUP-CAP`; `loop_priority`, `arbitrated_demand` to `SWC-EN-TSUP-DERATE`.

```mermaid
flowchart TD
    RX["Validated demand vector"] --> FRESH{"E2E and freshness OK"}
    FRESH -->|"no"| SAFE["Exclude stale demand and set degraded flag"]
    FRESH -->|"yes"| G1{"G1 G4 hard constraint"}
    G1 -->|"yes"| BATT["Clamp to battery protection priority"]
    G1 -->|"no"| TBL["Look up calibrated mode and variant priority table"]
    BATT --> HYST["Apply hysteresis and rate limit"]
    TBL --> HYST
    HYST --> CONF{"Valve or refrigerant mode conflict"}
    CONF -->|"yes"| FALL["Conservative single-branch demand"]
    CONF -->|"no"| OUT["Publish loop_priority and arbitrated_demand"]
    FALL --> OUT
    SAFE --> OUT
```

```mermaid
flowchart TD
    IN{"Calibration CRC and variant valid"} -->|"no"| DEF["arbitration_valid false and safe default"]
    IN -->|"yes"| H{"G1 G4 battery or HV constraint"}
    H -->|"yes"| P0["Battery and HV electronics first"]
    H -->|"no"| M{"Operating mode and variant table"}
    M -->|"fast_charge"| P1["Battery cooling then cabin then electronics"]
    M -->|"cold_soak"| P2["Calibrated battery heating versus cabin assist"]
    M -->|"drive_export"| P3["Electronics and inverter cooling before cabin"]
    M -->|"parked"| P4["Shed-limited comfort with battery protection retained"]
    P0 --> OUT["Bounded demand vector and hysteresis"]
    P1 --> OUT
    P2 --> OUT
    P3 --> OUT
    P4 --> OUT
    DEF --> OUT
```

```mermaid
sequenceDiagram
    participant BTH as "ECU-EN-BTHERM"
    participant CTH as "ECU-EN-CTHERM"
    participant ARB as "SWC-EN-TSUP-ARB"
    participant CAP as "SWC-EN-TSUP-CAP"
    participant DER as "SWC-EN-TSUP-DERATE"
    BTH->>ARB: "battery_cooling_demand and hard_constraint"
    CTH->>ARB: "cabin_heat_req"
    ARB->>ARB: "Check freshness and CRC"
    ARB->>CAP: "Request capacity validity for demand vector"
    CAP-->>ARB: "capacity_valid and capacity_est"
    alt "hard constraint or capacity invalid"
        ARB->>DER: "battery protection priority and conservative demand"
    else "valid"
        ARB->>DER: "calibrated priority and arbitrated demand"
    end
```

**MISRA C:2025 / CERT C-oriented unit snippet (SWE.4, illustrative bounded priority-table selection, no dynamic memory, saturated fixed-point capacity check):**

```c
#include "En_TsupTypes.h"
#include "Dem.h"

/* Deterministic mode-dependent priority selection; never overrides G1/G4 hard constraint. */
Tsup_PriorityType Tsup_SelectPriority(const Tsup_ArbInputType *Input,
                                      uint16 CalCrcOk,
                                      uint32 CapacityEst)
{
    Tsup_PriorityType priority = TSUP_PRIO_CONSERVATIVE;

    if ((Input == NULL_PTR) || (CalCrcOk == 0U)) {
        (void)Dem_SetEventStatus(TSUP_DEM_CAL_CRC, DEM_EVENT_STATUS_FAILED);
        return TSUP_PRIO_CONSERVATIVE;
    }
    if ((Input->G1HardConstraint != FALSE) || (CapacityEst < TSUP_MIN_CAPACITY)) {
        priority = TSUP_PRIO_BATTERY_HV;
    } else {
        switch (Input->Mode) {
        case TSUP_MODE_FAST_CHARGE:
            priority = TSUP_PRIO_BATT_CABIN_ELEC;
            break;
        case TSUP_MODE_COLD_SOAK:
            priority = TSUP_PRIO_CALIBRATED_COLD;
            break;
        case TSUP_MODE_DRIVE_EXPORT:
            priority = TSUP_PRIO_ELEC_CABIN;
            break;
        default:
            priority = TSUP_PRIO_CONSERVATIVE;
            break;
        }
    }
    return priority;
}
```
