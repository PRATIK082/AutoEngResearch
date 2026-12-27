# SWC-CH-CRASH-SAFING

**Parent ECU:** `ECU-CH-CRASH`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-crash.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-crash.md).

### 5.3 `SWC-CH-CRASH-SAFING` — Safety-µC Safing and Dual-µC AND Gate

**Architecture & responsibility.** Runs on the independent safety microcontroller with its own clock, supply and accelerometer/safing-sensor input. `R_SafingCheck` verifies safing sensor agreement, capacitor charge and squib-loop resistance; `R_AndGate` requires `MainVerdict == FIRE` AND `SafetySafing == OK` AND dual-inverted hardware enable flags before asserting external safing FETs; `R_CapMon` verifies 100–200 ms autarkic fire energy and nominal 18 V deployment rail [R6].

```mermaid
flowchart TD
  A["Independent safety MCU accel and safing sensor"] --> B["R_SafingCheck"]
  C["Fire capacitor charge and 18 V rail"] --> D["R_CapMon"]
  E["Main MCU deployment verdict"] --> F{"R_AndGate dual-MCU AND"}
  B --> F
  D --> F
  G["Dual-inverted hardware enable flags"] --> F
  F -- "No" --> H["External safing FETs closed off and no firing"]
  F -- "Yes" --> I["Safing FETs open and squib drivers enabled inside ACU"]
  I --> J["Airbag tensioner and hood pyro loops"]
  H --> K["Dem B0005 or B0002 event"]
```

**Decision flowchart (irreversible firing guard).**

```mermaid
flowchart TD
  S["2 ms safety MCU cycle"] --> A{"Capacitor charge and 18 V rail OK"}
  A -- "No" --> Z["Firing inhibit and B0002"]
  A -- "Yes" --> B{"Safing sensor agrees with safety accel"}
  B -- "No" --> Z
  B -- "Yes" --> C{"Main MCU verdict FIRE and fresh"}
  C -- "No" --> D["Standby no firing"]
  C -- "Yes" --> E{"Dual-inverted enable flags valid"}
  E -- "No" --> Z
  E -- "Yes" --> F["AND output to external safing FETs"]
  F --> G["Record deployment time in EDR"]
```

**SWE.4 MISRA/CERT-oriented C snippet (dual-µC AND firing guard).**

```c
/* Illustrative SWE.4 pattern for SWC-CH-CRASH-SAFING; not production-certified. */
#include <stdint.h>
#include "Dem.h"

typedef enum { CRASH_FIRE_INHIBIT = 0U, CRASH_FIRE_ENABLE = 1U } CrashFireType;

CrashFireType Crash_AndGate(uint8_t main_fire, uint8_t safing_ok,
                            uint8_t cap_ok, uint8_t inv_a, uint8_t inv_b)
{
    CrashFireType out = CRASH_FIRE_INHIBIT;

    if ((main_fire == 1U) && (safing_ok == 1U) && (cap_ok == 1U) &&
        ((inv_a ^ inv_b) == 1U)) {
        out = CRASH_FIRE_ENABLE;
    } else {
        (void)Dem_ReportErrorStatus(DEM_EVENT_ID_B0005, DEM_EVENT_STATUS_FAILED);
        out = CRASH_FIRE_INHIBIT;
    }
    return out;
}
```

**Failure modes / DTC / UDS:** safing disagreement or inverted-flag correlation → firing inhibit + `B0005` *(illustrative)*; capacitor charge fail → `B0002` *(illustrative)*; squib resistance out of range → `B0001` *(illustrative)*; `0x31` safing routine aborts if speed `> 0` or safing not verified.
