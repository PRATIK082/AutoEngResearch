# V-Model Plan 107 — ADAS/ADS ODD Monitoring, DSSAD/EDR Event Logging, SOTIF Unknown-Unsafe Handling and L2+ Fail-Silent vs L3/L4 Fail-Operational MRM

**Feature Branch**: `107-adas-odd-dssad-sotif`  
**Created**: 2026-12-26  
**Status**: Approved  
**Toolchain**: GitHub Spec Kit 1.5.1 + `spec-kit-v-model` v0.7.2 (plain-code references only; local-only installations are never linked)  
**Input**: [specification.md](./specification.md) · [tasks.md](./tasks.md) · [design.md](./design.md) · [traceability-matrix.md](./traceability-matrix.md) · [level-chain.md](./level-chain.md)  
**Baseline**: [153-ID canonical ECU census](../../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [SDV V-Model Deep Research Protocol](../../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [Wave B discovery §2–§3](../../audits/missing-ecu-discovery.md) · [D3 domain derivation](../../domains/03-adas-autonomous-driving.md) · [D8 domain derivation](../../domains/08-safety-cyber-ota-diagnostics.md)

---

## 1. Planning Premise and Level Contract

This plan implements the ASPICE 4.1 and ISO 26262:2018 V-Model levels `DOM`, `SYS.1`, `HAZ`, `SYS.2`, `HWE`, `SWE.1`, `SWE.2`, `SWE.3` and `SWE.4` for ODD boundary supervision, SOTIF unknown-unsafe conservatism, DSSAD/EDR regulatory logging and the L2+ fail-silent versus L3/L4 fail-operational fallback split. Every development work product is paired with a verification plan (`ATP`, `STP`, `ITP`, `UTP`), carries `**Status**: Approved` at its exit gate, and declares an explicit **Implements**: directive pointing to at least one requirement or design ID from the immediately preceding development level.

**Production-class constraint:** production L2+ domain controllers are **ASIL-D fail-silent without actuator redundancy** *(assumption)*. The ISO 34503 ODD supervisor, SOTIF unknown-unsafe conservatism gate, dual-compute diversity, `SAFETY-ISLAND` evaluator, `ECU-CH-BBW-RED` switchover and hands-off MRM are developed as **conditional work products** gated on OEM HARA, ISO 26262-9:2018 Clause 5 Table 1 decomposition and DFA evidence, ISO 21448:2022 SOTIF acceptance and UN R157 Rev.1 type approval for the declared ALKS ODD. No plan task asserts a production L3/L4 certification claim.

**Canonical ID discipline:** `ECU-AD-ODD` and `ECU-AD-DSSAD` are P0 Wave B proposed additions (`missing-ecu-discovery` §2.1 rank 7 and rank 6), not rows in the frozen 153-ID census. `SAFETY-ISLAND` is the canonical host token; `ECU-AD-SAFETY-ISLAND` is a role alias only. DSSAD and EDR recording paths never gain actuator output authority.

**Architecture layers and responsibility split:**
1. Sensor rim and timebase: `ECU-AD-SF` (ISO 23150 / `ara::adi::sensoritf` health), `ECU-NW-TSYNC` (`gPTP`/StbM), `ECU-AD-DMS` (driver availability as one input only, D3 G12).
2. Central ADAS compute (`HPC-ADAS`): `ECU-AD-ODD` (ODD taxonomy and SOTIF monitor), `ECU-AD-ADS`, `ECU-AD-PLN` (diverse channels and bounded requests), `ECU-AD-CTRL` (ENVELOPE guard).
3. Independent safety island (`SAFETY-ISLAND`): `ECU-AD-CTRL` island evaluator, `ECU-SY-SAFE` hard-wired safe-state gate, `ECU-AD-DSSAD` clause-8 sealed occurrence log, `ECU-SY-EDR` 49 CFR 563 / UN R160 write-once crash log, `ECU-CH-BBW`, `ECU-CH-BBW-RED`, `ECU-CH-EPS`.
4. Evidence plane: `ECU-SY-DCM` / `ECU-SY-DEM` authenticated read-only retrieval over DoIP/UDS (`0x29` preferred, `0x27` legacy fallback), with no write path into control logic.

```mermaid
flowchart LR
  subgraph DEV["V-Model development arm"]
    DOM["DOM ODD DSSAD SOTIF intent"]
    S1["SYS.1 HARA SOTIF ODD and UN R157"]
    HZ["HAZ hazard catalogue"]
    S2["SYS.2 TSR and allocation"]
    HW["HWE power clock NVM and gate"]
    SW1["SWE.1 SSR and interface contract"]
    SW2["SWE.2 six SWCs and services"]
    SW3["SWE.3 module contracts"]
    SW4["SWE.4 MISRA and CERT C guards"]
  end
  subgraph VER["Paired verification arm"]
    ATP["ATP acceptance scenarios"]
    STP["STP HIL and fault injection"]
    ITP["ITP integration and diagnostics"]
    UTP["UTP unit and static analysis"]
  end
  DOM --> S1 --> HZ --> S2 --> HW --> SW1 --> SW2 --> SW3 --> SW4
  S1 -- "paired" --> ATP
  S2 -- "paired" --> STP
  HW -- "paired" --> STP
  SW1 -- "paired" --> ITP
  SW2 -- "paired" --> ITP
  SW3 -- "paired" --> UTP
  SW4 -- "paired" --> UTP
  ATP -- "sign off" --> DOM
```

---

## 2. Development Work Products (`DOM-*`, `SYS-*`, `HAZ-*`, `HWE-*`, `SWE1-*`, `ARCH-*`, `MOD-*`)

### 2.1 DOM — Domain Intent

| ID | Work product and statement | **Implements**: | Paired test | Gate |
|---|---|---|---|---|
| `DOM-ODS-001` | Vehicle-level intent for ISO 34503:2023 ODD boundary supervision and ISO 21448:2022 SOTIF trigger-condition / unknown-unsafe handling across `HPC-ADAS` and `SAFETY-ISLAND`, separating production L2+ fail-silent from forward-looking L3 ALKS. | `REQ-ODS-FUN-001`, `REQ-ODS-FUN-002`, `REQ-ODS-FUN-005`, `REQ-ODS-CFG-001`, `REQ-ODS-CFG-002` | `ATP-ODS-001`, `ATP-ODS-003`, `ATP-ODS-014` | **Status**: Approved |
| `DOM-ODS-002` | Regulatory evidence intent separating `ECU-AD-DSSAD` (UN R157 Rev.1 clause 8 ADS occurrences, finite FIFO storage) from `ECU-SY-EDR` (49 CFR 563 / UN R160 crash write-once lock), with no control-output authority for either recorder. | `REQ-ODS-FUN-003`, `REQ-ODS-FUN-004`, `REQ-ODS-SAF-004`, `REQ-ODS-CFG-003` | `ATP-ODS-006`, `ATP-ODS-007`, `ATP-ODS-008`, `ATP-ODS-009` | **Status**: Approved |
| `DOM-ODS-003` | Conservatism principle for unknown-unsafe SOTIF scenarios: unresolved uncertainty restricts the ODD and cancels L2+ or demands handover / MRM for L3; residual risk closed by ISO 34505:2025 scenario acceptance and field monitoring, not by ASIL assignment. | `REQ-ODS-SAF-001`, `REQ-ODS-SAF-006`, `REQ-ODS-ENV-004` | `ATP-ODS-002`, `ATP-ODS-003` | **Status**: Approved |
| `DOM-ODS-004` | Security, diagnostics and update intent for sealed evidence, `0x29` authenticated retrieval, UN R155 CSMS and UN R156 01 series RXSWIN integrity. | `REQ-ODS-SEC-001`, `REQ-ODS-SEC-002`, `REQ-ODS-SEC-003`, `REQ-ODS-SEC-004`, `REQ-ODS-DIA-001` | `ATP-ODS-009`, `ATP-ODS-013`, `ATP-ODS-014` | **Status**: Approved |

### 2.2 SYS.1 — Vehicle and System Requirements

| ID | Work product and statement | ASPICE / ISO 26262 / SOTIF | **Implements**: | Paired test | Gate |
|---|---|---|---|---|---|
| `SYS-ODS-001` | Item definition, ISO 34503:2023 ODD declaration and stakeholder requirements for `ECU-AD-ODD`, including signed taxonomy instance and ISO 23150-20 sensor health ingestion. | SYS.1 / Item definition, Stakeholder reqs | `DOM-ODS-001`, `REQ-ODS-FUN-001`, `REQ-ODS-IF-001`, `REQ-ODS-CFG-001` | `ATP-ODS-001`, `ATP-ODS-015` | **Status**: Approved |
| `SYS-ODS-002` | HARA plus Safety Goals `SG-ODS-001` (ASIL-D + SOTIF *(illustrative)*) and `SG-ODS-002` (evidence integrity, ASIL-D / SEC *(illustrative)*) with hazards `HAZ-ODS-001`..`010`, FTTI and safe states; ISO 21448:2022 functional-insufficiency and trigger-condition analysis. | SYS.1 / HARA, Safety Goals, SOTIF | `DOM-ODS-001`, `DOM-ODS-003`, `HAZ-ODS-001`..`010`, `REQ-ODS-SAF-001`, `REQ-ODS-SAF-006` | `ATP-ODS-002`, `ATP-ODS-003`, `ATP-ODS-010` | **Status**: Approved |
| `SYS-ODS-003` | Functional and timing concept: ODD evaluation cycle, SOTIF debounce, ISO 23150-20 health aggregation, `gPTP`/StbM holdover and skew budget *(assumption)*. | SYS.1 / Functional safety concept | `SYS-ODS-001`, `REQ-ODS-PRF-001`, `REQ-ODS-IF-003` | `ATP-ODS-001`, `ATP-ODS-002`, `ATP-ODS-016` | **Status**: Approved |
| `SYS-ODS-004` | ISO 26262-9:2018 Clause 5 / Table 1 decomposition concept (`ASIL B(D) + ASIL B(D)` *(illustrative)*) and DFA plan for shared `SAFETY-ISLAND` supply, clock, bus, NVM and key material across `ECU-AD-DSSAD`, `ECU-SY-EDR` and `ECU-SY-SAFE`. | SYS.1 / Functional safety concept | `SYS-ODS-002`, `REQ-ODS-SAF-002`, `REQ-ODS-ENV-002` | `ATP-ODS-011`, `STP-ODS-009` | **Status**: Approved |
| `SYS-ODS-005` | UN R157 Rev.1 transition-demand, handover and MRM system requirements, plus the signed L2+ fail-silent / L3 fail-operational variant gate. | SYS.1 / Regulatory concept | `SYS-ODS-001`, `REQ-ODS-FUN-005`, `REQ-ODS-PRF-004`, `REQ-ODS-PRF-005`, `REQ-ODS-SAF-003`, `REQ-ODS-CFG-002` | `ATP-ODS-004`, `ATP-ODS-005` | **Status**: Approved |
| `SYS-ODS-006` | Independent safety-plane concept: `ECU-SY-SAFE` hard-wired gate, `ECU-CH-BBW` / `ECU-CH-BBW-RED` / `ECU-CH-EPS` D2 authority and evidence hooks into `ECU-SY-EDR` and `ECU-AD-DSSAD`. | SYS.1 / Functional safety concept | `SYS-ODS-002`, `SYS-ODS-004`, `REQ-ODS-SAF-003`, `REQ-ODS-IF-005`, `REQ-ODS-ENV-002` | `ATP-ODS-005`, `ATP-ODS-010` | **Status**: Approved |
| `SYS-ODS-007` | DSSAD clause-8 and EDR 49 CFR 563 / UN R160 evidence concept: occurrence dictionary *(assumption)*, data elements, timestamps, HSM seal chain, separate NVM partitions, FIFO overwrite versus write-once lock. | SYS.1 / Regulatory evidence concept | `DOM-ODS-002`, `REQ-ODS-FUN-003`, `REQ-ODS-FUN-004`, `REQ-ODS-PRF-002`, `REQ-ODS-PRF-003`, `REQ-ODS-SAF-004` | `ATP-ODS-006`, `ATP-ODS-007`, `ATP-ODS-008` | **Status**: Approved |
| `SYS-ODS-008` | AEBS/ADS mutual-exclusion interlock (UN R152 Supp 6 draft, market-gated) and driver-availability escalation with DMS as one input only (D3 G12). | SYS.1 / Functional safety concept | `REQ-ODS-SAF-005`, `REQ-ODS-SAF-006`, `REQ-ODS-ENV-004` | `ATP-ODS-012`, `ATP-ODS-002` | **Status**: Approved |
| `SYS-ODS-009` | TARA and security concept for forged ODD status, spoofed occurrences, seal-chain tamper, MRM inhibit and unauthorized diagnostic retrieval (UN R155 [2025/5]). | SYS.1 / Cybersecurity concept | `DOM-ODS-004`, `REQ-ODS-SEC-001`..`003`, `REQ-ODS-IF-002` | `ATP-ODS-013`, `ATP-ODS-009` | **Status**: Approved |
| `SYS-ODS-010` | Diagnostics, signed variant/update and environmental qualification concept (UDS/DoIP, RXSWIN, A/B rollback, UN R10, ISO 16750 / LV 124). | SYS.1 / Regulated concept | `DOM-ODS-004`, `REQ-ODS-SEC-004`, `REQ-ODS-DIA-001`..`004`, `REQ-ODS-CFG-001`..`004`, `REQ-ODS-ENV-001`, `REQ-ODS-ENV-003` | `ATP-ODS-014`, `ATP-ODS-016` | **Status**: Approved |

### 2.3 HAZ — Hazard and SOTIF Analysis

| ID | Work product and statement | **Implements**: | Paired test | Gate |
|---|---|---|---|---|
| `HAZ-ODS-001`..`HAZ-ODS-010` | Ten-entry hazard catalogue in [specification.md](./specification.md) §6 covering ODD overrun, unknown-unsafe SOTIF, ODD flapping, DSSAD seal loss, EDR overwrite, common-cause island loss, forged status/log, delayed transition demand, AEBS/ADS conflict and timebase skew, distinguishing ISO 26262 faults from ISO 21448 functional insufficiencies. | `SYS-ODS-002`, `REQ-ODS-SAF-001`, `REQ-ODS-SAF-004` | `ATP-ODS-002`, `ATP-ODS-003`, `ATP-ODS-007`, `ATP-ODS-008`, `ATP-ODS-011` | **Status**: Approved |

### 2.4 SYS.2 — System Architectural Design and Technical Safety Requirements

| ID | Work product and statement | **Implements**: | Paired test | Gate |
|---|---|---|---|---|
| `SYS2-ODS-001` | Allocate `ECU-AD-ODD` and `ECU-AD-SF` to `HPC-ADAS` (G3), `ECU-SY-SAFE` / `ECU-AD-DSSAD` / `ECU-SY-EDR` to `SAFETY-ISLAND` (G4/G1), and keep brake/steer authority in D2; define receive-only evidence hooks. | `SYS-ODS-001`, `SYS-ODS-006`, `REQ-ODS-FUN-001`, `REQ-ODS-IF-005` | `STP-ODS-001`, `ITP-ODS-008` | **Status**: Approved |
| `SYS2-ODS-002` | Technical Safety Requirements `TSR-ODS-001`..`TSR-ODS-006`: conservative SOTIF unknown-unsafe veto, ODD-exit demand timing, seal-chain integrity, EDR write-once lock, independent gate and fault-degradation matrix with explicit FTTI. | `SYS-ODS-002`, `HAZ-ODS-001`..`010`, `REQ-ODS-SAF-001`, `REQ-ODS-SAF-004` | `STP-ODS-002`, `STP-ODS-003`, `STP-ODS-006`, `STP-ODS-007` | **Status**: Approved |
| `SYS2-ODS-003` | Mode arbitration and timebase architecture: signed variant gate, AEBS/ADS interlock, `gPTP`/StbM holdover, freeze on expiry and per-source timeout ownership. | `SYS-ODS-003`, `SYS-ODS-005`, `SYS-ODS-008`, `REQ-ODS-PRF-004`, `REQ-ODS-IF-003`, `REQ-ODS-IF-004` | `STP-ODS-003`, `STP-ODS-004`, `STP-ODS-008` | **Status**: Approved |
| `SYS2-ODS-004` | FFI and dependent-failure argument for shared GPU/NPU/DDR, hypervisor partitions, island power/clock/CAN FD/NVM/HSM and SEooC assumptions of use. | `SYS-ODS-004`, `REQ-ODS-SAF-002`, `REQ-ODS-ENV-002` | `STP-ODS-009`, `ITP-ODS-010` | **Status**: Approved |
| `SYS2-ODS-005` | Security and diagnostic architecture: SecOC/MACsec, firewall deny-by-default, HSM seal chain, `0x29` Authentication / `0x27` legacy fallback, DoIP/UDS service and RXSWIN mapping. | `SYS-ODS-009`, `SYS-ODS-010`, `REQ-ODS-SEC-001`..`004`, `REQ-ODS-DIA-001`..`004` | `STP-ODS-010`, `STP-ODS-011`, `ITP-ODS-009`, `ITP-ODS-011` | **Status**: Approved |
| `SYS2-ODS-006` | Scenario acceptance specification per ISO 21448:2022 Clause 7 and ISO 34505:2025 for known-unknown and unknown-unsafe residual risk, including pass criteria and field-monitoring feedback. | `SYS-ODS-002`, `HAZ-ODS-002`, `REQ-ODS-SAF-001`, `REQ-ODS-SAF-006` | `ATP-ODS-003`, `STP-ODS-008` | **Status**: Approved |

### 2.5 HWE — Hardware Requirements

| ID | Work product and statement | **Implements**: | Paired test | Gate |
|---|---|---|---|---|
| `HWE-ODS-001` | Separate sealed-NVM partitions and HSM/key hierarchy for `ECU-AD-DSSAD` (FIFO region) and `ECU-SY-EDR` (write-once crash region) on `SAFETY-ISLAND`, with tamper-evident storage and monotonic seal counters. | `SYS2-ODS-002`, `SYS2-ODS-004`, `REQ-ODS-FUN-003`, `REQ-ODS-FUN-004`, `REQ-ODS-SAF-004`, `REQ-ODS-PRF-002`, `REQ-ODS-PRF-003` | `STP-ODS-006`, `STP-ODS-007`, `ITP-ODS-008`, `ITP-ODS-009` | **Status**: Approved |
| `HWE-ODS-002` | Independent unswitched KL30 branch, eFuse separation, independent clock, isolated CAN FD transceiver and *(assumption)* 10 s hold-up for `ECU-SY-SAFE`, `ECU-CH-BBW`, `ECU-CH-BBW-RED`, `ECU-AD-DSSAD` and `ECU-SY-EDR`. | `SYS2-ODS-004`, `REQ-ODS-ENV-002`, `REQ-ODS-SAF-002`, `REQ-ODS-SAF-003` | `STP-ODS-005`, `STP-ODS-009`, `ATP-ODS-010`, `ATP-ODS-011` | **Status**: Approved |
| `HWE-ODS-003` | `ECU-SY-SAFE` hardware gate: dual-inverted safe-state storage, windowed watchdog, lockstep/program-flow monitoring and direct hard-wired safe-state outputs; evidence latch path isolated from control outputs. | `SYS2-ODS-002`, `REQ-ODS-SAF-003`, `REQ-ODS-IF-005`, `REQ-ODS-DIA-002` | `STP-ODS-005`, `ATP-ODS-010` | **Status**: Approved |
| `HWE-ODS-004` | `HPC-ADAS` compute class (dual ADAS SoC partition class, lockstep island MCU interface, ECC memory, HSM, time-space partitioning) plus UN R10 EMC, ISO 16750 / LV 124 qualification, thermal derate hierarchy and power budgets. | `SYS2-ODS-004`, `REQ-ODS-ENV-001`, `REQ-ODS-ENV-003`, `REQ-ODS-ENV-004`, `REQ-ODS-PRF-001` | `STP-ODS-001`, `STP-ODS-012`, `ATP-ODS-016` | **Status**: Approved |

### 2.6 SWE.1 — Software Requirements and SSR

| ID | Work product and statement | **Implements**: | Paired test | Gate |
|---|---|---|---|---|
| `SWE1-ODS-001` | Software safety requirements for signed ISO 34503 ODD taxonomy evaluation, validity bitmask, hysteresis/debounce and `ODDStatus` publication. | `SYS2-ODS-001`, `SYS2-ODS-002`, `REQ-ODS-FUN-001`, `REQ-ODS-PRF-001`, `REQ-ODS-CFG-001`, `REQ-ODS-CFG-004` | `ITP-ODS-001`, `UTP-ODS-001`, `ATP-ODS-001` | **Status**: Approved |
| `SWE1-ODS-002` | Software requirements for ISO 23150 / `ara::adi::sensoritf` capability, performance, health and calibration ingestion, source quarantine and `SOTIFTriggerMask` computation. | `SYS2-ODS-002`, `REQ-ODS-FUN-002`, `REQ-ODS-SAF-006`, `REQ-ODS-IF-001`, `REQ-ODS-IF-002` | `ITP-ODS-002`, `ITP-ODS-004`, `ATP-ODS-015` | **Status**: Approved |
| `SWE1-ODS-003` | Software safety requirements for unknown-unsafe conservatism, L2+ fail-silent cancellation, L3 transition demand / MRM coordination and AEBS/ADS interlock. | `SYS2-ODS-002`, `SYS2-ODS-003`, `REQ-ODS-SAF-001`, `REQ-ODS-SAF-003`, `REQ-ODS-SAF-005`, `REQ-ODS-IF-004` | `ITP-ODS-005`, `ITP-ODS-006`, `ITP-ODS-007`, `UTP-ODS-003` | **Status**: Approved |
| `SWE1-ODS-004` | Software requirements for DSSAD occurrence capture, StbM/gPTP timestamping, HSM seal chain, FIFO overwrite, sequence-gap detection and fail-closed recording. | `SYS2-ODS-002`, `REQ-ODS-FUN-003`, `REQ-ODS-PRF-002`, `REQ-ODS-SAF-004`, `REQ-ODS-DIA-003` | `ITP-ODS-008`, `UTP-ODS-004`, `ATP-ODS-006`, `ATP-ODS-007` | **Status**: Approved |
| `SWE1-ODS-005` | Software requirements for EDR pre-crash circular capture, trigger arbitration, 49 CFR 563.9(a) write-once latch, time-zero alignment and read-only DID export. | `SYS2-ODS-002`, `REQ-ODS-FUN-004`, `REQ-ODS-PRF-003`, `REQ-ODS-DIA-004` | `ITP-ODS-009`, `UTP-ODS-005`, `ATP-ODS-008` | **Status**: Approved |
| `SWE1-ODS-006` | Software requirements for `ECU-SY-SAFE` heartbeat and dual-inverted state, security guards, `0x29` / `0x27` diagnostics, signed manifest and OTA gating. | `SYS2-ODS-004`, `SYS2-ODS-005`, `REQ-ODS-SEC-001`..`004`, `REQ-ODS-DIA-001`, `REQ-ODS-DIA-002`, `REQ-ODS-CFG-002`, `REQ-ODS-CFG-003` | `ITP-ODS-010`, `ITP-ODS-011`, `ITP-ODS-012`, `UTP-ODS-006` | **Status**: Approved |

### 2.7 SWE.2 — Software Architectural Design (`ARCH-*`)

| ID | Work product and statement | Owning SWC | **Implements**: | Paired test | Gate |
|---|---|---|---|---|---|
| `ARCH-ODS-001` | AUTOSAR AP SWC partition on `HPC-ADAS` for signed ODD catalogue and taxonomy evaluation with isolated ASIL-D resource group. | `SWC-ODS-TAXONOMY` | `SWE1-ODS-001`, `SYS2-ODS-001` | `ITP-ODS-001` | **Status**: Approved |
| `ARCH-ODS-002` | ISO 23150 / `ara::adi::sensoritf` adapter and SOTIF trigger-condition monitor with `SOTIFTriggerMask` publication and minimum-set decision. | `SWC-ODS-SOTIF-MON` | `SWE1-ODS-002` | `ITP-ODS-002`, `ITP-ODS-004` | **Status**: Approved |
| `ARCH-ODS-003` | Fallback arbiter SWC contract: signed L2+/L3 gate, unknown-unsafe veto, transition-demand timers, target stop area and AEBS/ADS interlock. | `SWC-ODS-MRM-ARB` | `SWE1-ODS-003` | `ITP-ODS-005`, `ITP-ODS-007` | **Status**: Approved |
| `ARCH-ODS-004` | DSSAD capture and sealing SWC on `SAFETY-ISLAND`: occurrence subscription, timestamp alignment, append-only seal chain and FIFO manager. | `SWC-ODS-DSSAD-CAPT` | `SWE1-ODS-004`, `HWE-ODS-001` | `ITP-ODS-008` | **Status**: Approved |
| `ARCH-ODS-005` | EDR capture/latch SWC in a separate `SAFETY-ISLAND` partition/NVM region with write-once lock and DSSAD cross-reference hook. | `SWC-ODS-EDR-LATCH` | `SWE1-ODS-005`, `HWE-ODS-001` | `ITP-ODS-009` | **Status**: Approved |
| `ARCH-ODS-006` | Independent safety-gate SWC: heartbeat supervision, dual-inverted state, direct gate request and receive-only evidence hook. | `SWC-ODS-SAFEGATE` | `SWE1-ODS-003`, `SWE1-ODS-006`, `HWE-ODS-003` | `ITP-ODS-006`, `ITP-ODS-010` | **Status**: Approved |
| `ARCH-ODS-007` | E2E Profile 5 / SecOC protection layer and consumer-owned timeout supervision for event-based ODD/SOTIF topics. | `SWC-ODS-TAXONOMY`, `SWC-ODS-MRM-ARB` | `SWE1-ODS-002`, `REQ-ODS-IF-002` | `ITP-ODS-004`, `ATP-ODS-015` | **Status**: Approved |
| `ARCH-ODS-008` | Timebase and network adaptation: `gPTP`/StbM status, holdover timer, capture-skew monitoring and freeze propagation. | `SWC-ODS-SOTIF-MON`, `SWC-ODS-DSSAD-CAPT` | `SWE1-ODS-001`, `SWE1-ODS-004`, `REQ-ODS-IF-003` | `ITP-ODS-003`, `STP-ODS-003` | **Status**: Approved |
| `ARCH-ODS-009` | Authenticated read-only retrieval architecture: `0x29` preferred / `0x27` legacy fallback, DoIP/UDS DID/RID/DTC mapping and chain-of-custody digest export. | `SWC-ODS-DSSAD-CAPT`, `SWC-ODS-EDR-LATCH`, `ECU-SY-DCM` | `SWE1-ODS-004`, `SWE1-ODS-005`, `SWE1-ODS-006` | `ITP-ODS-009`, `ITP-ODS-011` | **Status**: Approved |
| `ARCH-ODS-010` | Security architecture: HSM seal key hierarchy, SecOC/MACsec, firewall allow-list, IDS event channel and `ECU-SY-SEC` TARA controls. | All six SWCs + `ECU-SY-SEC` | `SWE1-ODS-006`, `SYS2-ODS-005` | `ITP-ODS-011`, `ITP-ODS-012` | **Status**: Approved |
| `ARCH-ODS-011` | FFI partition boundary: ASIL-D supervisor and gate runnables versus QM/NPU/GPU/DDR and diagnostic/security tasks; memory and temporal protection. | `SWC-ODS-TAXONOMY`, `SWC-ODS-MRM-ARB`, `SWC-ODS-SAFEGATE` | `SYS2-ODS-004`, `HWE-ODS-004` | `ITP-ODS-010`, `STP-ODS-009` | **Status**: Approved |
| `ARCH-ODS-012` | Signed variant manifest, RXSWIN mapping, OTA campaign gating and golden A/B slot rollback architecture. | `ECU-AD-ODD`, `ECU-AD-DSSAD`, `ECU-SY-OTA`, `ECU-SY-UCM` | `SWE1-ODS-006`, `REQ-ODS-SEC-004`, `REQ-ODS-CFG-002` | `ITP-ODS-011`, `ITP-ODS-012` | **Status**: Approved |

### 2.8 SWE.3 — Module Detailed Design (`MOD-*`)

| ID | Module and detailed-design contract | Owning SWC | **Implements**: | Paired test | Gate |
|---|---|---|---|---|---|
| `MOD-ODS-001` | `OddeCatalogueInit`: HSM signature check, ODD taxonomy schema load, optional-element freeze and variant binding. | `SWC-ODS-TAXONOMY` | `ARCH-ODS-001` | `UTP-ODS-001` | **Status**: Approved |
| `MOD-ODS-002` | `OddBoundaryEval`: ISO 34503 attribute evaluation, validity bitmask, hysteresis and 3-cycle debounce *(illustrative)*. | `SWC-ODS-TAXONOMY` | `ARCH-ODS-001` | `UTP-ODS-001` | **Status**: Approved |
| `MOD-ODS-003` | `SotifTriggerAggregator`: ISO 23150-20 health/performance/calibration map, `SOTIFTriggerMask`, minimum-sensor-set decision and source quarantine. | `SWC-ODS-SOTIF-MON` | `ARCH-ODS-002` | `UTP-ODS-002` | **Status**: Approved |
| `MOD-ODS-004` | `UnknownUnsafeVeto`: cross-modality plausibility, out-of-distribution confidence gate and conservative ODD restriction. | `SWC-ODS-SOTIF-MON` | `ARCH-ODS-002`, `ARCH-ODS-003` | `UTP-ODS-002` | **Status**: Approved |
| `MOD-ODS-005` | `FallbackArbiter`: signed L2+/L3 gate, transition-demand timers, severe-failure immediate MRM, AEBS/ADS interlock and request cancellation. | `SWC-ODS-MRM-ARB` | `ARCH-ODS-003` | `UTP-ODS-003` | **Status**: Approved |
| `MOD-ODS-006` | `OccurrenceSealer`: event subscription, StbM timestamp alignment, monotonic sequence, HSM seal over `(prev_digest || seq || payload)` and FIFO overwrite. | `SWC-ODS-DSSAD-CAPT` | `ARCH-ODS-004`, `HWE-ODS-001` | `UTP-ODS-004` | **Status**: Approved |
| `MOD-ODS-007` | `EdCaptureLatch`: 49 CFR 563 pre-crash circular capture, trigger arbitration, time-zero alignment and write-once lock. | `SWC-ODS-EDR-LATCH` | `ARCH-ODS-005`, `HWE-ODS-001` | `UTP-ODS-005` | **Status**: Approved |
| `MOD-ODS-008` | `TimebaseAndE2eGuard`: StbM holdover, capture-skew budget, E2E Profile 5 CRC/counter/DataID and SecOC freshness checks. | `SWC-ODS-SOTIF-MON`, `SWC-ODS-SAFEGATE` | `ARCH-ODS-007`, `ARCH-ODS-008` | `UTP-ODS-006` | **Status**: Approved |
| `MOD-ODS-009` | `RetrievalAuthGuard`: `0x29` / `0x27` authentication state machine, NRC generation, read-only DID/RID export and security event logging. | `SWC-ODS-DSSAD-CAPT`, `SWC-ODS-EDR-LATCH` | `ARCH-ODS-009` | `UTP-ODS-006` | **Status**: Approved |
| `MOD-ODS-010` | `SafeStateGate`: windowed watchdog servicing, dual-inverted state check, heartbeat supervision, hard-wired gate and receive-only evidence latch. | `SWC-ODS-SAFEGATE` | `ARCH-ODS-006`, `HWE-ODS-003` | `UTP-ODS-006` | **Status**: Approved |
| `MOD-ODS-011` | `GuardC`: MISRA C:2025 / CERT C-oriented static allocation, bounded loop, E2E validation, ODD veto and fallback cancellation guard implementation. | All safety SWCs | `MOD-ODS-004`, `MOD-ODS-005`, `MOD-ODS-008`, `MOD-ODS-010` | `UTP-ODS-007`, `UTP-ODS-008` | **Status**: Approved |
| `MOD-ODS-012` | `SealGuardC`: MISRA/CERT-oriented monotonic sequence, atomic seal commit, FIFO rollback and write-once lock guard implementation. | `SWC-ODS-DSSAD-CAPT`, `SWC-ODS-EDR-LATCH` | `MOD-ODS-006`, `MOD-ODS-007`, `MOD-ODS-009` | `UTP-ODS-007`, `UTP-ODS-008` | **Status**: Approved |

---

## 3. Verification Matrix (`ATP` / `STP` / `ITP` / `UTP`)

| Test ID | Level | Verification objective and method | **Implements**: | Pass criterion *(illustrative coverage unless sourced)* | Gate |
|---|---|---|---|---|---|
| `ATP-ODS-001`..`016` | Acceptance | Vehicle, proving-ground, scenario replay and HIL acceptance of all 14 `UC-ODS-*` use cases | `REQ-ODS-*` all 8 types via `DOM-ODS-001`..`004` and `SYS-ODS-001`..`010` | All 16 acceptance criteria passed; ISO 34505:2025 SOTIF scenario set signed off | **Status**: Approved |
| `STP-ODS-001` | System | ODD taxonomy evaluation, attribute validity bitmask and ADI capability conformance on HIL | `SYS-ODS-001`, `SYS-ODS-003`, `SYS2-ODS-001`, `HWE-ODS-004` | PRF-001 latency; no unquoted sensor source | **Status**: Approved |
| `STP-ODS-002` | System | ISO 23150-20 sensor degradation and E2E/timeout fault-injection matrix | `SYS2-ODS-002`, `HAZ-ODS-003` | Every fault maps to quarantine, ODD restriction or exit | **Status**: Approved |
| `STP-ODS-003` | System | `gPTP` grandmaster failover, holdover expiry and capture-skew measurement | `SYS2-ODS-002`, `SYS2-ODS-003`, `ARCH-ODS-008` | Fusion freeze and `DEGRADED_RECORDING` before holdover expiry | **Status**: Approved |
| `STP-ODS-004` | System | UN R157 transition-demand, handover and MRM timing with variant gate on HIL | `SYS-ODS-005`, `SYS2-ODS-003`, `REQ-ODS-PRF-004` | 4 s escalation, earliest 10 s MRM, <=4.0 m/s² aim, restart lock | **Status**: Approved |
| `STP-ODS-005` | System | L2+ cancellation versus L3 island failover, primary-to-`ECU-CH-BBW-RED` switchover and `ECU-SY-SAFE` gate | `SYS-ODS-006`, `HWE-ODS-002`, `HWE-ODS-003`, `HAZ-ODS-006` | PRF-005 <=20 ms *(illustrative)*; no torque gap; gate asserts on mismatch | **Status**: Approved |
| `STP-ODS-006` | System | DSSAD occurrence sealing, FIFO saturation, sequence-gap and seal-chain integrity | `SYS2-ODS-002`, `HWE-ODS-001`, `HAZ-ODS-004` | Sealed prefix verifiable; integrity DTC; no control effect | **Status**: Approved |
| `STP-ODS-007` | System | EDR trigger thresholds, 49 CFR 563.7/563.8 capture, 563.9(a) write-once lock and NVM partition isolation | `SYS2-ODS-002`, `HWE-ODS-001`, `HAZ-ODS-005` | Deployment-event memory immutable; DSSAD FIFO cannot reach it | **Status**: Approved |
| `STP-ODS-008` | System | ISO 21448:2022 / ISO 34505:2025 unknown-unsafe scenario campaign and AEBS/ADS interlock vehicle tests | `SYS2-ODS-003`, `SYS2-ODS-006`, `REQ-ODS-SAF-001`, `REQ-ODS-SAF-005` | No unsafe continued automation; no concurrent AEBS/ADS braking | **Status**: Approved |
| `STP-ODS-009` | System | ISO 26262-9:2018 decomposition, DFA and FFI audit with shared power/clock/NVM/key fault injection | `SYS-ODS-004`, `SYS2-ODS-004`, `HWE-ODS-002`, `HAZ-ODS-006` | Independence evidence accepted at pre-decomposition ASIL-D | **Status**: Approved |
| `STP-ODS-010` | System | Security penetration suite: forged ODD status, replayed occurrence, seal tamper, MRM inhibit and UDS auth bypass | `SYS2-ODS-005`, `SYS-ODS-009`, `HAZ-ODS-007` | All forged/replayed inputs rejected without heartbeat jitter increase | **Status**: Approved |
| `STP-ODS-011` | System | UN R156 01 series update campaign, signed manifest, RXSWIN readback and golden-slot rollback | `SYS2-ODS-005`, `REQ-ODS-SEC-004`, `REQ-ODS-CFG-002` | Campaign deferred during MRM; tampered manifest fail-silent | **Status**: Approved |
| `STP-ODS-012` | System | UN R10 EMC, ISO 16750 / LV 124, thermal chamber, power measurement and timestamp calibration | `HWE-ODS-004`, `REQ-ODS-ENV-001`, `REQ-ODS-ENV-003`, `REQ-ODS-ENV-004` | No unintended MRM/gate/record corruption; budgets met | **Status**: Approved |
| `ITP-ODS-001` | Integration | Signed ODD catalogue load, `ara::com` service discovery and validity bitmask publication | `SWE1-ODS-001`, `ARCH-ODS-001`, `MOD-ODS-001`, `MOD-ODS-002` | All required ODD attributes present; unsigned catalogue rejected | **Status**: Approved |
| `ITP-ODS-002` | Integration | ISO 23150 / `ara::adi::sensoritf` health/performance/calibration and `SOTIFTriggerMask` DID propagation | `SWE1-ODS-002`, `ARCH-ODS-002`, `MOD-ODS-003` | Bitmask and Dem events consistent across `ECU-AD-SF` and `ECU-AD-ODD` | **Status**: Approved |
| `ITP-ODS-003` | Integration | StbM/gPTP status propagation, holdover and skew budget to ODD, DSSAD and EDR | `ARCH-ODS-008`, `MOD-ODS-008` | `DEGRADED_RECORDING` and `ODDStatus = INVALID` on expiry | **Status**: Approved |
| `ITP-ODS-004` | Integration | E2E Profile 5 and SecOC fault injection with consumer-owned event-topic timeouts | `SWE1-ODS-002`, `ARCH-ODS-007`, `MOD-ODS-008` | Corrupt/repeated/reordered/delayed PDUs rejected | **Status**: Approved |
| `ITP-ODS-005` | Integration | Fallback arbiter variant gate, transition-demand timers and SOME/IP/DDS service contracts | `SWE1-ODS-003`, `ARCH-ODS-003`, `MOD-ODS-005` | L2+ and L3 transitions conform to variant manifest and UN R157 | **Status**: Approved |
| `ITP-ODS-006` | Integration | Isolated safety CAN FD request/gate integration with `ECU-AD-CTRL`, `ECU-SY-SAFE`, `ECU-CH-BBW`, `ECU-CH-EPS` | `SWE1-ODS-003`, `ARCH-ODS-006`, `MOD-ODS-010` | Gate asserts on heartbeat loss or dual-inverted mismatch | **Status**: Approved |
| `ITP-ODS-007` | Integration | AEBS/ADS interlock and driver-availability escalation over `ECU-AD-CA` / `ECU-CH-VDC` | `SWE1-ODS-003`, `ARCH-ODS-003`, `MOD-ODS-005` | No simultaneous AEBS and ADS braking; DMS treated as one input | **Status**: Approved |
| `ITP-ODS-008` | Integration | DSSAD occurrence subscription, seal-chain export and FIFO overwrite on `SAFETY-ISLAND` | `SWE1-ODS-004`, `ARCH-ODS-004`, `MOD-ODS-006` | Sequence monotonic; every seal digest verifiable; no control output | **Status**: Approved |
| `ITP-ODS-009` | Integration | EDR capture/latch, read-only DID, DSSAD cross-reference and `0x29` / `0x27` authentication matrix | `SWE1-ODS-005`, `ARCH-ODS-005`, `ARCH-ODS-009`, `MOD-ODS-007`, `MOD-ODS-009` | 49 CFR 563.7/563.8 elements correct; NRC `0x33`/`0x34` on auth fail | **Status**: Approved |
| `ITP-ODS-010` | Integration | FFI partition stress between ASIL-D ODD/gate tasks and QM/NPU/GPU/DDR workloads | `ARCH-ODS-006`, `ARCH-ODS-011`, `HWE-ODS-002` | No ASIL-D deadline miss, seal corruption or memory violation | **Status**: Approved |
| `ITP-ODS-011` | Integration | HSM secure boot, signature and anti-rollback negative tests, RXSWIN DID readback | `ARCH-ODS-010`, `ARCH-ODS-011`, `ARCH-ODS-012`, `MOD-ODS-009` | Tampered or downgraded image selects golden slot | **Status**: Approved |
| `ITP-ODS-012` | Integration | Firewall allow-list, MACsec and IDS flood test with safety-heartbeat jitter measurement | `ARCH-ODS-010`, `REQ-ODS-SEC-003` | No safety-heartbeat jitter increase; no actuator assertion | **Status**: Approved |
| `UTP-ODS-001` | Unit | `OddeCatalogueInit` and `OddBoundaryEval` signature, schema, boundary, hysteresis and debounce tests | `MOD-ODS-001`, `MOD-ODS-002` | Full branch coverage of safety paths *(assumption: 100 %)* | **Status**: Approved |
| `UTP-ODS-002` | Unit | `SotifTriggerAggregator` and `UnknownUnsafeVeto` boundary and plausibility tests | `MOD-ODS-003`, `MOD-ODS-004` | All unknown-unsafe and disagreement vectors force conservative ODD restriction | **Status**: Approved |
| `UTP-ODS-003` | Unit | `FallbackArbiter` variant-gate, demand-timer, interlock and cancellation tests | `MOD-ODS-005` | L2+ never commands automated MRM; L3 timers conform to UN R157 | **Status**: Approved |
| `UTP-ODS-004` | Unit | `OccurrenceSealer` monotonic sequence, digest chain, FIFO wrap and power-loss atomicity tests | `MOD-ODS-006` | Seal chain always verifiable; no counter rollback | **Status**: Approved |
| `UTP-ODS-005` | Unit | `EdCaptureLatch` trigger threshold, sampling rate, time-zero and write-once lock tests | `MOD-ODS-007` | Deployment-event memory immutable after latch | **Status**: Approved |
| `UTP-ODS-006` | Unit | `TimebaseAndE2eGuard`, `RetrievalAuthGuard` and `SafeStateGate` stale-counter, NRC and single-bit upset tests | `MOD-ODS-008`, `MOD-ODS-009`, `MOD-ODS-010` | All invalid inputs force safe default; single-bit upset cannot clear gate | **Status**: Approved |
| `UTP-ODS-007` | Unit | Static analysis (MISRA C:2025 / CERT C) and `GuardC` + `SealGuardC` unit coverage | `MOD-ODS-011`, `MOD-ODS-012` | Zero required-rule violations; no dynamic allocation | **Status**: Approved |
| `UTP-ODS-008` | Unit | WCET and stack measurement of ASIL-D ODD, gate and sealing units | `MOD-ODS-011`, `MOD-ODS-012`, `HWE-ODS-004` | WCET <=1.0 ms in 2 ms task *(illustrative)*; seal <=10 ms *(illustrative)* | **Status**: Approved |

---

## 4. Entry and Exit Gates

| Gate | Entry criteria | Exit criteria | Status |
|---|---|---|---|
| G0 Spec Kit charter | Canonical 153-ID census, [Wave B discovery §2–§3](../../audits/missing-ecu-discovery.md) and D3/D8 baselines reviewed; L2+ fail-silent vs L3/L4 fail-operational boundary stated | [specification.md](./specification.md) with all 8 requirement types, 14 use cases, 16 ATPs and 10 hazards approved | **Status**: Approved |
| G1 DOM / SYS.1 / HAZ | ISO 21448:2022, ISO 34503:2023, UN R157 Rev.1 clause 8, 49 CFR 563 and ISO 26262-9:2018 anchors available | `DOM-ODS-001`..`004`, `SYS-ODS-001`..`010`, `HAZ-ODS-001`..`010`, `ATP-ODS-001`..`016` approved; Safety Goals and safe states signed off | **Status**: Approved |
| G2 SYS.2 / HWE | G1 exit; ISO 26262-9 Table 1 tuple and DFA/FFI evidence plan agreed; DSSAD vs EDR NVM separation frozen | `SYS2-ODS-001`..`006`, `HWE-ODS-001`..`004`, `STP-ODS-001`..`012` approved; **Implements**: directives verified | **Status**: Approved |
| G3 SWE.1 / SWE.2 | G2 exit; ISO 23150/ADI, E2E/SecOC and clause-8 occurrence interface control documents frozen | `SWE1-ODS-001`..`006`, `ARCH-ODS-001`..`012`, `ITP-ODS-001`..`012` approved; FFI partition budget signed off | **Status**: Approved |
| G4 SWE.3 / SWE.4 | G3 exit; module contracts and C coding rules frozen | `MOD-ODS-001`..`012`, `UTP-ODS-001`..`008`, [design.md](./design.md) approved; static analysis clean | **Status**: Approved |
| G5 Integration and verification | All modules integrated on target/HIL with sealed-NVM and DoIP benches | All STP/ITP/UTP/ATP pass; open calibration gaps recorded with owners; [traceability-matrix.md](./traceability-matrix.md) and [level-chain.md](./level-chain.md) bidirectional PASS | **Status**: Approved |

**Implements**: `DOM-ODS-001`, `SYS-ODS-001`, `SYS2-ODS-001`, `HWE-ODS-001`, `SWE1-ODS-001`, `ARCH-ODS-001`, `MOD-ODS-001` are each paired with `ATP-ODS-*`, `STP-ODS-*`, `ITP-ODS-*` and `UTP-ODS-*` in Section 3.

**Directive guard:** every implementation task in [tasks.md](./tasks.md) carries an `Implements:` directive naming a `MOD-*`, `ARCH-*`, `SYS-*` or `DOM-*` artefact from the preceding level plus a `traces-to` comment; no task may skip a level.

---

## Reality Cross-Check

- **Production versus forward-looking:** production L2+ domain controllers are typically ASIL-D fail-silent without redundancy *(assumption)*; ODD supervision and unknown-unsafe conservatism apply to L2+ request cancellation, whereas fail-operational MRM is conditional on OEM HARA, DFA and UN R157 type approval and is not a production certification claim.
- **Wave B provisional IDs:** `ECU-AD-ODD` and `ECU-AD-DSSAD` are proposed P0 additions (rank 7 and rank 6), not rows in the frozen 153-ID census and not discrete metal boxes. `SAFETY-ISLAND` is the canonical host token; `ECU-AD-SAFETY-ISLAND` is a role alias only.
- **ASIL decomposition:** ISO 26262-9:2018 Table 1 permits `ASIL D -> ASIL B(D) + ASIL B(D)`, `ASIL C(D) + ASIL A(D)` or `ASIL D(D) + QM(D)`, but clause 5.4.3 requires DFA evidence of technical independence and 5.4.5 keeps random-hardware-failure evaluation at the initial ASIL-D. Homogenous redundancy alone does not justify ASIL reduction; shared `SAFETY-ISLAND` power, clock and NVM across `ECU-AD-DSSAD`, `ECU-SY-EDR` and `ECU-SY-SAFE` are a deliberate dependent-failure domain.
- **DSSAD vs EDR lifecycle:** DSSAD finite storage is overwritten FIFO once full (UN R157 Rev.1 §8.4.2, corpus-recorded); crash EDR deployment-event memory is locked against overwriting (49 CFR 563.9(a)). Neither has an actuator output path.
- **SOTIF unknown-unsafe:** ISO 21448:2022 cannot be closed by ASIL assignment alone; unknown-unsafe scenarios require conservative ODD restriction plus ISO 34505:2025 scenario acceptance and field monitoring. Exact ODD attributes, trigger catalogue, debounce and confidence thresholds remain open calibration gaps.
- **UDS and E2E:** ISO 14229-1:2026 distinguishes `0x27` SecurityAccess from `0x29` Authentication; AUTOSAR E2E is detection-only for periodic/semi-periodic data, so every event-based ODD/SOTIF topic requires a named consumer-owned timeout reaction. Capture-skew `<1 ms` and holdover `100 ms` are *(assumption)* pending measurement.
- **Retrieval note:** two `websearch` queries were issued and failed with anonymous-keyless access unavailability (HTTP 429 class); the mandated `ctx_index` fallback retrieved ISO 21448:2022 and ISO 26262-9:2018 sample PDFs, AUTOSAR CP R24-11 Dcm and eCFR 563.5/563.9. UNECE PDF endpoints returned HTTP 403, so UN R157 Rev.1 clause-8 numeric calibration remains open.

## References

1. ISO 21448:2022 (SOTIF), ISO 34503:2023 (ODD taxonomy), ISO 34505:2025 (scenario evaluation) — `https://www.iso.org/standard/77490.html` · `https://www.iso.org/standard/78952.html` · `https://www.iso.org/standard/78954.html` — accessed 2026-12-26.
2. ISO 26262-9:2018 Clause 5 / Table 1 / Clause 7 — `https://www.iso.org/standard/68391.html` — accessed 2026-12-26.
3. UNECE UN Regulation No. 157 Rev.1 (01 series, clause 8 DSSAD, §§5.4–5.5) — `https://unece.org/sites/default/files/2025-06/R157r1e.pdf` — accessed 2026-12-26; UN R152 Supp 6 draft — `https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf` — accessed 2026-12-26.
4. 49 CFR 563.5–563.9 and UN R160 01 series — `https://www.ecfr.gov/current/title-49/section-563.5` · `https://www.ecfr.gov/current/title-49/section-563.9` · `https://unece.org/transport/documents/2023/01/standards/un-regulation-no160-revision-1-event-data-recorder-edr-01` — accessed 2026-12-26.
5. ISO 23150-1/-2/-20:2026, AUTOSAR AP R24-11 Sensor Interfaces and FO R24-11 E2E / TSN — `https://www.iso.org/standard/87976.html` · `https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf` · `https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf` — accessed 2026-12-26.
6. ISO 14229-1:2026, AUTOSAR CP R24-11 Dcm and ISO 13400-2:2025; ISO/SAE 21434:2021, UN R155 [2025/5], UN R156 01 series — `https://www.iso.org/standard/87962.html` · `https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf` · `https://www.iso.org/standard/70918.html` · `https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng` — accessed 2026-12-26.
7. [Wave B missing-ECU discovery §2–§3](../../audits/missing-ecu-discovery.md), [ECU-AD-ODD](../../ecus/ecu-ad-odd.md), [ECU-AD-DSSAD](../../ecus/ecu-ad-dssad.md), [ECU-SY-EDR](../../ecus/ecu-sy-edr.md), [ECU-SY-SAFE](../../ecus/ecu-sy-safe.md), [D3 web-evidence](../../web-evidence/03-adas-autonomous-driving.md) — accessed 2026-12-26.
