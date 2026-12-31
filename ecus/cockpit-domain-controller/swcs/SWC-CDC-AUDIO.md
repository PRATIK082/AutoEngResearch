# SWC-CDC-AUDIO: Cockpit Audio Routing and Chime Manager

<!-- Template: templates/swc-template.md -->

> **Status:** Draft for review (2026-12-25).
> **Runs on:** `ECU-IVI-CDC`. Main audio service runs in `VM-AUDIO` (Linux with real-time scheduling or QNX, QM); the safety-critical chime trigger and backup chime path are executed by the safety island (AUTOSAR Classic, ASIL B).
> **Companion pages:** [ECU README](../README.md) - [Architecture](../architecture.md) - [Working concept](../working-concept.md) - [Requirements trace](../requirements-trace.md) - [HMI](SWC-CDC-HMI.md), [VSTATE](SWC-CDC-VSTATE.md), [NAV](SWC-CDC-NAV.md) - domain context: [Infotainment and Cockpit Domain](../../../book/02-domains/infotainment/README.md), [Connectivity Domain](../../../book/02-domains/connectivity/README.md).
> **Conventions:** **normative** = standard or regulation; **vendor** = supplier/OEM claim; **assumption** = engineering estimate; *(illustrative)* = example value not sourced from a standard. All URLs accessed 2026-12-25.

## 1. Purpose and Responsibilities

`SWC-CDC-AUDIO` owns the cockpit audio path of `ECU-IVI-CDC`. It arbitrates audio focus, routes and mixes media, navigation prompts, phone/voice, notification and warning audio, controls the external amplifier over the Automotive Audio Bus (A2B), drives the safety chime path, generates AVAS sound where the OEM allocates AVAS to the cockpit controller, runs active noise cancellation (ANC) on variants that fit it, and enforces microphone privacy.

The safety-critical chime function is split by design: `SWC-CDC-AUDIO` accepts chime requests, arbitrates priority and normally plays them; if the QM audio service, A2B link or amplifier control path is unavailable or too slow, the safety island triggers the safety chime through its own certified audio path. `SWC-CDC-AUDIO` explicitly does **not** own: vehicle signal acquisition (`SWC-CDC-VSTATE`), warning decision logic (`SWC-CDC-HMI` / body / ADAS), amplifier and speaker hardware, the cellular voice modem or eCall state machine (connectivity TCU), or the final acoustic tuning of the vehicle.

## 2. Ports and Interfaces

### Required Ports (inputs)

| Port | Interface / Data Type | Provider | Period / Event | Notes |
|---|---|---|---|---|
| `IF-CDC-AUDIO-001` `ChimeRequest` | `ChimeRequestType` (requestId, chimeId, priority, deadlineMs, cancelFlag) | `SWC-CDC-HMI` (`IF-CDC-HMI-003`) | Event | Acknowledge within 50 ms *(illustrative)*; safety priority escalates to the safety island on timeout |
| `IF-CDC-AUDIO-002` `SafetyChimeTrigger` | `SafetyChimeType` (chimeId, urgency, requestId) | Safety island, or VSTATE-derived warning trigger | Event | Dedicated channel, independent of `VM-AUDIO`; the safety island generates the audio if the QM path fails |
| `IF-CDC-AUDIO-003` `AudioFocusRequest` | `AudioFocusRequestType` (clientId, streamType, priority, durationHint) | Media, phone, navigation, voice-assistant apps via the audio guest | Event | Focus loss, transient duck and permanent loss callbacks |
| `IF-CDC-AUDIO-005` `AmplifierStatus` | `AmplifierStatusType` (temperature, supply, channelFaults[], muteState, nodeStatus) | External amplifier over A2B/I2C control channel | 100 ms *(illustrative)* | Fault flags trigger mute/degrade and DTC |
| `IF-CDC-AUDIO-006` `VoiceCallAudio` | `VoiceCallAudioType` (callId, state, direction, uplink/downlink stream, priority) | Connectivity TCU (phone, eCall, voice) | Event and stream | Echo-cancelled mic and speaker path; eCall has highest call priority |
| `IF-CDC-AUDIO-007` `AncSensorInput` | `AncFrameType` (accelerometer and error-microphone samples, sample index) | ANC accelerometers and error microphones via A2B | Continuous frames | Only fitted on ANC variants; time-aligned with output frames |
| `IF-CDC-AUDIO-008` `AvasTrigger` | `AvasStateType` (vehicleSpeedKph, gear, ready, avasRequested, validity) | `SWC-CDC-VSTATE` | 20 ms | Only used where AVAS is allocated to the cockpit |
| `IF-CDC-AUDIO-009` `MicPrivacyControl` | `MicPrivacyType` (muteRequest, activeSessionId, indicatorState) | HMI, physical mic mute switch | Event | Hardware mute dominates software; in-use indicator follows actual capture state |
| `IF-CDC-AUDIO-010` `DiagRequest` | UDS request/response (0x22, 0x2E, 0x31, 0x19) | Diagnostic tester via DoIP or CAN gateway | Event | Test-tone routine (0x31) only at standstill and with security access |
| `IF-CDC-AUDIO-011` `MediaStreamInput` | `AudioStreamType` (streamId, channels, sampleRate, encoded or PCM frames) | Media and phone-projection apps via `VM-IVI` | Continuous stream | Bounded buffers; overflow drops frames, never blocks control tasks |

### Provided Ports (outputs)

| Port | Interface / Data Type | Consumer | Period / Event | Notes |
|---|---|---|---|---|
| `IF-CDC-AUDIO-004` `AudioBusControl` | `A2bConfigType` (nodeId, tdmSlotMap, gain, mute) | A2B transceiver and amplifier control interface | Event and 1 s supervision | Node discovery, TDM slot assignment; mute first, unmute after clock stable |
| `IF-CDC-AUDIO-012` `AudioFeedback` | `AudioAckType` (requestId, accepted, played, reason) | `SWC-CDC-HMI` (`IF-CDC-HMI-011`) | Event | Acknowledgement or rejection of each chime request |
| `IF-CDC-AUDIO-013` `AudioStreamOutput` | `AudioChannelFrameType` (mixed channel samples, frame counter, timestamp) | Amplifier via TDM/A2B | Continuous frames | Limiter active; channel mapping per variant; safety chimes included when service path is healthy |
| `IF-CDC-AUDIO-014` `AvasOutput` | `AvasOutputType` (sound profile, level, active, validity) | AVAS amplifier/speaker or A2B channel | Continuous while active | Only where AVAS is in scope; output supervision reports open/short |
| `IF-CDC-AUDIO-015` `AudioState` | `AudioStateType` (activeSource, focusOwner, duckingState, ampStatus, micActive, degradedFlags) | HMI, VSTATE, diagnostics | Event and 100 ms | Privacy indicator and audio-availability UI derive from this state |
| `IF-CDC-AUDIO-016` `AncOutput` | `AncOutputType` (anti-noise channel samples, frame counter) | Amplifier/DSP anti-noise channels | Continuous frames | Disabled without affecting chimes or media when invalid |

### Data Types

| Data type | Key fields | Validity / safety notes |
|---|---|---|
| `ChimeRequestType` | `requestId`, `chimeId`, `priority` (safety, warning, info), `deadlineMs`, `cancelFlag` | Safety requests carry a hard deadline and trigger the safety-island fallback when missed |
| `AudioFocusRequestType` | `clientId`, `streamType` (media, voice, navigation, prompt, emergency), `priority`, `durationHint` | Only authorised clients are accepted; focus loss is always notified |
| `AudioStateType` | `activeSource`, `focusOwner`, `duckingPercent`, `ampStatus`, `micActive`, `degradedFlags`, `timestamp` | `micActive` reflects the actual capture path, not the request flag |
| `A2bConfigType` | `nodeId`, `tdmSlot`, `sampleRate`, `gain`, `mute`, `configCrc` | Configuration read back and checked; superframe counter supervised |
| `AmplifierStatusType` | `channelFaults[]`, `temperatureC`, `supplyVoltage`, `muteState`, `nodeStatus` | Channel faults lead to mute/degrade and DTC |
| `AncFrameType` / `AncOutputType` | sample arrays, frame index, timestamp, validity | Fixed latency alignment; invalid frames stop ANC |
| `AvasStateType` / `AvasOutputType` | speed, gear, ready, active, profile, level, validity | Active at low speed and when speed is invalid (conservative) |
| `MicPrivacyType` | `muteRequest`, `activeSessionId`, `indicatorState` | Physical mute overrides software session; indicator cannot be spoofed by QM apps |

## 3. Internal Behaviour and State Machine

The state machine below is the audio focus and routing mode of the QM audio service. The safety-island chime path is deliberately **outside** this state machine: even in `Fault`, or while `VM-AUDIO` is down, the safety island can trigger a safety chime through its direct amplifier/DSP path.

```mermaid
stateDiagram-v2
    [*] --> Init
    Init --> Idle: audio bus and amplifier ready
    Idle --> Media: media focus granted
    Media --> Prompt: prompt focus granted
    Prompt --> Media: prompt finished
    Media --> Call: call focus granted
    Prompt --> Call: call focus granted
    Call --> Media: call ended
    Media --> Emergency: emergency call request
    Prompt --> Emergency: emergency call request
    Call --> Emergency: emergency call request
    Emergency --> Idle: emergency call ended
    Idle --> SafetyChime: safety chime request
    Media --> SafetyChime: safety chime request
    Prompt --> SafetyChime: safety chime request
    Call --> SafetyChime: safety chime request
    Emergency --> SafetyChime: safety chime request
    SafetyChime --> Idle: chime finished
    Idle --> Fault: amplifier or bus fault
    Media --> Fault: amplifier or bus fault
    Prompt --> Fault: amplifier or bus fault
    Call --> Fault: amplifier or bus fault
    Emergency --> Fault: amplifier or bus fault
    SafetyChime --> Fault: amplifier or bus fault
    Fault --> Init: fault cleared and reinit
```

**Priority and debounce rules:** safety chime > emergency call > warning/prompt > phone/voice > media > background notifications. Focus changes are processed within one 10 ms routing cycle *(illustrative)*; chime requests are acknowledged within 50 ms *(illustrative)*; amplifier unmute is delayed until the A2B clock and node configuration are stable; the audio limiter prevents clipping when two sources overlap. On preemption, media is ducked or paused and resumed from the same position after the higher-priority source ends.

**Latency budgets *(illustrative)*:** media/voice path end-to-end under 50 ms; warning chime from request to audible output under 100 ms through the service path and under 100 ms through the safety-island fallback; ANC loop latency within the configured audio frame budget.

## 4. Sequence Diagram

The sequence shows an emergency call audio pre-emption with a safety chime interrupting the call. It is an illustrative sequence consistent with the priority rules in section 3; eCall audio itself is owned by the connectivity domain (see [connectivity README](../../../book/02-domains/connectivity/README.md)).

```mermaid
sequenceDiagram
    participant TCU as Connectivity TCU
    participant AUD as SWC-CDC-AUDIO
    participant APP as Media app
    participant HMI as SWC-CDC-HMI
    participant SI as Safety island
    participant AMP as Amplifier
    TCU->>AUD: EmergencyCallAudio request and stream
    AUD->>APP: Revoke media focus with duck
    AUD->>HMI: AudioState emergency call active
    AUD->>AMP: Route microphone uplink and speaker downlink
    AMP-->>AUD: Amplifier status and channel health
    SI->>AUD: Safety chime trigger during call
    AUD->>AMP: Mix safety chime above call audio
    AMP-->>AUD: Chime played acknowledgement
    AUD->>HMI: AudioFeedback chime played
    TCU->>AUD: Emergency call ended
    AUD->>AMP: Restore default routing and gains
    AUD->>APP: Restore media focus
    AUD->>HMI: AudioState idle or media active
```

## 5. Use Cases

| Use Case | Actor(s) | Trigger | Main Flow | Alternative / Fault Path | Postcondition |
|---|---|---|---|---|---|
| `UC-CDC-AUDIO-001` Play warning chime with priority over media | HMI, AUDIO, amplifier | `ChimeRequest` with warning or safety priority while media plays | Validate request -> acknowledge -> duck or pause media -> mix chime at priority -> play to amplifier -> report played -> restore media | Simultaneous requests -> highest priority first; missing sample or no ack -> safety island fallback for safety priority; DTC | Chime audible and visible pairing preserved; `SCN-CDC-AUDIO-001`, `SCN-CDC-AUDIO-002` |
| `UC-CDC-AUDIO-002` Route safety chime when QM audio is unavailable | HMI, safety island, amplifier | Safety warning while `VM-AUDIO` is hung, A2B control fails, or chime ack times out | HMI sends request -> no acknowledgement within 50 ms or heartbeat stale -> safety island drives safety chime via dedicated path -> DTC stored -> audio service restarted | Amplifier muted or channel fault -> safety island selects working path; unrecoverable hardware fault -> driver warning via telltale and DTC | Safety chime is delivered through the independent path; `SCN-CDC-AUDIO-002`, `SCN-CDC-AUDIO-004` |
| `UC-CDC-AUDIO-003` Handle hands-free phone call | TCU, phone app, AUDIO, microphone | Incoming call accepted or outgoing call started | Request call focus -> pause media -> route microphone and call audio -> enable echo cancellation -> show mic-in-use indicator -> resume media on call end | Link drop or microphone unavailable -> end or reroute call gracefully, DTC; second call waiting handled by priority | Clear call audio, media resumes, privacy indicator accurate; `SCN-CDC-AUDIO-007`, `SCN-CDC-AUDIO-010` |
| `UC-CDC-AUDIO-004` Initialise amplifier and audio bus at startup | AUDIO, A2B nodes, amplifier | Power-on or restart after fault | Hold amplifier muted -> discover A2B nodes -> configure TDM slots and gains -> verify clock and configuration -> unmute pop-free -> publish `AudioState` ready | Node missing, config read-back mismatch, supply dip -> stay muted, retry, DTC, degrade audio | Amplifier and bus ready without pops; `SCN-CDC-AUDIO-003` |
| `UC-CDC-AUDIO-005` Run audio diagnostic test tone | Diagnostic tester, AUDIO, amplifier | UDS RoutineControl 0x31 test tone at standstill | Check session and security access -> confirm standstill -> mute other sources -> play test tone per channel -> measure response or rely on amplifier status -> return result -> restore audio | Request while moving or unauthenticated -> rejected; channel open/short found -> DTC and result reported | Audio path verified and any channel fault recorded; `SCN-CDC-AUDIO-009` |
| `UC-CDC-AUDIO-006` Emit AVAS sound at low speed | VSTATE, AUDIO, AVAS output | EV variant; ready and speed below the AVAS threshold | Validate speed and ready -> start AVAS profile at low speed -> vary level with speed -> supervise output -> report status | Output open/short -> DTC and telltale request; speed invalid -> keep conservative low-speed AVAS profile | Pedestrian warning sound active when required; `SCN-CDC-AUDIO-006` |
| `UC-CDC-AUDIO-007` Pre-empt audio for emergency call | TCU, AUDIO, amplifier, safety island | eCall or emergency call audio request | Grant emergency priority below safety chime -> mute or duck all other outputs -> route mic and speakers -> keep path until call ends -> safety chime may interrupt | TCU link loss, mic failure, amp channel fault -> attempt redundant path, report failure to HMI/TCU; call end restores defaults | Emergency call audio path available and prioritised; `SCN-CDC-AUDIO-011` |

## 6. Requirements

| ID | Title / Requirement | Rationale | ASIL | Source | Verification | Linked Scenarios | Status |
|---|---|---|---|---|---|---|---|
| `REQ-CDC-AUDIO-001` | **Audio routing and priority mixing** - The SWC shall route and mix audio sources according to the priority order safety chime, emergency call, warning/prompt, phone/voice, media, background, shall duck or pause lower-priority sources with a limiter, and shall restore the previous source and position when the higher-priority source ends. | Conflicting audio sources must not mask warnings or clip the output. | QM | Engineering assumption | HIL test, audio measurement, unit test of arbitration table | `SCN-CDC-AUDIO-001`, `SCN-CDC-AUDIO-007`, `SCN-CDC-AUDIO-011` | Draft |
| `REQ-CDC-AUDIO-002` | **Safety chime path via safety island** - The SWC and safety island shall ensure that a safety-critical chime is produced within 100 ms *(illustrative)* of the trigger through the certified safety-island path whenever the QM audio service, A2B control path or chime acknowledgement fails, independently of the infotainment guest and the QM audio mixer. | Safety warnings must be audible even when the infotainment audio stack fails. | B | `REQ-BODY-SYS-028`; [ISO 26262-6:2018](https://www.iso.org/standard/68388.html); engineering assumption | HIL fault injection, measured audio latency, FFI analysis | `SCN-CDC-AUDIO-002`, `SCN-CDC-AUDIO-004` | Draft |
| `REQ-CDC-AUDIO-003` | **Chime request arbitration and acknowledgement** - The SWC shall validate every `ChimeRequest`, acknowledge acceptance within 50 ms *(illustrative)*, suppress duplicates by request ID, support cancellation, order simultaneous requests by priority, and escalate safety-priority requests with no acknowledgement to the safety island. | Unacknowledged or duplicate chimes confuse the driver; escalation closes the failure gap. | QM (service); escalation to safety path in `REQ-CDC-AUDIO-002` | Engineering assumption; `REQ-BODY-SYS-028` | Unit test, HIL test, timing test | `SCN-CDC-AUDIO-001`, `SCN-CDC-AUDIO-002` | Draft |
| `REQ-CDC-AUDIO-004` | **Amplifier control and pop-free unmute** - The SWC shall hold the amplifier muted during initialisation, verify A2B clock and configuration by read-back before unmuting, perform pop-free mute/unmute, mute outputs on shutdown or fault, and store a DTC on amplifier control failure. | Pops and uncontrolled output during startup or faults disturb occupants and can damage speakers. | QM | Engineering assumption | HIL test, audio pop measurement, fault injection | `SCN-CDC-AUDIO-003`, `SCN-CDC-AUDIO-009` | Draft |
| `REQ-CDC-AUDIO-005` | **A2B bus management and degradation** - The SWC shall discover A2B nodes, assign and verify TDM slots, supervise node status and error counters, detect link loss, fall back to the defined degraded routing, and store a DTC. | The audio bus is the single point of failure for microphones and the amplifier; link loss must be detected and degraded predictably. | QM (with safety-island fallback in `REQ-CDC-AUDIO-002`) | Engineering assumption; [ADI A2B](https://www.analog.com/en/solutions/a2b-automotive-audio-bus.html) | HIL fault injection, bus analyser test, unit test | `SCN-CDC-AUDIO-004` | Draft |
| `REQ-CDC-AUDIO-006` | **Active noise cancellation supervision** - Where ANC is fitted, the SWC shall generate anti-noise from accelerometer and error-microphone inputs within the configured latency budget, detect invalid or overloaded inputs, fade ANC out without pops when it fails, keep media and chimes unaffected, and store a DTC. | Road noise cancellation is a comfort function and must never interfere with warnings or stability. | QM | Engineering assumption | HIL test, acoustic measurement, fault injection | `SCN-CDC-AUDIO-005` | Draft |
| `REQ-CDC-AUDIO-007` | **AVAS sound output where allocated** - Where the OEM allocates AVAS to the cockpit controller, the SWC shall generate the AVAS sound profile from valid speed, gear and ready state, keep it active in the low-speed range required by UN R138, detect output faults, and request a driver indication on failure. | Quiet electric vehicles need an acoustic warning for pedestrians; the cockpit may be the sound source. | B (illustrative; regulatory function) | [UNECE R138 - Quiet road transport vehicles](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-138-uniform-provisions-approval-quiet-road); engineering assumption | HIL test, acoustic test, fault injection | `SCN-CDC-AUDIO-006` | Draft |
| `REQ-CDC-AUDIO-008` | **Phone and voice routing** - The SWC shall route microphone and call audio between the connectivity TCU and the amplifier, run echo cancellation and noise suppression, select the active microphone, duck media, and handle call waiting and link loss gracefully. | Hands-free audio must be clear and predictable and must not conflict with other sources. | QM | Engineering assumption; [connectivity README](../../../book/02-domains/connectivity/README.md) | HIL test, acoustic test, fault injection | `SCN-CDC-AUDIO-007`, `SCN-CDC-AUDIO-010`, `SCN-CDC-AUDIO-011` | Draft |
| `REQ-CDC-AUDIO-009` | **Media focus and playback control** - The SWC shall manage audio focus requests, pause and resume media on focus loss and regain, and prevent apps from bypassing the focus and volume rules. | A single focus policy avoids overlapping or stuck playback. | QM | Engineering assumption | Unit test, HIL test, compliance test | `SCN-CDC-AUDIO-001`, `SCN-CDC-AUDIO-007` | Draft |
| `REQ-CDC-AUDIO-010` | **Volume, balance and speed-dependent volume** - The SWC shall apply per-source volume, balance/fader, maximum output limits, an OEM-configured startup volume limit, and speed-dependent volume compensation from valid vehicle speed, holding or disabling compensation when speed is invalid. | Volume limits protect hearing and preserve driver awareness; compensation must not misbehave on invalid data. | QM | Engineering assumption | HIL test, boundary test, fault injection | `SCN-CDC-AUDIO-008` | Draft |
| `REQ-CDC-AUDIO-011` | **Audio diagnostics** - The SWC shall detect amplifier channel open/short/over-temperature, A2B link loss and microphone faults, store DTCs with context, expose audio status by DID, and support a test-tone routine (UDS 0x31) only at standstill with security access. | Audio failures must be serviceable and test routines must not be abused while driving. | QM | `REQ-BODY-SYS-012`; `REQ-BODY-SYS-013`; [ISO 14229-1:2026](https://www.iso.org/standard/87962.html); engineering assumption | Diagnostic conformance test, HIL test, fault injection | `SCN-CDC-AUDIO-003`, `SCN-CDC-AUDIO-004`, `SCN-CDC-AUDIO-006`, `SCN-CDC-AUDIO-009` | Draft |
| `REQ-CDC-AUDIO-012` | **Microphone privacy** - The SWC shall activate a microphone only for an authorised call, voice or recording session, honour the physical mute switch over software, drive the microphone-in-use indicator from the actual capture state, reject unauthorised access attempts and log them. | Unauthorised microphone capture is a privacy and security harm. | QM (security and privacy relevant) | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html); [UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security); engineering assumption | Security test, penetration test, HIL test | `SCN-CDC-AUDIO-010`, `SCN-CDC-AUDIO-007` | Draft |
| `REQ-CDC-AUDIO-013` | **Emergency call audio pre-emption** - On an eCall or emergency call audio request from the connectivity TCU, the SWC shall give the call priority below safety chimes only, mute or duck all other audio, route microphone and speakers, hold the path until the call ends, and report path health to the TCU and HMI. | Emergency call audio must not be blocked by infotainment audio. | B (illustrative; inherited from eCall safety relevance) | [UNECE R144 - Accident Emergency Call Systems](https://www.unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/2018/R144e.pdf); [connectivity README](../../../book/02-domains/connectivity/README.md) | HIL test, fault injection, audio path measurement | `SCN-CDC-AUDIO-011` | Draft |

### Scenario Records

#### SCN-CDC-AUDIO-001 - Media with navigation prompt and safety chime

- **Scenario ID:** SCN-CDC-AUDIO-001
- **Title:** Media with navigation prompt and safety chime
- **Preconditions:** Media is playing at moderate volume; navigation prompt and a safety-priority chime request arrive close together.
- **Trigger:** `ChimeRequest` with safety priority while media plays.
- **Expected Behavior:** Given overlapping audio sources, when the safety chime is requested, then the SWC acknowledges within 50 ms *(illustrative)*, ducks or pauses media, plays the chime without clipping, then plays the navigation prompt, and resumes media at the previous position and volume.
- **Fault Injection:** Simultaneous chime requests; very loud media; chime sample missing; rapid focus changes.
- **Recovery:** Missing safety sample triggers the safety-island backup tone and a DTC; after higher-priority sources end, the original media focus is restored.
- **Linked Requirements:** `REQ-CDC-AUDIO-001`, `REQ-CDC-AUDIO-003`, `REQ-CDC-AUDIO-009`

#### SCN-CDC-AUDIO-002 - QM audio service hang and safety chime fallback

- **Scenario ID:** SCN-CDC-AUDIO-002
- **Title:** QM audio service hang and safety chime fallback
- **Preconditions:** State `Driving`; a safety-relevant warning is active; `VM-AUDIO` hangs or its heartbeat is lost.
- **Trigger:** HMI sends a safety chime request; no acknowledgement arrives within 50 ms *(illustrative)* or the audio heartbeat is stale.
- **Expected Behavior:** Given the QM audio service is unavailable, when the safety chime is required, then the safety island triggers the safety chime through its dedicated path within 100 ms *(illustrative)*, HMI shows the matching notification, media is silenced and a DTC is stored.
- **Fault Injection:** `VM-AUDIO` hang; A2B control channel loss; amplifier left in mute; SOME/IP request timeout.
- **Recovery:** `VM-AUDIO` restarts and reinitialises amplifier and bus; subsequent chimes use the service path; the DTC records the fallback occurrence.
- **Linked Requirements:** `REQ-CDC-AUDIO-002`, `REQ-CDC-AUDIO-003`

#### SCN-CDC-AUDIO-003 - Amplifier start-up and fault reaction

- **Scenario ID:** SCN-CDC-AUDIO-003
- **Title:** Amplifier start-up and fault reaction
- **Preconditions:** Power-on; amplifier and A2B nodes connected; `VM-AUDIO` starting.
- **Trigger:** Audio initialisation starts; later the amplifier reports over-temperature or a channel short during playback.
- **Expected Behavior:** Given initialisation, when the audio service starts, then the amplifier stays muted until clock and configuration read-back pass, then unmutes pop-free; when a channel fault is reported, the SWC mutes or reduces the affected output, stores a DTC, informs HMI, and keeps the safety chime path available through working channels.
- **Fault Injection:** Amplifier not responding; shorted speaker channel; supply dip during unmute; configuration read-back mismatch.
- **Recovery:** After the fault clears and the amplifier re-initialises, audio resumes with the DTC healed after the configured healing cycles.
- **Linked Requirements:** `REQ-CDC-AUDIO-004`, `REQ-CDC-AUDIO-011`

#### SCN-CDC-AUDIO-004 - A2B link loss

- **Scenario ID:** SCN-CDC-AUDIO-004
- **Title:** A2B link loss
- **Preconditions:** Media is playing; the A2B ring includes the amplifier, microphones and ANC sensors.
- **Trigger:** The A2B link drops because of a cable fault or loss of power at a node.
- **Expected Behavior:** Given the audio bus fails, when the link loss is detected, then the SWC stops affected outputs, publishes an audio-degraded state, stores a DTC, and the safety chime remains available through the safety-island path; HMI indicates audio is unavailable.
- **Fault Injection:** Mid-stream link loss; one node bypassed while others remain; error-counter burst; superframe counter jump.
- **Recovery:** After the link is restored, nodes are rediscovered and configured, audio resumes and the DTC heals.
- **Linked Requirements:** `REQ-CDC-AUDIO-002`, `REQ-CDC-AUDIO-005`, `REQ-CDC-AUDIO-011`

#### SCN-CDC-AUDIO-005 - ANC failure without affecting warnings

- **Scenario ID:** SCN-CDC-AUDIO-005
- **Title:** ANC failure without affecting warnings
- **Preconditions:** ANC variant; vehicle driving; ANC active and stable.
- **Trigger:** An accelerometer input becomes invalid or the ANC computation misses its frame deadline.
- **Expected Behavior:** Given the ANC fault, when the frame is missed or the sensor invalid, then the SWC fades ANC out smoothly within the configured limit, keeps media, calls and chimes unaffected, stores a DTC, and may report ANC unavailable to HMI.
- **Fault Injection:** Sensor loss; DSP overload; clipping feedback oscillation; output frame counter discontinuity.
- **Recovery:** When valid inputs return and the loop re-initialises, ANC resumes; repeated failures keep ANC disabled with a DTC.
- **Linked Requirements:** `REQ-CDC-AUDIO-006`

#### SCN-CDC-AUDIO-006 - AVAS output at low speed and output fault

- **Scenario ID:** SCN-CDC-AUDIO-006
- **Title:** AVAS output at low speed and output fault
- **Preconditions:** EV variant with AVAS allocated to the cockpit controller; vehicle ready; speed below the R138 low-speed range.
- **Trigger:** Vehicle starts moving; later the AVAS output channel reports an open circuit.
- **Expected Behavior:** Given the vehicle is ready and moving slowly, when the AVAS trigger is active, then the SWC generates the required sound profile for the speed range; when the output fault is detected, it stores a DTC, sends a driver indication request to HMI and tries the configured fallback output; speed invalid keeps a conservative low-speed AVAS profile active.
- **Fault Injection:** Speaker open circuit; amplifier channel fault; invalid speed; AVAS disabled by a malformed request.
- **Recovery:** After the output fault clears, AVAS resumes; unauthorised disable requests are rejected.
- **Linked Requirements:** `REQ-CDC-AUDIO-007`, `REQ-CDC-AUDIO-011`

#### SCN-CDC-AUDIO-007 - Phone call arrives, media ducks, call ends

- **Scenario ID:** SCN-CDC-AUDIO-007
- **Title:** Phone call arrives, media ducks, call ends
- **Preconditions:** Media playing through phone projection; phone paired with the TCU; microphone privacy allows a call session.
- **Trigger:** Incoming call is accepted.
- **Expected Behavior:** Given a call starts, when the call focus is granted, then media pauses, call audio is routed through the amplifier with echo cancellation on the selected microphone, the microphone-in-use indicator turns on, and media resumes at the previous volume after the call ends.
- **Fault Injection:** TCU link drop; microphone unavailable; second incoming call; media app keeps requesting focus.
- **Recovery:** A link drop ends the call gracefully and resumes media with a DTC; an unavailable microphone selects the next configured microphone or reports call audio degraded.
- **Linked Requirements:** `REQ-CDC-AUDIO-001`, `REQ-CDC-AUDIO-008`, `REQ-CDC-AUDIO-009`

#### SCN-CDC-AUDIO-008 - Volume limit and speed-dependent volume with invalid speed

- **Scenario ID:** SCN-CDC-AUDIO-008
- **Title:** Volume limit and speed-dependent volume with invalid speed
- **Preconditions:** Active audio; loud volume setting stored from the previous session; valid speed.
- **Trigger:** ECU restarts (startup volume limit), vehicle accelerates (speed-dependent volume), then speed becomes invalid.
- **Expected Behavior:** Given a restart, when audio starts, then volume is capped at the OEM-configured safe startup level; while accelerating, compensation rises with valid speed within maximum limits; when speed is invalid, compensation is held or disabled without exceeding limits.
- **Fault Injection:** Speed timeout; app requests volume above maximum; volume key stuck; speed implausibly high.
- **Recovery:** Valid speed restores speed-dependent compensation; maximum and startup limits are always enforced; stuck key is ignored with a DTC.
- **Linked Requirements:** `REQ-CDC-AUDIO-010`

#### SCN-CDC-AUDIO-009 - Diagnostic test tone and unauthorised routine

- **Scenario ID:** SCN-CDC-AUDIO-009
- **Title:** Diagnostic test tone and unauthorised routine
- **Preconditions:** Vehicle `Parked`; diagnostic session active; tester authenticated.
- **Trigger:** Tester starts RoutineControl (0x31) test tone channel by channel; a speaker open circuit is present on one channel; later an unauthenticated request is sent while driving.
- **Expected Behavior:** Given the vehicle is parked and the tester is authorised, when the test tone runs, then the tone is routed per channel and the open circuit is detected and stored as a DTC; a request while driving or without security access is rejected and logged.
- **Fault Injection:** Open or short speaker; test tone while moving; unauthorised routine request; test tone timeout.
- **Recovery:** The routine stops after its timeout, normal audio configuration is restored, and the DTC remains available for readout.
- **Linked Requirements:** `REQ-CDC-AUDIO-004`, `REQ-CDC-AUDIO-011`

#### SCN-CDC-AUDIO-010 - Microphone privacy violation attempt

- **Scenario ID:** SCN-CDC-AUDIO-010
- **Title:** Microphone privacy violation attempt
- **Preconditions:** No call, voice or recording session active; hardware microphone mute switch is engaged.
- **Trigger:** A QM application requests microphone access outside an authorised session and later tries to access the audio device directly.
- **Expected Behavior:** Given no authorised session exists, when the request arrives, then it is denied, no audio is captured, the in-use indicator stays off and a security event is logged; when a legitimate session starts and the physical mute is released, only then does capture begin and the indicator turn on.
- **Fault Injection:** Spoofed session identity; direct device access; replayed authorisation token; mute switch bypass attempt.
- **Recovery:** Only a new legitimate session can activate the microphone; repeated violations terminate the offending application and retain the security event.
- **Linked Requirements:** `REQ-CDC-AUDIO-008`, `REQ-CDC-AUDIO-012`

#### SCN-CDC-AUDIO-011 - Emergency call audio pre-emption

- **Scenario ID:** SCN-CDC-AUDIO-011
- **Title:** Emergency call audio pre-emption
- **Preconditions:** State `Driving`; media and navigation active; an eCall is triggered by the connectivity TCU.
- **Trigger:** TCU sends an emergency call audio request and audio stream.
- **Expected Behavior:** Given the emergency call request, when it is received, then the SWC immediately mutes or ducks media and navigation prompts, grants emergency call priority below safety chimes only, routes microphone and speaker audio, holds the path until the call ends, and allows a safety chime to interrupt it; after the call ends, the previous media focus is restored.
- **Fault Injection:** TCU link drop during the call; microphone failure; safety chime during the call; amplifier channel fault; call end message lost.
- **Recovery:** Path failure is reported to TCU and HMI, a redundant microphone or speaker path is selected if available, and a call-end timeout restores default routing with a DTC.
- **Linked Requirements:** `REQ-CDC-AUDIO-001`, `REQ-CDC-AUDIO-008`, `REQ-CDC-AUDIO-013`, `REQ-CDC-AUDIO-002`

## 7. Internal Data and Error Handling

- **Key state variables:** `audioMode` (`Init`, `Idle`, `Media`, `Prompt`, `Call`, `Emergency`, `SafetyChime`, `Fault`), `focusOwner`, `focusQueue[]`, `pendingChimes[]`, `chimeAckTimers[]`, `ampMuted`, `ampFaultMask`, `a2bNodeState[]`, `a2bErrorCounters[]`, `ancEnabled`, `ancFaultCount`, `micCaptureActive`, `micMutePhysical`, `activeSessionId`, `startupVolumeLimitActive`.
- **Validity flags:** `speedValid` gates speed-dependent volume and AVAS conservative mode; `ampStatusValid` gates unmute; `a2bConfigValid` gates audio streams; `ancInputValid` gates ANC.
- **Duplicate suppression:** chime requests are keyed by `requestId`; a repeated `requestId` is acknowledged but not replayed within the deduplication window *(illustrative 2 s)*.

| Fault | Detection | Reaction | Safe default | DTC class |
|---|---|---|---|---|
| QM audio service hang or crash | Heartbeat loss; chime acknowledgement timeout | Safety island triggers safety chime; restart `VM-AUDIO` | Safety chime path independent of QM | Platform / audio |
| Chime request not acknowledged | 50 ms ack timer | Escalate safety-priority chimes to safety island; keep notification | Safety-island chime or backup tone | Audio / communication |
| Amplifier channel fault or over-temperature | `AmplifierStatus` flags; test-tone response | Mute or attenuate affected channels, inform HMI, DTC | Working channels only; chime path kept on healthy path | Audio |
| A2B link or node loss | Error counters, superframe counter, node status | Stop affected streams, publish degraded state, DTC | No media; safety chime via safety path | Communication / audio |
| ANC input invalid or overload | Frame validity, deadline and clipping monitor | Fade ANC out, disable loop, DTC | ANC off, media and chimes unaffected | Audio / performance |
| AVAS output fault | Output monitoring, amplifier status | DTC, request telltale, try fallback output | Conservative AVAS profile if speed invalid | Audio / regulatory |
| Microphone access without session | Session check, hardware mute state, device access control | Deny, log security event, terminate repeated offender | Microphone physically and logically off | Security / privacy |
| Emergency call path fault | TCU link status, mic and speaker path checks | Report to TCU/HMI, select redundant path, DTC | Keep call priority; no media pre-emption loss | Audio / communication |
| Invalid or missing speed | VehicleState validity flag | Freeze or disable speed-dependent volume; keep AVAS conservative low-speed profile | Last valid volume compensation; AVAS on | Communication |

## 8. Scheduling and Resource Notes

All budgets are **engineering assumptions (illustrative)**.

| Task / thread | Period or trigger | WCET budget | Placement | Notes |
|---|---|---|---|---|
| Audio routing and focus arbitration | 10 ms and event | 2 ms | `VM-AUDIO`, real-time priority | Lock-free snapshot of focus state; bounded queue |
| Chime supervision and timer handling | 10 ms and event | 1 ms | `VM-AUDIO`; mirrored in safety-island task | Tracks 50 ms ack deadlines |
| Audio mixing and stream processing | Audio frame 10 ms *(illustrative)* | within frame budget | `VM-AUDIO` DSP or hardware mixer | Limiter and ducking per priority; no dynamic allocation |
| A2B supervision and amplifier control | 100 ms and event | 2 ms | `VM-AUDIO` | Read-back verification; error counters |
| ANC loop | Audio frame (1-10 ms class) | within frame budget | Audio DSP / `VM-AUDIO` real-time thread | Fixed latency; fail-silent on miss |
| AVAS generation | 20 ms | 2 ms | `VM-AUDIO` or dedicated audio DSP | Supervised output |
| Emergency call routing | Event | 5 ms | `VM-AUDIO` high-priority event | Hard latency target for mute/duck |
| Diagnostics and DTC | Event / 100 ms | 5 ms | `VM-AUDIO` | Runs outside the audio frame critical path |

Memory and bandwidth *(illustrative)*: audio buffers are pre-allocated per stream; no heap allocation in the mixing path; A2B superframe bandwidth budgeted for amplifier, microphones, ANC sensors and AVAS with at least 20 percent headroom.

## 9. Verification

- **Unit tests:** focus arbitration table, chime deduplication and timers, limiter math, mute/unmute state machine, A2B counter checks, ANC validity logic, AVAS profile selection, privacy gating.
- **Interface tests:** `ChimeRequest`/`AudioFeedback` timing, focus request contracts, TCU voice-call stream, amplifier status handling, A2B configuration read-back, UDS 0x31 routine.
- **Integration and HIL tests:** priority mixing with simultaneous sources; safety chime fallback with `VM-AUDIO` hung and with A2B link loss; amplifier pop and fault tests; emergency call pre-emption; privacy attack tests; AVAS acoustic and fault tests.
- **Acoustic measurement:** chime latency and level, media path distortion, echo cancellation, ANC attenuation and fade-out behaviour, AVAS low-speed profile.
- **Fault injection:** heartbeat loss, missed deadlines, invalid sensor frames, configuration mismatch, supply dips, open/short speaker and microphone lines, malformed network requests.
- **Coverage expectations:** ASIL B units (safety chime path, emergency call path) require requirements-based, interface, fault-injection and structural coverage evidence per ISO 26262-6:2018 ([ISO 26262-6](https://www.iso.org/standard/68388.html), accessed 2026-12-25); QM units follow project test guidelines.

## 10. Traceability

| Upstream requirement | This SWC requirement | Scenario | Test (proposed ID) |
|---|---|---|---|
| Engineering assumption | `REQ-CDC-AUDIO-001` | `SCN-CDC-AUDIO-001`, `SCN-CDC-AUDIO-007`, `SCN-CDC-AUDIO-011` | `UT-CDC-AUDIO-001`, `HIL-CDC-AUDIO-001` |
| `REQ-BODY-SYS-028` | `REQ-CDC-AUDIO-002` | `SCN-CDC-AUDIO-002`, `SCN-CDC-AUDIO-004` | `HIL-CDC-AUDIO-002`, `PERF-CDC-AUDIO-001`, `FIT-CDC-AUDIO-001` |
| `REQ-BODY-SYS-028` | `REQ-CDC-AUDIO-003` | `SCN-CDC-AUDIO-001`, `SCN-CDC-AUDIO-002` | `UT-CDC-AUDIO-002`, `HIL-CDC-AUDIO-003` |
| Engineering assumption | `REQ-CDC-AUDIO-004` | `SCN-CDC-AUDIO-003`, `SCN-CDC-AUDIO-009` | `HIL-CDC-AUDIO-004`, `UT-CDC-AUDIO-003` |
| Engineering assumption | `REQ-CDC-AUDIO-005` | `SCN-CDC-AUDIO-004` | `HIL-CDC-AUDIO-005`, `IT-CDC-AUDIO-001` |
| Engineering assumption | `REQ-CDC-AUDIO-006` | `SCN-CDC-AUDIO-005` | `HIL-CDC-AUDIO-006`, `ACO-CDC-AUDIO-001` |
| UN R138 (where AVAS allocated) | `REQ-CDC-AUDIO-007` | `SCN-CDC-AUDIO-006` | `HIL-CDC-AUDIO-007`, `ACO-CDC-AUDIO-002` |
| `REQ-BODY-SYS-020` (valid speed) | `REQ-CDC-AUDIO-008` | `SCN-CDC-AUDIO-007`, `SCN-CDC-AUDIO-010`, `SCN-CDC-AUDIO-011` | `UT-CDC-AUDIO-004`, `HIL-CDC-AUDIO-008` |
| Engineering assumption | `REQ-CDC-AUDIO-009` | `SCN-CDC-AUDIO-001`, `SCN-CDC-AUDIO-007` | `UT-CDC-AUDIO-005`, `HIL-CDC-AUDIO-009` |
| Engineering assumption | `REQ-CDC-AUDIO-010` | `SCN-CDC-AUDIO-008` | `HIL-CDC-AUDIO-010` |
| `REQ-BODY-SYS-012`, `REQ-BODY-SYS-013` | `REQ-CDC-AUDIO-011` | `SCN-CDC-AUDIO-003`, `SCN-CDC-AUDIO-004`, `SCN-CDC-AUDIO-006`, `SCN-CDC-AUDIO-009` | `DIAG-CDC-AUDIO-001`, `HIL-CDC-AUDIO-011` |
| `REQ-BODY-SYS-016` (security process) | `REQ-CDC-AUDIO-012` | `SCN-CDC-AUDIO-010`, `SCN-CDC-AUDIO-007` | `PEN-CDC-AUDIO-001`, `SEC-CDC-AUDIO-001` |
| Connectivity eCall audio interface | `REQ-CDC-AUDIO-013` | `SCN-CDC-AUDIO-011` | `HIL-CDC-AUDIO-012`, `PERF-CDC-AUDIO-002` |

## 11. References

**Reality cross-check**

| Claim | Reality / source | Notes |
|---|---|---|
| Audio bus (A2B) connects microphones, sensors and amplifiers over a daisy-chained link | [Analog Devices A2B](https://www.analog.com/en/solutions/a2b-automotive-audio-bus.html) | Vendor technology page; accessed 2026-12-25. Other buses (Ethernet AVB/TSN, I2S/TDM) are valid alternatives. |
| AVAS is regulated for quiet road transport vehicles in UNECE markets | [UNECE R138](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-138-uniform-provisions-approval-quiet-road) | Normative; accessed 2026-12-25. OEM allocation determines whether the cockpit or a dedicated ECU generates the sound. |
| Emergency call systems have regulated in-vehicle requirements including audio | [UNECE R144](https://www.unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/2018/R144e.pdf) | Normative; accessed 2026-12-25. |
| Safety warnings can be produced through a safety-island path independent of the QM audio stack | [Qualcomm onQ](https://www.qualcomm.com/news/onq/2023/01/snapdragon-ride-flex-soc-central-compute-solution-bringing-software-defined-vehicle-vision-to-reality); [QNX Hypervisor for Safety](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety) | Vendor claims establishing feasibility; accessed 2026-12-25. Project-specific FFI evidence is still required. |
| Infotainment audio functions are QM while telltale/chime functions are safety-relevant | [UN R121](https://unece.org/sites/default/files/2023-01/R121r2a5e.pdf); [ISO 26262-6](https://www.iso.org/standard/68388.html) | Normative and repository baseline; accessed 2026-12-25. |

**Numbered references**

1. [Analog Devices - A2B Automotive Audio Bus](https://www.analog.com/en/solutions/a2b-automotive-audio-bus.html) (accessed 2026-12-25)
2. [UNECE - UN Regulation No. 138 (Quiet road transport vehicles)](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-138-uniform-provisions-approval-quiet-road) (accessed 2026-12-25)
3. [UNECE - UN Regulation No. 144 (Accident Emergency Call Systems)](https://www.unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/2018/R144e.pdf) (accessed 2026-12-25)
4. [UNECE - UN Regulation No. 121 (Identification of controls, tell-tales and indicators)](https://unece.org/sites/default/files/2023-01/R121r2a5e.pdf) (accessed 2026-12-25)
5. [UNECE - UN Regulation No. 155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) (accessed 2026-12-25)
6. [UNECE - UN Regulation No. 156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) (accessed 2026-12-25)
7. [ISO 14229-1:2026 - Unified diagnostic services - Application layer](https://www.iso.org/standard/87962.html) (accessed 2026-12-25)
8. [ISO 26262-6:2018 - Product development at the software level](https://www.iso.org/standard/68388.html) (accessed 2026-12-25)
9. [ISO/SAE 21434:2021 - Road vehicles - Cybersecurity engineering](https://www.iso.org/standard/70918.html) (accessed 2026-12-25)
10. [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform) (accessed 2026-12-25)
11. [Android Automotive OS](https://source.android.com/docs/automotive) (accessed 2026-12-25)
12. [Qualcomm onQ - Snapdragon Ride Flex SoC](https://www.qualcomm.com/news/onq/2023/01/snapdragon-ride-flex-soc-central-compute-solution-bringing-software-defined-vehicle-vision-to-reality) (accessed 2026-12-25)
13. [QNX Hypervisor for Safety](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety) (accessed 2026-12-25)
14. [Connectivity domain README (eCall, TCU audio)](../../../book/02-domains/connectivity/README.md)
