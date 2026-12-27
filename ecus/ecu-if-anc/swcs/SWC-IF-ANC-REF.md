# SWC-IF-ANC-REF

**Parent ECU:** `ECU-IF-ANC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-anc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-anc.md).

### 5.2 `SWC-IF-ANC-REF` — Reference Alignment & Order Tracking

**Block architecture (Diagram D10).** Traces `REQ-IF-ANC-F01`, `REQ-IF-ANC-S03`.

```mermaid
flowchart LR
  PCM["Phase-aligned mic PCM from A2B"] --> AL["R_RefAlign delay compensation"]
  ORD["E2E wheel_speed and engine_order"] --> OT["R_OrderTrack order synthesis"]
  AL --> PL["R_RefPlaus range rate and clipping check"]
  OT --> PL
  PL -- "valid" --> PHASE["SWC-IF-ANC-PHASE"]
  PL -- "invalid" --> MUTE["SWC-IF-ANC-SAFETY hard mute"]
```

**Decision flowchart (Diagram D11).** Traces `REQ-IF-ANC-S03`, `REQ-IF-ANC-P03`.

```mermaid
flowchart TD
  BLK["1 ms reference block illustrative"] --> E2E{"Gateway order and speed E2E ok"}
  E2E -- "No" --> MUTE["Hard mute and latch U0100"]
  E2E -- "Yes" --> MIC{"Mic PCM in range and not clipped"}
  MIC -- "No" --> MUTE
  MIC -- "Yes" --> SKEW{"Phase skew within calibrated window assumption"}
  SKEW -- "No" --> MUTE
  SKEW -- "Yes" --> NOM["Forward aligned references to PHASE"]
  MUTE --> DEM["Dem DFC and gPTP snapshot"]
```

**Sequence diagram (Diagram D12).** Reference alignment on speed ramp (traces `UC-IF-ANC-01`, `UC-IF-ANC-02`).

```mermaid
sequenceDiagram
  participant MIC as "ECU-IF-MIC"
  participant VCU as "ECU-PT-VCU"
  participant REF as "SWC-IF-ANC-REF"
  participant PHASE as "SWC-IF-ANC-PHASE"
  MIC->>REF: A2B 48 kHz reference PCM with deterministic latency
  VCU->>REF: E2E wheel_speed and engine_order
  REF->>REF: Compensate fixed bus delay and verify plausibility
  REF->>PHASE: Aligned reference vector
  Note over REF,PHASE: "Order reference tracks powertrain without phase drift"
```

**State machine (Diagram D13).** Traces `REQ-IF-ANC-F03`, `REQ-IF-ANC-S03`.

```mermaid
stateDiagram-v2
  [*] --> REF_INIT
  REF_INIT --> ALIGNED: Discovery sync and plausibility ok
  ALIGNED --> REF_INVALID: CRC order or clipping fault
  REF_INVALID --> ALIGNED: Two consecutive valid frames and Dem confirmed
  ALIGNED --> SHED_MUTE: Crank dip or supply shedding
  REF_INVALID --> SHED_MUTE: Supply shedding active
  SHED_MUTE --> REF_INIT: Supply restored
```

**Inputs / outputs.** `CH_RefPcm` (A2B), `CH_OrderSpeed` (E2E CAN FD / SOME/IP), `CH_AlignedRef` (out), `CH_RefFault` (out to `SAFETY`), `CH_DemEvent`. DTCs `B22A1`, `U0100`, `B1342` *(illustrative)*; physical units `km/h` for `wheel_speed` and `rpm` for `engine_order` *(assumption)*.
