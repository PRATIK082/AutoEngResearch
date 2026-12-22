---
id: D3_autosar_architecture
title: "D3 — AUTOSAR Classic/Adaptive and SDV Architecture Flow"
type: reference
summary: "Mermaid views of Classic/Adaptive layering, signal-to-service flow, and zonal/SDV control paths."
layer: adaptive-platform
tags: [documentation, autosar/classic, autosar/adaptive, architecture/sdv, architecture/zonal]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-22"
---

# D3 — AUTOSAR Classic/Adaptive and SDV Architecture Flow

This reference visualizes how Classic AUTOSAR, Adaptive AUTOSAR, and zonal/central-compute SDV architectures relate. It is a structural view derived from the repository's AUTOSAR and SDV chapters; it does not invent performance figures or deployment prevalence.

## Scope and evidence notes

- Classic AUTOSAR is shown as a static, signal-oriented, ECU-focused stack; Adaptive AUTOSAR is shown as a dynamic, service-oriented platform on POSIX/PSE51 and HPC-class hardware ([W2-002](../W2_autosar_middleware.md#w2-002), [W2-016](../W2_autosar_middleware.md#w2-016), [W2-031](../W2_autosar_middleware.md#w2-031)).
- The Classic/Adaptive boundary is represented as a gateway/bridge with explicit translation and timing/consistency conditions, not as an automated end-to-end contract ([W2-002](../W2_autosar_middleware.md#w2-002), [W2-007](../W2_autosar_middleware.md#w2-007), [W2-008](../W2_autosar_middleware.md#w2-008), [G5-001](../G5_domain_deep_dive.md#g5-001), [G5-002](../G5_domain_deep_dive.md#g5-002)).
- Zonal/central SDV consolidation is shown with mixed-criticality partitioning and freedom-from-interference concerns; evidence for those concerns is represented as design constraints, not as quantified field rates ([W2-004](../W2_autosar_middleware.md#w2-004), [W2-009](../W2_autosar_middleware.md#w2-009), [W2-018](../W2_autosar_middleware.md#w2-018), [G5-025](../G5_domain_deep_dive.md#g5-025), [G5-026](../G5_domain_deep_dive.md#g5-026), [G5-029](../G5_domain_deep_dive.md#g5-029), [G5-030](../G5_domain_deep_dive.md#g5-030)).

## 1) Layered Classic and Adaptive stacks

```mermaid
flowchart TB
    subgraph CP[Classic AUTOSAR ECU - static / signal-based]
        direction TB
        CP_APP[Application SWCs]
        CP_RTE[RTE\nports, runnables, generated contract]
        CP_BSW[BSW\nCOM / Diag / Mem / OS services]
        CP_MCAL[MCAL\nMCU / communication / I-O drivers]
        CP_HW[MCU / ECU hardware\nCAN, LIN, FlexRay, local I-O]
        CP_APP --> CP_RTE --> CP_BSW --> CP_MCAL --> CP_HW
    end

    subgraph BR[Boundary / integration]
        direction TB
        GW[Gateway / bridge\nsignal-to-service mapping\nPDU repack, routing, timing budget]
    end

    subgraph AP[Adaptive AUTOSAR HPC - dynamic / service-oriented]
        direction TB
        AP_APP[Adaptive applications / functions]
        AP_ARA[ara::* services\ncom, exec, phm, ucm, diag\nSOME/IP or DDS over Ethernet]
        AP_POSIX[POSIX PSE51 API / language runtime\nC++ / platform-defined behavior]
        AP_OS[POSIX OS + hypervisor / VM / container host\nscheduling, isolation, resource control]
        AP_HW[HPC SoC / vehicle computer hardware\nCPU, accelerators, Ethernet]
        AP_APP --> AP_ARA --> AP_POSIX --> AP_OS --> AP_HW
    end

    CP_HW <-->|signals / frames| GW
    GW <-->|services / events / methods| AP_ARA

    classDef classic fill:#eef6ff,stroke:#3a6ea5,color:#111;
    classDef adaptive fill:#f5f0ff,stroke:#6b57a6,color:#111;
    classDef boundary fill:#fff8e6,stroke:#b07d00,color:#111;
    class CP,CP_APP,CP_RTE,CP_BSW,CP_MCAL,CP_HW classic;
    class AP,AP_APP,AP_ARA,AP_POSIX,AP_OS,AP_HW adaptive;
    class BR,GW boundary;
```

**Reading note:** The gateway/bridge is the semantic and timing seam between paradigms. Classic-side configuration and RTE contracts are per-ECU and static; Adaptive-side deployment is service/process oriented and depends on platform scheduling and isolation choices ([W2-002](../W2_autosar_middleware.md#w2-002), [W2-012](../W2_autosar_middleware.md#w2-012), [W2-031](../W2_autosar_middleware.md#w2-031)).

## 2) Signal-to-service path across the boundary

```mermaid
sequenceDiagram
    autonumber
    participant S as Classic sensor/ECU
    participant R as RTE/COM (Classic)
    participant G as Signal-Service gateway
    participant N as Ethernet middleware\n(SOME/IP or DDS)
    participant A as Adaptive consumer app
    participant C as Actuator/controller path

    S->>R: Sensor signal / PDU update
    R->>G: Routed signal (configured mapping)
    Note over G: Translation condition:\nmap signal to service interface,\npreserve signal-group atomicity,\nrepack payload, keep timing/budget
    alt Mapping valid and timing budget met
        G->>N: Publish service event / method call
        N->>A: Deliver service data (discovery/QoS dependent)
        A->>C: Command / setpoint
        C-->>A: Feedback / status
        A-->>N: Feedback service/event
        N-->>G: Service response/event
        Note over G: Reverse translation condition:\nservice-to-signal mapping,\nconsistent version/config,\nno stale or partial update
        G-->>R: Updated signal/PDU
        R-->>S: Actuation/feedback signal
    else Mapping, QoS, or timing condition fails
        G-->>R: Timeout / stale / fault indication
        Note over R,C: Local diagnostics or safe-state handling\n(project-specific; not assumed)
    end
```

**Reading note:** The diagram shows a structural path, not a guaranteed latency. Discovery, QoS, scheduling, and gateway translation can affect end-to-end behavior and must be validated for the specific configuration ([W2-002](../W2_autosar_middleware.md#w2-002), [W2-007](../W2_autosar_middleware.md#w2-007), [W2-008](../W2_autosar_middleware.md#w2-008), [G5-001](../G5_domain_deep_dive.md#g5-001)).

## 3) Zonal/central-compute SDV flow

```mermaid
flowchart LR
    subgraph EDGE[Vehicle edge]
        direction TB
        SENS[Sensors\ncamera, radar, lidar, wheel, body]
        ACT[Actuators\nbrake, steer, motor, body loads]
    end

    subgraph ZONE[Zonal layer]
        direction TB
        Z1[Zonal ECU / zone controller A\nI-O aggregation, power distribution, bridging]
        Z2[Zonal ECU / zone controller B\nI-O aggregation, power distribution, bridging]
        ZNOTE[Mixed-criticality partition note:\nQM and ASIL functions may share a zone/HPC.\nIsolation, scheduling, memory, and I-O interference\nneed evidence for the production configuration.]
    end

    subgraph CENTRAL[Central compute / vehicle computer]
        direction TB
        HPC[HPC / central vehicle computer]
        VMS[Mixed-criticality partitions\nVMs / containers / OS tasks]
        CTRL[Vehicle functions\nperception, planning, diagnostics, body/energy coordination]
        HPC --> VMS --> CTRL
    end

    subgraph OFFBOARD[Off-board / lifecycle]
        direction TB
        CLOUD[Cloud / backend services\nfleet data, analytics, update management]
        OTA[OTA campaign / package delivery]
    end

    SENS -->|local I-O / CAN / LIN / Ethernet| Z1
    SENS -->|local I-O / CAN / LIN / Ethernet| Z2
    Z1 <-->|backbone Ethernet / TSN| HPC
    Z2 <-->|backbone Ethernet / TSN| HPC
    CTRL -->|commands / setpoints| Z1
    CTRL -->|commands / setpoints| Z2
    Z1 --> ACT
    Z2 --> ACT
    HPC <-->|telemetry / logs / diagnostics| CLOUD
    CLOUD --> OTA
    OTA -->|signed update package / activation plan| HPC
    HPC -->|targeted deployment / routing| Z1
    HPC -->|targeted deployment / routing| Z2
    ZNOTE --- Z1
    ZNOTE --- HPC

    classDef edge fill:#edf7ed,stroke:#4a7a4a,color:#111;
    classDef zone fill:#fff8e6,stroke:#b07d00,color:#111;
    classDef central fill:#eef6ff,stroke:#3a6ea5,color:#111;
    classDef cloud fill:#f5f0ff,stroke:#6b57a6,color:#111;
    classDef note fill:#fff,stroke:#888,stroke-dasharray: 5 5,color:#333;
    class EDGE,SENS,ACT edge;
    class ZONE,Z1,Z2 zone;
    class CENTRAL,HPC,VMS,CTRL central;
    class OFFBOARD,CLOUD,OTA cloud;
    class ZNOTE note;
```

**Reading note:** The zonal/HPC flow is an architecture pattern. Real deployments vary in where control loops run, how updates are activated, and how mixed-criticality isolation is evidenced ([G5-025](../G5_domain_deep_dive.md#g5-025), [G5-026](../G5_domain_deep_dive.md#g5-026), [G5-029](../G5_domain_deep_dive.md#g5-029), [G5-030](../G5_domain_deep_dive.md#g5-030)).

## Source basis

- [research/book/part2_ch7_software_design.md](../book/part2_ch7_software_design.md)
- [research/book/part2_ch8_autosar_middleware.md](../book/part2_ch8_autosar_middleware.md)
- [research/book/part2_ch9_configuration_data.md](../book/part2_ch9_configuration_data.md)
- [research/book/part5_ch28_sdv.md](../book/part5_ch28_sdv.md)
- [research/book/part5_ch29_zonal_centralised.md](../book/part5_ch29_zonal_centralised.md)
- [research/W2_autosar_middleware.md](../W2_autosar_middleware.md)

## Diagram inventory

| Diagram | Type | Purpose |
|---|---|---|
| 1 | `flowchart TB` | Compare Classic and Adaptive layers and show the gateway/bridge boundary. |
| 2 | `sequenceDiagram` | Show a signal-to-service path with translation/timing conditions. |
| 3 | `flowchart LR` | Show zonal/central-compute SDV flow with mixed-criticality partition note. |
