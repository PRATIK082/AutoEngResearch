# Body Domain Diagrams

**Domain:** Body (`book/02-domains/body/`)  
**Scope:** Index of body-domain diagrams, their canonical locations, ownership and linked requirements/scenarios.  
**Status:** Draft (working baseline for review, 2026-12-25).  
**Conventions:** Diagram sources are Mermaid fenced blocks inside the owning Markdown page, or SysML v2 textual models under `diagrams/sysml/`, per [ADR-005](../../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md).

## Purpose

This folder is the navigation point for body-domain diagrams. The handbook keeps each diagram next to the page that owns its subject ("page-local Mermaid") instead of duplicating the same view in a central folder. This index tells reviewers where each diagram lives, what it shows, and which requirements or scenarios it supports.

Rules used here:

- **One canonical source per concern.** A diagram lives in its owning page; other pages link to it.
- **Mermaid first.** `flowchart LR/TD`, `stateDiagram-v2`, `sequenceDiagram` and `C4Context` are used where GitHub renders them; syntax follows the playbook section 6 (`../../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only).
- **SysML v2 for formal models.** Typed structure, interface and use-case models live as `.sysml` files under [diagrams/sysml/](../../../../diagrams/sysml/) and are reviewed as text.
- **Validation.** Every Mermaid block is parsed by `node scripts/validate-mermaid.mjs` (run from the repository root); links are checked by `node scripts/check_repo.mjs`.

## 1. Body-domain diagram index

| # | Diagram | Kind | Canonical location | Purpose and linked IDs |
|---|---|---|---|---|
| 1 | **Body system context** | Mermaid `flowchart LR` | [Body README, section 8.1](../README.md) | Shows BCM, door modules, seat modules, lighting drivers, sensors, actuators, zone controller, CAN FD backbone, LIN sub-buses and other domains. Supports `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, `REQ-BODY-SYS-023`, `REQ-BODY-SYS-028`. |
| 2 | **Body component block diagram** | Mermaid `flowchart TB` | [02-ecus-and-components.md, section 2](../02-ecus-and-components.md) | Shows the 11 body ECUs/components (BCM, door module, seat module, lighting driver, rain and light sensor, latch switch, window motor, mirror motor, seat motor, HVAC panel, zone controller) and their network attachments. |
| 3 | **Door control state machine** | Mermaid `stateDiagram-v2` | [03-functions/door-control.md](../03-functions/door-control.md) (State Machine) and [deep-dives/door-and-access.md](../deep-dives/door-and-access.md) | Locking, unlocking, child lock, ajar, obstruction and sleep/wake transitions. Linked to `REQ-BODY-DOOR-014`, `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022` and the door deep-dive blocks. |
| 4 | **Exterior lighting state machine** | Mermaid `stateDiagram-v2` | [03-functions/exterior-lighting.md](../03-functions/exterior-lighting.md) (State Machine) and [deep-dives/exterior-lighting.md](../deep-dives/exterior-lighting.md) | Off, position, DRL, low beam, high beam, flash-to-pass, fault/limp-home states. Linked to `REQ-BODY-EXT-011`, `REQ-BODY-EXT-012`, `SCN-BODY-EXT-012` and the lighting deep-dive blocks. |
| 5 | **Seat memory sequence diagram** | Mermaid `sequenceDiagram` | [03-functions/seat-comfort.md](../03-functions/seat-comfort.md) and [deep-dives/seat-and-comfort.md](../deep-dives/seat-and-comfort.md) | Memory store/recall handshake between HMI, BCM/seat module, NVM and seat motors. Linked to `REQ-BODY-SEAT-004`, `REQ-BODY-SEAT-005`, `SCN-BODY-SEAT-002`. |
| 6 | **Sleep/wake scenario sequence** | Mermaid `sequenceDiagram` | [05-scenarios/README.md, section 5](../05-scenarios/README.md) | Representative wake from parked sleep and coordinated sleep entry across door module, CAN FD, zone controller, BCM and LIN lighting driver. Supports `REQ-BODY-SYS-001` to `REQ-BODY-SYS-005`, `REQ-BODY-SYS-023`. |
| 7 | **Zonal versus domain architecture comparison** | Comparison table and Mermaid diagrams | [book/01-vehicle-ee-architecture/domain-vs-zonal.md](../../../01-vehicle-ee-architecture/domain-vs-zonal.md) | Compares domain-based, zonal and central-HPC architectures and explains why body functions are strong zonal-consolidation candidates. |
| 8 | **Gateways and zonal network topology** | Mermaid `flowchart TB` and tables | [book/01-vehicle-ee-architecture/gateways-and-networks.md](../../../01-vehicle-ee-architecture/gateways-and-networks.md) | Shows LIN/CAN/CAN FD/Ethernet roles, zone controllers, routing, partial networking and the body-domain relevance. |
| 9 | **Power modes and sleep/wake** | Mermaid diagrams and tables | [book/01-vehicle-ee-architecture/power-modes.md](../../../01-vehicle-ee-architecture/power-modes.md) | Terminals KL30/KL15/KL31, wake sources, sleep sequencing and quiescent-current budget that body ECUs implement. |

Related body pages that own diagrams or diagram-like tables when authored in this wave:

- [03-functions/](../03-functions/): one state machine per function page (exterior lighting, interior lighting, door control, window control, mirror control, seat comfort, climate control, wiper and washer, access and security).
- [06-interfaces/README.md](../06-interfaces/README.md): interface and signal-routing views.
- [07-diagnostics/README.md](../07-diagnostics/README.md): diagnostic architecture and DTC/session views.
- [08-failure-modes/README.md](../08-failure-modes/README.md): fault propagation and degradation views.
- [04-requirements/traceability.md](../04-requirements/traceability.md) and [central traceability matrix](../../../04-requirements/traceability-matrix.md): trace-chain tables (not Mermaid diagrams).

## 2. Repository-level diagram sources

- [Repository diagrams index](../../../../diagrams/README.md): cross-cutting Mermaid and SysML v2 sources that span domains.
- [SysML v2 model directory](../../../../diagrams/sysml/): formal textual SysML v2 models. Use them for typed structure, port/interface definitions and use-case views; GitHub does not render SysML v2, so review them as text.
- [ADR-005 - Mermaid and SysML v2 diagram standard](../../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md): rules for choosing Mermaid versus SysML v2 and for avoiding duplicate models.

When a body diagram is reused outside the body chapter, link to its canonical page or model file rather than copying the Mermaid block. If a formal SysML v2 model is added under `diagrams/sysml/`, add a row to section 1 with the model path and the page it refines.

## 3. How to add or change a body diagram

1. **Choose the owner page.** Function-specific behaviour diagrams belong on the function page (or its deep dive); cross-cutting context diagrams belong in [README.md](../README.md), [02-ecus-and-components.md](../02-ecus-and-components.md) or the relevant architecture/platform page.
2. **Pick the notation.** Use `stateDiagram-v2` for states and transitions, `sequenceDiagram` for interactions, `flowchart` for context/block views and SysML v2 only for formal typed structure or use cases.
3. **Follow Mermaid rules.** Quote labels containing punctuation, use ASCII node IDs, avoid `%%{init}%%` directives, avoid custom CSS and end-state node name collisions. State-diagram transition labels must avoid colons and parentheses.
4. **Validate.** Run `node scripts/validate-mermaid.mjs` and `node scripts/check_repo.mjs` from the repository root; fix any parse or link error before review.
5. **Update this index.** Add the row, canonical location and linked requirement/scenario IDs in the same change.
6. **Do not duplicate.** If the same concern already has a diagram, update it at the canonical location and let other pages link to it.

## 4. Reality cross-check

| Claim | Source | Notes |
|---|---|---|
| Mermaid diagrams render on GitHub from fenced `mermaid` blocks; state, sequence and flowchart diagram types are supported | [Mermaid documentation](https://mermaid.js.org/intro/) | Tool documentation; accessed 2026-12-25 |
| SysML v2 is a textual notation and GitHub does not render `.sysml` files natively, so formal models are reviewed as text | [OMG SysML v2.0 specification](https://www.omg.org/spec/SysML/2.0/) | Normative modelling specification; accessed 2026-12-25 |
| The repository validates all Mermaid blocks with the Mermaid parser and checks relative Markdown links | [scripts/validate-mermaid.mjs](../../../../scripts/validate-mermaid.mjs); [scripts/check_repo.mjs](../../../../scripts/check_repo.mjs) | Repository automation; accessed 2026-12-25 |
| Single-source-of-truth diagram rules are recorded as an architecture decision | [ADR-005](../../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) | Repository decision record; accessed 2026-12-25 |

## References

1. AutoEngResearch - Spec Kit + V-Model playbook (`../../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) - sections 6 (Mermaid rules) and 9 (quality checklist).
2. [ADR-005 - Mermaid and SysML v2 diagram standard](../../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md).
3. [Repository diagrams README](../../../../diagrams/README.md) and [diagrams/sysml/](../../../../diagrams/sysml/).
4. [Mermaid documentation](https://mermaid.js.org/intro/) (accessed 2026-12-25).
5. [OMG Systems Modeling Language (SysML) v2.0](https://www.omg.org/spec/SysML/2.0/) (accessed 2026-12-25).
