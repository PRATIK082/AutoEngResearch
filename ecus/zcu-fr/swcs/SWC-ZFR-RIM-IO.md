# SWC-ZFR-RIM-IO

**Parent ECU:** `ZCU-FR`  
> Canonical package generated from 01d dossier. Source of truth: [zcu-fr.md](../../book/01d-domain-ecu-vmodel/ecus/zcu-fr.md).

### 6.1 `SWC-ZFR-RIM-IO` — Front-Right Rim I/O, LIN Master & Radar/Camera Rim Aggregation

**Allocation & partition:** AUTOSAR CP ASIL-D partition on zone application core, monitored by lockstep safety island · **ASIL / SEC** *(illustrative)*: ASIL-D / SecOC · **Primary requirements:** `REQ-ZFR-FR-001`, `REQ-ZFR-FR-002`, `REQ-ZFR-SF-003`, `REQ-ZFR-IF-001` · **Domain SWC ancestors:** `SWC-ZC-RIM-IO`, `SWC-ZC-HB-SUP`

Terminates FR LIN 2.2A clusters and CAN FD rim branches, runs deterministic LIN schedule tables for the right headlamp, FR door/seat and steering-column switches, pre-aggregates FR corner radar and front camera rim telemetry with E2E/SecOC checking, and publishes sanitised zone state to `SWC-ZFR-ZGW-TSN`. It never commands steering torque; switch status is handed to `ECU-CH-EPS` on `SAFETY-ISLAND` over an authenticated, E2E-protected channel.

#### 6.1.1 Block architecture (SWE.2)

```mermaid
flowchart LR
  subgraph IN["Upstream ports"]
    CAN["CAN FD rim PDU from PduR"]
    SOME["SOME/IP command from ZGW"]
    RAD["FR radar and camera rim signals"]
    SW["Steering-column switches and PSI5 status"]
  end
  subgraph SWC["SWC-ZFR-RIM-IO CP ASIL-D partition"]
    E2E["E2E inverse transformer"]
    SEC["SecOC verify"]
    PL["Plausibility and debounce"]
    SAFE["Safe-default table"]
    SCH["LIN schedule master"]
    ACT["Actuator command arbiter"]
    DEM["Dem event reporter"]
  end
  subgraph OUT["Downstream ports"]
    LIN["LIN 2.2A master clusters"]
    CANOUT["CAN FD rim response"]
    PUB["Zone state to ZGW"]
    EPSOUT["Switch status to ECU-CH-EPS"]
  end
  CAN --> E2E
  SOME --> SEC
  RAD --> PL
  SW --> PL
  E2E --> PL
  SEC --> PL
  PL -->|Valid| ACT
  PL -->|Invalid| SAFE
  SAFE --> ACT
  SAFE --> DEM
  ACT --> SCH
  ACT --> CANOUT
  ACT -->|"Status only"| EPSOUT
  SCH --> LIN
  ACT --> PUB
```

*Diagram basis:* `REQ-ZFR-FR-001`, `REQ-ZFR-IF-001`, `REQ-ZFR-SF-003`.

#### 6.1.2 Decision flowchart with explicit fail-safe branch (SWE.3)

```mermaid
flowchart TD
  N0["Receive rim PDU, steering-column switch or radar/camera rim frame"] --> N1{E2E CRC counter DataID OK}
  N1 -->|No| SAFE["Fail-safe: Substitute configured safe-default and inhibit FR rim actuation"]
  N1 -->|Yes| N2{SecOC MAC and freshness OK}
  N2 -->|No| SAFE
  N2 -->|Yes| N3{Signal range and steering-column plausibility OK}
  N3 -->|No| HOLD["Hold last safe state; inhibit non-safety rim output and invalid sensor forwarding"]
  N3 -->|Yes| ACT["Execute LIN schedule slot or authenticated CAN FD rim frame"]
  SAFE --> DEM["Report Dem DFC `U1002-68` *(illustrative)* and assert safe-default substitution"]
  HOLD --> DEM
  ACT --> PUB["Publish confirmed status with StbM timestamp"]
```

*Fail-safe rule:* Any failed E2E/SecOC or plausibility check substitutes a configured safe default, reports the local Dem DFC and never forwards the invalid frame to fusion or to `ECU-CH-EPS`; steering torque authority is never asserted by `ZCU-FR` (`REQ-ZFR-SF-001`, `REQ-ZFR-SF-003`).

#### 6.1.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
  participant APP as "HPC-CENTRAL or BCM logic"
  participant ZGW as "SWC-ZFR-ZGW-TSN"
  participant RIM as "SWC-ZFR-RIM-IO"
  participant BSW as "RTE COM PduR LinSM"
  participant SLV as "FR LIN slave actuator"
  participant EPS as "ECU-CH-EPS on SAFETY-ISLAND"
  participant DEM as "Dem"
  APP->ZGW: SOME/IP DoorLockCommand and headlamp request with E2E
  ZGW->RIM: S/R command via VFB
  RIM->>RIM: Check E2E CRC counter DataID and SecOC MAC
  RIM->BSW: Request LIN schedule slot
  BSW->SLV: LIN header PID and command frame
  SLV-->>BSW: LIN response status
  BSW-->>RIM: Response timeout or checksum status
  alt Response or check invalid
  RIM->DEM: Report LIN or E2E DFC
  RIM->ZGW: Publish safe-default actuator state
  else Response valid
  RIM->EPS: Authenticated steering-column switch status only
  RIM->ZGW: Publish confirmed actuator and sensor state
  end
```

*Sequence basis:* `UC-ZFR-002`, `UC-ZFR-004`, `REQ-ZFR-SF-001`.

#### 6.1.4 Operating-state machine (SWE.3)

```mermaid
stateDiagram-v2
  INIT --> ACTIVE: RTE init and LIN schedule table loaded
  ACTIVE --> DEGRADED: LIN bus-off or 3 frame errors
  ACTIVE --> SAFE_DEFAULT: E2E or SecOC or plausibility fail
  DEGRADED --> SAFE_DEFAULT: Debounce expiry
  SAFE_DEFAULT --> ACTIVE: Fault cleared and 5 valid frames
  ACTIVE --> SLEEP: LIN Go-to-Sleep and no pending command
  SLEEP --> ACTIVE: LIN wake or CAN FD partial-networking wake
  SAFE_DEFAULT --> INIT: Reset or eFuse rail off
```

| Aspect | Specification |
|---|---|
| Inputs | CAN FD rim ISignalIPdus via PduR (E2E + SecOC); SOME/IP door/headlamp events via `SWC-ZFR-ZGW-TSN`; FR radar/camera and steering-column switch signals; `eFuseStatus` from `SWC-ZFR-THERM-PWR`; `StbM` dual-domain time base |
| Outputs | LIN 2.2A master headers and command frames; CAN FD rim actuator frames; `ZoneActuatorState`/`ZoneSensorState` SOME/IP events; authenticated switch-status channel to `ECU-CH-EPS` on `SAFETY-ISLAND`; Dem events |
| Scheduling / WCET | 10 ms cyclic main runnable *(illustrative)* on ASIL-D partition; LIN schedule table managed by LinSM at 1-20 kbit/s per LIN 2.2A; WCET <= 2 ms *(illustrative)*; interrupt-triggered E2E/SecOC check on reception |
| Calibration *(illustrative)* | `RimDebounceCount` = 3, `SensorTimeoutMs` = 100, `PlausibilityRateLimit` per signal, `SafeDefaultSubstitute` per actuator, `LinResponseTimeoutMs` = 50 *(all illustrative)* |
| Failure modes | E2E CRC/counter/DataID mismatch; SecOC MAC/freshness failure; LIN no-response or checksum error; CAN FD bus-off; FR radar/camera rim frame loss; stuck steering-column switch; invalid safe-default table CRC |
| Safe state | Substitute configured safe default, inhibit FR rim actuation and invalid sensor forwarding, report Dem DFC; never assert steering torque |
| DTC / UDS *(illustrative OEM-specific mapping)* | `U0140-87`, `U1001-87` (LIN cluster no response), `U1002-68` (E2E/SecOC invalid PDU), `B10A2-2F` (steering-column switch plausibility); `0x19` ReadDTCInformation, `0x22` DID `0xF19A` LIN cluster health, `0x2F` I/O Control gated by `0x29` Authentication, `0x31` RID self-test *(illustrative OEM-specific mapping)* |

#### 6.1.5 MISRA / CERT-oriented C guard (SWE.4)

```c
/* SWE.4 guard for FR rim actuation: static buffers, bounded loop, explicit E2E check.
 * MISRA C:2025 / CERT C oriented (ARR30-C, EXP05-C, MSC37-C); illustrative. */
#include <stdint.h>
#include <stdbool.h>
#include "zfr_rim_types.h"

#define ZFR_RIM_LIN_SLOTS 8U

static ZfrRimCmd_t safe_default_cmd[ZFR_RIM_LIN_SLOTS];

bool Zfr_Rim_GateCommand(const ZfrRimPdu_t *pdu, uint8_t slot,
                         ZfrRimCmd_t *out_cmd, uint32_t *dem_event)
{
    uint8_t idx;
    if ((pdu == NULL) || (out_cmd == NULL) || (dem_event == NULL) ||
        (slot >= ZFR_RIM_LIN_SLOTS)) {
        return false;
    }
    if ((pdu->e2e_crc != Zfr_Crc8(pdu->payload, pdu->length)) ||
        (pdu->alive_counter != Zfr_ExpectedCounter(slot)) ||
        (pdu->data_id != ZFR_RIM_DATA_ID)) {
        *dem_event = ZFR_DEM_E2E_INVALID_PDU;
        *out_cmd = safe_default_cmd[slot]; /* bounded, statically allocated */
        return false;
    }
    for (idx = 0U; idx < pdu->length; ++idx) {
        if (!Zfr_SignalInRange(pdu->payload[idx], slot, idx)) {
            *dem_event = ZFR_DEM_PLAUSIBILITY;
            *out_cmd = safe_default_cmd[slot];
            return false;
        }
    }
    *out_cmd = pdu->command;
    *dem_event = ZFR_DEM_NONE;
    return true;
}
```

*Code basis:* MISRA C:2025 / CERT C oriented; static allocation, bounded loop, NULL/bounds guards, explicit E2E return-code evaluation before actuation *(illustrative SWE.4 pattern)*.
