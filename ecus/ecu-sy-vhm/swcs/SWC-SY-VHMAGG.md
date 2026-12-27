# SWC-SY-VHMAGG

**Parent ECU:** `ECU-SY-VHM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-vhm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-vhm.md).

### 6.2 `SWC-VHM-DEGRADE` — Degradation Index & Health Scoring (refines `SWC-SY-VHMAGG`)

**Block architecture (SWE.2).**

```mermaid
flowchart LR
  subgraph IN["Scoring inputs"]
    VEC["Validated health vector"]
    FLAG["Source freshness flags"]
    W["Calibrated weights and bands"]
  end
  subgraph MOD["SWC-VHM-DEGRADE internals"]
    WSUM["Weighted bounded index"]
    SAT["Saturation and stale penalty"]
    BAND["Nominal degraded critical bands"]
    VERD["OTA precondition verdict builder"]
  end
  subgraph OUT["Outputs"]
    IDX["Degradation index and subsystem verdict"]
    OTA["Health precondition to ECU-SY-OTA"]
    FLT["Trend input to SWC-VHM-FLEET"]
  end
  VEC --> WSUM
  FLAG --> SAT
  W --> WSUM
  WSUM --> SAT
  SAT --> BAND
  BAND --> VERD
  VERD --> IDX
  VERD --> OTA
  IDX --> FLT
```

**Decision flowchart (SWE.3).**

```mermaid
flowchart TD
  START["Validated health vector"] --> FRESH["All mandatory sources fresh"]
  FRESH -->|"No"| FALL["Return defer campaign verdict with stale source flag"]
  FRESH -->|"Yes"| IDX["Compute saturating weighted degradation index"]
  IDX --> BAND["Index within calibrated band"]
  BAND -->|"Nominal"| OK["Return nominal verdict allow OTA if other gates pass"]
  BAND -->|"Degraded"| DEG["Return degraded verdict defer non safety OTA"]
  BAND -->|"Critical or saturation"| CRIT["Return critical verdict defer campaign request service"]
  OK --> PUB["Publish signed index and verdict"]
  DEG --> PUB
  CRIT --> PUB
  FALL --> PUB
```

**Interaction sequence (SWE.2 / SWE.3).**

```mermaid
sequenceDiagram
  participant ING as "SWC-VHM-INGEST"
  participant DEG as "SWC-VHM-DEGRADE"
  participant OTA as "ECU-SY-OTA"
  participant REP as "SWC-VHM-REPORT"
  ING->>DEG: "Health vector and freshness flags"
  DEG->>DEG: "Compute bounded index and band"
  OTA->>DEG: "Campaign health precondition query"
  DEG-->>OTA: "Nominal degraded or defer verdict with source detail"
  DEG->>REP: "Degradation index subsystem verdict and sync status"
  DEG->>DEG: "Flag ISO 21448 SOTIF latent degradation if applicable"
```

**State machine (SWE.3).**

```mermaid
stateDiagram-v2
  state "Nominal" as NOM
  state "Degraded" as DEG
  state "Critical" as CRT
  state "Stale or unknown" as STU
  [*] --> STU
  STU --> NOM: "All mandatory sources fresh and index in nominal band"
  STU --> DEG: "Minor source missing with bounded penalty"
  NOM --> DEG: "Index crosses degraded threshold"
  DEG --> CRT: "Index crosses critical threshold or saturation"
  CRT --> DEG: "Index recovers below critical threshold"
  DEG --> NOM: "Index recovers to nominal band"
  NOM --> STU: "Mandatory source stale or VHM self fault"
  DEG --> STU: "Freshness loss"
  CRT --> STU: "Freshness loss"
```

**Contract, scheduling, calibration and failure modes.**

| Aspect | Specification |
|---|---|
| Ports / I-O | Inputs: `HealthVector_IF`, `FreshnessFlags_IF`, `DegradeConfig_IF`. Outputs: `DegradationIndex_IF`, `OtaHealthVerdict_IF`, `TrendData_IF`. |
| Scheduling | Event-driven on vector, WCET <= 10 ms *(illustrative)*; OTA verdict served within <= 100 ms *(illustrative)*. |
| Calibration | Weights, nominal/degraded/critical bands, stale-source penalty *(all illustrative; pending OEM HARA/SOTIF and fleet validation)*. |
| Failure modes | Weight table CRC fault, index overflow, stale mandatory source, latent degradation without DTC (SOTIF), band oscillation. |
| DTC / UDS | Symbolic `SY_VHM_INDEX_SAT`, `SY_VHM_CONFIG_CRC` *(illustrative)* via `ECU-SY-DEM`, UDS `0x19`. |
| SWE.3 / SWE.4 guards | Saturating arithmetic, CRC-checked weight table, hysteresis between bands, explicit defer on any unknown state. |

**MISRA / CERT-oriented C saturation guard pattern (SWE.4).**

```c
/* SWE.4: saturating weighted degradation index with freshness gate */
#include <stdint.h>
#include <stdbool.h>

#define VHM_INDEX_MAX 100U

typedef struct {
    uint16_t penalty;
    bool     fresh;
    bool     safety_relevant;
} Vhm_SubsystemType;

uint16_t Vhm_ComputeIndex(const Vhm_SubsystemType *sub, uint32_t count,
                          bool config_crc_ok)
{
    uint32_t sum = 0U;
    uint32_t idx;

    if ((sub == NULL) || (!config_crc_ok) || (count == 0U)) {
        return VHM_INDEX_MAX; /* fail safe: defer campaign on invalid input */
    }
    for (idx = 0U; idx < count; ++idx) {
        if (!sub[idx].fresh) {
            return VHM_INDEX_MAX; /* stale mandatory source means unknown health */
        }
        sum += (uint32_t)sub[idx].penalty;
        if (sum > VHM_INDEX_MAX) {
            sum = VHM_INDEX_MAX; /* saturate, never wrap */
        }
    }
    return (uint16_t)sum;
}
```
