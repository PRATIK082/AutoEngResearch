# SWC-IF-ICU-SHELL

**Parent ECU:** `ECU-IF-ICU`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-icu.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-icu.md).

### 5.2 `SWC-IF-ICU-SHELL` — HMI Shell, Navigation & Media Renderer

**Block architecture (Diagram D10).** Traces `REQ-IF-ICU-F01`, `REQ-IF-ICU-F02`, `REQ-IF-ICU-P02`, `REQ-IF-ICU-V01`. Runs entirely in the QM guest as the QM(B) intended function of the ASIL-B(B) + QM(B) decomposition [R7]. `R_DialogGuarded` enforces ISO 15005 dialogue principles (timing/priorities, simplicity, controllability, error tolerance) [R5]; `R_ThemeLegibility` (domain baseline `SWC-IF-ICU-THEME` module) enforces ISO 15008 contrast, colour combination, character dimensions and image instability limits [R6].

```mermaid
flowchart LR
  TOUCH["Touch panel and voice intent"] --> TI["R_TouchInput debounce and plausibility"]
  NAV["SWC-IF-ICU-APPRT nav and media services"] --> DG["R_DialogGuarded priority and motion lockout"]
  TI --> DG
  WBRG["SWC-IF-ICU-WBRG safety overlay request"] --> DG
  DG --> TH["R_ThemeLegibility ISO 15005 and ISO 15008 checks"]
  TH --> SC["R_SurfaceComp compositor client"]
  SC --> HYP["Hypervisor GMSL2 priority surface"]
  DG --> DUCK["Ducking and audio focus request"]
  DUCK --> AUD["ECU-IF-AUD"]
  SC --> DEM["Dem B1291 and B2573"]
```

**Decision flowchart (Diagram D11).** Traces `UC-IF-ICU-02`, `UC-IF-ICU-04`, ISO 15005 [R5] and ISO 15008 [R6].

```mermaid
flowchart TD
  EV["Surface or input event"] --> SAF{"ASIL-B(B) warning overlay active"}
  SAF -- "Yes" --> SUP["Suppress non-safety popups and request ducking"]
  SAF -- "No" --> MOT{"Vehicle in motion indicative"}
  MOT -- "Yes" --> GLANCE{"Single glance and cumulative budget OK"}
  GLANCE -- "No" --> RESTRICT["Restrict to simple dialogue and display warning"]
  GLANCE -- "Yes" --> LEG{"Contrast font size and instability within ISO 15008"}
  LEG -- "No" --> THEME["Apply safe theme fallback and log B2573"]
  LEG -- "Yes" --> RENDER["Render navigation or media surface"]
  MOT -- "No" --> RENDER
  SUP --> RENDER
  RESTRICT --> RENDER
  THEME --> RENDER
```

**Sequence diagram (Diagram D12).** Touch-to-render, warning pre-emption and compositor fallback (traces `REQ-IF-ICU-P02`, `REQ-IF-ICU-S03`).

```mermaid
sequenceDiagram
  participant DRV as Driver
  participant SHELL as SWC-IF-ICU-SHELL
  participant WBRG as SWC-IF-ICU-WBRG
  participant HYP as Hypervisor compositor
  participant AUD as ECU-IF-AUD
  participant DISP as Centre display
  DRV->>SHELL: Touch route selection
  SHELL->>SHELL: R_DialogGuarded checks motion and glance budget
  SHELL->>HYP: Request navigation surface commit
  HYP->>DISP: Present frame over GMSL2
  DISP-->>DRV: Visual feedback within 50 ms illustrative
  WBRG->>SHELL: Pre-empt with ASIL-B(B) take-over cue
  SHELL->>AUD: Request media ducking
  SHELL->>HYP: Release priority surface
  HYP->>DISP: Composite warning surface at high priority
  Note over HYP,DISP: If no frame ack within liveness timeout WBRG drives direct panel pattern
```

**State machine (Diagram D13).** Traces `REQ-IF-ICU-F02`, `REQ-IF-ICU-V01`.

```mermaid
stateDiagram-v2
  [*] --> SHELL_OFF
  SHELL_OFF --> SHELL_BOOT: QM guest verified boot
  SHELL_BOOT --> SHELL_IDLE: Compositor handshake complete
  SHELL_IDLE --> SHELL_NAV_MEDIA: Driver route or media request
  SHELL_NAV_MEDIA --> SHELL_WARNING: ASIL-B(B) overlay pre-emption
  SHELL_WARNING --> SHELL_NAV_MEDIA: Warning cleared and debounced
  SHELL_NAV_MEDIA --> SHELL_RESTRICTED: Motion lockout or glance budget exhausted
  SHELL_RESTRICTED --> SHELL_NAV_MEDIA: Vehicle parked or task simplified
  SHELL_NAV_MEDIA --> SHELL_FALLBACK: VMRM liveness fault
  SHELL_WARNING --> SHELL_FALLBACK: Surface commit timeout
  SHELL_FALLBACK --> SHELL_BOOT: VMRM guest restart
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_TouchRaw` | In | Touch coordinates and gesture ID | px and enum | 16 ms *(illustrative)* | Debounce + range check |
| `CH_MediaNavService` | In | SOME/IP nav and media events via `ara::com` | Network byte order | Event | MACsec + allowlist |
| `CH_WarnOverlay` | In | `surface_prio`, `warning_id` from `WBRG` | Enum | Event | ASIL-B(B) direct channel |
| `CH_VehMotion` | In | `veh_speed`, `gear_state` from bridge | km/h, enum | 20 ms *(illustrative)* | E2E CRC/counter |
| `CH_SurfaceCommit` | Out | Compositor layer and theme content | Wayland-like buffer | 16 ms *(illustrative)* | Frame-liveness ack |
| `CH_FocusRequest` | Out | Ducking priority and chime route | Enum | Event | QM request to `ECU-IF-AUD` |

**Scheduling and calibration.** 16 ms render cycle *(illustrative)*, ≤ 6 ms WCET *(illustrative)* on QM guest GPU/CPU budget; touch event priority above media decode. Calibration: single-glance <= 2 s and cumulative eyes-off-road <= 12 s *(NHTSA visual-manual guideline, secondary)*, motion lockout threshold 5 km/h *(assumption)*, contrast and character-height margins per ISO 15008 [R6], debounce 60 ms *(assumption)*, variant font set per §1.4.

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| Compositor black screen or frozen frame | `frame_live` expiry in `VMRM` | Release priority surface; `WBRG` direct fail-safe pattern | `B1291` | `0x19` snapshot; `0x31` display-liveness routine |
| Contrast / luminance / instability regression | `R_ThemeLegibility` self-check and end-of-line test | Fall back to safe theme; driver warning retained | `B2573` | `0x22` DID `F195`; `0x2E` theme coding under auth |
| Touch stuck or implausible coordinate | `R_TouchInput` range and debounce guard | Ignore channel; keep warning controls reachable | `B1342` | `0x19` occurrence counter |
| Invalid variant theme or map content | Authenticated `0x2E` and signature check | Reject activation; keep dual-bank valid image | `U2101`, `U2103` | `0x27` / `0x29` auth required; `0x85` denied for safety events |
