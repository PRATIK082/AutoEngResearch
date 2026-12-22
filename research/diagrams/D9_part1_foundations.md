---
id: D9_part1_foundations
title: "D9 — Part I Foundations Diagram"
type: reference
summary: "Two flowcharts grounding Part I: evolution-to-stack and semiconductor-to-vehicle dependency flows."
layer: cross-domain
tags: [documentation, architecture/sdv, process/requirements]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-22"
---

# D9 — Part I Foundations Diagram

This diagram set summarizes Part I foundations from the book chapters: how automotive software evolved into a domain-to-platform stack (Ch1-Ch3), and how semiconductor/hardware constraints propagate to vehicle software and field operation (Ch4).

## 1) Evolution to architecture stack (vehicle domains to software/platform)

```mermaid
flowchart TB
  subgraph CH1["Evolution (Ch1)"]
    direction LR
    E1["Mechanical/analogue\n(pre-1970s)"] --> E2["First programmable ECUs\n(1970s-1980s)"]
    E2 --> E3["Distributed E/E\n(many ECUs, CAN/LIN)"]
    E3 --> E4["AUTOSAR Classic\nstandardisation"]
    E4 --> E5["ADAS + safety + ML"]
    E5 --> E6["Connectivity / OTA / SDV"]
    E6 --> E7["Electrification domains"]
    E7 --> E8["Zonal/centralised SDV\ndirection"]
  end

  subgraph STACK["Architecture stack: domains to software/platform (Ch2, Ch3)"]
    direction TB
    D["Vehicle domains (Ch3)\nPowertrain/EV/BMS | Chassis/braking/steering\nADAS/AD | Body/comfort/access | Cockpit/IVI\nConnectivity/gateway | Diagnostics/security"]
    APP["Application software layer\nDomain control SW, SWCs, calibration, ML models"]
    PLAT["Software platform / middleware (Ch2)\nAUTOSAR CP/AP, RTE, COM/SOME-IP/DDS\nLinux/QNX/Android, hypervisor partitions"]
    COMP["Compute & E/E platform (Ch2)\nMCU/domain/zonal/HPC/gateway ECUs\nCAN/LIN/FlexRay, CAN FD, Ethernet/TSN"]
    D --> APP --> PLAT --> COMP
  end

  CH1 -->|"evolution drives re-platforming"| STACK
```

## 2) Semiconductor -> ECU -> vehicle dependency flow

```mermaid
flowchart TB
  SEMI["Semiconductor design & manufacturing (Ch4)\nContent growth vs capacity; mature/advanced-node constraints\nAEC-Q qualification; supply opacity; shortages\nLifecycle mismatch (chip EOL shorter than vehicle service)"]
  HW["ECU hardware architecture & board design (Ch4)\nSoC + safety MCU/companion; memory/flash limits\nPower/thermal; sensor/actuator interfaces; HW revisions"]
  BSP["BSP / MCAL / device drivers (Ch4)\nMCAL maps MCU HW to AUTOSAR; vendor BSPs/CDDs\nRevision breakage and tool/vendor coupling"]
  BSW["AUTOSAR BSW / RTE / middleware (Ch4, W2 context)\nStandardised services and configuration"]
  APP["Application / domain software (Ch3, Ch4)\nSWCs and domain functions on vehicle platform"]
  INT["Integration (Ch4)\nECU, multi-ECU, vehicle integration\nLate issues exposed as integration discovery"]
  TEST["Testing & validation (Ch4, W3 context)\nSIL/PIL/HIL/vehicle; HIL hardware dependency"]
  FIELD["Production, OTA, field service (Ch4)\nObsolescence/LTB, updates, maintenance over vehicle life"]

  SEMI -->|"silicon constraints propagate upward"| HW
  HW --> BSP --> BSW --> APP --> INT --> TEST --> FIELD
  SEMI -.->|"EOL/LTB forces ECU redesign"| HW
  HW -.->|"HW revision can break BSP/toolchain"| BSP
  SEMI -.->|"chip/ECU shortage gates validation"| TEST
  FIELD -.->|"long vehicle service life vs chip lifecycle"| SEMI
```

## Source basis

- [Part 1 Chapter 1 — Evolution of Automotive Software Engineering](../book/part1_ch1_evolution.md)
- [Part 1 Chapter 2 — The Complete Automotive Electronics Ecosystem](../book/part1_ch2_electronics_ecosystem.md)
- [Part 1 Chapter 3 — Vehicle Domains and Engineering Disciplines](../book/part1_ch3_vehicle_domains.md)
- [Part 1 Chapter 4 — The Semiconductor-to-Vehicle Software Ecosystem](../book/part1_ch4_semiconductor_to_vehicle.md)
- [Book index (Part I)](../book/INDEX.md)

## Notes

- Diagrams are conceptual summaries grounded in Part I chapters; no quantitative stats were added.
- Confidence is `needs-verification` because chapter sources and figures are marked as draft/needs verification in Part I.
