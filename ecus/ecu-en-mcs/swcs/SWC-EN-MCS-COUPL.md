# SWC-EN-MCS-COUPL

**Parent ECU:** `ECU-EN-MCS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-mcs.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-mcs.md).

### 6.1 `SWC-EN-MCS-COUPL` — Coupler Sensing, Proximity/Lock and Thermal Derate

**Responsibility:** acquires IEC TS 63379:2026 contact-tube and cable temperature channels, proximity and lock feedback, coolant presence and the software-interpreted on-handle override switch; computes the coupler thermal current-derate ceiling with independent-channel plausibility; fails silent to zero current on any channel fault. AUTOSAR CP / ASIL-D *(illustrative)* on `EDGE-LOCAL`. **Interface contract:** `Inlet_Temp_Ch[]`, `Cable_Temp_Ch[]`, `Proximity_State`, `Lock_State`, `Override_State` inputs from ADC/DIO; `THC_Thermal_Ceiling`, `Coupler_Ready`, `Derate_State` outputs to `SWC-EN-MCS-SAFE` and `SWC-EN-MCS-SESS`; Dem events via `SWC-EN-MCS-DIA`; calibration table from NvM with CRC.

```mermaid
flowchart TD
    ADC["Redundant ADC thermistor and DIO inputs"] --> DEB["Debounce and open short diagnostics"]
    DEB --> PL{"Dual-channel plausibility OK"}
    PL -->|"no"| FAIL["Fail safe: THC_Thermal_Ceiling zero and Coupler_Ready false"]
    PL -->|"yes"| TAB["CRC-checked derate table lookup"]
    TAB --> LOCK{"Proximity lock and override valid"}
    LOCK -->|"no"| FAIL
    LOCK -->|"yes"| DER["Compute THC_Thermal_Ceiling and Derate_State"]
    DER --> TRIP{"Temperature above calibrated trip"}
    TRIP -->|"yes"| FAIL
    TRIP -->|"no"| OUT["Publish E2E thermal ceiling"]
```

```mermaid
flowchart TD
    SUP["Supply and sensor channels initialized"] --> OPEN{"Any thermistor open circuit"}
    OPEN -->|"yes"| SAFE["Fail safe: zero ceiling and Dem sensor DTC"]
    OPEN -->|"no"| SHORT{"Any channel short to supply or ground"}
    SHORT -->|"yes"| SAFE
    SHORT -->|"no"| DIFF{"Channel delta within calibrated tolerance"}
    DIFF -->|"no"| SAFE
    DIFF -->|"yes"| CAL{"Derate table CRC valid"}
    CAL -->|"no"| SAFE
    CAL -->|"yes"| OVR{"Override switch plausibility with lock"}
    OVR -->|"no"| SAFE
    OVR -->|"yes"| PASS["Allow min-selector to include thermal ceiling"]
```

```mermaid
sequenceDiagram
    participant HW as "MCS inlet sensors and override switch"
    participant COUPL as "SWC-EN-MCS-COUPL"
    participant SAFE as "SWC-EN-MCS-SAFE"
    participant DIA as "SWC-EN-MCS-DIA"
    participant COOLP as "ECU-EN-COOLP"
    HW->>COUPL: "inlet_t_chA inlet_t_chB cable_t proximity lock override"
    COUPL->>COUPL: "Open short plausibility and debounce"
    alt "channel disagreement or thermal trip"
        COUPL->>SAFE: "THC_Thermal_Ceiling zero and Coupler_Ready false"
        COUPL->>DIA: "Dem coupler thermal or sensor fault"
        SAFE->>COOLP: "Coolant boost request subject to safe state"
    else "valid channels"
        COUPL->>COUPL: "CRC table lookup and derate calculation"
        COUPL->>SAFE: "THC_Thermal_Ceiling Derate_State"
    end
```

**MISRA C:2025 / CERT C-oriented safety derate snippet (SWE.4, `MOD-EN-MCS-002`):**

```c
/* Bounded, static-allocation min-selector for MCS coupler thermal ceiling.
   MISRA C:2025 / CERT C: no dynamic memory, bounded loops, explicit init,
   single return, fail-safe zero on any invalid channel or CRC state. */
#include <stdint.h>
#include <stdbool.h>

#define MCS_THC_CH_MAX 4U

typedef struct {
    uint16_t ceiling_a;       /* channel A ceiling in deciampere */
    uint16_t ceiling_b;       /* channel B ceiling in deciampere */
    bool ch_a_valid;
    bool ch_b_valid;
    bool crc_ok;
    bool lock_ok;
} McsCouplerInput;

uint16_t Mcs_CalcCouplerCeiling(const McsCouplerInput *in, uint16_t bms_ceiling)
{
    uint16_t ceiling = 0U;                  /* fail-safe default: zero current */
    uint16_t diff = 0U;
    uint16_t tol = 50U;                     /* (illustrative) 5.0 A channel tolerance */

    if ((in != NULL) && in->crc_ok && in->lock_ok &&
        in->ch_a_valid && in->ch_b_valid) {
        if (in->ceiling_a >= in->ceiling_b) {
            diff = (uint16_t)(in->ceiling_a - in->ceiling_b);
        } else {
            diff = (uint16_t)(in->ceiling_b - in->ceiling_a);
        }
        if (diff <= tol) {
            ceiling = in->ceiling_b;        /* conservative lower channel */
            if (ceiling > bms_ceiling) {
                ceiling = bms_ceiling;
            }
        }
    }
    return ceiling;
}
```
