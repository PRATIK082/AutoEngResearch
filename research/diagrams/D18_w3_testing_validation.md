---
id: D18_w3_testing_validation
title: "D18 — W3 Testing and Validation XiL Problem Flow"
type: reference
summary: "XiL-stage and cross-cutting problem flow for W3 testing and validation, from MIL/SIL/PIL/HIL to vehicle evidence and release risk."
layer: test-validation
tags: [testing/mil, testing/sil, testing/hil, testing/vehicle, next-gen/gaps]
platform: []
status: draft
confidence: needs-verification
related: [D2_integration_validation_xil, D11_part3_problem_investigation]
last_reviewed: "2026-12-22"
---

# D18 — W3 Testing and Validation XiL Problem Flow

## Purpose

This diagram summarizes the W3 testing and validation problem landscape across MIL, SIL, PIL, HIL, and vehicle-level validation. It shows where problem clusters appear in the XiL flow and how cross-cutting failures propagate into late discovery, cost/schedule pressure, and weak safety evidence. It is an orientation view grounded in `research/W3_testing_validation.md`, not new evidence.

## Diagram 1 — XiL validation flow and problem hotspots

```mermaid
flowchart LR
    REQ["Requirements / model / code inputs<br/>(SWRQ, control model, generated code)"] --> MIL["MIL<br/>Model-in-the-loop"]
    MIL --> SIL["SIL / vECU<br/>Software-in-the-loop"]
    SIL --> PIL["PIL<br/>Processor-in-the-loop"]
    PIL --> HIL["HIL<br/>Hardware-in-the-loop"]
    HIL --> VEH["Vehicle / proving ground / fleet<br/>System validation"]

    MIL -. "W3-001 simplified plant models<br/>W3-002 model-code test disconnect" .-> MIL
    MIL -. "W3-003 model instability blocks CI" .-> SIL
    SIL -. "W3-004 vECU fidelity / hardware coupling<br/>W3-006 limited realistic stimuli<br/>W3-007 vECU standardization gap" .-> SIL
    SIL -. "W3-005 temporal sync gaps" .-> HIL
    PIL -. "W3-008 tool/feature limits<br/>W3-009 slow target-dependent runs" .-> PIL
    HIL -. "W3-010 cost/scalability<br/>W3-011 reconfig/variant explosion<br/>W3-012/013 fidelity and signal limits<br/>W3-014 fixture verification" .-> HIL
    HIL -. "W3-015 cloud HIL constraints<br/>W3-016 bench utilization/scheduling" .-> HIL
    VEH -. "W3-017 proving-ground scope/cost<br/>W3-018 ODD coverage unknown<br/>W3-019 simulation flakiness<br/>W3-020 unsafe scenario reuse" .-> VEH
    VEH -. "W3-021 physical env/EMC/durability<br/>W3-022 fleet data collection gaps" .-> VEH

    SIL -. "hardware/timing faults escape" .-> PIL
    PIL -. "integration/plant faults escape" .-> HIL
    HIL -. "real-world/ODD faults escape" .-> VEH
    VEH -. "late defects / change requests" .-> REQ
```

## Diagram 2 — Cross-cutting bottlenecks and evidence risk

```mermaid
flowchart TB
    PRESSURE["Pressure & constraints<br/>Time pressure, complex variants,<br/>safety/cyber compliance demands"] --> SHIFT["Shift-left ambition vs reality<br/>Not testing early enough<br/>Testing remains late/costly"]
    SHIFT --> BOTTLENECKS

    subgraph BOTTLENECKS["Cross-cutting W3 bottlenecks"]
        TRACE["Horizontal traceability gap<br/>MIL-SIL-HIL evidence not linked (W3-023)"]
        INVALID["Invalid failures / unreliable infra<br/>Up to 91% invalid failures (W3-027)"]
        FLAKY["Non-determinism / flakiness<br/>Model instability, time-base mismatch,<br/>31.3% flaky ADS scenarios (W3-003/005/019/029)"]
        DATA["Test data / artifact/version drift<br/>Missing TDM and reproducible baselines (W3-030)"]
        COVER["Coverage and scenario limits<br/>Incomplete tests, unknown ODD completeness,<br/>unsafe reuse (W3-018/020/024/026)"]
        DOC["Compliance evidence burden<br/>ISO 26262/ASPICE documentation load (W3-025)"]
        SKILL["Skill and tool fragmentation<br/>Scarce XiL expertise, fragmented toolchain (W3-036/038)"]
    end

    BOTTLENECKS --> EFFECTS
    subgraph EFFECTS["Observed effects"]
        LATE["Late defect discovery<br/>Integration/vehicle rework"]
        COST["High V&V cost and schedule slip<br/>HIL ~$50k+ bench, limited throughput"]
        TRUST["Low CI/automation trust<br/>Manual triage and reruns"]
        EVID["Weak or fragile safety evidence<br/>Residual risk and audit gaps"]
    end

    EFFECTS --> RISK["Program risk<br/>SOP delay, recall/homologation risk,<br/>unproven safety claims"]
    RISK -. "feedback / corrective actions" .-> PRESSURE
```

## Source basis

- [W3 — Testing and Validation (SIL/MIL/PIL/HIL/Vehicle)](../W3_testing_validation.md)

## Reading rule

This is a summary view of W3 problem records and cross-cutting themes, not new evidence. Use the linked W3 report for problem IDs, evidence, confidence, and unanswered questions before treating any flow as a project fact.

## See also

- [D2 — Integration and Validation (XiL) Flow](D2_integration_validation_xil.md)
- [D11 — Part III Problem Investigation Diagram](D11_part3_problem_investigation.md)
- [End-to-End Automotive Software Lifecycle Map](../artefacts/lifecycle_map.md)

*End of D18.*
