# SWC-IF-GEST-CAP

**Parent ECU:** `ECU-IF-GEST`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-gest.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-gest.md).

### 5.1 `SWC-IF-GEST-CAP` — IR/ToF Capture, Shutter and Sensor Health

**Block architecture (Diagram D1).** Traces `REQ-IF-GEST-F01`, `REQ-IF-GEST-SEC03`, `REQ-IF-GEST-E01`. The sensor front-end produces depth frames only when the hardware shutter is open and the privacy switch is released; `R_SensorHealth` monitors exposure, IR emitter current, temperature and frame cadence before forwarding frames to classification.

```mermaid
flowchart LR
  IR["IR ToF depth sensor"] --> EX["R_DepthAcquire exposure and frame cadence"]
  SW["Hardware privacy shutter switch"] --> SG["R_ShutterGuard hardware interlock"]
  SG --> EX
  EX --> SH["R_SensorHealth IR current and temperature"]
  SH --> CLS["SWC-IF-GEST-CLS"]
  SH --> DEM["ECU-SY-DEM B22A1"]
  SG --> PRIV["SWC-IF-GEST-VISS privacy indication"]
```

**Decision flowchart with fail-safe branch (Diagram D2).** Traces `UC-IF-GEST-05`, `REQ-IF-GEST-SEC03`, `REQ-IF-GEST-S03`.

```mermaid
flowchart TD
  FR["Depth-frame tick"] --> SW{"Privacy switch released and shutter open"}
  SW -- "No" --> OFF["Fail-safe stop capture and assert recording-off indication"]
  SW -- "Yes" --> HLTH{"IR current exposure and cadence in range"}
  HLTH -- "No" --> FAULT["Drop frames latch B22A1 and inhibit gesture channel"]
  HLTH -- "Yes" --> FWD["Forward depth frame with quality metadata"]
  OFF --> PRIV["Publish privacy state and security event"]
  FAULT --> GATE["Request GEST_INHIBITED"]
```

**Sequence diagram (Diagram D3).** Privacy-switch engagement and sensor-health inhibition (traces `UC-IF-GEST-04`, `UC-IF-GEST-05`).

```mermaid
sequenceDiagram
  participant DRV as "Driver privacy switch"
  participant CAP as "SWC-IF-GEST-CAP"
  participant CLS as "SWC-IF-GEST-CLS"
  participant GATE as "SWC-IF-GEST-GATE"
  participant SOC as "ECU-SY-SOC"
  CAP->>CLS: Depth frame with quality metadata
  CAP->>CAP: R_SensorHealth detects IR interference and cadence loss
  CAP->>GATE: Inhibit gesture channel
  DRV->>CAP: Privacy switch engaged
  CAP->>CAP: R_ShutterGuard closes hardware shutter
  CAP->>SOC: gPTP-stamped privacy and sensor-fault event
  Note over CAP,SOC: "Raw depth frames never leave the vision partition"
```

**MISRA/CERT-oriented C snippet (SWE.3/SWE.4, `R_ShutterGuard`).** Explicit fail-safe branch, bounded confidence and frame quality:

```c
#include <stdint.h>
#include <stdbool.h>

#define GEST_CONF_MIN_PCT 85U   /* illustrative SOTIF confidence floor */

uint8_t Gest_CaptureGate(bool privacy_switch_released, bool shutter_open,
                         uint8_t sensor_health_ok, uint8_t quality_pct,
                         bool *allow_capture)
{
    uint8_t rc = 1U;                 /* fail-safe: no capture */
    if (allow_capture == NULL) {
        return 1U;
    }
    *allow_capture = false;
    if ((privacy_switch_released == true) && (shutter_open == true) &&
        (sensor_health_ok == 1U) && (quality_pct >= GEST_CONF_MIN_PCT)) {
        *allow_capture = true;
        rc = 0U;
    }
    return rc;
}
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_DepthRaw` | In | IR/ToF depth frames | Frame buffer | 30 Hz *(illustrative)* | MIPI CRC + partition isolation |
| `CH_PrivacySw` | In | Hardware shutter and privacy-switch state | Bool | Event | Dual-inverted hardware interlock |
| `CH_FrameMeta` | Out | Depth frame + quality + timestamp | Struct | 30 Hz | Internal CRC + deadline |
| `CH_CapFault` | Out | `sensor_health_fault` to `GATE` and `DEM` | Enum | Event | Protected internal wire |

**Scheduling and calibration.** 30 Hz *(illustrative)*, ≤ 8 ms WCET *(illustrative)* on vision partition NPU/ISP budget. Calibration: exposure bounds, IR emitter current ceiling and 85 % frame-quality floor *(illustrative SOTIF calibration)*; cold-crank 2.8 V / 15 ms *(public example [R17])* shall not emit false frames.

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| Camera occlusion or IR interference | `R_SensorHealth` quality/cadence | Inhibit gesture channel; keep touch/voice HMI | `B22A1` | `0x19` snapshot; `0x31` depth-calibration routine |
| Privacy-shutter bypass | `R_ShutterGuard` dual-inverted check | Stop capture; report security event | `B22A1` + security event | `0x22` DID `F195`; IdsM log |
| Sensor thermal or supply fault | Current and die-temperature monitor | Disable IR emitter; report Dem event | `B1342`, `U2103` | `0x19` occurrence counter |
