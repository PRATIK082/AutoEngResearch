# SWC-IF-RSE-ZONE

**Parent ECU:** `ECU-IF-RSE`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-rse.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-rse.md).

### 5.2 `SWC-IF-RSE-ZONE` — Rear Audio-Zone Arbitration & Motion Lockout

**Block architecture (Diagram D10).** Traces `REQ-IF-RSE-F02`, `REQ-IF-RSE-S01`, `REQ-IF-RSE-S03`.

```mermaid
flowchart LR
  STATE["E2E veh_speed gear_state power_mode"] --> EV["R_E2EVerify"]
  WARN["WARNING_OVERLAY and MRM_ACTIVE"] --> WL["R_MotionLock"]
  FOC["ECU-IF-MFM focus token"] --> FR["R_FocusReq"]
  EV --> WL
  WL -- "lockout active" --> SUSP["Suspend rear media and audio"]
  WL -- "nominal" --> FR
  FR --> AUD["ECU-IF-AUD rear zone duck"]
  SUSP --> AUD
  WL --> DEM["Dem DFC and SOTIF distraction log"]
```

**Decision flowchart (Diagram D11).** Traces `REQ-IF-RSE-P01`, `REQ-IF-RSE-S03`.

```mermaid
flowchart TD
  EVT["Focus request from rear zone"] --> E2E{"E2E CRC counter and deadline ok"}
  E2E -- "No" --> DENY["Deny focus and hold lockout default"]
  E2E -- "Yes" --> MRM{"MRM or warning overlay active"}
  MRM -- "Yes" --> SUSP["Deny focus and suspend within 10 ms illustrative"]
  MRM -- "No" --> SPD{"Speed above lockout threshold assumption"}
  SPD -- "Yes" --> VID["Inhibit driver-visible video"]
  SPD -- "No" --> TOK["Request token from MFM"]
  VID --> TOK
  DENY --> DEM["Report Dem and retain ASIL-B containment"]
  SUSP --> DEM
```

**Sequence diagram (Diagram D12).** Rear headphones and driver warning contention (traces `UC-IF-RSE-01`, `UC-IF-RSE-02`).

```mermaid
sequenceDiagram
  participant PASS as "Rear passenger"
  participant MEDIA as "SWC-IF-RSE-MEDIA"
  participant ZONE as "SWC-IF-RSE-ZONE"
  participant MFM as "ECU-IF-MFM"
  participant AUD as "ECU-IF-AUD"
  PASS->>MEDIA: Select movie and rear headphones
  MEDIA->>ZONE: Request rear_audio_zone
  ZONE->>MFM: Negotiate audio_focus_token
  MFM-->>ZONE: Token granted for rear zone
  ZONE->>AUD: Route rear stream over A2B daisy chain
  Note over ZONE,AUD: "Driver safety announcement arrives"
  MFM->>ZONE: Revoke token and assert duck_req
  ZONE->>AUD: Pause rear zone and release A2B slots
```

**State machine (Diagram D13).** Traces `REQ-IF-RSE-F02`, `REQ-IF-RSE-S02`.

```mermaid
stateDiagram-v2
  [*] --> ZONE_INIT
  ZONE_INIT --> E2E_WAIT: Await valid vehicle state
  E2E_WAIT --> REAR_ACTIVE: Token granted and no warning
  E2E_WAIT --> LOCKOUT: E2E fault or motion threshold exceeded
  REAR_ACTIVE --> LOCKOUT: Warning overlay or MRM active
  LOCKOUT --> E2E_WAIT: Two consecutive valid frames and Dem confirmed
  REAR_ACTIVE --> E2E_WAIT: Token released by passenger
```

**Inputs / outputs and failure handling.** `CH_VehState` (E2E 10 ms), `CH_FocusToken` (event), `CH_DuckReq` (out to `ECU-IF-AUD`), `CH_LockoutState` (out to `MEDIA` and `DISP`). On E2E loss the zone holds `LOCKOUT` and never grants focus; `0x85` cannot suppress a containment or safety DFC; `0x31` zone sweep aborts when drive state is active *(assumption)*. DTCs `B2573`, `B1291`, `U0100`, `B1342` *(illustrative)*.
