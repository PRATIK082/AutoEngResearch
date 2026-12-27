# SWC-NW-CANXL-BRIDGE

**Parent ECU:** `ECU-NW-CANXL`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-canxl.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-canxl.md).

### 4.2 `SWC-NW-CANXL-BRIDGE` — Bulk PDU Segmentation, Routing and Admission Control

**Role:** AUTOSAR CP Application SWC above the RTE implementing CRC-protected static routing between CAN XL XLFF frames, DoIP diagnostic payloads and CAN FD ISO-TP multi-frame sequences; enforces priority-ID admission control to prevent long-frame starvation and recomputes E2E CRC/MAC whenever payload byte layout changes. **Safety/security:** ASIL-B(D) *(illustrative)*; deterministic fail-silent on route-CRC failure or admission overrun.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| XL → Ethernet | Verified XLFF LLC frame (<= 2,048 byte) | DoIP diagnostic message toward `ECU-NW-DIAG` / `ECU-NW-CGW` | Payload preserved; E2E CRC/counter/DataID recomputed over uint8 serialized array |
| XL → CAN FD | Verified XLFF diagnostic block | ISO-TP SF/FF/CF sequence on CAN FD fallback | Segmentation by ISO 15765-2; SecOC/E2E recomputed per target PDU |
| Ethernet/CAN FD → XL | DoIP or ISO-TP reassembled block | Single XLFF frame (<= 2,048 byte) or bounded multi-segment transfer | Admission token bucket; CRC-protected destination priority/AF/VCID/SDT lookup |
| Control | Signed route matrix, trunk-validity flag, `Dem` | Forward/inhibit decision, `CANXL_LONG_FRAME_BLOCK` | Dual-inverted route status |

**Scheduling:** `Runnable_BRI_RxSegment` event-triggered; `Runnable_BRI_Admission` 1 ms *(illustrative)*; `Runnable_BRI_RouteCrc` 100 ms *(illustrative)*. Fixed 2,048-byte static buffer pool, no heap *(safety design decision)*; WCET <= 0.8 ms per 2,048-byte segment *(illustrative)*. **Calibration / configuration:** 1,024-entry route/AF table *(illustrative)*, bulk token-bucket rate 8 Mbit/s *(assumption)*, burst 2 frames *(illustrative)*, long-frame threshold 128 byte *(sourced CiA 613-3 range)*, control-frame latency reserve <= 5 ms *(illustrative)*.

```mermaid
flowchart TD
  subgraph IN["Verified inputs"]
    XL["XLFF frame from SWC-NW-CANXL-DRV"]
    DOIP["DoIP diagnostic message"]
    ISO["CAN FD ISO-TP block"]
    MAT["CRC-protected route matrix"]
  end
  subgraph CORE["SWC-NW-CANXL-BRIDGE"]
    ADM["Priority ID admission and token bucket"]
    RT["Static route AF VCID SDT lookup"]
    SEG["ISO-TP segmentation or reassembly"]
    XFORM["E2E CRC and SecOC MAC recompute"]
    DBG["Safe default and Dem report"]
  end
  subgraph OUT["Outputs"]
    ETHOUT["DoIP toward ECU-NW-DIAG and CGW"]
    FDOUT["CAN FD ISO-TP fallback"]
    XLOUT["CAN XL XLFF frame"]
  end
  XL --> ADM
  DOIP --> ADM
  ISO --> ADM
  MAT --> RT
  ADM --> RT
  RT --> SEG
  SEG --> XFORM
  XFORM --> ETHOUT
  XFORM --> FDOUT
  XFORM --> XLOUT
  ADM -->|"Bucket empty or control reserve"| DBG
  RT -->|"Route CRC mismatch"| DBG
```

```mermaid
flowchart TD
  START["Segment received and CANsec check passed"]
  RCRC{"Route matrix CRC valid"}
  SEC{"0x29 authenticated session for write or flash"}
  ADM{"Admission token available and priority reserve free"}
  LEN{"Payload within 2048 byte XLFF or ISO-TP bounds"}
  MAP["Map priority AF VCID SDT and transform byte layout"]
  RECALC["Recompute E2E CRC counter DataID and SecOC MAC"]
  FWD["Forward on DoIP CAN FD or CAN XL"]
  DEFER["Defer bulk segment preserve control frame window"]
  DROP["Inhibit route publish safe default and Dem event"]
  START --> RCRC
  RCRC -->|"No"| DROP
  RCRC -->|"Yes"| SEC
  SEC -->|"No and service is write or flash"| DROP
  SEC -->|"Yes or read only"| ADM
  ADM -->|"No"| DEFER
  ADM -->|"Yes"| LEN
  LEN -->|"No"| DROP
  LEN -->|"Yes"| MAP
  MAP --> RECALC
  RECALC --> FWD
```

```mermaid
sequenceDiagram
  participant XL as "CAN XL trunk"
  participant DRV as "SWC-NW-CANXL-DRV"
  participant BRI as "SWC-NW-CANXL-BRIDGE"
  participant DIAG as "SWC-NW-CANXL-DIAG"
  participant CGW as "ECU-NW-CGW"
  participant ISO as "CAN FD ISO-TP fallback"
  XL->>DRV: "XLFF 2048 byte UDS TransferData segment"
  DRV->>BRI: "Verified frame metadata and payload"
  BRI->>BRI: "Admission token and route matrix CRC check"
  BRI->>DIAG: "Reassembled UDS block with E2E status"
  DIAG->>BRI: "Authenticated forwarding grant"
  BRI->>CGW: "DoIP diagnostic segment with recomputed E2E"
  Note over XL,ISO: "Fault injection: XL bus-off during flash campaign"
  DRV->>BRI: "Trunk validity false and CANXL_BUS_OFF"
  BRI->>ISO: "Remaining TransferData blocks via ISO-TP fallback"
  BRI->>CGW: "CANXL_FLASH_ABORT if fallback deadline expires"
```

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> ACTIVE: "Signed route matrix CRC OK"
  INIT --> LKG_ACTIVE: "Route CRC mismatch load last-known-good"
  ACTIVE --> ADMITTING: "Bulk segment token available"
  ADMITTING --> ACTIVE: "Segment forwarded"
  ACTIVE --> DEFERRED: "Control frame priority reserve active"
  DEFERRED --> ACTIVE: "Token replenished"
  ACTIVE --> FALLBACK_CANFD: "XL trunk invalid and fallback granted"
  FALLBACK_CANFD --> ACTIVE: "XL trunk recovered and re-authenticated"
  LKG_ACTIVE --> ACTIVE: "Signed matrix replaced and verified"
  ACTIVE --> SAFE_SILENT: "Route CRC or admission integrity unrecoverable"
  SAFE_SILENT --> INIT: "Bounded restart"
```

**MISRA C:2025 / CERT C-oriented SWE.4 snippet (bounded XLFF admission guard):**

```c
/* SWE4-CANXL-001: bounded, statically allocated XLFF admission guard.
   MISRA C:2025 / CERT C oriented: no heap, bounded loop, explicit
   initialization, checked API/status returns, fail-silent default. */
#include <stdint.h>
#include <stdbool.h>

#define CANXL_XLFF_MAX_PAYLOAD 2048U
#define CANXL_LONG_FRAME_MIN   128U
#define CANXL_ADMIT_MAX_TOKENS 2U

typedef enum {
    CANXL_ADMIT_OK = 0,
    CANXL_ADMIT_REJECT_RANGE,
    CANXL_ADMIT_REJECT_TOKEN,
    CANXL_ADMIT_REJECT_ROUTE
} CanXL_AdmitResult;

typedef struct {
    uint16_t length;
    uint32_t acceptance_field;
    uint8_t  vcid;
    uint8_t  sdt;
    bool     secure_verified;
} CanXL_FrameMeta;

static uint8_t tokens = CANXL_ADMIT_MAX_TOKENS;

CanXL_AdmitResult CanXL_AdmitSegment(const CanXL_FrameMeta *meta,
                                     const uint8_t *buf,
                                     uint16_t buf_capacity,
                                     bool route_crc_ok,
                                     bool control_reserve_active)
{
    CanXL_AdmitResult result = CANXL_ADMIT_REJECT_ROUTE; /* fail-silent default */

    if ((meta == NULL) || (buf == NULL) ||
        (route_crc_ok == false) || (meta->secure_verified == false)) {
        return CANXL_ADMIT_REJECT_ROUTE;
    }
    if ((meta->length == 0U) ||
        (meta->length > CANXL_XLFF_MAX_PAYLOAD) ||
        (meta->length > buf_capacity)) {
        return CANXL_ADMIT_REJECT_RANGE;
    }
    if ((meta->length >= CANXL_LONG_FRAME_MIN) && (control_reserve_active == true)) {
        return CANXL_ADMIT_REJECT_TOKEN;
    }
    if (meta->length >= CANXL_LONG_FRAME_MIN) {
        if (tokens == 0U) {
            return CANXL_ADMIT_REJECT_TOKEN;
        }
        tokens--;
    }
    /* Bounded payload digest check; no reliance on unchecked CRC fields. */
    uint16_t idx = 0U;
    uint32_t acc = 0U;
    while (idx < meta->length) {
        acc = (acc + (uint32_t)buf[idx]) & 0xFFFFFFFFUL;
        idx++;
    }
    if (acc == 0U) {
        /* All-zero payload is not a valid diagnostic segment. */
        result = CANXL_ADMIT_REJECT_RANGE;
    } else {
        result = CANXL_ADMIT_OK;
    }
    return result;
}
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| Route-matrix CRC or signature mismatch | Boot and 100 ms CRC task *(illustrative)* | Inhibit XL routing; load last-known-good; fail-closed | `CANXL_CFG_CRC` via `0x19` |
| Bulk long frame starves control priority | Token bucket and control reserve timer | Defer bulk segment, never drop control frame | `CANXL_LONG_FRAME_BLOCK` |
| Byte-layout transformation invalidates E2E/SecOC | Explicit recompute stage | Recompute CRC/MAC over uint8 serialized payload; drop if recompute fails | `CANXL_E2E_RECOMPUTE` |
| Flash session aborted mid-transfer | Fallback deadline or `0x31` abort routine | `0x85 01` / `0x28 01` restore; rollback inactive slot | `CANXL_FLASH_ABORT` |

---
