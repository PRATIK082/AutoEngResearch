---
id: D24_g2_vehicle_domains
title: "G2 Vehicle Domain Integration Flows"
type: reference
summary: "Cross-domain vehicle software flows and integration-risk resolution paths."
layer: cross-domain
tags: [documentation, domain/adas, domain/powertrain, domain/body-comfort, architecture/zonal]
status: draft
confidence: needs-verification
related: [G2_vehicle_domains]
last_reviewed: 2026-12-22
---

# G2 Vehicle Domain Integration Flows

## Main workflow / problem flow

```mermaid
flowchart TD
    A[Vehicle feature request] --> B{Domain}
    B -->|ADAS| C[Sensor fusion + ML/ODD behavior]
    B -->|Powertrain/EV| D[Calibration + torque/energy control]
    B -->|Body/comfort| E[BCM feature logic + I/O timing]
    B -->|Chassis/braking| F[Safety-critical control loops]
    C --> G[Shared actuators/compute/data]
    D --> G
    E --> G
    F --> G
    G --> H[Cross-domain integration]
    H --> I{Interaction defect or constraint?}
    I -->|Timing/scheduling conflict| J[Real-time misses / unsafe priority]
    I -->|Variant/calibration mismatch| K[Late rework across variants]
    I -->|Safety/security boundary| L[Mixed-criticality certification risk]
    J --> M[Field/warranty/launch risk]
    K --> M
    L --> M
```

## Condition / solution path

```mermaid
flowchart TD
    S[Integration issue detected] --> T{Primary domain pressure?}
    T -->|ADAS perception/ODD| U[Define ODD + scenario tests + model/data traceability]
    T -->|Powertrain calibration| V[Model/DOE calibration + variant change propagation]
    T -->|Body feature growth| W[Modular BCM/platform boundaries + variant governance]
    T -->|Chassis/brake safety| X[Safety analysis + deterministic timing + HIL/vehicle tests]
    U --> Y{Shared compute architecture?}
    V --> Y
    W --> Y
    X --> Y
    Y -->|Distributed ECUs| Z[Contain by interface contracts and domain validation]
    Y -->|Zonal/HPC consolidation| AA[Partition mixed-criticality + enforce timing/resource budgets]
    Z --> AB{Residual risk?}
    AA --> AB
    AB -->|Yes| AC[Escalate to cross-domain review and targeted retest]
    AB -->|No| AD[Release with monitoring and variant-specific evidence]
```

## Source basis

- [research/G2_vehicle_domains.md](../G2_vehicle_domains.md)
- Grounded in G2 summary and problem records including G2-001, G2-002, G2-003, G2-004, G2-005, G2-006, G2-007, and cross-cutting observations.
