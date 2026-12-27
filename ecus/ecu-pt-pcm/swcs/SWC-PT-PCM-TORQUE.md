# SWC-PT-PCM-TORQUE

**Parent ECU:** `ECU-PT-PCM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-pcm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-pcm.md).

### 6.3 `SWC-PT-PCM-TORQUE` — `UnifiedTorque_SW` — Continuous Torque Monitor and Arbitration

**ASIL:** D *(illustrative)* · **Responsibility:** arbitrate driver, VCU, ESC and hybrid-supervisor torque requests across fast/slow paths and run multi-level CTM comparing driver-allowed torque against crank-inertia-derived actual torque; command independent shut-off on violation. · **Partition:** ASIL-D 5 ms independent monitor core.

#### Block architecture

```mermaid
flowchart LR
    subgraph REQ["Torque requests"]
        PEDAL["Dual pedal channels"]
        VCU["ECU PT VCU"]
        ESC["ESC truncation"]
        HCU["ECU PT HCU"]
    end
    subgraph MON["CTM levels"]
        L1["Level 1 sensor plausibility"]
        L2["Level 2 driver allowable model"]
        L3["Level 3 crank torque monitor"]
    end
    subgraph ACT["Arbitration and cut"]
        ARB["Unified torque arbiter"]
        CUT["Independent fuel ignition cut"]
        DEM["Dem and freeze frame"]
    end
    PEDAL --> L2
    VCU --> ARB
    ESC --> ARB
    HCU --> ARB
    L1 --> L2 --> L3 --> ARB
    L3 --> CUT
    ARB --> DEM
    CUT --> DEM
```

#### Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
    TICK["CtmLevel_Run 5 ms"] --> L1["Level 1 pedal speed and torque E2E valid"]
    L1 -->|no| SAFE["Cut fuel ignition and open clutches"]
    L1 -->|yes| L2["Driver allowable torque envelope valid"]
    L2 -->|no| SAFE
    L2 -->|yes| L3["Crank inertia torque within tolerance band"]
    L3 -->|no| SAFE
    L3 -->|yes| ARB["Arbitrate minimum of driver ESC VLC HCU limits"]
    ARB --> WDGM["Service WdgM logical supervision"]
    SAFE --> DEM["Report P0606 or P1Axx and freeze frame"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant PED as "Dual pedal sensors"
    participant VCU as "ECU PT VCU"
    participant ESC as "ECU CH ESC"
    participant TORQ as "UnifiedTorque_SW"
    participant CUT as "Independent shut off path"
    participant DEM as "Dem and DCM"
    PED->>TORQ: "Dual channel pedal travel"
    VCU->>TORQ: "Vehicle torque request with E2E"
    ESC->>TORQ: "Stability truncation with E2E"
    alt CTM level 3 divergence or pedal disagreement
        TORQ->>CUT: "Dual inverted fuel ignition and clutch cut"
        TORQ->>DEM: "P0606 or manufacturer specific torque DTC"
        TORQ->>VCU: "Propulsion unavailable"
    else monitored torque plausible
        TORQ->>TORQ: "Arbitrate minimum torque limit"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> L1_MONITOR
    L1_MONITOR --> L2_MONITOR : sensor_plausibility_ok
    L1_MONITOR --> SAFE_STATE : sensor_or_e2e_fault
    L2_MONITOR --> L3_MONITOR : driver_model_ok
    L2_MONITOR --> SAFE_STATE : pedal_divergence
    L3_MONITOR --> ARBITRATE : crank_torque_within_band
    L3_MONITOR --> SAFE_STATE : torque_divergence_confirmed
    ARBITRATE --> L1_MONITOR : cycle_complete
    SAFE_STATE --> [*]
```

| Aspect | Specification |
|---|---|
| Inputs | Dual pedal channels, `PT_VCU_TorqueCmd`, `CH_ESC_StabilityTorqueLimit`, `PT_HCU_SplitReq`, crank angular acceleration, indicated torque, clutch state |
| Outputs | Fast/slow torque allocation, dual-inverted fuel/ignition cut, `PropulsionUnavailable_Flag`, CTM Dem events with freeze frame |
| Scheduling | 5 ms *(illustrative)* CTM; 60 ms FTTI *(illustrative)* reaction budget; WCET 1.5 ms *(assumption)* |
| Calibration | Pedal divergence threshold and debounce *(illustrative 5 percent / 20 ms)*, crank-inertia torque tolerance band, CTM level-3 trip debounce |
| Failure modes | Correlated pedal drift, crank sensor tooth drop-out, modelling error on uneven road, ESC message staleness, CTM false trip |
| DTC / UDS | `P0606` PCM Processor Fault, `P2138` Pedal Position Sensor Correlation *(illustrative)*, `P1A41` Torque monitor divergence *(illustrative)*, `U0100`, `U0121` |

**MISRA C:2025 / CERT C oriented snippet (bounded pedal-difference check without overflow):**

```c
#include <stdint.h>
#include "UnifiedTorque_SW.h"

#define PCM_CUT_A_ACTIVE (0xA5U)
#define PCM_CUT_B_ACTIVE (0x5AU)
#define PCM_CUT_OFF      (0x00U)

void CtmLevel2_Run(const PcmTorqueIn_T *in, PcmCutOut_T *out)
{
    uint16_t diff_pct;
    uint16_t pedal_a;
    uint16_t pedal_b;

    if ((in == NULL) || (out == NULL)) {
        return;
    }
    if ((in->e2e_pedal_a != E2E_OK) || (in->e2e_pedal_b != E2E_OK)) {
        out->cut_a = PCM_CUT_OFF;
        out->cut_b = PCM_CUT_OFF;
        out->torque_zero_req = 1U;
        return;
    }

    pedal_a = in->pedal_a_pct; /* bounded 0..100 by acquisition */
    pedal_b = in->pedal_b_pct;
    diff_pct = (pedal_a > pedal_b) ? (uint16_t)(pedal_a - pedal_b)
                                   : (uint16_t)(pedal_b - pedal_a);

    if (diff_pct > Pcm_Cal_GetPedalDiffLimitPct()) {
        out->cut_a = PCM_CUT_OFF;
        out->cut_b = PCM_CUT_OFF;
        out->torque_zero_req = 1U;
        Pcm_Dem_Report(PCM_DTC_PEDAL_CORRELATION);
    } else {
        out->cut_a = PCM_CUT_A_ACTIVE;
        out->cut_b = PCM_CUT_B_ACTIVE;
        out->torque_zero_req = 0U;
    }
}
```

**Implements:** `SWE1-PCM-001`, `SWE4-PCM-001`, `REQ-PT-PCM-FUN-003`, `REQ-PT-PCM-SAF-001`. **Status**: Approved *(pending calibration sign-off)*.
