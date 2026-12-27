# SWC-IF-AUD-A2BTX

**Parent ECU:** `ECU-IF-AUD`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-aud.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-aud.md).

### 5.3 `SWC-IF-AUD-A2BTX` — A2B Single-Main Transport and Chain Supervision

**Block architecture (Diagram D7).** Traces `REQ-IF-AUD-F03`, `REQ-IF-AUD-I01`, `REQ-IF-AUD-P01`. A single A2B main node schedules deterministic 48 kHz TDMA frames across a daisy-chain of subordinate nodes; 16-bit control/status CRC protects configuration and fault reporting [R15]. A QM MOST legacy bridge is encapsulated behind the same stream interface if the variant requires it *(assumption)*.

```mermaid
flowchart LR
  PCM["SWC-IF-AUD-DUCK PCM"] --> TDMA["R_TdmaSched 48 kHz main node"]
  CFG["Variant A2B node map"] --> TDMA
  TDMA --> WIRE["A2B single-main daisy-chain"]
  WIRE --> SUB1["ECU-IF-AMP subordinate"]
  SUB1 --> SUB2["ECU-IF-RSE subordinate"]
  WIRE --> CRC["R_CrcCheck 16-bit control CRC"]
  CRC --> BRK["R_BreakDetect presence and break"]
  BRK --> DUCK["SWC-IF-AUD-DUCK upstream failover"]
  BRK --> DIAG["SWC-IF-AUD-DIAG B2573"]
```

**Decision flowchart with fail-safe branch (Diagram D8).** Traces `UC-IF-AUD-03`, `REQ-IF-AUD-S02`.

```mermaid
flowchart TD
  FRAME["48 kHz TDMA frame"] --> CRC{"16-bit control CRC valid"}
  CRC -- "No" --> ISO["Ignore subordinate control word and latch B2573"]
  CRC -- "Yes" --> PRES{"All configured nodes present"}
  PRES -- "Yes" --> NOM["Nominal daisy-chain playback"]
  PRES -- "No" --> BREAK{"Break upstream or downstream of warning group"}
  BREAK -- "Downstream" --> FAILOVER["Isolate downstream and keep upstream warning chime"]
  BREAK -- "Upstream" --> SAFE["Fail-safe local main-node chime and eCall audio autonomy"]
  ISO --> FAILOVER
  FAILOVER --> DEM["Store gPTP snapshot and request recovery"]
  SAFE --> DEM
```

**Sequence diagram (Diagram D9).** Daisy-chain break detection and upstream chime preservation (traces `UC-IF-AUD-03`, `REQ-IF-AUD-F03`).

```mermaid
sequenceDiagram
  participant AMP1 as "Upstream speaker node"
  participant A2B as "SWC-IF-AUD-A2BTX main node"
  participant AMP2 as "Downstream speaker node"
  participant DUCK as "SWC-IF-AUD-DUCK"
  participant DEM as "ECU-SY-DEM"
  A2B->>AMP1: TDMA frame with 16-bit control CRC
  A2B->>AMP2: Forwarded daisy-chain frame
  AMP2--xA2B: Presence lost and CRC error
  A2B->>A2B: R_BreakDetect isolates downstream branch
  A2B->>DUCK: Request priority chime reroute to upstream group
  DUCK->>AMP1: Chime remains audible within 10 ms illustrative
  A2B->>DEM: Latch B2573 with a2b_chain_state snapshot
```

**MISRA/CERT-oriented C snippet (SWE.3/SWE.4, `R_BreakDetect` gain clamp).** Bounded loop, explicit fail-safe branch, no overflow:

```c
#include <stdint.h>
#include <stdbool.h>

#define AUD_MAX_NODES 16U
#define AUD_GAIN_MAX_DB 60U

uint8_t Aud_ChainGuard(const uint16_t crc_mask[AUD_MAX_NODES],
                       const bool present[AUD_MAX_NODES],
                       uint32_t node_count, uint8_t *gain_db)
{
    uint32_t i;
    bool upstream_ok = false;
    if ((crc_mask == NULL) || (present == NULL) || (gain_db == NULL) ||
        (node_count > AUD_MAX_NODES)) {
        return 1U;                  /* fail-safe: deny chain playback */
    }
    for (i = 0U; i < node_count; ++i) {
        if ((crc_mask[i] == 0U) && (present[i] == true)) {
            upstream_ok = true;
            break;                  /* first healthy upstream node */
        }
    }
    if (upstream_ok == false) {
        return 1U;                  /* fail-safe: local main-node chime only */
    }
    if (*gain_db > AUD_GAIN_MAX_DB) {
        *gain_db = AUD_GAIN_MAX_DB; /* safety headroom clamp */
    }
    return 0U;
}
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_ChimePcm` | In | Protected priority chime PCM | PCM frame | 1 ms | Internal deadline |
| `CH_NodeMap` | In | Variant A2B node list and channel map | Array | Event | Hash + UCM signature |
| `CH_A2BBus` | In / Out | `a2b_stream`, `a2b_chain_state`, `mic_pcm` [R15] | 50 Mbps TDMA | 48 kHz | 16-bit control CRC + link supervision |
| `CH_ChainFault` | Out | `a2b_break`, `crc_error` to `DUCK` and `DIAG` | Enum | Event | Internal protected wire |

**Scheduling and calibration.** 48 kHz hardware TDMA *(sourced from [R15] bus operation)*; < 50 µs transport at 48 kHz [R15]; node presence debounce 3 frames *(assumption)*; re-discovery < 500 ms *(illustrative)*; maximum 16 nodes and 30 m for AD2437 or 15 m between AD242x nodes [R15].

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| A2B daisy-chain cable break | Node presence loss | Isolate downstream; reroute chime upstream | `B2573`, `U0100` | `0x19` snapshot; `0x31` A2B loopback diagnostic |
| Control/status CRC error | 16-bit CRC [R15] | Ignore faulty control word; retain previous valid config | `B2573` | `0x22` A2B topology DID |
| Subordinate power loss / bus short | Bus current and voltage monitor | Shed branch eFuse; keep main node chime | `B1342`, `U2103` | `0x19` occurrence counter; `0x85` denied for chime faults |
