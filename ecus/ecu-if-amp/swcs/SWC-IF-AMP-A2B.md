# SWC-IF-AMP-A2B

**Parent ECU:** `ECU-IF-AMP`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-amp.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-amp.md).

### 5.1 `SWC-IF-AMP-A2B` — A2B Subordinate Link & CRC Supervisor

**Block architecture (Diagram D6).** Traces `REQ-IF-AMP-I01`, `REQ-IF-AMP-S02`, `REQ-IF-AMP-F03`.

```mermaid
flowchart LR
  BUS["A2B daisy-chain differential pair"] --> TRX["AD242x subordinate transceiver"]
  TRX --> SYNC["R_SubnodeDisc 48 kHz lock"]
  TRX --> CRC["R_CrcCheck 16-bit SCF and SRF"]
  SYNC --> I2S["I2S TDM to SWC-IF-AMP-CH"]
  CRC -- "clean" --> I2S
  CRC -- "CRC or sync fault" --> MUTE["R_LinkFault mute affected channels"]
  MUTE --> CH["SWC-IF-AMP-CH chime lane retained"]
  MUTE --> DEM["B2573 and gPTP snapshot"]
```

**Decision flowchart (Diagram D7).** Traces `REQ-IF-AMP-S02`, `REQ-IF-AMP-SEC01`.

```mermaid
flowchart TD
  SUP["20.83 us superframe tick illustrative"] --> SYNC{"Frame sync and 16-bit CRC ok"}
  SYNC -- "No" --> DEB{"Fault persists beyond debounce assumption"}
  DEB -- "No" --> RETRY["Retry and hold last safe gain"]
  DEB -- "Yes" --> MUTE["Mute affected channels and latch B2573"]
  SYNC -- "Yes" --> NONCE{"Control map nonce and role ok"}
  NONCE -- "No" --> DENY["Reject reconfiguration and log security event"]
  NONCE -- "Yes" --> NOM["Nominal audio and telemetry"]
  MUTE --> CHIME["Retain upstream or local chime lane"]
  DENY --> DEM["Report to ECU-SY-SOC"]
```

**Sequence diagram (Diagram D8).** A2B daisy-chain break and chime reroute (traces `UC-IF-AMP-03`).

```mermaid
sequenceDiagram
  participant AUD as "ECU-IF-AUD A2B main"
  participant MIC as "ECU-IF-MIC"
  participant A2B as "SWC-IF-AMP-A2B"
  participant CH as "SWC-IF-AMP-CH"
  participant DEM as "ECU-SY-DEM"
  AUD->>MIC: Downstream SCF with 16-bit CRC
  MIC--xA2B: Cable break no SCF sync
  A2B->>CH: Mute affected channels within one superframe window illustrative
  A2B->>DEM: Latch B2573 with a2b_link_state snapshot
  AUD->>AUD: Reroute chime to retained subordinate
  Note over AUD,CH: "Safety chime audible despite segment break"
  MIC->>A2B: Link restored and CRC clean for debounce
  A2B->>AUD: Upstream SRF reports restored status
```

**State machine (Diagram D9).** Traces `REQ-IF-AMP-F03`, `REQ-IF-AMP-P03`.

```mermaid
stateDiagram-v2
  [*] --> A2B_INIT
  A2B_INIT --> SYNCED: 48 kHz lock and discovery ok
  SYNCED --> CRC_DEGRADED: SCF or SRF CRC error
  CRC_DEGRADED --> SYNCED: Clean frames for debounce
  CRC_DEGRADED --> SEGMENT_LOST: Sync loss persists
  SEGMENT_LOST --> SYNCED: Cable restored and main rediscovery ok
  SYNCED --> SHED_MUTE: Shed level requests media mute
  SEGMENT_LOST --> SHED_MUTE: Shed level requests media mute
  SHED_MUTE --> SYNCED: Supply restored
```

**Inputs / outputs.** `CH_A2BPair` (in/out, 50 Mbps, 48 kHz, 16-bit SCF/SRF CRC [R1]), `CH_I2STDM` (out to `CH`), `CH_LinkFault` (out to `DEM` and `AUD` via upstream SRF). DTCs `B2573`, `U0100`, `B1342` *(illustrative)*; `0x31` A2B loopback/BER routine gated by `0x29`/`0x27` and aborts in drive state *(assumption)*.
