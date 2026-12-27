# SDV Zonal Architecture — OEM / Supplier Responsibility and Work-Product Matrix

**Status:** Active reference matrix (2026-12-26 evidence cutoff)  
**Branch:** `research/complete-ecu-vcycle-and-architecture`  
**Scope:** 153 canonical entries `D1..D8`, placement gates `G1..G5`, full V-Model work products  
**Baseline:** [153-entry master catalogue](../book/01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [Research scope and G1–G5 gates](./SDV_ZONAL_ECU_RESEARCH_SCOPE.md) · [V-Model deep-research protocol](./SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Wave 1 protocol verification](../book/01d-domain-ecu-vmodel/audits/wave1-protocol-verification.md) · [Companion responsibility audit](../book/01d-domain-ecu-vmodel/audits/supply-chain-responsibility-audit.md)

---

## 1. Purpose, authority hierarchy and interpretation rules

This matrix assigns **accountability (A)**, **responsibility for execution (R)**, **consultation (C)** and **information (I)** across five supply-chain roles for every safety, cybersecurity, software-update, diagnostic, timing, production and field work product needed by the 153-entry SDV zonal architecture. It is written in neutral role language: no proprietary organisation, vendor or product-family proper names are used; silicon and middleware are named by functional class only.

### 1.1 Normative authority hierarchy (highest first)

| Tier | Authority | What it binds | Why it outranks lower tiers |
|---|---|---|---|
| N1 | Type-approval law: UN R155 [2025/5] (CSMS), UN R156 + 01 series (SUMS / RXSWIN, in force 2026-06-04), UN R157 Rev.1 (ALKS / MRM), plus vehicle-system regulations (UN R13-H, R152, R21, R48, R10, R144, R154, R83, R180) | Vehicle type, approval boundaries, RXSWIN-to-approval mapping, post-market monitoring | Only the vehicle manufacturer can hold the type approval; a supplier certificate does not transfer type-approval duty |
| N2 | ISO 26262:2018 (Parts 2, 3, 4, 6, 7, 8, 9), ISO 21448:2022 (SOTIF), ISO/SAE 21434:2021, ISO 24089:2023 + Amd 1:2024 | Functional-safety management, distributor and SEooC duties, TARA/CSMS, software-update engineering | Normative engineering requirements that make N1 demonstrable |
| N3 | Automotive SPICE 4.1 (VDA QMC, released 2026-08-24), ISO/PAS 5112:2022 (CSMS audit guidance) | Process capability determination (CAP), supplier monitoring, audit evidence | Determines whether a supplier's claimed processes are credible, not who owns the hazard |
| N4 | AUTOSAR R26-11 (published 2026-12-01) CP / AP / Foundation, S2S (Signal-to-Service Translation), UDS ISO 14229-1:2026, DoIP ISO 13400, ISO 15118-20:2022 + Amd 1:2026 | Interface schemas, ARXML hand-off, diagnostics, update manifests | Implementation interoperability, not safety or approval authority |
| N5 | Handbook allocation (`D1..D8`, `G1..G5`, ASIL / FTTI / DTC / WCET / current figures) | Engineering derivation and traceability | All unsourced figures are *(illustrative)* / *(assumption)* pending OEM sign-off |

**Reading rule.** Lower-tier compliance never discharges a higher-tier duty. A semiconductor vendor's SEooC safety manual and a software service provider's ASPICE assessment are **inputs to** the OEM item safety case and CSMS, never substitutes for them. Roles are legally distinct even when two functions are performed inside one corporate group; this matrix assigns by *function*, not by org chart.

### 1.2 RACI legend

| Code | Meaning | Discipline enforced by this matrix |
|---|---|---|
| **A** | Accountable — single owner, approves the artefact and carries escalation to approval authority | Exactly one **A** per work product; never split between OEM and supplier |
| **R** | Responsible — performs the analysis, builds or verifies the artefact | May be multiple **R** roles with a named lead |
| **C** | Consulted — two-way input required before the **A** signs | Consultation is evidenced in an interface contract, not informal e-mail |
| **I** | Informed — receives the approved baseline and configuration identifier | Receipt recorded via configuration management |

### 1.3 Numeric-discipline note

ASPICE capability levels 0–5, ISO 26262 ASIL A–D, UDS service IDs, UN regulation in-force dates and standard clause numbers are cited from primary sources in §10. All FIT, FTTI, WCET, CPU/DDR/NPU budget, latency, current, SLA, storage-margin and debounce numbers used as examples below are explicitly marked *(illustrative)* or *(assumption)* and are not normative.

---

## 2. Role definitions and statutory boundaries

| Role | Short name | Core scope in the 153-entry architecture | What it may **never** own (A) |
|---|---|---|---|
| **R1** | **OEM / vehicle manufacturer** | Vehicle-level HARA and safety goals; item definitions across D1–D8; CSMS and SUMS certification; type-approval applications and RXSWIN-to-approval register; E/E architecture and G1–G5 placement decisions; golden HSM/PKI trust anchors; vehicle-level TARA and DOS/SDS; UDS DID/RID/DTC numbering authority; EOL acceptance criteria; field incident response and recall decisions | Cannot outsource type-approval accountability, vehicle-level HARA sign-off, CSMS/SUMS approval-holder duty, or the decision to file a type-approval extension |
| **R2** | **Tier-1 integrator** | Supplies an integrated system or domain subsystem (e.g. zonal controller package, HPC compute partition, brake/steer system, battery pack controller, cockpit domain); decomposes OEM FSR/TSR to component safety requirements; integrates Tier-2 modules, semiconductor SEooCs and software-service deliverables; performs system FMEA/FTA, DFA, FFI and integration verification; builds and validates the supplier safety case and cybersecurity case; runs EOL test integration at vehicle line | Cannot define vehicle-level ASIL or safety goals, assign the vehicle RXSWIN, approve the OEM CSMS/SUMS, or declare a component "approved" against an unsigned OEM item definition |
| **R3** | **Tier-2 module supplier** | Supplies a bounded hardware module, mechatronic actuator, sensor front end, AFE/cell-monitor board, radar/lidar/camera front-end module or independent software module; delivers component FMEDA, component FMEA/FTA, SEooC safety manual and assumptions of use, module TARA, module WCET and calibration data; supports failure analysis and field returns | Cannot own the item-level HARA, system-level DFA across independent suppliers, vehicle diagnostic numbering, or type-approval impact assessment |
| **R4** | **Semiconductor vendor** | Supplies silicon and its safety documentation: MCU/SoC with lockstep cores, safety island, HSM, hardware monitor, AFE or power stage; publishes SEooC / safety element documentation, hardware FMEDA, FIT rates, safety mechanisms, assumptions of use, register-level safety manual, secure-boot root-of-trust primitives, toolchain/compiler qualification evidence and silicon errata / lifecycle notices | Cannot own vehicle safety goals, system integration FFI, software partition scheduling, RXSWIN, or field incident disposition; a "ASIL-D capable" device is an enabler, not a certified item |
| **R5** | **Software service provider** | Develops, ports, integrates or verifies SWCs, AUTOSAR CP/AP basic software, signal-to-service translation SWC, middleware configuration, diagnostic stacks, OTA/UCM clients, IDS rules, test harnesses, HIL/SIL test suites, WCET measurement and ASPICE work products under OEM or Tier-1 contract; may operate as a distributor of licensed software components | Cannot own OEM HARA/TARA/CSMS/SUMS, sign a vehicle safety case, or issue type-approval evidence; when acting as distributor of third-party software it inherits ISO 26262-2 distributor duties (§2.1) |

**External authority (not a supply-chain role):** Approval authority / technical service (UNECE WP.29 contracting-party authorities and designated technical services) grants CSMS, SUMS and vehicle type approvals under UN R155/R156/R157; it is **C** or **I** on specific work products, never **R** for supplier engineering and never **A** for OEM internal artefacts.

### 2.1 Distributor duties (ISO 26262-2:2018)

Any role that places an existing safety-related component, software package or tool on the market under its own name — typically R2 or R5 — is a **distributor** under ISO 26262-2:2018. The distributor shall:
- validate that the supplied element meets the safety requirements applicable to its intended use, or supply the evidence needed for the acquirer to do so;
- provide the configuration, version, restrictions and safety documentation received from the original developer without modification that would invalidate the safety argument;
- maintain traceability from distributed version to the source safety case and notify downstream customers of safety-relevant field issues and errata;
- define and communicate the boundary between acquired-element evidence and redistributor-added integration changes.

**Common failure pattern:** R5 ports a certified SWC from a G5 black box into a G3 HPC partition, changes the compiler and scheduling context, and forwards the original certificate without re-establishing WCET, FFI and tool confidence. The distributor duty is triggered by the *change*, not by the contractual label.

### 2.2 SEooC duties (ISO 26262-8:2018)

For a Safety Element out of Context developed by R3, R4 or R5 (typical G5 and sensor/silicon content):
- the SEooC developer assumes an **assumptions-of-use** set (ASIL, FTTI, environmental envelope, dependent-failure boundaries, interface failures, supply and reset behaviour) and states it in a **SEooC Safety Manual**;
- the developer supplies the safety mechanisms, diagnostic coverage, FMEDA and safety validation evidence that hold *under those assumptions*;
- the integrator (R2 or R1) verifies every assumption against the actual item context, documents deviations, closes FFI/DFA and records the confirmation review in the item safety case.

ISO 26262-8:2018 supporting processes additionally govern interfaces within distributed developments, safety-requirement traceability, configuration and change management, verification, documentation management, tool confidence and qualification of software components. These are the exact processes an OEM audits before accepting a supplier safety case.

### 2.3 Cybersecurity supplier interface (ISO/SAE 21434:2021 + UN R155)

- Clause 5 establishes the **supplier interface agreement**: explicit cybersecurity activities, responsibilities, information to be exchanged, and the right to audit / obtain evidence across the supply chain.
- Clause 15 TARA is performed at vehicle/item level by R1, and at component level by R2/R3/R4/R5 on the interfaces allocated to them; component TARA results feed back into item TARA and the CSMS.
- UN R155 [2025/5] requires the vehicle manufacturer to demonstrate a certified CSMS covering the full supply chain, including vulnerability handling, monitoring and incident response for series-production vehicles; supplier implementation is evidence for the OEM CSMS, not a separate approval.
- ISO/PAS 5112:2022 provides audit guidance for CSMS evidence across organisations contributing to road-vehicle cybersecurity.

### 2.4 SUMS / RXSWIN boundary (ISO 24089:2023 + UN R156 01 series)

- R1 holds the **SUMS** certification, maintains the auditable register of software versions and integrity-validation data per RXSWIN, and decides whether an update triggers a type-approval extension or new approval under UN R156 01 series (in force 2026-06-04).
- R2/R3/R5 supply signed, versioned, integrity-protected update packages plus a **type-approval relevance declaration** identifying which of their software elements contribute to which UN Regulation No. X approval; R4 supplies secure-boot/HSM primitives and silicon lifecycle notices.
- RXSWIN is defined by the vehicle manufacturer (UN R156 §2.2) and must be readable via a standard electronic communication interface, at least the OBD port (§7.2.1.2). A supplier part number or software build hash is *input* to the RXSWIN register, not the RXSWIN itself.

### 2.5 Process-capability boundary (Automotive SPICE 4.1)

ASPICE 4.1 (VDA QMC, 2026-08-24) defines 32 processes in 3 categories / 11 groups and capability levels 0–5 with nine process attributes (PA 1.1 through PA 5.2). Acquisition processes (ACQ.4 Supplier Monitoring, ACQ.15 Supplier Qualification) place capability determination on the acquirer: R1 (and R2 acting as acquirer to R3/R5) must define target capability for SYS.1/SYS.2/SYS.3 and SWE.1–SWE.4, assess evidence, and track shortfalls. A consolidated "company capability level" does not exist in ASPICE; assessment is always per process in a defined scope.

---

## 3. Master work-product ownership matrix (all work products)

**A = exactly one owner; R = executor(s); C = consulted before sign-off; I = baseline recipient.** Rows marked *Gate* name the V-Model or approval gate at which the **A** signs.

| # | Work product | Normative anchor | R1 OEM | R2 Tier-1 | R3 Tier-2 | R4 Semi | R5 SW service | Accountable (A) | Sign-off gate |
|---|---|---|---|---|---|---|---|---|---|
| WP-01 | Vehicle-level HARA, safety goals, ASIL allocation, FTTI | ISO 26262-3:2018 | **A/R** | C | C | I | I | R1 | Concept / `SYS.1` |
| WP-02 | Item definition, ODD & SOTIF hazard analysis | ISO 26262-3:2018; ISO 21448:2022 | **A/R** | C | C | C | I | R1 | Concept / D3,D8 |
| WP-03 | Functional safety concept (FSC), FSR, ASIL decomposition intent | ISO 26262-3:2018; -9 Cl. 5.4.9 | **A/R** | C | C | I | I | R1 | Concept / `SYS.1` |
| WP-04 | Technical safety concept (TSC), TSR, safety mechanisms | ISO 26262-4:2018 | A | **R** | C | C | C | R1 (item TSC) | `SYS.2` |
| WP-05 | System FMEA / FTA (item and domain level) | ISO 26262-9:2018 | **A/R** | R | C | C | I | R1 | `SYS.2` / safety case |
| WP-06 | Component / hardware FMEA, FTA and FMEDA (SPFM/LFM/PMHF) | ISO 26262-5:2018; -9 | C | A/R (integrated system) | **R** (element) | **R** (silicon) | I | R2 (integrated system) | `HWE` |
| WP-07 | Dependent failure analysis (DFA), common-cause & coupling | ISO 26262-9:2018 Cl. 7; -11 | **A** (cross-supplier) | R (within system) | R (within module) | C | C | R1 (item DFA) | `SYS.2` / FFI gate |
| WP-08 | Freedom-from-interference (FFI) & coexistence evidence | ISO 26262-9:2018 Cl. 6; ISO 26262-4 | A (item partition plan) | **R** | R | C (MMU/MPU/safety island) | R (partition / hypervisor) | R2 (host FFI proof) | `SYS.2`/`ARCH` |
| WP-09 | SEooC Safety Manual & assumptions of use | ISO 26262-8:2018 Cl. 16 | C (accepts) | C (integrates) | **A/R** (module) | **A/R** (silicon) | **A/R** (SW SEooC) | SEooC developer (R3 / R4 / R5 for its element) | Element release |
| WP-10 | SEooC assumption-verification & integration closure report | ISO 26262-8:2018 Cl. 16; -2 | **A/R** | R | C | C | C | R1 (item closure) | `ITP` / safety case |
| WP-11 | Safety case, confirmation review & functional-safety audit | ISO 26262-2:2018; -8 | **A/R** | R | C | I | C | R1 | Type-approval / SOP |
| WP-12 | Vehicle-level TARA, damage scenarios & risk treatment | ISO/SAE 21434:2021 Cl. 15; UN R155 | **A/R** | C | C | C | I | R1 | Concept / CSMS |
| WP-13 | Component / interface TARA (item boundary input) | ISO/SAE 21434:2021 Cl. 15 | A (accepts) | **R** | R | C | R | R2 (system TARA) | `SYS.2` / SIA |
| WP-14 | CSMS & supplier cybersecurity interface agreement (SIA) | UN R155 [2025/5]; ISO/SAE 21434 Cl. 5; ISO/PAS 5112 | **A/R** | R | C | C | C | R1 | CSMS certification |
| WP-15 | Vulnerability handling, PSIRT, incident detection & response | UN R155 [2025/5]; ISO/SAE 21434 Cl. 13/14 | **A/R** | R | C | C | C | R1 | Post-market / CSMS |
| WP-16 | SUMS & software-update impact assessment | UN R156 01 series; ISO 24089:2023 | **A/R** | C | C | I | C | R1 | SUMS certification / campaign |
| WP-17 | RXSWIN-to-approval register & OBD/DoIP RXSWIN DID | UN R156 §2.2, §7.1.1.3, §7.1.4, §7.2.1.2 | **A/R** | C | I | I | C | R1 | Type approval / campaign |
| WP-18 | Type-approval-relevance declaration per software element | UN R156 01 series §7.1.4 | A (consolidates) | **R** | R | I | R | R1 (vehicle register) | Campaign / extension |
| WP-19 | WCET, schedulability, CPU/DDR/NPU budget & gPTP evidence | ISO 26262-6; ASPICE 4.1 SWE.2/SWE.5 | A (budget) | **R** | R | C (core/accelerator limits) | R (measurement) | R2 (host WCET proof) | `SWE.2`/`ITP` |
| WP-20 | Compute-resource FFI evidence (hypervisor, MPU, TSN queue, MACsec) | ISO 26262-9 Cl. 6; AUTOSAR AP/CP | A | **R** | C | C | R | R2 | `ARCH`/`ITP` |
| WP-21 | UDS DID / RID / DTC / DFC allocation & diagnostic description | ISO 14229-1:2026; ISO 13400; ASPICE SWE.1 | **A/R** | R | C | I | R | R1 | `SYS.2` / diagnostics freeze |
| WP-22 | Diagnostic routing-activation & security-level policy (`0x27` vs `0x29`) | ISO 14229-1:2026; UN R155 | **A/R** | R | I | C | C | R1 | CSMS / `ITP` |
| WP-23 | AUTOSAR CP/AP & S2S interface control document (ARXML) | AUTOSAR R26-11; ASPICE SYS.3/SWE.2 | A (vehicle bus matrix) | **R** | C | C | R | R2 (system ARXML) | `SYS.3` / `SWE.2` |
| WP-24 | Hardware qualification, silicon errata & proven-in-use argument | ISO 26262-8 Cl. 14/15/17; -5 | C | A (selection) | C | **R** | I | R2 (integration qualification) | `HWE` |
| WP-25 | ASPICE 4.1 CAP evidence, potential analysis & supplier monitoring | ASPICE 4.1 ACQ.4/ACQ.15; VDA QMC guideline | **A/R** (acquirer) | R (as acquirer + assessed) | R (assessed) | I | R (assessed) | R1 (for its direct suppliers) | Source selection / SOP |
| WP-26 | Tool qualification & confidence-in-use (compiler, model, test, CAL) | ISO 26262-8 Cl. 11 | C | A/R (integration chain) | C | R (tool chain) | R (SW chain) | R2 (integration toolchain) | `SWE.3`/`UTP` |
| WP-27 | EOL test specification, test vectors & station validation | ISO 26262-7 Cl. 6; ASPICE SYS.4 | **A** (acceptance) | **R** (station delivery) | C | C | C | R1 (line acceptance) | EOL / SOP |
| WP-28 | EOL flash, calibration write, HSM key injection & serial-to-SW traceability | ISO 26262-7; UN R155 M11; UN R156 §7.1.2.3 | **A** (plant release) | **R** | C | C | C | R1 | EOL / vehicle release |
| WP-29 | Field diagnostics, VHM/IDS telemetry, EDR evidence & field-failure analysis | ISO 26262-7 Cl. 7/8; UN R155; ISO 24089 | **A/R** | R | C | C | C | R1 | Field / CSMS / recall |
| WP-30 | Software bill of materials (SBOM), licence & open-source compliance | UN R155; ISO 24089 | A | **R** | R | C | R | R1 (vehicle SBOM) | Release / campaign |
| WP-31 | Calibration datasets, parameter sets & signed calibration DIDs | ISO 26262-8 Cl. 7/8; ISO 14229-1:2026 | A (vehicle calibration) | **R** (system calibration) | R | C | C | R1 | Calibration freeze / EOL |
| WP-32 | Production, operation, service & decommissioning safety argument | ISO 26262-7:2018 | **A/R** | R | C | I | C | R1 | SOP / end-of-life |

**Single-accountability rule in practice.** The `Accountable (A)` column names exactly one role for each item/vehicle-level work product (or, for element-owned artefacts such as WP-09, the element developer). Where a cell shows `A/R` (R1) and `R` (R2), R1 approves the item-level artefact while R2 executes its allocated subsystem slice; R2, R3, R4 or R5 may hold a *counterpart* **A** for their own contractual sub-artefact (e.g. system TSC, element FMEDA, component TARA, SEooC Safety Manual), but that counterpart is bounded by IC-01/IC-02/IC-03 and never countersigns the OEM's vehicle-level HARA, TARA, CSMS, SUMS, safety case or RXSWIN register.

---

## 4. RACI per domain (D1..D8, all 153 canonical entries)

Each domain table names the canonical ID families from the [master catalogue](../book/01c-sdv-zonal-architecture/ecu-master-catalogue.md), the governing gate(s), and the R/A/C/I split for the dominant work products. Domain-level codes are: **A** = accountable, **R** = responsible, **C** = consulted, **I** = informed. Where the table says "R1 A / R2 R" for HARA-derived work, the item HARA itself is always R1 A/R (WP-01); R2 decomposes to FSR/TSR and component safety requirements.

### 4.1 D1 — Powertrain & Propulsion (20 entries: `ECU-PT-*`)

| Canonical ID family | Gate | Dominant work products | R1 OEM | R2 Tier-1 | R3 Tier-2 | R4 Semi | R5 SW service | Key boundary |
|---|---|---|---|---|---|---|---|---|
| `ECU-PT-ECM`, `TCM`, `PCM`, `FIC`, `SSS`, `ISG`, `EAXLE`, `AWD`, `VCU` | G1 / G5 | HARA torque/speed hazards, FMEA/FTA, DFA vs brake/ADAS, FMEDA, FFI, WCET | **A** HARA/DFA/TSC; I SEooC | **R** system TSC, FMEA/FTA, DFA, integration | R injector/inverter module, FMEDA | C lockstep MCU safety manual, FIT | R control SWC, model-based code, WCET | R1 owns torque-arbiter safety goal and DFA against D2/D3; R2/R3 own actuator FMEA; R4 devices are SEooC |
| `ECU-PT-BMS`, `CMU`, `HV-JB` | G1 / G5 | Thermal-runaway HARA, cell-monitor AFE SEooC safety manual, FFI on isolated daisy chain, HVIL | **A** pack HARA, safety goals, DFA | **R** pack system, FMEA/FTA, FMEDA integration | **R** CMU/AFE module, SEooC assumptions | **A/R** AFE SEooC manual, hardware FMEDA | R balance/SOH SWC | AFE SEooC assumptions (ASIL, cell-count, CRC, FTTI) must be verified by R2 and accepted by R1; never copy-paste the vendor manual |
| `ECU-PT-HCU`, `MCU`, `TC`, `EGR`, `SCR`, `AEX`, `TMS`, `FUEL` | G1 / G2 / G5 | Hybrid torque split, inverter FFI, regional actuation, aftertreatment diagnostics | **A** item HARA/DFA | **R** system integration | R actuator/ECU module | C power-stage SEooC | R control SWC | G2-migrated TC/EGR/SCR/FUEL require ZCU-host FFI and WCET evidence from R2, not from the legacy module alone |

**D1 special rule:** torque requests from D3 (`ECU-AD-*` ADS/ACC) and braking arbitration from D2 (`ECU-CH-*`) form a cross-domain DFA perimeter owned by R1; each supplier's DFA stops at its own interface control document.

### 4.2 D2 — Chassis, Braking & Dynamics (22 entries: `ECU-CH-*`)

| Canonical ID family | Gate | Dominant work products | R1 OEM | R2 Tier-1 | R3 Tier-2 | R4 Semi | R5 SW service | Key boundary |
|---|---|---|---|---|---|---|---|---|
| `ECU-CH-ABS`, `ESC`, `EBCM`, `TCS`, `VDC`, `PED`, `BBW`, `BBW-RED`, `HSA`, `EPB` | G1 / G4 | Braking HARA (<= 10 FIT *(public ASIL-D benchmark; OEM HARA pending)*), FMEA/FTA, FMEDA, DFA of primary/redundant channel, FFI | **A** HARA, safety goals, DFA, type-approval link (UN R13-H / R152) | **R** system safety case, FMEA/FTA, redundancy supervision | R hydraulic/actuator module, FMEDA | C lockstep MCU, safety island | R control SWC, WCET, HIL tests | R1 owns brake-system safety goal and redundancy policy; R2 owns dual-channel DFA; R4/R3 silicon and actuator SEooCs feed R2 |
| `ECU-CH-SRS`, `CRASH`, `PED-PROT` | G1 / G5 | Pyro deployment HARA, PSI5 sensor interface FMEA, crash discrimination SOTIF | **A** HARA, deployment policy | **R** system integration | R sensor/pyro module | C AFE / PSI5 SEooC | R crash-algorithm SWC | Deployment decision is safety-critical and R1-approved; supplier algorithm is G5 SEooC with frozen assumptions |
| `ECU-CH-EPS`, `RWS`, `CA`, `ASUS`, `ARS`, `SCM`, `CDC`, `CAMB`, `TPMS` | G1 / G2 / G4 | Steering HARA, direct ADAS channel FFI, zonal ASIL-B partition evidence | **A** steering safety goal, ADAS arbitration DFA | **R** system TSC, FMEA/FTA | R actuator/sensor module | C MCU safety manual | R assist/control SWC | G2-migrated suspension modules rely on ZCU FFI evidence from R2; EPS ASIL-D assist loop stays G1 |

**D2 special rule:** UN R13-H / UN R152 type-approval relevance makes R1 the sole owner of RXSWIN declarations for brake/ESC software; R2/R3 supply signed build hashes and change-impact statements.

### 4.3 D3 — ADAS & Autonomous Driving (22 entries: `ECU-AD-*`)

| Canonical ID family | Gate | Dominant work products | R1 OEM | R2 Tier-1 | R3 Tier-2 | R4 Semi | R5 SW service | Key boundary |
|---|---|---|---|---|---|---|---|---|
| `ECU-AD-ADS`, `DC`, `CA`, `CTRL`, `SF`, `PLN`, `LKA`, `ACC`, `PA`, `TSR` | G3 / G4 | HARA + SOTIF (ISO 21448:2022), DFA of primary + safety island, FFI of GPU/NPU/DDR, WCET, UN R157 ODD/MRM | **A** item HARA/SOTIF/ODD, MRM policy, type approval | **R** HPC integration, DFA, FFI, timing | R sensor/algorithm module | C dual-SoC safety island manual | R fusion/planning SWC, DDS/SOME/IP config, WCET | R1 owns ODD and SOTIF acceptance; R2 owns HPC partition FFI; R5 code is not a safety case |
| `ECU-AD-RC`, `FR`, `LID`, `CAM-F`, `CAM-R`, `USS`, `SVC`, `NV`, `DMS`, `MAP` | G3 / G5 | Sensor front-end SEooC safety manuals, ISO 23150 interface control, perception FMEA, TARA spoofing | **A** item TARA & fusion HARA | **R** integration & assumption verification | **A/R** sensor-module SEooC | **A/R** radar/lidar/vision silicon SEooC | R perception/driver-monitoring SWC | Sensor front-end SEooC assumptions (mounting, occlusion, interference, latency) are R3/R4-owned but must be closed by R2 against the actual vehicle; R1 accepts |

**D3 special rule:** R1 owns the transition-demand / MRM evidence chain for UN R157 Rev.1; a sensor or algorithm supplier cannot certify an ODD.

### 4.4 D4 — Body, Comfort & Lighting (29 entries: `ECU-BD-*`)

| Canonical ID family | Gate | Dominant work products | R1 OEM | R2 Tier-1 | R3 Tier-2 | R4 Semi | R5 SW service | Key boundary |
|---|---|---|---|---|---|---|---|---|
| `ECU-BD-BCM`, `DOOR`, `DCM-FL/FR/RL/RR`, `SEAT`, `SCM-D/P/R`, `PTG`, `SRF`, `WIPER`, `HORN`, `COL`, `MIRROR`, `HLD-L/R`, `LCM`, `CLIM-Z`, `HVAC`, `RLS`, `AQ`, `SUNSH`, `KICK`, `SG`, `IL`, `AMB`, `PEPS` | G2 / G1 conditional | Regional FMEA/FTA (pinch, lighting, unlock), ZCU FFI, parked-current budget, UN R21/GB 11552/FMVSS 118 calibration, TARA relay/immobiliser | **A** vehicle HARA, regulatory calibration, diagnostic numbering | **R** ZCU partition integration, FMEA/FTA, EOL tests | R LIN actuator/door/seat module, FMEDA | C ZCU MCU / power-switch SEooC | R body SWC, LIN stack config | R1 owns anti-pinch and lighting regulatory limits; R2 owns ZCU G2 partition FFI; R3 owns module-level FMEA; G1 conditional edge retention for FTTI < 20 ms *(assumption)* requires R1 HARA confirmation |

**D4 special rule:** high-volume LIN actuator modules are classic G5/R3 content; ASIL-B anti-pinch reversal executed in a ZCU partition shifts FFI and WCET ownership to R2 while keeping vehicle HARA with R1.

### 4.5 D5 — Infotainment, Connectivity & HMI (18 entries: `ECU-IF-*`)

| Canonical ID family | Gate | Dominant work products | R1 OEM | R2 Tier-1 | R3 Tier-2 | R4 Semi | R5 SW service | Key boundary |
|---|---|---|---|---|---|---|---|---|
| `ECU-IF-ICU`, `CDC`, `IC`, `HUD`, `DISP`, `NAV`, `AUD`, `AMP`, `ANC`, `RSE`, `GEST`, `VR`, `MFM` | G3 / G4 | ASIL-B vs QM split, tell-tale HARA, hypervisor FFI, WCET, UX/ergonomics, UCM A/B | **A** HARA split, tell-tale onset, CSMS/SUMS | **R** HPC integration, partition FFI, AP/SOVD config | R display/audio module | C cockpit SoC safety island / GPU partition manual | R AP SWCs, hypervisor guests, graphics stack | QM guest isolation evidence is R2/R5-owned; R1 owns the safety-relevant tell-tale boundary and approved ASIL split |
| `ECU-IF-TEL`, `DKEY`, `ECL`, `WIFI`, `MIC` | G2 / G4 | TARA (cellular, UWB/BLE, eCall), TLS/PKI key lifecycle, eCall UN R144, IDS integration | **A** vehicle TARA, CSMS, PKI trust anchor | **R** connectivity integration, SecOC/TLS | R modem/key module, SEooC | C secure element / HSM manual | R telematics SWC, TLS/IDS config | R1 owns back-end PKI and CSMS; R2/R3 own module TARA; R4 HSM is an SEooC trust anchor |

**D5 special rule:** third-party guest applications and cloud services are R5/R3 suppliers under an SIA (WP-14); they are inside the OEM CSMS perimeter even when developed outside the vehicle E/E chain.

### 4.6 D6 — Energy, Charging & Thermal (16 entries: `ECU-EN-*`)

| Canonical ID family | Gate | Dominant work products | R1 OEM | R2 Tier-1 | R3 Tier-2 | R4 Semi | R5 SW service | Key boundary |
|---|---|---|---|---|---|---|---|---|
| `ECU-EN-OBC`, `DCDC`, `REGEN`, `WPT`, `V2L`, `BTHERM`, `CCM`, `ISO15118` | G1 / G2 | HV-safety HARA (ASIL-D), ISO 15118-20 PKI/TARA, EVCC/SECC boundary, FMEA/FTA, FMEDA | **A** HV safety goals, charging TARA, PKI root | **R** charger system, FMEA/FTA, DFA vs BMS | R power-stage/charge-port module | C SiC/MCU safety manual | R EVCC/ISO 15118 SWC, TLS config | R1 owns the EVCC-to-SECC trust boundary and type-approval-relevant charging software; R2 owns EVSE interoperability evidence |
| `ECU-EN-HEAT`, `CTHERM`, `SOLAR`, `PWR`, `IBS`, `EFUSE`, `COOLP`, `TSUP` | G2 / G3 / G4 | Thermal-loop arbitration HARA/FMEA, ZCU eFuse FFI, energy arbitration, RXSWIN for loop control | **A** energy/thermal arbitration goals | **R** ZCU/HPC integration, FMEA, FFI | R pump/valve/IBS module | C power-switch SEooC | R supervisor SWC, WCET | G2/G3-migrated thermal logic inherits ZCU/HPC FFI obligation from R2 |

### 4.7 D7 — Zonal Gateways, Central HPC & Networking (14 entries: `ZCU-*`, `HPC-*`, `ECU-NW-*`, `ECU-ZC-REF`)

| Canonical ID family | Gate | Dominant work products | R1 OEM | R2 Tier-1 | R3 Tier-2 | R4 Semi | R5 SW service | Key boundary |
|---|---|---|---|---|---|---|---|---|
| `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `ECU-ZC-REF` | G2 / G4 | Zonal FFI & ASIL-D partition, DFA across all hosted functions, WCET, TSN/gPTP, EOL gateway | **A** zone architecture, DFA, FFI policy | **R** ZCU hardware/software integration, FMEA/FTA, FFI, ITP | C/R regional modules | **C/R** safety island & gateway SoC SEooC | R zonal SWCs, CP/AP config, S2S | R2 owns the single most cross-domain DFA in the architecture: any function moved into a ZCU changes every co-resident function's FFI evidence |
| `HPC-CENTRAL`, `HPC-ADAS`, `HPC-COCKPIT`, `ECU-NW-SW`, `TSYNC`, `BGW` | G3 / G4 | Hypervisor FFI, gPTP grandmaster holdover, TSN schedule, compute budgets, WCET | **A** compute allocation, safety/isolation policy | **R** HPC integration, FFI, timing, MACsec/TSN | C/R switch & timing modules | C/R SoC safety island & switch silicon SEooC | R AP middleware, DDS/SOME/IP bridge, UCM | Timebase and network isolation failures are integration-level: R1 defines the invariant, R2/R5 prove it |
| `ECU-NW-CGW`, `FW`, `DIAG` | G2 / G3 / G4 | CSMS firewall & IDS rules, DoIP routing activation, diagnostic security levels, TARA | **A** CSMS, firewall policy, diagnostic policy | **R** implementation, rule verification | C | C HSM/MACsec primitives | R firewall/IDS/DCM SWC | R1 owns policy, R2/R5 own implementation evidence |

### 4.8 D8 — Safety, Cybersecurity, OTA, Diagnostics & Health (12 entries: `ECU-SY-*`)

| Canonical ID family | Gate | Dominant work products | R1 OEM | R2 Tier-1 | R3 Tier-2 | R4 Semi | R5 SW service | Key boundary |
|---|---|---|---|---|---|---|---|---|
| `ECU-SY-SAFE`, `EDR`, `DCM`, `DEM` | G1 / G4 | Safety supervisor HARA, EDR integrity, UDS DID/RID/DTC allocation, freeze-frame, field diagnostics | **A** HARA, DID/RID/DTC numbering, diagnostic policy | **R** implementation & verification | C | C safety MCU / tamper-proof flash | R DCM/DEM SWC, UDS stacks | R1 alone allocates the vehicle diagnostic namespace; R5 implements to R1's allocated numbers |
| `ECU-SY-OTA`, `UCM`, `BOOT`, `PKI`, `HSM`, `SEC`, `SOC`, `VHM` | G3 / G4 | SUMS, RXSWIN register, campaign impact assessment, signed A/B rollback, IDS/SIEM, PKI | **A/R** SUMS, RXSWIN, PKI root, campaign go/no-go | **R** vehicle integration, UCM/boot chain, IDS | C | C/R HSM & secure-boot SEooC | R UCM/campaign/IDS SWC, test automation | R1 owns type-approval extension decisions and RXSWIN; suppliers provide signed packages and type-approval-relevance declarations (WP-18) |

---

## 5. RACI per placement gate (G1..G5)

Gates are defined in [SDV_ZONAL_ECU_RESEARCH_SCOPE.md](./SDV_ZONAL_ECU_RESEARCH_SCOPE.md) §4. The gate determines **where** logic runs; it does **not** transfer accountability from R1.

| Gate | Decision rule | R | A (item / host split) | C | I | Contract type & mandatory evidence | Cross-gate hazards |
|---|---|---|---|---|---|---|---|
| **G1** | ASIL-D / FTTI < 20 ms / direct safety actuator loop → dedicated edge ECU or `SAFETY-ISLAND` | R2 (system), R3 (module), R4 (silicon), R5 (SW) | **R1** (item HARA/safety goal); **R2** (system safety case) | R1 on all changes, R4 on silicon errata | R5, R3 | Firmware + hardware supply with full ISO 26262 safety case, FMEDA, DFA perimeter, SEooC assumption closure, WCET at worst-case voltage/temperature, EOL calibration & end-of-line test vector ownership | Retaining G1 does not excuse DFA against G2/G3/G4 requests (torque vs brake vs ADS) |
| **G2** | Regional I/O, power distribution, local actuation → Zonal Controller (`ZCU-*`) | R2 (zone integration), R3 (regional modules), R5 (zonal SWC) | **R1** (zone allocation & DFA policy); **R2** (zone FFI evidence) | R4 (safety island / power-switch limits), R1 safety authority | R3, R5 | Zone integration contract with FFI/coexistence proof, WCET per partition, TSN/LIN/CAN FD interface control, EOL zone harness; G5 modules hosted on a ZCU require assumption re-verification | Aggregating QM + ASIL-B/D functions in one ZCU creates dependent failures; each migration voids previous FFI evidence until re-proven |
| **G3** | Sensor fusion, optimisation, graphics, cloud/OTA orchestration → HPC compute host | R5 (SWC/middleware), R2 (HPC integration), R3 (sensor/accelerator module) | **R1** (ODD, compute partition policy, CSMS/SUMS); **R2** (host FFI/timing) | R4 (SoC safety island & memory-partition manual) | R3 | SOA/AUTOSAR AP contract, hypervisor/MPU FFI, WCET + gPTP/TSN budgets, S2S translation ARXML, SUMS campaign interface, SBOM | Non-determinism, thermal derate and shared-DDR interference require runtime supervision by G1/G4 safety plane |
| **G4** | Redundancy, portability, failover across hardware → SHARED (vECU across ZCU + HPC or dual ZCU) | R2 (failover integration), R5 (portable vECU), R3 (independent channel) | **R1** (redundancy policy & DFA); **R2** (failover proof) | R4 (independent supply / safety island), R1 CSMS | R3, R5 | Independence & DFA contract: separate power, clock, communication path and software diversity where required; failover-time budget *(illustrative, set by OEM HARA)*; dual RXSWIN impact check | Shared vECU images across two hosts expand the type-approval-relevant software set for every RXSWIN that references either host |
| **G5** | Certified supplier black box, legacy validated binary → Dedicated ECU | R3 / R5 (element developer), R2 (integrator/distributor) | **R1** (item-level acceptance); **R3/R4/R5** (SEooC Safety Manual) | R2 (assumption verification), R1 safety & CSMS | R4 | Black-box SEooC supply contract: frozen assumptions of use, interface control, distributor notification duty, revision lock, proven-in-use or field-return evidence, vulnerability notification SLA *(assumption)* | "Certified" applies only inside stated assumptions; porting a G5 binary into G2/G3 or changing its compiler triggers distributor duty and full re-verification |

**Gate-accountability rule.** R1 is always **A** for the item-level safety/cyber/update decision at every gate; R2 is **A** for the host-integration proof (FFI, DFA within system, WCET, ITP) executed at that gate. The split is by *artefact*, never by shared signature on one artefact.

### 5.1 Gate-transition RACI

| Transition | Trigger | R | A | Required closure before promotion |
|---|---|---|---|---|
| G5 → G2 | Migrate certified body/chassis module into ZCU partition | R2 + R5 | R1 (allocation) / R2 (FFI) | New FFI & DFA, WCET on shared MCU, SEooC assumption re-check, UDS/DID re-map, EOL test update |
| G1 → G3 | Move non-safety or supervised logic to HPC | R5 + R2 | R1 (HARA/ASIL split) | Independent G1/G4 supervisor retained, FTTI re-verified, safety-island interface frozen |
| G3 → G4 | Duplicate vECU across HPC and ZCU for failover | R2 + R5 | R1 (redundancy policy) | Independence DFA, dual-host RXSWIN register entry, failover ITP, CSMS key provisioning on both hosts |
| G4 → G1 | Split fail-operational chain into independent safety island | R2 + R3 | R1 (DFA) | Common-cause analysis of sensors/power, independent safe-state gate, EDR evidence |

---

## 6. Interface contracts between OEM and suppliers

Twelve contract families make RACI enforceable. Each contract names the exchanged artefact, direction, owner, acceptance gate and the specific failure it prevents.

| ID | Contract family | Exchanged artefacts & direction | Contract owner (A) | Trigger gate | Acceptance evidence / failure prevented |
|---|---|---|---|---|---|
| IC-01 | Safety interface control (SICD / FSR / TSC / assumptions of use) | R1 → R2/R3: item definition, HARA extract, FSR, ASIL/FTTI, safety concept, DFA perimeter. R2/R3/R4/R5 → R1: TSR, component FSR, SEooC Safety Manual, assumption deviations | R1 (vehicle SICD); R2 (system SICD) | Concept / `SYS.1` → `SYS.2` | Signed assumption-closure matrix; prevents unowned ASIL and invalid SEooC reuse |
| IC-02 | SEooC & distributor obligations | Developer → integrator: Safety Manual, FMEDA, safety mechanisms, assumptions of use, configuration bounds, errata and change notifications. Distributor → acquirer: unmodified evidence chain + delta assessment | Developer of SEooC (A for element manual); R2/R5 (A for distributor delta) | Element release / any port or re-tool | Assumption-verification report; prevents "certified by inheritance" fallacies |
| IC-03 | Cybersecurity supplier interface agreement (SIA) | R1 → supplier: CSMS policy, vehicle TARA extract, attacked interfaces, security goals, diagnostic/key policies. Supplier → R1: component TARA, cybersecurity claims, evidence, vulnerability & incident reporting, audit rights | R1 | Source selection / CSMS certification | Signed SIA + ISO/PAS 5112 audit evidence; prevents TARA boundary gaps |
| IC-04 | Key management, secure boot & PKI | R1 → R2/R4/R5: root-of-trust policy, key hierarchy, certificate profile, rotation & revocation rules. Suppliers → R1: HSM/secure-element interface spec, secure-boot measured-boot report | R1 | Architecture / EOL / CSMS | Key-injection traceability and measured-boot log; prevents unsigned calibration and cloned keys |
| IC-05 | Software update & RXSWIN declaration | R1 → suppliers: SUMS requirements, package signing spec, manifest schema, A/B & rollback preconditions. Suppliers → R1: signed package, build hash, integrity validation data, type-approval-relevance declaration per regulation | R1 (RXSWIN register); supplier (element declaration) | SUMS / each campaign | Auditable RXSWIN register (UN R156 §7.1.2.3); prevents unreported type-approval-impacting OTA |
| IC-06 | Diagnostics (UDS / DoIP / SOVD) | R1 → suppliers: DID/RID/DTC/DFC numeric allocation, session and security-level policy (`0x27` SecurityAccess vs `0x29` Authentication), routing-activation allowlist, freeze-frame schema. Suppliers → R1: diagnostic description, DTC maturity gates, tester cases | R1 | `SYS.2` / diagnostics freeze | Diagnostic conformance ITP; prevents duplicate DIDs, unsafe routine control and misrouted DoIP |
| IC-07 | Timing, WCET & compute-resource budget | R1 → R2: item FTTI and end-to-end latency budgets *(illustrative pending HARA)*. R2 → R5/R3: per-partition CPU/DDR/NPU/WCET budgets, gPTP/TSN schedules. R5/R3 → R2: measured WCET, worst-case stack, schedulability report | R1 (item budget); R2 (host budget) | `SWE.2` / `ITP` | WCET evidence under worst-case PVT + cache interference; prevents deadline misses on shared HPC/ZCU |
| IC-08 | FFI & coexistence | R1 → R2: ASIL/coexistence partition plan. R2 → R4/R5: MPU/MPU-hypervisor, memory/DMA/I/O guard and rate-limiting specification. R4 → R2: hardware isolation and safety-island manual | R1 (policy); R2 (host proof) | `SYS.2` / `ARCH` | FFI verification report + DFA closure; prevents QM guest or burst traffic corrupting ASIL-D partitions |
| IC-09 | AUTOSAR CP/AP, S2S & data dictionary | R1 → R2: vehicle bus/service matrix, signal units, byte order, E2E/SecOC profiles. R2/R5 → R1/R3: ARXML system & software descriptions, S2S mapping, service-discovery manifest, IDS allowlist | R2 (system ARXML); R1 (vehicle matrix) | `SYS.3` / `SWE.2` | DB/ARXML consistency check and S2S ITP; prevents signal-to-service semantic mismatch |
| IC-10 | Hardware, silicon lifecycle & manufacturing | R4 → R2/R1: safety manual, FMEDA, FIT, errata, part-change notifications (PCN), end-of-life notice, temperature/voltage envelope. R3 → R2: PCB/module FMEA, component derating | R4 (element data); R2 (selection) | `HWE` / sourcing | Validated part-usage checklist; prevents unannounced silicon revision breaking safety mechanisms |
| IC-11 | EOL, calibration & serial traceability | R1 → R2: EOL acceptance limits, calibration parameter bounds, VIN/serial-to-software mapping rules. R2 → R1: EOL station spec, test vectors, flash/calibration/key-injection log, yield & escape report | R1 (line acceptance); R2 (station) | EOL / SOP | EOL traceability record linking VIN → part serial → SW hash → RXSWIN; prevents wrong calibration and unrecorded software mixes |
| IC-12 | Field diagnostics, incident & ASPICE CAP | R1 → suppliers: DFC/IDS event schema, field-return and vulnerability SLA *(assumption)*, ASPICE 4.1 target capability level per process *(illustrative acquisition target: CL2/CL3 for SYS/SWE)*. Suppliers → R1: field failure analysis, CAP assessment report, potential analysis, corrective-action plan | R1 (acquirer) | Sourcing / series production | ACQ.4 monitoring record + closed field-return 8D-style report; prevents silent safety/cyber escapes and capability drift |

**Change-control clause common to all contracts.** Any change to assumptions of use, silicon revision, compiler/toolchain, scheduler, partition boundary, diagnostic number, key hierarchy, software build contributing to a type-approved function or calibration affecting a safety goal requires a bilateral impact assessment before release, with R1 as the single approval authority for the item/vehicle effect and an RXSWIN impact decision under IC-05.

---

## 7. Failure-point ownership table

Each row is a concrete way the 153-entry architecture can fail at a supply-chain seam. "First detector" is the role most likely to observe the defect before it reaches the field.

| # | Failure point | Typical IDs / domains | First detector | Accountable (A) | Corrective owner(s) | Escalation gate | Required closure evidence |
|---|---|---|---|---|---|---|---|
| FP-01 | Vehicle-level ASIL or FTTI left *(illustrative)* instead of HARA-approved | All D1–D8; `ECU-CH-*`, `ECU-PT-*` | R1 safety authority | R1 | R1 + R2 | `SYS.1` sign-off | Approved HARA + safety goals + FTTI allocation |
| FP-02 | SEooC assumptions of use not verified against actual host context | `ECU-PT-CMU`, `ECU-AD-FR`, `ECU-AD-LID`, `ECU-IF-TEL`, `ZCU-*` (R4/R3 content) | R2 integrator | R1 (item acceptance) / R2 (system) | R2 + R3/R4 | `ITP` / safety case | Signed assumption-closure matrix + deviation safety argument |
| FP-03 | Distributor changes compiler or scheduling context and forwards original certificate | G5-origin SWCs moved to G2/G3 | R5 auditor / R2 CAP review | R2 or R5 (as distributor) | R5 + R2 | Release gate | Distributor delta assessment + re-run WCET/FFI/UTP |
| FP-04 | Cross-supplier dependent failure (common power, clock, sensor, CAN FD gateway) | D1/D2/D3 arbitration; `ZCU-*`, `HPC-CENTRAL` | R1 DFA review | R1 | R1 + all affected R2/R3 | `SYS.2` DFA gate | Item-level DFA with independence argument (ISO 26262-9 Cl. 7) |
| FP-05 | FFI breach: QM cockpit guest or burst Ethernet traffic interferes with ASIL-D zone partition | `HPC-COCKPIT`, `ZCU-*`, `ECU-NW-SW` | R2 integration test | R2 (host) / R1 (policy) | R2 + R5 + R4 | `ARCH`/`ITP` | FFI evidence + rate-limit/MPU/hypervisor test report |
| FP-06 | WCET overrun after adding SWC to shared HPC/ZCU | `HPC-ADAS`, `HPC-CENTRAL`, `ZCU-*` | R5 timing measurement | R2 | R2 + R5 | `SWE.2`/`ITP` | Updated WCET, schedulability and CPU/DDR budget sign-off |
| FP-07 | Component TARA interface missing (telematics, UWB key, OTA client, sensor spoofing) | `ECU-IF-TEL`, `ECU-IF-DKEY`, `ECU-SY-OTA`, `ECU-AD-*` | R1 CSMS/TARA review | R1 (vehicle TARA) | R2/R3/R5 | SIA / CSMS certification | Signed SIA + component TARA merged into item TARA |
| FP-08 | Vulnerability disclosed in supplier software or silicon; no downstream notification | Any R3/R4/R5 element | R1 CSMS / external PSIRT | R1 (CSMS) | R1 + supplier + R4 | CSMS incident | Vulnerability handling record, risk assessment, campaign decision |
| FP-09 | OTA package changes type-approval-relevant software without RXSWIN impact assessment | `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-EN-OBC`, `ECU-CH-ESC`, `ECU-AD-ADS` | R1 SUMS review | R1 | R1 + R2 + approval authority | UN R156 01 §7.1.4 / campaign | Updated RXSWIN register or documented no-impact assessment + extension filing |
| FP-10 | RXSWIN not readable on OBD/DoIP or mismatched with installed software | `ECU-SY-DCM`, `ECU-NW-DIAG`, all A/B hosts | R1 EOL / technical service | R1 | R2 + R5 | Type approval / EOL | UDS DID readback vs signed manifest and RXSWIN register |
| FP-11 | Duplicate or ambiguous DID / RID / DTC allocation across suppliers | `ECU-SY-DCM`, `ECU-SY-DEM`, D1–D8 | R2 integration / R1 diagnostics authority | R1 | R2 + R5 | Diagnostics freeze | Vehicle-wide diagnostic database with unique numeric allocation |
| FP-12 | Unsafe diagnostic routine control via `0x27` only where `0x29` Authentication required | Actuator calibration, OTA, key provisioning | R1 CSMS audit | R1 | R2 + R5 | CSMS / `ITP` | Negative-test evidence for unauthenticated `0x2E`/`0x31`/`0x34` requests |
| FP-13 | DoIP routing activation or firewall rule misconfigured; tester reaches safety actuator | `ECU-NW-CGW`, `ECU-NW-FW`, `ECU-NW-DIAG`, `ZCU-*` | R2 ITP / R1 CSMS | R1 (policy) / R2 (implementation) | R2 + R5 | CSMS / `ITP` | Allowlist, TLS and routing-activation penetration test report |
| FP-14 | Wrong or unsigned calibration written at EOL; serial-to-SW traceability broken | `ECU-PT-*`, `ECU-CH-*`, `ECU-EN-*`, `ZCU-*` | R1 EOL station | R1 | R2 + R1 plant | EOL / SOP | EOL flash log + signed calibration DID + VIN/serial/SW/RXSWIN record |
| FP-15 | HSM key provisioning divergence between prototype, pre-series and series | `ECU-SY-HSM`, `ECU-SY-PKI`, `ECU-SY-BOOT`, all HSM hosts | R1 PKI / EOL audit | R1 | R1 + R2 + R4 | EOL / CSMS | Key-injection audit + measured-boot confirmation |
| FP-16 | S2S / ARXML semantic mismatch (units, byte order, E2E profile, SecOC freshness) | CP sensors/actuators → AP HPC (`ZCU-*`, `HPC-*`) | R2 S2S ITP | R2 | R2 + R5 + R3 | `SWE.2`/`ITP` | ARXML consistency report + E2E/SecOC negative tests |
| FP-17 | SOTIF / ODD limitation of intended functionality treated as supplier algorithm bug | `ECU-AD-ADS`, `ECU-AD-SF`, `ECU-AD-DMS`, `ECU-AD-RC` | R1 SOTIF validation | R1 | R1 + R2 + R5 | ISO 21448:2022 validation | ODD taxonomy, scenario validation and residual-risk acceptance |
| FP-18 | Silicon revision or PCN withdraws safety mechanism assumed in FMEDA | Any R4-supplied MCU/SoC/AFE | R4 PCN / R2 sourcing | R2 (part selection) / R1 (item impact) | R4 + R2 + R1 | Change-control gate | FMEDA delta + item DFA/FMEA re-run + release re-approval |
| FP-19 | Toolchain / compiler misbehaviour unqualified; MISRA/CERT deviations unexplained | `SWE.3`/`UTP` across D1–D8 | R5 / R2 tool audit | R2 or R5 (chain owner) | R5 + R2 | `UTP` / safety case | Tool confidence / qualification report + static-analysis waiver ledger |
| FP-20 | Field diagnostic black box: suppliers cannot decode freeze frame or EDR trigger | `ECU-SY-EDR`, `ECU-SY-VHM`, `ECU-SY-SOC`, D1–D8 | R1 field service | R1 | R1 + R2 + R3 | Field incident | Agreed DFC/EDR schema (IC-12) + field-return analysis report |
| FP-21 | Supplier process capability decays after award (ASPICE 4.1 CAP shortfall) | R2/R3/R5 across all domains | R1 ACQ.4 monitoring | R1 (or R2 as acquirer) | Supplier + acquirer | Sourcing / SOP | Potential analysis, CAP assessment and corrective-action closure |
| FP-22 | SBOM or open-source licence defect blocks release or hides a known vulnerability | HPC, cockpit, telematics, OTA stack | R1 SBOM / CSMS | R1 | R2 + R5 | Release / campaign | Complete SBOM, vulnerability scan and licence-clearance record |

---

## 8. Supply-chain work-product and approval flow (Mermaid)

### 8.1 Flowchart — from OEM item authority to supplier evidence and type approval

```mermaid
flowchart TD
  OEM["R1 OEM vehicle authority"] --> HARA["Item HARA and safety goals WP-01"]
  OEM --> TARA["Vehicle TARA and CSMS policy WP-12 WP-14"]
  OEM --> SUMS["SUMS and RXSWIN register WP-16 WP-17"]
  HARA --> SICD["Safety interface control IC-01"]
  TARA --> SIA["Cybersecurity interface agreement IC-03"]
  SUMS --> UPD["Update and RXSWIN declaration IC-05"]
  SICD --> T1["R2 Tier-1 system integrator"]
  SIA --> T1
  UPD --> T1
  T1 --> TSC["TSR FSR FMEA FTA DFA FFI WP-04 WP-05 WP-07 WP-08"]
  T1 --> T2["R3 Tier-2 module supplier"]
  T1 --> SEMI["R4 semiconductor vendor"]
  T1 --> SW["R5 software service provider"]
  T2 --> SEOOC1["Module SEooC manual and FMEDA WP-09"]
  SEMI --> SEOOC2["Silicon SEooC manual and FIT WP-09"]
  SW --> SWP["SWC WCET UDS stack and ASPICE evidence WP-19 WP-21 WP-25"]
  SEOOC1 --> VERIFY["R2 assumption verification and integration ITP WP-10"]
  SEOOC2 --> VERIFY
  SWP --> VERIFY
  TSC --> VERIFY
  VERIFY --> CASE["R2 supplier safety and cyber case"]
  CASE --> ACC["R1 acceptance and confirmation review WP-11"]
  ACC --> EOL["EOL flash calibration key injection and traceability WP-27 WP-28"]
  ACC --> TA["Type approval authority CSMS SUMS RXSWIN WP-14 WP-16 WP-17"]
  EOL --> FIELD["Field diagnostics IDS VHM EDR and recall WP-29"]
  TA --> FIELD
  FIELD --> SUMS
```

### 8.2 Sequence — SEooC, TARA, SUMS/RXSWIN, EOL and field closure

```mermaid
sequenceDiagram
  participant R1 as "R1 OEM"
  participant R2 as "R2 Tier-1 integrator"
  participant R3 as "R3 Tier-2 module supplier"
  participant R4 as "R4 semiconductor vendor"
  participant R5 as "R5 software service provider"
  participant TA as "Approval authority"
  R1->>R2: "Item HARA FSR FTTI TARA summary SIA and SICD"
  R2->>R3: "Component safety goals interface control and SIA"
  R2->>R4: "Operating envelope and safety-manual request"
  R2->>R5: "SWC requirements budget DID RID DTC map and ASPICE target"
  R4-->>R2: "SEooC safety manual hardware FMEDA FIT and errata"
  R3-->>R2: "Module SEooC manual component TARA and FMEA"
  R5-->>R2: "SWC WCET UDS implementation SBOM and ASPICE evidence"
  R2->>R2: "Verify assumptions run DFA FFI FMEA FTA and ITP"
  R2-->>R1: "Supplier safety and cyber case with deviation ledger"
  R1->>R1: "Accept assumptions consolidate item DFA and RXSWIN register"
  R1->>TA: "CSMS SUMS vehicle type approval and RXSWIN evidence"
  TA-->>R1: "Approval or request for extension under UN R156 01 series"
  R1->>R2: "Approved EOL acceptance limits calibration and key policy"
  R2->>R3: "Series release build hash and EOL test vectors"
  R2-->>R1: "VIN serial SW hash and RXSWIN EOL traceability log"
  R1->>R2: "Field incident or vulnerability query under IC-12"
  R2->>R3: "Field failure analysis and corrective action"
  R2-->>R1: "DFC freeze frame EDR evidence and update impact assessment"
  R1->>TA: "Type approval extension filing if RXSWIN affected"
```

---

## 9. Reality cross-check (2026-12-26)

| Assumption in circulation | Reality check from primary sources | Consequence for this matrix |
|---|---|---|
| "The supplier that certifies the ECU owns its ASIL" | ISO 26262-2:2018 places functional-safety management and supplier-relation requirements on the OEM; ISO 26262-3:2018 HARA and safety goals are item-level | R1 is **A** for HARA/safety goals/CSMS/SUMS; suppliers are **R** for their allocated slice |
| "A safety manual transferred with the part closes the SEooC" | ISO 26262-8:2018 SEooC assumptions of use must be verified in the actual item context; ISO 26262-8 distributed-development interfaces require controlled evidence exchange | WP-10 assumption-verification report and IC-02 distributor delta are mandatory |
| "A Tier-1 ASPICE certificate covers its Tier-2 and software suppliers" | ASPICE 4.1 capability is assessed per process in a defined scope; no consolidated company level exists, and ACQ.4/ACQ.15 put supplier monitoring and qualification on the acquirer | R1 and R2 each run acquisition/monitoring for their own direct suppliers (WP-25) |
| "UN R155/R156 compliance is a supplier deliverable" | UN R155 [2025/5] CSMS and UN R156 01 series SUMS are vehicle-manufacturer approval obligations; RXSWIN is defined by the vehicle manufacturer (UN R156 §2.2), readable via OBD (§7.2.1.2), with an auditable software register (§7.1.2.3) and per-approval assignment / update rules (§7.1.1.3, §7.1.4) | R1 is **A** for WP-14/WP-16/WP-17; suppliers supply WP-18 declarations and signed packages |
| "If an OTA does not change vehicle function, no approval action is needed" | Under UN R156 01 series (in force 2026-06-04), the vehicle manufacturer must assign an RXSWIN for each relevant UN Regulation No. X approval updated and assess impact on all RXSWIN-bearing approvals before deploying updates to registered vehicles | R1 runs the SUMS impact assessment for every campaign; no supplier may self-authorise deployment |
| "AUTOSAR CP and AP are separate supplier worlds" | AUTOSAR R26-11 Foundation ensures interoperability, and AP provides Signal-to-Service Translation (S2S) to connect CP signal processing with AP SOA; methodology work products span both platforms | IC-09 makes R2 the ARXML/S2S integration owner; R5 implements to R2's interface control |
| "UN R157 and SOTIF are ADAS-supplier responsibilities" | UN R157 Rev.1 type approval and ISO 21448:2022 ODD/residual-risk acceptance are vehicle-level; supplier sensor/algorithm evidence is an input | R1 is **A** for D3 item HARA/SOTIF/ODD/MRM |
| "Diagnostics numbering can be left to each ECU supplier" | ISO 14229-1:2026 (4th edition, 2026-06-05) defines UDS services but not vehicle-unique DID/RID/DTC allocation; `0x27` SecurityAccess and `0x29` Authentication coexist | R1 owns the vehicle diagnostic namespace (WP-21/WP-22) |
| "Handbook ASIL/FTTI/DTC/WCET numbers are approved" | Every unsourced numeric value in `D1..D8` dossiers is marked *(illustrative)* / *(assumption)* pending OEM HARA, TARA, timing and thermal calibration | R1 sign-off closes WP-01/WP-12/WP-19/WP-21 before SOP |
| "Semiconductor safety capability equals system safety" | Silicon SEooC safety mechanisms are valid only under the vendor's stated assumptions and usage envelope, with FIT/FMEDA as inputs to hardware FMEA and DFA | R4 is **A/R** for its element manual only; R2 verifies integration, R1 accepts item risk |

**Standard-currency ledger (accessed 2026-12-26).** ISO 26262-2:2018 and ISO 26262-8:2018 remain published while ISO/DIS 26262-2 and ISO/DIS 26262-8 are in the DIS enquiry stage; ISO/SAE 21434:2021 remains published with ISO/SAE AWI 21434 (Edition 2) registered; AUTOSAR R26-11 (2026-12-01) is current; Automotive SPICE 4.1 (2026-08-24) is current; UN R155 [2025/5] (Supplement 3 in force 2025-01-10), UN R156 01 series (in force 2026-06-04) and UN R157 Rev.1 govern type approval; ISO 24089:2023 (+ Amd 1:2024) governs software-update engineering; ISO 14229-1:2026 supersedes the 2020 edition; ISO 21448:2022 supersedes the withdrawn ISO/PAS 21448:2019. *(No obligation to adopt unpublished DIS/AWI drafts; track them as forward-looking change triggers in IC-10/IC-12.)*

---

## 10. References (primary public sources, accessed 2026-12-26)

1. `[S01]` ISO 26262-2:2018 — Road vehicles, functional safety, Part 2: Management of functional safety (organisational/project safety management, relations with suppliers, distributor duties): https://www.iso.org/standard/68384.html — accessed 2026-12-26.
2. `[S02]` ISO/DIS 26262-2 — Draft International Standard in enquiry phase, successor to ISO 26262-2:2018: https://www.iso.org/standard/90021.html — accessed 2026-12-26.
3. `[S03]` ISO 26262-3:2018 — Concept phase (item definition, HARA, safety goals, functional safety concept): https://www.iso.org/standard/68385.html — accessed 2026-12-26.
4. `[S04]` ISO 26262-4:2018 — Product development at the system level (TSR, technical safety concept, system integration and testing): https://www.iso.org/standard/68386.html — accessed 2026-12-26.
5. `[S05]` ISO 26262-7:2018 — Production, operation, service and decommissioning (EOL, field observation and service): https://www.iso.org/standard/68389.html — accessed 2026-12-26.
6. `[S06]` ISO 26262-8:2018 — Supporting processes (interfaces within distributed developments, safety-requirement management, configuration/change management, verification, tool confidence, software-component qualification, proven in use, SEooC): https://www.iso.org/standard/68390.html — accessed 2026-12-26.
7. `[S07]` ISO/DIS 26262-8 — Draft International Standard in enquiry phase, successor to ISO 26262-8:2018: https://www.iso.org/standard/90027.html — accessed 2026-12-26.
8. `[S08]` ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses (ASIL decomposition Clause 5.4.9 / Figure 2, coexistence, dependent failures, safety analyses): https://www.iso.org/standard/68391.html — accessed 2026-12-26.
9. `[S09]` ISO/SAE 21434:2021 — Road vehicles, cybersecurity engineering (supplier interface agreement Clause 5, TARA Clause 15, CSMS alignment): https://www.iso.org/standard/70918.html — accessed 2026-12-26.
10. `[S10]` ISO/SAE AWI 21434 (Edition 2) — Registered revision project that will replace ISO/SAE 21434:2021: https://www.iso.org/standard/95437.html — accessed 2026-12-26.
11. `[S11]` ISO/PAS 5112:2022 — Road vehicles, guidelines for auditing cybersecurity engineering (CSMS audit evidence across the supply chain): https://www.iso.org/standard/80840.html — accessed 2026-12-26.
12. `[S12]` ISO 24089:2023 (en) — Road vehicles, software update engineering (SUMS-aligned organisational and project processes, campaign and vehicle configuration): https://www.iso.org/obp/ui?_escaped_fragment_=iso%3Astd%3Aiso%3A24089%3Aed-1%3Av1%3Aen — accessed 2026-12-26.
13. `[S13]` VDA QMC — Automotive SPICE 4.1 Process Reference Model / Process Assessment Model (released 2026-08-24; 32 processes, capability levels 0–5, nine process attributes): https://vda-qmc.de/wp-content/uploads/2026/09/Automotive-SPICE-PAM-v41.pdf — accessed 2026-12-26.
14. `[S14]` VDA QMC — Automotive SPICE publications index and capability-dimension overview: https://vda-qmc.de/en/automotive-spice/automotive-spice-veroeffentlichungen · https://vda-qmc.de/en/automotive-spice — accessed 2026-12-26.
15. `[S15]` VDA QMC — Automotive SPICE Guideline 2.1 (section 1.3.3 target capability level; ACQ.4 supplier monitoring): https://vda-qmc.de/wp-content/uploads/2026/03/ASPICE_BGB_2.1_Yellow-Volume_final-2.pdf — accessed 2026-12-26.
16. `[S16]` AUTOSAR — Classic Platform (application / RTE / BSW, methodology and work products, current R26-11): https://www.autosar.org/standards/classic-platform — accessed 2026-12-26.
17. `[S17]` AUTOSAR — Adaptive Platform (ARA, SOA, Signal-to-Service Translation connecting CP signals to AP services, current R26-11): https://www.autosar.org/standards/adaptive-platform — accessed 2026-12-26.
18. `[S18]` AUTOSAR — Release R26-11 announcement (published 2026-12-01) and Foundation Release Overview R26-11 (CP / AP / Foundation interoperability): https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available · https://autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_TR_ReleaseOverview.pdf — accessed 2026-12-26.
19. `[S19]` AUTOSAR — Methodology for Adaptive Platform (analysis, architecture and design, system development, software development, integration and deployment work products): https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_TR_Methodology.pdf — accessed 2026-12-26.
20. `[S20]` UNECE — UN Regulation No. 155 [2025/5] (cybersecurity and CSMS, Annex 5 threat/mitigation catalogue, supply-chain and post-market duties): https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng/pdf — accessed 2026-12-26.
21. `[S21]` UNECE — UN Regulation No. 156 (software update and SUMS; §2.2 RXSWIN definition, §7.1.2.3 auditable register, §7.2.1.2 OBD readability): https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update · https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf — accessed 2026-12-26.
22. `[S22]` UNECE — ECE/TRANS/WP.29/2025/142, proposal for 01 series of amendments to UN R156 (§7.1.1.3 per-approval RXSWIN; §7.1.4 precondition for updating registered vehicles): https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf — accessed 2026-12-26.
23. `[S23]` UNECE — ECE/TRANS/WP.29/GRVA/2026/5, proposal for amendments to the UN R156 interpretation document (SUMS impact assessment and RXSWIN update decision): https://unece.org/sites/default/files/2025-12/ECE-TRANS-WP.29-GRVA-2026-05e.pdf — accessed 2026-12-26.
24. `[S24]` UNECE — ECE/TRANS/WP.29/GRVA/2025/28, justification for mandatory RXSWIN in UN R156 01 series: https://unece.org/sites/default/files/2025-05/ECE-TRANS-WP.29-GRVA-2025-28e.pdf — accessed 2026-12-26.
25. `[S25]` UNECE — UN Regulation No. 157 Rev.1 (01 series of amendments, ALKS / transition demand / MRM type approval): https://unece.org/sites/default/files/2025-06/R157r1e.pdf — accessed 2026-12-26.

---

## 11. Role-tag taxonomy and handoff cross-reference

The companion [SDV_SUPPLY_CHAIN_ROLE_TAGS.md](./SDV_SUPPLY_CHAIN_ROLE_TAGS.md) operationalises this matrix as a machine-readable role-tag taxonomy (`RT-R1-OEM`, `RT-R2-T1`, `RT-R3-T2`, `RT-R4-SEMI`, `RT-R5-SWSVC`) with `:ITEM` / `:HOST` / `:ELEM` / `:DIST` scope qualifiers, a 172-entry role-tag index covering all 153 canonical IDs plus the 19 `(proposed)` IDs of [missing-ecu-discovery.md §2.1](../book/01d-domain-ecu-vmodel/audits/missing-ecu-discovery.md), per-domain RACI, and the `FP-01`..`FP-22` / `IC-01`..`IC-12` handoff ledgers. The summary below stays consistent with §1-§10 and never changes an existing A assignment.

### 11.1 Role tags and V-Model ownership summary

| Role tag | Function | Sole A scope | V-Model levels with decisive ownership |
|---|---|---|---|
| `RT-R1-OEM` | OEM / vehicle manufacturer | `:ITEM` (HARA, safety goals, item DFA, TARA, CSMS, SUMS, RXSWIN, DID/RID/DTC namespace, ATP acceptance) | `DOM`, `SYS.1`, `SYS.2` (item TSC/DFA), `ATP`, `STP` (item acceptance) |
| `RT-R2-T1` | Tier-1 integrator | `:HOST` (system TSC/FFI/DFA/WCET/ITP), `:ELEM` (integrated-system SEooC), `:DIST` (distributor delta) | `SYS.2`, `HWE` (integration), `SWE.2`, `ITP`, `STP` (supplier system test) |
| `RT-R3-T2` | Tier-2 module supplier | `:ELEM` (module SEooC Safety Manual, component FMEDA/TARA) | `HWE`, `SWE.3`, `SWE.4`, `UTP` |
| `RT-R4-SEMI` | Semiconductor vendor | `:ELEM` (silicon SEooC Safety Manual, FMEDA/FIT, errata/PCN) | `HWE`, `SWE.3`, `UTP` |
| `RT-R5-SWSVC` | Software service company | `:ELEM` (SW SEooC, SWC/UDS/OTA/middleware element), `:DIST` (ISO 26262-2 distributor) | `SWE.1`, `SWE.2`, `SWE.3`, `SWE.4`, `UTP` |

### 11.2 172-entry index distribution

| Index slice | Count | Authoritative source |
|---|---|---|
| Canonical IDs | 153 | [COVERAGE_MANIFEST.md](../book/01d-domain-ecu-vmodel/ecus/COVERAGE_MANIFEST.md) |
| Proposed IDs marked `(proposed)` | 19 | [missing-ecu-discovery.md §2.1](../book/01d-domain-ecu-vmodel/audits/missing-ecu-discovery.md) |
| Total role-tagged IDs | 172 | [SDV_SUPPLY_CHAIN_ROLE_TAGS.md §2](./SDV_SUPPLY_CHAIN_ROLE_TAGS.md) |
| `RT-R1-OEM` / `RT-R2-T1` / `RT-R3-T2` / `RT-R4-SEMI` / `RT-R5-SWSVC` execution leads | 8 / 75 / 72 / 2 / 15 | [SDV_SUPPLY_CHAIN_ROLE_TAGS.md §2.1](./SDV_SUPPLY_CHAIN_ROLE_TAGS.md) |
| `RT-R1-OEM:ITEM` item-accountable entries | 172 | [SDV_SUPPLY_CHAIN_ROLE_TAGS.md §2](./SDV_SUPPLY_CHAIN_ROLE_TAGS.md) |

### 11.3 Failure-point and contract handoff digest

Full per-row evidence artefacts, counterpart tags and gates are in [SDV_SUPPLY_CHAIN_ROLE_TAGS.md §4](./SDV_SUPPLY_CHAIN_ROLE_TAGS.md). The accountable role split at every seam is:

| ID range | Accountable role tags | Governing evidence |
|---|---|---|
| `FP-01`, `FP-04`, `FP-07`..`FP-12`, `FP-14`, `FP-15`, `FP-17`, `FP-20`..`FP-22` | `RT-R1-OEM:ITEM` | Approved HARA, item DFA, SIA/CSMS, RXSWIN register, diagnostic database, EOL and field records |
| `FP-02`, `FP-05`, `FP-06`, `FP-13`, `FP-16`, `FP-18` | `RT-R2-T1:HOST` | Assumption-closure matrix, FFI/WCET/S2S/penetration-test reports, FMEDA delta |
| `FP-03`, `FP-19` | `RT-R5-SWSVC:DIST` / `:ELEM` | Distributor delta assessment, re-run WCET/FFI/UTP, tool qualification and waiver ledger |
| `IC-01`, `IC-03`..`IC-08`, `IC-11`, `IC-12` | `RT-R1-OEM:ITEM` | Signed SICD/SIA, key traceability, RXSWIN register, diagnostic conformance ITP, FFI/DFA closure, EOL and ACQ.4 records |
| `IC-09` | `RT-R2-T1:HOST` | DB/ARXML consistency check and S2S ITP (AUTOSAR R26-11) |
| `IC-10` | `RT-R4-SEMI:ELEM` | Validated part-usage checklist, silicon safety manual, FMEDA/FIT, PCN and EOL notice |
| `IC-02` (element manual) | `RT-R3-T2:ELEM` (or `RT-R4-SEMI:ELEM` / `RT-R5-SWSVC:ELEM`) | Unmodified SEooC Safety Manual, assumptions of use, FMEDA and distributor delta assessment |

**Reality cross-check and primary sources.** See [SDV_SUPPLY_CHAIN_ROLE_TAGS.md §Reality Cross-Check and §References](./SDV_SUPPLY_CHAIN_ROLE_TAGS.md) for the 2026-12-26 primary-source ledger covering ISO 26262-2/-9, ISO/SAE 21434, Automotive SPICE 4.1, AUTOSAR R26-11 and UN R156 01 series; matrix §9-§10 remain authoritative for the work-product matrix itself.

---
*End of supply-chain responsibility and work-product matrix.*
