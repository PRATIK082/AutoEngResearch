# SWC-HADA-PLN-CTRL

**Parent ECU:** `HPC-ADAS`  
> Canonical package generated from 01d dossier. Source of truth: [hpc-adas.md](../../book/01d-domain-ecu-vmodel/ecus/hpc-adas.md).

### 6.3 `SWC-HADA-PLN-CTRL` — Behaviour Planning, ADS Supervision & Constrained Actuation Gateway

**Allocation & partition:** AUTOSAR AP ASIL-D(D) planning VM with CP safety-island constrained request gate · **ASIL / SEC** *(illustrative)*: ASIL-D(D) / P1 · **Primary requirements:** `REQ-HADA-FR-002`, `REQ-HADA-FR-003`, `REQ-HADA-SF-001`, `REQ-HADA-SF-003` · **Domain SWC ancestors:** `SWC-HPC-ADS-SUP`, `ECU-AD-CTRL`, `ECU-AD-CA`

Plans ODD-bounded manoeuvres, supervises A/B planning partitions and issues only constrained, E2E/SecOC-protected `TorqueRequestArb`, `BrakeDecelReq` and MRM requests to independent chassis ECUs. Final torque and braking authority stays on `ECU-CH-EPS` on `SAFETY-ISLAND` and `ECU-CH-BBW`/`ECU-CH-ESC`; MRM is redundantly carried by `ECU-AD-CTRL`/`ECU-CH-CA`.

#### 6.3.1 Block architecture (SWE.2)

```mermaid
flowchart LR
  subgraph IN["Upstream ports"]
    OBJ["DDS fused objects and occupancy"]
    VSTATE["Canonical vehicle state from HPC-CENTRAL"]
    ODD["ODD and HD map limits"]
    ISL["Safety-island cross-check and veto"]
    NET["E2E and SecOC status"]
  end
  subgraph SWC["SWC-HADA-PLN-CTRL AP ASIL-D(D) + CP gate"]
    PLN["Behaviour and motion planner"]
    ARB["Constrained request arbiter"]
    E2E["E2E and SecOC guard"]
    XCHK["Safety-island plausibility cross-check"]
    MRMS["Minimal risk manoeuvre state"]
    EDMR["EDR and Dem reporter"]
  end
  subgraph OUT["Downstream ports"]
    REQ["Constrained torque and brake requests"]
    MRMQ["Minimal risk manoeuvre request"]
    HMI["ADS state and warning request to HPC-COCKPIT"]
    EDR["EDR and Dem events"]
  end
  OBJ --> PLN
  VSTATE --> PLN
  ODD --> PLN
  PLN --> ARB
  ISL --> XCHK
  ARB --> XCHK
  XCHK -->|Valid| E2E
  XCHK -->|Disagreement| MRMS
  E2E --> REQ
  MRMS --> MRMQ
  XCHK --> EDMR
  EDMR --> EDR
```

*Diagram basis:* `REQ-HADA-FR-002`, `REQ-HADA-FR-003`, `REQ-HADA-SF-001`; [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §9 R4/R5.

#### 6.3.2 Decision flowchart with explicit fail-safe branch (SWE.3)

```mermaid
flowchart TD
  N0["Receive planned manoeuvre or safety-island cross-check"] --> N1{Fusion validity, ODD and vehicle-state plausibility OK}
  N1 -->|No| SAFE["Fail-safe: Inhibit constrained request and trigger MRM via ECU-AD-CTRL and ECU-CH-CA"]
  N1 -->|Yes| N2{Constrained torque and decel envelope within ASIL limits}
  N2 -->|No| SAFE
  N2 -->|Yes| N3{Safety-island cross-check and E2E/SecOC guard OK}
  N3 -->|No| HOLD["Hold last safe state; inhibit new torque and acceleration requests"]
  N3 -->|Yes| ACT["Execute E2E/SecOC-protected constrained request to independent chassis ECU"]
  SAFE --> DEM["Report Dem DFC `U10D6-68` *(illustrative)* and assert safe-default substitution"]
  HOLD --> DEM
  ACT --> PUB["Publish confirmed status with StbM timestamp"]
```

*Fail-safe rule:* Any disagreement or guard failure inhibits new acceleration/torque requests and triggers MRM on the redundant channel; `ECU-CH-EPS` on `SAFETY-ISLAND` and `ECU-CH-BBW` retain final authority (`REQ-HADA-SF-001`).

#### 6.3.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
  participant FUS as "SWC-HADA-FUSION"
  participant PLN as "SWC-HADA-PLN-CTRL"
  participant ISL as "Safety island"
  participant CTRL as "ECU-AD-CTRL and ECU-CH-CA"
  participant EPS as "ECU-CH-EPS on SAFETY-ISLAND"
  participant BBW as "ECU-CH-BBW"
  participant EDR as "ECU-SY-EDR"
  participant HMI as "HPC-COCKPIT"
  FUS->PLN: DDS fused objects and fusion quality
  PLN->>PLN: Behaviour and constrained request planning
  PLN->ISL: Request plausibility digest for cross-check
  ISL-->>PLN: Cross-check OK or veto
  alt Cross-check or E2E fail
  PLN->CTRL: MRM request over redundant safety channel
  CTRL->EPS: MRM torque limit via SAFETY-ISLAND
  CTRL->BBW: MRM decel and safe stop
  PLN->EDR: Latch pre-fault snapshot
  PLN->HMI: Driver takeover and warning request
  else Cross-check OK
  PLN->EPS: Constrained TorqueRequestArb with E2E and SecOC
  PLN->BBW: Constrained BrakeDecelReq with E2E and SecOC
  end
```

*Sequence basis:* `UC-HADA-003`, `UC-HADA-004`, [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §9 R5.

#### 6.3.4 Operating-state machine (SWE.3)

```mermaid
stateDiagram-v2
  INIT --> ODD_ACTIVE: Fusion valid and ODD confirmed
  ODD_ACTIVE --> DEGRADED: Fusion quality or ODD reduced
  DEGRADED --> MINIMAL_RISK: Debounce expiry or safety-island veto
  ODD_ACTIVE --> MINIMAL_RISK: Cross-check or E2E failure
  MINIMAL_RISK --> SAFE_STOP: Vehicle brought to standstill
  SAFE_STOP --> ODD_ACTIVE: Driver acknowledgement and fault clearance
  ODD_ACTIVE --> SLEEP: Park sleep and ADS inactive
```

| Aspect | Specification |
|---|---|
| Inputs | DDS fused objects and occupancy; canonical vehicle state; HD map and ODD limits; safety-island cross-check and veto; E2E/SecOC status |
| Outputs | Constrained `TorqueRequestArb` and `BrakeDecelReq`; MRM request; ADS state and warning request to `HPC-COCKPIT`; EDR and Dem events |
| Scheduling / WCET | 20-50 ms planning cycle *(illustrative)*; safety-island cross-check synchronous before request emission; WCET budget per partition manifest |
| Calibration *(illustrative)* | `TorqueRequestLimitNm`, `MaxDecelRequestMps2`, `CrossCheckTimeoutMs`, `MrmDebounceMs` *(all illustrative; tied to OEM HARA)* |
| Failure modes | Planner deadline miss, A/B partition disagreement, sensor/fusion invalid, safety-island veto, E2E/SecOC failure, ODD exit |
| Safe state | Inhibit new torque requests and trigger MRM via `ECU-AD-CTRL`/`ECU-CH-CA`; `ECU-CH-EPS` on `SAFETY-ISLAND` and `ECU-CH-BBW` hold safe state |
| DTC / UDS *(illustrative OEM-specific mapping)* | `U10D6-68` (planning plausibility), `U10D7-68` (MRM active), `U1002-68` (E2E/SecOC); `0x22` DID `0xF1D4` ADS state, `0x31` RID MRM self-test *(illustrative)* |

#### 6.3.5 MISRA / CERT-oriented C guard (SWE.4)

```c
/* SWE.4 constrained actuator request guard before safety CAN FD transmission.
 * Static bounds, no dynamic allocation, explicit E2E and cross-check evaluation.
 * MISRA C:2025 / CERT C oriented (ARR30-C, EXP05-C, INT30-C); illustrative. */
#include <stdint.h>
#include <stdbool.h>
#include "hada_plan_types.h"

#define HADA_MAX_DECEL_MPS2 8U

bool Hada_GateConstrainedRequest(const HadaPlanOut_t *plan,
                                 bool island_crosscheck_ok,
                                 uint32_t e2e_status,
                                 HadaActuatorReq_t *out_req,
                                 uint32_t *dem_event)
{
    if ((plan == NULL) || (out_req == NULL) || (dem_event == NULL)) {
        return false;
    }
    if ((!island_crosscheck_ok) || (e2e_status != HADA_E2E_OK) ||
        (!plan->fusion_time_trusted) || (plan->odd_active == false)) {
        *dem_event = HADA_DEM_REQUEST_INHIBITED;
        out_req->mrm_request = true;
        out_req->decel_req_mps2 = HADA_MAX_DECEL_MPS2;
        return false;
    }
    if (plan->decel_req_mps2 > HADA_MAX_DECEL_MPS2) {
        *dem_event = HADA_DEM_ENVELOPE_VIOLATION;
        out_req->mrm_request = true;
        out_req->decel_req_mps2 = HADA_MAX_DECEL_MPS2;
        return false;
    }
    out_req->torque_req = plan->torque_req;
    out_req->decel_req_mps2 = plan->decel_req_mps2;
    out_req->mrm_request = false;
    *dem_event = HADA_DEM_NONE;
    return true;
}
```

*Code basis:* MISRA C:2025 / CERT C oriented; static bounds, NULL guards and explicit fail-safe MRM substitution before constrained actuation *(illustrative SWE.4 pattern)*.
