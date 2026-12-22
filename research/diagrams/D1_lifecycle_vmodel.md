---
id: D1_lifecycle_vmodel
title: "D1 — Automotive Software Lifecycle and V-Model Flow"
type: reference
summary: "Mermaid view of the end-to-end lifecycle, V-model gates, and feedback loops grounded in the lifecycle map."
layer: cross-domain
tags: [documentation, process/integration, process/requirements]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-22"
---

# D1 — Automotive Software Lifecycle and V-Model Flow

## Purpose

This diagram set summarizes the end-to-end automotive software lifecycle described in the lifecycle map: stakeholder needs flow through requirements, system and software design, implementation/configuration, integration, validation, release/manufacturing, and field/OTA. It also shows the nominal V-model mapping and the feedback loops that return defects and change requests to earlier stages. The lifecycle map notes that stages are not strictly sequential; iteration and rework loops are the norm.

## Diagram 1 — End-to-end lifecycle flow

```mermaid
flowchart LR
    S0["Stage 0<br/>Vehicle & product strategy / stakeholder needs"] --> S1["Stage 1<br/>Requirements engineering<br/>(SHRQ → SYRQ → SWRQ → HWRQ)"]
    S1 --> S2["Stage 2<br/>System engineering & architecture"]
    S2 --> S3["Stage 3<br/>Software design & development"]
    S2 --> S4["Stage 4<br/>Configuration & engineering data<br/>(ARXML / ECU config / RTE gen)"]
    S3 --> S5["Stage 5<br/>Software integration<br/>(component → ECU → network → vehicle)"]
    S4 --> S5
    S5 --> S6["Stage 6<br/>Testing & validation (XiL)"]
    S6 --> S7["Stage 7<br/>Vehicle-level validation"]
    S7 --> S8["Stage 8<br/>Safety / cybersecurity / compliance evidence"]
    S8 --> S9["Stage 9<br/>Release & production<br/>(baseline / flash / EOL)"]
    S9 --> S10["Stage 10<br/>Field / maintenance / OTA"]

    S10 -. "field defects / monitoring / recall signals" .-> S1
    S7 -. "validation defects" .-> S2
    S6 -. "test failures" .-> S3
    S5 -. "integration discoveries / interface issues" .-> S2
    S8 -. "evidence gaps / change impact" .-> S1
```

## Diagram 2 — V-model mapping and gates

```mermaid
flowchart TB
    subgraph Left["Left side: definition & realization"]
        L0["Stakeholder needs / product brief"]
        G0{"Stakeholder needs agreed?"}
        L1["Requirements engineering<br/>(SHRQ / SYRQ / SWRQ / HWRQ)"]
        G1{"Requirements baselined?<br/>Trace links created?"}
        L2["System engineering & architecture<br/>(functional / logical / physical)"]
        G2{"Architecture reviewed?<br/>Interface frozen / ICD agreed?"}
        L3["Software design, implementation & configuration<br/>(SWC / BSW / ARXML / RTE)"]
        G3{"Build/config consistent?<br/>Unit/static checks passed?"}
        L4["Integrated ECU / network / vehicle software"]
    end

    subgraph Right["Right side: verification, validation & evidence"]
        R1["Vehicle validation / acceptance<br/>(prototype, road/track, EMC, climate, homologation)"]
        G6{"Acceptance / homologation evidence complete?"}
        R2["System validation & compliance<br/>(safety case, cybersecurity case, SUMS)"]
        G5{"Evidence complete?<br/>Residual risk accepted?"}
        R3["XiL & system testing<br/>(MIL / SIL / PIL / HIL / regression)"]
        G4{"Verification passed?<br/>Coverage / timing / safety objectives met?"}
        R4["Integration verification<br/>(component / ECU / network)"]
        R5["Release, manufacturing & field<br/>(baseline, flashing, EOL, OTA monitoring)"]
    end

    L0 --> G0 --> L1 --> G1 --> L2 --> G2 --> L3 --> G3 --> L4
    L4 --> R4 --> G4 --> R3 --> G5 --> R2 --> G6 --> R1 --> R5

    L1 -. "verifies against" .-> R1
    L2 -. "verifies against" .-> R2
    L3 -. "verifies against" .-> R3
    L4 -. "verifies against" .-> R4

    R5 -. "field feedback / change request" .-> L1
```

## Diagram 3 — Change request feedback loop

```mermaid
flowchart LR
    CR["Change request / defect signal<br/>(late change, field issue, test failure)"] --> IA["Impact analysis<br/>(requirements, architecture, config, tests, safety/cybersecurity)"]
    IA --> DEC{"Change accepted?"}
    DEC -- "No" --> REC["Record rationale / no baseline change"]
    DEC -- "Yes" --> UPD["Update affected artefacts<br/>(reqs, ICDs, ARXML, code, tests, evidence)"]
    UPD --> RV["Re-verify / re-validate impacted levels"]
    RV --> BAS["Re-baseline & release decision"]
    BAS --> MON["Monitor in integration / vehicle / field"]
    MON -. "new issue discovered" .-> CR
```

## Source basis

- Primary structure and stage names: [End-to-End Automotive Software Lifecycle Map](../artefacts/lifecycle_map.md)
- Requirements-stage context (ambiguity, traceability, late changes): [Part II — Chapter 5: Requirements Engineering](../book/part2_ch5_requirements.md)
- Integration-stage context (integration as discovery, interface/timing/config issues): [Part II — Chapter 10: Software Integration](../book/part2_ch10_integration.md)
- Release/manufacturing/field context (baselines, flashing, OTA, monitoring): [Part II — Chapter 13: Release, Manufacturing and Maintenance](../book/part2_ch13_release_manufacturing.md)
- Chapter index for adjacent lifecycle chapters: [Book Index](../book/INDEX.md)

## Reading rule

These diagrams are summaries of the lifecycle map and referenced chapters, not new evidence. Use them for orientation; confirm claims, gate criteria, and problem details in the source documents before treating them as project facts.

## See also

- [End-to-End Automotive Software Lifecycle Map](../artefacts/lifecycle_map.md)
- [Part II — Chapter 5: Requirements Engineering](../book/part2_ch5_requirements.md)
- [Part II — Chapter 6: System Engineering and Architecture](../book/part2_ch6_system_engineering.md)
- [Part II — Chapter 10: Software Integration](../book/part2_ch10_integration.md)
- [Part II — Chapter 13: Release, Manufacturing and Maintenance](../book/part2_ch13_release_manufacturing.md)

*End of D1.*
