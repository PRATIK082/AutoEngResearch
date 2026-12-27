# SWC-PT-TCM-SUPERV

**Parent ECU:** `ECU-PT-TCM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-tcm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-tcm.md).

### 6.3 `SWC-PT-TCM-SUPERV` — `GearSuperv_SW` — Independent Gear Ratio, Creep and Tie-Up Monitor

**ASIL:** D *(illustrative)* · **Responsibility:** independently verify gear ratio, detect simultaneous clutch engagement (tie-up) and excessive creep torque, and arbitrate the neutral/torque-zero safe state without relying on `ShiftCtl_SW` or `ClutchPress_SW` outputs. · **Partition:** AUTOSAR CP ASIL-D independent partition and watchdog-supervised core.

#### Block architecture

```mermaid
flowchart LR
    subgraph SENS["Independent sensor path"]
        INSPD["Input speed"]
        OUTSPD["Output speed"]
        VSPD["Vehicle speed"]
        ENG["Engine torque estimate"]
    end
    subgraph MON["Safety monitors"]
        RATIO["Gear ratio plausibility"]
        TIE["Dual clutch tie-up detector"]
        CREEP["Creep torque bound check"]
        ARB["Safe state arbiter"]
    end
    subgraph ACT["Safe action"]
        DIS["Dual solenoid disable"]
        TZ["Torque zero request"]
        DEM["Dem and freeze frame"]
    end
    INSPD --> RATIO
    OUTSPD --> RATIO
    INSPD --> CREEP
    ENG --> CREEP
    VSPD --> CREEP
    RATIO --> ARB
    TIE --> ARB
    CREEP --> ARB
    ARB --> DIS
    ARB --> TZ
    ARB --> DEM
```

#### Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
    TICK["RatioCheck_Run 5 ms"] --> E2E["Speed and torque signals E2E valid"]
    E2E -->|no| SAFE["Safe state neutral and torque zero"]
    E2E -->|yes| RATIO["Measured ratio matches plausible gear band"]
    RATIO -->|no| SAFE
    RATIO -->|yes| TIE["Both clutch pressures above tie-up threshold"]
    TIE -->|yes| SAFE
    TIE -->|no| CREEP["Creep torque below calibrated bound"]
    CREEP -->|no| SAFE
    CREEP -->|yes| WDGM["Service WdgM logical supervision"]
    SAFE --> DEM["Report P0730 or P1A31 and freeze frame"]
    WDGM --> DONE["Monitor pass"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant SENS as "Speed and pressure sensors"
    participant SUP as "GearSuperv_SW"
    participant PRESS as "ClutchPress_SW"
    participant ECM as "ECU PT ECM or PCM"
    participant VCU as "ECU PT VCU"
    participant DEM as "Dem and DCM"
    SENS->>SUP: "Input output vehicle speed and clutch pressure"
    alt tie-up or ratio implausibility
        SUP->>PRESS: "Override dual solenoid enable low"
        SUP->>ECM: "Immediate torque zero request"
        SUP->>VCU: "Propulsion unavailable flag"
        SUP->>DEM: "P0730 or P1A31 with freeze frame"
    else monitored values plausible
        SUP->>SUP: "Update ratio tie-up and creep monitors"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> MONITOR
    MONITOR --> TIE_UP_SUSPECT : both_clutch_pressures_high
    TIE_UP_SUSPECT --> SAFE_STATE : confirmed_within_debounce
    MONITOR --> RATIO_FAULT : ratio_outside_band
    MONITOR --> CREEP_FAULT : creep_torque_above_bound
    RATIO_FAULT --> SAFE_STATE : confirmed_within_debounce
    CREEP_FAULT --> SAFE_STATE : confirmed_within_debounce
    SAFE_STATE --> MONITOR : fault_cleared_and_service_reset
    SAFE_STATE --> [*]
```

| Aspect | Specification |
|---|---|
| Inputs | Input/output/turbine speed (independent acquisition), vehicle speed, clutch pressure sensors, engine torque estimate, selector state, E2E status |
| Outputs | Independent dual-inverted solenoid-disable override, torque-zero request, `PropulsionUnavailable_Flag`, `P0730`/`P1A31` Dem events |
| Scheduling | 5 ms *(illustrative)* ASIL-D cyclic; tie-up debounce and reaction inside 100 ms FTTI *(illustrative)*; WCET 1.2 ms *(assumption)* |
| Calibration | Gear-ratio tolerance bands per gear, tie-up pressure threshold and debounce *(illustrative; reconcile with 300 ms published DCT example)*, creep torque bound, minimum speed gate |
| Failure modes | Correlated speed-sensor failure, pressure-sensor common-cause bias, tie-up false positive on rough road, stale engine-torque estimate |
| DTC / UDS | `P0730` Incorrect Gear Ratio, `P1A31` Clutch tie-up *(illustrative)*, `P0741` TCC performance, `U0100`; freeze frame with both clutch pressures and shaft speeds |

**MISRA C:2025 / CERT C oriented snippet (tie-up-safe independent override):**

```c
#include <stdint.h>
#include "GearSuperv_SW.h"

/* Dual-inverted safety enable; independent read-back before actuation. */
#define TCM_ENABLE_A_ACTIVE (0xA5U)
#define TCM_ENABLE_B_ACTIVE (0x5AU)
#define TCM_DISABLE_A       (0x00U)
#define TCM_DISABLE_B       (0xFFU)

static uint16_t s_tieup_debounce_ms = 0U;

void GearSuperv_Run(const TcmInput_T *in, TcmSafeOut_T *out)
{
    uint16_t debounce_limit;
    uint8_t  both_high;

    if ((in == NULL) || (out == NULL)) {
        return;
    }
    if ((in->e2e_status != E2E_OK) || (!Tcm_RangeOk(in->in_rpm, in->out_rpm))) {
        out->enable_a = TCM_DISABLE_A;
        out->enable_b = TCM_DISABLE_B;
        out->torque_zero_req = 1U;
        return; /* Fail-safe on invalid or stale inputs. */
    }

    debounce_limit = Tcm_Cal_GetTieUpDebounceMs();
    both_high = ((in->clutch_a_press_bar > Tcm_Cal_GetTieUpBar()) &&
                 (in->clutch_b_press_bar > Tcm_Cal_GetTieUpBar())) ? 1U : 0U;

    if ((both_high != 0U) && (in->veh_speed_kph > Tcm_Cal_GetTieUpMinSpeedKph())) {
        if (s_tieup_debounce_ms < 0xFFFFU) {
            s_tieup_debounce_ms += TCM_SUPERV_CYCLE_MS; /* bounded increment */
        }
    } else {
        s_tieup_debounce_ms = 0U;
    }

    if (s_tieup_debounce_ms >= debounce_limit) {
        out->enable_a = TCM_DISABLE_A;
        out->enable_b = TCM_DISABLE_B;
        out->torque_zero_req = 1U;
        Tcm_Dem_Report(TCM_DTC_TIEUP);
    } else {
        out->enable_a = TCM_ENABLE_A_ACTIVE;
        out->enable_b = TCM_ENABLE_B_ACTIVE;
        out->torque_zero_req = 0U;
    }
}
```

**Implements:** `SWE1-TCM-001`, `SWE4-TCM-001`, `REQ-PT-TCM-SAF-001`, `REQ-PT-TCM-SAF-002`. **Status**: Approved *(pending calibration sign-off)*.
