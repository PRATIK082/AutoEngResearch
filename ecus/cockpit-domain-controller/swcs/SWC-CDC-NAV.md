# SWC-CDC-NAV: Cockpit Navigation Services

<!-- Template: templates/swc-template.md -->

> **Status:** Draft for review (2026-12-25).
> **Runs on:** `ECU-IVI-CDC`, partition `VM-IVI` (Android Automotive OS or Linux/AGL, QM) with map rendering on the application GPU; advisory guidance only, no vehicle actuation.
> **Companion pages:** [ECU README](../README.md) - [Architecture](../architecture.md) - [Working concept](../working-concept.md) - [Requirements trace](../requirements-trace.md) - [HMI](SWC-CDC-HMI.md), [AUDIO](SWC-CDC-AUDIO.md), [VSTATE](SWC-CDC-VSTATE.md) - domain context: [Infotainment and Cockpit Domain](../../../book/02-domains/infotainment/README.md), [Connectivity Domain](../../../book/02-domains/connectivity/README.md), [Powertrain Domain](../../../book/02-domains/powertrain/README.md).
> **Conventions:** **normative** = standard or regulation; **vendor** = supplier/OEM claim; **assumption** = engineering estimate; *(illustrative)* = example value not sourced from a standard. All URLs accessed 2026-12-25.

## 1. Purpose and Responsibilities

`SWC-CDC-NAV` provides cockpit navigation services on `ECU-IVI-CDC`: it fuses GNSS fixes with dead-reckoning inputs (IMU, wheel speeds, vehicle motion), manages the local map store, renders the map, calculates routes and reroutes, publishes turn-by-turn guidance to the HMI, cluster and HUD, integrates EV charging planning with vehicle energy data, installs map updates, and enforces location privacy.

The component is **advisory**: guidance, range estimates and charging recommendations never command the powertrain, charging system or ADAS. `SWC-CDC-NAV` explicitly does **not**: own GNSS receiver or cellular hardware (connectivity TCU / on-board receiver), acquire vehicle signals or validate speed/standstill (`SWC-CDC-VSTATE`), decide ADAS warnings or actuation, supply map content, own the OTA update transport or update campaign (connectivity/OTA platform), or render safety telltales (`SWC-CDC-HMI` safety layer). Map rendering is a QM function; the safety layer of the HMI may overlay warnings and telltales above the map surface.

## 2. Ports and Interfaces

### Required Ports (inputs)

| Port | Interface / Data Type | Provider | Period / Event | Notes |
|---|---|---|---|---|
| `IF-CDC-NAV-001` `GnssFix` | `GnssFixType` (latitude, longitude, altitude, heading, speed, accuracy, fixQuality, timestamp) | Connectivity TCU or on-board GNSS receiver | 1 Hz and event *(illustrative)* | Fix older than 2 s *(illustrative)* is stale; quality and timestamp checked |
| `IF-CDC-NAV-002` `VehicleMotion` | `VehicleMotionType` (speed, wheel speeds, yaw rate, longitudinal and lateral acceleration, gear, validity) | `SWC-CDC-VSTATE` | 20 ms | Dead-reckoning input; invalid motion data stops dead reckoning and flags position degraded |
| `IF-CDC-NAV-004` `EvEnergyData` | `EnergyStateType` (socPercent, rangeKm, consumption, chargingActive, validity, sourceTimestamp) | `SWC-CDC-VSTATE` (`IF-CDC-VSTATE-012`) | 100 ms and on change | Stale or invalid data triggers conservative assumptions and a UI notice |
| `IF-CDC-NAV-005` `MapPackage` | `MapPackageType` (packageId, version, sizeBytes, signatureRef, installWindow, trigger) | OTA manager / connectivity TCU | Event | Package signature and integrity verified before installation |
| `IF-CDC-NAV-006` `MapStorage` | Local persistent storage (read, write, sync, slot switch, version) | Storage service / file system | Request/response | Two map slots (active and inactive); integrity metadata per slot |
| `IF-CDC-NAV-007` `UserDestination` | `DestinationRequestType` (destination, waypoints, routePreference, evPreference, searchQuery) | Driver via `SWC-CDC-HMI` | Event | Input is treated as untrusted text and validated; no actuation implied |
| `IF-CDC-NAV-008` `LocationConsent` | `ConsentStateType` (state, purpose, timestamp, sessionId) | Driver settings via `SWC-CDC-HMI` | Event | Precise position is shared off-board only with valid consent |
| `IF-CDC-NAV-009` `DiagRequest` | UDS request/response (0x22, 0x31) | Diagnostic tester via DoIP or CAN gateway | Event | Reads navigation DIDs and starts standstill-only tests |

### Provided Ports (outputs)

| Port | Interface / Data Type | Consumer | Period / Event | Notes |
|---|---|---|---|---|
| `IF-CDC-NAV-003` `GuidanceOutput` | `GuidanceType` (maneuver, distanceM, lane, eta, speedLimit, validity, timestamp) | `SWC-CDC-HMI` (`IF-CDC-HMI-007`), cluster and HUD | Event and 1 Hz | Stale guidance carries an invalid flag; HMI hides it |
| `IF-CDC-NAV-010` `MapSurface` | Rendered map frames or surface handle, layer list, frame rate | `SWC-CDC-HMI` display compositor | Up to 30 fps *(illustrative)* | Degrades detail under GPU pressure; never blocks guidance output |
| `IF-CDC-NAV-011` `NavState` | `NavStateType` (positionValid, positioningMode, mapVersion, routeActive, guidanceValid, degradedFlags, privacyState) | HMI, VSTATE, diagnostics | Event and 1 s | Used for UI indicators and DTC snapshots |
| `IF-CDC-NAV-012` `OffboardLocation` | `LocationShareType` (latitude, longitude, heading, timestamp, purpose) | Connectivity TCU / cloud service | Event | Sent only when consent is valid for the stated purpose; otherwise suppressed |
| `IF-CDC-NAV-013` `MapUpdateStatus` | `MapUpdateStatusType` (packageId, phase, progressPercent, result, activeVersion) | OTA manager / connectivity TCU, diagnostics | Event and 1 s during update | Reports verification, install, activation and rollback results |

### Data Types

| Data type | Key fields | Validity / safety notes |
|---|---|---|
| `GnssFixType` | `lat`, `lon`, `alt`, `headingDeg`, `speedKph`, `hAccuracyM`, `fixQuality`, `timestamp`, `ageMs` | Stale, low-quality or spoofed fixes are rejected and flagged; dead reckoning takes over |
| `VehicleMotionType` | `speedKph`, `wheelSpeedKph[]`, `yawRateDps`, `accelLongMps2`, `gear`, `validity` | All motion inputs need valid flags; dead reckoning stops on invalid data |
| `GuidanceType` | `maneuver`, `distanceM`, `laneInfo`, `etaSeconds`, `speedLimitKph`, `validity`, `timestamp` | Stale or invalid guidance is hidden by HMI; never shown as current |
| `EnergyStateType` | `socPercent`, `rangeKm`, `consumption`, `chargingActive`, `validity`, `sourceTimestamp` | Stale data uses conservative consumption and reduced confidence |
| `MapPackageType` | `packageId`, `version`, `sizeBytes`, `signatureRef`, `installWindow`, `trigger` | Signature verified by the platform crypto service before install |
| `DestinationRequestType` | `destination`, `waypoints[]`, `routePreference`, `evPreference`, `searchQuery` | Bounded length and type validation; no code or command execution |
| `ConsentStateType` | `state`, `purpose`, `timestamp`, `sessionId` | Default is no off-board location sharing; revocation takes effect immediately |
| `NavStateType` | `positionValid`, `positioningMode`, `mapVersion`, `routeActive`, `guidanceValid`, `degradedFlags`, `privacyState` | Consumed by HMI indicators and DTC snapshots |

## 3. Internal Behaviour and State Machine

The state machine below covers positioning and guidance. Map updates run as a separate install job with phases `Idle`, `Downloading`, `Verifying`, `Installing`, `PendingActivation`, `Active` and `Rollback`; installation only writes the inactive map slot, and activation is permitted only when the vehicle is parked and no route guidance is active *(engineering assumption; gated by `SWC-CDC-VSTATE`)*.

```mermaid
stateDiagram-v2
    [*] --> Init
    Init --> Positioning: map verified and sensors available
    Init --> Fault: map integrity failure
    Positioning --> NoFix: GNSS lost and dead reckoning unavailable
    NoFix --> Positioning: GNSS fix valid
    Positioning --> Degraded: spoofing detected or GNSS invalid
    Degraded --> Positioning: GNSS fix valid and consistent
    Positioning --> RoutePlanning: destination accepted
    RoutePlanning --> Guiding: route computed
    RoutePlanning --> Degraded: position becomes invalid
    Guiding --> Rerouting: off route detected
    Rerouting --> Guiding: new route computed
    Guiding --> Degraded: GNSS invalid while dead reckoning active
    Degraded --> Guiding: GNSS valid and route active
    Guiding --> Positioning: destination reached or route cancelled
    Fault --> Init: map restored and self-test passed
```

**Timeouts and debounce *(illustrative)*:** GNSS fix considered stale after 2 s; off-route determination after 50 m or 5 s of deviation; reroute computation target 2 s; dead reckoning positioning drift is reported as an accuracy bound and grows with distance and time since the last fix; spoofing jump check compares each fix with the dead-reckoning prediction (threshold *(illustrative)* 100 m or 50 m/s position jump unless corroborated). Charging-plan recomputation triggers when SOC changes by more than 2 percent, consumption changes by more than 10 percent, or a charging stop becomes unreachable *(illustrative)*.

## 4. Sequence Diagram

The sequence shows EV charging-planner integration with the vehicle state service. The energy data is advisory input; the navigation service never writes to the BMS or charger.

```mermaid
sequenceDiagram
    participant DRV as Driver and HMI
    participant NAV as SWC-CDC-NAV
    participant VS as SWC-CDC-VSTATE
    participant MAP as Map and charging data
    participant OTA as OTA manager
    DRV->>NAV: Destination and EV route preference
    NAV->>VS: Request EnergyState SOC, range, consumption
    VS-->>NAV: EnergyState with validity and timestamp
    NAV->>MAP: Query route, charging stations and charge curves
    MAP-->>NAV: Candidate route with charging stops
    NAV->>NAV: Verify arrival SOC reserve and charging time
    NAV-->>DRV: Guidance and charging plan
    VS-->>NAV: Updated EnergyState after driving
    alt Arrival SOC below reserve
        NAV->>NAV: Add or move charging stop and recompute
        NAV-->>DRV: Updated charging plan and guidance
    end
    alt EnergyState stale or invalid
        NAV->>NAV: Apply conservative consumption estimate
        NAV-->>DRV: Show range uncertain and reduced confidence
    end
    OTA-->>NAV: Map update status request
    NAV-->>OTA: Active map version and install state
```

## 5. Use Cases

| Use Case | Actor(s) | Trigger | Main Flow | Alternative / Fault Path | Postcondition |
|---|---|---|---|---|---|
| `UC-CDC-NAV-001` Start guidance to destination | Driver, HMI, NAV | Destination entered or voice search selected | Validate destination -> compute route with current map -> publish guidance to HMI/cluster/HUD -> start turn-by-turn -> reroute on deviation | No position fix -> route can be previewed but guidance waits; map missing -> route not calculated with DTC | Guidance active and fresh; `SCN-CDC-NAV-003`, `SCN-CDC-NAV-010` |
| `UC-CDC-NAV-002` Plan EV route with charging stops | Driver, NAV, VSTATE | EV vehicle; destination farther than current range or EV preference set | Read valid `EnergyState` -> query route and chargers -> validate arrival SOC reserve -> publish charging plan -> replan as energy data changes | Stale or invalid energy data -> conservative consumption, reduced confidence; charger failure -> replan next stop | Route with charging stops displayed with confidence indication; `SCN-CDC-NAV-004`, `SCN-CDC-NAV-005` |
| `UC-CDC-NAV-003` Update map data | OTA manager, connectivity TCU, NAV | Signed map package offered over the air | Download to inactive slot -> verify signature and integrity -> install -> report ready -> activate while parked -> report active version; rollback on failure | Interrupted download resumes; corrupted package rejected; activation fails -> rollback to previous slot with DTC | Active map version verified, or previous version retained; `SCN-CDC-NAV-006`, `SCN-CDC-NAV-002` |
| `UC-CDC-NAV-004` Show speed limit and map guidance | Driver, HMI, NAV | Guidance or map view active | Determine speed limit with confidence -> publish with guidance -> render map surface -> degrade rendering detail under load | Speed limit unknown or stale -> suppress display; GPU pressure -> reduce detail and frame rate while guidance stays current | Driver sees only fresh, valid cues; `SCN-CDC-NAV-008`, `SCN-CDC-NAV-009` |
| `UC-CDC-NAV-005` Recover position after GNSS loss or spoofing | Driver, NAV, VSTATE | GNSS lost in tunnel or fixes jump inconsistently | Detect loss or inconsistency -> fall back to dead reckoning with last valid fix -> flag position degraded -> resume GNSS when fix is consistent | Dead reckoning drifts beyond bound -> show position uncertain; spoofing suspected -> reject fix, log event and DTC | Position validity and accuracy always visible to consumers; `SCN-CDC-NAV-001`, `SCN-CDC-NAV-011` |

## 6. Requirements

| ID | Title / Requirement | Rationale | ASIL | Source | Verification | Linked Scenarios | Status |
|---|---|---|---|---|---|---|---|
| `REQ-CDC-NAV-001` | **Positioning and dead reckoning** - The SWC shall compute position and heading from GNSS fixes fused with IMU, wheel-speed and vehicle-motion inputs, continue with dead reckoning when GNSS is lost or rejected, publish position validity and accuracy bound, and store a DTC when GNSS loss persists beyond the configured timeout. | Navigation guidance and speed-limit display depend on knowing both position and its confidence. | QM | Engineering assumption; [ISO 21448:2022](https://www.iso.org/standard/77490.html); connectivity GNSS interface described in the [connectivity README](../../../book/02-domains/connectivity/README.md) | HIL test with GNSS simulator, tunnel test, unit test of fusion | `SCN-CDC-NAV-001`, `SCN-CDC-NAV-011` | Draft |
| `REQ-CDC-NAV-002` | **Map storage integrity and versioning** - The SWC shall verify integrity and signature metadata of the active map database at startup and after every update, maintain active and inactive slots, reject corrupted map data, fall back to the last known good slot, publish the active map version and store a DTC on failure. | Corrupted or tampered map data can produce wrong guidance and may indicate an attack. | QM (security relevant) | Engineering assumption; [NDS Association](https://www.nds-association.org/); [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) | Startup corruption test, update fault injection, unit test | `SCN-CDC-NAV-002`, `SCN-CDC-NAV-006` | Draft |
| `REQ-CDC-NAV-003` | **Route calculation and guidance** - The SWC shall calculate routes and reroutes for valid destinations, publish turn-by-turn guidance and ETA within 1 s *(illustrative)* of route calculation and at least once per second while guiding, and mark guidance invalid whenever position or route data becomes stale. | Guidance must be timely and never appear current after its basis is lost. | QM | Engineering assumption | HIL test, timing measurement, unit test of route engine interface | `SCN-CDC-NAV-003`, `SCN-CDC-NAV-004`, `SCN-CDC-NAV-010` | Draft |
| `REQ-CDC-NAV-004` | **EV charging planner integration** - The SWC shall consume `EnergyState` from `SWC-CDC-VSTATE`, plan charging stops that preserve the configured arrival SOC reserve, recompute when SOC, consumption or reachability changes materially, and apply a conservative consumption assumption with a reduced-confidence indication when energy data is stale or invalid. | EV range and charging plans are safety-adjacent advice; over-optimistic estimates can strand the vehicle. | QM | Engineering assumption; `REQ-BODY-SYS-020`; [powertrain README](../../../book/02-domains/powertrain/README.md) | HIL test with simulated energy data, boundary test, fault injection | `SCN-CDC-NAV-004`, `SCN-CDC-NAV-005` | Draft |
| `REQ-CDC-NAV-005` | **Map update with verification and rollback** - The SWC shall accept signed map packages only from the authorised OTA path, verify authenticity and integrity before installation, write only the inactive slot, resume interrupted downloads where supported, activate a verified package only while parked, and roll back to the previous slot with a DTC if activation fails. | Map data is externally sourced content and must not be able to inject untrusted data or brick navigation. | QM (security relevant) | `REQ-BODY-SYS-030`; [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update); [ISO 24089:2023](https://www.iso.org/standard/77796.html) | Fault injection (interruption, corruption), rollback test, security test | `SCN-CDC-NAV-006` | Draft |
| `REQ-CDC-NAV-006` | **Location privacy** - The SWC shall transmit precise position off-board only when valid user consent exists for the stated purpose, default to no off-board location sharing, stop sharing immediately on consent withdrawal, expose the privacy state to the HMI, and log sharing events. | Precise location is personal data and a surveillance risk if exposed without consent. | QM (security and privacy relevant) | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html); [UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security); [GDPR Regulation (EU) 2016/679](https://eur-lex.europa.eu/eli/reg/2016/679/oj) | Security test, privacy review, HIL test | `SCN-CDC-NAV-007` | Draft |
| `REQ-CDC-NAV-007` | **Speed-limit display** - The SWC shall display a speed limit only when a current, valid value is available from map data or an authorised ADAS sign source, shall hide or mark unknown a missing or stale value, and shall never present a stale limit as current. | A wrong speed-limit cue can contribute to speeding; showing nothing is safer than showing a stale value. | QM | Engineering assumption; [ISO 21448:2022](https://www.iso.org/standard/77490.html) | HIL test, boundary test with stale map data, fault injection | `SCN-CDC-NAV-008` | Draft |
| `REQ-CDC-NAV-008` | **Map rendering performance and degradation** - The SWC shall render the map at a minimum of 30 frames per second *(illustrative)* while driving, detect frame-drop or GPU-pressure conditions, and degrade map detail or frame rate while preserving current guidance output and driver-facing warnings. | A heavy map renderer must not starve guidance, HMI responsiveness or safety overlays. | QM | Engineering assumption | Performance test, GPU load test, HIL test | `SCN-CDC-NAV-009` | Draft |
| `REQ-CDC-NAV-009` | **Route checkpoint and restore** - The SWC shall periodically checkpoint the active route, destination and guidance state, restore it after suspend or application restart within 5 s *(illustrative)*, and discard invalid checkpoints with an indication instead of showing stale guidance. | Suspend/resume and app crashes are routine; route loss is a poor experience and stale guidance is misleading. | QM | Engineering assumption | Suspend/resume test, crash-restart test, corruption test | `SCN-CDC-NAV-010` | Draft |
| `REQ-CDC-NAV-010` | **GNSS jamming and spoofing plausibility** - The SWC shall monitor GNSS fix quality and cross-check fixes against dead reckoning and vehicle motion, reject implausible jumps or time inconsistencies, fall back to dead reckoning or last valid fix, notify the HMI of degraded positioning and log a security event and DTC. | GNSS spoofing or jamming can silently corrupt guidance and location-based services. | QM (security relevant) | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html); engineering assumption | GNSS spoofing simulation, fault injection, unit test of plausibility logic | `SCN-CDC-NAV-011`, `SCN-CDC-NAV-001` | Draft |
| `REQ-CDC-NAV-011` | **Navigation diagnostics** - The SWC shall store DTCs with snapshots for GNSS loss, suspected spoofing, map corruption, storage failure and positioning failure, expose navigation DIDs such as map version, last fix age and positioning mode, and run diagnostic routines only at standstill with security access. | Navigation faults must be diagnosable in service without permitting misuse. | QM | `REQ-BODY-SYS-012`; `REQ-BODY-SYS-013`; [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) | Diagnostic conformance test, HIL test, fault injection | `SCN-CDC-NAV-001`, `SCN-CDC-NAV-002`, `SCN-CDC-NAV-005`, `SCN-CDC-NAV-011` | Draft |

### Scenario Records

#### SCN-CDC-NAV-001 - GNSS fix and tunnel dead reckoning

- **Scenario ID:** SCN-CDC-NAV-001
- **Title:** GNSS fix and tunnel dead reckoning
- **Preconditions:** Map verified; GNSS fix valid; vehicle motion and IMU valid; navigation active.
- **Trigger:** Vehicle enters a tunnel and GNSS fixes are lost for 45 s *(illustrative)*.
- **Expected Behavior:** Given GNSS is lost, when the fix becomes stale after 2 s *(illustrative)*, then the SWC switches to dead reckoning, flags positioning mode as dead reckoning with a growing accuracy bound, and resumes GNSS positioning when a consistent fix returns; when GNSS loss persists beyond the DTC timeout, a DTC with snapshot is stored.
- **Fault Injection:** GNSS loss; wheel-speed signal invalid during the tunnel; IMU saturation.
- **Recovery:** GNSS fix returns -> position resets to GNSS and the accuracy bound shrinks; if dead reckoning becomes invalid, position is flagged invalid until a new fix arrives.
- **Linked Requirements:** `REQ-CDC-NAV-001`, `REQ-CDC-NAV-011`

#### SCN-CDC-NAV-002 - Corrupted map at startup

- **Scenario ID:** SCN-CDC-NAV-002
- **Title:** Corrupted map at startup
- **Preconditions:** Two map slots exist; active slot previously valid; ignition or wake starts navigation.
- **Trigger:** At startup the integrity check of the active map slot fails.
- **Expected Behavior:** Given the active map fails verification, when navigation initialises, then the SWC rejects the active slot, falls back to the last known good slot, publishes the fallback map version and stores a DTC; if no valid slot exists, navigation starts in `Fault` and the HMI displays map unavailable.
- **Fault Injection:** Bit flip in map file; signature mismatch; storage read error; both slots corrupted.
- **Recovery:** A valid package is reinstalled into the inactive slot and activated; the DTC heals after a successful startup check.
- **Linked Requirements:** `REQ-CDC-NAV-002`, `REQ-CDC-NAV-011`

#### SCN-CDC-NAV-003 - Route calculation, guidance and reroute

- **Scenario ID:** SCN-CDC-NAV-003
- **Title:** Route calculation, guidance and reroute
- **Preconditions:** Valid position fix; loaded map; destination accepted.
- **Trigger:** Driver requests a route; later the vehicle leaves the planned route.
- **Expected Behavior:** Given a valid destination and position, when route calculation completes, then guidance and ETA are published within 1 s *(illustrative)* and at least once per second; when off-route deviation is detected, a reroute is calculated and new guidance replaces the old one without a gap.
- **Fault Injection:** Destination unreachable; route engine timeout; position becomes invalid during rerouting.
- **Recovery:** Unreachable destination is reported to the HMI; a timeout or invalid position marks guidance invalid rather than showing the old route as current; guidance resumes when positioning and route are valid.
- **Linked Requirements:** `REQ-CDC-NAV-003`, `REQ-CDC-NAV-009`

#### SCN-CDC-NAV-004 - EV route with charging stop and replan

- **Scenario ID:** SCN-CDC-NAV-004
- **Title:** EV route with charging stop and replan
- **Preconditions:** EV variant; valid `EnergyState`; destination beyond current range; charger map data available.
- **Trigger:** Driver starts an EV route; later SOC drops faster than planned because of terrain or heating.
- **Expected Behavior:** Given valid energy data, when the route is calculated, then at least one charging stop is planned that preserves the configured arrival SOC reserve; when SOC or consumption changes materially, the plan is recomputed and the updated charging stop and guidance are published.
- **Fault Injection:** Planned charger unavailable; consumption spike; SOC signal updates delayed; battery data out of range.
- **Recovery:** The plan is recomputed with the next reachable charger; out-of-range data is rejected and treated as invalid; the HMI shows reduced confidence until data is valid again.
- **Linked Requirements:** `REQ-CDC-NAV-003`, `REQ-CDC-NAV-004`

#### SCN-CDC-NAV-005 - Stale EV energy data during route planning

- **Scenario ID:** SCN-CDC-NAV-005
- **Title:** Stale EV energy data during route planning
- **Preconditions:** EV route active; `SWC-CDC-VSTATE` previously published valid `EnergyState`.
- **Trigger:** BMS data stops updating or is flagged stale or invalid while the vehicle is driving.
- **Expected Behavior:** Given the energy data is stale or invalid, when a charging-plan update is due, then the SWC applies a conservative consumption assumption, marks the plan as reduced confidence, notifies the HMI and stores a DTC if the condition persists; it never presents the last good range as current.
- **Fault Injection:** Frozen SOC; missing `EnergyState` service; invalid consumption; conflicting range and SOC values.
- **Recovery:** Valid energy data returns and the plan is recomputed; the DTC heals after the configured confirmation time.
- **Linked Requirements:** `REQ-CDC-NAV-004`, `REQ-CDC-NAV-011`

#### SCN-CDC-NAV-006 - Map update interrupted and rolled back

- **Scenario ID:** SCN-CDC-NAV-006
- **Title:** Map update interrupted and rolled back
- **Preconditions:** Vehicle parked; signed map package available through the OTA path; inactive slot free.
- **Trigger:** Map download starts; power is lost during installation, or the installed package fails verification at activation.
- **Expected Behavior:** Given a valid signed package, when installation is interrupted or activation fails, then the SWC keeps or restores the previous active slot, reports the failure and rollback result to the OTA manager, and stores a DTC; the active map remains usable.
- **Fault Injection:** Power loss mid-install; truncated download; signature mismatch; activation with corrupted metadata; low storage space.
- **Recovery:** Download resumes where supported or restarts; a failed package is rejected and deleted; the previous map version is activated and reported.
- **Linked Requirements:** `REQ-CDC-NAV-002`, `REQ-CDC-NAV-005`

#### SCN-CDC-NAV-007 - Off-board location sharing without consent

- **Scenario ID:** SCN-CDC-NAV-007
- **Title:** Off-board location sharing without consent
- **Preconditions:** Vehicle active; user has not granted location sharing for the requested purpose.
- **Trigger:** An app or cloud service requests the current precise position; later the user grants consent, then revokes it while sharing is active.
- **Expected Behavior:** Given no valid consent, when the request arrives, then the SWC sends no position, exposes the privacy state as not sharing and logs the denied request; when consent is granted for a stated purpose, only that purpose receives position; on revocation sharing stops immediately.
- **Fault Injection:** Spoofed consent token; request with mismatched purpose; consent replay after revocation; background app requesting location.
- **Recovery:** Only a fresh, valid consent for the matching purpose enables sharing; violations are logged and the requesting client is rejected.
- **Linked Requirements:** `REQ-CDC-NAV-006`

#### SCN-CDC-NAV-008 - Speed limit unknown or stale

- **Scenario ID:** SCN-CDC-NAV-008
- **Title:** Speed limit unknown or stale
- **Preconditions:** Guidance or free-driving map view active; map speed-limit data available for some road segments.
- **Trigger:** Vehicle enters a segment with no speed-limit attribute or stale map data; an ADAS sign source later provides a valid limit.
- **Expected Behavior:** Given no valid speed limit is available, when the segment is entered, then the speed-limit display is hidden or marked unknown and no stale value is shown; when a valid limit arrives from the map or an authorised ADAS source, the current limit is displayed with its validity.
- **Fault Injection:** Map attribute missing; stale map age; conflicting map and ADAS values; invalid ADAS value.
- **Recovery:** The display follows the configured source priority and validity rules; when both sources are invalid, the display stays suppressed.
- **Linked Requirements:** `REQ-CDC-NAV-007`

#### SCN-CDC-NAV-009 - GPU overload and map rendering degradation

- **Scenario ID:** SCN-CDC-NAV-009
- **Title:** GPU overload and map rendering degradation
- **Preconditions:** Guidance active; map rendering at normal detail; QM GPU shared with other infotainment apps.
- **Trigger:** A heavy QM workload or GPU thermal throttling causes frame drops below target.
- **Expected Behavior:** Given rendering pressure is detected, when the frame rate falls below the threshold, then the SWC reduces map detail or frame rate while keeping current maneuver guidance and HMI warnings responsive; the condition and degradation are reported in `NavState`.
- **Fault Injection:** Background app consumes GPU; temperature throttle; map tile cache miss storm; memory pressure.
- **Recovery:** When pressure clears, the renderer returns to normal detail; guidance output remained valid throughout.
- **Linked Requirements:** `REQ-CDC-NAV-008`

#### SCN-CDC-NAV-010 - Suspend/resume route restore

- **Scenario ID:** SCN-CDC-NAV-010
- **Title:** Suspend/resume route restore
- **Preconditions:** Active guidance to a destination; route checkpoint saved.
- **Trigger:** ECU suspends and resumes; alternatively the navigation process crashes and restarts.
- **Expected Behavior:** Given a valid checkpoint, when the navigation process restarts, then the route, destination and last guidance state are restored within 5 s *(illustrative)* and guidance resumes once a valid position fix exist; an invalid checkpoint is discarded and the HMI asks for a destination instead of showing stale guidance.
- **Fault Injection:** Corrupted checkpoint; storage full; position unavailable at resume; crash loop.
- **Recovery:** If the checkpoint is invalid, navigation starts clean with an indication; a crash loop disables automatic restore after the retry limit and stores a DTC.
- **Linked Requirements:** `REQ-CDC-NAV-003`, `REQ-CDC-NAV-009`

#### SCN-CDC-NAV-011 - GNSS spoofing detected

- **Scenario ID:** SCN-CDC-NAV-011
- **Title:** GNSS spoofing detected
- **Preconditions:** Guidance active; valid GNSS and dead-reckoning inputs; consistent position history.
- **Trigger:** GNSS fixes jump to an implausible position or report a time/velocity inconsistent with vehicle motion.
- **Expected Behavior:** Given a fix contradicts dead reckoning, when the plausibility check fails, then the SWC rejects the fix, continues with dead reckoning or the last valid position, flags positioning degraded to the HMI, logs a security event and stores a DTC.
- **Fault Injection:** Position jump; gradual drift spoofing; time rollback; lost signals with fake fix injection.
- **Recovery:** A consistent GNSS fix for the configured confirmation period *(illustrative 10 s)* restores GNSS positioning; the security event remains logged; navigation does not blindly follow the spoofed track.
- **Linked Requirements:** `REQ-CDC-NAV-001`, `REQ-CDC-NAV-011`, `REQ-CDC-NAV-010`

## 7. Internal Data and Error Handling

- **Key state variables:** `navState` (`Init`, `Positioning`, `NoFix`, `Degraded`, `RoutePlanning`, `Guiding`, `Rerouting`, `Fault`), `positioningMode`, `lastGnssFix`, `drErrorBound`, `mapSlotActive`, `mapVersion`, `mapVerified`, `routeId`, `routeCheckpoint`, `energyValid`, `conservativeConsumption`, `consentState`, `mapUpdatePhase`.
- **Validity flags:** `gnssFixValid` (age, quality, plausibility), `motionValid`, `guidanceValid`, `mapValid`, `energyValid`, `consentValid`. Each output that depends on a flag carries it to consumers.
- **Checkpointing:** route and guidance state are checkpointed on meaningful events (maneuver, reroute, suspend) and periodically *(illustrative 30 s)*; the checkpoint is checksummed.

| Fault | Detection | Reaction | Safe default | DTC class |
|---|---|---|---|---|
| GNSS loss or stale fix | Fix age timer, fix quality | Switch to dead reckoning, flag degraded, DTC after timeout | Last valid position bounded by dead reckoning | GNSS / communication |
| GNSS spoofing or implausible jump | Cross-check with dead reckoning and vehicle motion | Reject fix, log security event, continue dead reckoning, notify HMI | Last valid position and DR; accuracy bound grows | Security / GNSS |
| Corrupted map slot | Integrity and signature metadata check | Reject slot, fall back to last good slot, DTC | Last known good map, or navigation unavailable | Storage / map |
| Map update failure | Signature check, install result, activation check | Keep or restore previous slot, report to OTA, DTC | Previous active map | Update / security |
| EV energy data stale or invalid | Validity flag and timestamp from VSTATE | Conservative consumption, reduced confidence notice, DTC if persistent | Conservative range, no over-optimistic plan | Communication / energy |
| Speed limit missing or stale | Map attribute age and ADAS source validity | Hide or mark unknown | No speed-limit display | Map / SOTIF |
| GPU or render pressure | Frame-time monitor and dropped-frame counter | Reduce map detail or frame rate, keep guidance | Guidance current, lower map quality | Performance |
| Route checkpoint invalid | Checksum check on restore | Discard checkpoint, ask for destination | Clean navigation start | Storage / functional |
| Consent invalid or revoked | Consent state and purpose check | Suppress off-board location, log event | No location sharing | Privacy / security |

## 8. Scheduling and Resource Notes

All budgets are **engineering assumptions (illustrative)**.

| Task / thread | Period or trigger | WCET budget | Placement | Notes |
|---|---|---|---|---|
| GNSS and dead-reckoning fusion | 20 ms / fix event | 2 ms | `VM-IVI` high-priority navigation thread | Deterministic fusion on a fixed-size state |
| Route guidance update | Event / 1 Hz | 5 ms | `VM-IVI` | Publishing guidance must not wait for map rendering |
| Map rendering submission | Up to 30 fps target | 5 ms CPU submission per frame | `VM-IVI` GPU queue | GPU work measured separately; graceful quality tiers |
| EV charging planner | Event / 1 s | 50 ms per recomputation | `VM-IVI` worker thread | Off the critical guidance path; bounded search |
| Map integrity verification | Startup and update | Background, bounded by package size | `VM-IVI` worker / crypto service | Must not block boot; navigation waits or falls back |
| Route checkpoint | Every 30 s and event | 10 ms | `VM-IVI` worker | Atomic write with checksum |
| Map update install | Event | Background | `VM-IVI` worker / storage service | Only inactive slot; resumable |
| Diagnostics and DTC | Event / 1 s | 5 ms | `VM-IVI` | Snapshot includes position mode, fix age, map version |

Memory *(illustrative)*: map cache and GPU textures sized by map package and display resolution; navigation uses resident map data on demand; the guidance and fusion state stays under 16 MB. Reentrancy: fusion and guidance run single-threaded with immutable snapshots; renderer and planner are workers that never mutate published guidance directly.

## 9. Verification

- **Unit tests:** fusion and dead-reckoning math, plausibility thresholds, route-state machine, charging-reserve calculation, conservative consumption fallback, checkpoint checksum, consent gating.
- **Interface tests:** GNSS and motion inputs with timeouts and validity flags; `GuidanceOutput` freshness; `EnergyState` stale handling; map package contract with the OTA manager; UDS DIDs and routines.
- **HIL tests:** GNSS simulator with loss, tunnel, jamming and spoofing scenarios; route planning and rerouting; EV energy variation; map update interruption and rollback; suspend/resume; speed-limit suppression.
- **Performance tests:** route calculation target, guidance update rate, map rendering frame rate under GPU pressure and thermal throttling, restore time after process restart.
- **Security and privacy tests:** invalid or unsigned map package, consent bypass attempts, off-board transmission auditing, spoofed consent and replay.
- **Coverage expectations:** QM software test coverage per project guidelines; security-relevant paths require review and penetration-test evidence; if an OEM HARA allocates a higher ASIL to any navigation output, the corresponding requirement must be re-evaluated with ISO 26262-6 methods ([ISO 26262-6](https://www.iso.org/standard/68388.html), accessed 2026-12-25).

## 10. Traceability

| Upstream requirement | This SWC requirement | Scenario | Test (proposed ID) |
|---|---|---|---|
| Engineering assumption; GNSS interface | `REQ-CDC-NAV-001` | `SCN-CDC-NAV-001`, `SCN-CDC-NAV-011` | `UT-CDC-NAV-001`, `HIL-CDC-NAV-001` |
| Engineering assumption | `REQ-CDC-NAV-002` | `SCN-CDC-NAV-002`, `SCN-CDC-NAV-006` | `UT-CDC-NAV-002`, `HIL-CDC-NAV-002` |
| Engineering assumption | `REQ-CDC-NAV-003` | `SCN-CDC-NAV-003`, `SCN-CDC-NAV-004`, `SCN-CDC-NAV-010` | `HIL-CDC-NAV-003`, `PERF-CDC-NAV-001` |
| Engineering assumption; powertrain energy interface | `REQ-CDC-NAV-004` | `SCN-CDC-NAV-004`, `SCN-CDC-NAV-005` | `UT-CDC-NAV-003`, `HIL-CDC-NAV-004` |
| `REQ-BODY-SYS-030` | `REQ-CDC-NAV-005` | `SCN-CDC-NAV-006` | `HIL-CDC-NAV-005`, `SEC-CDC-NAV-001` |
| `REQ-BODY-SYS-016` | `REQ-CDC-NAV-006` | `SCN-CDC-NAV-007` | `SEC-CDC-NAV-002`, `PEN-CDC-NAV-001` |
| Engineering assumption | `REQ-CDC-NAV-007` | `SCN-CDC-NAV-008` | `UT-CDC-NAV-004`, `HIL-CDC-NAV-006` |
| Engineering assumption | `REQ-CDC-NAV-008` | `SCN-CDC-NAV-009` | `PERF-CDC-NAV-002`, `HIL-CDC-NAV-007` |
| Engineering assumption | `REQ-CDC-NAV-009` | `SCN-CDC-NAV-010` | `HIL-CDC-NAV-008` |
| `REQ-BODY-SYS-016` (security) | `REQ-CDC-NAV-010` | `SCN-CDC-NAV-011`, `SCN-CDC-NAV-001` | `PEN-CDC-NAV-002`, `HIL-CDC-NAV-009` |
| `REQ-BODY-SYS-012`, `REQ-BODY-SYS-013` | `REQ-CDC-NAV-011` | `SCN-CDC-NAV-001`, `SCN-CDC-NAV-002`, `SCN-CDC-NAV-005`, `SCN-CDC-NAV-011` | `DIAG-CDC-NAV-001`, `HIL-CDC-NAV-010` |

## 11. References

**Reality cross-check**

| Claim | Reality / source | Notes |
|---|---|---|
| Cockpit navigation is an advisory QM function fed by GNSS and dead reckoning | [Infotainment and Cockpit Domain](../../../book/02-domains/infotainment/README.md); [connectivity README](../../../book/02-domains/connectivity/README.md) | Domain pages in this repository; accessed 2026-12-25. |
| Map data can be delivered in a standardised format and updated separately from application software | [NDS Association](https://www.nds-association.org/) | Industry association; accessed 2026-12-25. Format choice is illustrative, not mandated here. |
| Software updates require integrity protection, power sufficiency and rollback | [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update); [ISO 24089:2023](https://www.iso.org/standard/77796.html) | Normative; accessed 2026-12-25. |
| GNSS spoofing is a recognised automotive cybersecurity threat | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html); [UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) | Normative process standards; accessed 2026-12-25. |
| Location data is personal data requiring a lawful basis and consent where applicable | [GDPR Regulation (EU) 2016/679](https://eur-lex.europa.eu/eli/reg/2016/679/oj) | Normative in the EU; accessed 2026-12-25. |
| SOTIF applies to advisory functions whose insufficiencies can contribute to risk | [ISO 21448:2022](https://www.iso.org/standard/77490.html) | Normative; accessed 2026-12-25. |

**Numbered references**

1. [UNECE - UN Regulation No. 156 (Software Update and Software Update Management System)](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) (accessed 2026-12-25)
2. [ISO 24089:2023 - Road vehicles - Software update engineering](https://www.iso.org/standard/77796.html) (accessed 2026-12-25)
3. [ISO 14229-1:2026 - Unified diagnostic services - Application layer](https://www.iso.org/standard/87962.html) (accessed 2026-12-25)
4. [ISO 13400-2:2025 - Diagnostic communication over Internet Protocol](https://www.iso.org/standard/13400-2) (accessed 2026-12-25)
5. [ISO 26262-6:2018 - Product development at the software level](https://www.iso.org/standard/68388.html) (accessed 2026-12-25)
6. [ISO 21448:2022 - Safety of the intended functionality](https://www.iso.org/standard/77490.html) (accessed 2026-12-25)
7. [ISO/SAE 21434:2021 - Road vehicles - Cybersecurity engineering](https://www.iso.org/standard/70918.html) (accessed 2026-12-25)
8. [UNECE - UN Regulation No. 155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) (accessed 2026-12-25)
9. [Regulation (EU) 2016/679 - General Data Protection Regulation](https://eur-lex.europa.eu/eli/reg/2016/679/oj) (accessed 2026-12-25)
10. [NDS Association - Navigation Data Standard](https://www.nds-association.org/) (accessed 2026-12-25)
11. [EU Agency for the Space Programme - Galileo](https://www.euspa.europa.eu/eu-space-programme/galileo) (accessed 2026-12-25)
12. [Android Automotive OS](https://source.android.com/docs/automotive) (accessed 2026-12-25)
13. [Infotainment and Cockpit Domain](../../../book/02-domains/infotainment/README.md)
14. [Connectivity Domain](../../../book/02-domains/connectivity/README.md)
15. [Powertrain Domain](../../../book/02-domains/powertrain/README.md)
