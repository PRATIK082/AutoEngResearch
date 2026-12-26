# ECU-IVI-CDC Requirements Traceability

> **Status:** Draft for review (2026-12-25).
> **Scope:** Traceability for the illustrative cockpit domain controller `ECU-IVI-CDC`: all SWC requirements (`REQ-CDC-*`), scenarios (`SCN-CDC-*`), use cases (`UC-CDC-*`), upstream domain requirements (`REQ-BODY-SYS-*`), interfaces (`IF-CDC-*`) and proposed test identifiers.
> **Conventions:** All requirements are `Draft`; ASIL values are an illustrative baseline until an OEM HARA confirms them. Test identifiers prefixed `UT-`, `IT-`, `HIL-`, `PEN-`, `SEC-`, `PERF-`, `ACO-`, `DIAG-`, `FIT-` are proposed verification identifiers for this handbook, not yet instantiated as Spec Kit V-Model artifacts. All URLs accessed 2026-12-25.

## 1. How to Read This Trace

- **SWC requirements:** defined in section 6 of each SWC page: [HMI](swcs/SWC-CDC-HMI.md), [AUDIO](swcs/SWC-CDC-AUDIO.md), [NAV](swcs/SWC-CDC-NAV.md), [VSTATE](swcs/SWC-CDC-VSTATE.md).
- **SWC scenarios:** defined as scenario records in the same pages, `SCN-CDC-<SWC>-NNN`.
- **Use cases:** `UC-CDC-<SWC>-NNN` in the SWC page section 5.
- **Interfaces:** `IF-CDC-<SWC>-NNN` in the SWC page section 2 and the [architecture](architecture.md) interface tables.
- **Upstream domain requirements:** `REQ-BODY-SYS-NNN` records are defined in the [body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md); `SCN-BODY-SYS-NNN` identifiers are linked there and in the body scenario catalogue.
- **IDs outside this ECU:** the infotainment domain page uses the illustrative ECU label `ECU-INF-CDC` for the same CDC class; see [Infotainment and Cockpit Domain](../../book/02-domains/infotainment/README.md). This ECU folder uses the ID `ECU-IVI-CDC` from its authoring brief.
- **Status values:** all rows are `Draft`; no requirement is approved for a production program.

## 2. Requirement Inventory

| ID | SWC | Title | ASIL | Linked scenarios | Primary verification / test |
|---|---|---|---|---|---|
| `REQ-CDC-HMI-001` | HMI | Startup readiness and fallback | B (cluster) / QM (center) | `SCN-CDC-HMI-001` | HIL-CDC-HMI-001, timing test |
| `REQ-CDC-HMI-002` | HMI | Telltale safety path | B | `SCN-CDC-HMI-001`, `SCN-CDC-HMI-002`, `SCN-CDC-HMI-003`, `SCN-CDC-HMI-006`, `SCN-CDC-HMI-009` | HIL-CDC-HMI-002, UT-CDC-HMI-001, video analyzer |
| `REQ-CDC-HMI-003` | HMI | Telltale arbitration and lamp check | B | `SCN-CDC-HMI-002`, `SCN-CDC-HMI-003`, `SCN-CDC-HMI-011` | UT-CDC-HMI-002, HIL-CDC-HMI-003 |
| `REQ-CDC-HMI-004` | HMI | Input latency and availability | QM | `SCN-CDC-HMI-004` | HIL-CDC-HMI-004, PERF-CDC-HMI-001 |
| `REQ-CDC-HMI-005` | HMI | Input plausibility and stuck-input handling | QM | `SCN-CDC-HMI-004` | UT-CDC-HMI-003, HIL-CDC-HMI-005 |
| `REQ-CDC-HMI-006` | HMI | Driving video lockout | QM | `SCN-CDC-HMI-005` | HIL-CDC-HMI-006 |
| `REQ-CDC-HMI-007` | HMI | Chime request and fallback | B (safety warnings) / QM (info) | `SCN-CDC-HMI-007` | HIL-CDC-HMI-007, PERF-CDC-HMI-002 |
| `REQ-CDC-HMI-008` | HMI | Display power, dimming and night mode | QM | `SCN-CDC-HMI-008` | HIL-CDC-HMI-008 |
| `REQ-CDC-HMI-009` | HMI | HUD content and freshness | QM | `SCN-CDC-HMI-009` | HIL-CDC-HMI-009 |
| `REQ-CDC-HMI-010` | HMI | Variant coding and configuration integrity | QM | `SCN-CDC-HMI-010` | DIAG-CDC-HMI-001, HIL-CDC-HMI-010 |
| `REQ-CDC-HMI-011` | HMI | QM guest fault containment | B | `SCN-CDC-HMI-001`, `SCN-CDC-HMI-003`, `SCN-CDC-HMI-011` | HIL-CDC-HMI-011, FIT-CDC-HMI-001 |
| `REQ-CDC-HMI-012` | HMI | Trusted UI path and input authorisation | B | `SCN-CDC-HMI-010`, `SCN-CDC-HMI-011` | PEN-CDC-HMI-001, SEC-CDC-HMI-001 |
| `REQ-CDC-HMI-013` | HMI | Backup-camera display path | B | `SCN-CDC-HMI-006` | HIL-CDC-HMI-012, PERF-CDC-HMI-003 |
| `REQ-CDC-AUDIO-001` | AUDIO | Audio routing and priority mixing | QM | `SCN-CDC-AUDIO-001`, `SCN-CDC-AUDIO-007`, `SCN-CDC-AUDIO-011` | UT-CDC-AUDIO-001, HIL-CDC-AUDIO-001 |
| `REQ-CDC-AUDIO-002` | AUDIO | Safety chime path via safety island | B | `SCN-CDC-AUDIO-002`, `SCN-CDC-AUDIO-004` | HIL-CDC-AUDIO-002, PERF-CDC-AUDIO-001, FIT-CDC-AUDIO-001 |
| `REQ-CDC-AUDIO-003` | AUDIO | Chime request arbitration and acknowledgement | QM | `SCN-CDC-AUDIO-001`, `SCN-CDC-AUDIO-002` | UT-CDC-AUDIO-002, HIL-CDC-AUDIO-003 |
| `REQ-CDC-AUDIO-004` | AUDIO | Amplifier control and pop-free unmute | QM | `SCN-CDC-AUDIO-003`, `SCN-CDC-AUDIO-009` | HIL-CDC-AUDIO-004, UT-CDC-AUDIO-003 |
| `REQ-CDC-AUDIO-005` | AUDIO | A2B bus management and degradation | QM | `SCN-CDC-AUDIO-004` | HIL-CDC-AUDIO-005, IT-CDC-AUDIO-001 |
| `REQ-CDC-AUDIO-006` | AUDIO | Active noise cancellation supervision | QM | `SCN-CDC-AUDIO-005` | HIL-CDC-AUDIO-006, ACO-CDC-AUDIO-001 |
| `REQ-CDC-AUDIO-007` | AUDIO | AVAS sound output where allocated | B (illustrative, regulatory) | `SCN-CDC-AUDIO-006` | HIL-CDC-AUDIO-007, ACO-CDC-AUDIO-002 |
| `REQ-CDC-AUDIO-008` | AUDIO | Phone and voice routing | QM | `SCN-CDC-AUDIO-007`, `SCN-CDC-AUDIO-010`, `SCN-CDC-AUDIO-011` | UT-CDC-AUDIO-004, HIL-CDC-AUDIO-008 |
| `REQ-CDC-AUDIO-009` | AUDIO | Media focus and playback control | QM | `SCN-CDC-AUDIO-001`, `SCN-CDC-AUDIO-007` | UT-CDC-AUDIO-005, HIL-CDC-AUDIO-009 |
| `REQ-CDC-AUDIO-010` | AUDIO | Volume, balance and speed-dependent volume | QM | `SCN-CDC-AUDIO-008` | HIL-CDC-AUDIO-010 |
| `REQ-CDC-AUDIO-011` | AUDIO | Audio diagnostics | QM | `SCN-CDC-AUDIO-003`, `SCN-CDC-AUDIO-004`, `SCN-CDC-AUDIO-006`, `SCN-CDC-AUDIO-009` | DIAG-CDC-AUDIO-001, HIL-CDC-AUDIO-011 |
| `REQ-CDC-AUDIO-012` | AUDIO | Microphone privacy | QM (security/privacy) | `SCN-CDC-AUDIO-010`, `SCN-CDC-AUDIO-007` | PEN-CDC-AUDIO-001, SEC-CDC-AUDIO-001 |
| `REQ-CDC-AUDIO-013` | AUDIO | Emergency call audio pre-emption | B (illustrative, eCall) | `SCN-CDC-AUDIO-011` | HIL-CDC-AUDIO-012, PERF-CDC-AUDIO-002 |
| `REQ-CDC-NAV-001` | NAV | Positioning and dead reckoning | QM | `SCN-CDC-NAV-001`, `SCN-CDC-NAV-011` | UT-CDC-NAV-001, HIL-CDC-NAV-001 |
| `REQ-CDC-NAV-002` | NAV | Map storage integrity and versioning | QM (security relevant) | `SCN-CDC-NAV-002`, `SCN-CDC-NAV-006` | UT-CDC-NAV-002, HIL-CDC-NAV-002 |
| `REQ-CDC-NAV-003` | NAV | Route calculation and guidance | QM | `SCN-CDC-NAV-003`, `SCN-CDC-NAV-004`, `SCN-CDC-NAV-010` | HIL-CDC-NAV-003, PERF-CDC-NAV-001 |
| `REQ-CDC-NAV-004` | NAV | EV charging planner integration | QM | `SCN-CDC-NAV-004`, `SCN-CDC-NAV-005` | UT-CDC-NAV-003, HIL-CDC-NAV-004 |
| `REQ-CDC-NAV-005` | NAV | Map update with verification and rollback | QM (security relevant) | `SCN-CDC-NAV-006` | HIL-CDC-NAV-005, SEC-CDC-NAV-001 |
| `REQ-CDC-NAV-006` | NAV | Location privacy | QM (security/privacy) | `SCN-CDC-NAV-007` | SEC-CDC-NAV-002, PEN-CDC-NAV-001 |
| `REQ-CDC-NAV-007` | NAV | Speed-limit display | QM | `SCN-CDC-NAV-008` | UT-CDC-NAV-004, HIL-CDC-NAV-006 |
| `REQ-CDC-NAV-008` | NAV | Map rendering performance and degradation | QM | `SCN-CDC-NAV-009` | PERF-CDC-NAV-002, HIL-CDC-NAV-007 |
| `REQ-CDC-NAV-009` | NAV | Route checkpoint and restore | QM | `SCN-CDC-NAV-010` | HIL-CDC-NAV-008 |
| `REQ-CDC-NAV-010` | NAV | GNSS jamming and spoofing plausibility | QM (security relevant) | `SCN-CDC-NAV-011`, `SCN-CDC-NAV-001` | PEN-CDC-NAV-002, HIL-CDC-NAV-009 |
| `REQ-CDC-NAV-011` | NAV | Navigation diagnostics | QM | `SCN-CDC-NAV-001`, `SCN-CDC-NAV-002`, `SCN-CDC-NAV-005`, `SCN-CDC-NAV-011` | DIAG-CDC-NAV-001, HIL-CDC-NAV-010 |
| `REQ-CDC-VSTATE-001` | VSTATE | Signal acquisition and validity | B (safety-relevant signals) | `SCN-CDC-VSTATE-001`, `SCN-CDC-VSTATE-005`, `SCN-CDC-VSTATE-010` | UT-CDC-VSTATE-001, IT-CDC-VSTATE-001, HIL-CDC-VSTATE-001 |
| `REQ-CDC-VSTATE-002` | VSTATE | Vehicle-state machine | B | `SCN-CDC-VSTATE-001`, `SCN-CDC-VSTATE-003`, `SCN-CDC-VSTATE-004`, `SCN-CDC-VSTATE-006`, `SCN-CDC-VSTATE-008`, `SCN-CDC-VSTATE-011` | UT-CDC-VSTATE-002, HIL-CDC-VSTATE-002 |
| `REQ-CDC-VSTATE-003` | VSTATE | Speed and standstill plausibility | B | `SCN-CDC-VSTATE-005`, `SCN-CDC-VSTATE-008` | UT-CDC-VSTATE-003, HIL-CDC-VSTATE-003 |
| `REQ-CDC-VSTATE-004` | VSTATE | VehicleState publication and heartbeat | B (safety-tagged fields) | `SCN-CDC-VSTATE-002`, `SCN-CDC-VSTATE-009`, `SCN-CDC-VSTATE-013` | IT-CDC-VSTATE-002, HIL-CDC-VSTATE-004 |
| `REQ-CDC-VSTATE-005` | VSTATE | Power-mode and shutdown coordination | QM | `SCN-CDC-VSTATE-006`, `SCN-CDC-VSTATE-007` | HIL-CDC-VSTATE-005 |
| `REQ-CDC-VSTATE-006` | VSTATE | Driving restriction flags | QM | `SCN-CDC-VSTATE-008`, `SCN-CDC-VSTATE-005` | UT-CDC-VSTATE-004, HIL-CDC-VSTATE-006 |
| `REQ-CDC-VSTATE-007` | VSTATE | Charging state and energy data | QM | `SCN-CDC-VSTATE-004`, `SCN-CDC-VSTATE-010` | IT-CDC-VSTATE-003, HIL-CDC-VSTATE-007 |
| `REQ-CDC-VSTATE-008` | VSTATE | OTA readiness gating | QM (regulatory) | `SCN-CDC-VSTATE-003`, `SCN-CDC-VSTATE-011` | HIL-CDC-VSTATE-008 |
| `REQ-CDC-VSTATE-009` | VSTATE | Isolation from QM guests | B | `SCN-CDC-VSTATE-002`, `SCN-CDC-VSTATE-009` | PEN-CDC-VSTATE-001, HIL-CDC-VSTATE-009 |
| `REQ-CDC-VSTATE-010` | VSTATE | Security of state services and diagnostics | B (safety state) / QM | `SCN-CDC-VSTATE-002`, `SCN-CDC-VSTATE-012` | SEC-CDC-VSTATE-001, PEN-CDC-VSTATE-002 |
| `REQ-CDC-VSTATE-011` | VSTATE | Diagnostics and logging | QM | `SCN-CDC-VSTATE-005`, `SCN-CDC-VSTATE-010`, `SCN-CDC-VSTATE-012`, `SCN-CDC-VSTATE-013` | DIAG-CDC-VSTATE-001, HIL-CDC-VSTATE-010 |
| `REQ-CDC-VSTATE-012` | VSTATE | Fault reaction and degraded operation | B | `SCN-CDC-VSTATE-002`, `SCN-CDC-VSTATE-005`, `SCN-CDC-VSTATE-009` | HIL-CDC-VSTATE-011 |
| `REQ-CDC-VSTATE-013` | VSTATE | Startup recovery and time base | B (startup state) / QM (timestamps) | `SCN-CDC-VSTATE-001`, `SCN-CDC-VSTATE-006`, `SCN-CDC-VSTATE-007`, `SCN-CDC-VSTATE-013` | HIL-CDC-VSTATE-012 |

## 3. Upstream Trace to Domain Requirements

The table maps body-domain cross-cutting requirements (defined in the [body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md)) to the cockpit controller requirements that reuse or extend their intent. They are upstream references and requirements analogues, not claims that the body ECUs implement them for the cockpit controller.

| Upstream requirement | Title | Implemented / referenced by | Related CDC scenarios | Notes |
|---|---|---|---|---|
| `REQ-BODY-SYS-001` | Body power mode coordination | `REQ-CDC-VSTATE-005`, `REQ-CDC-VSTATE-013`, `REQ-CDC-VSTATE-002` | `SCN-CDC-VSTATE-001`, `SCN-CDC-VSTATE-006`, `SCN-CDC-VSTATE-007` | Wake/sleep handshake and startup state |
| `REQ-BODY-SYS-012` | UDS service support | `REQ-CDC-VSTATE-011`, `REQ-CDC-NAV-011`, `REQ-CDC-AUDIO-011`, `REQ-CDC-HMI-010` | `SCN-CDC-VSTATE-012`, `SCN-CDC-NAV-002`, `SCN-CDC-AUDIO-009`, `SCN-CDC-HMI-010` | See [UDS services](../../book/03-platform/diagnostics/uds-services.md) |
| `REQ-BODY-SYS-013` | DTC storage, snapshot and healing | `REQ-CDC-VSTATE-011`, `REQ-CDC-NAV-011`, `REQ-CDC-AUDIO-011` | `SCN-CDC-VSTATE-005`, `SCN-CDC-NAV-001`, `SCN-CDC-AUDIO-003` | Snapshot data and healing |
| `REQ-BODY-SYS-014` | Diagnostic access control and actuator override | `REQ-CDC-VSTATE-010`, `REQ-CDC-HMI-010`, `REQ-CDC-AUDIO-011`, `REQ-CDC-NAV-011` | `SCN-CDC-VSTATE-012`, `SCN-CDC-HMI-010`, `SCN-CDC-AUDIO-009` | SecurityAccess/Authentication and standstill gating |
| `REQ-BODY-SYS-016` | Cybersecurity risk management for body ECUs | `REQ-CDC-VSTATE-010`, `REQ-CDC-HMI-012`, `REQ-CDC-AUDIO-012`, `REQ-CDC-NAV-006` | `SCN-CDC-VSTATE-002`, `SCN-CDC-HMI-011`, `SCN-CDC-AUDIO-010`, `SCN-CDC-NAV-007` | TARA and R155 context |
| `REQ-BODY-SYS-020` | Signal timeout and invalid-value handling | `REQ-CDC-VSTATE-001`, `REQ-CDC-VSTATE-004`, `REQ-CDC-VSTATE-012`, `REQ-CDC-AUDIO-008`, `REQ-CDC-NAV-004` | `SCN-CDC-VSTATE-005`, `SCN-CDC-VSTATE-010`, `SCN-CDC-AUDIO-008`, `SCN-CDC-NAV-005` | Timeout and invalid-value substitution |
| `REQ-BODY-SYS-021` | End-to-end protection of safety-related body signals | `REQ-CDC-VSTATE-001`, `REQ-CDC-VSTATE-010` | `SCN-CDC-VSTATE-005`, `SCN-CDC-VSTATE-002` | E2E status evaluated on reception |
| `REQ-BODY-SYS-023` | Network management and coordinated sleep | `REQ-CDC-VSTATE-005` | `SCN-CDC-VSTATE-006`, `SCN-CDC-VSTATE-007` | Sleep only after guests saved state |
| `REQ-BODY-SYS-026` | Freedom from interference in mixed-criticality body ECUs | `REQ-CDC-VSTATE-009`, `REQ-CDC-HMI-011` | `SCN-CDC-VSTATE-002`, `SCN-CDC-VSTATE-009`, `SCN-CDC-HMI-003` | Hypervisor and safety-island isolation |
| `REQ-BODY-SYS-028` | Telltale and driver notification management | `REQ-CDC-HMI-002`, `REQ-CDC-HMI-003`, `REQ-CDC-HMI-007`, `REQ-CDC-AUDIO-002`, `REQ-CDC-AUDIO-003`, `REQ-CDC-VSTATE-006` | `SCN-CDC-HMI-002`, `SCN-CDC-HMI-007`, `SCN-CDC-AUDIO-002`, `SCN-CDC-VSTATE-008` | Cockpit extension of telltale/chime/notification rules |
| `REQ-BODY-SYS-029` | Variant coding and configuration integrity | `REQ-CDC-HMI-010` | `SCN-CDC-HMI-010` | Market variant, telltale set, language |
| `REQ-BODY-SYS-030` | OTA software update coordination | `REQ-CDC-VSTATE-002`, `REQ-CDC-VSTATE-008`, `REQ-CDC-NAV-005` | `SCN-CDC-VSTATE-003`, `SCN-CDC-VSTATE-011`, `SCN-CDC-NAV-006` | Standstill, power sufficiency, rollback |

**Body scenario analogues**

| Body scenario | Cockpit controller scenario counterpart | Relationship |
|---|---|---|
| `SCN-BODY-SYS-020` | `SCN-CDC-VSTATE-005`, `SCN-CDC-NAV-005`, `SCN-CDC-AUDIO-008` | Same fault class: signal timeout or invalid value leading to a safe default and DTC |
| `SCN-BODY-SYS-021` | `SCN-CDC-VSTATE-005` | E2E failure handling on safety-relevant signals |
| `SCN-BODY-SYS-026` | `SCN-CDC-VSTATE-002`, `SCN-CDC-VSTATE-009`, `SCN-CDC-HMI-003` | Mixed-criticality freedom from interference |
| `SCN-BODY-SYS-028` | `SCN-CDC-HMI-002`, `SCN-CDC-HMI-003`, `SCN-CDC-HMI-007`, `SCN-CDC-AUDIO-002` | Telltale lamp check, arbitration and driver notification |
| `SCN-BODY-SYS-030` | `SCN-CDC-VSTATE-003`, `SCN-CDC-VSTATE-011`, `SCN-CDC-NAV-006` | OTA gating, abort and rollback |

## 4. Interfaces Trace

All interface IDs are defined in the SWC pages and summarized in [architecture](architecture.md) section 7.

| Interface group | IDs | Provider / consumer | SWC requirements |
|---|---|---|---|
| HMI inputs | `IF-CDC-HMI-001`, `-002`, `-005`, `-006`, `-007`, `-008`, `-010`, `-011` | VSTATE, safety island, input devices, NAV, diag, body light sensor, AUDIO -> HMI | `REQ-CDC-HMI-001`..`REQ-CDC-HMI-013` |
| HMI outputs | `IF-CDC-HMI-003`, `-004`, `-009`, `-012`, `-013` | HMI -> AUDIO, display pipeline, HUD, consumers, safety island | `REQ-CDC-HMI-002`, `-004`, `-007`, `-008`, `-009`, `-011` |
| AUDIO inputs | `IF-CDC-AUDIO-001`, `-002`, `-003`, `-005`, `-006`, `-007`, `-008`, `-009`, `-010`, `-011` | HMI, safety island, apps, amplifier, TCU, ANC sensors, VSTATE, mic privacy, diag, media | `REQ-CDC-AUDIO-001`..`REQ-CDC-AUDIO-013` |
| AUDIO outputs | `IF-CDC-AUDIO-004`, `-012`, `-013`, `-014`, `-015`, `-016` | AUDIO -> A2B/amplifier, HMI, amp stream, AVAS output, diagnostics, ANC output | `REQ-CDC-AUDIO-001`..`REQ-CDC-AUDIO-013` |
| NAV inputs | `IF-CDC-NAV-001`, `-002`, `-004`, `-005`, `-006`, `-007`, `-008`, `-009` | TCU/GNSS, VSTATE, OTA, storage, HMI, settings, diag -> NAV | `REQ-CDC-NAV-001`..`REQ-CDC-NAV-011` |
| NAV outputs | `IF-CDC-NAV-003`, `-010`, `-011`, `-012`, `-013` | NAV -> HMI, display compositor, consumers, TCU, OTA | `REQ-CDC-NAV-003`, `-005`, `-006`, `-008`, `-009` |
| VSTATE inputs | `IF-CDC-VSTATE-001`, `-002`, `-005`, `-006`, `-007`, `-008`, `-009`, `-010` | Gateway, powertrain, body, safety island, guests, gPTP, diag -> VSTATE | `REQ-CDC-VSTATE-001`..`REQ-CDC-VSTATE-013` |
| VSTATE outputs | `IF-CDC-VSTATE-003`, `-004`, `-011`, `-012`, `-013` | VSTATE -> HMI/AUDIO/NAV, OTA manager, guests, diagnostics | `REQ-CDC-VSTATE-002`, `-004`, `-005`, `-007`, `-008`, `-011` |

## 5. Use Case and Scenario Coverage

| SWC | Requirements | Scenarios | Use cases | Every requirement has >= 1 scenario? | Normal / boundary / fault coverage |
|---|---|---|---|---|---|
| HMI | 13 | 11 (`SCN-CDC-HMI-001`..`011`) | 5 (`UC-CDC-HMI-001`..`005`) | Yes | Cold start, lamp check, guest crash, input and stuck key, drive lockout, camera loss, chime fallback, dimming, HUD stale, variant coding, overlay attack |
| AUDIO | 13 | 11 (`SCN-CDC-AUDIO-001`..`011`) | 7 (`UC-CDC-AUDIO-001`..`007`) | Yes | Priority mixing, safety chime fallback, amp fault, A2B loss, ANC fault, AVAS fault, call handling, volume limits, test tone, mic privacy, eCall pre-emption |
| NAV | 11 | 11 (`SCN-CDC-NAV-001`..`011`) | 5 (`UC-CDC-NAV-001`..`005`) | Yes | GNSS loss/dead reckoning, map corruption, routing/reroute, EV planner, stale energy data, update rollback, privacy, speed limit, GPU load, suspend restore, spoofing |
| VSTATE | 13 | 13 (`SCN-CDC-VSTATE-001`..`013`) | 6 (`UC-CDC-VSTATE-001`..`006`) | Yes | Startup, spoofing, OTA grant/abort, charging/stale data, speed plausibility, shutdown, wake, restriction threshold, guest failure, diagnostics, time sync |
| **Total** | **50** | **46** | **23** | **Yes** | |

## 6. Verification Method Mapping

| Verification method | Test ID pattern | Applies to (examples) | Notes |
|---|---|---|---|
| Unit test | `UT-CDC-<SWC>-NNN` | State machines, arbitration tables, plausibility, timers, checksums | Structural coverage per ASIL for safety units |
| Interface test | `IT-CDC-<SWC>-NNN` | SOME/IP contracts, E2E, timeouts, electrical/audio interfaces | Boundary values and invalid frames included |
| HIL / integration test | `HIL-CDC-<SWC>-NNN` | Boot timing, guest crashes, fallback chimes, camera path, OTA gating, GNSS simulation, amplifier faults | Restbus simulation of gateway, powertrain, body and safety island |
| Fault injection and FFI test | `FIT-CDC-<SWC>-NNN` | Guest hang, memory corruption attempts, resource starvation, watchdog | Safety-island and hypervisor isolation evidence |
| Performance test | `PERF-CDC-<SWC>-NNN` | First-frame time, chime latency, camera time, guidance rate, map frame rate, first-state publication | Measured on target hardware |
| Acoustic test | `ACO-CDC-AUDIO-NNN` | Chime level and latency, pop, ANC attenuation, AVAS profile | Anechoic or semi-anechoic or in-vehicle test |
| Diagnostic conformance | `DIAG-CDC-<SWC>-NNN` | UDS services, DID read/write, DTC status, routines, session security | Includes negative responses and access control |
| Security and penetration test | `SEC-CDC-<SWC>-NNN`, `PEN-CDC-<SWC>-NNN` | Overlay/input injection, state spoofing, update/map tampering, microphone and location privacy, diagnostic replay | Threat cases from the TARA |
| Vehicle test | `VEH-CDC-<SWC>-NNN` (proposed where needed) | Drive-off lockout, reverse camera, charging, OTA gating, sleep current | System-level confirmation on a vehicle |

**Proposed test-plan sequencing (illustrative):** unit and interface tests first; then HIL integration and fault injection; then acoustic, performance and security tests; finally vehicle tests for drive-off, charging, reverse and OTA gating. V-Model artifacts under `specs/` should reference the requirement IDs above when features are promoted to formal specifications.

## 7. Open Trace Gaps and Notes

1. **No Spec Kit feature yet:** `specs/` contains no feature folder for the cockpit domain controller; the proposed test IDs in this trace are handbook identifiers, not validated V-Model artifacts. When a feature is promoted, create paired `v-model/` artifacts and run the V-Model validators per the playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only).
2. **Body function-page IDs:** body function pages for exterior lighting, access/security etc. are being written in parallel; this trace links only to the already defined `REQ-BODY-SYS-*` records in the catalogue. Additional cross-links (for example body lighting telltales, access warnings, charging interfaces) should be added when those pages are available and their IDs are confirmed.
3. **Infotainment domain ID mismatch:** the [infotainment README](../../book/02-domains/infotainment/README.md) uses `ECU-INF-CDC` for the CDC; this ECU folder uses `ECU-IVI-CDC` per its brief. No infotainment `REQ-INF-*` records existed when this trace was written; add cross-links if an `INF` ID block is allocated in the playbook.
4. **AVAS scope:** `REQ-CDC-AUDIO-007` applies only if the OEM allocates AVAS to the cockpit controller; otherwise move the requirement to the external AVAS controller and keep only the AVAS status display/chime in this ECU.
5. **Charging/powertrain interface:** powertrain `REQ-PWT-*` IDs in the powertrain domain README are proposed examples, not defined records; the charging and energy interface must be aligned with powertrain specifications when those records exist.
6. **ASIL confirmation:** all ASIL values are illustrative baselines (ASIL B for safety-relevant telltales, chimes, camera path and state plausibility) and must be confirmed by the OEM HARA; if the HARA assigns ASIL C or D, the safety-island and `VM-SAFE` allocation, FFI evidence and test methods must be re-planned.
7. **Timing and power budgets:** all numeric budgets are illustrative engineering assumptions and need measurement on the selected SoC/OS/hypervisor.
8. **External regulation URLs:** UNECE document-page URLs for R48, R46, R138 and R158 are used as public references; if a direct PDF is preferred for traceability, replace them with the official UNECE PDF at release time.

## 8. References

1. [Body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md)
2. [Body domain README](../../book/02-domains/body/README.md)
3. [Infotainment and Cockpit Domain](../../book/02-domains/infotainment/README.md)
4. [Connectivity Domain](../../book/02-domains/connectivity/README.md)
5. [Powertrain Domain](../../book/02-domains/powertrain/README.md)
6. [ADAS Domain](../../book/02-domains/adas/README.md)
7. [Chassis Domain](../../book/02-domains/chassis/README.md)
8. [UDS services](../../book/03-platform/diagnostics/uds-services.md)
9. [DTC and DEM](../../book/03-platform/diagnostics/dtc-and-dem.md)
10. [Hypervisors and mixed criticality](../../book/03-platform/os-and-hypervisor/hypervisor-and-mixed-criticality.md)
11. [HPC software stack](../../book/03-platform/hpc/hpc-software-stack.md)
12. [Middleware - Classic and Adaptive AUTOSAR](../../book/03-platform/middleware/README.md)
13. [ISO 14229-1:2026 - Unified diagnostic services](https://www.iso.org/standard/87962.html) (accessed 2026-12-25)
14. [ISO 26262-6:2018](https://www.iso.org/standard/68388.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) (accessed 2026-12-25)
15. [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) (accessed 2026-12-25)
16. [UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security), [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) (accessed 2026-12-25)
17. Spec Kit + V-Model playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only)
