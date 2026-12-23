---
id: D17_w2_autosar_middleware
title: "D17 — W2 AUTOSAR Middleware and Configuration Flow"
type: reference
summary: "AUTOSAR configuration and middleware workflow with interoperability, timing, and migration decision paths."
layer: cross-domain
tags: [documentation, autosar/classic, autosar/adaptive, some-ip, autosar/arxml]
platform: [AUTOSAR Classic, AUTOSAR Adaptive]
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-22"
---

# D17 — W2 AUTOSAR Middleware and Configuration Flow

## Purpose

This diagram summarizes the W2 AUTOSAR/middleware/configuration flow: how system intent becomes ARXML-driven Classic/Adaptive configurations and where tool interoperability, gateway translation, timing, and migration issues emerge. It is grounded in the W2 problem catalogue, not new evidence.

## Diagram 1 — Main workflow / problem flow (config to mixed-platform integration)

```mermaid
flowchart TB
    SYS["System architecture intent<br/>signals, services, timing, safety, variants"] --> MODEL["Communication model selection<br/>Classic signal-based / Adaptive service-oriented / hybrid"]
    MODEL --> ARXML["ARXML authoring and exchange<br/>multi-tool config (DaVinci/EB tresos/SystemDesk)<br/>(W2-001, W2-015)"]
    ARXML --> VAL["Config consistency and contract checks<br/>schema/profile/variant/RTE contract<br/>(W2-011, W2-012)"]
    VAL --> GEN["Code/config generation<br/>BSW/RTE/MCAL integration, multicore distribution<br/>(W2-006)"]
    GEN --> DEPLOY["ECU/platform deployment<br/>Classic ECU, Adaptive HPC, hypervisor partition"]
    DEPLOY --> GW{"Mixed Classic/Adaptive<br/>communication path?"}
    GW -- "Yes" --> BRIDGE["Signal-to-service gateway / middleware bridge<br/>SOME/IP, DDS, SOME/IP-DDS translation<br/>(W2-002, W2-007, W2-008)"]
    GW -- "No" --> NET["Native platform communication"]
    BRIDGE --> RISK["Integration risks<br/>discovery latency/jitter, timing non-determinism,<br/>interference/safety constraints<br/>(W2-004, W2-007, W2-008, W2-018)"]
    NET --> RISK
    RISK --> OPS["Release / OTA / field operation<br/>safe-state activation, rollback, campaign consistency<br/>(W2-010)"]
    OPS -. "migration pressure (SDV/HPC)" .-> MIG["Classic-to-Adaptive migration<br/>communication redesign, revalidation<br/>(W2-016)"]
    MIG -. "feeds new architecture intent" .-> SYS
```

## Diagram 2 — Condition / solution path (configuration, interoperability, and deployment gate)

```mermaid
flowchart TD
    START["Config or architecture change proposed"] --> SCOPE{"Change touches<br/>ARXML, variant, RTE, or middleware?"}
    SCOPE -- "Yes" --> CHECK{"Semantic/profile/variant checks pass?<br/>(schema, refs, binding time, tool profile)"}
    CHECK -- "No: drift/mismatch (W2-001, W2-011, W2-012, W2-015)" --> FIX["Normalize/diff, reconcile ARXML<br/>align variant conditions and RTE contracts"]
    FIX --> CHECK
    CHECK -- "Yes" --> MIX{"Crosses Classic/Adaptive<br/>or middleware boundary?"}
    SCOPE -- "No" --> MIX
    MIX -- "Yes" --> GATE{"Gateway/middleware timing and<br/>safety evidence acceptable?"}
    GATE -- "No: latency/jitter/interference risk<br/>(W2-002, W2-004, W2-007, W2-008)" --> MITIGATE["Adjust mapping/QoS/TSN/scheduling<br/>or keep safety-critical function on Classic"]
    MITIGATE --> GATE
    GATE -- "Yes" --> RELEASE{"OTA/campaign update involved?"}
    MIX -- "No" --> RELEASE
    RELEASE -- "Yes" --> SAFE{"Safe-state, rollback, and<br/>cross-ECU consistency verified?"}
    SAFE -- "No: activation/rollback gap (W2-010)" --> PLAN["Define campaign/rollback plan<br/>validate boot/update recovery path"]
    PLAN --> SAFE
    SAFE -- "Yes" --> DONE["Approved config/middleware baseline"]
    RELEASE -- "No" --> DONE
```

## Source basis

- [W2 — AUTOSAR Classic/Adaptive and Middleware: Problem Discovery Report](../W2_autosar_middleware.md)

## Notes

- Diagram 1 reflects W2 themes: ARXML/config burden (W2-001/W2-015), variant and RTE contract complexity (W2-011/W2-012), multicore distribution (W2-006), Classic/Adaptive gateway and middleware bridging (W2-002/W2-007/W2-008), safety/timing limits (W2-004/W2-018), OTA constraints (W2-010), and migration pressure (W2-016).
- Diagram 2 is a conceptual condition/solution path derived from W2 improvement areas; it does not claim a validated production workflow.
- Confidence is `needs-verification` because the source report is draft and marked needs-verification.
