# <Domain Name> Domain

<!-- Template: templates/domain-template.md. Replace every <placeholder>; delete comments before merge. -->

## 1. Domain Scope and Boundaries

Describe what the domain owns, what it explicitly does not own, and where it overlaps or exchanges signals with other domains. State the operating conditions (speed, power mode, temperature) that shape the domain.

## 2. Typical ECUs, Sensors, Actuators, and Network Interfaces

| Element | Type | Typical Examples | Interfaces / Networks |
|---|---|---|---|
| <ECU> | ECU | <example> | <CAN FD / LIN / Ethernet / private bus> |
| <sensor> | sensor | <example> | <interface> |
| <actuator> | actuator | <example> | <interface> |

## 3. Core Functions and Subfunctions

| Function | Subfunctions | Owning ECU (typical) | Safety relevance |
|---|---|---|---|
| <function> | <subfunction 1>, <subfunction 2> | <ECU> | <QM / ASIL> |

## 4. Software Platform Choices

Explain the realistic platform split (Classic AUTOSAR, Adaptive AUTOSAR, bare-metal/RTOS, Linux, Android Automotive, QNX, hypervisor) and why. Link to `book/03-platform/`.

## 5. Safety, Security, Diagnostics, and Update Concerns

- **Safety**: relevant ISO 26262 ASIL context, ISO 21448 SOTIF where applicable, safe states, degradation.
- **Security**: attack surface, ISO/SAE 21434 / UNECE R155 expectations, secure boot, access control.
- **Diagnostics**: UDS services (ISO 14229) typically used, DTC strategy, freeze frames.
- **Update**: OTA/update constraints, A/B partitions, rollback.

## 6. Key Requirement Categories

| Category | What belongs here | Example IDs |
|---|---|---|
| Functional | ... | REQ-... |
| Performance / timing | ... | REQ-... |
| Safety | ... | REQ-... |
| Security | ... | REQ-... |
| Diagnostics / configuration | ... | REQ-... |

## 7. Key Scenario Categories

Normal operation, boundary conditions, sensor failure, actuator failure, network loss, low voltage, sleep/wake, diagnostics, and any domain-specific fault. Link to scenario files.

## 8. Domain-Level Diagrams

```mermaid
flowchart LR
    SRC["<source / sensor>"] --> ECU["<ECU>"]
    ECU --> ACT["<actuator>"]
```

Add a context diagram and, where useful, a state or sequence diagram. Validate Mermaid syntax.

## 9. Open Questions and Research Gaps

- <Question> - why it matters, what evidence is missing.

## 10. Related Domains and Links

- [<Other domain>](../<domain>/README.md)
- [<Platform page>](../../03-platform/<area>/README.md)
- [Requirements traceability](../book/04-requirements/traceability-matrix.md) - adjust the relative path when copying this template into a domain folder.

## Reality Cross-Check

| Claim | Source | Notes |
|---|---|---|
| <claim> | [<source title>](https://example.com) | accessed 2026-12-25 |

## References

1. [<title>](https://example.com)
