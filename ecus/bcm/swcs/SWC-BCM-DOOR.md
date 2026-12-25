# SWC-BCM-DOOR: BCM Door and Access Supervision Software Component

**SWC ID:** `SWC-BCM-DOOR` | **ECU:** `ECU-BODY-BCM` | **Status:** Draft, 2026-12-25  
**Related:** [BCM README](../README.md) - [BCM architecture](../architecture.md) - [Working concept](../working-concept.md) - [Requirements trace](../requirements-trace.md) - [ECU catalogue](../../README.md)

<!-- Template: templates/swc-template.md -->

## 1. Purpose and Responsibilities

`SWC-BCM-DOOR` runs on the Body Control Module (`ECU-BODY-BCM`) and owns the access and locking supervision logic: central locking, remote keyless entry (RKE), keyless access and permissive unlock, walk-away locking, child-lock control, alarm arming/disarming and intrusion monitoring, and door ajar monitoring. It judges access requests and sends lock, unlock, child-lock and alarm state commands to the door modules (`ECU-BODY-DDM`) over CAN FD (`IF-BCM-DOOR-001`), and publishes access status to the cockpit domain controller and gateway (`IF-BCM-DOOR-005`).

The SWC explicitly **does not**:

- drive door latch motors, window motors, mirror motors or the alarm siren hardware (door module and alarm hardware);
- run the keyless antenna measurement or cryptographic authentication algorithms (keyless/immobilizer ECU; this SWC verifies the received authentication result and freshness information for RKE and uses keyless authorization results);
- own door ajar switches or latch position sensors (door module and hardwired switches; this SWC monitors and debounces them);
- handle window anti-pinch (door-module window SWC);
- perform UDS protocol handling (owned by `SWC-BCM-DIAG`).

**Upstream body requirements and scenarios:** `REQ-BODY-DOOR-014` (walk-away locking, ASIL QM, source `StR-BODY-ACCESS-003`) with `SCN-BODY-DOOR-021` (normal walk-away locking) and `SCN-BODY-DOOR-022` (boundary/fault), plus `REQ-BODY-DOOR-001` (central locking execution and feedback), `-002` (remote and passive keyless lock/unlock), `-003` (rear child lock), `-007` (door-ajar detection and warning), `-009` (safe state on actuator, supply or communication fault) and `-010` (security of door commands and diagnostics); `REQ-BODY-SYS-017` (authentication of external body commands), `REQ-BODY-SYS-019` (key lifecycle), `REQ-BODY-SYS-020`, `-021`, `-027`, `-028`. See the body [door control](../../../book/02-domains/body/03-functions/door-control.md) page and [body requirements catalogue](../../../book/02-domains/body/04-requirements/requirements-catalogue.md). The walk-away locking feature spec is [specs/001-walk-away-locking](../../../specs/001-walk-away-locking/spec.md).

**ASIL note:** walk-away locking and keyless functions are QM and security-relevant; they are protected by the cybersecurity controls of `REQ-BODY-SYS-016` to `REQ-BODY-SYS-019`. Requirements tagged "B (illustrative)" are provisional allocations pending the body HARA (`REQ-BODY-SYS-024`).

## 2. Ports and Interfaces

### Required Ports (inputs)

| Port | Interface / Data Type | Provider | Period / Event | Notes |
|---|---|---|---|---|
| `P-DoorStatus` | `DoorStatusType` (ajar, latch state, lock state, child lock state, window position per door) via `IF-BCM-DOOR-002` | Door modules over CAN FD | 50 ms (illustrative) | E2E check on every reception for latch/ajar; timeout 200 ms (illustrative) -> degraded |
| `P-RkeCmd` | `RkeCmdType` (lock, unlock, panic, counter, authenticator) via `IF-BCM-DOOR-003` | RF receiver over LIN or CAN FD | Event | Counter freshness and authenticator verified before use; rejected commands are rate-limited and logged |
| `P-KeyZone` | `KeyZoneType` (fob identifiers, interior/exterior zone, authentication result) via `IF-BCM-DOOR-004` | Keyless ECU over CAN FD | 100 ms (illustrative) | Timeout or invalid -> no walk-away lock, no keyless unlock |
| `P-SwitchInputs` | `DoorSwitchType` (central lock switch, child lock switch, door handle wake switches) via `IF-BCM-DOOR-007` | `IoHwAb` | Event, debounce 30 ms (illustrative) | Door handle wake is also routed to the SBC wake logic |
| `P-AjarSwitches` | `AjarSwitchType` (hood, boot/tailgate ajar) via `IF-BCM-DOOR-007` | `IoHwAb` | Event, debounce 100 ms (illustrative) | Treated like door ajar for locking and telltale |
| `P-CrashSignal` | `bool` crash detected | Restraint controller over CAN FD | Event | Triggers crash unlock request; independent of normal lock state machine |
| `P-VehicleSpeed` | `uint16` km/h | ESP/VCU over CAN FD | 20 ms (illustrative) | Inhibits remote unlock-only service tests and supports auto-lock policy; invalid -> keep last valid for 1 s |
| `P-PowerMode` | `BodyPowerModeType` | `SWC-BCM-PWR` over RTE | Event + 100 ms heartbeat | Wake reason (door handle/RKE) informs access sequence; SLEEP resets transient permissive flags |
| `P-DiagControl` | `DiagRoutineType` / `IoControlType` via `IF-BCM-DIAG-003` | `SWC-BCM-DIAG` over RTE | Event | Executed only with authenticated session, standstill and valid voltage |

### Provided Ports (outputs)

| Port | Interface / Data Type | Consumer | Period / Event | Notes |
|---|---|---|---|---|
| `P-LockCmd` | `DoorCmdType` (lock, unlock, child lock on/off, request counter, E2E) via `IF-BCM-DOOR-001` | Door modules over CAN FD | Event, retried up to 3 attempts (illustrative) | Safe default: no unlock; a failed command never falls back to unlock |
| `P-PermissiveAuth` | `AccessAuthType` (permissive unlock, permissive start, validity timer, E2E) via `IF-BCM-DOOR-006` | VCU / immobilizer over CAN FD | Event | Default "not permitted"; valid for a limited time (illustrative 10 s) and never latched across power cycles |
| `P-AccessStatus` | `AccessStatusType` (door ajar per closure, lock state, alarm state, child lock state) via `IF-BCM-DOOR-005` | Cockpit DC/cluster, gateway | 100 ms + event (illustrative) | Safety-relevant ajar status E2E-protected; invalid at receiver -> "door status unavailable" |
| `P-LockFeedback` | `LockFeedbackType` (flash count, alarm flash request) | `SWC-BCM-LIGHT` over RTE | Event | Requests hazard flash for lock/unlock confirmation and alarm |
| `P-AccessWake` | `bool` keep-awake / wake request | `SWC-BCM-PWR` over RTE | Event | Active while alarm is armed/active or a door is ajar |
| `P-DemEvent` | `DemEventType` (authentication failure, lock feedback fault, alarm trigger, door module fault) | DEM via RTE | Event | Debounced before DTC confirmation |

### Interface identifiers owned by this SWC

| Interface ID | Port | Protocol / medium | Counterpart | Content | Cycle / timeout |
|---|---|---|---|---|---|
| `IF-BCM-DOOR-001` | `P-LockCmd` | CAN FD frame, E2E protected | BCM -> door modules (`ECU-BODY-DDM`) | Lock, unlock, child-lock commands with request counter | Event, retried up to 3 attempts (illustrative); confirmed via `IF-BCM-DOOR-002` |
| `IF-BCM-DOOR-002` | `P-DoorStatus` | CAN FD frame, E2E for latch/ajar | Door modules -> BCM | Door ajar, latch state, lock state, child-lock state, window position | 50 ms (illustrative), timeout 200 ms |
| `IF-BCM-DOOR-003` | `P-RkeCmd` | LIN or CAN FD frame from RF receiver | RF receiver -> BCM | RKE lock/unlock/panic with rolling counter and authenticator | Event; replay rejected |
| `IF-BCM-DOOR-004` | `P-KeyZone` | CAN FD frame | Keyless ECU -> BCM | Fob zone presence (interior/exterior), authentication result | 100 ms (illustrative); timeout -> no walk-away lock |
| `IF-BCM-DOOR-005` | `P-AccessStatus` | CAN FD frame | BCM -> cockpit DC/cluster, gateway | Door ajar, lock state, alarm state, access status | 100 ms + event (illustrative) |
| `IF-BCM-DOOR-006` | `P-PermissiveAuth` | CAN FD frame, E2E protected | BCM -> VCU / immobilizer | Permissive unlock and start authorization with freshness | Event; default not permitted |
| `IF-BCM-DOOR-007` | `P-SwitchInputs`, `P-AjarSwitches` | Hardwired digital inputs | Central lock switch, child-lock switch, door handle wake switches, hood/boot ajar switches | Switch and ajar states | Event, debounce 30 ms (switches) / 100 ms (ajar) |

## 3. Internal Behaviour and State Machine

### 3.1 Access and locking state machine

```mermaid
stateDiagram-v2
    [*] --> Init
    Init --> UnlockedDisarmed: init complete and doors unlocked
    UnlockedDisarmed --> LockedArmed: authenticated lock or central lock switch or auto-lock
    UnlockedDisarmed --> LockedArmed: lock confirmed after walk-away timer
    UnlockedDisarmed --> WalkAwayPending: all fobs out of interior zone and all closures closed
    WalkAwayPending --> LockedArmed: lock timer elapsed and lock confirmed
    WalkAwayPending --> UnlockedDisarmed: fob inside cabin or closure ajar or door opened
    LockedArmed --> UnlockedDisarmed: authenticated unlock
    LockedArmed --> UnlockedDisarmed: crash unlock request
    LockedArmed --> AlarmActive: intrusion or tamper while armed
    AlarmActive --> LockedArmed: alarm timer expired or authenticated disarm
    LockedArmed --> Degraded: door feedback timeout or E2E failure
    UnlockedDisarmed --> Degraded: door feedback timeout or E2E failure
    Degraded --> UnlockedDisarmed: feedback valid and doors unlocked
    Degraded --> LockedArmed: feedback valid and doors locked
```

- **Init:** permissive flags and retry counters reset; the SWC waits for valid door status and key-zone frames before accepting automatic lock actions.
- **UnlockedDisarmed / LockedArmed:** the alarm is armed whenever the vehicle is locked and all closures are closed. Locking can be requested by an authenticated RKE/central lock command, the interior lock switch (subject to anti-lock-in), an auto-lock policy or walk-away locking.
- **WalkAwayPending:** entered when all authenticated fobs are outside the interior detection zone, the driver door has been closed and all doors, bonnet and boot are closed. The lock timer target is 2 s (illustrative, `REQ-BODY-DOOR-014`). The state is left for `UnlockedDisarmed` without locking if any fob is detected inside the cabin, a door opens, or any closure is ajar.
- **AlarmActive:** entered from `LockedArmed` on an unauthorized door/boot/hood opening or tamper event. The alarm requests hazard flash through `P-LockFeedback`, publishes the alarm state and stays active for a calibrated duration (illustrative 30 s) or until an authenticated disarm. Local alarm approval (for example UN R116, [UN R116 Rev. 1](https://unece.org/sites/default/files/2023-09/R116r1e.pdf), accessed 2026-12-25) is an OEM/system decision.
- **Degraded:** entered when door module feedback times out (200 ms, illustrative) or E2E fails. Lock/unlock commands for the affected door are suspended, an unintended unlock is never commanded, the ajar status is reported as invalid and an ajar warning is requested.
- **Debounce:** switch inputs 30 ms; ajar inputs 100 ms (illustrative). Lock confirmation waits up to 200 ms (illustrative) for `IF-BCM-DOOR-002` before a retry.

### 3.2 Security checks on access commands

All external lock/unlock commands (RKE, keyless, remote services via gateway) are authenticated and freshness-checked before execution (`REQ-BODY-SYS-017`). `SWC-BCM-DOOR` verifies the received counter/authenticator result, rejects replayed or invalid messages, rate-limits repeated failures and reports security events to `SWC-BCM-DIAG`/DEM. Revoked keys removed from the authorized list (`REQ-BODY-SYS-019`) are ignored even if a message carries a valid-looking counter. Keyless start/unlock permissive flags (`IF-BCM-DOOR-006`) are valid for a limited time (illustrative 10 s) and are cleared on power-mode SLEEP, authentication failure, vehicle speed above standstill or key-zone loss.

### 3.3 Child lock and anti-lock-in

- **Child lock:** the rear child-lock state is changed only by the dedicated switch (debounced, ignition/power-mode condition per OEM) or by an authenticated diagnostic routine; it is reported through `IF-BCM-DOOR-005` and remains effective across lock/unlock cycles.
- **Anti-lock-in:** if any authenticated fob is inside the cabin, a lock request from the remote, central switch or walk-away logic is rejected (or followed by an unlock request where the OEM strategy requires it) and a warning is published. A crash signal unlocks doors that are not child-locked, independent of the normal access state, within 500 ms (illustrative).

## 4. Sequence Diagram

```mermaid
sequenceDiagram
    participant RF as RF receiver - RKE
    participant DOOR as SWC-BCM-DOOR
    participant DDM as Door modules
    participant LIGHT as SWC-BCM-LIGHT
    participant VCU as VCU and immobilizer
    participant DEM as Dem
    RF->>DOOR: IF-BCM-DOOR-003 unlock with counter and authenticator
    DOOR->>DOOR: Verify counter freshness and authenticator
    alt Valid authenticated command
        DOOR->>DDM: IF-BCM-DOOR-001 unlock with E2E
        DDM-->>DOOR: IF-BCM-DOOR-002 unlocked, ajar clear
        DOOR->>DOOR: Disarm alarm
        DOOR->>LIGHT: Unlock feedback hazard flash
        DOOR->>VCU: IF-BCM-DOOR-006 permissive start valid for 10 s illustrative
    else Counter reuse or authentication failure
        DOOR->>DEM: Security event RKE authentication failed
        DOOR->>DOOR: Reject command and rate-limit further attempts
    else Door module not responding
        DOOR->>DDM: Retry command up to 3 attempts
        DOOR->>DEM: Door module communication fault
        DOOR->>DOOR: Degraded state, report door status invalid
    end
```

## 5. Use Cases

| Use Case | Trigger | Main Flow | Postcondition |
|---|---|---|---|
| `UC-BCM-DOOR-001` Remote keyless lock/unlock | Authenticated RKE lock or unlock command | Verify counter/authenticator -> send command with E2E -> confirm door status -> feedback flash -> update alarm state | Doors locked/unlocked, access status published, alarm armed/disarmed |
| `UC-BCM-DOOR-002` Walk-away locking | All fobs leave interior zone with driver door closed and all closures closed | Start 2 s timer -> send lock command -> confirm -> arm alarm -> request lock feedback | All doors locked, alarm armed, feedback given |
| `UC-BCM-DOOR-003` Keyless entry and permissive unlock/start | Door handle or start button request with authenticated fob in zone | Receive key-zone authorization -> send unlock -> publish permissive start with validity timer | Door unlocked, start permissive valid for limited time |
| `UC-BCM-DOOR-004` Child lock control | Child-lock switch or authenticated diagnostic request | Debounce request -> send child-lock command -> confirm and publish state | Rear doors child-locked/unlocked as requested |
| `UC-BCM-DOOR-005` Alarm arming/disarming | Lock or unlock transition, intrusion input while armed | Arm when locked and closed; on intrusion request alarm flash, publish alarm state; disarm on authenticated unlock | Alarm armed/disarmed, alarm events logged |
| `UC-BCM-DOOR-006` Door ajar monitoring | Door, bonnet or boot ajar switch changes, or door status frame received | Debounce -> publish ajar status/telltale -> inhibit walk-away lock -> keep BCM awake | Ajar state visible to driver, locking inhibited as required |

### Use case detail: `UC-BCM-DOOR-002` Walk-away locking

- **Actor(s):** driver carrying the key fob; supporting: keyless ECU/antennas, door modules, `SWC-BCM-LIGHT`, `SWC-BCM-PWR`.
- **Goal:** the vehicle locks itself when the driver walks away with all fobs and all closures are closed.
- **Preconditions:** vehicle parked, power mode ACC or RUN has been active, driver door opened and closed, all closures closed, keyless localization operational, no crash signal, no diagnostic routine active.
- **Trigger:** keyless ECU reports that every paired fob has left the interior detection zone.
- **Main Success Scenario:**
  1. `SWC-BCM-DOOR` confirms all closures closed and all fobs outside the interior zone.
  2. It enters WalkAwayPending and starts the lock timer (2 s target, illustrative).
  3. When the timer elapses, it sends lock-all commands with E2E over `IF-BCM-DOOR-001`.
  4. Door modules confirm locked and ajar clear over `IF-BCM-DOOR-002`.
  5. The SWC arms the alarm, requests lock feedback via `P-LockFeedback` and publishes the state via `IF-BCM-DOOR-005`.
  6. `SWC-BCM-PWR` releases the network when no other local request remains.
- **Alternative Scenarios:**
  - **A1 - Fob detected inside cabin:** walk-away timer is cancelled; doors stay unlocked; a warning is requested; `SCN-BODY-DOOR-022` fault path.
  - **A2 - Closure ajar:** lock command is withheld and the ajar status is published; the timer restarts only after all closures are closed.
  - **A3 - Driver re-enters zone:** a fob re-enters the interior zone or a door opens; the timer is cancelled.
- **Fault Scenarios:**
  - **F1 - Door module does not confirm lock:** up to 3 attempts (illustrative) are sent; then a DTC is stored, the alarm stays disarmed and no unlock fallback is sent.
  - **F2 - Key-zone frame lost:** no walk-away locking occurs while key-zone information is invalid or timed out; the existing lock state is kept.
  - **F3 - Lock command authentication or E2E failure:** the command is discarded; the failure is counted in DEM and the state remains unchanged.
- **Postconditions:** success - all doors locked, alarm armed, lock feedback given; failure - doors remain as they were, warning/DTC recorded, no unintended lock or unlock.
- **Linked Requirements and Scenarios:** `REQ-BCM-DOOR-002`, `REQ-BCM-DOOR-003`, `REQ-BCM-DOOR-005`, `REQ-BCM-DOOR-008`; `SCN-BCM-DOOR-002`, `SCN-BCM-DOOR-003`; body `REQ-BODY-DOOR-014`, `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022`.
- **Notes:** ASIL QM; security-relevant. The full BCM working concept, including the sequence and assumptions, is in [working-concept.md section 6](../working-concept.md#6-walk-away-locking-working-concept).

## 6. Requirements

| ID | Title | Requirement | Rationale | ASIL | Source | Verification | Scenarios | Status |
|---|---|---|---|---|---|---|---|---|
| `REQ-BCM-DOOR-001` | Remote keyless lock/unlock processing | The SWC shall execute an RKE lock, unlock or panic command only after verifying the rolling counter freshness and authenticator, shall issue the resulting door command within 200 ms (illustrative) of a valid command, and shall reject, rate-limit and report invalid or replayed commands as security events. | RKE is the primary convenience access path and an attractive relay/replay target. | QM | `REQ-BODY-DOOR-002`; `REQ-BODY-DOOR-010`; `REQ-BODY-SYS-017`; `REQ-BODY-SYS-019` | HIL test, RF bench test, security negative test | `SCN-BCM-DOOR-001`, `SCN-BCM-DOOR-004` | Draft |
| `REQ-BCM-DOOR-002` | Walk-away locking | When every authenticated key fob has left the interior detection zone, the driver door is closed and all doors, bonnet and boot are closed, the SWC shall lock all doors within 2 s (illustrative), arm the alarm and request lock feedback; if a fob is detected inside the cabin or any closure is ajar, it shall cancel walk-away locking and not lock. | Prevents accidental lock-in and theft; implements the canonical Task.md example. | QM | `REQ-BODY-DOOR-014`; `SCN-BODY-DOOR-021`; `SCN-BODY-DOOR-022`; `StR-BODY-ACCESS-003` | HIL test, vehicle test, key-fob range test | `SCN-BCM-DOOR-002`, `SCN-BCM-DOOR-003` | Draft |
| `REQ-BCM-DOOR-003` | Anti-lock-in protection | The SWC shall reject or reverse any lock request (remote, central switch or walk-away) while an authenticated key fob is detected inside the cabin, and shall publish a warning when a lock request is refused for this reason. | A key fob left inside must never be locked in, and the driver must be warned when locking is refused. | QM | `REQ-BODY-DOOR-014`; `StR-BODY-ACCESS-003` | HIL test, key-fob localization test, vehicle test | `SCN-BCM-DOOR-003` | Draft |
| `REQ-BCM-DOOR-004` | Keyless permissive unlock and start authorization | On an authenticated keyless request from a door handle or start button with the fob in the authorized zone, the SWC shall send the permissive unlock and start authorization over `IF-BCM-DOOR-006` with freshness protection, valid only for a limited time (illustrative 10 s); the default state shall be "not permitted". | Keyless entry and start must be granted only for an authenticated, freshly localized key and only for a limited time. | QM | `REQ-BODY-DOOR-002`; `REQ-BODY-SYS-017`; `REQ-BODY-SYS-019` | HIL test, bench keyless test, replay test | `SCN-BCM-DOOR-005` | Draft |
| `REQ-BCM-DOOR-005` | Central lock command to door modules with E2E and retry | The SWC shall send lock, unlock and child-lock commands over `IF-BCM-DOOR-001` with E2E protection, retry up to 3 attempts (illustrative) when no confirming door status arrives within 200 ms (illustrative), never use unlock as a fallback for a failed lock, and report a DTC and enter Degraded when confirmation fails. | Reliable, unambiguous commands prevent unintended lock or unlock and give the driver trustworthy feedback. | B (illustrative; confirm HARA) | `REQ-BODY-DOOR-001`; `REQ-BODY-DOOR-009`; `REQ-BODY-SYS-020`; `REQ-BODY-SYS-021`; `REQ-BODY-SYS-027` | HIL fault injection, integration test, E2E negative test | `SCN-BCM-DOOR-006` | Draft |
| `REQ-BCM-DOOR-006` | Child lock control and status | The SWC shall change the rear child-lock state only on a debounced dedicated switch request in the permitted power mode or on an authenticated diagnostic request, shall command the door modules accordingly, and shall publish the confirmed child-lock state via `IF-BCM-DOOR-005`; the child-lock state shall persist across lock/unlock cycles. | Child locks protect rear occupants, especially children, from opening doors from inside. | B (illustrative; confirm HARA) | `REQ-BODY-DOOR-003`; `StR-BODY-DOOR-001` | HIL test, vehicle test, diagnostics test | `SCN-BCM-DOOR-007` | Draft |
| `REQ-BCM-DOOR-007` | Alarm arming, disarming and intrusion monitoring | The SWC shall arm the alarm when the vehicle is locked with all closures closed and authenticated, disarm it on a valid unlock, trigger the alarm on an unauthorized door, boot or hood opening or tamper input while armed, request hazard flash via `P-LockFeedback`, publish the alarm state via `IF-BCM-DOOR-005`, and end the alarm after the configured duration (illustrative 30 s) or an authenticated disarm. | Theft protection and alarm behaviour are security-relevant and regulated where fitted. | QM | `REQ-BODY-DOOR-010`; `REQ-BODY-SYS-016`; `REQ-BODY-SYS-017`; UN R116 | HIL test, vehicle test, security negative test | `SCN-BCM-DOOR-004`, `SCN-BCM-DOOR-006` | Draft |
| `REQ-BCM-DOOR-008` | Door ajar monitoring and telltale | The SWC shall debounce door, bonnet and boot ajar inputs from `IF-BCM-DOOR-002` and `IF-BCM-DOOR-007` (illustrative 100 ms), publish the ajar state and telltale request via `IF-BCM-DOOR-005`, keep the BCM awake while a closure is ajar, and treat door feedback timeout (200 ms illustrative) or E2E failure as ajar-unknown with an ajar warning and DTC. | The driver must know when a closure is open or not fully latched, and locking logic must not trust invalid door data. | B (illustrative; confirm HARA) | `REQ-BODY-DOOR-007`; `REQ-BODY-DOOR-009`; `REQ-BODY-SYS-020`; `REQ-BODY-SYS-028` | HIL test, vehicle test, fault-injection test | `SCN-BCM-DOOR-003`, `SCN-BCM-DOOR-007` | Draft |
| `REQ-BCM-DOOR-009` | Crash unlock and access safe state | On a valid crash signal, the SWC shall request unlock of all doors that are not child-locked within 500 ms (illustrative) and request hazard warning via `P-LockFeedback`; on invalid inputs, E2E failures or internal faults it shall never command an unintended unlock and shall keep the lock state unchanged. | Occupant rescue after a crash must not be blocked by electronic locking, while spurious unlocking must be prevented. | B (illustrative; confirm HARA) | `REQ-BODY-DOOR-009`; `REQ-BODY-SYS-027`; `REQ-BODY-SYS-028` | HIL crash-signal injection, fault injection, vehicle test | `SCN-BCM-DOOR-006` | Draft |

### Scenarios

#### SCN-BCM-DOOR-001 - Remote keyless lock and unlock

- **Preconditions:** Vehicle parked in ACC or SLEEP/wake, all closures closed, door modules communicating over CAN FD, RF receiver sending authenticated RKE frames, key fob paired.
- **Trigger:** Driver presses unlock on the key fob; later presses lock.
- **Expected Behavior:** On unlock, `SWC-BCM-DOOR` verifies the counter and authenticator, sends an E2E-protected unlock command via `IF-BCM-DOOR-001` within 200 ms (illustrative), confirms "unlocked" from `IF-BCM-DOOR-002`, disarms the alarm, requests hazard feedback via `P-LockFeedback` and publishes the new lock state via `IF-BCM-DOOR-005`. On lock with no fob inside, the reverse sequence locks the doors, arms the alarm and gives lock feedback. Given/When/Then: given a valid authenticated unlock frame, when the door module confirms, then the doors unlock and the alarm is disarmed.
- **Fault Injection:** None in the main flow; door status delayed beyond 200 ms triggers the retry path covered in `SCN-BCM-DOOR-006`.
- **Recovery:** Not applicable.
- **Linked Requirements:** `REQ-BCM-DOOR-001`, `REQ-BCM-DOOR-005`; body `REQ-BODY-DOOR-001`, `REQ-BODY-DOOR-002`, `REQ-BODY-SYS-017`, `REQ-BODY-SYS-019`.

#### SCN-BCM-DOOR-002 - Walk-away locking, normal flow

- **Preconditions:** Vehicle parked in ACC/RUN, driver door opened and closed, all doors, bonnet and boot closed, all paired fobs outside the interior detection zone, keyless ECU reporting valid key-zone frames.
- **Trigger:** Keyless ECU reports all fobs have left the interior detection zone (`IF-BCM-DOOR-004`).
- **Expected Behavior:** `SWC-BCM-DOOR` enters WalkAwayPending, starts the walk-away timer, and within 2 s (illustrative) sends lock-all commands with E2E to the door modules; on confirmation it arms the alarm, requests lock feedback (hazard flash) and publishes "locked and armed" via `IF-BCM-DOOR-005`. `SWC-BCM-PWR` releases the network after the last local request is withdrawn. Given/When/Then: given all fobs outside and all closures closed, when the driver walks away, then all doors lock within 2 s.
- **Fault Injection:** None in the normal flow.
- **Recovery:** Not applicable.
- **Linked Requirements:** `REQ-BCM-DOOR-002`, `REQ-BCM-DOOR-005`; body `REQ-BODY-DOOR-014`, `SCN-BODY-DOOR-021`.

#### SCN-BCM-DOOR-003 - Walk-away canceled: key fob in cabin or door ajar

- **Preconditions:** Same as `SCN-BCM-DOOR-002`, except one paired key fob remains inside the cabin, or a door/boot is ajar.
- **Trigger:** Keyless ECU reports a fob still inside the interior zone, or a door opens / ajar input becomes active before the lock command is confirmed.
- **Expected Behavior:** `SWC-BCM-DOOR` cancels the walk-away timer, does not send a lock-all command, keeps the doors unlocked, keeps the alarm disarmed, and requests a door-ajar or fob-in-cabin warning via `IF-BCM-DOOR-005`; when the fob is later removed and all closures are closed, walk-away locking starts again. Given/When/Then: given a fob inside the cabin, when the driver walks away, then the doors stay unlocked and a warning is shown.
- **Fault Injection:** Keyless ECU stops sending `IF-BCM-DOOR-004` just before the timer elapses; door ajar switch bounces.
- **Recovery:** On valid key-zone data showing all fobs outside and a debounced all-closed condition, walk-away locking re-arms and completes; the warning clears when its cause is removed.
- **Linked Requirements:** `REQ-BCM-DOOR-002`, `REQ-BCM-DOOR-003`, `REQ-BCM-DOOR-008`; body `REQ-BODY-DOOR-007`, `REQ-BODY-DOOR-014`, `SCN-BODY-DOOR-022`.

#### SCN-BCM-DOOR-004 - Replay or invalid RKE command rejected

- **Preconditions:** Vehicle locked and alarm armed, RF receiver active on LIN/CAN FD, a previously captured valid RKE unlock frame is replayed, or an attacker jams/fuzzes the RF channel.
- **Trigger:** RF receiver forwards a frame with a reused rolling counter or failed authenticator.
- **Expected Behavior:** `SWC-BCM-DOOR` rejects the frame, sends no unlock command, keeps the alarm armed, increments the failure counter for that source and rate-limits further attempts, and reports a security event to DEM/cockpit. Given/When/Then: given a replayed unlock frame, when it arrives at the BCM, then the doors remain locked and the event is logged.
- **Fault Injection:** Replayed counter; modified authenticator; burst of invalid frames (rate limit); RF jamming so no valid frame arrives.
- **Recovery:** A valid, fresh, authenticated unlock command clears the rate limit and unlocks the vehicle; no availability loss beyond the rate-limit window is required by this requirement.
- **Linked Requirements:** `REQ-BCM-DOOR-001`, `REQ-BCM-DOOR-007`; body `REQ-BODY-DOOR-010`, `REQ-BODY-SYS-017`, `REQ-BODY-SYS-018`, `SCN-BODY-SYS-017`.

#### SCN-BCM-DOOR-005 - Keyless permissive unlock and start with key-zone loss

- **Preconditions:** Vehicle in SLEEP or ACC, authenticated fob in the driver-door exterior zone, keyless ECU and start button operational.
- **Trigger:** Driver pulls the door handle or presses the start button; in a second run the fob is removed from the zone or the keyless frames time out.
- **Expected Behavior:** On a valid keyless request, `SWC-BCM-DOOR` sends the unlock command and publishes a permissive start authorization via `IF-BCM-DOOR-006` valid for 10 s (illustrative); on key-zone loss, timeout or power-mode SLEEP the permissive flag is cleared to "not permitted" and any start authorization ends. Given/When/Then: given an authenticated fob at the door, when the handle is pulled, then the door unlocks and start is permitted for a limited time.
- **Fault Injection:** Key-zone frame stop for more than 100 ms (illustrative timeout); fob moved outside the zone after authorization; replayed keyless message.
- **Recovery:** Fresh valid key-zone frames and a new handle/start request restore the permissive authorization; no permissive state survives a timeout or sleep.
- **Linked Requirements:** `REQ-BCM-DOOR-004`; body `REQ-BODY-SYS-017`, `REQ-BODY-SYS-003`.

#### SCN-BCM-DOOR-006 - Door module feedback timeout, E2E failure and crash unlock

- **Preconditions:** Vehicle locked and armed, door modules communicating; a crash signal path is available via CAN FD.
- **Trigger:** `IF-BCM-DOOR-002` stops for more than 200 ms (illustrative) or carries an E2E failure; in a second run a valid crash signal is received.
- **Expected Behavior:** On timeout/E2E failure, `SWC-BCM-DOOR` enters Degraded, suspends lock/unlock commands for the affected door, keeps the last known lock state, publishes ajar-unknown, requests an ajar warning and stores a door-module communication DTC. On a valid crash signal, the SWC requests unlock of all non-child-locked doors within 500 ms (illustrative), requests hazard via `P-LockFeedback`, and keeps the child-locked doors locked. Given/When/Then: given locked doors, when the crash signal is valid, then the doors unlock within 500 ms; given a lost door module, then no unintended unlock is commanded.
- **Fault Injection:** Stop door feedback frames; inject wrong E2E CRC/counter; corrupted lock state value; crash signal while a door module is offline.
- **Recovery:** When valid door feedback returns, the SWC re-synchronises its lock view from `IF-BCM-DOOR-002`, leaves Degraded and heals the DTC per DEM configuration; the crash unlock request stays until it is confirmed or the wake cycle ends.
- **Linked Requirements:** `REQ-BCM-DOOR-005`, `REQ-BCM-DOOR-008`, `REQ-BCM-DOOR-009`; body `REQ-BODY-DOOR-009`, `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, `REQ-BODY-SYS-022`, `REQ-BODY-SYS-027`.

#### SCN-BCM-DOOR-007 - Sleep/wake with door ajar, alarm trigger and child lock

- **Preconditions:** Vehicle in SLEEP with alarm armed and child locks enabled; all closures closed.
- **Trigger:** Driver door is opened without an authenticated unlock (for example via a mechanical key or forced opening) during the first run; in a second run the vehicle sleeps with a rear child lock enabled, then wakes on a door handle.
- **Expected Behavior:** On door-handle wake, `SWC-BCM-PWR` wakes the BCM within the wake budget; `SWC-BCM-DOOR` validates the wake reason, detects the unauthorized opening while armed, enters AlarmActive, requests hazard flash, publishes the alarm state and keeps the BCM awake via `P-AccessWake`. On the second run, the child-lock state is preserved across sleep, reported via `IF-BCM-DOOR-005` and the rear door cannot be opened from inside. When the vehicle re-locks and all closures are closed, the alarm re-arms and the network can sleep again. Given/When/Then: given an armed vehicle in SLEEP, when a door is forced open, then the alarm is triggered and the wake is recorded.
- **Fault Injection:** Door handle wake without follow-up frame; door ajar switch stuck closed; NVM write interrupted during sleep entry (child-lock state must remain valid or fall back to last valid coding).
- **Recovery:** Authenticated unlock or alarm timeout returns the SWC to LockedArmed or UnlockedDisarmed; alarm state and security events are stored; normal sleep entry resumes after the alarm is cleared.
- **Linked Requirements:** `REQ-BCM-DOOR-006`, `REQ-BCM-DOOR-007`, `REQ-BCM-DOOR-008`; body `REQ-BODY-DOOR-003`, `REQ-BODY-DOOR-007`, `REQ-BODY-SYS-003`, `REQ-BODY-SYS-005`, `REQ-BODY-SYS-028`, `REQ-BODY-SYS-029`.

## 7. Internal Data and Error Handling

### 7.1 Key internal data

| Variable / counter | Type | Purpose |
|---|---|---|
| `accessState` | enum `Init, UnlockedDisarmed, LockedArmed, WalkAwayPending, AlarmActive, Degraded` | Access and alarm state (section 3.1) |
| `walkAwayTimer` | `uint16` ms | Time since the walk-away condition was met; target 2 s (illustrative) |
| `fobInteriorMask` / `fobOutsideMask` | bitfield per paired fob | Key-zone presence and validity from `IF-BCM-DOOR-004` |
| `doorStatusAge` / `e2eStatus` | `uint16` ms / enum | Supervises `IF-BCM-DOOR-002`; timeout 200 ms (illustrative) |
| `retryCounter[door]` | `uint8` | Lock/unlock retry count per door module (max 3 attempts, illustrative) |
| `rkeLastCounter` | `uint32` | Last accepted rolling counter per key identifier for replay detection |
| `authFailCount` / `rateLimitTimer` | `uint8` / `uint16` s | Failed authentication count and rate-limit window |
| `childLockState[rearDoor]` | `bool` | Confirmed child-lock state reported by door modules |
| `alarmState` / `alarmTimer` | enum / `uint16` s | Alarm armed/active state and duration (illustrative 30 s) |
| `permissiveStartValid` / `permissiveTimer` | `bool` / `uint16` s | Keyless permissive flag and validity timer (illustrative 10 s) |
| `crashUnlockLatched` | `bool` | Crash unlock request remains active until confirmed or wake cycle ends |

### 7.2 Error detection and reaction

| Error / condition | Detection | Reaction | Recovery |
|---|---|---|---|
| Replayed or invalid RKE/keyless command | Counter not fresh or authenticator mismatch | Reject, no actuation, increment `authFailCount`, rate-limit, security event to DEM | Valid fresh command clears rate limit |
| Key-zone frame invalid or timeout | `IF-BCM-DOOR-004` age > timeout (illustrative 300 ms) | No walk-away lock, no keyless unlock, permissive cleared; keep current lock state | Valid key-zone frames for debounce period |
| Door module feedback timeout | `IF-BCM-DOOR-002` age > 200 ms | Enter Degraded, ajar-unknown warning, stop new commands for the door, DTC | Valid feedback -> re-sync lock state |
| E2E failure on door frame | E2E CRC/counter/data-ID check fails | Discard frame, treat as feedback loss, DTC | Next valid E2E frame |
| Lock command not confirmed | No `locked` status within 200 ms after 3 attempts | No unlock fallback, alarm stays disarmed, DTC, no lock feedback flash | Manual retry or next valid lock cycle |
| Crash signal with door module offline | Crash message received, feedback missing | Request unlock with available retries; report degraded confirmation; keep hazard request | Door module recovery; unlock confirmation on next feedback |
| Fob in cabin on lock request | `fobInteriorMask` non-zero | Reject or reverse lock, warning published | Fob removed and closures closed |
| Child-lock command rejected or unconfirmed | Door status mismatch after retries | Keep last confirmed child-lock state reported, DTC | Valid confirmation from door module |
| Power mode invalid / SLEEP | RTE timeout or `P-PowerMode` = SLEEP | Clear transient permissive flags, cancel walk-away timer, keep persistent state | Valid power mode |
| NVM coding invalid | Checksum mismatch at init | Safe default: no walk-away lock, manual RKE/central lock functional, child locks reported unknown until confirmed | Authenticated recoding (`REQ-BODY-SYS-029`) |

## 8. Scheduling and Resource Notes

- **Tasks:** the access state machine, retry logic and alarm timing run in `BcmBody20ms` (20 ms); RKE message verification and crash handling run in `BcmFast10ms` (10 ms); periodic status publications and slow timers run in `BcmApp50ms`/`BcmSlow100ms`.
- **WCET budget (illustrative):** 1.0 ms in the 20 ms body task and 0.4 ms in the 10 ms fast task, about 5 to 6 % CPU; cryptographic verification of RKE authenticators may be delegated to the RF receiver/HSM. WCET must be confirmed on target.
- **Stack / heap:** static allocation only; estimated 2.5 KB stack (illustrative); key counters and child-lock state stored in NVM with checksum.
- **Reentrancy:** non-reentrant runnables; `rkeLastCounter`, `permissiveStartValid` and retry counters are accessed atomically or under OS critical sections; RTE guarantees consistent cross-SWC data.

## 9. Verification

| Level | Method | Focus | Example test IDs |
|---|---|---|---|
| Unit | White-box unit test on host/target | State transitions, walk-away timer, anti-lock-in, replay rejection, retry counter, alarm timing, child-lock persistence | `UTP-BCM-DOOR-001` to `UTP-BCM-DOOR-008` |
| Integration | SIL / component integration on RTE | RTE ports with `SWC-BCM-PWR`, `SWC-BCM-LIGHT`, `SWC-BCM-DIAG`, DEM events, CAN FD E2E mapping | `ITP-BCM-DOOR-001` |
| HIL | Hardware-in-the-loop with CAN FD restbus, RF/keyless simulation | RKE authentication, walk-away normal/boundary, door module timeouts, crash unlock, alarm, sleep/wake | `HIL-BCM-DOOR-001` to `HIL-BCM-DOOR-007` |
| Vehicle | Vehicle test and key-fob range/localization test | Walk-away locking in real geometry, lock feedback, anti-lock-in, alarm trigger, child lock | `VEH-BCM-DOOR-001` to `VEH-BCM-DOOR-003` |
| Security | Negative and penetration test | Replay, jamming, fuzzing of RKE/keyless frames, rate limiting, diagnostic unlock/routine without authentication | `SEC-BCM-DOOR-001` |
| Diagnostics | Integration test | Routine control for lock/unlock and child-lock configuration at standstill, DTC snapshot content | `ITP-BCM-DOOR-002` |

**Coverage targets (illustrative):** 100 % statement coverage and at least 95 % branch coverage for ASIL B-tagged requirements, 100 % requirement-to-test traceability.

## 10. Traceability

| Upstream requirement | This SWC requirement | Scenario | Test |
|---|---|---|---|
| `REQ-BODY-DOOR-014` (walk-away locking, QM) | `REQ-BCM-DOOR-002`, `REQ-BCM-DOOR-003` | `SCN-BCM-DOOR-002`, `SCN-BCM-DOOR-003`; body `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022` | `HIL-BCM-DOOR-002`, `HIL-BCM-DOOR-003`, `VEH-BCM-DOOR-001` |
| `REQ-BODY-DOOR-001` (central locking execution and feedback) | `REQ-BCM-DOOR-005` | `SCN-BCM-DOOR-001`; body `SCN-BODY-DOOR-001..010` block | `HIL-BCM-DOOR-001`, `ITP-BCM-DOOR-001` |
| `REQ-BODY-DOOR-002` (remote and passive keyless lock/unlock) | `REQ-BCM-DOOR-001`, `REQ-BCM-DOOR-004` | `SCN-BCM-DOOR-001`, `SCN-BCM-DOOR-005`; body `SCN-BODY-DOOR-001..010` block, `SCN-BODY-DOOR-021..030` block | `HIL-BCM-DOOR-001`, `HIL-BCM-DOOR-005`, `SEC-BCM-DOOR-001` |
| `REQ-BODY-DOOR-003` (rear child lock) | `REQ-BCM-DOOR-006` | `SCN-BCM-DOOR-007`; body `SCN-BODY-DOOR-001..010` block | `HIL-BCM-DOOR-007`, `VEH-BCM-DOOR-003` |
| `REQ-BODY-DOOR-007` (door-ajar detection and warning) | `REQ-BCM-DOOR-008` | `SCN-BCM-DOOR-003`, `SCN-BCM-DOOR-007`; body `SCN-BODY-DOOR-001..010` block | `HIL-BCM-DOOR-007`, `VEH-BCM-DOOR-003` |
| `REQ-BODY-DOOR-009` (safe state on actuator, supply or comm fault) | `REQ-BCM-DOOR-005`, `REQ-BCM-DOOR-008`, `REQ-BCM-DOOR-009` | `SCN-BCM-DOOR-006`; body `SCN-BODY-DOOR-001..010` block | `HIL-BCM-DOOR-006` |
| `REQ-BODY-DOOR-010` (security of door commands and diagnostics) | `REQ-BCM-DOOR-001`, `REQ-BCM-DOOR-007` | `SCN-BCM-DOOR-004`; body `SCN-BODY-DOOR-021..030` block | `SEC-BCM-DOOR-001` |
| `REQ-BODY-SYS-017` (authentication) | `REQ-BCM-DOOR-001`, `REQ-BCM-DOOR-004`, `REQ-BCM-DOOR-007` | `SCN-BCM-DOOR-004`, `SCN-BCM-DOOR-005`; body `SCN-BODY-SYS-017` | `SEC-BCM-DOOR-001`, `HIL-BCM-DOOR-004` |
| `REQ-BODY-SYS-019` (key lifecycle) | `REQ-BCM-DOOR-001`, `REQ-BCM-DOOR-004` | `SCN-BCM-DOOR-004` | `SEC-BCM-DOOR-001` |
| `REQ-BODY-SYS-020` (timeouts/invalid values) | `REQ-BCM-DOOR-005`, `REQ-BCM-DOOR-008` | `SCN-BCM-DOOR-006`, `SCN-BCM-DOOR-007`; body `SCN-BODY-SYS-020` | `HIL-BCM-DOOR-006` |
| `REQ-BODY-SYS-021` (E2E) | `REQ-BCM-DOOR-005`, `REQ-BCM-DOOR-009` | `SCN-BCM-DOOR-006`; body `SCN-BODY-SYS-021` | `HIL-BCM-DOOR-006` |
| `REQ-BODY-SYS-027` (safe state) | `REQ-BCM-DOOR-005`, `REQ-BCM-DOOR-009` | `SCN-BCM-DOOR-006`; body `SCN-BODY-SYS-027` | `HIL-BCM-DOOR-006` |
| `REQ-BODY-SYS-028` (telltales/warnings) | `REQ-BCM-DOOR-008`, `REQ-BCM-DOOR-009` | `SCN-BCM-DOOR-003`, `SCN-BCM-DOOR-007` | `HIL-BCM-DOOR-007` |
| `REQ-BODY-SYS-016` (cybersecurity process) | `REQ-BCM-DOOR-001`, `REQ-BCM-DOOR-007` | `SCN-BCM-DOOR-004` | `SEC-BCM-DOOR-001` |

**Note on access IDs:** the access-and-security body page ([access-and-security.md](../../../book/02-domains/body/03-functions/access-and-security.md), ID blocks `REQ-BODY-DOOR-011..030`, `REQ-BODY-ACC-001..010`) is now published. Alarm and keyless convenience requirements are mapped to `REQ-BODY-DOOR-002`, `-010` and the `REQ-BODY-ACC-001..010` block; refine the block references to exact IDs and confirm coverage in a follow-up review.

Feature-level V-Model artifacts: walk-away locking is specified in [specs/001-walk-away-locking/](../../../specs/001-walk-away-locking/spec.md); this SWC page supplies the SWC-level allocation (`REQ-BCM-DOOR-002`, `SCN-BCM-DOOR-002`, `SCN-BCM-DOOR-003`, `IF-BCM-DOOR-001/002/004`) that the feature spec refines. The working concept is in [working-concept.md section 6](../working-concept.md#6-walk-away-locking-working-concept).

## 11. References

- [UNECE Regulation No. 116 Rev. 1 (anti-theft and alarm systems)](https://unece.org/sites/default/files/2023-09/R116r1e.pdf) (accessed 2026-12-25).
- [UNECE Regulation No. 11 (door latches and hinges, EUR-Lex)](https://eur-lex.europa.eu/eli/reg/2019/1354) (accessed 2026-12-25).
- [UNECE Regulation No. 155 (cybersecurity)](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) (accessed 2026-12-25).
- [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) (accessed 2026-12-25).
- [ISO 11898-1:2024](https://www.iso.org/standard/86384.html), [ISO 11898-2:2026](https://www.iso.org/standard/90697.html) (accessed 2026-12-25).
- [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/), [AUTOSAR E2E Protocol R22-11](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf) (accessed 2026-12-25).
- [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html) (accessed 2026-12-25).
- Repository: [body requirements catalogue](../../../book/02-domains/body/04-requirements/requirements-catalogue.md), [stakeholder needs](../../../book/02-domains/body/04-requirements/stakeholder-needs.md), [BCM working concept](../working-concept.md), [BCM architecture](../architecture.md), [ECU catalogue](../../README.md).
- Reality cross-check for access, security and wake/sleep claims: see [BCM README section 10](../README.md#10-references-and-reality-cross-check) and [working-concept.md section 11](../working-concept.md#11-references-and-reality-cross-check).
