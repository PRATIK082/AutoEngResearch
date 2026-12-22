---
id: D5_toolchain_traceability
title: "D5 — Toolchain, Artefact and Traceability Flow"
type: reference
summary: "Mermaid view of tool handoffs, traceability links, CI evidence, and break conditions."
layer: build-toolchain
tags: [documentation, process/toolchain, process/requirements, ci-cd]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-22"
---

# D5 — Toolchain, Artefact and Traceability Flow

This diagram note summarizes how automotive engineering artefacts move across tools and where traceability or evidence continuity can break. It is a reference view grounded in the cited source artefacts; it does not invent programme metrics.

## 1) Toolchain handoff flow (lifecycle)

```mermaid
flowchart LR
    REQ["Requirements / ALM<br/>(SHRQ, SyRQ, SWRQ)"] --> ARCH["Architecture / MBSE<br/>(system & SW architecture, ICDs)"]
    ARCH --> SWD["SW design / models<br/>(SWC design, interfaces)"]
    SWD --> CFG["Config / ARXML<br/>(BSW/RTE config, ECU extract, variants)"]
    CFG --> CODE["Code / implementation<br/>(C/C++, generated/manual code)"]
    CODE --> BUILD["Build / CI<br/>(compile, link, package)"]
    BUILD --> TEST["Test / HIL<br/>(unit, SIL, HIL, vehicle tests)"]
    TEST --> REL["Release evidence<br/>(baseline, flash/OTA package, safety/cyber evidence)"]

    REQ -. "req IDs / baselines" .-> ARCH
    ARCH -. "interface & allocation artefacts" .-> SWD
    SWD -. "design-to-config inputs" .-> CFG
    CFG -. "generated RTE/BSW artefacts" .-> CODE
    CODE -. "source + build inputs" .-> BUILD
    BUILD -. "binaries / images" .-> TEST
    TEST -. "results / reports / coverage" .-> REL

    subgraph HANDOFFS["Typical handoff characteristics (source-observed)"]
      H1["File/export-import handoffs common"]
      H2["Tool/version/format mismatches possible"]
      H3["Manual reconciliation may be needed"]
    end
```

## 2) Traceability graph and break conditions

```mermaid
flowchart TB
    R["Requirement"] <--> D["Design element<br/>(architecture/SWC/interface)"]
    D <--> CC["Code / config<br/>(source, ARXML, calibration/config)"]
    CC <--> TC["Test case"]
    TC <--> TR["Test result / evidence"]
    TR <--> RE["Release / safety evidence<br/>(baseline, report, safety case, CSMS/SUMS evidence)"]

    R -. "change impact / baseline" .-> D
    D -. "implementation mapping" .-> CC
    CC -. "verification mapping" .-> TC
    TC -. "execution record" .-> TR
    TR -. "approval / release package" .-> RE

    BREAK{"Link missing?"}
    R --- BREAK
    D --- BREAK
    CC --- BREAK
    TC --- BREAK
    TR --- BREAK
    RE --- BREAK

    BREAK -->|yes| B1["Stale or absent trace link"]
    BREAK -->|yes| B2["Manual reconciliation / uncertain impact"]
    BREAK -->|yes| B3["Evidence gap at audit/release gate"]
    BREAK -->|no| OK["Traceable chain available<br/>(still needs semantic validity check)"]
```

## 3) CI/CD evidence flow (with manual approval gate)

```mermaid
flowchart TB
    CMT["Commit / change"] --> BLD["Build"]
    BLD --> SA["Static analysis<br/>(incl. coding-rule checks where used)"]
    SA --> TST["Tests<br/>(unit/integration/SIL/HIL as applicable)"]
    TST --> ART["Artefact / signing / packaging<br/>(image, package, metadata)"]
    ART --> GATE{"Manual approval gate<br/>(release/safety/cyber review)"}
    GATE -->|approved| REL["Release / deployment"]
    GATE -->|rejected or evidence missing| REWORK["Rework / fix / re-run"]

    CMT -. "change record" .-> EVD["Evidence trail"]
    BLD -. "build logs / hashes" .-> EVD
    SA -. "analysis reports / deviations" .-> EVD
    TST -. "test reports / coverage" .-> EVD
    ART -. "signed artefact / provenance" .-> EVD
    GATE -. "approval record" .-> EVD
    REWORK -.-> CMT
```

## Source basis

- [Automotive Engineering Toolchain Map](../artefacts/toolchain_map.md) — tool categories, handoffs, interoperability gaps, and CI/CD/HIL constraints.
- [Requirements-to-Release Traceability Map](../artefacts/requirements_to_release_traceability.md) — traceability levels (L0-L11), required links, and break conditions.
- [Part III — Chapter 18: Toolchain and Interoperability Problems](../book/part3_ch18_toolchain_interop_problems.md) — fragmentation, ARXML/config friction, evidence/logistics burden, and CI/build constraints.
- [Part IV — Chapter 23: Commercial Automotive Tools](../book/part4_ch23_commercial_tools.md) — representative commercial tool roles across lifecycle stages and integration limitations.

## Notes (scope / confidence)

- This is a **draft** reference diagram (`confidence: needs-verification`).
- The diagrams show structural flows and break conditions; they do **not** assert quantitative rates, costs, or timings.
- Where sources describe hypotheses or unmeasured magnitudes (e.g., glue-work effort), this note keeps them qualitative and does not restate numbers as facts.
