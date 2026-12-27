# SWC-IF-IC-E2E

**Parent ECU:** `ECU-IF-IC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-ic.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-ic.md).

### 5.1 `SWC-IF-IC-E2E` — E2E Verification and Safe-State Selection

**Block architecture (Diagram D1).** Traces `REQ-IF-IC-S01`, `REQ-IF-IC-S02`, `REQ-IF-IC-I01`. Every `tell-tale_req` / `mrm_state` / `veh_speed` frame is checked for CRC, rolling counter and deadline; dual-channel plausibility is applied where redundant producers exist *(assumption)*. Invalid frames select a defined fail-safe state and emit a Dem event rather than propagating stale unchecked data to rendering.

```mermaid
flowchart LR
  CAN["CAN FD safety gateway frames"] --> CC["R_CrcCounter verify"]
  SOME["SOME/IP E2E events"] --> CC
  CC --> DL["R_DeadlineMon alive and timeout"]
  DL --> PL["Dual-channel plausibility check"]
  PL --> SS["R_SafeSelect hold last valid or defined default"]
  SS --> TEL["SWC-IF-IC-TELLTALE"]
  SS --> DEM["ECU-SY-DEM B1291 and U0100"]
```

**Decision flowchart with fail-safe branch (Diagram D2).** Traces `UC-IF-IC-03`, `REQ-IF-IC-S02`.

```mermaid
flowchart TD
  RX["Producer packet received"] --> CRC{"CRC valid"}
  CRC -- "No" --> FS["R_SafeSelect fail-safe tell-tale default"]
  CRC -- "Yes" --> CNT{"Rolling counter contiguous"}
  CNT -- "No" --> FS
  CNT -- "Yes" --> DL{"Within deadline and plausible"}
  DL -- "No" --> FS
  DL -- "Yes" --> OK["Forward E2E-valid packet to TELLTALE"]
  FS --> HOLD["Hold last valid tell-tale or safe default"]
  HOLD --> DEM["Latch B1291 with gPTP snapshot"]
```

**Sequence diagram (Diagram D3).** E2E corruption, fail-safe hold and recovery (traces `UC-IF-IC-03`, `REQ-IF-IC-D01`).

```mermaid
sequenceDiagram
  participant ADAS as "HPC-ADAS"
  participant E2E as "SWC-IF-IC-E2E"
  participant TEL as "SWC-IF-IC-TELLTALE"
  participant DEM as "ECU-SY-DEM"
  ADAS->>E2E: tell-tale_req with CRC and counter 7
  E2E->>TEL: Valid packet forwarded
  ADAS--xE2E: Counter jumps to 10 and CRC mismatch
  E2E->>E2E: R_SafeSelect fail-safe hold
  E2E->>TEL: Hold last valid tell-tale or safe default
  E2E->>DEM: Latch B1291 with power_mode snapshot
  ADAS->>E2E: Valid packet counter 8 after debounce
  E2E->>TEL: Clear E2E fault and resume arbitration
```

**MISRA/CERT-oriented C snippet (SWE.3/SWE.4, `R_CrcCounter` + `R_SafeSelect`).** Bounded counter delta, explicit fail-safe branch, no wraparound underflow:

```c
#include <stdint.h>
#include <stdbool.h>

#define IC_E2E_OK      0U
#define IC_E2E_FAILSAFE 1U
#define IC_MAX_DELTA   3U   /* illustrative lost-frame tolerance */

uint8_t Ic_E2EVerify(uint8_t computed_crc, uint8_t rx_crc,
                     uint8_t rx_counter, uint8_t last_counter,
                     bool deadline_ok, bool *hold_last_valid)
{
    uint8_t delta;
    uint8_t rc = IC_E2E_FAILSAFE;
    if (hold_last_valid == NULL) {
        return IC_E2E_FAILSAFE;
    }
    delta = (uint8_t)((rx_counter - last_counter) & 0x0FU); /* 4-bit counter */
    if ((computed_crc == rx_crc) && (deadline_ok == true) &&
        (delta >= 1U) && (delta <= IC_MAX_DELTA)) {
        *hold_last_valid = false;
        rc = IC_E2E_OK;
    } else {
        *hold_last_valid = true;   /* fail-safe: hold last valid or safe default */
        rc = IC_E2E_FAILSAFE;
    }
    return rc;
}
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_TellTaleReq` | In | `tell-tale_req`, `mrm_state`, `ar_overlay` | Enum + struct | Event / 10 ms | CRC-8 / 4-bit counter / deadline *(illustrative)* |
| `CH_VehState` | In | `veh_speed`, `gear_state` from `ECU-IF-CDC` | km/h, enum | 20 ms | E2E + plausibility |
| `CH_ValidFrame` | Out | E2E-valid tell-tale set | Bitfield | 10 ms | Internal ASIL-B(B) protected interface |
| `CH_E2EFault` | Out | `e2e_lost` to `TELLTALE`, `FAILSAFE`, `DEM` | Bool + enum | Event | Dual-inverted storage |

**Scheduling and calibration.** 10 ms cyclic / event *(illustrative)*, ≤ 1 ms WCET *(illustrative)* on safety island isolated core. Calibration: CRC-8 / 4-bit counter *(illustrative)*, lost-frame tolerance ≤ 3 *(illustrative)*, deadline 50 ms *(illustrative)*, fault debounce 2 consecutive cycles *(assumption)*.

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| CRC mismatch or counter jump | `R_CrcCounter` | Hold last valid tell-tale or fail-safe default | `B1291`, `U0100` | `0x19` snapshot; `0x85` denied for tell-tale events |
| Producer deadline expiry | `R_DeadlineMon` | Assert `e2e_lost`; `FAILSAFE` direct panel if persistent | `U0100`, `U3000` | `0x22` DID `F195`; `0x31` E2E loopback routine |
| Dual-channel disagreement | Plausibility comparator | Select safer state; report Dem event | `B1342` | `0x19` occurrence counter; IdsM event |
