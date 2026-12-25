---
id: DE_DIAGRAMS
title: "Domain Engineering Architecture and Workflow Diagrams"
type: reference
summary: "Mermaid diagrams for feature engineering, ECU allocation, Body features and change impact."
layer: system-architecture
tags: [architecture/zonal, architecture/sdv, documentation]
platform: []
status: draft
confidence: engineering-reference
related: [DE_ENGINEERING_METHOD, DE_ECU_ARCHITECTURE]
last_reviewed: "2026-12-22"
---

# Domain Engineering Architecture and Workflow Diagrams

These are conceptual diagrams. Replace candidate components, interfaces, owners and paths with approved vehicle architecture.

## 1. Vehicle feature to released software

~~~mermaid
flowchart TD
    A[Vehicle need] --> B[Domain and feature boundary]
    B --> C[Use cases and scenarios]
    C --> D[System requirements]
    D --> E[Functional architecture]
    E --> F[Safety and cybersecurity analysis]
    F --> G[ECU and compute allocation]
    G --> H[Interfaces / signals / services]
    H --> I[SWCs / processes / BSW / drivers]
    I --> J[Build and configuration baseline]
    J --> K[Unit / SIL / integration / HIL]
    K --> L[Vehicle validation]
    L --> M[Release / OTA / service]
    M --> N[Field feedback]
    N --> C
~~~

## 2. Logical-to-physical allocation

~~~mermaid
flowchart LR
    subgraph Logical_Functions
        A[Feature request]
        B[Mode and arbitration]
        C[Control and supervision]
        D[Status and diagnostics]
    end
    subgraph Physical_Architecture
        E[BCM / domain controller]
        F[Door / seat / lamp ECU]
        G[Zonal I/O controller]
        H[Smart actuator]
        I[Gateway / cluster / HPC]
    end
    A --> E
    B --> E
    C --> F
    C --> G
    F --> H
    G --> H
    D --> E
    D --> I
~~~

## 3. Requirement change impact

~~~mermaid
flowchart TD
    A[Changed requirement] --> B[Child requirements]
    B --> C[Functions / state machines]
    C --> D[ECU allocation and hardware]
    C --> E[Signals / services / pins]
    D --> F[SWCs / processes / BSW / drivers]
    E --> F
    F --> G[Configuration / calibration / variants]
    G --> H[Unit / integration / SIL / HIL]
    H --> I[Safety / security / diagnostics evidence]
    I --> J[Release baseline and field compatibility]
~~~

## 4. Knowledge change lifecycle

~~~mermaid
flowchart TD
    A[Change request] --> B[Search canonical records]
    B --> C{Existing record?}
    C -->|Yes| D[Update canonical record and references]
    C -->|No| E[Create from template]
    D --> F[Impact analysis]
    E --> F
    F --> G[Evidence and technical review]
    G --> H{Accepted?}
    H -->|No| I[Return with open questions]
    H -->|Yes| J[Merge and baseline]
    J --> K[Update indexes / diagrams / backlinks]
~~~

---
See [Engineering method](ENGINEERING_METHOD.md) · [Change control](CHANGE_CONTROL.md)
