# SWC-CH-BBR-DEM

**Parent ECU:** `ECU-CH-BBW-RED`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-bbw-red.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-bbw-red.md).

### 5.3 `SWC-CH-BBR-DEM` — Independent Demand and Handover Arbiter

**Architecture & responsibility.** `R_DemandMirror` keeps an independent plausibility reference from `ECU-CH-PED` and `ECU-CH-VDC`; `R_HandoverAnd` requires both `PrimaryHealth NOT_OK` and valid DFA independence flags plus dual-inverted command flags before enabling `SWC-CH-BBR-ACT`; `R_MrmCap` caps ADS/MRM deceleration aim at `<= 4.0 m/s²` unless a severe failure requires an emergency manoeuvre `> 5.0 m/s²` [R5].

```mermaid
flowchart TD
  A["Mirrored pedal demand P05"] --> B["R_DemandMirror"]
  C["VDC secondary and MRM demand P04 SecOC"] --> B
  D["CH_BBR_PrimaryHealth from MON"] --> E{"R_HandoverAnd dual condition"}
  F["CH_BBR_EMSState from EMS"] --> E
  G["Dual-inverted hardware enable flags"] --> E
  E -- "No" --> H["Backup inhibit and zero command"]
  E -- "Yes" --> I["R_MrmCap envelope check"]
  B --> I
  I --> J["CH_BBR_Cmd to ACT and CH_BBR_EMSState feedback"]
```

**Decision flowchart (dual-inverted handover).**

```mermaid
flowchart TD
  S["10 ms handover cycle"] --> A{"Own supply clock and lockstep healthy"}
  A -- "No" --> Z["Fail-silent backup and zero dual-inverted enable"]
  A -- "Yes" --> B{"PrimaryHealth NOT_OK confirmed"}
  B -- "No" --> C["Standby monitor only"]
  B -- "Yes" --> D{"DFA independence and SecOC freshness valid"}
  D -- "No" --> Z
  D -- "Yes" --> E{"EMS class normal or low-energy emergency"}
  E -- "Normal" --> F["Secondary braking at least 2.44 m/s2"]
  E -- "Low-energy emergency" --> G["Progressive decel to at most 20 km/h in 60 s"]
  F --> H["Publish CH_BBR_Cmd with inverted enables"]
  G --> H
```

**SWE.4 MISRA/CERT-oriented C snippet (handover guard).**

```c
/* Illustrative SWE.4 pattern for SWC-CH-BBR-DEM; not production-certified. */
#include <stdint.h>
#include "Dem.h"

typedef enum { BBR_INHIBIT = 0U, BBR_SECONDARY = 1U, BBR_EMERGENCY = 2U } BbrModeType;

BbrModeType Bbr_HandoverGuard(uint8_t inv_a, uint8_t inv_b,
                              uint8_t primary_not_ok, uint8_t dfa_ok,
                              uint8_t secoc_ok, uint8_t ems_emergency)
{
    BbrModeType mode = BBR_INHIBIT;

    if (((inv_a ^ inv_b) == 1U) && (primary_not_ok == 1U) &&
        (dfa_ok == 1U) && (secoc_ok == 1U)) {
        mode = (ems_emergency == 1U) ? BBR_EMERGENCY : BBR_SECONDARY;
    } else {
        (void)Dem_ReportErrorStatus(DEM_EVENT_ID_C1A01, DEM_EVENT_STATUS_FAILED);
        mode = BBR_INHIBIT;
    }
    return mode;
}
```

**Interface / calibration / failure modes.** IN: `CH_BBR_PrimaryHealth`, `CH_BBR_EMSState`, mirrored demand, inverted enable flags; OUT: `CH_BBR_Cmd` (kN), `CH_BBR_HandoverAck`. Calibration: `MrmDecelCap` 4.0 m/s² [R5], `SecondaryDecelMin` 2.44 m/s² [R2], `HandoverDebounceMs` *(assumption)*. Failure: inverted-flag correlation (both equal) → inhibit + `C1A08` *(illustrative)*; stale mirrored demand → ignore + `U0121`.
