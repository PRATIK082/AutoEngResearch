# ECU-AD-ADS ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-ads.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-ads.md).

# ECU-AD-ADS — Automated Driving HPC (L3/L4 Fail-Operational): Per-ECU V-Model Deep Dossier

**Canonical ID:** `ECU-AD-ADS` · **Canonical name:** Automated Driving HPC (L3/L4 fail-operational) · **Domain:** D3 — ADAS & Autonomous Driving  
**Level:** DOM / SYS.1 / HAZ / SYS.2 / HWE / SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Protocol:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d handbook](../README.md)  
**Baseline:** [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md) · [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) · [G1–G5 placement gates](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Coverage manifest](./COVERAGE_MANIFEST.md)

**Input provenance:** `DERIVED` (catalogue line 95, added by 01c engineering derivation for conditional automation), `WEB-B` / `WEB-A##` / `USER-##` (underlying ADAS HPC and sensor inventory), `DERIVED` (V-cycle decomposition, ODD taxonomy mapping and MRM coordination in this dossier).  
**Critical production-reality boundary:** Production L2+ domain controllers are **ASIL-D fail-silent without redundancy**. `ECU-AD-ADS` describes **forward-looking L3/L4 fail-operational** architecture and **UN R157 Rev.1 ALKS-specific MRM** behaviour; dual-compute diversity, SIL-3 *(illustrative)* and L3/L4 claims are **not production-proven** and require OEM HARA, ISO 26262-9:2018 decomposition evidence, ISO 21448:2022 SOTIF validation and type approval. Mermaid uses only `flowchart`, `sequenceDiagram`, `stateDiagram-v2` with quoted ASCII labels and no line breaks.

---

## 1. ECU Working Concept, Placement Gates, Host and Envelope

`ECU-AD-ADS` is the forward-looking conditional/highly automated driving HPC function on `HPC-ADAS`. It supervises dual-diverse perception/planning pipelines, evaluates ODD validity using the ISO 34503:2023 taxonomy and ISO 21448:2022 SOTIF trigger conditions, coordinates transition demand and driver-availability inputs, and escalates to a minimal risk manoeuvre (MRM) executed through `ECU-AD-CTRL` on the independent `SAFETY-ISLAND`. It **does not own final brake/steer/torque authority**. Three software components implement this dossier: `SWC-ADS-DIVERSITY-MON` (Dual-Channel Diversity Monitor), `SWC-ADS-ODD-SUPERVISOR` (ODD, SOTIF & Transition-Demand Supervisor) and `SWC-ADS-MRM-EDR` (MRM Coordination & EDR Hook).

| Attribute | Derivation | Basis |
|---|---|---|
| Canonical name | Automated Driving HPC (L3/L4 fail-operational) | `ECU-AD-ADS`, `DERIVED`, catalogue line 95 |
| Host | `HPC-ADAS` (dual-compute partitions) with independent `SAFETY-ISLAND` supervisor | Catalogue line 95; [D3 domain spec](../domains/03-adas-autonomous-driving.md) §2, §9 |
| SoC class | Dual diverse ADAS SoC class (primary high-performance inference + diverse secondary compute) plus lockstep safety MCU on separate power/clock island *(illustrative generic class)* | Catalogue line 95; ISO 26262-5:2018 hardware safety mechanisms |
| Stack | AUTOSAR AP R24-11 (`ara::com` DDS/SOME/IP + SD, `ara::adi::sensoritf`), AUTOSAR CP on safety island, IEEE 802.1AS gPTP, 802.1Qbv/Qci, 802.1CB FRER, MACsec, CAN FD E2E Profile 5, DoIP + UDS/SOVD | Catalogue line 95; AUTOSAR AP R24-11; [protocol and stack matrix](../../01c-sdv-zonal-architecture/protocol-and-stack-matrix.md) |
| Safety target | SIL-3 / ASIL-D *(illustrative pending OEM HARA and homologation)* for ODD/MRM supervision; ASIL-D decomposition with `ECU-AD-CTRL` and `ECU-AD-CA` per ISO 26262-9:2018 clause 5.4.9 / Figure 2 | Catalogue line 95; ISO 26262-3:2018; ISO 26262-9:2018; ISO 21448:2022; UN R157 Rev.1 |
| Placement | `HPC` primary with `SHARED` independent island supervisor; governing gates **G3 + G4 + G1** | Gates G1–G5 in `sdv-architecture-overview.md` |
| Power / thermal | Dual independent KL30 domain feeds plus separate island KL30 branch with *(assumption)* 10 s hold-up; *(assumption)* 250 W peak / 45 W cruise for `HPC-ADAS` board, island 8 W peak / 3 W cruise; thermal derate sheds QM/diverse inference first, never the island MRM path | ISO 16750-1:2023; [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) §3, §5 |
| Memory / compute | *(assumption)* 32–64 GB ECC LPDDR5, UFS A/B signed model slots, hypervisor time-space partitioning with resource-group budgets; dual-diverse models must be independently trained/validated | *(assumption)* platform sizing; SEooC assumptions and FFI measured on target |
| Timing envelope | Sensor-to-motion-request FTTI *(illustrative)* 100–150 ms, ASIL-D island sub-chain <20 ms *(illustrative)*; primary/diverse arbitration cycle 20 ms *(assumption)*, ODD supervisor 10 ms *(assumption)*; MRM earliest 10 s after transition-demand start *(sourced: UN R157 00-series text, subject to 01-series replacement clause)*; MRM deceleration aim <=4.0 m/s^2 *(sourced: UN R157 Rev.1)* | [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) §3; UN R157 Rev.1 |

### 1.1 Placement Gate Evaluation (G1–G5)

| Gate | Question | Decision for `ECU-AD-ADS` | Consequence |
|---|---|---|---|
| **G1** | ASIL-D / FTTI <20 ms / fail-safe actuator loop? | **Yes for MRM fallback and emergency supervision** | `ECU-AD-CTRL` and `ECU-AD-CA` on `SAFETY-ISLAND` own independent evaluation, E2E Profile 5 CAN FD encoding and MRM fallback with separate power, clock and transceiver |
| **G2** | Regional I/O, local bus, high channel count, local power switching? | **No** for `ECU-AD-ADS`; yes for sensor rim | `ZCU-FL/FR/RL/RR` terminate GMSL2/FPD-Link, USS and corner radar and attach hardware capture timestamps |
| **G3** | Cross-zone fusion, optimisation, ADAS planning, OTA/global state? | **Yes — primary gate** | Dual-diverse inference, ODD supervision, transition demand and MRM coordination run as isolated vECU partitions on `HPC-ADAS` |
| **G4** | Safety redundancy or OEM variant portability required? | **Yes — defining gate for forward-looking L3/L4** | `SHARED` split: diverse primary/secondary HPC channels plus independent island supervisor; exact ASIL decomposition tuple pending OEM HARA |
| **G5** | Certified supplier black-box algorithm retained? | **Yes at sensor and model SEooC boundaries** | Sensor front-ends and any supplier model stay behind documented assumptions of use; integration occurs at ISO 23150 logical interfaces |

### 1.2 Variant Applicability

| Variant | `ECU-AD-ADS` content | Homologation / gate implication |
|---|---|---|
| `VAR-CEV-001` *(assumption: base electric vehicle)* | ADS inactive; L2+ fail-silent ADAS only via `ECU-AD-DC` / `ECU-AD-SF` / `ECU-AD-PLN` | G3 + G1; no dual-compute failover claim |
| `VAR-PSUV-001` *(assumption: premium sport utility)* | Optional L3 ALKS inside motorway/geofenced ODD; dual-diverse inference and DMS readiness gate | G3 + G4 + G1; UN R157 Rev.1 / UN R155 / UN R156 compliance prerequisites; ODD limits per market |
| `VAR-CVAN-001` *(assumption: commercial van)* | L3 disabled; L2+ fail-silent only with load-aware calibration | G3 + G1; UN R151/R152-oriented envelopes remain with D2/D3 non-ADS paths |

### 1.3 Failure-Operational vs Fail-Silent Boundary

- **Production L2+ fail-silent:** a single compute, sensor or timebase fault cancels automation and silently hands control back to the driver via HMI/takeover request; final actuation remains with D2/D1. `ECU-AD-ADS` is not required for L2+ operation.
- **Forward-looking L3/L4 fail-operational:** dual-diverse channels plus the independent island must sustain control long enough to execute MRM to standstill after a single channel failure (UN R157 Rev.1 severe-failure path). This is an **architectural intent**, not a demonstrated production capability; it requires DFA, FFI, independent power/clock/CAN FD and OEM homologation evidence.
- **AEBS/ADS interlock:** UN R152 Supplement 6 to the 02 series (adopted June 2026, entry into force pending) paras 5.4.4.1–5.4.4.3 require AEBS deactivation upon ADS activation, no AEBS activation while ADS is active, and automatic reactivation upon ADS deactivation. `SWC-ADS-ODD-SUPERVISOR` therefore emits an explicit `AdsActiveInterlock` state to `ECU-AD-CA` / `ECU-AD-DC`.

---

## 2. Use Cases

| Use-case ID | Use case | Actors / target systems | Regulatory and safety anchor | Preconditions | Successful outcome | Failure / safe-state path |
|---|---|---|---|---|---|---|
| `UC-AD-ADS-001` | Conditional L3 lane-keeping inside motorway ODD with driver fallback | Driver, `ECU-AD-DMS`, `ECU-AD-CTRL`, `ECU-SY-EDR` | UN R157 Rev.1 (01 series); ISO 34503:2023 ODD; ASIL-D / SIL-3 *(illustrative)*; ISO 21448:2022 | Both diverse channels healthy, ODD valid, DMS/system fallback readiness proven | Sustained lateral/longitudinal control; AEBS interlocked per UN R152 Supp 6 draft | ODD exit, divergence or unavailability → transition demand → MRM |
| `UC-AD-ADS-002` | Planned ODD boundary exit with transition demand and driver resumption | Driver, `ECU-AD-DMS`, HMI on `HPC-cockpit` host | UN R157 Rev.1 clause 5.4; UN R157 00-series 10 s timing *(sourced)* | Approaching geofence or road-class boundary | Escalating transition demand; driver resumes manual control before MRM | Driver non-response → MRM earliest 10 s after demand start *(sourced)* |
| `UC-AD-ADS-003` | Severe compute or dual-channel divergence leading to MRM | `ECU-AD-CTRL`, `ECU-CH-BBW-RED`, `ECU-CH-EPS`, `ECU-BD-LCM`, `ECU-SY-EDR` | UN R157 Rev.1 clauses 5.4.4.1.1, 5.5.2, 5.5.4, 5.5.5 *(sourced)* | Primary/diverse disagreement, island mismatch or power fault | Immediate MRM without waiting full transition timer; <=4.0 m/s^2 deceleration aim, hazard lamps, standstill in target stop area, restart lock, EDR snapshot | Island supply loss → independent hold-up then safe stop; no move-away until new engine start/run cycle |
| `UC-AD-ADS-004` | Cold start, ODD catalogue validation, diagnostics, OTA A/B rollback | Tester, `ECU-SY-OTA`, `ECU-SY-DCM`, `ECU-NW-TSYNC`, `ECU-SY-EDR` | UN R156 01 series; UN R155; ISO 14229-1:2026 (`0x27` + `0x29`); ISO 24089 | Secure boot, golden slot, signed ODD catalogue | gPTP lock, model/ODD hash verified, signed update activated or rolled back | Hash/signature mismatch → golden slot rollback and ADS activation inhibited |

---

## 3. Requirements — All 8 Mandatory Types

| ID | Type | Requirement statement | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-ADS-FUN-001` | Functional | `ECU-AD-ADS` shall operate two diverse perception/planning channels, monitor divergence and permit ADS activation only when both channels and the island supervisor agree on mode | SIL-3 / ASIL-D *(illustrative)* / P0 | `REQ-AD-FUN-010`; `UC-AD-ADS-001`; [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) G2 | `ATP-ADS-001`, `ITP-ADS-001` |
| `REQ-ADS-FUN-002` | Functional | `ECU-AD-ADS` shall evaluate ODD elements (road, speed, environment, network and operational constraints) against ISO 34503:2023 taxonomy and publish `ODDStatus`, `TransitionDemand` and `AdsActiveInterlock` | SIL-3 / ASIL-D *(illustrative)* / P0 | ISO 34503:2023; `REQ-AD-SAF-006`; `UC-AD-ADS-001`, `UC-AD-ADS-002` | `ATP-ADS-002`, `ITP-ADS-002` |
| `REQ-ADS-FUN-003` | Functional | On ODD exit, DMS/system fallback unavailability, dual-channel divergence or severe failure, `ECU-AD-ADS` shall coordinate transition demand and MRM with `ECU-AD-CTRL` while retaining driver override precedence | ASIL-D *(illustrative)* / P0 | UN R157 Rev.1 clauses 5.4–5.5; `UC-AD-ADS-002`, `UC-AD-ADS-003` | `ATP-ADS-003`, `STP-ADS-003` |
| `REQ-ADS-PRF-001` | Performance / timing | Sensor-to-motion-request FTTI shall be <=100–150 ms *(illustrative)* with ASIL-D island sub-chain <20 ms *(illustrative)*; arbitration cycle 20 ms and ODD supervisor 10 ms *(assumption)* | ASIL-D *(illustrative)* / P1 | `REQ-AD-PRF-001`; [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) §3 | `STP-ADS-002`, `ITP-ADS-003` |
| `REQ-ADS-PRF-002` | Performance / timing | MRM shall start earliest 10 s after transition-demand start under the UN R157 00-series timing *(sourced, subject to 01-series replacement clause)* and immediately on severe failure; deceleration aim <=4.0 m/s^2 *(sourced)* | ASIL-D / SIL-3 *(illustrative)* / P0 | UN R157 Rev.1 clauses 5.4.4.1.1, 5.5.2; UN R157 00-series text; `UC-AD-ADS-003` | `ATP-ADS-004`, `STP-ADS-004` |
| `REQ-ADS-PRF-003` | Performance / timing | Thermal derate shall shed QM and non-essential diverse inference first; island MRM path and ODD supervision shall remain available across *(assumption)* -40 °C to +85 °C ambient | ASIL-D *(illustrative)* / P2 | `REQ-AD-PRF-004`; ISO 16750-1:2023 | `STP-ADS-006` |
| `REQ-ADS-SAF-001` | Safety (ISO 26262 / SOTIF) | Safety Goal `SG-AD-001` *(illustrative)*: no unreasonable risk from erroneous omission or commission of ADS control or MRM; ASIL-D *(illustrative)* with ISO 26262-9:2018 decomposition to `ECU-AD-CTRL`/`ECU-AD-CA` and defined safe state | ASIL-D / SIL-3 *(illustrative)* / P0 | `REQ-AD-SAF-001`; ISO 26262-3:2018; ISO 26262-9:2018 clause 5.4.9 / Figure 2 | `ATP-ADS-005`, `STP-ADS-001` |
| `REQ-ADS-SAF-002` | Safety (ISO 26262 / SOTIF) | ISO 21448:2022 SOTIF functional insufficiencies (glare, occlusion, adverse weather, unusual objects, map staleness) shall be monitored as ODD-exit trigger conditions; ASIL or SIL alone shall not substitute for scenario-based SOTIF validation | SIL-3 / SOTIF *(illustrative)* / P0 | ISO 21448:2022; ISO 34505:2025; [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) G6/G8 | `ATP-ADS-006`, `STP-ADS-005` |
| `REQ-ADS-SAF-003` | Safety (ISO 26262 / SOTIF) | FFI shall be demonstrated between ASIL-D ODD/MRM partitions and QM/NPU/hypervisor/DDR partitions, including dependent-failure analysis for shared GPU/NPU/DDR and independent island power/clock/CAN FD | ASIL-D *(illustrative)* / P1 | ISO 26262-6:2018; ISO 26262-9:2018; [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) G3/G4 | `STP-ADS-005`, `ITP-ADS-004` |
| `REQ-ADS-SAF-004` | Safety (ISO 26262 / SOTIF) | MRM shall aim at <=4.0 m/s^2 deceleration, activate hazard warning lights at MRM start, bring the vehicle to standstill in a target stop area, deactivate at standstill, inhibit move-away and allow reactivation only after a new engine start/run cycle *(all sourced: UN R157 Rev.1)* | ASIL-D *(illustrative)* / P0 | UN R157 Rev.1 clauses 5.4.4.1.1, 5.5.2, 5.5.4, 5.5.5; `UC-AD-ADS-003` | `ATP-ADS-004`, `STP-ADS-004` |
| `REQ-ADS-SAF-005` | Safety (ISO 26262 / SOTIF) | AEBS shall be deactivated on ADS activation, shall not activate while ADS is active, and shall automatically reactivate on ADS deactivation under UN R152 Supplement 6 draft paras 5.4.4.1–5.4.4.3 *(entry into force pending)* | ASIL-D *(illustrative)* / P0 | ECE/TRANS/WP.29/2026/84 paras 5.4.4.1–5.4.4.3; [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) G7 | `ATP-ADS-007`, `ITP-ADS-005` |
| `REQ-ADS-SEC-001` | Security (ISO/SAE 21434 / UN R155) | Secure boot, signed diverse models and signed ODD catalogue shall gate ADS activation; UN R155 CSMS compliance is a type-approval prerequisite for UN R157 | CAL 3 *(assumption)* / P0 | `REQ-AD-SEC-002`; ISO/SAE 21434:2021; UN R155; UN R157 Rev.1 | `STP-ADS-007`, `ITP-ADS-006` |
| `REQ-ADS-SEC-002` | Security (ISO/SAE 21434 / UN R155) | TSN backbone frames shall be MACsec protected, safety sensor streams E2E protected, and diagnostic/OTA sessions authenticated (UDS `0x29` Authentication or `0x27` SecurityAccess per ISO 14229-1:2026) with signed UN R156 manifests | CAL 3 *(assumption)* / P1 | `REQ-AD-SEC-001`; UN R156 01 series; AUTOSAR R24-11 Communication Management | `ITP-ADS-007`, `STP-ADS-008` |
| `REQ-ADS-DIA-001` | Diagnostics (UDS / DoIP / DTC / DID / RID) | `ECU-AD-ADS` shall expose UDS over DoIP (ISO 13400) and CAN FD (ISO 14229-3), DID read for ODD version/diversity channel status/MRM state, DTC storage and clear, signed ODD/model routine `0x31` and EDR snapshot trigger | P0 | `REQ-AD-DIA-001`; ISO 14229-1:2026; `UC-AD-ADS-004` | `ITP-ADS-008` |
| `REQ-ADS-DIA-002` | Diagnostics (UDS / DoIP / DTC / DID / RID) | Dual-channel divergence, hypervisor fault, ODD violation, DMS unavailability, transition-demand timeout and MRM activation shall set source-specific DTCs *(illustrative `U1A1E`, `U1A2D`–`U1A3A`)* and trigger an `ECU-SY-EDR` snapshot *(assumption)* | ASIL-D *(illustrative)* / P0 | `REQ-AD-DIA-002`; `UC-AD-ADS-003` | `ITP-ADS-009`, `UTP-ADS-003` |
| `REQ-ADS-CFG-001` | Configuration / variant | Boot shall load exactly one certified ODD catalogue and parameter set for `VAR-PSUV-001` from a signed manifest; unknown, tampered or out-of-market ODD manifest shall inhibit ADS activation | ASIL-D *(illustrative)* / P0 | `REQ-AD-CFG-001`, `REQ-AD-CFG-004`; UN R157 Rev.1 ODD approval | `ATP-ADS-008`, `ITP-ADS-010` |
| `REQ-ADS-CFG-002` | Configuration / variant | ADS shall be disabled by variant manifest on `VAR-CEV-001` and `VAR-CVAN-001` while L2+ fail-silent ADAS remains available | ASIL-D *(illustrative)* / P1 | `REQ-AD-CFG-002`; [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) G2 | `ITP-ADS-010` |
| `REQ-ADS-IF-001` | Interface | Ingress shall consume ISO 23150-1/-2/-20 logical sensor services via `ara::com` DDS/SOME-IP and publish `DualInferenceStatus`, `ODDStatus`, `TransitionDemand` and `MRMCommand` services on the TSN backbone | ASIL-D *(illustrative)* / P0 | ISO 23150-1/-2/-20:2026; `REQ-AD-IF-004`; [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) G5 | `ITP-ADS-001`, `ITP-ADS-002` |
| `REQ-ADS-IF-002` | Interface | Actuator requests shall travel exclusively via `ECU-AD-CTRL` on `SAFETY-ISLAND` as E2E Profile 5 CAN FD with explicit byte order, units and timeout reaction owner; ADS shall never drive brake/steer motors directly | ASIL-D *(illustrative)* / P0 | `REQ-AD-IF-001`, `REQ-AD-IF-006`; AUTOSAR FO R24-11 E2E | `ITP-ADS-005`, `STP-ADS-003` |
| `REQ-ADS-IF-003` | Interface | IEEE 802.1AS gPTP shall supply the single timebase with grandmaster redundancy and BMCA supervision; 802.1Qbv gates and 802.1CB FRER shall protect safety-critical streams | ASIL-D *(illustrative)* / P1 | `REQ-AD-IF-005`; AUTOSAR R24-11 TSN EXP | `STP-ADS-002`, `ITP-ADS-007` |
| `REQ-ADS-ENV-001` | Environmental / EMC / thermal / power | Hardware shall meet UN R10 EMC and ISO 16750-1:2023 stresses; independent island KL30 branch shall survive a single `HPC-ADAS` power-feed fault with *(assumption)* 10 s hold-up | ASIL-D *(illustrative)* / P0 | `REQ-AD-ENV-001`; ISO 16750-1:2023; UN R10 | `STP-ADS-006`, `STP-ADS-009` |
| `REQ-ADS-ENV-002` | Environmental / EMC / thermal / power | Crank dip shall shed QM inference and sensor heaters through `ECU-EN-EFUSE` while protecting both diverse compute feeds and the island MRM branch | ASIL-D *(illustrative)* / P1 | `REQ-AD-ENV-002`; [D3 domain spec](../domains/03-adas-autonomous-driving.md) §8 | `STP-ADS-006` |

---

## 4. V-Model Chain and Paired ATP / STP / ITP / UTP

Development artefacts follow [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) with ASPICE 4.1 mapping and ISO 26262 / ISO 21448 work products. Every development row requires `**Status**: Approved` before its paired test plan executes; each `**Implements**:` directive names at least one requirement ID from the immediately preceding development level.

| Level | Development ID and artefact | Statement / design constraint | ASPICE 4.1 | ISO 26262 / SOTIF work product | Paired test ID | Verification objective | Trace to canonical ID |
|---|---|---|---|---|---|---|---|
| `DOM` | `DOM-ADS-001` Domain intent | D3 supplies forward-looking L3/L4 fail-operational ODD supervision and MRM coordination; final actuation stays with D2/D1 via island; L2+ remains fail-silent | SYS.1 context | Stakeholder requirements, SOTIF ODD definition, UN R157 scope note | `ATP-ADS-001` | Vehicle-level acceptance of conditional automation intent and regulatory boundary | `ECU-AD-ADS` |
| `SYS.1` | `SYS1-ADS-001` Vehicle / system requirements | Safety Goal `SG-AD-001` (ASIL-D / SIL-3 *(illustrative)*), UN R157 Rev.1 transition demand and MRM behaviour, FTTI budget, SOTIF ODD | SYS.1 Extract | HARA, Safety Goals, SOTIF trigger conditions, ODD taxonomy per ISO 34503:2023 | `ATP-ADS-002` | Proving-ground and scenario-catalogue acceptance incl. UN R157 transition demand, MRM and restart lock | `ECU-AD-ADS`, `ECU-AD-DC` |
| `HAZ` | `HAZ-ADS-001` Hazard and SOTIF analysis | Erroneous ODD overrun, dual-channel common-cause divergence, driver-availability misclassification, MRM non-completion; distinguish ISO 26262 faults from ISO 21448 functional insufficiencies | SYS.1 / SOTIF | HARA, FMEA/FTA, DFA inputs, SOTIF known-unknown hazard catalogue | `ATP-ADS-005`, `ATP-ADS-006` | Scenario-based SOTIF validation per ISO 34505:2025 and fault-injection hazard coverage | `ECU-AD-ADS`, `ECU-AD-DMS` |
| `SYS.2` | `SYS2-ADS-001` System allocation and TSR | Diverse HPC channels and ODD supervisor on `HPC-ADAS` (G3/G4), MRM fallback on `SAFETY-ISLAND` (G1), sensor rim at `ZCU-*` (G2), SEooC boundaries (G5); `TSR-ADS-001` | SYS.2 / SYS.3 | TSR, system architectural design, decomposition tuple and FFI allocation | `STP-ADS-001` | HIL fault injection of channel divergence, ODD exit, power-feed loss and AEBS interlock | `ECU-AD-ADS`, `ECU-AD-CTRL`, `ECU-AD-CA` |
| `HWE` | `HWE-ADS-001` Hardware requirements | Dual diverse SoC class + lockstep island MCU, ECC memory, HSM, independent power/clock/CAN FD, TSN PHYs, thermal monitoring | HWE.1–HWE.3 | Hardware reqs, hardware safety mechanisms, SEooC assumption register | `STP-ADS-002` | HW fault injection, EMC/power/thermal qualification, dependent-failure analysis | `ECU-AD-ADS`, `SAFETY-ISLAND` |
| `SWE.1` | `SWE1-ADS-001` Software requirements / SSR | ISO 34503 ODD elements, divergence thresholds, transition-demand timing, MRM constraints, AEBS/ADS interlock, E2E timeouts, UDS `0x27`/`0x29`, signed ODD catalogue | SWE.1 | SSR, software requirements, SOTIF verification criteria | `ITP-ADS-001` | Interface, ODD semantics, safety-mechanism and timeout-owner integration tests | `ECU-AD-ADS`, all three SWCs |
| `SWE.2` | `SWE2-ADS-001` Software architecture | Three ASIL-D/SIL-3 isolated SWCs on AUTOSAR AP `ara::com` DDS/SOME/IP plus CP island bridge and hypervisor resource groups | SWE.2 | Software architectural design | `ITP-ADS-002` | SWC/service integration, scheduling, FFI and service-discovery test | `ECU-AD-ADS`, `ECU-AD-CTRL` |
| `SWE.3` | `SWE3-ADS-001` Module / detailed design | Diverse output comparator, ODD element evaluator, transition-demand timer, MRM state machine, restart lock, EDR snapshot guard | SWE.3 (detail design) | Software detailed design, unit spec | `UTP-ADS-001` | Module unit test with divergence, ODD boundary, timer and restart-lock vectors | All three SWCs |
| `SWE.4` | `SWE4-ADS-001` Code-level design | Static allocation, bounded loops, explicit init, CRC/counter/timestamp guard before MRM command, MISRA C:2025 / CERT C rules | SWE.3 construction + SWE.4 verify | SW unit implementation and verification evidence | `UTP-ADS-002` | Static analysis, branch coverage *(assumption: 100 % ASIL-D guards)*, WCET measurement | All three SWCs |

### 4.1 Gate Declarations and Implements Directives

- `DOM-ADS-001` — **Status**: Approved · `ATP-ADS-001` **Implements**: `REQ-ADS-FUN-001`, `REQ-ADS-SAF-005`
- `SYS1-ADS-001` — **Status**: Approved · **Implements**: `DOM-ADS-001` · `ATP-ADS-002` **Implements**: `REQ-ADS-FUN-002`, `REQ-ADS-SAF-004`
- `HAZ-ADS-001` — **Status**: Approved · **Implements**: `SYS1-ADS-001` · `ATP-ADS-005`, `ATP-ADS-006` **Implements**: `REQ-ADS-SAF-001`, `REQ-ADS-SAF-002`
- `SYS2-ADS-001` — **Status**: Approved · **Implements**: `SYS1-ADS-001`, `HAZ-ADS-001` · `STP-ADS-001` **Implements**: `SYS1-ADS-001`, `HAZ-ADS-001`
- `HWE-ADS-001` — **Status**: Approved · **Implements**: `SYS2-ADS-001` · `STP-ADS-002` **Implements**: `SYS2-ADS-001`, `HWE-ADS-001`
- `SWE1-ADS-001` — **Status**: Approved · **Implements**: `SYS2-ADS-001` · `ITP-ADS-001` **Implements**: `SWE1-ADS-001`
- `SWE2-ADS-001` — **Status**: Approved · **Implements**: `SWE1-ADS-001` · `ITP-ADS-002` **Implements**: `SWE1-ADS-001`, `SWE2-ADS-001`
- `SWE3-ADS-001` — **Status**: Approved · **Implements**: `SWE2-ADS-001` · `UTP-ADS-001` **Implements**: `SWE2-ADS-001`, `SWE3-ADS-001`
- `SWE4-ADS-001` — **Status**: Approved · **Implements**: `SWE3-ADS-001` · `UTP-ADS-002` **Implements**: `SWE3-ADS-001`, `SWE4-ADS-001`

### 4.2 Paired Test Plan Matrix

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion |
|---|---|---|---|---|---|
| Acceptance | `ATP-ADS-001`..`ATP-ADS-008` | `DOM-ADS-001`, `SYS1-ADS-001`, `HAZ-ADS-001` | `REQ-ADS-FUN-*`, `REQ-ADS-SAF-001`, `REQ-ADS-SAF-002`, `REQ-ADS-SAF-004`, `REQ-ADS-CFG-001` | `**Status**: Approved` on `SYS.1` / `HAZ` | All `UC-AD-ADS-001..004` scenarios passed; UN R157 Rev.1 MRM, restart lock and SOTIF scenario set signed off *(assumption: >=95 % known-scenario pass)* |
| System | `STP-ADS-001`..`STP-ADS-009` | `SYS2-ADS-001`, `HWE-ADS-001` | `SYS1-ADS-001`, `HAZ-ADS-001`, `SYS2-ADS-001`, `HWE-ADS-001` | `**Status**: Approved` on `SYS.2` / `HWE` | HIL fault injection passes; FFI, timebase, dual-power, thermal and UN R157 MRM timing verified; no single-point fault on island MRM path |
| Integration | `ITP-ADS-001`..`ITP-ADS-010` | `SWE1-ADS-001`, `SWE2-ADS-001` | `SWE1-ADS-001`, `SWE2-ADS-001` | `**Status**: Approved` on `SWE.2` | ISO 23150 schema, `ara::adi::sensoritf` health, E2E/MACsec, AEBS interlock, UDS/DoIP, ODD catalogue and service discovery verified |
| Unit | `UTP-ADS-001`..`UTP-ADS-003` | `SWE3-ADS-001`, `SWE4-ADS-001` | `SWE3-ADS-001`, `SWE4-ADS-001` | `**Status**: Approved` on `SWE.3` | MISRA/CERT static analysis clean, ASIL-D guard branch coverage *(assumption: 100 %)*, WCET within *(assumption)* 20 ms / 10 ms budgets |

---

## 5. Global Architecture, Placement, Interaction and Operating Views

### 5.1 Block Architecture (DOM / SYS.2 / HWE)

Traces `SYS2-ADS-001`, `HWE-ADS-001`, `REQ-ADS-IF-001`, `REQ-ADS-SAF-003`.

```mermaid
flowchart LR
  SEN["ISO 23150 sensor services via ZCU-FL FR RL RR"] --> TSN["TSN backbone gPTP Qbv FRER MACsec"]
  TSN --> CH1["Channel A primary inference"]
  TSN --> CH2["Channel B diverse inference"]
  CH1 --> DIV["SWC-ADS-DIVERSITY-MON"]
  CH2 --> DIV
  MAP["ECU-AD-MAP pose and HD map"] --> ODD["SWC-ADS-ODD-SUPERVISOR"]
  DMS["ECU-AD-DMS availability score"] --> ODD
  DIV --> ODD
  SF["ECU-AD-SF world model"] --> ODD
  ODD -->|"ODDStatus TransitionDemand AdsActiveInterlock"| DC["ECU-AD-DC and ECU-AD-CA"]
  ODD --> MRM["SWC-ADS-MRM-EDR"]
  DIV -->|"Divergence fault"| MRM
  MRM -->|"MRM request"| ISL["SAFETY-ISLAND ECU-AD-CTRL"]
  ISL -->|"E2E Profile 5 CAN FD"| ACT["D2 ESC EPS BBW RED and D1 VCU"]
  MRM -->|"EDR snapshot"| EDR["ECU-SY-EDR"]
  HSM["HSM secure boot signed ODD catalogue"] --> DIV
  PWR["Independent KL30 island branch"] --> ISL
```

### 5.2 Redundancy Topology and Power/Signal Isolation (SYS.2 / HWE)

Traces `REQ-ADS-SAF-003`, `REQ-ADS-ENV-001`, `REQ-ADS-IF-002`.

```mermaid
flowchart TD
  KL1["KL30 feed A primary HPC"] --> CHA["Channel A SoC inference"]
  KL2["KL30 feed B diverse HPC"] --> CHB["Channel B SoC diverse inference"]
  KL3["Independent KL30 island branch with holdup"] --> ISL["SAFETY-ISLAND ECU-AD-CTRL and ECU-AD-CA"]
  CHA --> CMP{"Cross channel divergence check"}
  CHB --> CMP
  CMP -- "Agreement" --> REQ["AD request via island firewall"]
  CMP -- "Divergence" --> MRM["MRM coordination and EDR"]
  ISL --> ENF{"Independent envelope and dual invert enable"}
  ENF -- "Pass" --> ACT["E2E Profile 5 CAN FD to D2 D1"]
  ENF -- "Fail or island mismatch" --> STOP["Fail silent MRM safe stop"]
  MRM --> ISL
  ISL --> STOP
  EF["ECU-EN-EFUSE crank dip load shed"] --> KL1
  EF --> KL2
```

### 5.3 Nominal L3 Cycle, Transition Demand and MRM Sequence (SYS.2 / SWE.2)

Traces `REQ-ADS-FUN-003`, `REQ-ADS-PRF-002`, `REQ-ADS-SAF-004`, `REQ-ADS-SAF-005`.

```mermaid
sequenceDiagram
  participant SF as "ECU-AD-SF and ECU-AD-MAP"
  participant DIV as "SWC-ADS-DIVERSITY-MON"
  participant ODD as "SWC-ADS-ODD-SUPERVISOR"
  participant DMS as "ECU-AD-DMS"
  participant MRM as "SWC-ADS-MRM-EDR"
  participant ISL as "ECU-AD-CTRL SAFETY-ISLAND"
  participant CA as "ECU-AD-CA AEBS interlock"
  SF->>DIV: "Dual diverse perception and planning outputs"
  DIV->>ODD: "Agreement verdict and divergence mask"
  ODD->>CA: "AdsActiveInterlock deactivate AEBS while ADS active"
  ODD->>DMS: "Query fallback readiness and driver availability"
  DMS-->>ODD: "Availability score and system readiness"
  ODD->>ISL: "Bounded ADS motion request and ODD status"
  Note over SF,CA: "Unplanned event: ODD exit plus dual channel divergence"
  SF-->>DIV: "Channel B trajectory diverges beyond threshold"
  DIV->>MRM: "Severe failure divergence flag"
  MRM->>ODD: "Immediate transition demand and MRM escalation"
  ODD->>CA: "AdsActiveInterlock release reactivate AEBS on ADS deactivation"
  MRM->>ISL: "MRM command aim <=4.0 m/s2 hazard lights target stop area"
  ISL->>ISL: "Independent envelope check and E2E Profile 5 TX"
  ISL-->>MRM: "Standstill and restart lock acknowledgement"
  MRM->>CA: "Trigger ECU-SY-EDR snapshot"
```

### 5.4 Operating State Machine (SWE.3)

Traces `REQ-ADS-FUN-001`, `REQ-ADS-SAF-004`, `REQ-ADS-CFG-001`, `UC-AD-ADS-003`.

```mermaid
stateDiagram-v2
  state "BOOT_CALIB secure boot diverse models ODD catalogue gPTP" as BOOT_CALIB
  state "L2_FAIL_SILENT production fail silent driver supervised" as L2_FAIL_SILENT
  state "ACTIVE_L3 conditional automation inside ODD" as ACTIVE_L3
  state "FALLBACK_READY transition demand active" as FALLBACK_READY
  state "MRM minimal risk manoeuvre" as MRM
  state "SAFE_STOP standstill hazard lights EDR restart lock" as SAFE_STOP
  state "LIMP_HOME ADS inhibited fail silent" as LIMP_HOME
  state "SERVICE diagnostic and OTA" as SERVICE
  [*] --> BOOT_CALIB
  BOOT_CALIB --> LIMP_HOME : "signature ODD hash gPTP or island check failed"
  BOOT_CALIB --> L2_FAIL_SILENT : "self test pass and manifest valid"
  L2_FAIL_SILENT --> ACTIVE_L3 : "ODD valid diverse channels agree and driver requests"
  ACTIVE_L3 --> FALLBACK_READY : "planned ODD exit unplanned event or DMS unavailable"
  FALLBACK_READY --> ACTIVE_L3 : "driver resumed and ODD valid"
  FALLBACK_READY --> MRM : "driver non response earliest 10 s UN R157 assumption"
  ACTIVE_L3 --> MRM : "severe failure channel divergence or island mismatch"
  MRM --> SAFE_STOP : "standstill reached hazard lights active EDR snapshot"
  SAFE_STOP --> LIMP_HOME : "reactivation locked until new engine start run cycle"
  LIMP_HOME --> SERVICE : "authenticated diagnostic session"
  SERVICE --> BOOT_CALIB : "signed A B slot or ODD catalogue committed"
```

---

## 6. Per-SWC Design (3 SWCs)

### 6.1 `SWC-ADS-DIVERSITY-MON` — Dual-Channel Diversity Monitor

**Responsibility:** Ingest primary and diverse perception/planning outputs, compare trajectory and object-set envelopes using calibrated divergence thresholds, monitor hypervisor/resource-group health and gPTP alignment, and publish a channel-agreement verdict plus diversity fault mask. SIL-3 / ASIL-D *(illustrative)*; diverse inference models remain G5 SEooC behind FFI.

#### 6.1.1 Block Architecture

Traces `REQ-ADS-FUN-001`, `REQ-ADS-SAF-003`, `SWE2-ADS-001`.

```mermaid
flowchart LR
  A["Channel A primary inference"] --> CMP["Trajectory and object set comparator"]
  B["Channel B diverse inference"] --> CMP
  GP["802.1AS gPTP alignment"] --> CMP
  THR["Signed divergence thresholds"] --> CMP
  HV["Hypervisor and resource health"] --> WDG["Watchdog and deadline monitor"]
  CMP --> VERDICT["AgreementVerdict and DivergenceMask"]
  WDG --> VERDICT
  WDG -->|"Timeout or lockstep fault"| MRM["MRM escalation"]
  CMP -->|"Divergence above threshold"| MRM
  VERDICT --> ODD["SWC-ADS-ODD-SUPERVISOR"]
```

#### 6.1.2 Decision Flowchart

Traces `REQ-ADS-SAF-001`, `REQ-ADS-SAF-003`, `SWE3-ADS-001`.

```mermaid
flowchart TD
  IN["Aligned channel A and B outputs"] --> FRESH{"Both channels fresh and E2E valid"}
  FRESH -- "No" --> ESC["Escalate diversity fault to MRM"]
  FRESH -- "Yes" --> TIME{"Capture timestamps within calibrated skew"}
  TIME -- "No" --> ESC
  TIME -- "Yes" --> DIV{"Trajectory and object divergence within threshold"}
  DIV -- "No" --> ESC
  DIV -- "Yes" --> WDG{"Watchdog and resource budgets nominal"}
  WDG -- "No" --> ESC
  WDG -- "Yes" --> OK["Publish AgreementVerdict to ODD supervisor"]
  ESC --> DEM["Report U1A1E assumption DTC and EDR trigger"]
```

#### 6.1.3 Sequence Diagram

Traces `REQ-ADS-PRF-001`, `REQ-ADS-DIA-002`, `UTP-ADS-001`.

```mermaid
sequenceDiagram
  participant TSN as "ECU-NW-TSYNC gPTP"
  participant CHA as "Channel A primary"
  participant CHB as "Channel B diverse"
  participant DIV as "SWC-ADS-DIVERSITY-MON"
  participant ODD as "SWC-ADS-ODD-SUPERVISOR"
  participant DEM as "ECU-SY-DEM"
  TSN->>DIV: "802.1AS timebase and holdover status"
  CHA->>DIV: "Trajectory and object set with capture time"
  CHB->>DIV: "Diverse trajectory and object set with capture time"
  DIV->>DIV: "Align compare divergence and watchdog"
  DIV->>ODD: "AgreementVerdict nominal"
  CHB-->>DIV: "Divergent trajectory after model fault injection"
  DIV->>DEM: "Report U1A1E assumption divergence DTC"
  DIV-->>ODD: "DivergenceMask severe failure"
  ODD->>ODD: "Escalate to transition demand and MRM"
```

#### 6.1.4 Monitor State Machine

Traces `REQ-ADS-FUN-001`, `SWE3-ADS-001`.

```mermaid
stateDiagram-v2
  state "INIT channels not yet subscribed" as INIT
  state "SYNC_ALIGN gPTP and capability verified" as SYNC_ALIGN
  state "AGREE dual channels within threshold" as AGREE
  state "SINGLE_CHANNEL degraded but fail operational" as SINGLE_CHANNEL
  state "DIVERGENCE severe disagreement" as DIVERGENCE
  state "WATCHDOG_TIMEOUT deadline or hypervisor fault" as WATCHDOG_TIMEOUT
  state "LOCKED_OUT MRM and ADS inhibited" as LOCKED_OUT
  [*] --> INIT
  INIT --> SYNC_ALIGN : "both channels discovered and IAM authorised"
  INIT --> LOCKED_OUT : "capability or signature mismatch"
  SYNC_ALIGN --> AGREE : "divergence within threshold"
  SYNC_ALIGN --> DIVERGENCE : "initial mismatch"
  AGREE --> SINGLE_CHANNEL : "one channel stale and failover allowed"
  SINGLE_CHANNEL --> AGREE : "both channels recovered"
  SINGLE_CHANNEL --> DIVERGENCE : "surviving channel envelope violation"
  AGREE --> DIVERGENCE : "divergence above threshold"
  AGREE --> WATCHDOG_TIMEOUT : "deadline or hypervisor fault"
  DIVERGENCE --> LOCKED_OUT : "MRM completed"
  WATCHDOG_TIMEOUT --> LOCKED_OUT : "MRM completed"
```

#### 6.1.5 Interfaces, Scheduling, Calibration and Failure Modes

| Aspect | Design |
|---|---|
| Inputs | Channel A/B trajectory and object sets, ISO 23150-20 health flags, 802.1AS timebase, signed divergence thresholds, hypervisor resource telemetry |
| Outputs | `AgreementVerdict`, `DivergenceMask`, Dem events, EDR trigger request |
| Units / byte order | Position m, velocity m/s, lateral deviation m, yaw rate deg/s, SI units; big-endian SOME/IP, little-endian DDS |
| Scheduling | 20 ms *(assumption)* arbitration cycle, WCET *(assumption: <=6 ms)*, ASIL-D resource group with temporal isolation from QM inference |
| Calibration | Divergence thresholds derived from ISO 34505:2025 scenario evaluation and per-channel sensor error propagation; signed and versioned in ODD catalogue |
| Failure modes | Common-cause model defect, timestamp skew, one-channel deadline miss, hypervisor fault, lockstep error, divergence threshold tampering |
| DTC / UDS *(illustrative)* | `U1A1E` ADS MRM triggered, `U1A2D` dual-channel divergence, `U1A2E` channel deadline miss, `U1A2F` hypervisor resource violation; DID `0xF1D0` diversity status via `0x22`; routine `0x31` divergence threshold verify |

---

### 6.2 `SWC-ADS-ODD-SUPERVISOR` — ODD, SOTIF & Transition-Demand Supervisor

**Responsibility:** Evaluate ISO 34503:2023 ODD taxonomy elements (road, speed, environment, zone/geofence, network and operational constraints), monitor ISO 21448:2022 SOTIF trigger conditions, consume `ECU-AD-DMS` availability as one input to system-level fallback readiness, enforce the AEBS/ADS interlock, and issue transition demand. SIL-3 / ASIL-D *(illustrative)*.

#### 6.2.1 Block Architecture

Traces `REQ-ADS-FUN-002`, `REQ-ADS-SAF-002`, `REQ-ADS-SAF-005`.

```mermaid
flowchart LR
  CAT["Signed ISO 34503 ODD catalogue"] --> EVAL["ODDElementEvaluator"]
  MAP["ECU-AD-MAP pose and map attributes"] --> EVAL
  TSR["ECU-AD-TSR speed limit"] --> EVAL
  ENV["Weather illumination and sensor disturbance"] --> EVAL
  DIV["SWC-ADS-DIVERSITY-MON verdict"] --> EVAL
  DMS["ECU-AD-DMS availability score"] --> READY["SystemFallbackReadiness"]
  EVAL --> TD["TransitionDemandArbiter"]
  READY --> TD
  TD -->|"ODDStatus and TransitionDemand"| MRM["SWC-ADS-MRM-EDR"]
  TD -->|"AdsActiveInterlock"| CA["ECU-AD-CA and ECU-AD-DC"]
  TD --> DEM["Dem event reporter"]
```

#### 6.2.2 Decision Flowchart

Traces `REQ-ADS-SAF-002`, `REQ-ADS-SAF-005`, `SWE3-ADS-001`.

```mermaid
flowchart TD
  IN["Periodic ODD evaluation 10 ms assumption"] --> CAT{"Signed ODD catalogue and map tile valid"}
  CAT -- "No" --> EXIT["ODD invalid initiate transition demand"]
  CAT -- "Yes" --> ELEM{"All ISO 34503 ODD elements within bounds"}
  ELEM -- "No" --> EXIT
  ELEM -- "Yes" --> SOTIF{"SOTIF trigger conditions absent"}
  SOTIF -- "No" --> EXIT
  SOTIF -- "Yes" --> READY{"System fallback readiness and diversity nominal"}
  READY -- "No" --> EXIT
  READY -- "Yes" --> INTER["Assert AdsActiveInterlock and permit ADS"]
  EXIT --> REL["Release AdsActiveInterlock on ADS deactivation"]
  REL --> TD["Issue TransitionDemand to MRM coordinator"]
```

#### 6.2.3 Sequence Diagram

Traces `REQ-ADS-FUN-002`, `REQ-ADS-SAF-005`, `UC-AD-ADS-002`.

```mermaid
sequenceDiagram
  participant CAT as "Signed ODD catalogue"
  participant MAP as "ECU-AD-MAP"
  participant DMS as "ECU-AD-DMS"
  participant ODD as "SWC-ADS-ODD-SUPERVISOR"
  participant CA as "ECU-AD-CA AEBS interlock"
  participant MRM as "SWC-ADS-MRM-EDR"
  CAT->>ODD: "Approved ISO 34503 ODD elements and version hash"
  MAP->>ODD: "Pose road class speed and geofence status"
  DMS->>ODD: "Driver availability score as one input"
  ODD->>CA: "AdsActiveInterlock assert AEBS deactivated"
  MAP-->>ODD: "Approaching motorway exit ODD boundary"
  ODD->>MRM: "Planned ODD exit transition demand"
  ODD->>CA: "AdsActiveInterlock release AEBS reactivated on ADS deactivation"
  DMS-->>ODD: "Driver resumed manual control"
  ODD->>MRM: "Cancel transition demand and exit ADS"
```

#### 6.2.4 ODD Validity State Machine

Traces `REQ-ADS-FUN-002`, `REQ-ADS-SAF-002`, `UC-AD-ADS-001`.

```mermaid
stateDiagram-v2
  state "CATALOGUE_VERIFY signed ODD hash valid" as CATALOGUE_VERIFY
  state "ODD_VALID all elements within bounds" as ODD_VALID
  state "ODD_APPROACH boundary approaching" as ODD_APPROACH
  state "SOTIF_TRIGGER functional insufficiency detected" as SOTIF_TRIGGER
  state "TRANSITION_DEMAND active" as TRANSITION_DEMAND
  state "ODD_INVALID ADS deactivated" as ODD_INVALID
  [*] --> CATALOGUE_VERIFY
  CATALOGUE_VERIFY --> ODD_INVALID : "hash or map tile invalid"
  CATALOGUE_VERIFY --> ODD_VALID : "catalogue approved and environment nominal"
  ODD_VALID --> ODD_APPROACH : "boundary within calibration horizon"
  ODD_APPROACH --> ODD_VALID : "route returns inside ODD"
  ODD_APPROACH --> TRANSITION_DEMAND : "boundary crossed"
  ODD_VALID --> SOTIF_TRIGGER : "glare occlusion weather or map staleness"
  SOTIF_TRIGGER --> TRANSITION_DEMAND : "trigger persists beyond debounce"
  ODD_VALID --> TRANSITION_DEMAND : "fallback readiness lost"
  TRANSITION_DEMAND --> ODD_INVALID : "driver resumed or MRM completed"
  ODD_INVALID --> CATALOGUE_VERIFY : "new run cycle and authenticated service"
```

#### 6.2.5 Interfaces, Scheduling, Calibration and Failure Modes

| Aspect | Design |
|---|---|
| Inputs | Signed ODD catalogue, `ECU-AD-MAP` pose/tile status, `ECU-AD-TSR`, disturbance flags, diversity verdict, `ECU-AD-DMS` availability and system fallback readiness |
| Outputs | `ODDStatus`, `TransitionDemand`, `AdsActiveInterlock`, `NV`/`DMS` health aggregation, Dem events |
| Units / byte order | Speed m/s or km/h with explicit unit tag, geofence polygon in WGS84 degrees, SI units; big-endian SOME/IP |
| Scheduling | 10 ms *(assumption)* cyclic evaluation, WCET *(assumption: <=3 ms)*, ASIL-D partition isolated from QM map tile decoding |
| Calibration | ODD element bounds and SOTIF trigger thresholds per market type approval; DMS is one input only — fallback readiness proven at system level (G12) |
| Failure modes | Stale map tile, GNSS spoofing, misclassified road class, unapproved ODD catalogue, DMS misclassification, interlock latch |
| DTC / UDS *(illustrative)* | `U1A30` ODD catalogue hash, `U1A31` ODD boundary exit, `U1A32` SOTIF trigger sustained, `U1A33` interlock fault; DID `0xF1D1` ODD status via `0x22`; routine `0x31` ODD catalogue verify |

---

### 6.3 `SWC-ADS-MRM-EDR` — MRM Coordination & EDR Hook

**Responsibility:** Coordinate UN R157 Rev.1-compliant MRM with `ECU-AD-CTRL` on `SAFETY-ISLAND`: transition-demand countdown, severe-failure immediate escalation, target stop-area selection, hazard-lamp request via `ECU-BD-LCM`, standstill and restart-lock supervision, EDR snapshot triggering, and diagnostics. ASIL-D *(illustrative)*.

#### 6.3.1 Block Architecture

Traces `REQ-ADS-PRF-002`, `REQ-ADS-SAF-004`, `REQ-ADS-DIA-002`.

```mermaid
flowchart LR
  TD["TransitionDemand and ODDStatus"] --> TIMER["TransitionDemandTimer"]
  DIV["Divergence and island fault flags"] --> TIMER
  TIMER --> SEL["TargetStopAreaSelector"]
  MAP["ECU-AD-MAP stop area candidates"] --> SEL
  SEL --> CMD["MRMCommandBuilder"]
  CMD -->|"MRM request aim <=4.0 m/s2"| ISL["ECU-AD-CTRL SAFETY-ISLAND"]
  ISL -->|"Standstill and hazard lamps status"| LOCK["RestartLockSupervisor"]
  LCM["ECU-BD-LCM hazard lights"] --> LOCK
  LOCK --> EDR["ECU-SY-EDR snapshot"]
  LOCK --> DEM["ECU-SY-DEM DTC storage"]
```

#### 6.3.2 Decision Flowchart

Traces `REQ-ADS-SAF-004`, `UC-AD-ADS-003`, `SWE3-ADS-001`.

```mermaid
flowchart TD
  IN["Transition demand or severe failure received"] --> SEV{"Severe failure or dual channel mismatch"}
  SEV -- "Yes" --> NOW["Start MRM immediately without waiting timer"]
  SEV -- "No" --> TMR{"Transition timer elapsed earliest 10 s UN R157 assumption"}
  TMR -- "No" --> WAIT["Continue transition demand and monitor driver"]
  TMR -- "Yes" --> NOW
  NOW --> AREA{"Safe target stop area available"}
  AREA -- "Yes" --> GUIDE["Build MRM command toward stop area"]
  AREA -- "No" --> STOPIN["Build in lane standstill MRM command"]
  GUIDE --> DEC["Enforce aim <=4.0 m/s2 and hazard lights at MRM start"]
  STOPIN --> DEC
  DEC --> STAND{"Standstill reached"}
  STAND -- "No" --> DEC
  STAND -- "Yes" --> LOCK["Deactivate ADS inhibit move away set restart lock"]
  LOCK --> EDR["Trigger ECU-SY-EDR snapshot and DTC"]
```

#### 6.3.3 Sequence Diagram

Traces `REQ-ADS-PRF-002`, `REQ-ADS-DIA-001`, `ATP-ADS-004`.

```mermaid
sequenceDiagram
  participant ODD as "SWC-ADS-ODD-SUPERVISOR"
  participant DIV as "SWC-ADS-DIVERSITY-MON"
  participant MRM as "SWC-ADS-MRM-EDR"
  participant ISL as "ECU-AD-CTRL SAFETY-ISLAND"
  participant LCM as "ECU-BD-LCM"
  participant EDR as "ECU-SY-EDR"
  ODD->>MRM: "TransitionDemand planned ODD exit"
  MRM->>MRM: "Start earliest 10 s timer UN R157 assumption"
  DIV-->>MRM: "Severe failure divergence flag"
  MRM->>ISL: "Immediate MRM command decel aim <=4.0 m/s2"
  ISL->>LCM: "Activate hazard warning lights at MRM start"
  ISL->>ISL: "Independent envelope and E2E Profile 5 CAN FD"
  ISL-->>MRM: "Standstill in target stop area"
  MRM->>MRM: "Deactivate at standstill and set restart lock"
  MRM->>EDR: "Snapshot trigger and U1A1E DTC"
  Note over ISL,EDR: "Reactivation only after new engine start run cycle"
```

#### 6.3.4 MRM Supervisor State Machine

Traces `REQ-ADS-SAF-004`, `UC-AD-ADS-003`.

```mermaid
stateDiagram-v2
  state "IDLE no transition demand" as IDLE
  state "TRANSITION_WAIT demand timer running" as TRANSITION_WAIT
  state "MRM_ACTIVE deceleration hazard lights" as MRM_ACTIVE
  state "SAFE_STOP standstill EDR snapshot" as SAFE_STOP
  state "RESTART_LOCK new run cycle required" as RESTART_LOCK
  state "ISLAND_FALLBACK independent safe stop" as ISLAND_FALLBACK
  [*] --> IDLE
  IDLE --> TRANSITION_WAIT : "ODD exit or DMS unavailable"
  IDLE --> MRM_ACTIVE : "severe failure or dual channel mismatch"
  TRANSITION_WAIT --> IDLE : "driver resumed manual control"
  TRANSITION_WAIT --> MRM_ACTIVE : "timer elapsed earliest 10 s assumption"
  TRANSITION_WAIT --> MRM_ACTIVE : "severe failure escalated"
  MRM_ACTIVE --> ISLAND_FALLBACK : "HPC or ODD supervisor failure"
  ISLAND_FALLBACK --> SAFE_STOP : "island standstill reached"
  MRM_ACTIVE --> SAFE_STOP : "standstill in target stop area hazard lights active"
  SAFE_STOP --> RESTART_LOCK : "ADS deactivated move away inhibited"
  RESTART_LOCK --> IDLE : "new engine start run cycle and self test pass"
```

#### 6.3.5 Interfaces, Scheduling, Calibration and Failure Modes

| Aspect | Design |
|---|---|
| Inputs | `TransitionDemand`, divergence/severe-failure flags, `ECU-AD-MAP` stop-area candidates, island standstill/hazard-lamp acknowledgements, ignition/run-cycle status |
| Outputs | `MRMCommand` to `ECU-AD-CTRL`, hazard-lamp request, restart-lock state, EDR trigger, Dem events |
| Units / byte order | Deceleration m/s^2, distance m, timers ms; E2E Profile 5 CAN FD to island with explicit byte order and units |
| Scheduling | 10 ms *(assumption)* MRM supervision cycle, WCET *(assumption: <=4 ms)*; independently mirrored on island lockstep MCU |
| Calibration | Transition-demand timer per market UN R157 clause, <=4.0 m/s^2 aim *(sourced)*, stop-area selection policy, restart-lock polarity |
| Failure modes | Timer overrun, target stop-area unavailable, island mismatch, hazard-lamp fault, EDR trigger failure, restart-lock bypass |
| DTC / UDS *(illustrative)* | `U1A1E` ADS MRM triggered, `U1A34` transition timer fault, `U1A35` MRM command rejected, `U1A36` restart lock integrity; read `0x19` `0x02`, DID `0xF1D2` MRM status via `0x22`, clear `0x14` after authenticated `0x29`/`0x27` session |

#### 6.3.6 Code-Level Design (SWE.4) — MISRA/CERT-Oriented MRM Command Guard

```c
/* SWE4-ADS-001: ASIL-D guard for forward-looking UN R157 Rev.1 MRM command.
   MISRA C:2025 / CERT C: explicit init, bounded checks, no dynamic allocation. */
#include <stdint.h>
#include <stdbool.h>

#define ADS_MRM_DECEL_AIM_MAX_100 400U /* 4.00 m/s^2 x 100, sourced UN R157 Rev.1 */
#define ADS_TRANSITION_MIN_MS    10000U /* earliest 10 s, UN R157 00-series text */

typedef struct {
    uint32_t demand_elapsed_ms;
    uint16_t decel_cmd_100;
    uint8_t  severe_failure;
    uint8_t  island_verdict_ok;
    uint8_t  crc_ok;
    uint8_t  counter_ok;
} AdsMrmGuard;

bool Ads_AllowMrmCommand(const AdsMrmGuard *g)
{
    bool allow = false;
    bool timer_ok = false;

    if (g == NULL) {
        return false;
    }
    /* Severe failure bypasses transition timer; otherwise earliest 10 s applies. */
    timer_ok = (g->severe_failure == 1U) ||
               (g->demand_elapsed_ms >= ADS_TRANSITION_MIN_MS);

    if (timer_ok &&
        (g->decel_cmd_100 <= ADS_MRM_DECEL_AIM_MAX_100) &&
        (g->island_verdict_ok == 1U) &&
        (g->crc_ok == 1U) && (g->counter_ok == 1U)) {
        allow = true;
    }
    return allow;
}
```

---

## Reality Cross-Check

- `ECU-AD-ADS` is `DERIVED` in the 153-ID canonical catalogue, hosted on `HPC-ADAS` with dual ADAS SoC + safety island and SIL-3 / ASIL-D *(illustrative)*. It is **not a separate production metal ECU** and no series vehicle has demonstrated the full dual-compute L3/L4 fail-operational claim in the cited public evidence.
- **Production L2+ vs forward-looking L3/L4:** public partitioning literature and web evidence report production L2+ domain controllers as ASIL-D **fail-silent without redundancy**. UN R157 Rev.1 type approval is an ALKS-specific ODD (originally motorway below 60 km/h, extended by the 01 series to 130 km/h with driver-availability recognition and R155/R156 prerequisites), not general L3/L4. All fail-operational claims here are architectural intent pending OEM homologation.
- UN R157 Rev.1 sources the MRM deceleration aim <=4.0 m/s^2, hazard warning lights at MRM start, standstill in a target stop area, deactivation at standstill and reactivation only after a new engine start/run cycle; the earliest 10 s transition-demand-to-MRM timing comes from the 00-series text and must be reconciled with the applicable 01-series clause per market. UN R152 Supplement 6 to the 02 series (adopted June 2026, entry into force pending) adds AEBS deactivation while ADS is active and automatic reactivation on ADS deactivation.
- ISO 21448:2022 (SOTIF) governs functional insufficiencies with no E/E fault and complements — not replaces — ISO 26262:2018. ISO 34503:2023 provides the ODD taxonomy and ISO 34505:2025 the scenario evaluation basis; DMS is one input to system-level fallback readiness, not a sole ASIL-D proof (G12).
- AUTOSAR AP is at best an SEooC; ASIL-D/SIL-3 partition claims therefore depend on OEM assumptions of use, ISO 26262-9:2018 clause 5.4.9 / Figure 2 decomposition tuples, FFI evidence for shared GPU/NPU/DDR and dependent-failure analysis. AUTOSAR E2E protects periodic/semi-periodic data and provides detection only, so every event-based topic needs an explicit timeout/liveliness owner (G9).
- Every ASIL, SIL, FTTI, cycle, timeout, power, temperature, divergence threshold and DTC figure above not traced to a cited clause is *(illustrative)* or *(assumption)* until OEM HARA, SOTIF, TARA, timing, thermal and homologation validation close the open calibration ledger in [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) §5.
- Neutrality: no exact-token forbidden proprietary organisation or vendor name appears in this page; silicon is described only by generic class names, and `cockpit` is used solely as the neutral HMI domain substring.

## References

- UNECE UN Regulation No. 157 Rev.1 (01 series, MRM <=4.0 m/s^2 aim, hazard lights, standstill, restart lock): https://unece.org/sites/default/files/2025-06/R157r1e.pdf — accessed 2026-12-26; UN R157 original text (10 s transition-demand timing): https://wiki.unece.org/download/attachments/128419877/UNR157-08-16.pdf?api=v2 — accessed 2026-12-26; UN R157 landing page: https://unece.org/transport/documents/2021/03/standards/un-regulation-no-157-automated-lane-keeping-systems-alks — accessed 2026-12-26; UN R152 Supplement 6 draft AEBS/ADS interlock paras 5.4.4.1–5.4.4.3: https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf — accessed 2026-12-26.
- ISO 21448:2022 (SOTIF): https://www.iso.org/standard/77490.html — accessed 2026-12-26; ISO/WD 21448 ed. 2: https://www.iso.org/standard/93071.html — accessed 2026-12-26; ISO 34503:2023 (ODD taxonomy): https://www.iso.org/standard/78952.html — accessed 2026-12-26; ISO 34505:2025 (scenario evaluation): https://www.iso.org/standard/78954.html — accessed 2026-12-26; ISO 26262-3:2018 and ISO 26262-9:2018: https://www.iso.org/publication/PUB200262.html · https://www.iso.org/standard/68391.html — accessed 2026-12-26.
- ISO 23150-1/-2/-20:2026: https://www.iso.org/standard/87975.html · https://www.iso.org/standard/87971.html · https://www.iso.org/standard/87976.html — accessed 2026-12-26; ISO/SAE 21434:2021: https://www.iso.org/standard/70918.html — accessed 2026-12-26.
- AUTOSAR AP R24-11 Platform Design (SEooC), Sensor Interfaces and Communication Management: https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf · https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf · https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf — accessed 2026-12-26; FO E2E Protocol and TSN features: https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf · https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf — accessed 2026-12-26.
- Public production partitioning and fail-silent/fail-operational boundary: https://library.imaging.org/admin/apis/public/api/ist/website/downloadArticle/ei/30/17/art00019 · https://embeddedcomputing.com/application/automotive/adas-autonomous-drive/engineering-for-safety-and-economy-in-driving-automation — accessed 2026-12-26; SOTIF vs functional-safety boundary: https://governancedocs.com/iso-26262-vs-sotif · https://safety-trust.com/blog/iso-21448-sotif-aeb-adas-2026 — accessed 2026-12-26.
- Web-search corroboration of UN R157 Rev.1 130 km/h ALKS scope, MRM <=4.0 m/s^2, hazard lamps, restart lock, DSSAD and UN R155/R156 chapter 9 linkage: https://www.edgepedia.org/unece-regulation-no-157 · https://sdvinsight.com/glossary/un-r157 — accessed 2026-12-26; ISO 21448:2022 SOTIF vs ISO 26262 boundary and ISO 34503:2023 ODD taxonomy (scenery, environmental, dynamic elements): https://iso26262.academy/blog/sotif-functional-safety-engineers-iso-21448-guide · https://www.drivingresearch.com/standards/iso-34503-2023 · https://www.nen.nl/en/iso-34503-2023-en-314040 — accessed 2026-12-26.
- Repository baseline (accessed 2026-12-26): [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [01d handbook](../README.md), [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md), [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md), [canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [G1–G5 placement gates](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md), [Coverage manifest](./COVERAGE_MANIFEST.md).

