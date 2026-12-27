# SWC-IF-ANC-A2B

**Parent ECU:** `ECU-IF-ANC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-anc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-anc.md).

### 5.1 `SWC-IF-ANC-A2B` — A2B Sync & Reference Channel Supervisor

**Block architecture (Diagram D6).** Traces `REQ-IF-ANC-I01`, `REQ-IF-ANC-S03`.

```mermaid
flowchart LR
  BUS["A2B daisy chain from ECU-IF-MIC"] --> TRX["A2B transceiver 48 kHz main sync"]
  TRX --> SYNC["R_SyncLock 20.83 us superframe"]
  TRX --> CRC["R_CrcSupervise 16-bit SCF and SRF"]
  SYNC --> MAP["R_ChannelMap phase aligned mic slots"]
  CRC -- "clean" --> MAP
  CRC -- "fault" --> MUTE["Assert channel_fault to SAFETY"]
  MAP --> REF["SWC-IF-ANC-REF"]
  MUTE --> DEM["B22A1 and B2573"]
```

**Decision flowchart (Diagram D7).** Traces `REQ-IF-ANC-S03`, `REQ-IF-ANC-P02`.

```mermaid
flowchart TD
  SUP["Superframe 20.83 us illustrative"] --> SYNC{"48 kHz sync and 16-bit CRC ok"}
  SYNC -- "No" --> DEB{"Fault beyond debounce assumption"}
  DEB -- "No" --> RETRY["Retry and hold mute"]
  DEB -- "Yes" --> MUTE["Assert hard mute and latch B22A1"]
  SYNC -- "Yes" --> MAP{"Reference slot map authorised"}
  MAP -- "No" --> DENY["Reject map and log security event"]
  MAP -- "Yes" --> NOM["Forward phase-aligned PCM to REF"]
  MUTE --> SAFE["SWC-IF-ANC-SAFETY hard mute"]
  DENY --> DEM["gPTP event to ECU-SY-SOC"]
```

**Sequence diagram (Diagram D8).** A2B reference CRC failure and hard mute (traces `UC-IF-ANC-04`).

```mermaid
sequenceDiagram
  participant MIC as "ECU-IF-MIC"
  participant A2B as "SWC-IF-ANC-A2B"
  participant SAFE as "SWC-IF-ANC-SAFETY"
  participant AUD as "ECU-IF-AUD"
  participant DEM as "ECU-SY-DEM"
  MIC->>A2B: Upstream SRF with reference PCM and 16-bit CRC
  MIC--xA2B: SRF CRC error and mic open load
  A2B->>SAFE: Assert reference_channel_fault
  SAFE->>AUD: Hard mute anc_secondary within 10 ms illustrative
  AUD->>AUD: Keep media and safety chime lane active
  A2B->>DEM: Latch B22A1 with mic_mute_state snapshot
```

**State machine (Diagram D9).** Traces `REQ-IF-ANC-F03`, `REQ-IF-ANC-P02`.

```mermaid
stateDiagram-v2
  [*] --> ANC_A2B_INIT
  ANC_A2B_INIT --> SYNCED: 48 kHz lock and CRC clean
  SYNCED --> FAULT: SCF or SRF CRC failure
  FAULT --> SYNCED: Clean frames for debounce and re-calibration
  SYNCED --> SHED_MUTE: shed_level requests ANC mute
  FAULT --> SHED_MUTE: Supply shedding active
  SHED_MUTE --> ANC_A2B_INIT: Supply restored
```

**Inputs / outputs.** `CH_A2BPair` (in/out, 50 Mbps, 48 kHz, 16-bit SCF/SRF CRC [R1]), `CH_RefPcm` (out to `REF`), `CH_ChannelFault` (out to `SAFETY` and `DEM`), `CH_ChannelMap` (signed from `ECU-IF-AUD`). DTCs `B22A1`, `B2573`, `U0100` *(illustrative)*; `0x31` A2B loopback gated by `0x29`/`0x27`.
