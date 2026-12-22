---
id: D27_g5_domain_deep_dive
title: "D27 — G5 Vehicle Domain Deep-Dive Integration Map"
type: reference
summary: "Cross-domain integration view of G5 vehicle domains, shared-resource hotspots, and the contract/gate path needed to prevent integration-time discovery."
layer: cross-domain
tags: [documentation, domain/adas, domain/powertrain, domain/body-comfort, domain/infotainment, architecture/zonal, autosar/classic, autosar/adaptive]
platform: [AUTOSAR Classic, AUTOSAR Adaptive]
status: draft
confidence: needs-verification
related:
  - {id: G5_domain_deep_dive, rel: source}
  - {id: W7_asil_mixed_criticality_multicore, rel: see-also}
  - {id: D22_w7_asil_multicore, rel: see-also}
last_reviewed: "2026-12-22"
---

# D27 — G5 Vehicle Domain Deep-Dive Integration Map

## Purpose

This diagram summarizes G5's domain deep-dive: eight vehicle domains, their shared-resource hotspots, and how domain problems become vehicle problems when integration contracts are fragmented. It is grounded in G5-001..G5-032, not new evidence.

## Diagram 1 — Main workflow / problem flow (domains collide through shared resources)

```mermaid
flowchart TB
    subgraph DOMAINS["Vehicle domains (G5, 4 records each)"]
        MW["Middleware<br/>G5-001..004<br/>gateways, time sync, versioning"]
        BODY["Body<br/>G5-005..008<br/>BCM I/O, access, variants, wake/power"]
        PT["Powertrain<br/>G5-009..012<br/>torque path, monitors, calibration"]
        AD["AD/ADAS<br/>G5-013..016<br/>perception, ODD/latency, updates"]
        IVI["IVI/Infotainment<br/>G5-017..020<br/>SoC coexistence, app cadence"]
        COCK["Cockpit<br/>G5-021..024<br/>cluster/HUD/DMS, telltales"]
        ZONAL["Zonal<br/>G5-025..028<br/>I/O consolidation, mixed criticality"]
        HPC["HPC<br/>G5-029..032<br/>virtualization, SOA, fleet rollout"]
    end

    SHARED["Shared resources / hotspots<br/>actuators, compute, networks, power/wake,<br/>time base, diagnostics, update paths"]:::risk
    CONTRACT["Fragmented integration contract<br/>signal DB + service registry + timing sheets + diagnostic specs<br/>(G5-001/002/003, G5-004)"]:::risk
    GATEWAY["Signal↔service gateway + mixed versions<br/>per-leg testing, timing/atomicity gaps"]:::risk
    INTEG["Integration discovery at HIL/vehicle stage<br/>mismatched timing, versions, safety assumptions"]:::risk
    VEH["Vehicle-level effect<br/>stale fusion/control, no-start/drain, torque conflicts,<br/>ADAS disengagement, launch/campaign delay"]:::risk

    MW --> GATEWAY
    GATEWAY --> CONTRACT
    BODY --> SHARED
    PT --> SHARED
    AD --> SHARED
    IVI --> SHARED
    COCK --> SHARED
    ZONAL --> SHARED
    HPC --> SHARED
    SHARED --> CONTRACT
    CONTRACT --> INTEG
    INTEG --> VEH
    VEH -. "late rework / clarified contract" .-> MW

    W7["W7 safety/multicore constraints<br/>(ASIL, FFI, timing, mixed criticality)"] -. "inherits highest ASIL / evidence burden" .-> SHARED

    classDef risk fill:#fff3cd,stroke:#d39e00,color:#333;
```

## Diagram 2 — Condition / solution path (machine-checked integration contract gate)

```mermaid
flowchart TD
    IN["New cross-domain change<br/>(signal/service, timing, version, wake/power, torque, update)"] --> OWNER{"Integration contract owner<br/>and bounded scope identified?"}
    OWNER -- "No (G5-004)" --> ASSIGN["Assign chief-architect/integrator ownership<br/>define affected domains and ASIL context"]
    ASSIGN --> OWNER
    OWNER -- "Yes" --> MAP{"Canonical mapping exists?<br/>data + timing + version + safety"}
    MAP -- "No (G5-001/003/007/011/012)" --> BUILD["Create/update machine-checked contract<br/>signal-to-service map, version policy,<br/>wake/power or torque/calibration baseline"]
    BUILD --> MAP
    MAP -- "Yes" --> VERIFY{"End-to-end verification passed?<br/>both legs, mixed versions, worst-case load/sleep/derating"}
    VERIFY -- "No" --> FIX["Fix mapping/timing/version/safety gap<br/>add negative tests and monitors"]
    FIX --> VERIFY
    VERIFY -- "Yes" --> RISK{"Highest integrated ASIL<br/>or homologation/OTA impact?"}
    RISK -- "Yes" --> APPROVE["Human approval gate<br/>chief architect / safety / security / release as applicable"]
    RISK -- "No" --> RELEASE["Publish contract + CI dashboard status"]
    APPROVE --> RELEASE
    RELEASE --> DONE["Integration-ready baseline<br/>with monitors and rollback/campaign constraints"]
```

## Source basis

- [G5 — Vehicle Domain Deep-Dive](../G5_domain_deep_dive.md) (G5-001..G5-032, domain frame and integration lessons)

## Notes

- Diagram 1 reflects G5's frame: domains interact through shared actuators, compute, and networks; middleware/gateways and fragmented contracts turn domain issues into vehicle issues (G5-001..004, G5-008, G5-012, G5-016, G5-020, G5-024, G5-028, G5-032).
- Diagram 2 is a conceptual control-flow derived from G5 improvement/guideline patterns (machine-checked integration contract, end-to-end timing, N-version compatibility, vehicle-level wake/power and torque/calibration contracts); it is not a validated project process.
- Confidence is `needs-verification` because G5 is draft and marked needs-verification.
