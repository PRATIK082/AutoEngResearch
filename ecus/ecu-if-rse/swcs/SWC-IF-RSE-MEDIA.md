# SWC-IF-RSE-MEDIA

**Parent ECU:** `ECU-IF-RSE`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-rse.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-rse.md).

### 5.1 `SWC-IF-RSE-MEDIA` — Media Session, Decoder Supervision & Cast Ingress

**Block architecture (Diagram D6).** Traces `REQ-IF-RSE-F01`, `REQ-IF-RSE-F03`, `REQ-IF-RSE-P02`. Local media and authenticated cast sources enter a single session arbiter; decoder frame liveness and source certificates are checked before any buffer is released to `DISP` or `ZONE`. On certificate expiry or source loss the session tears down and `B1291` is reported without touching driver surfaces.

```mermaid
flowchart LR
  LOCAL["Local media store"] --> SA["R_MediaSession arbitration"]
  CAST["Authenticated cast source"] --> CI["R_CastIngress WPA3 and pin check"]
  CI -- "trusted" --> SA
  CI -- "untrusted" --> DENY["Deny and security event"]
  SA --> DEC["R_DecoderLive frame counter"]
  DEC --> BUF["Bounded media buffer"]
  BUF --> DISP["SWC-IF-RSE-DISP"]
  BUF --> ZONE["SWC-IF-RSE-ZONE"]
  DEC -- "stall or corrupt frame" --> TEAR["Session teardown and B1291"]
  DENY --> DEM["ECU-SY-DEM and ECU-SY-SOC"]
  TEAR --> DEM
```

**Decision flowchart (Diagram D7).** Traces `REQ-IF-RSE-S02`, `REQ-IF-RSE-SEC01`.

```mermaid
flowchart TD
  TICK["10 ms media supervision tick"] --> AUTH{"Cast certificate and WPA3 ok"}
  AUTH -- "No" --> BLOCK["Block source and log security event"]
  AUTH -- "Yes" --> STATE{"E2E vehicle state valid"}
  STATE -- "No" --> LOCK["Force playback lockout default"]
  STATE -- "Yes" --> WARN{"WARNING_OVERLAY or MRM_ACTIVE"}
  WARN -- "Yes" --> SUSP["Suspend media and release focus"]
  WARN -- "No" --> LIVE{"Decoder frame alive within 50 ms illustrative"}
  LIVE -- "Yes" --> NOM["Nominal rear playback"]
  LIVE -- "No" --> TEAR["Tear down session and latch B1291"]
  BLOCK --> DEM["Report Dem and keep driver surfaces intact"]
  LOCK --> DEM
  SUSP --> DEM
  TEAR --> DEM
```

**Sequence diagram (Diagram D8).** Safety announcement suspends rear media (traces `UC-IF-RSE-02`, `REQ-IF-RSE-F02`).

```mermaid
sequenceDiagram
  participant CDC as "ECU-IF-CDC"
  participant MFM as "ECU-IF-MFM"
  participant ZONE as "SWC-IF-RSE-ZONE"
  participant MEDIA as "SWC-IF-RSE-MEDIA"
  participant DISP as "SWC-IF-RSE-DISP"
  participant AUD as "ECU-IF-AUD"
  CDC->>ZONE: E2E valid mrm_state and veh_speed
  MFM->>ZONE: WARNING_OVERLAY priority grant denied
  ZONE->>MEDIA: Suspend media session within 10 ms illustrative
  ZONE->>DISP: Blank rear video and show neutral pattern
  ZONE->>AUD: Release rear audio focus and duck
  DISP-->>ZONE: Suspension acknowledged
  MEDIA-->>ZONE: Decoder paused and buffer flushed
  Note over ZONE,AUD: "Driver chime and tell-tales retain priority"
  CDC->>ZONE: MRM cleared and E2E state valid
  ZONE->>MEDIA: Resume only after focus re-grant
```

**State machine (Diagram D9).** Traces `REQ-IF-RSE-F02`, `REQ-IF-RSE-E03`.

```mermaid
stateDiagram-v2
  [*] --> RSE_INIT
  RSE_INIT --> IDLE: Guest boot and E2E state accepted
  IDLE --> PLAYING: Focus granted and source authenticated
  PLAYING --> WARNING_SUSPEND: WARNING_OVERLAY or motion lockout
  WARNING_SUSPEND --> IDLE: Warning cleared and focus re-granted
  PLAYING --> LINK_FALLBACK: GMSL2 or decoder liveness lost
  LINK_FALLBACK --> IDLE: Panel resync and Dem confirmed
  IDLE --> SHED_OFF: Crank dip or thermal shedding level 1
  PLAYING --> SHED_OFF: Shed order RSE first
  SHED_OFF --> IDLE: Supply restored and variant policy ok
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_VehState` | In | `veh_speed`, `gear_state`, `power_mode`, `shed_level` | km/h, enum, enum, enum | 10 ms *(illustrative)* | CRC-8 / 4-bit counter *(illustrative)* |
| `CH_CastOffer` | In | Authenticated cast session and capability | TLS 1.3 / WPA3 | Event | Certificate pin + role allowlist |
| `CH_WarnOverlay` | In | `WARNING_OVERLAY`, `MRM_ACTIVE`, `audio_focus_token` | Enumerated | Event | E2E protected from safety island |
| `CH_FocusReq` | Out | Rear-zone focus request and release | Enumerated | Event | MACsec + SOME/IP-SD allowlist |
| `CH_PanelCmd` | Out | Rear panel surface and neutral fallback | GMSL2 video + control | 16 ms *(illustrative)* | Link CRC + frame liveness |

**Scheduling and calibration.** `MEDIA` 16 ms / event *(illustrative)*, WCET <= 6 ms *(illustrative)* in QM guest; cast teardown <= 100 ms *(illustrative)*; motion-lockout threshold and rear-video regional permission remain *(assumption)* pending OEM policy and market sign-off.

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| Cast source untrusted or cert expired | Pin check / TLS handshake | Deny ingress; log security event | `U0100`, `B1342` | `0x19` snapshot; `0x29` auth for `0x2E` |
| Decoder stall or corrupt frame | Decoder frame-liveness counter | Tear down session; neutral rear pattern | `B1291` | `0x19` ageing counter; `0x31` display-liveness routine |
| Focus conflict with warning overlay | `WARNING_OVERLAY` latch | Suspend rear audio and video | `B2573`, `B1291` | `0x85` denied for containment events |
| Crank dip or thermal rise | `shed_level` / on-die sensor | First load shed; release GPU and codec budgets | `U2103`, `U2101` | `0x22` DID `F195`; `0x10` extended session |
