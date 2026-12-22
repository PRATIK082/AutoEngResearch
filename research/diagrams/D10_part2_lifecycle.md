---
id: D10_part2_lifecycle
title: "D10 — Part II Engineering Lifecycle Diagram"
type: reference
summary: "Lifecycle and config/calibration/variant data flow across Part II chapters 5–13."
layer: cross-domain
tags: [documentation, process/integration, testing/hil, autosar/classic]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-22"
---

# D10 — Part II Engineering Lifecycle Diagram

## Purpose

This diagram summarizes the Part II engineering lifecycle from requirements through release/manufacturing (Chapters 5–13) and highlights how configuration, calibration, and variant data flow into build, test, and release gates. It is an orientation view grounded in the Part II chapter summaries, not new evidence.

## Diagram 1 — Part II lifecycle (Ch5 → Ch13)

```mermaid
flowchart LR
    C5["Ch5 Requirements engineering<br/>(SHRQ/SYRQ/SWRQ/HWRQ,<br/>traceability, change control)"] --> C6["Ch6 System engineering & architecture<br/>(interfaces, timing, variants,<br/>zonal/mixed-criticality)"]
    C6 --> C7["Ch7 Software design & development<br/>(SWC/BSW/RTE, multicore,<br/>ASIL partitioning)"]
    C6 --> C8["Ch8 AUTOSAR & middleware<br/>(Classic/Adaptive, SOME/IP/DDS,<br/>gateway/interop)"]
    C7 --> C9["Ch9 Configuration & engineering data<br/>(ARXML, variants/binding,<br/>calibration datasets)"]
    C8 --> C9
    C9 --> C10["Ch10 Software integration<br/>(component→ECU→network→vehicle,<br/>interface/timing reconciliation)"]
    C7 --> C10
    C10 --> C11["Ch11 Testing & validation<br/>(MIL/SIL/PIL, regression,<br/>traceable evidence)"]
    C11 --> C12["Ch12 HIL, vehicle & certification<br/>(HIL benches, vehicle tests,<br/>safety/SOTIF/cyber/EMC evidence)"]
    C12 --> C13["Ch13 Release, manufacturing & maintenance<br/>(baseline, flashing/EOL,<br/>OTA/field monitoring)"]

    C13 -. "field issues / recall / monitoring signals" .-> C5
    C12 -. "certification or vehicle-test gaps" .-> C6
    C11 -. "test failures / invalid evidence" .-> C7
    C10 -. "integration discovery / interface drift" .-> C6
    C9 -. "config/calibration mismatch" .-> C7
    C5 -. "late requirement changes" .-> C9
```

## Diagram 2 — Config, calibration, and variant data flow into build/test/release

```mermaid
flowchart TB
    subgraph Sources["Configuration & data sources (Ch5/Ch6/Ch9)"]
        REQ["Requirements & change requests<br/>(Ch5)"]
        ARCH["Architecture/interface/timing contracts<br/>(Ch6)"]
        ARXML["ARXML / BSW / RTE / network config<br/>(Ch7/Ch8/Ch9)"]
        VAR["Variant conditions & binding times<br/>(SystemDesign/CodeGen/PreCompile/Link/PostBuild)"]
        CAL["Calibration datasets (A2L/XCP)<br/>per variant/ECU image"]
    end

    subgraph Build["Build & generation (Ch7/Ch8/Ch9)"]
        VAL{"Config consistency checks?<br/>(schema/ref/variant/profile)"}
        GEN["RTE/BSW/code generation<br/>+ variant-resolved build artifacts"]
        BIND{"Calibration-image binding gate?<br/>Version/variant match before flash"}
        PKG["Release package / baseline<br/>(software image + calibration + metadata)"]
    end

    subgraph Verify["Integration, test, and evidence (Ch10/Ch11/Ch12)"]
        INT["Integration builds<br/>(SWC/ECU/network/vehicle)"]
        TEST["XiL + regression + fault injection<br/>(MIL/SIL/PIL/HIL)"]
        VEH["Vehicle/certification evidence<br/>(safety, SOTIF, cyber, EMC)"]
        GATE{"Release approval?<br/>Traceable evidence complete"}
    end

    subgraph Deploy["Release & field (Ch13)"]
        FLASH["Manufacturing/EOL flashing<br/>+ production traceability"]
        OTA["OTA/update campaign<br/>(safe-state, rollback, RxSWIN/SUMS)"]
        FIELD["Field monitoring / defect feedback"]
    end

    REQ --> ARCH
    ARCH --> ARXML
    ARCH --> VAR
    REQ --> VAR
    ARXML --> VAL
    VAR --> VAL
    VAL -- "fail: reconcile / diff-merge / review" --> ARXML
    VAL -- "pass" --> GEN
    GEN --> BIND
    CAL --> BIND
    BIND -- "fail: block flash/release" --> CAL
    BIND -- "pass" --> PKG
    PKG --> INT
    INT --> TEST
    TEST --> VEH
    VEH --> GATE
    GATE -- "no: fix code/config/calibration" --> REQ
    GATE -- "yes" --> FLASH
    FLASH --> OTA
    OTA --> FIELD
    FIELD -. "defect / calibration update / config drift" .-> REQ
    FIELD -. "variant or dataset correction" .-> CAL
```

## Source basis

- [Part II — Chapter 5: Requirements Engineering](../book/part2_ch5_requirements.md)
- [Part II — Chapter 6: System Engineering and Architecture](../book/part2_ch6_system_engineering.md)
- [Part II — Chapter 7: Software Design and Development](../book/part2_ch7_software_design.md)
- [Part II — Chapter 8: AUTOSAR and Middleware Engineering](../book/part2_ch8_autosar_middleware.md)
- [Part II — Chapter 9: Configuration and Engineering Data](../book/part2_ch9_configuration_data.md)
- [Part II — Chapter 10: Software Integration](../book/part2_ch10_integration.md)
- [Part II — Chapter 11: Testing and Validation](../book/part2_ch11_testing_validation.md)
- [Part II — Chapter 12: HIL, Vehicle Testing and Certification](../book/part2_ch12_hil_vehicle_certification.md)
- [Part II — Chapter 13: Release, Manufacturing and Maintenance](../book/part2_ch13_release_manufacturing.md)
- [Book Index](../book/INDEX.md)

## Reading rule

This is a summary view of Part II chapters, not new evidence. Use the linked chapters for problem IDs, evidence, and caveats before treating any flow as a project fact.

## See also

- [D1 — Automotive Software Lifecycle and V-Model Flow](D1_lifecycle_vmodel.md)
- [End-to-End Automotive Software Lifecycle Map](../artefacts/lifecycle_map.md)

*End of D10.*
