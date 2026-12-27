# SWC-IF-AMP-CH

**Parent ECU:** `ECU-IF-AMP`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-amp.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-amp.md).

### 5.2 `SWC-IF-AMP-CH` — Class-D Channel & Chime Lane

**Block architecture (Diagram D10).** Traces `REQ-IF-AMP-F01`, `REQ-IF-AMP-P01`, `REQ-IF-AMP-S01`.

```mermaid
flowchart LR
  TDM["I2S TDM media and chime slots"] --> MIX["R_ChannelMix"]
  DUCK["duck_req from ECU-IF-AUD"] --> GR["R_GainRamp"]
  MIX --> GR
  GR --> LANE["R_ChimeLane separate gain and DAC"]
  GR --> MED["Class-D media channels"]
  LANE --> CHIMEOUT["Retained safety chime output"]
  SPK["R_SPKPROT trip flag"] --> GR
  THERM["R_ThermalModel gain cap"] --> GR
```

**Decision flowchart (Diagram D11).** Traces `REQ-IF-AMP-S01`, `REQ-IF-AMP-E03`.

```mermaid
flowchart TD
  BLK["1 ms audio block illustrative"] --> TRIP{"Speaker protection trip"}
  TRIP -- "Yes" --> MUTE_CH["Mute tripped channel and report B2573"]
  TRIP -- "No" --> DUCK{"duck_req or WARNING_OVERLAY"}
  DUCK -- "Yes" --> RAMP["Ramp media down and boost chime lane"]
  DUCK -- "No" --> CAP{"Thermal or supply gain cap active"}
  CAP -- "Yes" --> DERATE["Apply capped gain before shutdown"]
  CAP -- "No" --> NOM["Nominal channel output"]
  MUTE_CH --> SAFE["Chime lane never dependent on media channel"]
  RAMP --> SAFE
  DERATE --> SAFE
```

**Sequence diagram (Diagram D12).** Chime ducking under full-volume media (traces `UC-IF-AMP-02`).

```mermaid
sequenceDiagram
  participant AUD as "ECU-IF-AUD"
  participant CH as "SWC-IF-AMP-CH"
  participant THERM as "SWC-IF-AMP-THERM"
  participant OUT as "Cabin speakers and chime lane"
  AUD->>CH: A2B media slots plus duck_req
  THERM-->>CH: Gain cap nominal
  CH->>OUT: Ramp media down within 10 ms illustrative
  CH->>OUT: Assert chime on retained lane
  Note over CH,OUT: "Chime lane isolated from media gain ramp"
  AUD->>CH: Release duck_req after chime complete
  CH->>OUT: Ramp media back to previous gain
```

**State machine (Diagram D13).** Traces `REQ-IF-AMP-F01`, `REQ-IF-AMP-P02`.

```mermaid
stateDiagram-v2
  [*] --> CH_INIT
  CH_INIT --> NOMINAL: Signed channel map and sync ok
  NOMINAL --> DUCKED: duck_req or warning overlay
  DUCKED --> NOMINAL: Chime complete and duck released
  NOMINAL --> DERATED: Thermal or supply cap
  DERATED --> NOMINAL: Temperature and supply nominal
  NOMINAL --> CH_TRIP: Speaker fault or A2B CRC loss
  CH_TRIP --> NOMINAL: Fault cleared after 0x31 verification
  DERATED --> SHUTDOWN: Junction above limit illustrative
  SHUTDOWN --> CH_INIT: Supply cycle and chime lane self-test ok
```

**Inputs / outputs and failure handling.** `CH_AudioSlots` (I2S/TDM), `CH_DuckReq` (event/CAN FD E2E), `CH_GainCap` (from `THERM`), `CH_TripFlag` (from `SPKPROT`), `CH_ClassDOut` and `CH_ChimeOut`. Dual-inverted `gain_enable` / `gain_enable_inv` storage guards output activation; DTCs `B2573`, `B1342`, `U2103` *(illustrative)*; `0x85` denied for chime-lane and speaker-protection events.
