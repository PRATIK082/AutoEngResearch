# SWC-EN-PYRO-ARM

**Parent ECU:** `ECU-EN-PYRO`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-pyro.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-pyro.md).

### 6.1 `SWC-EN-PYRO-ARM` — Crash Plausibility and Dual-Inverted Fire Enable

**Responsibility:** acquires hard-wired crash/isolation assertions from `ECU-CH-SRS`, `ECU-CH-CRASH` and `ECU-PT-HV-JB`, validates signal complementarity and duration debounce, and generates the dual-inverted `Enable_A` / `Enable_B` word on the main MCU. AUTOSAR CP ASIL-D OS-Application *(illustrative)* on the lockstep main MCU. **Interface contract:** `Hardwired_Crash_A/B`, `Hardwired_Weld_Esc`, `MainFireEnable_A/B`, cross-MCU plausibility port to `SWC-EN-PYRO-SAFE`, `Dem_SetEventStatus` for assertion disagreement.

```mermaid
flowchart TD
    IN["Read hardwired crash A B and weld escalation"] --> COMP{"A and B complementary and debounce met"}
    COMP -->|"no"| FAULT["Inhibit enable pair and Dem event"]
    COMP -->|"yes"| CR{"Crash or weld escalation active"}
    CR -->|"no"| IDLE["Hold Enable_A low and Enable_B high"]
    CR -->|"yes"| CROSS["Send plausibility word to safety MCU"]
    CROSS --> REPLY{"Safety MCU confirms and no service safing"}
    REPLY -->|"no"| FAULT
    REPLY -->|"yes"| OUT["Set Enable_A high and Enable_B low"]
    OUT --> MON["Read back discrete output pins"]
    MON -->|"readback mismatch"| FAULT
    MON -->|"readback match"| OK["Main enable pair valid"]
```

**MISRA C:2025 / CERT C oriented snippet (saturated, statically allocated, independent inverse check, no dynamic memory):**

```c
#include "En_PyroTypes.h"
#include "Dem.h"

#define EN_PYRO_DEBOUNCE_MAX 3U

typedef struct {
    uint8_t crash_a_deb;
    uint8_t crash_b_deb;
    boolean fire_enable_a;
    boolean fire_enable_b;
} En_PyroArmStateType;

static En_PyroArmStateType ArmState = {0U, 0U, FALSE, TRUE};

/* MISRA C:2025 Rule 8.7, Rule 15.5, CERT C INT30-C: bounded counters */
void En_PyroArm_MainFunction(const boolean crash_a,
                             const boolean crash_b,
                             const boolean weld_esc,
                             const boolean safe_confirm,
                             const boolean service_safing)
{
    boolean asserted = FALSE;

    if ((crash_a != FALSE) && (crash_b == FALSE)) {
        if (ArmState.crash_a_deb < EN_PYRO_DEBOUNCE_MAX) {
            ArmState.crash_a_deb++;
        }
    } else {
        ArmState.crash_a_deb = 0U;
    }

    if ((crash_b != FALSE) && (crash_a == FALSE)) {
        if (ArmState.crash_b_deb < EN_PYRO_DEBOUNCE_MAX) {
            ArmState.crash_b_deb++;
        }
    } else {
        ArmState.crash_b_deb = 0U;
    }

    if ((ArmState.crash_a_deb >= EN_PYRO_DEBOUNCE_MAX) ||
        (weld_esc != FALSE)) {
        asserted = TRUE;
    }

    /* Fail-safe branch: any disagreement or safing inhibits both outputs */
    if ((asserted != FALSE) && (safe_confirm != FALSE) &&
        (service_safing == FALSE)) {
        ArmState.fire_enable_a = TRUE;
        ArmState.fire_enable_b = FALSE;
    } else {
        ArmState.fire_enable_a = FALSE;
        ArmState.fire_enable_b = TRUE;
        if ((asserted != FALSE) && (service_safing != FALSE)) {
            (void)Dem_SetEventStatus(EN_PYRO_DEM_SAFING_ACTIVE, DEM_EVENT_STATUS_FAILED);
        }
    }

    if (En_PyroIo_ReadEnable_A() != ArmState.fire_enable_a ||
        En_PyroIo_ReadEnable_B() != ArmState.fire_enable_b) {
        ArmState.fire_enable_a = FALSE;
        ArmState.fire_enable_b = TRUE;
        (void)Dem_SetEventStatus(EN_PYRO_DEM_ENABLE_READBACK, DEM_EVENT_STATUS_FAILED);
    }
}
```
