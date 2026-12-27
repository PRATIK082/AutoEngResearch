# SWC-IF-DISP-LIVE

**Parent ECU:** `ECU-IF-DISP`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-disp.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-disp.md).

### 5.2 `SWC-IF-DISP-LIVE` — Frame Liveness & Direct Fail-Safe Supervisor

**Responsibility:** Verify E2E freshness of composited frames and GMSL2 link health; on timeout drive the safety-island direct fail-safe panel pattern and request an acoustic warning. AUTOSAR **Classic-like safety-island (CP)** ASIL-B *(illustrative)* on `HPC-COCKPIT`. Traces `FR-DISP-003`, `SAF-DISP-001`..`003`, `PERF-DISP-002`, `IF-DISP-001`.

#### 5.2.1 Block architecture (Diagram 6 — `flowchart`)

```mermaid
flowchart TD
  FR["Compositor frame done interrupt"] --> E2E["CRC and rolling counter check"]
  CLK["Independent island timer"] --> DEAD["Deadline monitor"]
  E2E --> LIVE["frame_live evaluator"]
  DEAD --> LIVE
  GMSL["GMSL2 link status and error counters"] --> LIVE
  LIVE --> SAFE["Direct fail-safe pattern generator"]
  SAFE --> PAN["Panel direct path"]
  SAFE --> AUD["Acoustic warning request to ECU-IF-AUD"]
  LIVE --> DEM["Dem DFC and gPTP snapshot"]
```

#### 5.2.2 Decision flowchart — liveness check and fail-safe branch (Diagram 7 — `flowchart`)

Traces `SAF-DISP-002`, `PERF-DISP-002`; the code-level realisation is given in §5.2.5.

```mermaid
flowchart TD
  START["Frame liveness sample"] --> NULL["Status available"]
  NULL -- "No" --> FS["Fail-safe: assert direct pattern and acoustic warning"]
  NULL -- "Yes" --> AGE["age_ms within deadline"]
  AGE -- "No" --> FS
  AGE -- "Yes" --> CTR["Rolling counter matches expected"]
  CTR -- "No" --> FS
  CTR -- "Yes" --> CRC["E2E CRC valid and link healthy"]
  CRC -- "No" --> FS
  CRC -- "Yes" --> LIVE_OK["frame_live = true and clear fallback"]
  FS --> DFC["Latch DFC B1291 or B1342"]
  LIVE_OK --> END["End"]
  DFC --> END
```

#### 5.2.3 Interaction sequence — compositor hang to direct panel (Diagram 8 — `sequenceDiagram`)

Traces `UC-DISP-003`, `SAF-DISP-001`, `DIAG-DISP-002`.

```mermaid
sequenceDiagram
  participant COMP as "SWC-IF-DISP-COMP"
  participant LIVE as "SWC-IF-DISP-LIVE"
  participant ISL as "Safety island"
  participant PAN as "Panels"
  participant AUD as "ECU-IF-AUD"
  participant DEM as "ECU-SY-DEM"
  COMP-->>LIVE: "Frame done with CRC and rolling counter"
  Note over COMP,LIVE: "Compositor stalls and frames stop"
  LIVE->>LIVE: "Deadline expires within FTTI"
  LIVE->>ISL: "Assert direct-panel fallback request"
  ISL->>PAN: "Drive direct fail-safe tell-tale pattern"
  ISL->>AUD: "Request acoustic warning"
  LIVE->>DEM: "Latch DFC with gPTP snapshot of frame_live"
```

#### 5.2.4 State machine — liveness supervisor states (Diagram 9 — `stateDiagram-v2`)

```mermaid
stateDiagram-v2
  state "Monitor_Active" as L0
  state "Frame_Stall_Pending" as L1
  state "Direct_FailSafe_On" as L2
  state "Recovery_Check" as L3
  [*] --> L0: "Island self-test OK"
  L0 --> L1: "Deadline or CRC failure"
  L0 --> L2: "GMSL2 link cut"
  L1 --> L2: "FTTI expired"
  L1 --> L0: "Valid frame recovered before FTTI"
  L2 --> L3: "Compositor and link healthy"
  L3 --> L0: "Recovery verified over 10 frames"
  L3 --> L2: "Relapse"
```

#### 5.2.5 SWE.4 code-level design (MISRA C:2025 / CERT C oriented, *illustrative CRC*)

`SWE4-DISP-001` **Implements** `SWE3-DISP-001`; `**Status**: Approved` static-analysis gate.

```c
#include <stdint.h>
#include <stdbool.h>

#define DISP_LIVE_DEADLINE_MS 100u
#define DISP_COUNTER_MASK     0x0Fu

typedef struct {
    uint32_t frame_id;
    uint8_t  rolling_counter;
    uint8_t  crc8;
    uint16_t age_ms;
} DispFrameStatus;

/* Single-return, bounded, no dynamic allocation; CRC polynomial is illustrative. */
bool DispLive_IsFrameValid(const DispFrameStatus *status, uint8_t expected_counter)
{
    bool valid = false;
    uint8_t calc_crc;

    if (status != NULL) {
        calc_crc = (uint8_t)((status->frame_id ^ expected_counter) & 0xFFu);
        if ((status->age_ms <= DISP_LIVE_DEADLINE_MS) &&
            ((status->rolling_counter & DISP_COUNTER_MASK) ==
             (expected_counter & DISP_COUNTER_MASK)) &&
            (status->crc8 == calc_crc)) {
            valid = true;
        }
    }
    return valid;
}
```

#### 5.2.6 SWC contract tables

| Aspect | Specification | Source / marker |
|---|---|---|
| Partitioning | Safety-island CP-like loop, ASIL-B *(illustrative)*, independent clock/power from GPU partition | D5 §6 + *(assumption)* |
| Inputs | Compositor frame-done interrupt, E2E CRC/counter, independent island timer, `gmsl2_link_state` | D5 `IF-IF-003` |
| Outputs | `frame_live`, direct-panel pattern command, acoustic-warning request, DFC + gPTP snapshot | D5 §6 signal set |
| Scheduling | 10 ms island supervision loop *(illustrative)*; 200 ms *(illustrative)* FTTI pending OEM HARA | *(illustrative / assumption)* |
| Calibration | Deadline 100 ms *(illustrative)*, CRC-8 polynomial *(illustrative)*, recovery confirmation 10 frames *(illustrative)* | *(illustrative)* |
| Failure modes / DTC | Direct-panel fault `B1291` *(illustrative)*; island internal fault `B1342` *(illustrative)*; lost compositor heartbeat `U0100` *(illustrative)* | D5 `DIAG-IF-003` + *(illustrative)* |
| UDS handling | `0x19` DFC with `frame_live` snapshot; `0x31` direct-panel self-test requires `0x29` and aborts during active safety surface | [R8] + *(assumption)* |
