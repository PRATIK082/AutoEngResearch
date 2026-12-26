# SWC-ZC-GATEWAY: Zonal Multi-Protocol Gateway and Service Proxy

**SWC ID:** SWC-ZC-GATEWAY  
**ECU:** [ECU-ZONE-ZCU](../README.md)  
**Partitions:** P1 Classic AUTOSAR body/QM (CAN FD/LIN routing, network management) and P3 Adaptive AUTOSAR (SOME/IP service proxy, time synchronization) - see [architecture](../architecture.md)  
**Status:** Draft (working baseline for review, 2026-12-25)  
**Sources accessed:** 2026-12-25

## 1. Purpose and Responsibilities

SWC-ZC-GATEWAY runs on the zonal controller and connects the zone's legacy buses and local signals to the vehicle Ethernet backbone. It routes CAN FD and LIN signals to Ethernet and back, exposes configured body signals and services as SOME/IP services (service proxy), translates and re-computes end-to-end (E2E) protection across bus technologies, maintains the zone time base, routes diagnostic sessions (DoIP/UDS to CAN FD and LIN), coordinates network management and sleep/wake, and enforces gateway filtering rules.

**It does:** route configured signals and service events between CAN FD, LIN (through [SWC-ZC-IO](SWC-ZC-IO.md)) and Ethernet; validate and transform signals (scaling, unit and signal mapping, SOME/IP serialization); verify and re-compute E2E protection for safety-related signals; supervise source timeouts and substitute configured safe defaults; proxy SOME/IP methods, events and fields with service discovery; route UDS diagnostic requests between DoIP, ISO-TP/CAN FD and UDSonLIN; maintain and distribute time synchronization (gPTP / IEEE 802.1AS illustrative, AUTOSAR time sync); run AUTOSAR CAN network management (partial networking where configured) and Ethernet network management; enforce firewall, allowlist and rate-limit rules; timestamp events and logs.

**It does not:** execute body function logic (SWC-ZC-IO or central HPC functions); serve local UDS services itself (Dcm/DM in the BSW); own the TCP/IP, SOME/IP or DoIP protocol stacks (platform BSW/Adaptive stack); decide security policy (the P4 security partition owns policy; the gateway enforces it); provide the eFuse power protection (SWC-ZC-POWER); manage A/B update banks (SWC-ZC-UPDATE). The gateway routes update traffic for SWC-ZC-UPDATE but does not verify packages.

**Safety relevance (illustrative).** Routing and E2E translation carry safety-related body signals (for example anti-pinch or lighting commands) and must not corrupt, duplicate, delay or reorder them beyond the E2E tolerances. The E2E translation requirement inherits the ASIL of the protected signal (illustrative baseline ASIL B, up to ASIL D), consistent with `REQ-BODY-SYS-021`; all other gateway requirements are QM. Background: [gateways and networks](../../../book/01-vehicle-ee-architecture/gateways-and-networks.md), [service-oriented communication](../../../book/03-platform/middleware/service-oriented-communication.md), [Classic/Adaptive coexistence](../../../book/03-platform/middleware/coexistence-in-zonal.md).

## 2. Ports and Interfaces

### Required Ports (inputs)

| Port | Interface / Data Type | Provider | Period / Event | Notes |
|---|---|---|---|---|
| P-GW-01 | `IF-ZC-GATEWAY-001` `CanFdRxFrame` (id, dlc, data, timestamp, channel) | CanIf / COM stack (P1) | Event; main function 5 ms (illustrative) | One instance per CAN FD channel; bus-off and error state from CanSM |
| P-GW-02 | `LinFrame` from LIN master (id, data, checksum, cluster) | [SWC-ZC-IO](SWC-ZC-IO.md) via RTE (P1) | Per LIN schedule, 10-50 ms (illustrative) | Frame timeouts signalled by SWC-ZC-IO |
| P-GW-03 | `IF-ZC-GATEWAY-002` `SomeIpMessage` (service id, instance id, method/event/field id, payload, client id) | SOME/IP stack / `ara::com` (P3) | Event | Service discovery entries handled by the stack; authorization checked against policy |
| P-GW-04 | `IF-ZC-GATEWAY-003` `DoipPdu` (source address, target address, payload, connection id) | DoIP stack (P3/P1 as configured) | Event | Only allowed tester addresses and activated connections |
| P-GW-05 | `IF-ZC-GATEWAY-005` `TimeBase` (synchronized time, status, rate) | EthTSyn / StbM (P1) and time sync service (P3) | Event / cyclic | Status: synchronized, holdover, free-running |
| P-GW-06 | `IF-ZC-GATEWAY-006` `NmState` (bus sleep, prepare sleep, repeat message, normal operation, ready sleep; per channel) | CanNm / Ethernet NM (BSW) | Event plus 100 ms cyclic | Drives routing state machine and sleep coordination |
| P-GW-07 | `IF-ZC-GATEWAY-007` `SecurityVerdict` (allow, deny, rate-limit; rule id; reason) | P4 security partition | Event | Policy decisions for firewall and service access |
| P-GW-08 | `IF-ZC-POWER-004` `ZonePowerMode`, `LoadShedLevel` | [SWC-ZC-POWER](SWC-ZC-POWER.md) | Event plus 100 ms cyclic | Routing state follows zone power mode |
| P-GW-09 | `RoutedBodySignal` / `RoutedBodyCmd` | [SWC-ZC-IO](SWC-ZC-IO.md), local SWCs | 10-20 ms | Signals to translate toward CAN FD, LIN or SOME/IP |
| P-GW-10 | `DiagRouteReq` (local CAN FD or DoIP diagnostic request for a remote ECU) | Dcm / DoIP stack | Event | Routed to CAN FD via ISO-TP or LIN via UDSonLIN |

### Provided Ports (outputs)

| Port | Interface / Data Type | Consumer | Period / Event | Notes |
|---|---|---|---|---|
| P-GW-11 | `IF-ZC-GATEWAY-001` `CanFdTxFrame` (id, dlc, data, channel) | CanIf / COM stack (P1) | Event, cyclic or triggered | Safe default: no transmission on a failed or sleeping channel |
| P-GW-12 | `LinTxFrame` to LIN master (frame id, data, cluster) | [SWC-ZC-IO](SWC-ZC-IO.md) via RTE | Per LIN schedule | Gateway never drives the LIN bus directly; the LIN master schedules it |
| P-GW-13 | `IF-ZC-GATEWAY-002` `SomeIpMessage` (notification, method response, field response) | SOME/IP stack / `ara::com` (P3) | Event | Only to subscribed and authorized clients |
| P-GW-14 | `IF-ZC-GATEWAY-003` `DoipResponsePdu` (target tester, payload) | DoIP stack | Event | Routed response from CAN FD/LIN ECUs |
| P-GW-15 | `IF-ZC-GATEWAY-004` `RoutedSignal` (signal id, value, validity, timestamp) | [SWC-ZC-IO](SWC-ZC-IO.md) and local consumers | 10-20 ms | Invalid flag propagated on timeout/E2E failure; never silently replaced by stale values |
| P-GW-16 | `IF-ZC-GATEWAY-005` `TimeStampInfo` (timestamp, time status) | Dem, UPDATE, P4 security log, local SWCs | Event | Fallback free-running time flagged as not synchronized |
| P-GW-17 | `IF-ZC-GATEWAY-006` `NmRequest` / `WakeEvent` (channel, request type) | SWC-ZC-POWER, BswM, SWC-ZC-IO | Event | Wake events only after wake-frame validation |
| P-GW-18 | `IF-ZC-GATEWAY-007` `SecurityEvent` (event type, source, count, timestamp) | P4 security partition, Dem | Event | Firewall violations, E2E failures, malformed traffic |

### Data Types

| Data type | Definition | Range / notes |
|---|---|---|
| `CanFdRxFrame` / `CanFdTxFrame` | CAN FD frame | 11-bit or 29-bit identifier, 0-64 byte payload, channel id, timestamp; classic CAN frames 0-8 byte |
| `LinFrame` | LIN frame | 6-bit protected id, 1-8 byte data, checksum, cluster id |
| `SomeIpMessage` | SOME/IP message per AUTOSAR PRS | Service id, instance id, method/event/field id, payload, client id, session/return code |
| `DoipPdu` | DoIP diagnostic message | Tester logical address, ECU logical address, UDS payload, connection id |
| `RouteEntry` | Routing configuration row | Source type/id, destination type/id, cycle, timeout, E2E profile, DataID mapping, safe default, enabled flag |
| `E2EHeader` | E2E protection data | DataID, counter, CRC, optional timestamp (profile-dependent) |
| `TimeBase` | Synchronized or local time | 64-bit nanoseconds plus status (synchronized, holdover, free-running) |
| `NmState` | Network-management state | Bus sleep, prepare bus sleep, repeat message, normal operation, ready sleep |

## 3. Internal Behaviour and State Machine

The gateway lifecycle is driven by zone power mode, network-management state and channel health. Routing is active only in `Routing`; channel failures move to `Degraded` without stopping healthy channels, and stale values from failed channels are never forwarded.

```mermaid
stateDiagram-v2
    [*] --> Offline
    Offline --> Init: wake or power mode RUN
    Init --> Routing: all configured channels started
    Init --> Degraded: channel start timeout
    Routing --> Degraded: bus-off or channel fault
    Degraded --> Routing: channel recovered
    Routing --> SleepPending: NM no communication on all channels
    Degraded --> SleepPending: power mode OFF and timers running
    SleepPending --> Sleep: routing stopped and timers expired
    SleepPending --> Routing: valid wake frame or request
    Sleep --> Init: wake event
    Routing --> Init: reset or channel reconfiguration
```

**Gateway routing pipeline**

1. **Receive and filter:** channel state check, identifier/service allowlist, length and format check, firewall verdict for Ethernet traffic, rate limiting.
2. **Verify:** E2E check (DataID, counter, CRC) for protected signals; SecOC verification for configured signals; timestamp with the synchronized time base.
3. **Transform:** signal extraction and scaling, unit conversion, signal-to-service mapping, SOME/IP serialization or deserialization; E2E re-computation with the destination DataID and profile.
4. **Schedule and transmit:** cyclic, event or change-triggered transmission with minimum interval, per-priority queues and drop policy; no transmission on a sleeping or failed channel.
5. **Supervise:** per-signal timeout counters; on timeout mark the signal invalid, substitute the configured safe default for consumers that need a value, and record a DTC.

```mermaid
flowchart LR
    subgraph SRC["Inbound traffic"]
        C1["CAN FD body bus frames"]
        L1["LIN frames via SWC-ZC-IO"]
        E1["Ethernet SOME/IP services"]
        D1["DoIP diagnostic PDUs"]
    end
    subgraph GW["SWC-ZC-GATEWAY"]
        FW["Firewall, allowlist and rate limit"]
        E2E["E2E verify and recompute"]
        RT["Route table and signal mapping"]
        SP["SOME/IP service proxy and discovery"]
        DR["Diagnostic router DoIP to DoCAN and UDSonLIN"]
        NM["Network management, supervision and time sync"]
    end
    subgraph DST["Outbound traffic"]
        C2["CAN FD frames"]
        L2["LIN frames to SWC-ZC-IO"]
        E2["SOME/IP events and responses"]
        D2["UDS requests to ECUs"]
    end
    C1 --> FW
    L1 --> FW
    E1 --> FW
    D1 --> DR
    FW --> E2E
    E2E --> RT
    RT --> C2
    RT --> L2
    RT --> SP
    SP --> E2
    DR --> D2
    D2 --> C2
    D2 --> L2
    NM --> C2
    NM --> L2
```

**Network management behaviour (illustrative).** CAN FD channels use AUTOSAR CAN network management with partial networking where configured: a node stays asleep unless a wake-up frame matches its configured filter ([AUTOSAR CAN NM](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_CANNetworkManagement.pdf), accessed 2026-12-25). The gateway coordinates the zone sleep decision with SWC-ZC-POWER: it reports `NmState` and does not stop routing until every active channel has reached sleep preparation or is faulted. A wake frame or a valid service request moves `Sleep` back to `Init`.

## 4. Sequence Diagram

**Signal routing from CAN FD to a SOME/IP event**

```mermaid
sequenceDiagram
    participant ECU as Body ECU on CAN FD
    participant CAN as CanIf and COM stack
    participant GW as SWC-ZC-GATEWAY
    participant HPC as Central HPC service
    ECU->>CAN: CAN FD frame with E2E header
    CAN->>GW: CanFdRxFrame
    GW->>GW: check channel, identifier allowlist, length and E2E
    alt E2E valid and fresh
        GW->>GW: update timeout monitor and route table
        GW->>GW: map signals and serialize SOME/IP event
        GW->>HPC: SomeIpMessage event notification
    else E2E invalid or timeout
        GW->>GW: discard value, mark signal invalid, set safe default
        GW->>HPC: RoutedSignal with invalid flag
        GW->>GW: store DTC and security event
    end
```

**Diagnostic routing from DoIP to a LIN slave (UDSonLIN)**

```mermaid
sequenceDiagram
    participant T as Diagnostic tester
    participant GW as SWC-ZC-GATEWAY
    participant IO as SWC-ZC-IO LIN master
    participant ECU as LIN slave ECU
    T->>GW: DoIP diagnostic request
    GW->>GW: check tester address, firewall and target address
    GW->>IO: DiagRouteReq for LIN slave
    IO->>ECU: UDSonLIN request frame in schedule
    ECU-->>IO: UDSonLIN response frame
    IO-->>GW: LinFrame response
    GW-->>T: DoIP response PDU
    Note over GW,IO: P2 timing budget is supervised, timeout returns the applicable UDS negative response
```

## 5. Use Cases

| Use Case | Trigger | Main Flow | Postcondition |
|---|---|---|---|
| UC-ZC-GATEWAY-001 Route CAN FD signals to Ethernet SOME/IP | New CAN FD frame for a routed signal | Validate frame and E2E, update supervision, map payload, send SOME/IP event to subscribers | HPC service receives a fresh event within 100 ms (illustrative); consumers see invalid flag on failure |
| UC-ZC-GATEWAY-002 Route a diagnostic session from DoIP to CAN FD or LIN | DoIP request from an allowed tester to a remote ECU address | Check address and firewall, translate to ISO-TP or UDSonLIN, route response back, supervise P2 timing | Tester receives response or a defined negative response; no unauthorized route |
| UC-ZC-GATEWAY-003 Coordinate network sleep and selective wake | Power mode OFF and NM timers; later wake frame or request | Negotiate NM across channels, stop routing, enter Sleep; on wake validate matching frame, restart Init/Routing | Zone sleeps with buses asleep; non-matching frames do not wake the application |
| UC-ZC-GATEWAY-004 Reject unauthorized or malformed traffic while preserving safety routing | Flood, malformed SOME/IP, disallowed CAN id or DoIP address | Drop and rate-limit offending traffic, log security event, keep other channels and safety signals routed | Safety routing unaffected; security event recorded; attacker cannot reach protected services |

#### UC-ZC-GATEWAY-001 - Route CAN FD signals to Ethernet SOME/IP

- **Actors:** Body ECU on CAN FD (source), central HPC service (subscriber), P3 SOME/IP proxy.
- **Goal:** The subscriber receives fresh, E2E-valid body signals as SOME/IP events.
- **Preconditions:** Zone in RUN, both channels in `Routing`, subscriber discovered and authorized.
- **Trigger:** CAN FD frame received for a routed signal.
- **Main success scenario:** (1) Accept frame by identifier allowlist and length. (2) Verify E2E header. (3) Update signal value, timestamp and timeout monitor. (4) Serialize and send SOME/IP notification. (5) Log E2E failure count only on fault.
- **Alternative A1 - event-triggered signal unchanged:** no transmission unless change exceeds the configured threshold or cycle demands it.
- **Alternative A2 - subscriber not yet discovered:** value is kept as latest value; no buffered replay of history.
- **Fault F1 - E2E counter jump or CRC error:** discard value, mark invalid, send invalid flag or safe default per route configuration, set DTC and security event counter.
- **Fault F2 - CAN FD channel bus-off:** signal times out, invalid flag sent, channel moved to `Degraded`, DTC stored.
- **Postconditions:** Success: subscriber receives fresh event within 100 ms (illustrative). Degraded: invalid flag or safe default, DTC stored.
- **Linked requirements and scenarios:** REQ-ZC-GATEWAY-001, REQ-ZC-GATEWAY-002, REQ-ZC-GATEWAY-003; SCN-ZC-GATEWAY-001, SCN-ZC-GATEWAY-003.

#### UC-ZC-GATEWAY-002 - Route a diagnostic session from DoIP to CAN FD or LIN

- **Actors:** External diagnostic tester (DoIP client), target CAN FD ECU or LIN slave, SWC-ZC-IO (LIN master).
- **Goal:** UDS requests and responses flow between tester and target ECU through the zone controller with correct addressing and timing.
- **Preconditions:** Tester on an allowed address, gateway in `Routing`, target ECU address configured.
- **Trigger:** DoIP diagnostic request addressed to a remote ECU.
- **Main success scenario:** (1) Validate tester address and target route. (2) Check firewall and session rules. (3) Translate to ISO-TP (CAN FD) or UDSonLIN (LIN via SWC-ZC-IO). (4) Forward response to tester. (5) Enforce P2/P2* supervision (illustrative routing overhead at most 10 ms per direction).
- **Alternative A1 - target address unknown:** return the applicable ISO 14229-1 negative response (for example 0x31 requestOutOfRange) and log.
- **Alternative A2 - target busy:** return the applicable negative response (for example 0x21 busyRepeatRequest); tester retries.
- **Fault F1 - no response from target before P2*:** return the applicable negative response, record DTC; tester may repeat.
- **Fault F2 - unauthorized tester or disallowed address:** reject at firewall, record security event, no routing.
- **Postconditions:** Success: response received in time. Failure: defined negative response, no firewall bypass, event logged.
- **Linked requirements and scenarios:** REQ-ZC-GATEWAY-004, REQ-ZC-GATEWAY-008; SCN-ZC-GATEWAY-004.

#### UC-ZC-GATEWAY-003 - Coordinate network sleep and selective wake

- **Actors:** SWC-ZC-POWER, CanNm/Ethernet NM, transceivers, SWC-ZC-IO.
- **Goal:** All zone buses sleep together; only matching wake events wake the zone.
- **Preconditions:** Zone in RUN/ACC, routing active.
- **Trigger:** Power mode OFF leads to NM ready-sleep and prepare-sleep; later a candidate wake frame or request.
- **Main success scenario:** (1) Release NM requests after power OFF. (2) Stop routing when no channel needs communication. (3) Report NM state to SWC-ZC-POWER. (4) Enter `Sleep` after timers expire. (5) On wake, validate frame against wake-up filter; matching frame triggers `Init`; non-matching traffic is ignored.
- **Alternative A1 - update power hold active:** NM sleep is deferred while SWC-ZC-UPDATE holds the zone awake.
- **Fault F1 - one channel stuck in normal operation:** zone stays in `SleepPending`, DTC stored after timeout, sleep retried.
- **Fault F2 - spurious wake / noise frame:** rejected by wake filter or partial networking check, counted, no application wake.
- **Postconditions:** Success: buses asleep, wake latency within 100 ms after valid wake (illustrative, `REQ-BODY-SYS-003`).
- **Linked requirements and scenarios:** REQ-ZC-GATEWAY-006, REQ-ZC-GATEWAY-007; SCN-ZC-GATEWAY-005.

#### UC-ZC-GATEWAY-004 - Reject unauthorized or malformed traffic while preserving safety routing

- **Actors:** P4 security partition, external or in-vehicle attacker traffic source, SWC-ZC-GATEWAY.
- **Goal:** Undesired Ethernet/CAN/diagnostic traffic is dropped and logged without disturbing safety routing.
- **Preconditions:** Zone in `Routing`, firewall policy loaded.
- **Trigger:** Flood, malformed SOME/IP message, disallowed CAN identifier, disallowed DoIP address or replayed diagnostic request.
- **Main success scenario:** (1) Classify traffic against allowlist and policy. (2) Drop disallowed or malformed traffic. (3) Apply rate limit per source/service. (4) Report security event to P4. (5) Continue routing authorized traffic normally.
- **Alternative A1 - traffic within allowed template at high rate:** rate-limited; excess dropped and counted.
- **Fault F1 - policy service unavailable:** fail closed for protected services (deny), keep statically allowed safety routing per fallback rule; log.
- **Fault F2 - CPU load spike from flood:** bounded queues and task budgets keep P2/P1 safety routing within its time budget; excess traffic dropped.
- **Postconditions:** Safety routing unaffected; security event stored; attack surface limited.
- **Linked requirements and scenarios:** REQ-ZC-GATEWAY-008, REQ-ZC-GATEWAY-009; SCN-ZC-GATEWAY-006, SCN-BODY-SYS-016.

## 6. Requirements

| ID | Title / Requirement | Rationale | ASIL | Source | Verification | Linked Scenarios | Status |
|---|---|---|---|---|---|---|---|
| REQ-ZC-GATEWAY-001 | **Multi-bus signal routing with supervision.** The SWC shall route configured signals between CAN FD, LIN (via SWC-ZC-IO) and Ethernet according to the CRC-protected routing table, enforce per-signal cycle and timeout supervision (timeout illustrative 100 ms), and substitute the configured safe default or mark the signal invalid when a source is missing or invalid. | Consistent body function behaviour across buses and detection of lost signals. | QM | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-022` | Test - HIL routing matrix and timeout injection; Analysis - routing table review | SCN-ZC-GATEWAY-001, SCN-BODY-SYS-020 | Draft |
| REQ-ZC-GATEWAY-002 | **SOME/IP service proxy.** The SWC shall expose configured body signals and services on Ethernet as SOME/IP services per AUTOSAR FO PRS SOME/IP Protocol R25-11 (methods, events, fields, service discovery) and map them to CAN FD/LIN signals; it shall answer only subscribed and authorized clients. | Service-oriented integration of the body zone into the Ethernet backbone. | QM | `REQ-BODY-SYS-020`; AUTOSAR FO PRS SOME/IP Protocol R25-11 | Test - HIL SOME/IP conformance, subscription and authorization tests | SCN-ZC-GATEWAY-001, SCN-ZC-GATEWAY-006 | Draft |
| REQ-ZC-GATEWAY-003 | **E2E verification and translation.** For safety-related signals, the SWC shall verify the E2E protection (DataID, counter, CRC per AUTOSAR E2E PRS R22-11) on receipt, never forward an invalid E2E-protected value, and recompute E2E protection with the configured profile and DataID mapping when translating between CAN FD, LIN and SOME/IP. | End-to-end protection across heterogeneous bus segments (`REQ-BODY-SYS-021`). | B | `REQ-BODY-SYS-021`; AUTOSAR FO PRS E2E Protocol R22-11 | Test - HIL E2E fault injection (CRC, counter, repetition, delay, masquerade); Analysis - E2E configuration review | SCN-ZC-GATEWAY-003, SCN-BODY-SYS-021 | Draft |
| REQ-ZC-GATEWAY-004 | **Diagnostic routing DoIP to CAN FD and LIN.** The SWC shall route UDS requests received over DoIP (ISO 13400-2) or local CAN FD to the addressed CAN FD ECU via ISO-TP (ISO 15765-2) or LIN slave via UDSonLIN (ISO 14229-7), enforce address and session rules, supervise P2/P2* timing, and meet the routing overhead budget (illustrative at most 10 ms per direction). | External and local tester access to zone ECUs (`REQ-BODY-SYS-012`, `-015`). | QM | `REQ-BODY-SYS-012`, `REQ-BODY-SYS-014`, `REQ-BODY-SYS-015`; ISO 13400-2:2025; ISO 14229-1:2026; ISO 14229-7:2022; ISO 15765-2:2024 | Test - HIL diagnostic routing, timing measurement and negative tests | SCN-ZC-GATEWAY-004, SCN-BODY-SYS-012, SCN-BODY-SYS-015 | Draft |
| REQ-ZC-GATEWAY-005 | **Time synchronization and timestamping.** The SWC shall maintain a synchronized time base from IEEE 802.1AS (gPTP) and AUTOSAR time synchronization, distribute time to local SWCs, and timestamp diagnostic snapshots, security events and update logs with that time base plus status (synchronized, holdover, free-running); on loss of synchronization it shall fall back to a local clock flagged as not synchronized. | Consistent event ordering, logging and time-sensitive SOME/IP traffic. | QM | IEEE 802.1AS-2020; AUTOSAR FO PRS Time Synchronization Protocol R24-11 | Test - bench offset measurement and grandmaster-loss injection | SCN-ZC-GATEWAY-007 | Draft |
| REQ-ZC-GATEWAY-006 | **Network management and coordinated sleep/selective wake.** The SWC shall run AUTOSAR CAN network management (with partial networking where configured) and Ethernet network management, coordinate sleep entry with SWC-ZC-POWER and SWC-ZC-UPDATE, and ignore non-matching wake frames without waking the application. | Low quiescent current and deterministic coordinated sleep (`REQ-BODY-SYS-002`, `-004`, `-023`). | QM | `REQ-BODY-SYS-004`, `REQ-BODY-SYS-023`; AUTOSAR CP SWS CAN Network Management R25-11 | Test - HIL NM, partial-networking wake and false-wake test; vehicle sleep test | SCN-ZC-GATEWAY-005, SCN-BODY-SYS-004, SCN-BODY-SYS-023 | Draft |
| REQ-ZC-GATEWAY-007 | **Bus-off and degraded routing.** On bus-off or channel failure, the SWC shall stop transmitting on the failed channel, keep other channels and routing paths operational, mark signals from the failed channel invalid, report the fault, and initiate CAN state manager recovery (AUTOSAR CanSM). | Network degradation containment (`REQ-BODY-SYS-022`). | QM | `REQ-BODY-SYS-022`; AUTOSAR CP SWS CAN State Manager R25-11 | Test - HIL bus-off fault injection and recovery measurement | SCN-ZC-GATEWAY-002, SCN-BODY-SYS-022 | Draft |
| REQ-ZC-GATEWAY-008 | **Gateway firewall and traffic policing.** The SWC shall enforce the configured acceptance rules (allowlist of identifiers, services and diagnostic addresses; payload format checks; rate limits; malformed-packet rejection), forward only permitted traffic, and report violations as security events to the security partition without blocking safety-critical routing. | Limits attack propagation between network segments (ISO/SAE 21434, UNECE R155). | QM | `REQ-BODY-SYS-016`, `REQ-BODY-SYS-017`; ISO/SAE 21434:2021; UNECE R155 | Test - fuzz, penetration and rate-limit tests; Analysis - firewall rule review | SCN-ZC-GATEWAY-006, SCN-BODY-SYS-016 | Draft |
| REQ-ZC-GATEWAY-009 | **Configuration integrity and secured reconfiguration.** The SWC shall load the routing table, signal mapping and firewall rules from a CRC-protected configuration that can be changed only in a secured diagnostic session (0x2E/0x31 after 0x27/0x29), and shall reject an invalid configuration by falling back to the last known-good table and setting a DTC. | Configuration errors or unauthorized changes could misroute safety signals (`REQ-BODY-SYS-029`). | QM | `REQ-BODY-SYS-029`, `REQ-BODY-SYS-014`; ISO 14229-1:2026 | Test - HIL corrupt configuration and unauthorized write attempt | SCN-ZC-GATEWAY-004, SCN-BODY-SYS-029 | Draft |

### Scenarios

#### SCN-ZC-GATEWAY-001 - CAN FD signal to SOME/IP event routing

- **Preconditions:** Zone in RUN, CAN FD body channel and Ethernet backbone in `Routing`, central HPC subscribed to the body service, routing table CRC valid.
- **Trigger:** Body ECU sends a CAN FD frame carrying a door/latch status signal and a safety-related lighting status signal with valid E2E.
- **Expected Behavior:** Both signals are validated, updated and forwarded as SOME/IP events (or mapped local signals) within 100 ms end to end (illustrative); timestamps carry the synchronized time base; no duplicate or stale event is sent.
- **Fault Injection:** Second variant injects a counter jump in the E2E header of the safety signal.
- **Recovery:** Invalid signal is not forwarded; consumers receive the invalid flag/safe default; DTC and security event counter increment; routing continues for valid signals.
- **Linked Requirements:** REQ-ZC-GATEWAY-001, REQ-ZC-GATEWAY-002, REQ-ZC-GATEWAY-003; `SCN-BODY-SYS-020`.

#### SCN-ZC-GATEWAY-002 - Bus-off on the CAN FD body channel

- **Preconditions:** Zone in RUN, CAN FD body channel active with routing to Ethernet, a second CAN FD channel and Ethernet healthy.
- **Trigger:** CAN FD body channel is forced bus-off (fault injection: repeated dominant error frames).
- **Expected Behavior:** Gateway stops transmitting on the failed channel; signals sourced from that channel are marked invalid with safe defaults; Ethernet/SOME/IP proxy and the second CAN FD channel continue routing; CanSM recovery starts; DTC stored with channel and time.
- **Fault Injection:** Bus-off held for 2 s (illustrative), then released; second variant forces a transceiver error.
- **Recovery:** CanSM re-integrates the channel; signals become valid again after fresh frames; DTC heals after a fault-free cycle.
- **Linked Requirements:** REQ-ZC-GATEWAY-001, REQ-ZC-GATEWAY-007; `SCN-BODY-SYS-022`.

#### SCN-ZC-GATEWAY-003 - E2E fault on a routed safety signal

- **Preconditions:** Zone in RUN, an E2E-protected safety signal (for example a window anti-pinch status or lighting command) routed from CAN FD to Ethernet SOME/IP and/or LIN.
- **Trigger:** Fault injection: CRC error, counter increment by 2, repeated frame, delayed frame beyond the configured maximum age, or masqueraded DataID.
- **Expected Behavior:** For every injected case the gateway detects the E2E violation, does not forward the value, marks the signal invalid or substitutes the configured safe default, keeps E2E counter continuity on the destination segment, and stores a DTC/security event.
- **Fault Injection:** Each E2E failure mode injected separately at the source segment.
- **Recovery:** After fault-free frames resume, the signal becomes valid again; the DTC heals per the diagnostic configuration.
- **Linked Requirements:** REQ-ZC-GATEWAY-003, REQ-ZC-GATEWAY-008; `SCN-BODY-SYS-021`.

#### SCN-ZC-GATEWAY-004 - Diagnostic routing from DoIP to LIN and CAN FD

- **Preconditions:** Gateway in `Routing`, DoIP connection from an allowed tester address, target LIN slave (through SWC-ZC-IO) and CAN FD ECU configured in the diagnostic route table.
- **Trigger:** Tester sends UDS ReadDataByIdentifier (0x22) to the LIN slave and to the CAN FD ECU over DoIP.
- **Expected Behavior:** Requests are validated, routed via UDSonLIN and ISO-TP respectively, responses return over DoIP within the P2 budget; routing overhead at most 10 ms per direction (illustrative); non-configured target addresses receive the applicable negative response.
- **Fault Injection:** LIN slave stops responding (timeout); tester sends a request to a disallowed address; tester repeats the request too quickly (rate limit).
- **Recovery:** Appropriate negative response returned, DTC stored for the unresponsive target, security event for the disallowed address; normal routing resumes after the fault clears.
- **Linked Requirements:** REQ-ZC-GATEWAY-004, REQ-ZC-GATEWAY-009; `SCN-BODY-SYS-012`, `SCN-BODY-SYS-015`.

#### SCN-ZC-GATEWAY-005 - Coordinated sleep and selective wake

- **Preconditions:** Zone in ACC, all channels active; a CAN FD partial-networking wake filter and a local wake path configured.
- **Trigger:** Power mode OFF, NM timers expire; later a non-matching CAN frame arrives, followed by a matching wake frame.
- **Expected Behavior:** Routing stops and the zone enters `Sleep` after NM timers; the non-matching frame is ignored without waking the application; the matching wake frame triggers `Init` and `Routing`, and network commands are accepted within 100 ms of the valid wake (illustrative).
- **Fault Injection:** One CAN FD channel is held in normal operation by a faulty node (variant); Ethernet link partner sends spurious traffic (second variant).
- **Recovery:** Gateway stays in `SleepPending`, keeps non-wake functions off, sets DTC after the timeout, and completes sleep when the fault clears; spurious traffic is counted and dropped.
- **Linked Requirements:** REQ-ZC-GATEWAY-006, REQ-ZC-GATEWAY-007; `SCN-BODY-SYS-004`, `SCN-BODY-SYS-023`.

#### SCN-ZC-GATEWAY-006 - Malformed or flooded Ethernet traffic

- **Preconditions:** Gateway in `Routing`; normal safety signal routing active between CAN FD and Ethernet; firewall policy loaded.
- **Trigger:** Ethernet flood of malformed SOME/IP messages and disallowed DoIP requests (security fault injection).
- **Expected Behavior:** Firewall and rate limiter drop the offending traffic; CPU and queue budgets keep safety routing within its timing budget; security events are logged to P4 with count and timestamp; no protected service responds to unauthorized clients.
- **Fault Injection:** Sustain the flood for 60 s (illustrative); second variant also injects a valid-looking SOME/IP request from an unauthorized client.
- **Recovery:** After the flood stops, traffic counters are reported, no lasting degradation, security event available for incident analysis.
- **Linked Requirements:** REQ-ZC-GATEWAY-002, REQ-ZC-GATEWAY-008, REQ-ZC-GATEWAY-009; `SCN-BODY-SYS-016`.

#### SCN-ZC-GATEWAY-007 - Loss of gPTP time synchronization

- **Preconditions:** Gateway synchronized to the vehicle gPTP grandmaster, timestamps marked synchronized.
- **Trigger:** Ethernet grandmaster disappears (fault injection: link disruption or Sync timeout).
- **Expected Behavior:** Time base enters holdover then free-running; timestamps for DTC snapshots, security events and update logs carry the not-synchronized status; routing of real-time signals is unaffected; DTC/log entry is recorded.
- **Fault Injection:** Grandmaster loss for 30 s (illustrative); second variant injects an implausible time jump.
- **Recovery:** Time base resynchronizes when the grandmaster returns; status changes back to synchronized without affecting logs already written.
- **Linked Requirements:** REQ-ZC-GATEWAY-005; `SCN-BODY-SYS-020`.

## 7. Internal Data and Error Handling

**Key state variables**

| Variable | Meaning | Initial / safe value |
|---|---|---|
| `gwState` | Gateway lifecycle state (Offline ... Sleep) | Offline |
| `routeTable[ ]`, `firewallRules[ ]`, `configCrc` | CRCs of routing, mapping and firewall configuration | CRC verified at start-up; mismatch -> last known-good or no routing |
| `signalMonitor[ ]` | Per-signal last value, timestamp, timeout counter, validity | invalid / safe default |
| `e2eState[ ]` | Per-signal E2E counter/last-check state | invalid until first valid frame |
| `nmState[ ]` | Per-channel network-management state | bus sleep |
| `diagSession[ ]` | Active DoIP-to-CAN/LIN routing sessions and timers | none |
| `timeStatus` | synchronized, holdover, free-running | free-running |
| `firewallCounters[ ]` | Dropped/rate-limited counts per rule and source | 0 |
| `busOffCount`, `channelErrorState` | CAN channel error counters and state | 0 / normal |

**Error detection and reaction**

| Fault | Detection | Reaction | Safe state | Recovery |
|---|---|---|---|---|
| E2E check fails | CRC, counter, DataID or timing check | Drop value; mark invalid; safe default; DTC; security counter | Consumers use safe default | Valid E2E frames for a configured number of cycles |
| Signal source timeout | Per-signal timeout counter (3 missed cycles or configured time, illustrative) | Mark invalid, substitute default, DTC | Safe default at consumers | Fresh valid signal |
| CAN bus-off / channel error | CanSM / controller state | Stop TX on channel, keep other channels, start recovery, DTC | Failed channel silent; other channels routed | CanSM recovery and fresh frames |
| SOME/IP message malformed | Length/format/ID check | Drop, log, rate-limit | No response to malformed request | - |
| SOME/IP or DoIP from unauthorized source | Firewall verdict / allowlist | Drop, security event, rate limit | Protected service unreachable | - |
| DoIP target unreachable / timeout | Diagnostic route supervision | Negative response per ISO 14229-1, DTC | No lingering session | Next valid request |
| NM timeout on a channel | NM timer / ComM state | Report to SWC-ZC-POWER, hold sleep, DTC after timeout | No sleep with active bus | NM traffic resumes or channel fault handled |
| Time sync loss | Sync message timeout / plausibility | Holdover then free-running with status flag, DTC | Timestamps flagged not synchronized | Resynchronization |
| Configuration CRC error | Start-up or write verification | Reject invalid table, fall back to last known-good, DTC | Routing limited to verified table | Secured reconfiguration |
| Security policy service unavailable | Heartbeat / timeout from P4 | Fail closed for protected services; keep statically allowed safety routing; log | Protected services denied | P4 service returns |
| Routing queue overflow | Queue watermark | Drop lowest-priority traffic first; count; never drop safety routing | Safety signals get priority | Load drops |

## 8. Scheduling and Resource Notes

| Task / runnable | Period | Trigger | WCET budget (illustrative) | Notes |
|---|---|---|---|---|
| CAN FD fast routing (P1) | 5 ms | Cyclic / RX interrupt | 2 ms | Allowlist, E2E check, route lookup, transmit request; static buffers, no dynamic allocation |
| Signal mapping / timeout supervision (P1) | 20 ms | Cyclic | 2 ms | Timeout counters, invalid flags, default substitution |
| LIN gateway exchange (P1) | Per LIN schedule | RTE event from SWC-ZC-IO | 1 ms | Copies frames between routing table and LIN master interface |
| Network management and sleep supervision (P1) | 100 ms | Cyclic / NM callback | 2 ms | NM state, sleep coordination, wake handling |
| SOME/IP proxy and service mapping (P3) | Event + 20 ms | SOME/IP stack event | 3 ms (excluding stack) | Serialization/deserialization, subscription handling; bounded queues to P1 |
| Diagnostic routing (P1/P3) | Event | DoIP/ISO-TP/UDSonLIN event | 2 ms | Session table fixed size; per-session timers |
| Time synchronization and log timestamping (P1/P3) | Event + 1 s | Sync event / cyclic | 1 ms | Distribution of time base and status |

- Fast-path routing runs in P1 and never blocks on P3; where the Adaptive partition is busy or crashed, CAN FD/LIN routing continues in P1 and only SOME/IP proxy functions are unavailable (degraded mode).
- Shared-memory queues between P1 and P3 are fixed-size with single writer per direction, sequence counters and overflow policy (drop lowest priority).
- Buffers are statically allocated; the diagnostic session table, routing table and firewall counters have fixed upper bounds (configuration limits).
- Routing and firewall configuration changes are applied atomically (double-buffered table with CRC check) so no frame is routed with a half-updated table.

## 9. Verification

| Level | Verification | Examples |
|---|---|---|
| Unit | Requirement-based unit tests, structural coverage | Route lookup, timeout counters, E2E check and recompute logic, firewall rule evaluation, config CRC/rollback, diagnostic address checks |
| Interface | Stack and driver interface tests | CanIf/CanTp, LinIf via SWC-ZC-IO, SOME/IP stack serde, DoIP session handling, shared-memory E2E channels |
| Integration | HIL with CAN FD rest bus, LIN rest-bus simulation, Ethernet switch, gPTP grandmaster and DoIP tester | Routing matrix, E2E fault injection, bus-off recovery, diagnostic routing and timing, NM/partial-networking wake, firewall/fuzz tests, P4-unavailable fallback |
| System / vehicle | Network integration tests | End-to-end latency measurement, sleep/wake and quiescent current, cross-zone service discovery, tester access through the real diagnostic connector |
| Analysis / review | Routing and firewall rule review, timing analysis | Route table completeness and DataID mapping, firewall rule and rate-limit review, FFI load test with P2 activity |

## 10. Traceability

| Upstream requirement | This SWC requirement | Body scenarios | SWC scenarios | Test |
|---|---|---|---|---|
| `REQ-BODY-SYS-020` | REQ-ZC-GATEWAY-001 | `SCN-BODY-SYS-020` | SCN-ZC-GATEWAY-001 | HIL-ZC-GW-001 (routing matrix), HIL-ZC-GW-002 (timeout injection) |
| `REQ-BODY-SYS-020` | REQ-ZC-GATEWAY-002 | `SCN-BODY-SYS-020` | SCN-ZC-GATEWAY-001, SCN-ZC-GATEWAY-006 | HIL-ZC-GW-003 (SOME/IP conformance and subscription) |
| `REQ-BODY-SYS-021` | REQ-ZC-GATEWAY-003 | `SCN-BODY-SYS-021` | SCN-ZC-GATEWAY-003 | HIL-ZC-GW-004 (E2E fault injection) |
| `REQ-BODY-SYS-012`, `-014`, `-015` | REQ-ZC-GATEWAY-004 | `SCN-BODY-SYS-012`, `SCN-BODY-SYS-015` | SCN-ZC-GATEWAY-004 | HIL-ZC-GW-005 (DoIP to LIN/CAN routing and timing) |
| IEEE 802.1AS / time sync | REQ-ZC-GATEWAY-005 | `SCN-BODY-SYS-020` | SCN-ZC-GATEWAY-007 | HIL-ZC-GW-006 (time sync loss) |
| `REQ-BODY-SYS-004`, `-023` | REQ-ZC-GATEWAY-006 | `SCN-BODY-SYS-004`, `SCN-BODY-SYS-023` | SCN-ZC-GATEWAY-005 | HIL-ZC-GW-007 (NM and partial networking) |
| `REQ-BODY-SYS-022` | REQ-ZC-GATEWAY-007 | `SCN-BODY-SYS-022` | SCN-ZC-GATEWAY-002 | HIL-ZC-GW-008 (bus-off recovery) |
| `REQ-BODY-SYS-016`, `-017` | REQ-ZC-GATEWAY-008 | `SCN-BODY-SYS-016`, `SCN-BODY-SYS-017` | SCN-ZC-GATEWAY-006 | HIL-ZC-GW-009 (firewall and fuzz), PENTEST-ZC-GW-001 |
| `REQ-BODY-SYS-029`, `-014` | REQ-ZC-GATEWAY-009 | `SCN-BODY-SYS-029` | SCN-ZC-GATEWAY-004, SCN-ZC-GATEWAY-006 | HIL-ZC-GW-010 (configuration integrity) |

## 11. References

1. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) - accessed 2026-12-25.
2. [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform) - accessed 2026-12-25.
3. [AUTOSAR FO PRS SOME/IP Protocol R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf) - accessed 2026-12-25.
4. [AUTOSAR FO PRS SOME/IP Service Discovery Protocol R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf) - accessed 2026-12-25.
5. [AUTOSAR FO PRS E2E Protocol R22-11](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf) - accessed 2026-12-25.
6. [AUTOSAR FO PRS Time Synchronization Protocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_TimeSyncProtocol.pdf) - accessed 2026-12-25.
7. [AUTOSAR CP R25-11 - Specification of CAN Network Management](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_CANNetworkManagement.pdf) - accessed 2026-12-25.
8. [AUTOSAR CP R25-11 - Specification of CAN State Manager](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_CANStateManager.pdf) - accessed 2026-12-25.
9. [AUTOSAR CP R25-11 - Specification of Diagnostic Communication Manager](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) - accessed 2026-12-25.
10. [AUTOSAR CP R25-11 - Specification of Diagnostic over IP](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf) - accessed 2026-12-25.
11. [ISO 13400-2:2025 - Diagnostic communication over IP (DoIP)](https://www.iso.org/standard/13400-2) - accessed 2026-12-25.
12. [ISO 14229-1:2026 - Unified diagnostic services, application layer](https://www.iso.org/standard/87962.html); [ISO 14229-7:2022 - UDSonLIN](https://www.iso.org/standard/81381.html) - accessed 2026-12-25.
13. [ISO 15765-2:2024 - DoCAN transport protocol](https://www.iso.org/standard/84211.html) - accessed 2026-12-25.
14. [ISO 11898-2:2016 - CAN physical layer](https://www.iso.org/standard/67244.html); [ISO 17987-1:2025 - LIN Part 1](https://www.iso.org/standard/85125.html) - accessed 2026-12-25.
15. [IEEE 802.1AS-2020 - Timing and Synchronization](https://standards.ieee.org/ieee/802.1AS/7134/) - accessed 2026-12-25.
16. [ISO/SAE 21434:2021 - Road vehicles - Cybersecurity engineering](https://www.iso.org/standard/70918.html) - accessed 2026-12-25.
17. [UNECE R155 - Cyber security and cyber security management system](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) - accessed 2026-12-25.
18. Internal: [gateways and networks](../../../book/01-vehicle-ee-architecture/gateways-and-networks.md); [service-oriented communication](../../../book/03-platform/middleware/service-oriented-communication.md); [diagnostics platform](../../../book/03-platform/diagnostics/README.md); [UDS services and transports](../../../book/03-platform/diagnostics/uds-services.md); [architecture](../architecture.md).
