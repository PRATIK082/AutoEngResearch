# SWC-IF-NAV-DEADRECK

**Parent ECU:** `ECU-IF-NAV`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-nav.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-nav.md).

### 5.3 `SWC-IF-NAV-DEADRECK` — GNSS-Denied Pose and Plausibility Guard

**Block architecture (Diagram D7).** Traces `REQ-IF-NAV-F03`, `REQ-IF-NAV-S02`, `REQ-IF-NAV-E01`. Wheel-speed pulses and yaw rate from `ECU-IF-CDC` are integrated with a bounded-drift estimator; GNSS jumps and spoofed fixes are rejected by plausibility checks before fusion. The supervision branch enforces a hard drift bound and emits a fail-safe hold pose when exceeded.

```mermaid
flowchart LR
  GNSS["ECU-IF-TEL gnss_pos and DOP"] --> GP["R_GNSSPlausibility jump and HDOP guard"]
  WSS["ECU-IF-CDC wheel_speed"] --> DRV["R_WheelYawFusion dead reckoning"]
  YAW["ECU-IF-CDC yaw_rate"] --> DRV
  GP --> DRV
  DRV --> DB["R_DriftBound covariance and timeout monitor"]
  DB --> PG["R_PoseGuard safe pose or hold"]
  PG --> ROUTE["SWC-IF-NAV-ROUTE"]
  PG --> DEM["ECU-SY-DEM U0100 and B1342"]
```

**Decision flowchart with fail-safe branch (Diagram D8).** Traces `UC-IF-NAV-03`, `REQ-IF-NAV-S02`.

```mermaid
flowchart TD
  TICK["20 ms pose tick"] --> E2E{"Wheel and yaw E2E valid"}
  E2E -- "No" --> FAIL["R_PoseGuard hold last valid pose and latch U0100"]
  E2E -- "Yes" --> GNSS{"GNSS fix plausible"}
  GNSS -- "Yes" --> FUSE["Fuse GNSS with wheel yaw and reset drift"]
  GNSS -- "No" --> DR["Integrate wheel yaw since last valid fix"]
  DR --> BOUND{"Drift bound below 25 m assumption"}
  BOUND -- "Yes" --> LOWCONF["Publish pose with degraded confidence"]
  BOUND -- "No" --> FAIL
  FAIL --> FB["Fail-safe route pause and HMI guidance hold"]
  FUSE --> PUB["Publish high-confidence pose"]
  LOWCONF --> PUB
```

**Sequence diagram (Diagram D9).** GNSS loss, dead reckoning and drift-bound safe hold (traces `REQ-IF-NAV-F03`, `REQ-IF-NAV-S02`).

```mermaid
sequenceDiagram
  participant TEL as "ECU-IF-TEL"
  participant CDC as "ECU-IF-CDC"
  participant DR as "SWC-IF-NAV-DEADRECK"
  participant RT as "SWC-IF-NAV-ROUTE"
  participant DEM as "ECU-SY-DEM"
  TEL->>DR: gnss_valid false and HDOP high
  CDC->>DR: E2E wheel_speed and yaw_rate
  DR->>DR: R_WheelYawFusion integrate pose and covariance
  DR->>RT: Degraded confidence pose
  Note over DR,RT: "Guidance continues from cached tiles while drift within bound"
  CDC--xDR: Wheel-speed E2E counter break
  DR->>DR: R_PoseGuard hold last valid pose
  DR->>RT: Guidance hold request
  DR->>DEM: Latch U0100 with power_mode snapshot
```

**MISRA/CERT-oriented C snippet (SWE.3/SWE.4, `R_PoseGuard`).** Bounded-array, explicit fail-safe branch, no signed overflow:

```c
#include <stdint.h>
#include <stdbool.h>

#define NAV_E2E_OK 0U
#define NAV_POSE_HOLD 1U

uint8_t Nav_PoseGuard(bool wheel_e2e_ok, bool yaw_e2e_ok,
                      uint32_t gnss_dop_x100, uint32_t drift_m,
                      uint32_t *pos_conf_pct)
{
    uint8_t rc = NAV_POSE_HOLD;
    if ((wheel_e2e_ok == false) || (yaw_e2e_ok == false) ||
        (pos_conf_pct == NULL) || (drift_m > 25U)) {
        rc = NAV_POSE_HOLD;             /* fail-safe: hold last valid pose */
    } else if (gnss_dop_x100 <= 250U) {
        *pos_conf_pct = 95U;
        rc = NAV_E2E_OK;
    } else if (drift_m <= 25U) {
        *pos_conf_pct = 50U;            /* degraded dead-reckoning confidence */
        rc = NAV_E2E_OK;
    } else {
        rc = NAV_POSE_HOLD;             /* defensive default */
    }
    if (rc == NAV_POSE_HOLD) {
        *pos_conf_pct = 0U;
    }
    return rc;
}
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_GnssFix` | In | `gnss_pos`, `gnss_dop`, `sat_count` | deg, x100, count | 100 ms | Plausibility + source authentication |
| `CH_WheelYaw` | In | `wheel_speed`, `yaw_rate` | km/h, deg/s | 20 ms | E2E CRC-8 / 4-bit counter *(illustrative)* |
| `CH_Pose` | Out | `fused_pose`, `confidence`, `pose_mode` | Struct | 20 ms | CRC + counter + deadline |

**Scheduling and calibration.** 20 ms cyclic *(illustrative)*, ≤ 2 ms WCET *(illustrative)* on isolated core or safety-supervised budget. Calibration: drift bound 25 m *(assumption)*, GNSS HDOP acceptance <= 2.5 *(assumption)*, jump rejection > 15 m in one cycle *(assumption)*, E2E timeout 100 ms *(illustrative)*.

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| GNSS spoofing or multipath jump | Jump and DOP plausibility | Reject fix; switch to dead reckoning | `B1342`, `U2103` | `0x19` snapshot; security event if spoof suspected |
| Wheel/yaw E2E or signal loss | CRC/counter/deadline | Hold last valid pose; pause guidance cues | `U0100`, `U3000` | `0x22` DID `F190`; no `0x85` suppression of cue status |
| Drift bound exceeded | Covariance and distance bound | Fail-safe route pause with HMI advisory | `B1342` | `0x31` sensor-plausibility routine |
