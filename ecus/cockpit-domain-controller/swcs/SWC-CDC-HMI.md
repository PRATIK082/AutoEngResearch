# SWC-CDC-HMI: Cockpit HMI Framework

<!-- Template: templates/swc-template.md -->

> **Status:** Draft for review (2026-12-25).
> **Runs on:** `ECU-IVI-CDC`. The safety-critical part runs in `VM-SAFE` (QNX OS for Safety or Linux with safety hardening, ASIL B); the convenience UI runs in `VM-IVI` (Android Automotive OS or Linux, QM).
> **Companion pages:** [ECU README](../README.md) - [Architecture](../architecture.md) - [Working concept](../working-concept.md) - [Requirements trace](../requirements-trace.md) - [VSTATE](SWC-CDC-VSTATE.md), [AUDIO](SWC-CDC-AUDIO.md), [NAV](SWC-CDC-NAV.md) - domain context: [Infotainment and Cockpit Domain](../../../book/02-domains/infotainment/README.md), [Body Domain](../../../book/02-domains/body/README.md).
> **Conventions:** **normative** = standard or regulation; **vendor** = supplier/OEM claim; **assumption** = engineering estimate; *(illustrative)* = example value not sourced from a standard. All URLs accessed 2026-12-25.

## 1. Purpose and Responsibilities

`SWC-CDC-HMI` is the HMI framework of the cockpit domain controller. It renders the instrument cluster, center display, head-up display (HUD) and optional passenger display; manages widgets, menus, notifications and display power/dimming; handles touch, hard-key and steering-wheel input; presents safety telltales and warnings; and requests chimes from `SWC-CDC-AUDIO`.

The component is split along the safety boundary:

- **HMI safety layer (`VM-SAFE`, ASIL B):** telltale arbitration and trusted overlay, cluster safety content, driving-restriction enforcement on the driver-facing surfaces, warning notifications, chime request generation, fallback rendering and coordination with the safety-island display path.
- **HMI convenience UI (`VM-IVI`, QM):** application launcher, media/phone/settings UI, navigation map surface, widgets, animations, non-safety notifications and HUD rendering.

`SWC-CDC-HMI` does **not** acquire or validate vehicle signals (`SWC-CDC-VSTATE`), produce chime or media audio (`SWC-CDC-AUDIO`), calculate routes or maps (`SWC-CDC-NAV`), decide lighting or body warnings (body domain), or own display panel, serializer or camera hardware.

## 2. Ports and Interfaces

### Required Ports (inputs)

| Port | Interface / Data Type | Provider | Period / Event | Notes |
|---|---|---|---|---|
| `IF-CDC-HMI-001` `VehicleState` | `VehicleStateType` (state, speed, gear, standstill, drivingRestrictions, doorAjar, degradedFlags, timestamp, validity) | `SWC-CDC-VSTATE` (`IF-CDC-VSTATE-003`) | 20 ms and on change | Stale after 200 ms *(illustrative)*; invalid speed keeps lockout active |
| `IF-CDC-HMI-002` `TelltaleStatus` | `TelltaleStatusType` (telltaleId, requestedState, priority, source, validity) | Safety island, body/ADAS via CAN and the signal gateway | 20 ms or event | Mandatory telltales are rendered through the trusted overlay path, not from QM UI |
| `IF-CDC-HMI-005` `DriverInput` | `DriverInputEventType` (source, keyOrTouchId, action, position, timestamp) | Touch controller, hard keys, steering-wheel switches | Event | Debounce 20 ms *(illustrative)*; per-source validity and stuck-key detection |
| `IF-CDC-HMI-006` `RearCameraStatus` | `RearCameraStatusType` (reverseGear, cameraAvailable, pathState, faultCode) | Safety island and VSTATE | Event and 20 ms | Triggers the camera view and the camera-unavailable indication |
| `IF-CDC-HMI-007` `NavGuidance` | `NavGuidanceType` (maneuver, distanceM, lane, eta, speedLimit, validity) | `SWC-CDC-NAV` (`IF-CDC-NAV-003`) | Event and 1 Hz | Stale guidance is hidden, not displayed as current |
| `IF-CDC-HMI-008` `DiagRequest` | UDS request/response (0x22, 0x2E, 0x31) | Diagnostic tester via DoIP or CAN gateway | Event | Security access required for coding and display-test routines |
| `IF-CDC-HMI-010` `AmbientLightStatus` | `AmbientLightType` (illuminanceLux, dayNight, validity) | Body rain/light sensor via gateway | 100 ms *(illustrative)* | Used for dimming and night mode; invalid sensor uses a safe night profile |
| `IF-CDC-HMI-011` `AudioFeedback` | `AudioAckType` (requestId, accepted, played, reason) | `SWC-CDC-AUDIO` | Event | Acknowledgement for chime requests; timeout triggers safety-island escalation |

### Provided Ports (outputs)

| Port | Interface / Data Type | Consumer | Period / Event | Notes |
|---|---|---|---|---|
| `IF-CDC-HMI-003` `ChimeRequest` | `ChimeRequestType` (requestId, chimeId, priority, deadline, cancelFlag) | `SWC-CDC-AUDIO` (`IF-CDC-AUDIO-001`) | Event | Safety warnings use the safety-island fallback if no acknowledgement within 50 ms *(illustrative)* |
| `IF-CDC-HMI-004` `DisplayControl` | `DisplayControlType` (displayId, power, brightness, nightMode, cameraView, overlayMode) | Display pipeline and safety-island overlay controller | Event and 100 ms | Camera selection and safety overlay requests are confirmed by the safety island |
| `IF-CDC-HMI-009` `HudContent` | `HudContentType` (speed, telltale summary, ADAS cues, nav cue, validity) | HUD projector | 20-50 ms and event | QM output; HUD loss sets a DTC and never affects cluster telltales |
| `IF-CDC-HMI-012` `HmiState` | `HmiStateType` (displayMode, activeWarnings, lockoutActive, uiAvailable, fallbackActive) | `SWC-CDC-VSTATE`, `SWC-CDC-AUDIO`, `SWC-CDC-NAV`, diagnostics | Event and 100 ms | Lets other SWCs and diagnostics know whether the QM UI is available |
| `IF-CDC-HMI-013` `TelltaleRequest` | `TelltaleRequestType` (telltaleId, requestedState, reason) | Safety island overlay controller | Event | Requested telltales that require safety-island arbitration (for example camera path indicators) |

### Data Types

| Data type | Key fields | Validity / safety notes |
|---|---|---|
| `VehicleStateType` | see [VSTATE](SWC-CDC-VSTATE.md) | Consumed read-only; stale or invalid speed means "moving" for restrictions |
| `TelltaleStatusType` | `telltaleId`, `requestedState` (off, on, flashing, notAvailable), `priority` (safety, regulatory, comfort), `validity`, `timestamp` | Missing or invalid mandatory telltale request is treated per section 3 and stored as DTC |
| `DriverInputEventType` | `source` (touch, hardKey, steeringWheel), `id`, `action`, `position`, `timestamp`, `validity` | Unauthorised or synthetic input is rejected by the trusted input path |
| `ChimeRequestType` | `requestId`, `chimeId`, `priority` (safety, warning, info), `deadlineMs`, `cancelFlag` | Unique request ID for duplicate suppression and acknowledgement matching |
| `DisplayControlType` | `displayId`, `power`, `brightnessPercent`, `nightMode`, `cameraView`, `overlayMode` | Safety overlay and camera selection are confirmed by the safety island |
| `HudContentType` | `speed`, `telltaleSummary`, `adasCue`, `navCue`, `validity`, `timestamp` | Stale nav cue is suppressed |
| `NavGuidanceType` | `maneuver`, `distanceM`, `lane`, `etaSeconds`, `speedLimitKph`, `validity` | Consumed from `SWC-CDC-NAV`; stale flag hides the cue |
| `HmiStateType` | `displayMode`, `activeWarnings[]`, `lockoutActive`, `uiAvailable`, `fallbackActive` | Reflects safety-layer view, not QM self-reported state |

## 3. Internal Behaviour and State Machine

The HMI safety layer runs the operating-mode state machine below. It is independent of the QM guest lifecycle: the trusted telltale overlay is driven from the safety island and keeps rendering the required telltales even when `VM-IVI` or the HMI UI is unavailable. Transitions are evaluated every 20 ms *(illustrative)*; guest-loss debounce is 300 ms *(illustrative)* and lamp-check duration is OEM-configured.

```mermaid
stateDiagram-v2
    [*] --> Init
    Init --> LampCheck: display pipeline ready
    LampCheck --> Normal: lamp check finished and signals valid
    LampCheck --> Fault: display path fault
    Normal --> Lockout: driving restrictions active
    Lockout --> Normal: valid standstill in gear P
    Normal --> GuestFallback: QM guest heartbeat lost
    Lockout --> GuestFallback: QM guest heartbeat lost
    GuestFallback --> Normal: guest healthy and standstill valid
    GuestFallback --> Lockout: guest healthy and restrictions active
    GuestFallback --> Fault: safety layer fault or display link lost
    Normal --> Fault: safety layer fault or display link lost
    Lockout --> Fault: safety layer fault or display link lost
    Fault --> Init: reset and self-test passed
```

**Debounce and timeouts *(illustrative)*:** input debounce 20 ms; touch-to-visual feedback target 100 ms; chime acknowledgement timeout 50 ms; QM guest loss declared after 3 missed 100 ms heartbeats (300 ms); fallback screen shown within one display frame after guest loss is declared; lamp check duration and telltale flash frequencies follow the OEM specification and UN R121 / UN R48 requirements ([UN R121](https://unece.org/sites/default/files/2023-01/R121r2a5e.pdf), [UN R48](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-48-uniform-provisions-approval-vehicles), accessed 2026-12-25).

**Telltale arbitration rule:** safety-related telltales outrank regulatory and comfort indications; a lower-priority message shall never mask, replace or relocate a required telltale. If a mandatory telltale request is missing or invalid beyond its timeout, the presentation keeps the defined safe indication for that function and a DTC is stored.

## 4. Sequence Diagram

The sequence shows the reverse-camera path and its independence from the QM guest. The safety island selects the camera input directly; the QM UI only contributes optional guidelines or park-assist overlays. UN R46, UN R158 and US FMVSS 111 provide the reversing-visibility regulatory context ([UN R46](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-46-uniform-provisions-approval-devices-indirect), [UN R158](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-158-reversing-visibility), [49 CFR 571.111](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.111), accessed 2026-12-25).

```mermaid
sequenceDiagram
    participant VS as SWC-CDC-VSTATE
    participant HMI as SWC-CDC-HMI safety layer
    participant SI as Safety island
    participant CAM as Rear camera
    participant DISP as Display unit
    participant UI as HMI QM UI
    VS->>HMI: VehicleState gear R valid
    HMI->>SI: Request camera view with requestId
    SI->>CAM: Enable video stream
    CAM-->>SI: Video frames
    SI->>DISP: Select camera input and safety overlay
    SI-->>HMI: Camera path active
    HMI->>UI: Show optional park-assist guidelines
    UI->>DISP: Draw guideline layer in QM region
    alt Camera feed lost
        SI->>DISP: Show camera-unavailable indication
        SI-->>HMI: Camera fault
        HMI->>HMI: Store DTC and update HmiState
    end
    VS->>HMI: Gear leaves R
    HMI->>SI: Release camera view
    SI->>DISP: Restore previous display source
```

## 5. Use Cases

| Use Case | Actor(s) | Trigger | Main Flow | Alternative / Fault Path | Postcondition |
|---|---|---|---|---|---|
| `UC-CDC-HMI-001` Present power-on telltales and lamp check | Driver, safety island, HMI safety layer | Power-on or wake | HMI safety layer reaches `LampCheck` -> tells safety island overlay to show required telltales -> lamp check completes -> normal telltale presentation from validated requests | Display path fault -> `Fault` and fallback path; invalid telltale request -> defined safe indication and DTC | Required telltales visible and driven by trusted path; `SCN-CDC-HMI-001`, `SCN-CDC-HMI-002` |
| `UC-CDC-HMI-002` Handle driver input and apply driving lockout | Driver, HMI safety layer, QM UI | Touch or key/touch event; drive-off | Safety layer validates and debounces input -> dispatches to QM UI or safety function -> QM UI updates within 100 ms *(illustrative)*; on drive-off, applies lockout and shows message | Stuck key or invalid input source -> source disabled with DTC, other sources remain; speed invalid -> lockout stays on | Smooth, safe input handling and video lockout while moving; `SCN-CDC-HMI-004`, `SCN-CDC-HMI-005` |
| `UC-CDC-HMI-003` Show rear camera view on reverse | Driver, VSTATE, safety island, camera | Gear `R` engaged | HMI requests camera path -> safety island selects camera input -> display shows video within 2 s *(illustrative)* -> optional guidelines; release on leaving `R` | Camera feed lost -> camera-unavailable indication and DTC; QM guest down -> safety path still displays camera | Reversing view available independent of QM guest; `SCN-CDC-HMI-006` |
| `UC-CDC-HMI-004` Present warning and request chime | Driver, VSTATE, AUDIO, safety island | Warning condition such as door ajar while moving | HMI shows notification and sends `ChimeRequest` to AUDIO -> AUDIO acknowledges and plays chime with priority -> HMI clears notification when condition ends | AUDIO timeout, guest hang or chime sample missing -> safety island fallback chime; DTC stored | Driver sees and hears the warning within the target reaction time; `SCN-CDC-HMI-007` |
| `UC-CDC-HMI-005` Recover from QM guest crash with safety layer | Driver, hypervisor, safety island | QM guest crash or hang during driving | Heartbeat loss detected -> HMI safety layer enters `GuestFallback` -> fallback cluster/home content shown -> safety telltales and camera path continue -> guest restarted -> UI reconnects | Restart loop -> limited mode with DTC; safety layer fault -> `Fault` and safety-island-only presentation | Safety content uninterrupted through guest recovery; `SCN-CDC-HMI-003`, `SCN-CDC-HMI-011` |

## 6. Requirements

| ID | Title / Requirement | Rationale | ASIL | Source | Verification | Linked Scenarios | Status |
|---|---|---|---|---|---|---|---|
| `REQ-CDC-HMI-001` | **Startup readiness and fallback** - The HMI shall present the cluster safety content within 2 s of power-on and the center-display home screen within 15 s of `VM-IVI` start *(both illustrative)*, and shall show a defined fallback surface if a component misses its deadline without delaying telltales. | The driver needs warnings immediately; slow infotainment boot must not delay safety content. | B (cluster safety content); QM (center UI) | Engineering assumption; [UN R121](https://unece.org/sites/default/files/2023-01/R121r2a5e.pdf) | HIL boot-time test, timing measurement, fault injection | `SCN-CDC-HMI-001` | Draft |
| `REQ-CDC-HMI-002` | **Telltale safety path** - The HMI shall present mandatory telltales and warnings received from the safety island and body/ADAS sources through a trusted overlay path that is independent of the QM guest, so that QM software cannot hide, modify or delay them. | Telltales are regulated safety information; a QM infotainment failure must not remove them. | B | `REQ-BODY-SYS-028`; [UN R121](https://unece.org/sites/default/files/2023-01/R121r2a5e.pdf); [UN R48](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-48-uniform-provisions-approval-vehicles) | HIL test with video analyzer, fault injection, FFI analysis | `SCN-CDC-HMI-001`, `SCN-CDC-HMI-002`, `SCN-CDC-HMI-003`, `SCN-CDC-HMI-006`, `SCN-CDC-HMI-009` | Draft |
| `REQ-CDC-HMI-003` | **Telltale arbitration and lamp check** - The HMI shall perform the power-on telltale lamp check, arbitrate competing telltale requests by priority (safety, then regulatory, then comfort) without masking required telltales, keep the defined safe indication for a missing mandatory telltale request, and store a DTC. | Ambiguous telltale states or masked warnings can mislead the driver. | B | `REQ-BODY-SYS-028`; [UN R121](https://unece.org/sites/default/files/2023-01/R121r2a5e.pdf); engineering assumption | Unit test, HIL test, fault injection | `SCN-CDC-HMI-002`, `SCN-CDC-HMI-003`, `SCN-CDC-HMI-011` | Draft |
| `REQ-CDC-HMI-004` | **Input latency and availability** - The HMI shall process touch, hard-key and steering-wheel inputs and provide visual feedback within 100 ms *(illustrative)* under normal load, and shall keep steering-wheel and hard-key inputs available when the QM guest is busy or unavailable. | Delayed or lost driver input is an ergonomic and safety problem. | QM | Engineering assumption | Timing measurement, HIL test, stress test | `SCN-CDC-HMI-004` | Draft |
| `REQ-CDC-HMI-005` | **Input plausibility and stuck-input handling** - The HMI shall debounce all inputs, detect stuck keys or touch points, touch-controller timeouts and implausible event bursts, ignore the faulty source after the configured threshold, keep other input sources available and store a DTC. | Stuck or faulty inputs can cause unintended repeated commands. | QM | Engineering assumption | Unit test, HIL fault injection, durability test | `SCN-CDC-HMI-004` | Draft |
| `REQ-CDC-HMI-006` | **Driving video lockout** - The HMI shall block video playback and restricted UI functions on driver-facing displays while `drivingRestrictions` is active, show a defined lockout message, keep the lockout active when speed validity is lost, and clear it only after a valid standstill in gear `P`. | Visually intense content must not distract the driver; loss of speed data must fail safe. | QM | Engineering assumption; [UN R121](https://unece.org/sites/default/files/2023-01/R121r2a5e.pdf) | HIL boundary test, fault injection, vehicle test | `SCN-CDC-HMI-005` | Draft |
| `REQ-CDC-HMI-007` | **Chime request and fallback** - The HMI shall send `ChimeRequest` messages to `SWC-CDC-AUDIO` with priority, request ID and deadline, display the matching visual notification, and escalate safety-critical chimes to the safety island when no acknowledgement arrives within 50 ms *(illustrative)* or the audio heartbeat is stale. | Warnings need a reliable audible component even if the QM audio service fails. | B (safety-critical warnings); QM (info chimes) | `REQ-BODY-SYS-028`; engineering assumption | HIL timing test, fault injection, audio recording and timing analysis | `SCN-CDC-HMI-007` | Draft |
| `REQ-CDC-HMI-008` | **Display power, dimming and night mode** - The HMI shall control display power, brightness and night mode from ambient light, user settings and power mode, blank the displays on power-off and apply a safe night brightness profile when ambient light data is invalid. | Sudden bright displays at night or missing blanking degrade driver comfort and attention. | QM | Engineering assumption | HIL test, lux-ramp test, boundary test | `SCN-CDC-HMI-008` | Draft |
| `REQ-CDC-HMI-009` | **HUD content and freshness** - The HMI shall render speed, telltale summaries, ADAS cues and navigation cues to the HUD within 200 ms *(illustrative)* of receiving valid data, suppress stale navigation cues, and keep HUD failure isolated from cluster telltales. | The HUD is a driver-facing safety aid; stale or wrong cues are worse than no cue. | QM | Engineering assumption | HIL test, latency measurement, fault injection | `SCN-CDC-HMI-009` | Draft |
| `REQ-CDC-HMI-010` | **Variant coding and configuration integrity** - The HMI shall load market variant, language, units, display layout and telltale set from verified storage, check integrity at startup, accept coding writes only at standstill with SecurityAccess or Authentication, and fall back to a default variant with a DTC if the stored variant is invalid. | A wrong or corrupted telltale/language variant can violate market regulation and mislead the driver. | QM | `REQ-BODY-SYS-029`; [ISO 14229-1:2026](https://www.iso.org/standard/87962.html); engineering assumption | Diagnostic conformance test, NVM corruption test, HIL test | `SCN-CDC-HMI-010` | Draft |
| `REQ-CDC-HMI-011` | **QM guest fault containment** - The HMI safety layer shall keep running and switch to fallback content when the QM guest crashes, hangs or loses its heartbeat, shall allow the guest to be restarted without restarting `VM-SAFE`, and shall report degraded status to VSTATE and diagnostics. | Infotainment faults are expected; they must not remove cluster safety content or cause repeated reboots. | B | `REQ-BODY-SYS-026`; [ISO 26262-6:2018](https://www.iso.org/standard/68388.html) | HIL fault injection, guest-crash test, timing test | `SCN-CDC-HMI-001`, `SCN-CDC-HMI-003`, `SCN-CDC-HMI-011` | Draft |
| `REQ-CDC-HMI-012` | **Trusted UI path and input authorisation** - The HMI shall keep the safety overlay in a trusted path that QM software cannot write or obscure, accept UI events only from authorised input pipelines, reject unauthorised overlays or synthetic input, and log the security event. | A compromised or malicious app must not disguise telltales or inject driver commands. | B | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html); [UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security); [UN R121](https://unece.org/sites/default/files/2023-01/R121r2a5e.pdf) | Security test, penetration test, overlay attack test | `SCN-CDC-HMI-010`, `SCN-CDC-HMI-011` | Draft |
| `REQ-CDC-HMI-013` | **Backup-camera display path** - The HMI shall request the rear-camera view on reverse engagement and ensure it is shown through the safety-island path within 2 s *(illustrative)* even when the QM guest is unavailable; if the video is missing it shall show the defined camera-unavailable indication and store a DTC. | Reversing visibility is a regulated safety function that must survive infotainment faults. | B | [UN R46](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-46-uniform-provisions-approval-devices-indirect); [UN R158](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-158-reversing-visibility); [49 CFR 571.111](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.111) | HIL test with camera simulator, fault injection, timing measurement | `SCN-CDC-HMI-006` | Draft |

### Scenario Records

#### SCN-CDC-HMI-001 - Cold start to first cluster frame

- **Scenario ID:** SCN-CDC-HMI-001
- **Title:** Cold start to first cluster frame
- **Preconditions:** ECU wakes from `Off`; safety island self-test passes; display units are connected; `VM-IVI` is still booting.
- **Trigger:** Power-on or wake event.
- **Expected Behavior:** Given a cold start, when power is applied, then the safety island shows default telltales, the HMI safety layer presents a valid cluster frame within 2 s *(illustrative)*, and the center display shows a defined boot surface; the home screen appears within 15 s of `VM-IVI` start without delaying telltales.
- **Fault Injection:** `VM-IVI` boot hangs; display link initialization is slow; ambient temperature is low.
- **Recovery:** The fallback surface is shown after the deadline, a DTC is stored and the guest is restarted in the background; the cluster remains available.
- **Linked Requirements:** `REQ-CDC-HMI-001`, `REQ-CDC-HMI-011`

#### SCN-CDC-HMI-002 - Power-on lamp check and telltale timeout

- **Scenario ID:** SCN-CDC-HMI-002
- **Title:** Power-on lamp check and telltale timeout
- **Preconditions:** Vehicle `Parked`; ignition or wake active; lamp check required; brake-warning and other mandatory telltale requests are valid.
- **Trigger:** Lamp check starts; after it finishes, a mandatory telltale request stops updating.
- **Expected Behavior:** Given the lamp check runs, when it starts, then all required telltales illuminate for the defined duration and then show only active warnings; when the mandatory telltale request becomes invalid beyond its timeout, the defined safe indication remains visible and a DTC is stored.
- **Fault Injection:** Missing brake-warning signal; contradictory telltale requests from two sources; CAN timeout while the vehicle is moving.
- **Recovery:** The valid telltale request returns and the condition clears; the telltale extinguishes after the configured delay and the DTC heals.
- **Linked Requirements:** `REQ-CDC-HMI-002`, `REQ-CDC-HMI-003`

#### SCN-CDC-HMI-003 - QM guest crash while driving

- **Scenario ID:** SCN-CDC-HMI-003
- **Title:** QM guest crash while driving
- **Preconditions:** State `Driving`; cluster shows a navigation widget rendered by `VM-IVI`; HMI safety layer and safety island are healthy.
- **Trigger:** `VM-IVI` crashes or hangs, so its heartbeat is lost.
- **Expected Behavior:** Given the QM guest becomes unavailable, when heartbeat loss is confirmed, then the HMI safety layer enters `GuestFallback`, shows fallback cluster content (speed and warnings from the safety path) within one display frame, keeps mandatory telltales and the camera path intact, stores a DTC and restarts `VM-IVI`.
- **Fault Injection:** Repeated guest crash loop; memory pressure from the QM guest; GPU hang.
- **Recovery:** After the guest restarts and passes its health check, the UI reconnects and the fallback is removed; a restart loop keeps the limited mode and a DTC.
- **Linked Requirements:** `REQ-CDC-HMI-002`, `REQ-CDC-HMI-003`, `REQ-CDC-HMI-011`

#### SCN-CDC-HMI-004 - Input latency and stuck key

- **Scenario ID:** SCN-CDC-HMI-004
- **Title:** Input latency and stuck key
- **Preconditions:** Active mode; center display is on; touch controller, hard keys and steering-wheel switches are available.
- **Trigger:** Driver touches the display and presses a steering-wheel button; later a hard key sticks in the pressed position.
- **Expected Behavior:** Given normal load, when the driver provides an input, then visual feedback appears within 100 ms *(illustrative)*; steering-wheel input is still handled when the QM guest is busy; a stuck key is debounced for 2 s *(illustrative)*, then ignored with a DTC so it does not repeat commands.
- **Fault Injection:** Touch-controller communication timeout; simultaneous touch points at the bezel; CAN steering-wheel signal timeout; key stuck closed.
- **Recovery:** The faulty input source is marked unavailable while the other sources keep working; normal handling resumes after a valid release or valid input frame.
- **Linked Requirements:** `REQ-CDC-HMI-004`, `REQ-CDC-HMI-005`

#### SCN-CDC-HMI-005 - Video lockout with invalid speed

- **Scenario ID:** SCN-CDC-HMI-005
- **Title:** Video lockout with invalid speed
- **Preconditions:** `Parked`; video is playing on the center display; valid speed and gear.
- **Trigger:** Vehicle drives off above 5 km/h *(illustrative)*; later the speed signal becomes invalid.
- **Expected Behavior:** Given the vehicle starts moving, when the debounced threshold is exceeded, then video pauses, the lockout message appears and restricted functions are disabled; when speed becomes invalid, the lockout stays active; only a valid debounced standstill in gear `P` clears it.
- **Fault Injection:** Speed signal invalid; speed oscillates around the threshold; `SWC-CDC-VSTATE` restarts.
- **Recovery:** Hysteresis and debounce prevent flapping; after a valid standstill the video function is allowed again; a VSTATE restart keeps the lockout until a valid state arrives.
- **Linked Requirements:** `REQ-CDC-HMI-006`

#### SCN-CDC-HMI-006 - Reverse camera activation and feed loss

- **Scenario ID:** SCN-CDC-HMI-006
- **Title:** Reverse camera activation and feed loss
- **Preconditions:** Displays active; rear camera ready; no active camera view.
- **Trigger:** Gear `R` is engaged; later the camera feed is lost.
- **Expected Behavior:** Given reverse is engaged, when the gear signal is valid, then the camera view is shown on the center display within 2 s *(illustrative)* through the safety-island path, with optional QM guideline overlay; if the feed is lost, a defined camera-unavailable indication is shown, a warning is presented and a DTC is stored, while telltales stay unaffected.
- **Fault Injection:** Camera open/short; video-link loss; QM guest unavailable when reverse is engaged; camera feed freezes.
- **Recovery:** When the feed returns, the view resumes; when gear leaves `R`, the previous display source is restored; the DTC heals after a valid feed.
- **Linked Requirements:** `REQ-CDC-HMI-002`, `REQ-CDC-HMI-013`

#### SCN-CDC-HMI-007 - Warning chime request and fallback

- **Scenario ID:** SCN-CDC-HMI-007
- **Title:** Warning chime request and fallback
- **Preconditions:** State `Driving`; door-ajar warning becomes active; media is playing; audio service heartbeat is healthy.
- **Trigger:** `SWC-CDC-VSTATE` publishes `doorAjar` while the vehicle is moving.
- **Expected Behavior:** Given the warning is active, when the HMI processes it, then it displays the notification and sends `ChimeRequest` to AUDIO; AUDIO acknowledges and plays the chime with priority over media; if no acknowledgement arrives within 50 ms *(illustrative)* or the audio heartbeat is stale, the safety island triggers the chime on the safety path and a DTC is stored while the notification stays visible.
- **Fault Injection:** `VM-AUDIO` hang; SOME/IP request timeout; chime sample missing; audio amplifier busy.
- **Recovery:** AUDIO resumes and acknowledges later requests through the service path; failed requests are logged; the notification clears when the door is closed.
- **Linked Requirements:** `REQ-CDC-HMI-002`, `REQ-CDC-HMI-007`

#### SCN-CDC-HMI-008 - Ambient-light dimming and night mode

- **Scenario ID:** SCN-CDC-HMI-008
- **Title:** Ambient-light dimming and night mode
- **Preconditions:** Active mode; displays on; ambient-light sensor valid; automatic brightness enabled.
- **Trigger:** Ambient light falls below the night threshold; later the sensor value becomes invalid.
- **Expected Behavior:** Given nightfall, when the threshold is crossed, then cluster and center display switch smoothly to the night brightness profile; when the sensor is invalid, the HMI applies the time-based safe night profile and stores a DTC.
- **Fault Injection:** Sensor out-of-range value; rapid flicker across the threshold; user manual brightness override.
- **Recovery:** Valid sensor values resume automatic control and heal the DTC; a valid manual override is retained per user setting.
- **Linked Requirements:** `REQ-CDC-HMI-008`

#### SCN-CDC-HMI-009 - HUD navigation cue and warning overlay

- **Scenario ID:** SCN-CDC-HMI-009
- **Title:** HUD navigation cue and warning overlay
- **Preconditions:** State `Driving`; HUD active; navigation guidance valid; ADAS or body warning arrives.
- **Trigger:** `SWC-CDC-NAV` sends a maneuver update; a higher-priority warning arrives shortly afterwards.
- **Expected Behavior:** Given valid navigation guidance, when the update arrives, then the HUD shows the maneuver arrow and distance within 200 ms *(illustrative)*; when a warning arrives, it overlays the HUD region without masking cluster telltales; stale navigation guidance is hidden.
- **Fault Injection:** Stale navigation data; HUD video-link failure; HUD luminance-sensor failure.
- **Recovery:** A recovered HUD link re-synchronises content; a lost link blanks the HUD and stores a DTC; cluster telltales are unaffected.
- **Linked Requirements:** `REQ-CDC-HMI-002`, `REQ-CDC-HMI-009`

#### SCN-CDC-HMI-010 - Variant coding and unauthorised write

- **Scenario ID:** SCN-CDC-HMI-010
- **Title:** Variant coding and unauthorised write
- **Preconditions:** Vehicle `Parked`; diagnostic session active; current variant valid.
- **Trigger:** Tester reads the variant DID; an unauthorised write changes the market or telltale variant; then an authorised write is performed and the ECU is rebooted.
- **Expected Behavior:** Given the read request, when it is received, then the active variant is returned; the unauthorised write is rejected because security access is missing; the authorised write at standstill is accepted, integrity-checked and activated on reboot with a new lamp check; an invalid variant falls back to the default with a DTC.
- **Fault Injection:** Invalid coding value; power loss during write; coding that removes a mandatory telltale.
- **Recovery:** Boot-time integrity check falls back to the default variant, stores a DTC and allows authorised re-coding; the missing-telltale variant is rejected.
- **Linked Requirements:** `REQ-CDC-HMI-010`, `REQ-CDC-HMI-012`

#### SCN-CDC-HMI-011 - Malicious overlay or input injection

- **Scenario ID:** SCN-CDC-HMI-011
- **Title:** Malicious overlay or input injection
- **Preconditions:** Active mode; a QM application is compromised; safety layer and trusted overlay are running.
- **Trigger:** The QM application tries to draw a full-screen overlay over the telltale region and injects synthetic touch or key events.
- **Expected Behavior:** Given the QM guest cannot write the trusted layer, when the overlay or injected input occurs, then the trusted overlay stays above the QM surface, the synthetic input is rejected, a security event and DTC are recorded, the offending application is terminated and safety content is unchanged.
- **Fault Injection:** Always-on-top full-screen window; synthetic input injection; GPU overload to starve the compositor; display-surface reordering attack.
- **Recovery:** The QM compositor restarts while the trusted overlay remains active; the security event is retained; the vehicle state and restrictions are unchanged.
- **Linked Requirements:** `REQ-CDC-HMI-003`, `REQ-CDC-HMI-011`, `REQ-CDC-HMI-012`

## 7. Internal Data and Error Handling

- **Key state variables:** `hmiMode` (`Init`, `LampCheck`, `Normal`, `Lockout`, `GuestFallback`, `Fault`), `lampCheckTimer`, `telltaleRequest[]`, `overlayOwner`, `restrictionState`, `guestHealthy`, `inputSourceValid[]`, `keyHoldTimer[]`, `pendingChimeRequests[]`, `variantId`, `variantCrcValid`.
- **Validity flags:** every input source carries a validity flag; `VehicleState` invalid speed is treated as moving; stale `NavGuidance` is hidden; stale `TelltaleStatus` triggers the defined safe indication.
- **Trusted path:** the overlay surface is allocated by the safety layer or safety island and cannot be mapped by `VM-IVI`; only the trusted input service can inject events into the safety region.

| Fault | Detection | Reaction | Safe default | DTC class |
|---|---|---|---|---|
| QM guest crash or hang | Guest heartbeat loss (3 missed cycles) | Enter `GuestFallback`, show fallback content, restart guest | Safety telltales and camera path stay active | Platform |
| Mandatory telltale request timeout | Per-telltale receive timeout and validity flag | Keep defined safe indication, notify safety island, store DTC | Fails visible for safety telltales | Communication / functional |
| Display link fault | Display status mismatch, safety-island overlay ack missing | Enter `Fault`, request safety-island fallback, notify driver via remaining path | Minimal warning presentation | Display / functional |
| Chime request not acknowledged | 50 ms ack timer, AUDIO heartbeat | Escalate safety-critical chime to safety island, keep notification | Safety island chime path | Audio / communication |
| Stuck key or touch point | Hold timer and repeat counter | Disable faulty source after threshold, keep other sources | Other inputs remain available | Input |
| Unauthorised overlay or input | Surface ownership and input-source checks | Reject, terminate offending app, log security event | Trusted overlay stays on top | Security |
| Invalid variant or NVM corruption | CRC check at startup | Fall back to default variant, start lamp check, store DTC | Default market-safe variant | Configuration |
| Camera feed missing | Camera status and video signal monitoring | Show camera-unavailable indication, store DTC, notify safety island | Defined indication, telltales unaffected | Camera / functional |
| Ambient light invalid | Range check and timeout | Use time-based night profile, store DTC | Night-safe brightness | Sensor / communication |

## 8. Scheduling and Resource Notes

All budgets are **engineering assumptions (illustrative)**.

| Task / thread | Period or trigger | WCET budget | Placement | Notes |
|---|---|---|---|---|
| Telltale and overlay supervision | 20 ms | 2 ms | `VM-SAFE`, high real-time priority | Reconciles telltale requests and overlay ownership; never blocks on QM |
| VehicleState and restriction processing | 20 ms / event | 1 ms | `VM-SAFE` | Maps `drivingRestrictions` to `Lockout` and display control |
| Chime request supervision | Event / 10 ms timer | 1 ms | `VM-SAFE` | Tracks 50 ms acknowledgement deadline and escalates |
| Guest heartbeat and fallback control | 50 ms | 1 ms | `VM-SAFE` | Controls `GuestFallback` transitions and fallback surface |
| QM UI composition and app rendering | 16.7 ms (60 Hz) | up to frame budget | `VM-IVI`, best effort with minimum hypervisor slot | Must not consume reserved display/CPU bandwidth of `VM-SAFE` |
| HUD update | 20-50 ms | 2 ms | `VM-IVI` / `VM-AUDIO` as allocated | Stale cues suppressed in safety layer or HUD service |
| Input handling | Event | 2 ms per event, rate limited | `VM-SAFE` input service then `VM-IVI` | Bounded event queue; no unbounded queuing under flood |

Memory *(illustrative)*: safety layer under 32 MB data, QM UI sized by the infotainment OS, display buffers sized per resolution and number of overlays. Reentrancy: the safety layer processes events in a single-threaded event loop; shared structures are copied into immutable snapshots before publication.

## 9. Verification

- **Unit tests:** telltale arbitration truth table, lamp check timer, debounce and stuck-key detection, restriction mapping, fallback transitions, variant validation and chime escalation timer.
- **Interface tests:** `VehicleState`, `TelltaleStatus`, `DriverInput`, `ChimeRequest`, `DisplayControl`, `HudContent` and `HmiState` contracts, timeouts, invalid values and sequence handling.
- **Integration tests:** HMI safety layer with safety island overlay model; HMI with `SWC-CDC-AUDIO` chime service and fallback; HMI with `SWC-CDC-NAV` guidance; HMI with `SWC-CDC-VSTATE` state changes.
- **HIL tests:** cold start timing, lamp check, reverse-camera activation and loss, video lockout, QM guest crash, display-link loss, chime fallback with measured audio latency, ambient-light dimming, variant coding and unauthorised writes.
- **Security tests:** overlay attack, synthetic input injection, unauthorised diagnostic write, malformed service messages and guest-to-safety-layer memory access attempts.
- **Coverage expectations:** ASIL B units require requirements-based tests, interface tests, fault injection and structural coverage analysis per ISO 26262-6:2018 ([ISO 26262-6](https://www.iso.org/standard/68388.html), accessed 2026-12-25); QM units follow project software test guidelines.

## 10. Traceability

| Upstream requirement | This SWC requirement | Scenario | Test (proposed ID) |
|---|---|---|---|
| `REQ-BODY-SYS-028` | `REQ-CDC-HMI-001` | `SCN-CDC-HMI-001` | `HIL-CDC-HMI-001` |
| `REQ-BODY-SYS-028` | `REQ-CDC-HMI-002` | `SCN-CDC-HMI-001`, `SCN-CDC-HMI-002`, `SCN-CDC-HMI-003`, `SCN-CDC-HMI-006`, `SCN-CDC-HMI-009` | `HIL-CDC-HMI-002`, `UT-CDC-HMI-001` |
| `REQ-BODY-SYS-028` | `REQ-CDC-HMI-003` | `SCN-CDC-HMI-002`, `SCN-CDC-HMI-003`, `SCN-CDC-HMI-011` | `UT-CDC-HMI-002`, `HIL-CDC-HMI-003` |
| Engineering assumption | `REQ-CDC-HMI-004` | `SCN-CDC-HMI-004` | `HIL-CDC-HMI-004`, `PERF-CDC-HMI-001` |
| Engineering assumption | `REQ-CDC-HMI-005` | `SCN-CDC-HMI-004` | `UT-CDC-HMI-003`, `HIL-CDC-HMI-005` |
| Engineering assumption | `REQ-CDC-HMI-006` | `SCN-CDC-HMI-005` | `HIL-CDC-HMI-006` |
| `REQ-BODY-SYS-028` | `REQ-CDC-HMI-007` | `SCN-CDC-HMI-007` | `HIL-CDC-HMI-007`, `PERF-CDC-HMI-002` |
| Engineering assumption | `REQ-CDC-HMI-008` | `SCN-CDC-HMI-008` | `HIL-CDC-HMI-008` |
| Engineering assumption | `REQ-CDC-HMI-009` | `SCN-CDC-HMI-009` | `HIL-CDC-HMI-009` |
| `REQ-BODY-SYS-029` | `REQ-CDC-HMI-010` | `SCN-CDC-HMI-010` | `DIAG-CDC-HMI-001`, `HIL-CDC-HMI-010` |
| `REQ-BODY-SYS-026` | `REQ-CDC-HMI-011` | `SCN-CDC-HMI-001`, `SCN-CDC-HMI-003`, `SCN-CDC-HMI-011` | `HIL-CDC-HMI-011`, `FIT-CDC-HMI-001` |
| Security requirement (R155) | `REQ-CDC-HMI-012` | `SCN-CDC-HMI-010`, `SCN-CDC-HMI-011` | `PEN-CDC-HMI-001`, `SEC-CDC-HMI-001` |
| UN R46 / UN R158 / 49 CFR 571.111 | `REQ-CDC-HMI-013` | `SCN-CDC-HMI-006` | `HIL-CDC-HMI-012`, `PERF-CDC-HMI-003` |

## 11. References

**Reality cross-check**

| Claim | Reality / source | Notes |
|---|---|---|
| Telltales and indicators are regulated and must remain unambiguous | [UN R121](https://unece.org/sites/default/files/2023-01/R121r2a5e.pdf); [UN R48](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-48-uniform-provisions-approval-vehicles) | Normative; accessed 2026-12-25. |
| Reversing visibility requires a camera/image path, which a QM infotainment failure must not remove | [UN R46](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-46-uniform-provisions-approval-devices-indirect); [UN R158](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-158-reversing-visibility); [49 CFR 571.111](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.111) | Normative; accessed 2026-12-25. |
| Mixed-criticality cockpit platforms pair a QM infotainment guest with a safety guest and safety island | [Qualcomm onQ](https://www.qualcomm.com/news/onq/2023/01/snapdragon-ride-flex-soc-central-compute-solution-bringing-software-defined-vehicle-vision-to-reality); [Arm/OpenSynergy case study](https://armkeil.blob.core.windows.net/developer/Files/pdf/case-study/opensynergy-fusa-case-study.pdf) | Vendor claims; accessed 2026-12-25. |
| Android Automotive OS is used for production infotainment while cluster safety content is separated | [Audi E3 1.2](https://www.audi.com/en/media-releases/a-technological-leap-for-electric-mobility-the-premium-platform-electric-and-the-e3-12-electronic-architecture-15954); [Android Automotive](https://source.android.com/docs/automotive) | OEM and platform sources; accessed 2026-12-25. |

**Numbered references**

1. [UNECE - UN Regulation No. 121 (Identification of controls, tell-tales and indicators)](https://unece.org/sites/default/files/2023-01/R121r2a5e.pdf) (accessed 2026-12-25)
2. [UNECE - UN Regulation No. 48 (Lighting and light-signalling devices)](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-48-uniform-provisions-approval-vehicles) (accessed 2026-12-25)
3. [UNECE - UN Regulation No. 46 (Indirect vision devices)](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-46-uniform-provisions-approval-devices-indirect) (accessed 2026-12-25)
4. [UNECE - UN Regulation No. 158 (Reversing visibility)](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-158-reversing-visibility) (accessed 2026-12-25)
5. [49 CFR 571.111 - Rear visibility](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.111) (accessed 2026-12-25)
6. [ISO 14229-1:2026 - Unified diagnostic services - Application layer](https://www.iso.org/standard/87962.html) (accessed 2026-12-25)
7. [ISO 26262-6:2018 - Product development at the software level](https://www.iso.org/standard/68388.html) (accessed 2026-12-25)
8. [ISO 26262-9:2018 - ASIL-oriented and safety-oriented analyses](https://www.iso.org/standard/68391.html) (accessed 2026-12-25)
9. [ISO/SAE 21434:2021 - Road vehicles - Cybersecurity engineering](https://www.iso.org/standard/70918.html) (accessed 2026-12-25)
10. [UNECE - UN Regulation No. 155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) (accessed 2026-12-25)
11. [UNECE - UN Regulation No. 156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) (accessed 2026-12-25)
12. [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform) (accessed 2026-12-25)
13. [Android Automotive OS](https://source.android.com/docs/automotive) (accessed 2026-12-25)
14. [Android verified boot](https://source.android.com/docs/security/features/verifiedboot) (accessed 2026-12-25)
15. [Qualcomm onQ - Snapdragon Ride Flex SoC](https://www.qualcomm.com/news/onq/2023/01/snapdragon-ride-flex-soc-central-compute-solution-bringing-software-defined-vehicle-vision-to-reality) (accessed 2026-12-25)
16. [Arm/OpenSynergy FuSa case study](https://armkeil.blob.core.windows.net/developer/Files/pdf/case-study/opensynergy-fusa-case-study.pdf) (accessed 2026-12-25)
