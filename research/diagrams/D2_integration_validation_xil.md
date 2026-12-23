---
id: D2_integration_validation_xil
title: "D2 — Integration, Validation and XiL Flow"
type: reference
summary: "Mermaid view of I1–I5 integration levels, XiL progression, and pass/fail conditions."
layer: test-validation
tags: [documentation, testing/hil, testing/vehicle, process/integration]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-22"
---

# D2 — Integration, Validation and XiL Flow

This diagram summarizes the integration and validation workflow as a source-grounded reference view. It reflects the "integration as discovery" pattern reported in the source artefact: cross-component, cross-ECU, and cross-domain issues are often discovered late when separately developed parts are integrated, rather than being fully understood before integration.

## 1) Integration levels (I1–I5) with feedback

```mermaid
flowchart TB
    I1["I1 Component / SWC integration\nScope: SWCs composed through RTE within an ECU"]
    I2["I2 BSW integration\nScope: MCAL, ECU abstraction, services, RTE generation on target ECU"]
    I3["I3 ECU-level integration\nScope: application + BSW + OS + drivers on real hardware"]
    I4["I4 Network / multi-ECU integration\nScope: CAN/CAN FD, LIN, FlexRay, Automotive Ethernet, SOME/IP, DDS, gateways"]
    I5["I5 Vehicle-level integration\nScope: cross-domain actuator coordination (motion, energy, ADAS)"]

    I1 --> I2 --> I3 --> I4 --> I5

    O1["Owner: software developer / component integrator\nArtefacts: SWCs, RTE, interfaces"]
    O2["Owner: BSW engineer / integrator\nArtefacts: BSW config, ARXML, MCAL"]
    O3["Owner: ECU integrator\nArtefacts: flashed ECU, BSP, drivers"]
    O4["Owner: network / system integrator\nArtefacts: network config, gateways, ICDs"]
    O5["Owner: vehicle integrator / system engineer\nArtefacts: vehicle software baseline"]

    I1 -. owner/artefacts .- O1
    I2 -. owner/artefacts .- O2
    I3 -. owner/artefacts .- O3
    I4 -. owner/artefacts .- O4
    I5 -. owner/artefacts .- O5

    I2 -- "RTE/BSW config mismatch discovered" --> I1
    I3 -- "HW/SW timing or driver issue discovered" --> I2
    I4 -- "interface/timing/gateway issue discovered" --> I1
    I4 -- "ECU/network behavior mismatch discovered" --> I3
    I5 -- "cross-domain actuator conflict discovered" --> I3
    I5 -- "system interaction assumption invalidated" --> I1

    classDef level fill:#eef6ff,stroke:#3a6ea5,stroke-width:1px,color:#111;
    classDef note fill:#f8f8f8,stroke:#777,stroke-dasharray: 4 2,color:#333;
    class I1,I2,I3,I4,I5 level;
    class O1,O2,O3,O4,O5 note;
```

**Reading note (source-grounded):** The workflow artefact describes I1–I5 as nested integration levels with manual/lossy handoffs and late discovery of interface, timing, hardware, and cross-domain issues. Feedback arrows represent discovery-driven rework loops, not a prescribed happy path.

## 2) XiL progression and pass/fail decisions

```mermaid
flowchart LR
    MIL["MIL\nModel-in-the-Loop"] --> D1{"Model valid?"}
    D1 -- "No: model/requirement mismatch" --> MIL
    D1 -- "Yes" --> SIL["SIL\nSoftware-in-the-Loop / vECU"]

    SIL --> D2{"Timing/resource OK?"}
    D2 -- "No: timing/resource or integration issue" --> MIL
    D2 -- "Yes" --> PIL["PIL\nProcessor-in-the-Loop"]

    PIL --> D2B{"Timing/resource OK?"}
    D2B -- "No: target/compiler/runtime issue" --> SIL
    D2B -- "Yes" --> HIL["HIL\nHardware-in-the-Loop"]

    HIL --> D3{"HIL pass?"}
    D3 -- "No: ECU/I-O/fault/plant issue" --> SIL
    D3 -- "Yes" --> VEH["Vehicle\nProving ground / road"]

    VEH --> D4{"Safety/cert evidence complete?"}
    D4 -- "No: evidence gap or failed scenario" --> HIL
    D4 -- "Yes" --> REL["Release / certification evidence package"]

    classDef stage fill:#eefaf0,stroke:#3b7a57,stroke-width:1px,color:#111;
    classDef decision fill:#fff8e6,stroke:#b26a00,stroke-width:1px,color:#111;
    classDef out fill:#f3f0ff,stroke:#6b5ca5,stroke-width:1px,color:#111;
    class MIL,SIL,PIL,HIL,VEH stage;
    class D1,D2,D2B,D3,D4 decision;
    class REL out;
```

**Reading note (source-grounded):** MIL/SIL/PIL/HIL/vehicle are validation environments with increasing fidelity and different limitations. The decision diamonds are pass/fail gates implied by the workflow: model validity, timing/resource acceptability, HIL pass, and safety/certification evidence completeness. Loops indicate rework to an earlier stage when evidence fails or is insufficient.

## 3) Defect / integration issue lifecycle (integration as discovery)

```mermaid
stateDiagram-v2
    [*] --> Detected
    Detected --> Triaged: integration/test reveals issue
    Triaged --> Fixed: root cause understood and assigned
    Triaged --> Deferred: accepted risk / out of scope (recorded)
    Fixed --> Reverified: fix applied in target context
    Reverified --> Closed: evidence passes
    Reverified --> Triaged: issue persists or new interaction found
    Deferred --> Triaged: reopened
    Closed --> [*]

    note right of Detected
      Source-grounded pattern: "integration as discovery"
      Issues may surface late at ECU, network, or vehicle level
      when assumptions/interface/timing interactions become visible.
    end note
```

**Reading note (source-grounded):** The lifecycle is a compact representation of discovery-driven integration feedback. It emphasizes re-triage when re-verification exposes persistent or newly discovered interactions, consistent with the integration-as-discovery pattern described in the source artefact and Chapter 10.

## Source basis

- [Integration and Validation Workflow Map](../artefacts/integration_validation_workflow.md) (primary; integration levels I1–I5, XiL stages, phases, "integration as discovery")
- [Part II — Chapter 10: Software Integration](../book/part2_ch10_integration.md) (integration levels, discovery pattern, interface/timing/cross-domain issues)
- [Part II — Chapter 11: Testing and Validation](../book/part2_ch11_testing_validation.md) (XiL stack, MIL/SIL/PIL limitations, traceability/invalid-failure context)
- [Part II — Chapter 12: HIL, Vehicle Testing and Certification](../book/part2_ch12_hil_vehicle_certification.md) (HIL/vehicle evidence, certification and pre-release evidence boundary)

## Scope / limits

- This is a reference diagram, not a process prescription or tool design.
- No quantitative claims are added; the diagrams only structure source-described stages, decisions, and feedback loops.
- Status is `draft` and confidence is `needs-verification` pending review against the cited sources.
