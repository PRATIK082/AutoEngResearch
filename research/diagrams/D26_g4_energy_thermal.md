---
id: D26_g4_energy_thermal
title: "G4 Energy, Charging & Thermal Flows"
type: reference
summary: "EV energy, charging, and thermal control flows with derating decisions."
layer: cross-domain
tags: [documentation, domain/energy-thermal, domain/powertrain, safety/iso26262, ota]
status: draft
confidence: needs-verification
related: [G4_energy_thermal]
last_reviewed: 2026-12-22
---

# G4 Energy, Charging & Thermal Flows

## Main workflow / problem flow

```mermaid
flowchart TD
    A[Driver trip or charging request] --> B[BMS estimates SoC/SoH/SoP]
    B --> C[Thermal manager evaluates battery/motor/cabin temps]
    C --> D[Energy manager allocates propulsion, HVAC, charging power]
    D --> E{Operating context}
    E -->|DC fast charge| F[Preconditioning + charger protocol negotiation]
    E -->|Cold weather drive| G[Cabin/battery heating competes with range]
    E -->|High load or hot ambient| H[Cooling demand rises]
    F --> I{Thermal or protocol limit reached?}
    G --> I
    H --> I
    I -->|No| J[Deliver requested power/charge rate]
    I -->|Yes| K[Derate power / limit charge / shed loads]
    K --> L[Driver sees slower charge or reduced performance]
    B --> M[Estimation/model error or sensor lag]
    M --> N[Range error, aging risk, or safety margin pressure]
```

## Condition / solution path

```mermaid
flowchart TD
    S[Charging/thermal event] --> T{Primary constraint?}
    T -->|Battery too cold/hot for fast charge| U[Route-based preconditioning + thermal scheduling]
    T -->|Cell/temp imbalance or aging uncertainty| V[Conservative SoC/SoP limits + calibration/update validation]
    T -->|Charger/protocol mismatch| W[ISO 15118/DIN/GB-T/CHAdeMO/NACS interoperability handling]
    T -->|Thermal runaway risk signal| X[Protective shutdown, isolation, cooling, service action]
    U --> Y{Within safe envelope?}
    V --> Y
    W --> Y
    X --> Y
    Y -->|Yes| Z[Apply controlled power profile and monitor sensors]
    Y -->|No| AA[Hard derate or stop charge; require human/service approval]
    Z --> AB[Log data for diagnostics and calibration]
    AA --> AB
    AB --> AC{Field issue repeats?}
    AC -->|Yes| AD[Update model/calibration via validated release process]
    AC -->|No| AE[Continue normal operation]
```

## Source basis

- [research/G4_energy_thermal.md](../G4_energy_thermal.md)
- Grounded in G4 summary and problem records including G4-001, G4-002, G4-005, G4-006, G4-007, G4-017, G4-021, G4-027, G4-030, and G4-032.
