# SWC-IF-VR-DISPATCH

**Parent ECU:** `ECU-IF-VR`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-vr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-vr.md).

### 5.3 `SWC-IF-VR-DISPATCH` — Intent Allowlist, Occupancy Gate and VSS/VISS Broker

**Block architecture (Diagram D7).** Traces `REQ-IF-VR-F04`, `REQ-IF-VR-S02`, `REQ-IF-VR-SEC02`, `REQ-IF-VR-I02`. `R_IntentAllow` restricts voice intents to the variant allowlist and rejects any actuation or charging-control target; `R_OccupancyGate` checks `cabin_occ`, `gaze_plausible`, `veh_speed` and ASIL-B tell-tale status before `R_VissPublish` forwards through `HPC-CENTRAL` and the AUTOSAR AP R24-11 VSS/VISS gateway [R5][R6].

```mermaid
flowchart LR
  ASR["SWC-IF-VR-ASR voice_intent"] --> IA["R_IntentAllow variant allowlist"]
  DMS["ECU-AD-DMS cabin_occ and gaze_plausible"] --> OG["R_OccupancyGate E2E verify"]
  CDC["ECU-IF-CDC veh_speed and tell-tale latch"] --> OG
  IA --> OG
  OG --> PUB["R_VissPublish authorised intent"]
  PUB --> HUB["HPC-CENTRAL firewall and IdsM"]
  HUB --> ICU["ECU-IF-ICU HMI shell"]
  OG --> DEM["ECU-SY-DEM B22A1 and U0100"]
```

**Decision flowchart with fail-safe branch (Diagram D8).** Traces `UC-IF-VR-04`, `REQ-IF-VR-S02`, ISO 15005 [R7].

```mermaid
flowchart TD
  INT["Candidate voice_intent"] --> ALLOW{"Intent in variant allowlist and no actuation target"}
  ALLOW -- "No" --> SAFE["R_OccupancyGate deny and log SOTIF event"]
  ALLOW -- "Yes" --> OCC{"cabin_occ gaze and E2E valid"}
  OCC -- "No" --> SAFE
  OCC -- "Yes" --> WARN{"ASIL-B tell-tale or warning active"}
  WARN -- "Yes" --> SUP["Suppress non-safety voice action"]
  WARN -- "No" --> MOT{"ISO 15005 motion suitability and glance OK"}
  MOT -- "No" --> SIMPLE["Restrict to simple dialogue or deny"]
  MOT -- "Yes" --> PUB["Publish via VSS VISS and HPC-CENTRAL"]
  SAFE --> DEM["Latch B22A1 with gPTP snapshot"]
  SUP --> PUB
  SIMPLE --> PUB
```

**Sequence diagram (Diagram D9).** Passenger speech, gaze-away and charging-command denial (traces `UC-IF-VR-04`, `UC-IF-VR-06`).

```mermaid
sequenceDiagram
  participant ASR as "SWC-IF-VR-ASR"
  participant DMS as "ECU-AD-DMS"
  participant DISP as "SWC-IF-VR-DISPATCH"
  participant HUB as "HPC-CENTRAL"
  participant ISO as "ECU-EN-ISO15118"
  participant DEM as "ECU-SY-DEM"
  DMS->>DISP: cabin_occ driver plus gaze_plausible false
  ASR->>DISP: voice_intent set_climate confidence 90 percent illustrative
  DISP->>DISP: R_OccupancyGate deny intent
  DISP->>DEM: Log inhibition event with snapshot
  ASR->>DISP: voice_intent start_charging read-only query
  DISP->>HUB: Forward status query only with no control authority
  HUB->>ISO: Read ISO 15118-20 session status via mTLS 1.3
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_AsrHyp` | In | `voice_intent`, `confidence`, `asr_mode` | Struct | Event | CRC + counter |
| `CH_DmsState` | In | `cabin_occ`, `gaze_plausible` | Enum, bool | 20 ms | E2E CRC/counter/deadline |
| `CH_VehState` | In | `veh_speed`, `power_mode`, `tell_tale_latch` | km/h, enum, bool | 20 ms | E2E from `ECU-IF-CDC` |
| `CH_VoicePermit` | Out | Authorised `voice_intent` via VSS/VISS | JSON over TLS | Event | Deny-by-default claims [R5] |

**Scheduling and calibration.** 20 ms cyclic / event *(illustrative)*, ≤ 3 ms WCET *(illustrative)*. Calibration: variant intent allowlist, motion lockout 5 km/h *(assumption)*, ISO 15005 dialogue priority [R7], NHTSA glance <= 2 s / <= 12 s [R17].

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| DMS occupancy E2E loss | CRC/counter/deadline | Deny all voice intents; retain touch/physical HMI | `U0100`, `B22A1` | `0x19` snapshot; `0x85` denied for inhibition events |
| Unauthorised actuation or charging intent | `R_IntentAllow` allowlist | Deny intent; report security/SOTIF event | `U2101` + security event | `0x22` DID `F195`; IdsM log |
| Spoofed `voice_intent` on backbone | MACsec + firewall allowlist | Drop and report IdsM event | `U2101` | `0x19` security-event read |
