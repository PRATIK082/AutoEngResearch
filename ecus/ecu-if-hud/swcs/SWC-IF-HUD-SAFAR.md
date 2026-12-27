# SWC-IF-HUD-SAFAR

**Parent ECU:** `ECU-IF-HUD`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-hud.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-hud.md).

### 5.4 SWC-IF-HUD-SAFAR — Safety Warning Rendering & AR Path Guidance

### 5.4.1 Block architecture (`flowchart`)

```mermaid
flowchart LR
  WARN["tell-tale_req and mrm_state"] --> ARB["Deterministic priority arbiter"]
  NAV["turn_cue and path guidance"] --> ARB
  E2E["SWC-IF-HUD-E2ELIVE gate"] --> ARB
  REG["SWC-IF-HUD-OPTREG ar_geometry"] --> REND["Safety surface renderer"]
  ARB --> CLUT["Clutter and eyebox budget guard"]
  CLUT --> REND
  REND --> FRAME["Frame buffer and frame_live stamp"]
  FRAME --> OUT["GMSL2 to optical head"]
  ARB --> AUD["Acoustic chime request"]
```

### 5.4.2 Decision flowchart (`flowchart`)

```mermaid
flowchart TD
  IN["Incoming overlay requests"] --> VAL{"E2E gate valid"}
  VAL -->|"no"| HOLD["Hold last valid safety cue or default"]
  VAL -->|"yes"| PRIO{"Safety warning present"}
  PRIO -->|"yes"| SAF["Pre-empt guidance and media"]
  PRIO -->|"no"| GUID{"Guidance valid and registered"}
  GUID -->|"no"| NONE["Suppress AR guidance"]
  GUID -->|"yes"| BUD{"Eyebox clutter budget ok"}
  BUD -->|"no"| TRIM["Drop low priority objects"]
  BUD -->|"yes"| DRAW["Render and tag frame_live"]
  SAF --> DRAW
```

### 5.4.3 Interaction sequence (`sequenceDiagram`)

```mermaid
sequenceDiagram
  participant ADAS as HPC-ADAS
  participant GATE as SWC-IF-HUD-E2ELIVE
  participant SAFAR as SWC-IF-HUD-SAFAR
  participant OREG as SWC-IF-HUD-OPTREG
  participant AUD as ECU-IF-AUD
  participant PANEL as Optical head
  ADAS->>GATE: ar_overlay and mrm_state with E2E
  GATE->>SAFAR: verified safety cue
  SAFAR->>OREG: request world anchor geometry
  OREG-->>SAFAR: ar_geometry or invalid
  SAFAR->>SAFAR: arbitrate priority and clutter budget
  SAFAR->>AUD: chime request for high priority warning
  SAFAR->>PANEL: rendered frame and frame_live ticket
  Note over SAFAR,PANEL: Onset measured against FTTI illustrative 200 ms
```

### 5.4.4 State machine (`stateDiagram-v2`)

```mermaid
stateDiagram-v2
  state "Blank projection" as BLANK
  state "Guidance active" as GUIDE
  state "Safety pre-emption" as WARN
  state "Hold last valid" as HOLD
  state "Fail-safe direct" as FS
  [*] --> BLANK
  BLANK --> GUIDE : registered guidance available
  GUIDE --> WARN : E2E valid safety warning
  WARN --> GUIDE : warning cleared and FTTI ok
  WARN --> HOLD : input E2E invalid
  HOLD --> WARN : valid frame restored
  GUIDE --> FS : frame_live timeout
  WARN --> FS : render deadline miss
  FS --> BLANK : safe-state acknowledged
```

### 5.4.5 I/O, scheduling, calibration and failure modes

| Aspect | Contract |
|---|---|
| Inputs | `ar_overlay`, `mrm_state`, `tell-tale_req`, `turn_cue`, `surface_prio`, `frame_live`, `ar_registration_valid`, `ar_geometry`, `audio_focus_token` |
| Outputs | `hud_frame`, `frame_live_ticket`, `active_warning_id`, `chime_req`, Dem event requests |
| Scheduling | Event-driven safety-warning task plus 10 ms cyclic arbitration *(illustrative)*; ASIL-B task on isolated core with reserved GPU queue *(illustrative)*; static frame-buffer pool |
| Calibration | Warning glyph palette and luminance ratio against background *(illustrative)*; maximum simultaneous AR objects and overlay area fraction of eyebox *(illustrative)*; ISO 15005 dialogue priority rules [R1] applied as pre-emption policy *(ISO 15005 excludes TICS failures; fail-safe handled under ISO 26262)* |
| Failure modes / DTC | Priority inversion or stale cue -> `B1342` *(illustrative, ECU internal fault)*; frozen AR cue -> `B1291` *(illustrative, display fault)*; lost producer communication -> `U0100` *(illustrative)*; safe state = direct fail-safe pattern + cluster warning + acoustic chime |

---
