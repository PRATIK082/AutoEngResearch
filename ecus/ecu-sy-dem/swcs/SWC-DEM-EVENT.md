# SWC-DEM-EVENT

**Parent ECU:** `ECU-SY-DEM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-dem.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-dem.md).

### 6.1 `SWC-DEM-EVENT` — Event Reception & Debounce

**Block architecture (SWE.2).**

```mermaid
flowchart LR
  subgraph IN["Event inputs"]
    EV["Dem_SetEventStatus with PASSED FAILED"]
    E2E["E2E and SecOC status"]
    RATE["Event storm detector"]
  end
  subgraph MOD["SWC-DEM-EVENT internals"]
    BOUND["Event ID bounds and priority lookup"]
    DEB["Counter or time debounce"]
    SAT["Saturating arithmetic and eviction"]
    SEV["SEv emitter"]
  end
  subgraph OUT["Outputs"]
    VERDICT["Debounced FAILED or PASSED verdict"]
    DROP["Rate limit drop and SEv"]
  end
  EV --> BOUND
  E2E --> BOUND
  BOUND --> DEB
  DEB --> SAT
  SAT --> VERDICT
  SAT --> SEV
  RATE --> SEV
  RATE --> DROP
```

**Decision flowchart (SWE.3).**

```mermaid
flowchart TD
  START["Event status report"] --> ID["Event ID within configured table"]
  ID -->|"No"| FALL["Reject and report SY_DEM_EVENT_ID_INVALID"]
  ID -->|"Yes"| STORM["Event rate within calibrated budget"]
  STORM -->|"No"| DROP["Drop low priority event emit SEv keep safety relevant events"]
  STORM -->|"Yes"| DEB["Apply counter or time debounce with saturation"]
  DEB --> THR["Threshold reached for FAILED or PASSED"]
  THR -->|"No"| HOLD["Hold debounce state and return OK"]
  THR -->|"Yes"| FWD["Forward debounced verdict to SWC-DEM-MATURITY"]
  FALL --> SEV["Report to ECU-SY-SEC and Dem self fault"]
```

**Interaction sequence (SWE.2 / SWE.3).**

```mermaid
sequenceDiagram
  participant SWC as "Application or BSW SWC"
  participant EV as "SWC-DEM-EVENT"
  participant MAT as "SWC-DEM-MATURITY"
  participant SAFE as "ECU-SY-SAFE mirror"
  participant SEC as "ECU-SY-SEC"
  SWC->>EV: "Dem_SetEventStatus eventId FAILED"
  EV->>EV: "Validate ID and debounce counter saturation"
  EV-->>SWC: "Status OK or DEM_E_PARAM_INVALID"
  EV->>MAT: "Debounced FAILED verdict with priority"
  EV->>SEC: "SEv on event storm or invalid ID"
  MAT->>SAFE: "Safety relevant fault mirror with E2E CRC counter"
```

**State machine (SWE.3).**

```mermaid
stateDiagram-v2
  state "No fault" as NOF
  state "Prepassed" as PRE
  state "Debouncing fail" as DBF
  state "Failed reported" as FAIL
  state "Debouncing pass" as DBP
  state "Rate limited" as LIM
  [*] --> NOF
  NOF --> DBF: "FAILED report and debounce threshold not reached"
  NOF --> PRE: "PREPASSED report"
  DBF --> NOF: "PASSED report resets debounce"
  DBF --> FAIL: "Debounce threshold reached"
  FAIL --> DBP: "PASSED report and healing debounce"
  DBP --> FAIL: "FAILED report before heal"
  DBP --> NOF: "Healing debounce threshold reached"
  PRE --> NOF: "Operation cycle completes without fault"
  FAIL --> LIM: "Event storm detected"
  LIM --> FAIL: "Rate budget refilled"
```

**Contract, scheduling, calibration and failure modes.**

| Aspect | Specification |
|---|---|
| Ports / I-O | Inputs: `EventReport_IF`, `E2EStatus_IF`, `RateBudget_IF`. Outputs: `DebouncedVerdict_IF`, `SecurityEvent_IF`. |
| Scheduling | Event-driven, WCET <= 100 us *(illustrative)*; bounded loop over configured event table. |
| Calibration | Debounce threshold and time window per event, storm budget *(all illustrative; pending OEM calibration)*. |
| Failure modes | Invalid event ID, debounce counter overflow, event storm, stale E2E status, priority inversion. |
| DTC / UDS | Symbolic `SY_DEM_EVENT_ID_INVALID`, `SY_DEM_EVENT_STORM` *(illustrative)* via Dem self-event and UDS `0x19`; SEv to `ECU-SY-SEC`. |
| SWE.3 / SWE.4 guards | Static event table, saturating counters, default-deny ID lookup, E2E-checked mirror. |

**MISRA / CERT-oriented C debounce guard pattern (SWE.4).**

```c
/* SWE.4: saturating debounce with explicit state and invalid-ID fail closed */
#include <stdint.h>
#include <stdbool.h>

#define DEM_DEBOUNCE_MAX 127U

typedef struct {
    uint16_t event_id;
    uint8_t  counter;
    bool     active;
} Dem_DebounceType;

bool Dem_DebounceStep(Dem_DebounceType *db, bool failed, uint8_t threshold)
{
    if ((db == NULL) || (!db->active) || (threshold == 0U) ||
        (threshold > DEM_DEBOUNCE_MAX)) {
        return false; /* fail closed on invalid configuration */
    }
    if (failed) {
        if (db->counter < DEM_DEBOUNCE_MAX) {
            db->counter++;
        }
    } else if (db->counter > 0U) {
        db->counter--;
    } else {
        /* keep zero without underflow */
    }
    return (db->counter >= threshold);
}
```
