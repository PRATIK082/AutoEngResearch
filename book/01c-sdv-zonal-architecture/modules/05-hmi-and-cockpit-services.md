# MOD-05 — HMI and Cockpit Services

**Level:** SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Parent:** [module-application-catalogue.md](../module-application-catalogue.md) · [sdv-architecture-overview.md](../sdv-architecture-overview.md) · [ecu-master-catalogue.md](../ecu-master-catalogue.md)  
**Related:** [domains/05-infotainment-connectivity-hmi.md](../domains/05-infotainment-connectivity-hmi.md) · [protocol-and-stack-matrix.md](../protocol-and-stack-matrix.md) · [modules/04-adas-control-and-fail-operational.md](./04-adas-control-and-fail-operational.md)

---

## 1. Module charter and placement boundary

MOD-05 owns the **driver-visible warning surface**, **infotainment and navigation services**, **multi-modal interaction**, and the **HMI-to-zone comfort control proxy**. `HPC-COCKPIT` hosts a type-1 hypervisor with a safety-isolated cluster/HUD partition and a QM media partition; mandatory tell-tales never depend on the QM guest or on cloud connectivity. Regional comfort I/O terminates at the four ZCUs under **G2**, so a cockpit compute reset cannot freeze climate, seat or lighting actuation.

| Application | Name | Host / gate | Canonical ECU/vECU ID anchors |
|---|---|---|---|
| `APP-05-01` | Cluster, HUD and telltale rendering with safety-priority arbitration | `HPC-COCKPIT` + edge / **G3 + G1** | `HPC-COCKPIT`, `ECU-IF-CDC`, `ECU-IF-DISP`, `ECU-IF-IC`, `ECU-IF-HUD`, `ECU-SY-SAFE`, `ECU-NW-TSYNC`, `ECU-SY-EDR`, `ECU-BD-COL` |
| `APP-05-02` | Infotainment, navigation, media and rear-seat services | `HPC-COCKPIT` / **G3** | `HPC-COCKPIT`, `ECU-IF-ICU`, `ECU-IF-NAV`, `ECU-IF-AUD`, `ECU-IF-MFM`, `ECU-IF-RSE`, `ECU-IF-AMP`, `ECU-IF-ANC`, `ZCU-RR`, `HPC-CENTRAL` |
| `APP-05-03` | Voice, gesture and multi-modal driver interaction | `HPC-COCKPIT` / **G3** | `HPC-COCKPIT`, `ECU-IF-VR`, `ECU-IF-GEST`, `ECU-IF-MIC`, `ECU-IF-MFM`, `ECU-BD-COL`, `ECU-AD-DMS`, `ZCU-FL` |
| `APP-05-04` | Climate, seat and ambient-lighting user control proxy | `ZCU` / **G2** | `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `ECU-BD-HVAC`, `ECU-BD-CLIM-Z`, `ECU-BD-SEAT`, `ECU-BD-SCM-D`, `ECU-BD-SCM-P`, `ECU-BD-SCM-R`, `ECU-BD-AMB`, `ECU-EN-CTHERM`, `ECU-EN-EFUSE` |

Shared latency budgets *(illustrative)*: safety tell-tale onset <500 ms from E2E-valid request, ASIL-B warning path <20 ms within the safety partition, compositor frame period 33 ms at 30 fps, glass-to-command <50 ms, audio ducking <100 ms, comfort actuation 100–300 ms. Unless explicitly attributed to a cited standard, every numeric timing, voltage, temperature, confidence, attenuation and debounce figure in this page, including Mermaid labels, is *(illustrative)* or *(assumption)* and requires OEM HARA and display-module calibration.

---

## 2. APP-05-01 — Cluster, HUD and telltale rendering with safety-priority arbitration

**Placement:** `HPC-COCKPIT` + edge, gates **G3 + G1**. `ECU-IF-DISP` composes surfaces in the safety partition; `ECU-SY-SAFE` drives a hard-wired direct fail-safe tell-tale pattern to `ECU-IF-IC` and `ECU-IF-HUD` when the compositor, hypervisor or safety partition fails.

**Canonical anchors:** `HPC-COCKPIT`, `ECU-IF-CDC`, `ECU-IF-DISP`, `ECU-IF-IC`, `ECU-IF-HUD`, `ECU-SY-SAFE`, `ECU-NW-TSYNC`, `ECU-SY-EDR`, `ECU-BD-COL`, `HPC-ADAS`, `ECU-CH-SRS`.

### 2.1 Architecture diagram

```mermaid
flowchart TB
  subgraph SOURCES["Safety-relevant signal producers"]
    ADAS["HPC-ADAS takeover and MRM state"]
    CH["ECU-CH-SRS and ECU-CH-ESC faults"]
    PWR["ECU-EN-PWR and ECU-PT-BMS warnings"]
    TSYNC["ECU-NW-TSYNC gPTP time"]
  end
  subgraph SAFE_PART["HPC-COCKPIT ASIL-B safety partition"]
    GW["Unidirectional E2E signal gateway"]
    PRIO["ECU-IF-CDC warning priority arbiter"]
    COMP["ECU-IF-DISP surface compositor"]
    LIVE["Frame-liveness and black-screen detector"]
    E2E["CRC and rolling counter verifier"]
  end
  subgraph QM_PART["QM guest"]
    MEDIA["Media and navigation surfaces"]
  end
  subgraph PANELS["Direct panel and fallback path"]
    IC["ECU-IF-IC instrument cluster"]
    HUD["ECU-IF-HUD AR overlay"]
    WDG["ECU-SY-SAFE direct fail-safe pattern"]
    EDR["ECU-SY-EDR driver visible state log"]
  end
  ADAS --> GW
  CH --> GW
  PWR --> GW
  TSYNC --> GW
  GW --> E2E
  E2E --> PRIO
  PRIO --> COMP
  MEDIA -. "No direct bus to safety bus" .-> COMP
  COMP --> LIVE
  COMP --> IC
  COMP --> HUD
  LIVE -->|"Frame timeout"| WDG
  WDG --> IC
  WDG --> HUD
  PRIO --> EDR
  LIVE --> EDR
```

### 2.2 Decision flowchart with fail-safe branch

```mermaid
flowchart TD
  REQ["Receive tell-tale or AR overlay request"] --> E2E{"E2E CRC counter and deadline valid"}
  E2E -- "No" --> HOLD["Hold last safe tell-tale and report Dem DFC"]
  E2E -- "Yes" --> PRIO["Apply warning priority arbitration"]
  PRIO --> DUCK["Request audio ducking from ECU-IF-MFM"]
  DUCK --> PROM["ECU-IF-DISP promotes safety surface"]
  PROM --> ACK{"Render ack and frame-liveness within budget"}
  ACK -- "No" --> FALL["Fail-safe branch ECU-SY-SAFE direct panel pattern"]
  ACK -- "Yes" --> VIS["Render cluster tell-tale and HUD AR cue"]
  VIS --> LOG["Timestamp against gPTP and log to ECU-SY-EDR"]
  HOLD --> CHK{"Invalid frames persist for 3 cycles"}
  CHK -- "Yes" --> FALL
  CHK -- "No" --> VIS
  FALL --> LATCH["Latch DISPLAY_SAFE and suppress media"]
  LATCH --> REC{"Compositor liveness passes for 2 s"}
  REC -- "Yes" --> VIS
  REC -- "No" --> LATCH
```

### 2.3 Trigger, inhibit, fallback and diagnostic contract

| Aspect | Concrete engineering definition |
|---|---|
| Inputs and sources | E2E-protected `tell-tale_req`, `mrm_state` and `ar_overlay` from `HPC-ADAS`/`APP-04-02` and `ECU-CH-SRS`, `ECU-CH-ESC`, `ECU-PT-BMS`, `ECU-EN-PWR` via the unidirectional vehicle CAN FD/TSN gateway; `speed_kmh`, `gear_pos` and `soc_pct` from `ECU-PT-VCU` and `ECU-EN-PWR`; gPTP time from `ECU-NW-TSYNC`; chime request to `ECU-IF-MFM`; hard-wired direct-pattern enable from `ECU-SY-SAFE`. |
| Trigger conditions | E2E-valid `tell-tale_req` from `HPC-ADAS`, `ECU-CH-SRS`, `ECU-CH-ESC`, `ECU-PT-BMS`, `ECU-EN-PWR`; `ar_overlay` or `mrm_state` from `APP-04-02`; KL15 on and verified boot before any QM surface is visible. Priority order *(assumption)*: restraint and brake-warning > takeover and MRM > HV isolation and charging fault > powertrain derate > navigation guidance > entertainment ducking. |
| Inhibit conditions | QM guest is forbidden to write tell-tale state or cancel warnings; non-safety popups suppressed while `ecall_active` or `mrm_state` is active; `OTA_STAGED` rejected if any safety tell-tale is latched; AR overlay inhibited when HUD optical temperature above 85 degC *(illustrative)* or gPTP offset above 1 ms *(illustrative)*. |
| Fallback / degradation | Black-screen or frozen-frame detector trip (<2 frames updated over 100 ms *(illustrative)*) → `ECU-SY-SAFE` asserts direct panel fail-safe pattern and inhibits media; E2E CRC or counter failure for 3 consecutive cycles *(illustrative)* → hold last safe state then direct pattern; cluster panel faults are cross-checked against HUD so one stuck pixel cannot silently remove a mandatory tell-tale. |
| Outputs and signals | `tell-tale_req`, `tell-tale_id`, `ar_overlay`, `mrm_state`, `speed_kmh`, `gear_pos`, `soc_pct`, `ttc_advisory`, `render_ack`, `frame_liveness`, `direct_pattern_enable`, `audio_duck_req`. Warning state is E2E-protected with CRC-8 and 4-bit rolling counter *(illustrative)*. |
| Protocols and stacks | Unidirectional gateway from vehicle CAN FD and TSN backbone into the ASIL-B partition with AUTOSAR E2E Profile 5 or 11; DDS over `HPC-ADAS` to `ECU-IF-CDC`; SOME/IP for non-safety status to QM guest; GMSL2 or FPD-Link III serial video to panels with link CRC and frame-liveness; hard-wired direct fail-safe lines from `ECU-SY-SAFE`; DoIP/UDS via `ECU-NW-DIAG`. |
| DTC / UDS behaviour | `B1501` *(illustrative)* compositor black-screen or frozen frame; `B1502` *(illustrative)* safety-surface render ack timeout; `B1503` *(illustrative)* invalid E2E CRC or counter on `tell-tale_req`; `B1504` *(illustrative)* HUD optical over-temperature; `U0141` *(illustrative)* lost ADAS status message. UDS `0x19` freeze-frame records `tell-tale_id`, `speed_kmh`, `gPTP_offset` and partition health; `0x22` reads display-hours and panel-liveness counters; `0x31` runs the direct-pattern self-test; `0x85` is blocked for safety tell-tales. |

### 2.4 Interaction sequence

```mermaid
sequenceDiagram
  participant ADAS as HPC-ADAS
  participant CDC as ECU-IF-CDC
  participant COMP as ECU-IF-DISP
  participant AUD as ECU-IF-MFM and ECU-IF-AUD
  participant PAN as ECU-IF-IC and ECU-IF-HUD
  participant SAFE as ECU-SY-SAFE
  participant EDR as ECU-SY-EDR
  ADAS->>CDC: mrm_state and ar_overlay with E2E counter
  CDC->>CDC: Verify CRC deadline and priority
  CDC->>AUD: Request audio ducking and takeover chime
  CDC->>COMP: Promote safety surface at high priority
  COMP->>PAN: Render cluster tell-tale and HUD cue
  PAN-->>COMP: Render ack within 500 ms
  alt Render ack or frame liveness fails
    COMP->>SAFE: Report compositor stall
    SAFE->>PAN: Assert direct fail-safe tell-tale pattern
  else Render healthy
    COMP->>EDR: Timestamp driver-visible warning state
  end
  AUD->>AUD: Duck media and play chime on safety channel
```

### 2.5 Mode state machine

```mermaid
stateDiagram-v2
  [*] --> OFF
  OFF --> BOOT_PARTITION: KL30 wake and verified safety boot
  BOOT_PARTITION --> ACTIVE: Safety partition ready before QM surfaces
  ACTIVE --> WARNING_OVERLAY: E2E-valid safety tell-tale
  WARNING_OVERLAY --> ACTIVE: Warning cleared and acknowledged
  ACTIVE --> AUDIO_DEGRADED: A2B ring break or panel dimming fault
  AUDIO_DEGRADED --> ACTIVE: Ring recovered
  ACTIVE --> DISPLAY_SAFE: Black screen or frozen frame detected
  WARNING_OVERLAY --> DISPLAY_SAFE: Render ack timeout
  DISPLAY_SAFE --> BOOT_PARTITION: Compositor restart and liveness pass
  ACTIVE --> OTA_STAGED: Ignition off and no latched warning
  OTA_STAGED --> BOOT_PARTITION: A/B switch and rollback check
  ACTIVE --> PARK: IG_OFF with stay-alive heartbeat
  PARK --> OFF: Quiescent timer or low 12 V
```

---

## 3. APP-05-02 — Infotainment, navigation, media and rear-seat services

**Placement:** `HPC-COCKPIT`, gate **G3**; audio amplifier `ECU-IF-AMP` remains at `ZCU-RR` under **G2** so A2B ring and speaker thermal protection are locally supervised.

**Canonical anchors:** `HPC-COCKPIT`, `ECU-IF-ICU`, `ECU-IF-NAV`, `ECU-IF-AUD`, `ECU-IF-MFM`, `ECU-IF-RSE`, `ECU-IF-AMP`, `ECU-IF-ANC`, `ZCU-RR`, `HPC-CENTRAL`, `ECU-EN-EFUSE`, `ECU-EN-PWR`.

### 3.1 Architecture diagram

```mermaid
flowchart TB
  subgraph QM_GUEST["HPC-COCKPIT QM guest"]
    ICU["ECU-IF-ICU head unit"]
    NAV["ECU-IF-NAV route and offline map store"]
    MFM["ECU-IF-MFM audio focus and media flow"]
    AUD["ECU-IF-AUD DSP and ANC reference"]
    RSE["ECU-IF-RSE rear displays"]
    GAR["Hypervisor isolation and guest watchdog"]
  end
  subgraph BACKEND["External and central services"]
    TEL["HPC-CENTRAL connectivity via APP-06-01"]
    OTA["ECU-SY-UCM staged update"]
    PWR["ECU-EN-PWR energy budget"]
  end
  subgraph RIM["ZCU-RR audio rim"]
    AMP["ECU-IF-AMP class-D and thermal foldback"]
    SPK["Speakers and A2B ring"]
  end
  SAFE["ECU-IF-CDC ducking request"]
  ICU --> NAV
  ICU --> MFM
  TEL --> NAV
  OTA --> GAR
  PWR --> GAR
  SAFE --> MFM
  MFM --> AUD
  AUD --> AMP
  AMP --> SPK
  MFM --> RSE
  GAR --> MFM
```

### 3.2 Decision flowchart with fail-safe branch

```mermaid
flowchart TD
  EVT["New media navigation or rear-seat request"] --> SAF{"Safety warning or eCall active"}
  SAF -- "Yes" --> DUCK["Force audio ducking and mute non-safety streams"]
  SAF -- "No" --> FOC{"Audio focus token from ECU-IF-MFM"}
  FOC -- "Denied" --> DEFER["Defer announcement and log focus conflict"]
  FOC -- "Granted" --> ROUTE["Route PCM and metadata to A2B sink"]
  ROUTE --> RING{"A2B ring CRC and amp thermal OK"}
  RING -- "No" --> AMPF["Fail-safe branch mute amp and retain cluster chimes"]
  RING -- "Yes" --> PLAY["Play audio and render RSE"]
  NAVREQ["Route calculation requested"] --> CELL{"Authenticated backend map tile available"}
  CELL -- "No" --> OFFL["Fall back to offline map store with stale-tile advisory"]
  CELL -- "Yes" --> ONL["Use online traffic and routing"]
  PWRCHK["Energy or thermal load shed active"] --> SHED{"RSE and premium amp in shed list"}
  SHED -- "Yes" --> LIMIT["Suspend RSE and limit amp output to 20 W"]
  SHED -- "No" --> PLAY
  DUCK --> PLAY
  OFFL --> PLAY
  ONL --> PLAY
  AMPF --> RETRY{"Ring recovered and amp below 85 degC"}
  RETRY -- "Yes" --> PLAY
  RETRY -- "No" --> AMPF
```

### 3.3 Trigger, inhibit, fallback and diagnostic contract

| Aspect | Concrete engineering definition |
|---|---|
| Inputs and sources | `audio_duck_req` and `tell-tale_id` from `ECU-IF-CDC` safety partition; user touch/rotary/voice requests from `HPC-COCKPIT` input stack and `APP-05-03`; map-tile and media-token responses from `HPC-CENTRAL`/`APP-06-01`; energy and load-shed order `shed_level` from `ECU-EN-PWR`; A2B ring CRC and amplifier thermal status from `ECU-IF-AMP` at `ZCU-RR`; staged A/B content from `ECU-SY-UCM`. |
| Trigger conditions | KL15 on and QM guest boot complete; user touch, rotary or voice media request; navigation destination or route recalculation; rear-seat display power-on; `audio_duck_req` from `APP-05-01`; backend map-tile response over `APP-06-01`. |
| Inhibit conditions | Safety tell-tale or eCall active suppresses non-safety audio streams and popups; A2B ring CRC error; `ECU-IF-AMP` junction above 85 degC *(illustrative)* triggers thermal foldback; `ECU-EN-PWR` load shed suspends RSE and premium amplifier while retaining chime channel; `OTA_STAGED` or QM guest crash blocks media playback until verification. |
| Fallback / degradation | Cellular or backend loss → offline map store with `map_stale` advisory and local route computation; A2B ring break → mute `ECU-IF-AMP`, retain safety chimes on direct cluster path; QM guest restart → restore last verified audio focus and volume; 12V low (<12.0 V *(illustrative)*) → disable RSE and ANC first, then dim centre display. |
| Outputs and signals | `audio_focus_token`, `duck_attenuation_db` 12 dB *(illustrative)*, `a2b_ring_status`, `amp_power_limit_w`, `route_id`, `map_tile_version`, `map_stale_flag`, `rse_active`, `guest_liveness`. A2B audio buffer 10 ms *(illustrative)*; glass-to-command <50 ms *(illustrative)*. |
| Protocols and stacks | AUTOSAR AP in QM guest with SOME/IP + SOME/IP-SD for service discovery; TLS 1.3 for online map and media token exchange via `HPC-CENTRAL`; A2B TDMA for `ECU-IF-AUD` ↔ `ECU-IF-MIC` ↔ `ECU-IF-AMP`; MACsec on backbone VLAN; GMSL2 or HDMI for RSE panels; UDS `0x22` and `0x19` over DoIP. |
| DTC / UDS behaviour | `B1511` *(illustrative)* A2B ring break or slot CRC error; `B1512` *(illustrative)* amplifier thermal foldback or overcurrent; `B1513` *(illustrative)* offline map store CRC invalid; `B1514` *(illustrative)* QM guest watchdog reset; `B1515` *(illustrative)* focus token conflict. UDS `0x19` stores active focus token, amp temperature and guest reset reason; `0x31` executes A2B loopback and speaker-protection test; `0x34`–`0x37` stages signed map and media A/B content. |

### 3.4 Interaction sequence

```mermaid
sequenceDiagram
  participant USR as Driver
  participant CDC as ECU-IF-CDC safety
  participant MFM as ECU-IF-MFM
  participant NAV as ECU-IF-NAV
  participant TEL as HPC-CENTRAL connectivity
  participant AMP as ZCU-RR and ECU-IF-AMP
  USR->>NAV: Request route guidance
  TEL-->>NAV: Map tile response unavailable
  NAV->>MFM: Request offline route with stale-tile flag
  MFM->>CDC: Query active safety warning
  CDC-->>MFM: Takeover warning asserted
  MFM->>AMP: Duck media 12 dB and play safety chime
  NAV->>USR: Render offline guidance and stale advisory
  alt A2B ring break or amp overtemp
    AMP->>MFM: Ring fault and thermal foldback
    MFM->>MFM: Mute premium amp and retain cluster chime
  else Healthy
    AMP-->>MFM: Ring CRC OK and thermal headroom
  end
```

### 3.5 Mode state table

| Mode | Entry condition | Active services | Exit / fallback |
|---|---|---|---|
| `QM_OFF` | KL30 absent or guest halted | None | IG_ON + verified boot |
| `ACTIVE_MEDIA` | Focus granted, ring healthy, no warning | IVI, navigation, media, RSE, ANC | Ducking or load shed or fault |
| `WARNING_DUCKED` | `audio_duck_req` or eCall active | Chime on safety channel, media attenuated | Warning cleared for 2 s *(assumption)* |
| `OFFLINE_NAV` | Backend map tile unavailable | Offline route and stale-tile advisory | Authenticated tile sync |
| `AUDIO_DEGRADED` | A2B ring fault or amp thermal foldback | Mute amp, cluster chimes retained | Ring CRC OK and amp below 85 degC |
| `LOAD_SHED` | Energy or thermal arbitration | RSE and ANC suspended, display dimmed | Battery and thermal headroom restored |
| `GUEST_RESTART` | Guest watchdog or OTA A/B switch | Replay last verified focus and volume | Guest liveness OK or golden image rollback |

---

## 4. APP-05-03 — Voice, gesture and multi-modal driver interaction

**Placement:** `HPC-COCKPIT`, gate **G3**; microphone front-end `ECU-IF-MIC` and steering-wheel controls `ECU-BD-COL` sit on `ZCU-FL` under **G2**.

**Canonical anchors:** `HPC-COCKPIT`, `ECU-IF-VR`, `ECU-IF-GEST`, `ECU-IF-MIC`, `ECU-IF-MFM`, `ECU-BD-COL`, `ECU-AD-DMS`, `ZCU-FL`, `HPC-CENTRAL`, `ECU-SY-SEC`.

### 4.1 Architecture diagram

```mermaid
flowchart TB
  subgraph RIM["ZCU-FL cabin I/O"]
    MIC["ECU-IF-MIC A2B mic array and mute interlock"]
    COL["ECU-BD-COL steering wheel switches"]
    GEST["ECU-IF-GEST ToF gesture sensor"]
  end
  subgraph HPC["HPC-COCKPIT QM interaction"]
    BEAM["Beamforming and echo cancellation"]
    WAKE["Wake-word and push-to-talk detector"]
    ASR["ECU-IF-VR local ASR and cloud fallback"]
    INT["Multi-modal intent arbiter"]
    PRIV["Privacy state and recording indicator"]
    FOC["ECU-IF-MFM focus and confirmation"]
  end
  subgraph VEH["Vehicle command boundary"]
    SEC["ECU-NW-FW allowlist and SecOC filter"]
    ZCU["ZCU-FL and ZCU-FR comfort proxy"]
    HMI["ECU-IF-DISP visual confirmation"]
    DMS["ECU-AD-DMS driver attention state"]
  end
  MIC --> BEAM
  COL --> INT
  GEST --> INT
  BEAM --> WAKE
  WAKE --> ASR
  ASR --> INT
  INT --> FOC
  PRIV --> BEAM
  DMS --> INT
  FOC --> HMI
  FOC --> SEC
  SEC --> ZCU
```

### 4.2 Decision flowchart with fail-safe branch

```mermaid
flowchart TD
  IN["Wake word PTT press or gesture detected"] --> MUTE{"Hardware microphone mute interlock open"}
  MUTE -- "No" --> DENY["Reject voice input and show muted indicator"]
  MUTE -- "Yes" --> WARN{"Safety warning or eCall active"}
  WARN -- "Yes" --> SUPP["Suppress non-safety voice tasks and keep physical controls"]
  WARN -- "No" --> DIST{"Speed above 5 km/h and task complexity high"}
  DIST -- "Yes" --> SIMP["Allow only short list tasks and require glanceable confirmation"]
  DIST -- "No" --> FULL["Allow full intent set"]
  SIMP --> ASR{"Local ASR confidence above 0.8 within 300 ms"}
  FULL --> ASR
  ASR -- "No" --> CLOUD{"Authenticated cloud ASR available within 1 s"}
  CLOUD -- "No" --> FB["Fail-safe branch prompt physical switch fallback"]
  CLOUD -- "Yes" --> INT["Parse intent and request audio focus"]
  ASR -- "Yes" --> INT
  INT --> ALLOW{"Intent in firewall allowlist and driver authenticated"}
  ALLOW -- "No" --> REJECT["Reject command and log security event"]
  ALLOW -- "Yes" --> EXEC["Execute via ZCU proxy and confirm on HMI"]
  FB --> COL["ECU-BD-COL steering wheel control remains active"]
  SUPP --> COL
```

### 4.3 Trigger, inhibit, fallback and diagnostic contract

| Aspect | Concrete engineering definition |
|---|---|
| Inputs and sources | Beamformed microphone audio and hardware mute state from `ECU-IF-MIC` over A2B; push-to-talk and steering-wheel switch events from `ECU-BD-COL` via `ZCU-FL` LIN/CAN FD; ToF gesture frames from `ECU-IF-GEST`; driver attention state from `ECU-AD-DMS`; `audio_focus_token` from `ECU-IF-MFM`; authenticated cloud ASR transcript via `HPC-CENTRAL` tunnel; allowlist and SecOC policy from `ECU-NW-FW`. |
| Trigger conditions | Wake-word detection from `ECU-IF-MIC` beamformed stream, steering-wheel push-to-talk on LIN from `ECU-BD-COL`, or ToF gesture event from `ECU-IF-GEST`; driver attention state from `ECU-AD-DMS`; `audio_focus_token` granted by `ECU-IF-MFM`. |
| Inhibit conditions | Hardware microphone mute interlock closed; safety warning or eCall active; Distraction policy above 5 km/h *(assumption)* blocks multi-step or video tasks; command outside `ECU-NW-FW` allowlist; unauthenticated driver profile; QM guest crash or OTA staged; cloud ASR disabled in privacy mode. |
| Fallback / degradation | Cloud ASR timeout >1 s *(assumption)* → local grammar for climate, navigation and media only; local ASR confidence below 0.8 *(illustrative)* → repeat prompt and offer physical `ECU-BD-COL` controls; gesture sensor occluded → voice and touch remain; any safety takeover overrides voice immediately. |
| Outputs and signals | `mic_mute_state`, `wake_word_score`, `asr_confidence`, `asr_latency_ms`, `intent_id`, `gesture_id`, `audio_focus_token`, `distraction_level`, `recording_indicator`. Local ASR <300 ms *(illustrative)*, cloud ASR <1 s *(assumption)*. |
| Protocols and stacks | A2B TDMA from `ECU-IF-MIC` to `ECU-IF-AUD`; LIN 2.2A from `ECU-BD-COL` to `ZCU-FL`, CAN FD E2E Profile 1 to `HPC-COCKPIT`; SOME/IP for service state; TLS 1.3 for cloud ASR with audio anonymisation flag; MACsec on backbone; SecOC on command path into `ZCU-FL`; UDS `0x22` reads mute state. |
| DTC / UDS behaviour | `B1521` *(illustrative)* microphone channel open or short; `B1522` *(illustrative)* local ASR engine timeout; `B1523` *(illustrative)* gesture sensor blocked or IR overcurrent; `B1524` *(illustrative)* microphone mute interlock active; `B1525` *(illustrative)* denied command outside allowlist. UDS `0x19` stores mute state, mic bitmask and last rejected intent class without storing raw audio; `0x31` tests the hardware mute interlock. |

### 4.4 Interaction sequence

```mermaid
sequenceDiagram
  participant DRV as Driver
  participant COL as ECU-BD-COL and ZCU-FL
  participant MIC as ECU-IF-MIC
  participant VR as ECU-IF-VR
  participant CLD as HPC-CENTRAL cloud tunnel
  participant SEC as ECU-NW-FW
  participant ZCU as ZCU-FL and ZCU-FR
  DRV->>COL: Press push-to-talk or speak wake word
  COL->>VR: PTT event over CAN FD E2E
  MIC->>VR: Beamformed audio and mute state over A2B
  alt Local ASR confidence above 0.8
    VR->>SEC: Intent set temperature with focus token
  else Local ASR below threshold
    VR->>CLD: Authenticated cloud ASR request
    CLD-->>VR: Transcript or timeout
    alt Cloud timeout
      VR->>DRV: Prompt to use steering wheel switches
      COL->>ZCU: Physical switch command direct path
    else Transcript returned
      VR->>SEC: Validated intent
    end
  end
  SEC->>ZCU: Allowlisted comfort command with SecOC MAC
  ZCU-->>DRV: Climate or seat action and HMI confirmation
```

### 4.5 Mode state table

| Mode | Entry condition | Allowed interaction | Exit / fail-safe |
|---|---|---|---|
| `IDLE` | Wake-word listening, mute open | Wake-word or PTT or gesture | Trigger event or hardware mute |
| `LISTENING` | Wake word or PTT accepted | Audio capture with visible recording indicator | ASR result or 3 s timeout *(assumption)* |
| `LOCAL_RECOGNITION` | On-device ASR running | Short and medium command grammar | Confidence >=0.8 → `CONFIRM`; else `CLOUD_FALLBACK` |
| `CLOUD_FALLBACK` | Local ASR failed or complex intent | Authenticated cloud ASR with privacy flag | Transcript → `CONFIRM`; timeout → `PHYSICAL_FALLBACK` |
| `CONFIRM` | Intent parsed and allowlisted | Visual or spoken confirmation | Focus grant → `EXECUTE`; deny → `IDLE` |
| `EXECUTE` | SecOC command dispatched | ZCU actuation and HMI feedback | Completion or safety warning interrupt |
| `SUPPRESSED` | Safety warning or eCall active | No non-safety voice tasks | Warning cleared and driver re-acknowledged |
| `PHYSICAL_FALLBACK` | ASR unavailable or muted | Steering wheel switches and touch only | ASR recovered and mute open |

---

## 5. APP-05-04 — Climate, seat and ambient-lighting user control proxy

**Placement:** `ZCU` / **G2**. `ZCU-FL` hosts the user-command proxy and cabin-climate coordination; `ZCU-FR`, `ZCU-RL`, `ZCU-RR` execute regional seat, door and ambient loads on local CAN FD and LIN 2.2A buses.

**Canonical anchors:** `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `ECU-BD-HVAC`, `ECU-BD-CLIM-Z`, `ECU-BD-SEAT`, `ECU-BD-SCM-D`, `ECU-BD-SCM-P`, `ECU-BD-SCM-R`, `ECU-BD-AMB`, `ECU-BD-IL`, `ECU-BD-SRF`, `ECU-BD-SUNSH`, `ECU-EN-CTHERM`, `ECU-EN-TSUP`, `ECU-EN-EFUSE`, `ECU-IF-DKEY`, `ECU-CH-SRS`, `HPC-COCKPIT`.

### 5.1 Architecture diagram

```mermaid
flowchart TB
  subgraph UI["Cockpit and key sources"]
    HMI["HPC-COCKPIT SOME/IP comfort requests"]
    VOICE["APP-05-03 voice intent via ECU-NW-FW"]
    KEY["ECU-IF-DKEY driver profile"]
    PHYS["Physical switches on LIN"]
  end
  subgraph PROXY["ZCU-FL comfort proxy ASIL-B QM mix"]
    AUTH["Role and freshness gate"]
    PROFILE["Seat and climate memory association"]
    ARB["Comfort and energy arbitration"]
    EFUSE["ECU-EN-EFUSE per-load monitor"]
  end
  subgraph ZONAL["Regional ZCU CAN FD and LIN execution"]
    CLIM["ECU-BD-HVAC and ECU-BD-CLIM-Z"]
    SEATD["ZCU-FL ECU-BD-SCM-D"]
    SEATP["ZCU-FR ECU-BD-SCM-P"]
    SEATR["ZCU-RL and ZCU-RR ECU-BD-SCM-R"]
    AMB["ECU-BD-AMB and ECU-BD-IL"]
    SUN["ECU-BD-SRF and ECU-BD-SUNSH"]
  end
  subgraph ENERGY["Energy and safety supervision"]
    TSUP["ECU-EN-TSUP heat-pump arbitration"]
    CTHERM["ECU-EN-CTHERM PTC and cabin loop"]
    PWR["ECU-EN-PWR load shed"]
    SRS["ECU-CH-SRS crash signal"]
  end
  HMI --> AUTH
  VOICE --> AUTH
  KEY --> PROFILE
  PHYS --> ARB
  AUTH --> PROFILE
  PROFILE --> ARB
  TSUP --> ARB
  PWR --> ARB
  SRS --> ARB
  ARB --> EFUSE
  EFUSE --> CLIM
  EFUSE --> SEATD
  EFUSE --> SEATP
  EFUSE --> SEATR
  EFUSE --> AMB
  EFUSE --> SUN
  ARB --> CTHERM
```

### 5.2 Decision flowchart with fail-safe branch

```mermaid
flowchart TD
  REQ["Comfort request seat climate or ambient"] --> AUTH{"Authenticated and fresh and not OTA locked"}
  AUTH -- "No" --> REJ["Reject and log security or state event"]
  AUTH -- "Yes" --> CRASH{"Crash signal from ECU-CH-SRS"}
  CRASH -- "Yes" --> STOP["Fail-safe branch freeze seat motion and cut PTC"]
  CRASH -- "No" --> BUD{"ECU-EN-TSUP thermal and 12V budget available"}
  BUD -- "No" --> SHED["Defer non-essential loads and retain defrost"]
  BUD -- "Yes" --> EF{"eFuse current and temperature within limit"}
  EF -- "No" --> TRIP["Isolate load and report Dem DFC"]
  EF -- "Yes" --> CMD["Encode CAN FD or LIN command with timeout"]
  CMD --> ACK{"Actuator position and stall feedback OK"}
  ACK -- "No" --> STALL["Stop motor and enter local degraded hold"]
  ACK -- "Yes" --> DONE["Commit state and echo to HMI"]
  SHED --> RETRY{"Budget restored within 5 s"}
  RETRY -- "Yes" --> CMD
  RETRY -- "No" --> HOLD["Maintain safe cabin minimum and inform driver"]
  STOP --> HOLD
  TRIP --> HOLD
  STALL --> HOLD
```

### 5.3 Trigger, inhibit, fallback and diagnostic contract

| Aspect | Concrete engineering definition |
|---|---|
| Inputs and sources | SOME/IP `ComfortProxy` requests from `HPC-COCKPIT` and allowlisted SecOC intents from `APP-05-03` via `ECU-NW-FW`; physical LIN switch state from `ECU-BD-COL`; driver profile and authentication status from `ECU-IF-DKEY`; thermal and 12V budget from `ECU-EN-TSUP`, `ECU-EN-CTHERM` and `ECU-EN-PWR`; eFuse current/temperature from `ECU-EN-EFUSE`; crash deployment from `ECU-CH-SRS`; regional actuator position and stall feedback from `ECU-BD-HVAC`, `ECU-BD-SEAT`, `ECU-BD-SCM-D/P/R`, `ECU-BD-AMB` and `ECU-BD-SUNSH`. |
| Trigger conditions | HMI touch or `APP-05-03` voice intent via SOME/IP service `ComfortProxy`; `ECU-IF-DKEY` unlock triggers seat and mirror memory recall; `ECU-EN-TSUP` requests cabin preconditioning; ambient lighting follows night/day and drive-mode state; physical LIN switches always accepted locally at `ZCU-FL`. |
| Inhibit conditions | `ECU-CH-SRS` crash deployment freezes all seat and sunroof motors and cuts PTC heater; eFuse overcurrent or thermal trip; `ECU-EN-PWR` low-12V load shed above 85 percent *(assumption)* current budget; OTA programming of that ZCU; security quarantine; HVAC flap end-stop plausibility fault; child-lock or window-anti-pinch violation. |
| Fallback / degradation | `HPC-COCKPIT` unavailable → physical switches and local `ZCU-FL` climate closed loop continue; `ZCU-FR` offline → passenger seat recall held at last safe position; `ZCU-RL` eFuse trip → rear seat and ambient loads shed while front climate and defrost retained; LIN slave no-response → 3 retries then DTC and local limp position. |
| Outputs and signals | `cabin_target_temp_c`, `zone_mode`, `seat_pos_x_y_z`, `seat_memory_id`, `ambient_rgb_level`, `ptc_power_limit_w`, `efuse_load_state`, `flap_position_pct`, `comfort_latency_ms` 100–300 ms *(illustrative)*. |
| Protocols and stacks | SOME/IP + SOME/IP-SD from `HPC-COCKPIT` to `ZCU-FL` proxy over 1000BASE-T1 TSN; CAN FD ISO 11898-1 with E2E Profile 1 and SecOC on zone trunk; LIN 2.2A ISO 17987 scheduled frames to seat, HVAC flap, ambient and sunroof nodes; DoIP/UDS routed by `ECU-NW-DIAG` and `ECU-SY-DCM`; MACsec on backbone. |
| DTC / UDS behaviour | `B1531` *(illustrative)* LIN slave no-response 3 frames; `B1532` *(illustrative)* seat motor stall or overcurrent; `B1533` *(illustrative)* eFuse trip or thermal foldback; `B1534` *(illustrative)* HVAC flap position plausibility; `B1535` *(illustrative)* crash-inhibit latch active. UDS `0x19` captures eFuse current, seat position, LIN bitmask and cabin target; `0x2E` + `0x29` protects seat-memory and climate-calibration writes; `0x31` runs flap and motor stall self-test. |

### 5.4 Interaction sequence

```mermaid
sequenceDiagram
  participant KEY as ECU-IF-DKEY
  participant HMI as HPC-COCKPIT
  participant ZFL as ZCU-FL proxy
  participant PWR as ECU-EN-PWR and ECU-EN-TSUP
  participant EF as ECU-EN-EFUSE
  participant SEAT as ZCU-FL and ZCU-FR seat nodes
  KEY->>ZFL: Authenticated unlock and driver profile ID
  HMI->>ZFL: SOME/IP seat memory recall and cabin 22 degC
  ZFL->>PWR: Query thermal and 12V budget
  PWR-->>ZFL: Budget limited PTC to 50 percent
  ZFL->>EF: Request eFuse channel enable for seat and HVAC
  alt eFuse trip or SRS crash signal
    EF-->>ZFL: Current limit trip
    ZFL->>SEAT: Freeze motors and de-energise PTC
    ZFL->>HMI: Comfort load shed reason
  else Budget OK
    EF-->>ZFL: Channel enabled
    ZFL->>SEAT: CAN FD and LIN position command with timeout
    SEAT-->>ZFL: Achieved position and stall status
    ZFL->>HMI: Commit and echo comfort state
  end
```

### 5.5 Mode state machine

```mermaid
stateDiagram-v2
  [*] --> STANDBY
  STANDBY --> LOCAL_ACTIVE: Physical switch or authenticated HMI request
  LOCAL_ACTIVE --> REMOTE_ACTIVE: SOME/IP proxy command accepted
  REMOTE_ACTIVE --> LOCAL_ACTIVE: HMI lost physical switch retained
  LOCAL_ACTIVE --> ENERGY_SHED: Low 12 V or thermal budget limit
  REMOTE_ACTIVE --> ENERGY_SHED: Load shed order reached
  ENERGY_SHED --> LOCAL_ACTIVE: Budget restored
  LOCAL_ACTIVE --> CRASH_INHIBIT: ECU-CH-SRS deployment
  ENERGY_SHED --> CRASH_INHIBIT: ECU-CH-SRS deployment
  LOCAL_ACTIVE --> EFUSE_TRIP: Overcurrent or thermal trip
  EFUSE_TRIP --> STANDBY: Fault cleared and UDS reset
  CRASH_INHIBIT --> STANDBY: Ignition cycle and diagnostic clear
```

---

## 6. Cross-cutting scenario mapping (section 3 of the catalogue)

| Scenario | Concrete path in MOD-05 | Governing applications |
|---|---|---|
| Cold start, wake/sleep and low-voltage recovery | `ECU-IF-DKEY` wakes `HPC-COCKPIT` from `PARK`; safety partition boots before QM surfaces; 12V below 12.0 V *(illustrative)* sheds RSE, ANC and ambient loads while retaining cluster tell-tales and eCall | `APP-05-01`, `APP-05-02`, `APP-05-04` |
| Fail-silent / limp-home / MRM | `APP-05-01` renders `mrm_state` and takeover cue; render ack timeout triggers `ECU-SY-SAFE` direct panel pattern; `APP-05-02` ducks media and plays chime | `APP-05-01`, `APP-05-02`, `APP-05-03` |
| Zone failover and central HPC degradation | `ZCU-RR` loss mutes `ECU-IF-AMP` and rear comfort while cluster remains live; `HPC-COCKPIT` QM guest crash restarts without removing `ECU-IF-IC` safety tell-tales; `HPC-CENTRAL` loss forces `APP-05-02` offline map and `APP-05-03` local ASR | `APP-05-01`, `APP-05-02`, `APP-05-03`, `APP-05-04` |
| OTA campaign, A/B slot switch and rollback | `ECU-SY-UCM` stages cockpit and ZCU A/B slots with ignition off and no latched warning; 3 failed boots *(assumption)* revert to golden image; guest reset replays last verified focus and seat profile | `APP-05-01`, `APP-05-02`, `APP-05-04` |
| Cyber incident, secure diagnostic unlock and key rotation | Compromised QM guest is isolated from the safety bus by unidirectional gateway; `ECU-NW-FW` blocks unallowlisted voice commands; UDS `0x29` gates calibration writes; revoked `ECU-IF-DKEY` certificate blocks seat memory recall | `APP-05-01`, `APP-05-03`, `APP-05-04` |
| Thermal derate and energy / torque arbitration | `ECU-IF-AMP` thermal foldback above 85 degC *(illustrative)*; `ECU-EN-TSUP` limits PTC and cabin preconditioning under battery thermal load; `ECU-EN-PWR` load-shed order RSE → amp → hotspot → centre display dimming | `APP-05-02`, `APP-05-04` |

---

## Reality Cross-Check

- **Standards-backed:** ISO 26262:2018 ASIL-B warning-display path and freedom from interference between QM guest and safety partition; ISO/SAE 21434:2021 and UNECE R155/R156 for QM guest isolation, signed OTA and secure diagnostics; ISO 14229 UDS and ISO 13400 DoIP; AUTOSAR Classic/Adaptive Platform, SOME/IP, E2E and UCM; IEEE 802.1AS/Qbv/Qci TSN; A2B TDMA and GMSL/FPD-Link public interface specifications.
- **Illustrative / assumption:** all numeric values — <500 ms tell-tale onset, <20 ms safety partition path, 33 ms compositor frame, <50 ms glass-to-command, 12 dB ducking, 20 W shed amp output limit, 10 ms A2B buffer, 85 degC amp derate, 30 fps liveness, 0.8 ASR confidence, 300 ms local ASR, 1 s cloud ASR, 5 km/h distraction threshold, 12.0–12.2 V low-voltage thresholds, 22 degC cabin target and 50 percent PTC limit in the comfort sequence, 100–300 ms comfort latency, 3-cycle debounces, 2 s recovery holds and all `B15xx`/`U01xx` DTC codes — are *(illustrative)* or *(assumption)*.
- **Architecture reality:** the `cockpit` domain naming is neutral and refers only to the HMI/infotainment domain; mandatory warnings never traverse the QM guest or cloud, and a direct fail-safe panel path from `ECU-SY-SAFE` is an architecture-level derivation rather than a claim about a specific production display module. Some vehicles retain discrete cluster hardware; see [ecu-master-catalogue.md](../ecu-master-catalogue.md) for the canonical superset.
- **Open calibration items:** confirm ASIL-B display-path FTTI and panel driver fail-safe interface with the display supplier; measure compositor frame-liveness thresholds at target resolution; validate A2B ring fault detection time and amplifier thermal curve; calibrate distraction policy and voice-command allowlist against market rules; finalise DTC/DID assignments, security levels and privacy retention policy for audio data.

## References

- ISO 26262:2018 (Road vehicles — Functional safety), Parts 3, 4, 5, 6, 8; ISO/SAE 21434:2021; ISO 21448:2022 (SOTIF, driver-information relevance) — accessed 2026-12-26.
- UNECE R155 (Cybersecurity), R156 (Software Updates), R157 (ALKS, takeover HMI); Regulation (EU) 2019/2144 (GSR) — accessed 2026-12-26.
- ISO 14229-1/-7 (UDS), ISO 13400 (DoIP), ISO 11898-1 (CAN FD), ISO 17987 (LIN); AUTOSAR Classic Platform, Adaptive Platform, SOME/IP, E2E Protocol and UCM specifications — accessed 2026-12-26.
- IEEE 802.1AS (gPTP), 802.1Qbv, 802.1Qci; IEEE 802.3bp (1000BASE-T1), 802.3cy (10GBASE-T1); A2B, GMSL2 and FPD-Link III public interface documentation — accessed 2026-12-26.
- Public silicon and platform documentation: Infineon AURIX TC3x/TC4x, NXP S32G/S32Z, Renesas R-Car, Texas Instruments Jacinto, Qualcomm Snapdragon Cockpit-class public platform documentation — accessed 2026-12-26.
