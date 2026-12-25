---
id: DE-FEAT-XXX
title: "Feature Record — <Feature name>"
type: feature-reference
summary: "One-sentence description of feature boundary and engineering purpose."
layer: swc-application
tags: []
platform: []
status: draft
confidence: illustrative
related: []
last_reviewed: "YYYY-MM-DD"
---

# Feature Record — <Feature name>

## 1. Identity and boundary
- Feature ID:
- Domain / subdomain:
- Vehicle programme / platform applicability:
- Included and excluded functions:
- Customer / vehicle outcome:
- Feature owner:
- Status and confidence:

## 2. Stakeholders and use cases

| Stakeholder | Need / use case | Priority / rationale |
|---|---|---|
| Driver / occupant | | |
| Vehicle / domain controller | | |
| Manufacturing / service | | |
| Fleet / backend / regulator | | |

## 3. Context and assumptions
- Vehicle modes:
- Environmental conditions:
- Power constraints:
- Hardware/sensor/actuator assumptions:
- Network/platform assumptions:
- Variants and market differences:
- Open assumptions:

## 4. Requirements

| Requirement ID | Level | Shall statement | Parent/rationale | Applicability | Verification |
|---|---|---|---|---|---|
| | Stakeholder / system / functional / software / hardware | | | | |

## 5. Functional decomposition

| Function ID | Function | Inputs | Outputs | State/mode | Candidate owner |
|---|---|---|---|---|---|
| | | | | | |

## 6. Scenarios and state machine

| Scenario ID | Preconditions | Trigger | Expected result | Fault/boundary | Verification |
|---|---|---|---|---|---|
| | Normal / boundary / fault / degraded / startup / sleep / update | | | | |

Add a Mermaid state or sequence diagram where useful.

## 7. Candidate ECU / compute allocation

| Function | Candidate ECU / partition | Allocation reason | Constraints / alternative |
|---|---|---|---|
| | | | |

Allocation is a proposal until supported by the target platform architecture.

## 8. Interfaces and I/O

| Interface ID | Signal/service/pin | Producer | Consumer | Type/unit/scaling | Timing/timeout | Validity/fault |
|---|---|---|---|---|---|---|
| | | | | | | |

## 9. Software architecture
- AUTOSAR Classic SWCs / ports / runnables:
- AUTOSAR Adaptive services / ara::com:
- OS / process / partition:
- BSW / MCAL / drivers:
- State management:
- NVM / calibration / variant coding:
- Bootloader / update / rollback:

## 10. Safety, cybersecurity and privacy
- HARA / safety analysis links:
- Safety goals / ASIL allocation (cite approved analysis):
- Fault containment / degraded state:
- TARA / security controls:
- External trust boundaries:
- Data privacy considerations:
- Open questions:

## 11. Diagnostics and recovery

| Fault/event | Detection owner | Qualification | DTC/event | Driver/service effect | Recovery |
|---|---|---|---|---|---|
| | | | | | |

## 12. Verification and validation

| Test level | Objective | Scenarios / coverage | Evidence |
|---|---|---|---|
| Unit / component | | | |
| SIL / vECU / MIL | | | |
| Integration | | | |
| HIL | | | |
| Vehicle / field | | | |

## 13. Change impact and traceability
Parent/child requirements; ECU/hardware/interface; source/configuration/calibration; affected variants; regression scope; related G2/G5 problems; applicable standards/evidence; previous baseline and change reason.

## 14. Sources and open questions

| Claim / decision | Source / rationale | Evidence class | Last checked |
|---|---|---|---|
| | | verified-source / multi-source / engineering-reference / assumption | |
