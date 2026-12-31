# SWC-<ECU>-<NAME>: <Software Component Name>

<!-- Template: templates/swc-template.md -->

## 1. Purpose and Responsibilities

One paragraph on what the SWC does, which ECU it runs on, and what it explicitly does not do.

## 2. Ports and Interfaces

### Required Ports (inputs)

| Port | Interface / Data Type | Provider | Period / Event | Notes |
|---|---|---|---|---|
| P-... | <data type> | <SWC / BSW / IO> | <cycle / event> | <timeout, validity> |

### Provided Ports (outputs)

| Port | Interface / Data Type | Consumer | Period / Event | Notes |
|---|---|---|---|---|
| P-... | <data type> | <SWC / actuator> | <cycle / event> | <safe default> |

## 3. Internal Behaviour and State Machine

```mermaid
stateDiagram-v2
    [*] --> Init
    Init --> Idle: init complete
    Idle --> Active: request valid
    Active --> Fault: fault detected
    Fault --> Idle: recovered
```

## 4. Sequence Diagram

```mermaid
sequenceDiagram
    participant IO as IO / Sensor
    participant SWC as SWC
    participant ACT as Actuator
    IO->>SWC: signal
    SWC->>ACT: command
```

## 5. Use Cases

| Use Case | Trigger | Main Flow | Postcondition |
|---|---|---|---|
| UC-<ECU>-<SWC>-001 | ... | ... | ... |

## 6. Requirements

| ID | Requirement | ASIL | Verification | Scenarios |
|---|---|---|---|---|
| REQ-<ECU>-<SWC>-001 | The SWC shall ... | QM | HIL / SIL / unit test | SCN-... |

## 7. Internal Data and Error Handling

- Key state variables, counters, and validity flags.
- Error detection and reaction table (invalid input, timeout, RAM/ROM test, actuator fault).

## 8. Scheduling and Resource Notes

Task period, WCET budget (illustrative if not sourced), stack/heap considerations, reentrancy.

## 9. Verification

Unit tests, interface tests, integration tests, HIL scenarios, coverage expectations.

## 10. Traceability

| Upstream requirement | This SWC requirement | Scenario | Test |
|---|---|---|---|
| REQ-BODY-... | REQ-... | SCN-... | UTP/ITP/STP or HIL test ID |

## 11. References

- ...
