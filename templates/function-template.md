# <Function Name>

<!-- Template: templates/function-template.md. Required headings follow Task.md exactly; keep them in order.
     Replace placeholders; remove template comments before merge. -->

## Purpose

Customer-visible behaviour and the engineering purpose of the function. Name the domain and the owning ECU.

## Actors and Components

| Actor / Component | Role | Location (ECU / sensor / actuator) |
|---|---|---|
| <driver> | Requests the function | HMI switch / stalk |
| <BCM> | Decision owner | ECU |
| <actuator> | Executes the command | <lamp / motor / latch> |

## Preconditions

- Vehicle power mode: <e.g. READY or ACC>
- <Precondition 2>
- <Precondition 3>

## Inputs and Outputs

| Direction | Signal / Interface | Source / Destination | Type | Notes |
|---|---|---|---|---|
| In | <signal> | <switch / sensor / CAN> | bool / enum / uint8 | <debounce, validity> |
| Out | <signal> | <actuator / CAN> | bool / PWM | <forced off in fault> |

## State Machine

```mermaid
stateDiagram-v2
    [*] --> Off
    Off --> Active: Request
    Active --> Off: Cancel
    Active --> Fault: Invalid input
    Fault --> Off: Recovered
```

Name the states, events, guards, and transitions. Keep the diagram readable.

## Normal Flow

1. <step 1>
2. <step 2>
3. <step 3>

## Alternative Flow

- **<Alternative case>**: <steps>

## Fault Flow

- **Sensor invalid**: <response, DTC>
- **Actuator failure**: <response, degradation>
- **Network loss**: <timeout, fallback>
- **Low voltage**: <threshold, safe behaviour>

## Requirements

| ID | Title | Requirement | Rationale | ASIL | Source | Verification | Scenarios | Status |
|---|---|---|---|---|---|---|---|---|
| REQ-BODY-XXX-001 | <title> | The <ECU> shall <behaviour>. | <why> | QM | StR-BODY-XXX-001 | HIL test | SCN-BODY-XXX-001 | Draft |

At least 5 functional requirements; add performance, safety, security, and diagnostic requirements as needed. Use the full field set from `templates/requirement-template.md` when a table row is too narrow.

## Scenarios

#### SCN-BODY-XXX-001 - <Title>

- **Preconditions**: ...
- **Trigger** / **When**: ...
- **Expected Behaviour** / **Then**: ...
- **Fault Injection**: ...
- **Recovery**: ...
- **Linked Requirements**: REQ-BODY-XXX-001

At least 3 scenarios covering normal, boundary, and fault conditions. Include the relevant failure categories (sensor failure, actuator failure, network loss, low voltage, sleep/wake, diagnostics).

## Diagnostics

List DTCs (UDS ISO 14229), masking conditions, debounce, healing, freeze-frame data, and diagnostic services used (0x22, 0x2F, 0x31, etc.). Use illustrative DTC codes only when marked as examples and aligned with vendor/SAE J2012 naming.

## Safety and Security

- **Safety**: ASIL allocation, safe state, degradation, hazard link (ISO 26262 / ISO 21448).
- **Security**: authentication, tamper detection, access control, logging (ISO/SAE 21434).

## Failure Modes and Degradation

| Failure mode | Effect | Detection | Safe reaction / degradation |
|---|---|---|---|
| <sensor stuck> | <effect> | <plausibility> | <fallback> |

## Interfaces

| Interface / Signal | Peer | Network / Bus | Direction | Notes |
|---|---|---|---|---|
| <signal> | <ECU> | CAN FD / LIN / private | In/Out | <cycle, timeout> |

## Open Questions

- <question> - <impact>

## Reality Cross-Check

| Claim | Source | Notes |
|---|---|---|
| <claim> | [<source>](https://example.com) | accessed 2026-12-25 |

## References

1. [<title>](https://example.com)
