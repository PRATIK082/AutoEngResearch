# AutoEngResearch Documentation Index

## Start here
- [Project ecosystem boundaries](PROJECT-ECOSYSTEM-BOUNDARIES.md) — how AutoEngResearch relates to OpenSDV and AIDV.
- [Engineering Atlas](ENGINEERING-ATLAS.md) — vehicle-to-software decomposition and the canonical engineering graph.
- [ECU and Software-Component Model](ECU-SOFTWARE-COMPONENT-MODEL.md) — expected content for each ECU and SWC record.
- [Lifecycle and Traceability](END-TO-END-LIFECYCLE-AND-TRACEABILITY.md) — requirement decomposition, V-Model and evidence chain.
- [Platform and Technology Landscape](AUTOMOTIVE-PLATFORM-AND-TECHNOLOGY-LANDSCAPE.md) — AUTOSAR, RTOS, Linux, middleware, protocols and current source baseline.
- [AI-Assisted Engineering Intelligence](AI-ASSISTED-ENGINEERING-INTELLIGENCE.md) — evidence-aware AI use cases and guardrails.
- [Platform Product Architecture](AUTOENG-PLATFORM-ARCHITECTURE.md) — proposed frontend, backend, ingestion, graph, API and deployment design.

## Architecture chapters
- [Vehicle variants and configuration architecture](../book/01b-vehicle-variants/README.md)
- [Vehicle network and communication architecture](../book/03b-networks/README.md)
- [Vehicle E/E architecture](../book/01-vehicle-ee-architecture/README.md)

## Existing project guidance
- [Two-Book Strategy and Improvement Plan](BOOK_STRATEGY_AND_IMPROVEMENT_PLAN.md)
- [Requirement Decomposition Standard](REQUIREMENT_DECOMPOSITION_STANDARD.md)
- [Reality-check evidence](reality-check/REALITY_CHECK_REPORT.md)
- [ADR index](../adr/README.md)
- [Contributor guide](../CONTRIBUTING.md)
- [Roadmap](../ROADMAP.md)

## Visual architecture
- [Project overview](../assets/overview.svg)
- [Vehicle-to-software decomposition](../assets/vehicle-to-software-decomposition.svg)
- [ECU software stack](../assets/ecu-software-stack.svg)
- [V-Model traceability](../assets/engineering-traceability-vmodel.svg)
- [Platform landscape](../assets/vehicle-platform-landscape.svg)
- [AI engineering workflow](../assets/ai-engineering-workflow.svg)
- [Application architecture](../assets/application-architecture.svg)

## Content ownership

The living handbook and ECU/SWC catalogue under `book/` and `ecus/` own current engineering descriptions. `specs/` owns feature-level specifications and their V-Model artefacts. `research/` is a historical/evidence corpus; it is not a second authority for current design decisions. Link between these areas using stable IDs rather than copying records.
