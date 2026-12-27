# Vehicle Program Concepts (Beyond ECU/SWC V-Cycle)

**Date:** 2026-12-27  
**Purpose:** Capture vehicle-program concepts that must exist around ECU/SWC engineering so the handbook is usable for an OEM/Tier-1/Tier-2/service delivery program, not only for feature design.  
**Related:** [ECU_PACKAGE_VCYCLE_COVERAGE_AUDIT.md](./ECU_PACKAGE_VCYCLE_COVERAGE_AUDIT.md), [BOOK_STRATEGY_AND_IMPROVEMENT_PLAN.md](./BOOK_STRATEGY_AND_IMPROVEMENT_PLAN.md), [SDV_SUPPLY_CHAIN_ROLE_TAGS.md](./SDV_SUPPLY_CHAIN_ROLE_TAGS.md), [calibration-reconciliation.md](../book/01d-domain-ecu-vmodel/audits/calibration-reconciliation.md), [REALITY_CHECK_REPORT.md](./reality-check/REALITY_CHECK_REPORT.md).

## 1. Program gates and milestones

| Gate | Typical content | Evidence in this repo / gap |
|---|---|---|
| Concept / RFQ | item definition, variant scope, BOM assumptions, supplier split | `book/01b-vehicle-variants/`, `docs/SDV_SUPPLY_CHAIN_ROLE_TAGS.md` |
| Requirements freeze (SYS.1) | approved requirements baseline, HARA/TARA inputs, DVP plan | `specs/001..003`, `book/01d-domain-ecu-vmodel/specs/101..107`, domain specs; per-program freeze record is program-specific |
| Architecture freeze (SYS.2/SWE.1) | allocated architecture, interfaces, network/topology, resource budgets | `book/03b-networks/`, `book/06-design/`, 01d dossiers; budgets mostly *(illustrative)* pending OEM data |
| Implementation / integration | SWCs, calibration, integration builds, HIL/SIL/vehicle test evidence | legacy `ecus/*` + 01d dossiers; executable test evidence is outside this docs repo |
| Verification / validation sign-off | ATP/STP/ITP/UTP evidence, coverage, residual-risk review | v-model specs contain plans/matrices; measured evidence is program-specific |
| Homologation / release | type-approval package, CSMS/SUMS evidence, release note, SBOM, rollback plan | concept captured here; program evidence not stored in repo |
| SOP / field ops | manufacturing EOL, service diagnostics, OTA campaigns, field monitoring | concept captured here; ops tooling is program-specific |

## 2. Variant, configuration, and calibration management

- **Variant coding:** every requirement/calibration/SWC must declare applicability by `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` (and program-specific variants). See `book/01b-vehicle-variants/`.
- **Configuration baselines:** ECU software, network DB (ARXML/DBC/LDF/FIBEX), diagnostic ODX/PDX, calibration A2L/HEX, and security key sets must be versioned as one release set.
- **Calibration ownership:** mark every numeric value as *(illustrative)* until OEM/Tier-1 signs off; keep calibration IDs stable (`CAL-*`) and link to tests.
- **Release management:** maintain a signed software release manifest (SW version, bootloader version, calibration version, dependency versions, SBOM, known issues, rollback image).

## 3. Safety, cybersecurity, SOTIF, and homologation cases

| Case | Required concept | Primary anchors (verify per program) |
|---|---|---|
| Functional safety case | item definition, HARA, safety goals, FSC/TSC, HW metrics, SW verification, safety argument, confirmation measures | ISO 26262 (all parts relevant to item) |
| Cybersecurity case / CSMS | TARA, security goals/claims, verification, vulnerability monitoring, incident response, production key handling | ISO/SAE 21434, UNECE R155 |
| Software update / SUMS | RXSWIN, update campaign, compatibility, rollback, user notification, approval/traceability | UNECE R156 (01 series in force 2026-06-04 for affected approvals) |
| SOTIF | ODD, triggering conditions, functional insufficiencies, validation strategy, residual risk | ISO 21448:2022, ISO 34503/34505 |
| Type approval / homologation | regulation-specific evidence packs (braking, steering, lighting, eCall, OBD/OBM, ADAS) | UN R13-H, R79, R48/R149, R144, R100/R134, R157, R152, R180 etc. as applicable |

## 4. Manufacturing, EOL, and service

- **End-of-line (EOL):** flash bootloader/app/calibration, program VIN/variant coding, inject keys/certificates, run actuator/sensor self-test, write DTC-free baseline, lock debug.
- **Traceability:** store build record (ECU serial, HW revision, SW/calibration version, key IDs, tester, result) for field recall and OTA targeting.
- **Service:** UDS/DoIP/SOVD access control (`0x27`/`0x29`), secured routines, repair instructions, DTC-to-fault-tree mapping, guided diagnostics.
- **Field feedback:** telemetry/DTC/EDR/DSSAD/SOC findings feed back to requirements, calibration, HARA/TARA, and regression tests.

## 5. Supplier handoff (OEM / Tier-1 / Tier-2 / semiconductor / service)

Use `docs/SDV_SUPPLY_CHAIN_ROLE_TAGS.md` for ownership. Minimum handoff package per ECU/SWC:

1. Requirements/spec baseline and acceptance criteria.
2. Interface contract (signals, SOME/IP/DDS/UDS/DoIP, timing, E2E/SecOC).
3. Architecture/design (SysML/Mermaid, resource budgets, modes/states).
4. Safety/security artifacts (HARA/TARA inputs, assumptions of use, SEooC boundary).
5. Test evidence (unit/integration/system/vehicle, coverage, fault injection).
6. Calibration/configuration package (A2L/HEX/ODX/ARXML/variant rules).
7. Manufacturing package (EOL script, flashing, key provisioning, traceability).
8. Release package (SBOM, release notes, known residual anomalies, rollback).

## 6. Backlog items implied by this concept layer

- Add per-program release-manifest template (SBOM + calibration + network DB + diagnostics DB + key-set IDs).
- Add homologation evidence index template per regulation.
- Add EOL/key-provisioning checklist for ECU families.
- Add safety/cybersecurity case skeletons linked to 001–003 and 101–107 specs.
- Add calibration-change workflow (request → impact → HARA/TARA check → test → sign-off).