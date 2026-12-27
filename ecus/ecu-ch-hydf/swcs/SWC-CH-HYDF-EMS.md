# SWC-CH-HYDF-EMS

**Parent ECU:** `ECU-CH-HYDF`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-hydf.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-hydf.md).

### 5.1 `SWC-CH-HYDF-EMS` — ETBS Energy Management and Warning Ladder

**Architecture & responsibility.** `R_ReserveEst` estimates usable reserve energy from redundant voltage/current/temperature measurements, ageing factor and discharged Ampere-hours; `R_ActuationCount` tracks the R13-H 02 eight full applications plus ninth secondary capability [R1][R4]; `R_WarningLadder` asserts yellow ageing warning, red warning when two independent circuits no longer assure service braking, and acoustic signal no later than 60 s after red [R1][R2]; `R_EmergencyFunc` progressively reduces speed to `<= 20 km/h` within 60 s after acoustic and requests `SAFE_STOP` with `EPB` hold and roll-away prevention [R1].

```mermaid
flowchart TD
  A["Dual reserve voltage current temperature and ageing"] --> B["R_ReserveEst usable energy"]
  C["Actuator current and actuation duration"] --> D["R_ActuationCount 8 plus 1 tracker"]
  B --> E{"Two independent circuits assure service braking"}
  D --> E
  E -- "Yes" --> F["EMS_NORMAL and yellow ageing check"]
  E -- "No" --> G["Red warning assertion and C1A06"]
  G --> H{"Acoustic within 60 s R13-H 02"}
  H -- "No" --> I["Acoustic timer running"]
  H -- "Yes" --> J["R_EmergencyFunc progressive decel aim"]
  J --> K{"Speed at most 20 km/h within 60 s"}
  K -- "No" --> J
  K -- "Yes" --> L["SAFE_STOP EPB hold and drive away inhibit"]
  L --> M["C1A01 and EDR snapshot"]
  B -- "Estimator divergence" --> N["Fail safe conservative voltage only threshold"]
  N --> G
```

**Sequence diagram (energy depletion and emergency function).**

```mermaid
sequenceDiagram
  participant RES as Independent energy reserve
  participant MON as SWC-CH-HYDF-MON
  participant EMS as SWC-CH-HYDF-EMS
  participant DEM as SWC-CH-HYDF-DEM
  participant HYD as SWC-CH-HYDF-HYD
  participant DRV as Driver warning and cluster
  participant EPB as ECU-CH-EPB
  participant DEMEM as Dem and EDR
  RES->>MON: Dual voltage current temperature and ageing
  MON->>EMS: Verified reserve estimate and independence flags
  Note over RES,EMS: Eight full actuations per R13-H 02 endurance schedule
  EMS->>DEMEM: Log ninth secondary capability margin
  EMS->>DRV: Yellow ageing warning then red warning
  EMS->>DEMEM: C1A06 red warning latch and freeze frame
  EMS->>DRV: Acoustic signal no later than 60 s after red
  EMS->>DEM: LowEnergyEmergency class
  DEM->>HYD: Progressive deceleration request
  HYD-->>EMS: Achieved speed at most 20 km/h within 60 s
  EMS->>EPB: Standstill hold and roll away prevent request
  EMS->>DEMEM: C1A01 emergency activation and EDR snapshot
```

**State machine (EMS warning and emergency ladder).**

```mermaid
stateDiagram-v2
  state "EMS_INIT" as EMS_INIT
  state "RESERVE_OK" as RESERVE_OK
  state "RED_WARNING" as RED_WARNING
  state "ACOUSTIC_ACTIVE" as ACOUSTIC_ACTIVE
  state "LOW_ENERGY_EMERGENCY" as LOW_ENERGY_EMERGENCY
  state "SAFE_STOP_EPB" as SAFE_STOP_EPB
  state "SERVICE_LOCKOUT" as SERVICE_LOCKOUT
  [*] --> EMS_INIT
  EMS_INIT --> RESERVE_OK: Self test and 8 plus 1 capability pass
  EMS_INIT --> SERVICE_LOCKOUT: Reserve self test fail
  RESERVE_OK --> RED_WARNING: Two circuits no longer assure service braking
  RED_WARNING --> ACOUSTIC_ACTIVE: Acoustic within 60 s R13-H 02
  ACOUSTIC_ACTIVE --> LOW_ENERGY_EMERGENCY: Emergency function active
  LOW_ENERGY_EMERGENCY --> SAFE_STOP_EPB: At most 20 km/h then standstill
  SAFE_STOP_EPB --> SERVICE_LOCKOUT: Hazard lights and no drive away
  SERVICE_LOCKOUT --> EMS_INIT: Repair reserve and UDS 0x14 clear
```

**SWE.4 MISRA/CERT-oriented C snippet (EMS ladder guard).**

```c
/* Illustrative SWE.4 pattern for SWC-CH-HYDF-EMS; not production-certified. */
#include <stdint.h>
#include "Dem.h"

typedef enum { HYDF_EMS_OK = 0U, HYDF_EMS_RED = 1U, HYDF_EMS_EMERGENCY = 2U } HydfEmsClassType;

HydfEmsClassType Hydf_EmsLadderGuard(uint8_t dual_adc_ok, uint8_t two_circuits_ok,
                                     uint8_t acoustic_sent, uint8_t speed_below_limit)
{
    HydfEmsClassType cls = HYDF_EMS_OK;

    if (dual_adc_ok == 0U) {
        (void)Dem_ReportErrorStatus(DEM_EVENT_ID_C1A06, DEM_EVENT_STATUS_FAILED);
        cls = HYDF_EMS_EMERGENCY; /* conservative branch on estimator divergence */
    } else if (two_circuits_ok == 0U) {
        cls = (acoustic_sent == 1U) ? HYDF_EMS_EMERGENCY : HYDF_EMS_RED;
    } else if (speed_below_limit == 1U) {
        cls = HYDF_EMS_OK;
    } else {
        cls = HYDF_EMS_OK;
    }
    return cls;
}
```

**Interface / calibration / failure modes.** IN: dual reserve voltage/current/temperature, ageing factor, actuator current and duration, `CH_HYDF_PrimaryHealth`; OUT: `CH_HYDF_EMSState`, `CH_HYDF_RedWarnReq`, `CH_HYDF_AcousticReq`, `CH_HYDF_EmergencyDecel`, `CH_HYDF_ActuationCnt`. Calibration: `RedThresholdSocPct` *(assumption)*, `AcousticDelayS` 60 [R1], `EmergencySpeedKmh` 20 [R1], `EmergencyWindowS` 60 [R1], `FullActuationS` 8.0 [R4], `IntervalS` 5.0 [R4], `DemandCapMs2` 8.0 [R4] — regulatory limits are read-only bounds. Failure: estimator divergence → conservative voltage-only threshold + `C1A06` *(illustrative)*; non-volatile actuation-counter write failure → inhibit service release + `C1A07` *(illustrative)*; acoustic generator fault → escalate deceleration earlier without suppressing red warning.
