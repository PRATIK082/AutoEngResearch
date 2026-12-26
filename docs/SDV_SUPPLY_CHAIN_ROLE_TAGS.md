# SDV Supply-Chain Role-Tag Taxonomy, 172-Entry Index and Handoff Assignment

**Status:** Active companion to [SDV_SUPPLY_CHAIN_RESPONSIBILITY_MATRIX.md](./SDV_SUPPLY_CHAIN_RESPONSIBILITY_MATRIX.md) (2026-12-26 evidence cutoff)  
**Branch:** `research/complete-ecu-vcycle-and-architecture`  
**Scope:** Role tags `RT-R1-OEM` .. `RT-R5-SWSVC`; V-Model levels `DOM`, `SYS.1`, `SYS.2`, `HWE`, `SWE.1`..`SWE.4`, `ATP`, `STP`, `ITP`, `UTP`; 153 canonical IDs + 19 proposed IDs = 172 entries; `FP-01`..`FP-22` and `IC-01`..`IC-12` handoffs  
**Baseline:** [153-entry master catalogue](../book/01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [COVERAGE_MANIFEST.md](../book/01d-domain-ecu-vmodel/ecus/COVERAGE_MANIFEST.md) · [missing-ecu-discovery.md §2-§3](../book/01d-domain-ecu-vmodel/audits/missing-ecu-discovery.md) · [responsibility matrix](./SDV_SUPPLY_CHAIN_RESPONSIBILITY_MATRIX.md) · [G1-G5 gates](./SDV_ZONAL_ECU_RESEARCH_SCOPE.md) · [V-Model protocol](./SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md)

---

## 1. Role-tag taxonomy (R1-R5)

Role tags make the five statutory supply-chain functions machine-readable across dossiers, work products, interface contracts and failure points. A tag names a **function**, not a corporate entity; two functions may be performed inside one legal entity but the tags remain distinct. Every tag is paired with a **scope qualifier** so that the single-accountability rule of the matrix is never blurred:

| Role tag | Function | Scope qualifiers | Primary normative basis | What it may never sign as A |
|---|---|---|---|---|
| `RT-R1-OEM` | OEM / vehicle manufacturer | `:ITEM` (item/vehicle A, sole holder) | ISO 26262-2:2018 Cl. 5, ISO 26262-3:2018, ISO/SAE 21434:2021 Cl. 5/15, UN R155 [2025/5], UN R156 01 series | Supplier element safety case, supplier host proof |
| `RT-R2-T1` | Tier-1 integrator | `:HOST` (host integration A), `:ELEM` (integrated-system SEooC), `:DIST` (distributor delta) | ISO 26262-2:2018 Cl. 6/7, -4:2018, ASPICE 4.1 SYS.1-SYS.4, ISO/SAE 21434 Cl. 5 | Vehicle HARA/safety goals, RXSWIN, CSMS/SUMS approval |
| `RT-R3-T2` | Tier-2 module supplier | `:ELEM` (module SEooC A), `:DIST` when redistributing | ISO 26262-8:2018 Cl. 16, -5:2018, ASPICE 4.1 SWE.1-SWE.4 | Item DFA, vehicle diagnostic namespace, type-approval impact |
| `RT-R4-SEMI` | Semiconductor vendor | `:ELEM` (silicon/SEooC A) | ISO 26262-5:2018, -8:2018 Cl. 16, silicon safety manual and FMEDA | System FFI/WCET, partition scheduling, RXSWIN |
| `RT-R5-SWSVC` | Software service company | `:ELEM` (SW SEooC A), `:DIST` (ISO 26262-2 distributor) | ISO 26262-2:2018 Cl. 7, -6:2018, -8:2018, ASPICE 4.1 SWE.1-SWE.4, ACQ.4 | OEM HARA/TARA/CSMS/SUMS, vehicle safety case, type approval |

**Tag grammar.** `RT-<R#>-<ROLE>[:<SCOPE>]` for an accountable scope; plain `RT-<R#>-<ROLE>` for an executing/consulted role. `FP-##` and `IC-##` rows always name exactly one primary accountable tag per artefact plus an optional counterpart tag for a distinct host or element artefact.

### 1.1 Concrete work-product ownership per V-Model level

The table assigns the concrete work product(s) at each level, its ASPICE 4.1 process anchor and the single **A** scope. `R` denotes execution of the named product; `C`/`I` denote consultation/input or baseline receipt as in matrix §1.2. Item-level safety, cybersecurity and update authority stays with `RT-R1-OEM:ITEM` at every level.

| Level | ASPICE 4.1 | Concrete work products | Normative anchor | Accountable tag (A) | R / C / I split |
|---|---|---|---|---|---|
| DOM | SYS.1 | Item definition, ODD, D1-D8 domain allocation, G1-G5 placement decision, cross-domain DFA perimeter | ISO 26262-3:2018; ISO 21448:2022 | RT-R1-OEM:ITEM | R2 drafts domain architecture; R3/R4/R5 C |
| SYS.1 | SYS.2 | HARA, safety goals, FSR, item TARA, supplier interface agreement (SIA) input, WP-01/02/03/12/14 | ISO 26262-3:2018; ISO/SAE 21434 Cl. 15 | RT-R1-OEM:ITEM | R2 R (system requirements); R3/R4/R5 C |
| SYS.2 | SYS.3 | TSC/TSR, system FMEA/FTA, item DFA, FFI partition policy, DID/RID/DTC namespace, WP-04/05/07/08/21/22 | ISO 26262-4:2018; -9 Cl. 5.4.9/6/7; ISO 14229-1:2026 | RT-R1-OEM:ITEM (TSC/DFA/DID); RT-R2-T1:HOST (system FFTA/FFI) | R2 R; R3/R4/R5 C; R4 C on isolation primitives |
| HWE | SYS.2 / SWE.2 | Hardware requirements and architecture, board/module FMEA, silicon FMEDA/FIT, SEooC Safety Manual and assumptions of use, PCN/errata, WP-06/09/10/24 | ISO 26262-5:2018; -8 Cl. 16; IC-02/IC-10 | RT-R2-T1:HOST (integrated hardware); RT-R3-T2:ELEM / RT-R4-SEMI:ELEM (element manual) | R2 R on integration; R1 C/A on assumption acceptance; R5 I |
| SWE.1 | SWE.1 | Software requirements specification, software safety requirements, diagnostic implementation spec, UCM/OTA candidate requirements | ISO 26262-6:2018; ASPICE 4.1 SWE.1; IC-06 | RT-R1-OEM:ITEM (vehicle diagnostic/safety policy); RT-R2-T1:HOST (system SRS); RT-R5-SWSVC:ELEM (contractual SW SRS) | R5 R; R3 C/R for module firmware; R4 C |
| SWE.2 | SWE.2 | Software architecture, partition/scheduling, WCET and CPU/DDR/NPU budgets, AUTOSAR CP/AP and S2S ARXML, FFI/SecOC/E2E profiles, WP-19/20/23 | ISO 26262-6:2018; ASPICE 4.1 SWE.2; AUTOSAR R26-11; IC-07/08/09 | RT-R1-OEM:ITEM (FTTI/budget policy); RT-R2-T1:HOST (host SW architecture and WCET proof) | R5 R (SWC architecture); R3 C/R; R4 C (core/accelerator limits) |
| SWE.3 | SWE.3 | Detailed software design, MISRA/CERT-oriented C or model-based code, BSW/RTE/AP middleware config, tool confidence and qualification, WP-26 | ISO 26262-6:2018; -8 Cl. 11; ASPICE 4.1 SWE.3 | RT-R5-SWSVC:ELEM (contractual SW element); RT-R2-T1:HOST (integration toolchain) | R3 R (module firmware); R4 C (compiler/errata); R1 I |
| SWE.4 | SWE.4 | Unit verification, static analysis, MISRA waiver ledger, structural coverage, unit safety verification, SEooC unit evidence | ISO 26262-6:2018; ASPICE 4.1 SWE.4; IC-02 | RT-R5-SWSVC:ELEM (SW units); RT-R3-T2:ELEM (module units); RT-R4-SEMI:ELEM (silicon test) | R2 A/R for integrated verification chain; R1 I |
| ATP | SYS.5 | Vehicle acceptance test: HARA/safety-goal closure, ODD/SOTIF acceptance, UDS/RXSWIN DID readback, type-approval evidence, WP-11/17 | ISO 26262-4:2018; -8; ISO 21448:2022; UN R156 01 series | RT-R1-OEM:ITEM | R2 R (vehicle integration support); R3/R4/R5 C/I |
| STP | SYS.4 | System verification and validation on bench/HIL/vehicle: FMEA/FTA closure, item DFA, safety case, SIA and CSMS evidence, WP-05/07/11/14 | ISO 26262-4:2018; ISO/SAE 21434; ASPICE 4.1 SYS.4 | RT-R1-OEM:ITEM (item acceptance); RT-R2-T1:HOST (supplier system test) | R3/R4/R5 C/R for element evidence |
| ITP | SYS.4 / SWE.4 | Integration testing: FFI, WCET, S2S/ARXML, DoIP/SOVD, UDS, EOL station integration, SEooC assumption-verification report WP-10 | ISO 26262-4/-6; AUTOSAR R26-11; IC-02/07/08/09/11 | RT-R2-T1:HOST | R5 R (SW integration); R3/R4 C; R1 A on item acceptance |
| UTP | SWE.4 | Unit/component test: SWC unit tests, static analysis, compiler/tool qualification, module and silicon unit/FMEDA verification, WP-26 | ISO 26262-6:2018; -8 Cl. 11; ASPICE 4.1 SWE.4 | RT-R5-SWSVC:ELEM (SW); RT-R3-T2:ELEM (module); RT-R4-SEMI:ELEM (silicon); RT-R2-T1:HOST (chain) | R1 I; supplier CAP evidence to R1 under ACQ.4 |

**Single-A discipline.** Where a row names more than one accountable tag, each tag signs a *different* artefact scope (`:ITEM` vs `:HOST` vs `:ELEM`), never the same document. `RT-R1-OEM:ITEM` is the only tag that can sign vehicle HARA, safety goals, item DFA, CSMS, SUMS, RXSWIN register and type-approval filings.

### 1.2 Role-tag handoff flowchart

```mermaid
flowchart TD
  R1["RT-R1-OEM ITEM HARA TARA SUMS RXSWIN"] -->|"IC-01 IC-03 IC-05"| R2["RT-R2-T1 HOST system TSC FFI WCET ITP"]
  R2 -->|"IC-02 IC-07 IC-09"| R5["RT-R5-SWSVC ELEM SWC ARXML UTP"]
  R2 -->|"IC-02 IC-10"| R3["RT-R3-T2 ELEM module SEooC FMEDA"]
  R2 -->|"IC-02 IC-10"| R4["RT-R4-SEMI ELEM silicon SEooC FIT errata"]
  R5 -->|"distributor delta WP-10"| R2
  R3 -->|"module SEooC manual"| R2
  R4 -->|"silicon safety manual"| R2
  R2 -->|"supplier safety cyber case"| R1
  R1 -->|"IC-11 EOL acceptance"| R2
  R1 -->|"IC-05 campaign decision"| TA["Approval authority CSMS SUMS RXSWIN"]
```

## 2. 172-entry role-tag index

**Index contract.** Every canonical ID is written with its exact string from [COVERAGE_MANIFEST.md](../book/01d-domain-ecu-vmodel/ecus/COVERAGE_MANIFEST.md); every proposed ID is written with its exact string from [missing-ecu-discovery.md §2.1](../book/01d-domain-ecu-vmodel/audits/missing-ecu-discovery.md) and marked `(proposed)`. `Execution lead tag` is the dominant **R** role authoring the dossier; `Item A` is always `RT-R1-OEM:ITEM`; `Element / host A` names the counterpart single-A scope for the dossier's own element or host artefact. `V-Model locus` names the three decisive levels for that entry (all 12 levels are still flowed down via §1.1).

| # | ID | Status | Dom | Gate | V-Model locus | Execution lead tag | Item A | Element / host A | Co-R / C tags | Handoff IC |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `ECU-AD-ACC` | canonical | D3 | G3/G4 | SWE.1>SWE.3>UTP | `RT-R5-SWSVC` | `RT-R1-OEM:ITEM` | `RT-R5-SWSVC:ELEM` | R1, R2, R3 | IC-07, IC-09 |
| 2 | `ECU-AD-ADS` | canonical | D3 | G3/G4 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-07, IC-08, IC-09 |
| 3 | `ECU-AD-BSM` | canonical | D3 | G3/G4 | SWE.1>SWE.3>UTP | `RT-R5-SWSVC` | `RT-R1-OEM:ITEM` | `RT-R5-SWSVC:ELEM` | R1, R2, R3 | IC-07, IC-09 |
| 4 | `ECU-AD-CA` | canonical | D3 | G3/G4 | SWE.1>SWE.3>UTP | `RT-R5-SWSVC` | `RT-R1-OEM:ITEM` | `RT-R5-SWSVC:ELEM` | R1, R2, R3 | IC-07, IC-09 |
| 5 | `ECU-AD-CAM-F` | canonical | D3 | G3/G4 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-03 |
| 6 | `ECU-AD-CAM-R` | canonical | D3 | G3/G4 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-03 |
| 7 | `ECU-AD-CTRL` | canonical | D3 | G3/G4 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-07, IC-08, IC-09 |
| 8 | `ECU-AD-DC` | canonical | D3 | G3/G4 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-07, IC-08, IC-09 |
| 9 | `ECU-AD-DMS` | canonical | D3 | G3/G4 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-03 |
| 10 | `ECU-AD-FR` | canonical | D3 | G3/G4 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-03 |
| 11 | `ECU-AD-LID` | canonical | D3 | G3/G4 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-03 |
| 12 | `ECU-AD-LKA` | canonical | D3 | G3/G4 | SWE.1>SWE.3>UTP | `RT-R5-SWSVC` | `RT-R1-OEM:ITEM` | `RT-R5-SWSVC:ELEM` | R1, R2, R3 | IC-07, IC-09 |
| 13 | `ECU-AD-MAP` | canonical | D3 | G3/G4 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-03 |
| 14 | `ECU-AD-NV` | canonical | D3 | G3/G4 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-03 |
| 15 | `ECU-AD-PA` | canonical | D3 | G3/G4 | SWE.1>SWE.3>UTP | `RT-R5-SWSVC` | `RT-R1-OEM:ITEM` | `RT-R5-SWSVC:ELEM` | R1, R2, R3 | IC-07, IC-09 |
| 16 | `ECU-AD-PLN` | canonical | D3 | G3/G4 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-07, IC-08, IC-09 |
| 17 | `ECU-AD-RC` | canonical | D3 | G3/G4 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-03 |
| 18 | `ECU-AD-SF` | canonical | D3 | G3/G4 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-07, IC-08, IC-09 |
| 19 | `ECU-AD-SVC` | canonical | D3 | G3/G5 | SWE.1>SWE.3>UTP | `RT-R5-SWSVC` | `RT-R1-OEM:ITEM` | `RT-R5-SWSVC:ELEM` | R1, R2, R3 | IC-07, IC-09 |
| 20 | `ECU-AD-TSR` | canonical | D3 | G3/G4 | SWE.1>SWE.3>UTP | `RT-R5-SWSVC` | `RT-R1-OEM:ITEM` | `RT-R5-SWSVC:ELEM` | R1, R2, R3 | IC-07, IC-09 |
| 21 | `ECU-AD-USS` | canonical | D3 | G3/G4 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-03 |
| 22 | `ECU-AD-V2X` | canonical | D3 | G3/G4 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-07, IC-08, IC-09 |
| 23 | `ECU-BD-AMB` | canonical | D4 | G2/G1-cond | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 24 | `ECU-BD-AQ` | canonical | D4 | G2/G1-cond | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 25 | `ECU-BD-BCM` | canonical | D4 | G2/G1-cond | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-07, IC-08, IC-11 |
| 26 | `ECU-BD-CLIM-Z` | canonical | D4 | G2/G1-cond | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-07, IC-08, IC-11 |
| 27 | `ECU-BD-COL` | canonical | D4 | G2/G1-cond | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 28 | `ECU-BD-DCM-FL` | canonical | D4 | G2/G1-cond | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-07, IC-08, IC-11 |
| 29 | `ECU-BD-DCM-FR` | canonical | D4 | G2/G1-cond | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-07, IC-08, IC-11 |
| 30 | `ECU-BD-DCM-RL` | canonical | D4 | G2/G1-cond | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-07, IC-08, IC-11 |
| 31 | `ECU-BD-DCM-RR` | canonical | D4 | G2/G1-cond | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-07, IC-08, IC-11 |
| 32 | `ECU-BD-DOOR` | canonical | D4 | G2/G1-cond | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 33 | `ECU-BD-HLD-L` | canonical | D4 | G2/G1-cond | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 34 | `ECU-BD-HLD-R` | canonical | D4 | G2/G1-cond | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 35 | `ECU-BD-HORN` | canonical | D4 | G2/G1-cond | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 36 | `ECU-BD-HVAC` | canonical | D4 | G2/G1-cond | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-07, IC-08, IC-11 |
| 37 | `ECU-BD-IL` | canonical | D4 | G2/G1-cond | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 38 | `ECU-BD-KICK` | canonical | D4 | G2/G1-cond | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 39 | `ECU-BD-LCM` | canonical | D4 | G2/G1-cond | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-07, IC-08, IC-11 |
| 40 | `ECU-BD-MIRROR` | canonical | D4 | G2/G1-cond | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 41 | `ECU-BD-PEPS` | canonical | D4 | G2/G1-cond | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-07, IC-08, IC-11 |
| 42 | `ECU-BD-PTG` | canonical | D4 | G2/G1-cond | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 43 | `ECU-BD-RLS` | canonical | D4 | G2/G1-cond | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 44 | `ECU-BD-SCM-D` | canonical | D4 | G2/G1-cond | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 45 | `ECU-BD-SCM-P` | canonical | D4 | G2/G1-cond | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 46 | `ECU-BD-SCM-R` | canonical | D4 | G2/G1-cond | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 47 | `ECU-BD-SEAT` | canonical | D4 | G2/G1-cond | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 48 | `ECU-BD-SG` | canonical | D4 | G2/G1-cond | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 49 | `ECU-BD-SRF` | canonical | D4 | G2/G1-cond | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 50 | `ECU-BD-SUNSH` | canonical | D4 | G2/G1-cond | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 51 | `ECU-BD-WIPER` | canonical | D4 | G2/G1-cond | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 52 | `ECU-CH-ABS` | canonical | D2 | G1/G4 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-01, IC-08, IC-11 |
| 53 | `ECU-CH-ARS` | canonical | D2 | G1/G2/G4 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 54 | `ECU-CH-ASUS` | canonical | D2 | G1/G2/G4 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 55 | `ECU-CH-BBW` | canonical | D2 | G1/G4 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-01, IC-08, IC-11 |
| 56 | `ECU-CH-BBW-RED` | canonical | D2 | G1/G4 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-01, IC-08, IC-11 |
| 57 | `ECU-CH-CA` | canonical | D2 | G1/G2/G4 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 58 | `ECU-CH-CAMB` | canonical | D2 | G1/G2/G4 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 59 | `ECU-CH-CDC` | canonical | D2 | G1/G2/G4 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 60 | `ECU-CH-CRASH` | canonical | D2 | G1/G5 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-01, IC-08, IC-11 |
| 61 | `ECU-CH-EBCM` | canonical | D2 | G1/G4 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-01, IC-08, IC-11 |
| 62 | `ECU-CH-EPB` | canonical | D2 | G1/G4 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 63 | `ECU-CH-EPS` | canonical | D2 | G1/G4 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-01, IC-08, IC-11 |
| 64 | `ECU-CH-ESC` | canonical | D2 | G1/G4 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-01, IC-08, IC-11 |
| 65 | `ECU-CH-HSA` | canonical | D2 | G1/G4 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 66 | `ECU-CH-PED` | canonical | D2 | G1/G4 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 67 | `ECU-CH-PED-PROT` | canonical | D2 | G1/G5 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 68 | `ECU-CH-RWS` | canonical | D2 | G1/G2/G4 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 69 | `ECU-CH-SCM` | canonical | D2 | G1/G2/G4 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 70 | `ECU-CH-SRS` | canonical | D2 | G1/G5 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-01, IC-08, IC-11 |
| 71 | `ECU-CH-TCS` | canonical | D2 | G1/G4 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-01, IC-08, IC-11 |
| 72 | `ECU-CH-TPMS` | canonical | D2 | G1/G2/G4 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 73 | `ECU-CH-VDC` | canonical | D2 | G1/G4 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-01, IC-08, IC-11 |
| 74 | `ECU-EN-BTHERM` | canonical | D6 | G1/G2 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-01, IC-04, IC-11 |
| 75 | `ECU-EN-CCM` | canonical | D6 | G1/G2 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-01, IC-04, IC-11 |
| 76 | `ECU-EN-COOLP` | canonical | D6 | G2/G3/G4 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 77 | `ECU-EN-CTHERM` | canonical | D6 | G2/G3/G4 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-01, IC-04, IC-11 |
| 78 | `ECU-EN-DCDC` | canonical | D6 | G1/G2 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-01, IC-04, IC-11 |
| 79 | `ECU-EN-EFUSE` | canonical | D6 | G2/G3/G4 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 80 | `ECU-EN-HEAT` | canonical | D6 | G2/G3/G4 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-01, IC-04, IC-11 |
| 81 | `ECU-EN-IBS` | canonical | D6 | G2/G3/G4 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 82 | `ECU-EN-ISO15118` | canonical | D6 | G1/G2 | SWE.1>SWE.3>UTP | `RT-R5-SWSVC` | `RT-R1-OEM:ITEM` | `RT-R5-SWSVC:ELEM` | R1, R2, R3 | IC-03, IC-09 |
| 83 | `ECU-EN-OBC` | canonical | D6 | G1/G2 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-01, IC-04, IC-11 |
| 84 | `ECU-EN-PWR` | canonical | D6 | G2/G3/G4 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 85 | `ECU-EN-REGEN` | canonical | D6 | G1/G2 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 86 | `ECU-EN-SOLAR` | canonical | D6 | G2/G3/G4 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 87 | `ECU-EN-TSUP` | canonical | D6 | G2/G3/G4 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 88 | `ECU-EN-V2L` | canonical | D6 | G1/G2 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-01, IC-04, IC-11 |
| 89 | `ECU-EN-WPT` | canonical | D6 | G1/G2 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-01, IC-04, IC-11 |
| 90 | `ECU-IF-AMP` | canonical | D5 | G3/G4 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-03 |
| 91 | `ECU-IF-ANC` | canonical | D5 | G3/G4 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-03 |
| 92 | `ECU-IF-AUD` | canonical | D5 | G3/G4 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-03 |
| 93 | `ECU-IF-CDC` | canonical | D5 | G3/G4 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-03, IC-04, IC-08 |
| 94 | `ECU-IF-DISP` | canonical | D5 | G3/G4 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-03 |
| 95 | `ECU-IF-DKEY` | canonical | D5 | G2/G4 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-03, IC-04, IC-08 |
| 96 | `ECU-IF-ECL` | canonical | D5 | G2/G4 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-03, IC-04, IC-08 |
| 97 | `ECU-IF-GEST` | canonical | D5 | G3/G4 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-03 |
| 98 | `ECU-IF-HUD` | canonical | D5 | G3/G4 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-03, IC-04, IC-08 |
| 99 | `ECU-IF-IC` | canonical | D5 | G3/G4 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-03, IC-04, IC-08 |
| 100 | `ECU-IF-ICU` | canonical | D5 | G3/G4 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-03, IC-04, IC-08 |
| 101 | `ECU-IF-MFM` | canonical | D5 | G3/G4 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-03 |
| 102 | `ECU-IF-MIC` | canonical | D5 | G2/G4 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-03 |
| 103 | `ECU-IF-NAV` | canonical | D5 | G3/G4 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-03 |
| 104 | `ECU-IF-RSE` | canonical | D5 | G3/G4 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-03 |
| 105 | `ECU-IF-TEL` | canonical | D5 | G2/G4 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-03, IC-04, IC-08 |
| 106 | `ECU-IF-VR` | canonical | D5 | G3/G4 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-03 |
| 107 | `ECU-IF-WIFI` | canonical | D5 | G2/G4 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-03 |
| 108 | `ECU-NW-BGW` | canonical | D7 | G2/G4 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-07, IC-08, IC-09 |
| 109 | `ECU-NW-CGW` | canonical | D7 | G2/G3/G4 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-07, IC-08, IC-09 |
| 110 | `ECU-NW-DIAG` | canonical | D7 | G2/G3/G4 | SYS.2>SWE.2>ITP | `RT-R5-SWSVC` | `RT-R1-OEM:ITEM` | `RT-R5-SWSVC:ELEM` | R1, R2, R3 | IC-06, IC-09 |
| 111 | `ECU-NW-FW` | canonical | D7 | G2/G3/G4 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-07, IC-08, IC-09 |
| 112 | `ECU-NW-SW` | canonical | D7 | G2/G4 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-07, IC-08, IC-09 |
| 113 | `ECU-NW-TSYNC` | canonical | D7 | G2/G4 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-07, IC-08, IC-09 |
| 114 | `ECU-PT-AEX` | canonical | D1 | G1/G2/G5 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 115 | `ECU-PT-AWD` | canonical | D1 | G1/G5 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-01, IC-07, IC-11 |
| 116 | `ECU-PT-BMS` | canonical | D1 | G1/G5 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-01, IC-07, IC-11 |
| 117 | `ECU-PT-CMU` | canonical | D1 | G1/G5 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 118 | `ECU-PT-EAXLE` | canonical | D1 | G1/G5 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-01, IC-07, IC-11 |
| 119 | `ECU-PT-ECM` | canonical | D1 | G1/G5 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-01, IC-07, IC-11 |
| 120 | `ECU-PT-EGR` | canonical | D1 | G1/G2/G5 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 121 | `ECU-PT-FIC` | canonical | D1 | G1/G5 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 122 | `ECU-PT-FUEL` | canonical | D1 | G1/G2/G5 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 123 | `ECU-PT-HCU` | canonical | D1 | G1/G2/G5 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-01, IC-07, IC-11 |
| 124 | `ECU-PT-HV-JB` | canonical | D1 | G1/G5 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-01, IC-07, IC-11 |
| 125 | `ECU-PT-ISG` | canonical | D1 | G1/G5 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-01, IC-07, IC-11 |
| 126 | `ECU-PT-MCU` | canonical | D1 | G1/G2/G5 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-01, IC-07, IC-11 |
| 127 | `ECU-PT-PCM` | canonical | D1 | G1/G5 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-01, IC-07, IC-11 |
| 128 | `ECU-PT-SCR` | canonical | D1 | G1/G2/G5 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 129 | `ECU-PT-SSS` | canonical | D1 | G1/G5 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 130 | `ECU-PT-TC` | canonical | D1 | G1/G2/G5 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 131 | `ECU-PT-TCM` | canonical | D1 | G1/G5 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-01, IC-07, IC-11 |
| 132 | `ECU-PT-TMS` | canonical | D1 | G1/G2/G5 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 133 | `ECU-PT-VCU` | canonical | D1 | G1/G5 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-01, IC-07, IC-11 |
| 134 | `ECU-SY-BOOT` | canonical | D8 | G3/G4 | HWE>SWE.2>UTP | `RT-R5-SWSVC` | `RT-R1-OEM:ITEM` | `RT-R5-SWSVC:ELEM` | R1, R2, R3 | IC-05, IC-06 |
| 135 | `ECU-SY-DCM` | canonical | D8 | G1/G4 | SYS.2>SWE.1>ITP | `RT-R5-SWSVC` | `RT-R1-OEM:ITEM` | `RT-R5-SWSVC:ELEM` | R1, R2, R3 | IC-05, IC-06 |
| 136 | `ECU-SY-DEM` | canonical | D8 | G1/G4 | SYS.2>SWE.1>ITP | `RT-R5-SWSVC` | `RT-R1-OEM:ITEM` | `RT-R5-SWSVC:ELEM` | R1, R2, R3 | IC-05, IC-06 |
| 137 | `ECU-SY-EDR` | canonical | D8 | G1/G4 | HWE>SWE.2>ITP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-06, IC-11 |
| 138 | `ECU-SY-HSM` | canonical | D8 | G3/G4 | HWE>SWE.3>UTP | `RT-R4-SEMI` | `RT-R1-OEM:ITEM` | `RT-R4-SEMI:ELEM` | R1, R2, R3 | IC-02, IC-04 |
| 139 | `ECU-SY-OTA` | canonical | D8 | G3/G4 | DOM>SYS.2>ATP | `RT-R1-OEM` | `RT-R1-OEM:ITEM` | `RT-R1-OEM:ITEM (no separate element A)` | R2, R3, R4, R5 | IC-03, IC-05 |
| 140 | `ECU-SY-PKI` | canonical | D8 | G3/G4 | DOM>SYS.2>STP | `RT-R1-OEM` | `RT-R1-OEM:ITEM` | `RT-R1-OEM:ITEM (no separate element A)` | R2, R3, R4, R5 | IC-03, IC-05 |
| 141 | `ECU-SY-SAFE` | canonical | D8 | G1/G4 | DOM>SYS.1>ATP | `RT-R1-OEM` | `RT-R1-OEM:ITEM` | `RT-R1-OEM:ITEM (no separate element A)` | R2, R3, R4, R5 | IC-03, IC-05 |
| 142 | `ECU-SY-SEC` | canonical | D8 | G3/G4 | SYS.2>SWE.2>ITP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-06, IC-11 |
| 143 | `ECU-SY-SOC` | canonical | D8 | G3/G4 | HWE>SWE.3>UTP | `RT-R4-SEMI` | `RT-R1-OEM:ITEM` | `RT-R4-SEMI:ELEM` | R1, R2, R3 | IC-02, IC-04 |
| 144 | `ECU-SY-UCM` | canonical | D8 | G3/G4 | SWE.2>SWE.3>ITP | `RT-R5-SWSVC` | `RT-R1-OEM:ITEM` | `RT-R5-SWSVC:ELEM` | R1, R2, R3 | IC-05, IC-06 |
| 145 | `ECU-SY-VHM` | canonical | D8 | G3/G4 | SWE.1>SWE.4>STP | `RT-R5-SWSVC` | `RT-R1-OEM:ITEM` | `RT-R5-SWSVC:ELEM` | R1, R2, R3 | IC-05, IC-06 |
| 146 | `ECU-ZC-REF` | canonical | D7 | G2/G4 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-07, IC-08, IC-09 |
| 147 | `HPC-ADAS` | canonical | D7 | G2/G4 | SYS.2>SWE.2>ITP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-07, IC-08, IC-09 |
| 148 | `HPC-CENTRAL` | canonical | D7 | G2/G4 | DOM>SYS.2>ITP | `RT-R1-OEM` | `RT-R1-OEM:ITEM` | `RT-R1-OEM:ITEM (no separate element A)` | R2, R3, R4, R5 | IC-01, IC-08 |
| 149 | `HPC-COCKPIT` | canonical | D7 | G2/G4 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-07, IC-08, IC-09 |
| 150 | `ZCU-FL` | canonical | D7 | G2/G4 | SYS.2>HWE>ITP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-07, IC-08, IC-09 |
| 151 | `ZCU-FR` | canonical | D7 | G2/G4 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-07, IC-08, IC-09 |
| 152 | `ZCU-RL` | canonical | D7 | G2/G4 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-07, IC-08, IC-09 |
| 153 | `ZCU-RR` | canonical | D7 | G2/G4 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-07, IC-08, IC-09 |
| 154 | `ECU-D1-OBM` | (proposed) | D1 | G1/G3 | DOM>SYS.1>ATP | `RT-R1-OEM` | `RT-R1-OEM:ITEM` | `RT-R1-OEM:ITEM (no separate element A)` | R2, R3, R4, R5 | IC-01, IC-05 |
| 155 | `ECU-EN-MCS` | (proposed) | D6 | G1/G2 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-01, IC-04, IC-11 |
| 156 | `ECU-EN-V2G` | (proposed) | D6 | G1/G2 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-01, IC-04, IC-11 |
| 157 | `ECU-EN-WPTFOD` | (proposed) | D6 | G1/G2 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-01, IC-04, IC-11 |
| 158 | `ECU-CH-HYDF` | (proposed) | D2 | G1/G4 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-01, IC-08, IC-11 |
| 159 | `ECU-AD-DSSAD` | (proposed) | D3 | G3/G4 | DOM>SYS.2>ATP | `RT-R1-OEM` | `RT-R1-OEM:ITEM` | `RT-R1-OEM:ITEM (no separate element A)` | R2, R3, R4, R5 | IC-01, IC-05 |
| 160 | `ECU-AD-ODD` | (proposed) | D3 | G3/G4 | DOM>SYS.1>ATP | `RT-R1-OEM` | `RT-R1-OEM:ITEM` | `RT-R1-OEM:ITEM (no separate element A)` | R2, R3, R4, R5 | IC-01, IC-05 |
| 161 | `ECU-D8-SOVD` | (proposed) | D8 | G3/G4 | SYS.2>SWE.2>ITP | `RT-R5-SWSVC` | `RT-R1-OEM:ITEM` | `RT-R5-SWSVC:ELEM` | R1, R2, R3 | IC-05, IC-06 |
| 162 | `ECU-NW-10T1S` | (proposed) | D7 | G2/G4 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-07, IC-08, IC-09 |
| 163 | `ECU-NW-CANXL` | (proposed) | D7 | G2/G4 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-07, IC-08, IC-09 |
| 164 | `ECU-IF-UWB` | (proposed) | D5 | G2/G4 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-03 |
| 165 | `ECU-AD-GNSS` | (proposed) | D3 | G3/G5 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-03 |
| 166 | `ECU-EN-IMD` | (proposed) | D6 | G1/G2 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-01, IC-04, IC-11 |
| 167 | `ECU-PT-FCU` | (proposed) | D1 | G1/G5 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-01, IC-07, IC-11 |
| 168 | `ECU-CH-SBW` | (proposed) | D2 | G1/G4 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-01, IC-08, IC-11 |
| 169 | `ECU-NW-HCPM` | (proposed) | D7 | G3/G4 | DOM>SYS.2>ITP | `RT-R1-OEM` | `RT-R1-OEM:ITEM` | `RT-R1-OEM:ITEM (no separate element A)` | R2, R3, R4, R5 | IC-01, IC-08 |
| 170 | `ECU-EN-PYRO` | (proposed) | D6 | G1/G2 | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |
| 171 | `ECU-EN-48VDC` | (proposed) | D6 | G1/G2 | SYS.1>SYS.2>STP | `RT-R2-T1` | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` | R1, R3, R4, R5 | IC-01, IC-04, IC-11 |
| 172 | `ECU-BD-AGS` | (proposed) | D4 | G2/G1-cond | HWE>SWE.4>UTP | `RT-R3-T2` | `RT-R1-OEM:ITEM` | `RT-R3-T2:ELEM` | R1, R2, R4 | IC-02, IC-10 |

### 2.1 Index tag counts

| Metric | Count |
|---|---|
| Total indexed IDs | 172 |
| Canonical IDs (exact COVERAGE_MANIFEST strings) | 153 |
| Proposed IDs marked `(proposed)` (exact §2.1 strings) | 19 |
| `RT-R1-OEM` execution-lead entries | 8 |
| `RT-R2-T1` execution-lead entries | 75 |
| `RT-R3-T2` execution-lead entries | 72 |
| `RT-R4-SEMI` execution-lead entries | 2 |
| `RT-R5-SWSVC` execution-lead entries | 15 |
| `RT-R1-OEM:ITEM` item-accountable entries | 172 |

| Domain | Canonical | (proposed) | Total |
|---|---|---|---|
| D1 | 20 | 2 | 22 |
| D2 | 22 | 2 | 24 |
| D3 | 22 | 3 | 25 |
| D4 | 29 | 1 | 30 |
| D5 | 18 | 1 | 19 |
| D6 | 16 | 6 | 22 |
| D7 | 14 | 3 | 17 |
| D8 | 12 | 1 | 13 |
| **Total** | **153** | **19** | **172** |

## 3. Per-domain RACI

Domain-level RACI states who is **A** for item-level work products (always `RT-R1-OEM:ITEM`), who is **A** for the host/integration proof (normally `RT-R2-T1:HOST`) and which role tags execute (**R**), consult (**C**) or receive (**I**) the domain's V-Model levels. Concrete per-level work products are defined in §1.1. Domain D1-D8 work-product boundaries inherit from matrix §4 and gate rules from matrix §5.

| Dom | Entries | Gates | Dominant V-Model work products | Item A (`RT-R1-OEM:ITEM`) | R / element A / host A tags | Handoff IC | Related FP |
|---|---|---|---|---|---|---|---|
| D1 | 20 canonical + 2 proposed | G1/G5, G1/G2/G5 | HARA torque/speed, DFA vs D2/D3, FMEDA, AFE SEooC, FFI, WCET | `RT-R1-OEM:ITEM` torque-arbiter safety goal and cross-domain DFA; `ECU-D1-OBM` UN R180 approval chain | `RT-R2-T1:HOST` pack/system TSC, FMEA/FTA, integration ITP; `RT-R3-T2:ELEM` CMU/AFE/module SEooC; `RT-R4-SEMI:ELEM` lockstep MCU/AFE manual; `RT-R5-SWSVC:ELEM` control SWC | IC-01, IC-02, IC-07, IC-10, IC-11 | FP-01, FP-02, FP-04, FP-14, FP-18 |
| D2 | 22 canonical + 2 proposed | G1/G4, G1/G5 | Braking HARA, dual-channel DFA, FFI, pyro SOTIF, UN R13-H / R152 / R79 | `RT-R1-OEM:ITEM` brake/steering safety goal, redundancy policy, UN R13-H RXSWIN | `RT-R2-T1:HOST` system safety case and dual-channel DFA; `RT-R3-T2:ELEM` hydraulic/actuator/pyro SEooC; `RT-R4-SEMI:ELEM` lockstep MCU and safety island; `RT-R5-SWSVC:ELEM` control/crash SWC | IC-01, IC-02, IC-05, IC-07, IC-08 | FP-01, FP-04, FP-05, FP-09, FP-18 |
| D3 | 22 canonical + 3 proposed | G3/G4, G3/G5 | HARA + SOTIF, ODD/MRM, sensor SEooC, HPC FFI/WCET, DSSAD sealing | `RT-R1-OEM:ITEM` item HARA/SOTIF/ODD, MRM policy, UN R157 Rev.1 approval and DSSAD access control | `RT-R2-T1:HOST` HPC integration, DFA, FFI, timing; `RT-R3-T2:ELEM` sensor-module SEooC; `RT-R4-SEMI:ELEM` radar/lidar/vision silicon SEooC; `RT-R5-SWSVC:ELEM` fusion/planning SWC | IC-01, IC-02, IC-03, IC-07, IC-08 | FP-04, FP-05, FP-06, FP-07, FP-17 |
| D4 | 29 canonical + 1 proposed | G2 / G1 conditional | Regional FMEA/FTA, anti-pinch, ZCU FFI, parked-current, UN R21 / GB 11552 | `RT-R1-OEM:ITEM` vehicle HARA, anti-pinch and lighting regulatory limits, diagnostic numbering | `RT-R2-T1:HOST` ZCU G2 partition FFI, WCET, EOL; `RT-R3-T2:ELEM` LIN actuator/door/seat module FMEA; `RT-R4-SEMI:ELEM` power-switch SEooC; `RT-R5-SWSVC:ELEM` body SWC and LIN stack | IC-02, IC-06, IC-07, IC-08, IC-10 | FP-02, FP-05, FP-06, FP-11, FP-14 |
| D5 | 18 canonical + 1 proposed | G3/G4, G2/G4 | ASIL-B vs QM split, tell-tale HARA, hypervisor FFI, TARA, PKI/TLS, eCall UN R144 | `RT-R1-OEM:ITEM` HARA split, tell-tale onset, CSMS/SUMS, PKI trust anchor | `RT-R2-T1:HOST` HPC/telematics integration and QM isolation; `RT-R3-T2:ELEM` display/audio/UWB module; `RT-R4-SEMI:ELEM` cockpit SoC safety island and secure element; `RT-R5-SWSVC:ELEM` AP SWCs, guests, graphics and TLS/IDS | IC-03, IC-04, IC-05, IC-08, IC-09 | FP-05, FP-07, FP-08, FP-15, FP-22 |
| D6 | 16 canonical + 6 proposed | G1/G2, G2/G3/G4 | HV HARA, ISO 15118-20 PKI/TARA, IEC TS 63379 MCS, IEEE 1547 V2G, UN R100 IMD, thermal arbitration | `RT-R1-OEM:ITEM` HV safety goals, charging TARA, EVCC-to-SECC trust boundary, PKI root | `RT-R2-T1:HOST` charger/HV system FMEA/FTA and DFA vs BMS; `RT-R3-T2:ELEM` power-stage/IMD/pyro module; `RT-R4-SEMI:ELEM` SiC/MCU/power-switch SEooC; `RT-R5-SWSVC:ELEM` EVCC/ISO 15118 and supervisor SWC | IC-01, IC-03, IC-04, IC-05, IC-10 | FP-04, FP-07, FP-09, FP-18, FP-20 |
| D7 | 14 canonical + 3 proposed | G2/G4, G3/G4 | Zonal/HPC FFI, cross-domain DFA, WCET, TSN/gPTP, CSMS firewall, DoIP/SOVD | `RT-R1-OEM:ITEM` zone architecture, compute allocation, isolation policy, CSMS firewall policy | `RT-R2-T1:HOST` ZCU/HPC FFI, DFA, timing and ITP; `RT-R3-T2:ELEM` regional/switch/bridge modules; `RT-R4-SEMI:ELEM` safety island, switch and HSM silicon; `RT-R5-SWSVC:ELEM` zonal SWC, AP middleware, S2S, UCM | IC-03, IC-06, IC-07, IC-08, IC-09 | FP-04, FP-05, FP-06, FP-13, FP-16 |
| D8 | 12 canonical + 1 proposed | G1/G4, G3/G4 | Safety supervisor, EDR, UDS/DoIP/SOVD, SUMS, RXSWIN register, PKI, IDS/VHM | `RT-R1-OEM:ITEM` HARA, DID/RID/DTC numbering, SUMS, RXSWIN, PKI root, campaign go/no-go | `RT-R2-T1:HOST` vehicle integration, UCM/boot chain, IDS; `RT-R3-T2:ELEM` tamper-proof storage module; `RT-R4-SEMI:ELEM` HSM/secure-boot silicon SEooC; `RT-R5-SWSVC:ELEM` DCM/DEM/UCM/VHM/SOVD SWC | IC-04, IC-05, IC-06, IC-11, IC-12 | FP-09, FP-10, FP-11, FP-12, FP-15, FP-20, FP-22 |

## 4. Failure-point and interface-contract handoff assignment

Each row maps an exact `FP-01`..`FP-22` or `IC-01`..`IC-12` identifier from matrix §6-§7 to **one primary accountable role tag** for the named evidence artefact, plus the receiving/handoff role and sign-off gate. A `counterpart A` column preserves distinct `:HOST` / `:ELEM` / `:DIST` scopes where the matrix records a dual item/host or distributor sign-off; it never creates two A roles on one artefact.

### 4.1 Failure-point handoff ledger (FP-01..FP-22)

| FP | Failure point | Accountable role tag (A) | Counterpart / receiving tags | Evidence artefact | Escalation gate |
|---|---|---|---|---|---|
| FP-01 | Vehicle ASIL or FTTI left unsourced instead of HARA-approved | `RT-R1-OEM:ITEM` | R2, R3, R4, R5 | Approved HARA + safety goals + FTTI allocation | `SYS.1` sign-off |
| FP-02 | SEooC assumptions of use not verified in actual host context | `RT-R2-T1:HOST` | R1 (item acceptance), R3, R4 | Signed assumption-closure matrix + deviation safety argument | `ITP` / safety case |
| FP-03 | Distributor changes compiler or scheduler and forwards original certificate | `RT-R5-SWSVC:DIST` | R2 (if Tier-1 distributor), R1 | Distributor delta assessment + re-run WCET/FFI/UTP | Release gate |
| FP-04 | Cross-supplier dependent failure (common power, clock, sensor, gateway) | `RT-R1-OEM:ITEM` | R2, R3, R4, R5 | Item-level DFA with independence argument (ISO 26262-9 Cl. 7) | `SYS.2` DFA gate |
| FP-05 | FFI breach: QM guest or burst traffic interferes with ASIL-D zone | `RT-R2-T1:HOST` | R1 (policy acceptance), R4, R5 | FFI evidence + rate-limit/MPU/hypervisor test report | `ARCH`/`ITP` |
| FP-06 | WCET overrun after adding SWC to shared HPC/ZCU | `RT-R2-T1:HOST` | R1 (budget), R5 (measurement) | Updated WCET, schedulability and CPU/DDR budget sign-off | `SWE.2`/`ITP` |
| FP-07 | Component TARA interface missing (telematics, UWB key, OTA, spoofing) | `RT-R1-OEM:ITEM` | R2, R3, R5 | Signed SIA + component TARA merged into item TARA | SIA / CSMS certification |
| FP-08 | Supplier software or silicon vulnerability not notified downstream | `RT-R1-OEM:ITEM` | R2, R3, R4, R5 | Vulnerability handling record, risk assessment, campaign decision | CSMS incident |
| FP-09 | OTA changes type-approval-relevant software without RXSWIN impact assessment | `RT-R1-OEM:ITEM` | R2, approval authority | Updated RXSWIN register or documented no-impact assessment + extension filing | UN R156 01 §7.1.4 / campaign |
| FP-10 | RXSWIN not readable on OBD/DoIP or mismatched with installed software | `RT-R1-OEM:ITEM` | R2, R5 | UDS DID readback vs signed manifest and RXSWIN register | Type approval / EOL |
| FP-11 | Duplicate or ambiguous DID / RID / DTC allocation | `RT-R1-OEM:ITEM` | R2, R5 | Vehicle-wide diagnostic database with unique numeric allocation | Diagnostics freeze |
| FP-12 | Unsafe routine control via `0x27` where `0x29` Authentication required | `RT-R1-OEM:ITEM` | R2, R5 | Negative-test evidence for unauthenticated `0x2E`/`0x31`/`0x34` requests | CSMS / `ITP` |
| FP-13 | DoIP routing activation or firewall misconfigured; tester reaches safety actuator | `RT-R2-T1:HOST` | R1 (policy), R5 (implementation) | Allowlist, TLS and routing-activation penetration test report | CSMS / `ITP` |
| FP-14 | Wrong or unsigned calibration at EOL; serial-to-SW traceability broken | `RT-R1-OEM:ITEM` | R2, R3 | EOL flash log + signed calibration DID + VIN/serial/SW/RXSWIN record | EOL / SOP |
| FP-15 | HSM key provisioning divergence across prototype, pre-series and series | `RT-R1-OEM:ITEM` | R2, R4 | Key-injection audit + measured-boot confirmation | EOL / CSMS |
| FP-16 | S2S / ARXML semantic mismatch (units, byte order, E2E profile, SecOC freshness) | `RT-R2-T1:HOST` | R3, R5 | ARXML consistency report + E2E/SecOC negative tests | `SWE.2`/`ITP` |
| FP-17 | SOTIF / ODD limitation treated as supplier algorithm bug | `RT-R1-OEM:ITEM` | R2, R5 | ODD taxonomy, scenario validation and residual-risk acceptance | ISO 21448:2022 validation |
| FP-18 | Silicon revision or PCN withdraws safety mechanism assumed in FMEDA | `RT-R2-T1:HOST` | R1 (item impact), R4 (PCN) | FMEDA delta + item DFA/FMEA re-run + release re-approval | Change-control gate |
| FP-19 | Unqualified toolchain / unexplained MISRA or CERT deviations | `RT-R5-SWSVC:ELEM` | R2 (integration chain), R1 (safety case) | Tool confidence / qualification report + static-analysis waiver ledger | `UTP` / safety case |
| FP-20 | Field diagnostic black box: suppliers cannot decode freeze frame or EDR trigger | `RT-R1-OEM:ITEM` | R2, R3, R5 | Agreed DFC/EDR schema (IC-12) + field-return analysis report | Field incident |
| FP-21 | Supplier process capability decays after award (ASPICE 4.1 CAP shortfall) | `RT-R1-OEM:ITEM` | R2 (as acquirer), R3, R5 | Potential analysis, CAP assessment and corrective-action closure | Sourcing / SOP |
| FP-22 | SBOM or open-source licence defect blocks release or hides vulnerability | `RT-R1-OEM:ITEM` | R2, R5 | Complete SBOM, vulnerability scan and licence-clearance record | Release / campaign |

### 4.2 Interface-contract handoff ledger (IC-01..IC-12)

| IC | Contract family | Accountable role tag (A) | Counterpart / receiving tags | Evidence artefact | Trigger gate |
|---|---|---|---|---|---|
| IC-01 | Safety interface control (SICD / FSR / TSC / assumptions of use) | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` (system SICD), R3/R4/R5 | Signed assumption-closure matrix and bilateral SICD | Concept / `SYS.1` to `SYS.2` |
| IC-02 | SEooC and distributor obligations | `RT-R3-T2:ELEM` | `RT-R4-SEMI:ELEM` / `RT-R5-SWSVC:ELEM` for silicon/SW SEooC; `RT-R2-T1:DIST` / `RT-R5-SWSVC:DIST` for delta | Unmodified SEooC Safety Manual, FMEDA, change notices + distributor delta assessment | Element release / port or re-tool |
| IC-03 | Cybersecurity supplier interface agreement (SIA) | `RT-R1-OEM:ITEM` | R2, R3, R4, R5 | Signed SIA + component TARA + ISO/PAS 5112 audit evidence | Source selection / CSMS |
| IC-04 | Key management, secure boot and PKI | `RT-R1-OEM:ITEM` | R2, R4, R5 | Key-injection traceability and measured-boot log | Architecture / EOL / CSMS |
| IC-05 | Software update and RXSWIN declaration | `RT-R1-OEM:ITEM` | R2, R3, R5 (element declarations) | Auditable RXSWIN register (UN R156 §7.1.2.3) + signed package and type-approval-relevance declaration | SUMS / each campaign |
| IC-06 | Diagnostics (UDS / DoIP / SOVD) | `RT-R1-OEM:ITEM` | R2, R5 | Diagnostic conformance ITP and vehicle-wide DID/RID/DTC database | `SYS.2` / diagnostics freeze |
| IC-07 | Timing, WCET and compute-resource budget | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` (host budget), R3, R5 | WCET evidence under worst-case PVT + cache interference and schedulability report | `SWE.2` / `ITP` |
| IC-08 | FFI and coexistence | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` (host proof), R4, R5 | FFI verification report + DFA closure | `SYS.2` / `ARCH` |
| IC-09 | AUTOSAR CP/AP, S2S and data dictionary | `RT-R2-T1:HOST` | R1 (vehicle matrix), R3, R5 | DB/ARXML consistency check and S2S ITP | `SYS.3` / `SWE.2` |
| IC-10 | Hardware, silicon lifecycle and manufacturing | `RT-R4-SEMI:ELEM` | `RT-R2-T1:HOST` (selection), R3 | Validated part-usage checklist + safety manual, FMEDA, FIT, PCN and EOL notice | `HWE` / sourcing |
| IC-11 | EOL, calibration and serial traceability | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` (station), R3 | EOL traceability record linking VIN to part serial, SW hash and RXSWIN | EOL / SOP |
| IC-12 | Field diagnostics, incident and ASPICE CAP | `RT-R1-OEM:ITEM` | `RT-R2-T1:HOST` (for its direct suppliers), R3, R5 | ACQ.4 monitoring record + closed field-return 8D-style report | Sourcing / series production |

### 4.3 Handoff sequence across role tags

```mermaid
sequenceDiagram
  participant OEM as "RT-R1-OEM ITEM"
  participant T1 as "RT-R2-T1 HOST"
  participant T2 as "RT-R3-T2 ELEM"
  participant SEMI as "RT-R4-SEMI ELEM"
  participant SW as "RT-R5-SWSVC ELEM DIST"
  OEM->>T1: "IC-01 IC-03 IC-05 SICD SIA SUMS policy"
  T1->>T2: "IC-02 module safety goals and assumptions request"
  T1->>SEMI: "IC-10 envelope and safety manual request"
  T1->>SW: "IC-07 IC-09 WCET budget S2S ARXML DID map"
  T2-->>T1: "Module SEooC manual component TARA FMEDA"
  SEMI-->>T1: "Silicon SEooC manual FIT errata PCN"
  SW-->>T1: "SWC UTP report WCET SBOM distributor delta"
  T1->>T1: "ITP FFI DFA assumption verification"
  T1-->>OEM: "Supplier safety cyber case and ICD evidence"
  OEM->>OEM: "ATP acceptance RXSWIN register SUMS decision"
```

### 4.4 Role-tag state transitions during a campaign

```mermaid
stateDiagram-v2
  [*] --> ItemAuthority: "R1 HARA TARA SUMS policy"
  ItemAuthority --> SupplierAllocation: "IC-01 IC-03 IC-05 signed"
  SupplierAllocation --> ElementEvidence: "R3 R4 R5 SEooC and UTP"
  ElementEvidence --> HostIntegration: "R2 ITP FFI WCET DFA"
  HostIntegration --> Acceptance: "R1 ATP safety case acceptance"
  Acceptance --> SeriesRelease: "IC-11 EOL VIN SW RXSWIN log"
  SeriesRelease --> CampaignReview: "FP-08 FP-09 field or OTA trigger"
  CampaignReview --> SupplierAllocation: "IC-02 IC-05 delta and new declaration"
  CampaignReview --> Acceptance: "RXSWIN impact closed"
```

---

## Reality Cross-Check

| Assumption in circulation | Reality check from primary sources | Consequence for role tags |
|---|---|---|
| "A role tag can be merged when one company performs two functions" | ISO 26262-2:2018 sets supplier, distributor and safety-management duties by function; UN R155 [2025/5] and UN R156 01 series bind only the vehicle manufacturer as approval holder | `RT-R1-OEM:ITEM` is never merged with `RT-R2-T1:HOST` or `RT-R5-SWSVC:DIST`; the tags stay distinct inside one corporate group |
| "An execution lead tag is the accountable owner" | ISO 26262-3:2018 HARA and safety goals are item-level; ISO 26262-4:2018 TSC/FFI proof is host-level; ISO 26262-8:2018 Cl. 16 SEooC manual is element-level | The 172-entry index separates `Execution lead tag` (dominant R) from `Item A` (`RT-R1-OEM:ITEM`) and `Element / host A` |
| "AUTOSAR ARXML and S2S ownership can be left to the software service company" | AUTOSAR R26-11 (published 2026-12-01) updates Classic Platform, Adaptive Platform and Foundation interoperability; methodology spans system and software work products | `IC-09` assigns `RT-R2-T1:HOST` as system ARXML/S2S A; `RT-R5-SWSVC:ELEM` implements to that interface control |
| "ASPICE 4.1 gives a supplier one company capability level" | Automotive SPICE 4.1 (released 2026-08-24) assesses 32 processes at capability levels 0-5 in a defined scope, with ACQ.4 supplier monitoring and ACQ.15 supplier qualification on the acquirer | `FP-21` and `IC-12` keep CAP accountability with `RT-R1-OEM:ITEM` (or `RT-R2-T1:HOST` for its direct suppliers) per assessed process |
| "ASIL decomposition lets two suppliers share one safety goal" | ISO 26262-9:2018 Clause 5.4.9 / Table 1 constrains decomposition; ISO 26262-9:2018 Cl. 6-7 require FFI and DFA evidence across the resulting elements | `FP-04` and `FP-05` keep item DFA with `RT-R1-OEM:ITEM` and host FFI proof with `RT-R2-T1:HOST` |
| "A component TARA replaces the OEM CSMS" | ISO/SAE 21434:2021 Cl. 5 supplier interface agreement and Cl. 15 TARA feed the vehicle-level TARA; UN R155 [2025/5] requires the vehicle manufacturer to demonstrate a certified CSMS | `IC-03` and `FP-07` keep vehicle TARA/CSMS with `RT-R1-OEM:ITEM`; supplier TARA is evidence input |
| "A supplier part number or build hash is the RXSWIN" | UN R156 §2.2 defines RXSWIN by the vehicle manufacturer; §7.1.1.3 and §7.1.4 govern per-approval assignment and update preconditions; §7.1.2.3 requires an auditable register and §7.2.1.2 OBD readability | `IC-05`, `FP-09` and `FP-10` keep RXSWIN with `RT-R1-OEM:ITEM`; suppliers supply build hashes and type-approval-relevance declarations |

**Evidence currency (accessed 2026-12-26).** ISO 26262-2:2018 and ISO 26262-9:2018 remain published while ISO/DIS 26262-2 and ISO/DIS 26262-8 are in enquiry; ISO/SAE 21434:2021 remains published while ISO/SAE AWI 21434 (Edition 2) is registered; Automotive SPICE 4.1 (2026-08-24) and AUTOSAR R26-11 (2026-12-01) are current; UN R155 [2025/5] and UN R156 01 series (in force 2026-06-04) govern CSMS and SUMS. Unpublished drafts are forward-looking change triggers, not obligations.

## References

[R01] ISO 26262-2:2018 - Road vehicles, functional safety, Part 2: Management of functional safety (supplier relations, distributor duties): https://www.iso.org/standard/68384.html - accessed 2026-12-26.
[R02] ISO 26262-3:2018 - Concept phase (item definition, HARA, safety goals, functional safety concept): https://www.iso.org/standard/68385.html - accessed 2026-12-26.
[R03] ISO 26262-4:2018 - Product development at the system level (TSR, technical safety concept, system integration and testing): https://www.iso.org/standard/68386.html - accessed 2026-12-26.
[R04] ISO 26262-5:2018 - Product development at the hardware level (hardware FMEDA, safety mechanisms): https://www.iso.org/standard/68387.html - accessed 2026-12-26.
[R05] ISO 26262-6:2018 - Product development at the software level (SWE.1-SWE.4, unit verification): https://www.iso.org/standard/68388.html - accessed 2026-12-26.
[R06] ISO 26262-8:2018 - Supporting processes (distributed development interfaces, tool confidence, software-component qualification, SEooC Clause 16): https://www.iso.org/standard/68390.html - accessed 2026-12-26.
[R07] ISO 26262-9:2018 - ASIL-oriented and safety-oriented analyses (ASIL decomposition Clause 5.4.9 / Table 1, coexistence Clause 6, dependent failures Clause 7): https://www.iso.org/standard/68391.html - accessed 2026-12-26.
[R08] ISO/SAE 21434:2021 - Road vehicles, cybersecurity engineering (supplier interface agreement Clause 5, TARA Clause 15): https://www.iso.org/standard/70918.html - accessed 2026-12-26.
[R09] ISO/PAS 5112:2022 - Guidelines for auditing cybersecurity engineering (supply-chain CSMS audit evidence): https://www.iso.org/standard/80840.html - accessed 2026-12-26.
[R10] VDA QMC - Automotive SPICE 4.1 Process Reference Model / Process Assessment Model (released 2026-08-24; 32 processes, capability levels 0-5, ACQ.4 / ACQ.15): https://vda-qmc.de/wp-content/uploads/2026/09/Automotive-SPICE-PAM-v41.pdf - accessed 2026-12-26.
[R11] VDA QMC - Automotive SPICE publications and capability-dimension overview: https://vda-qmc.de/en/automotive-spice/automotive-spice-veroeffentlichungen - accessed 2026-12-26.
[R12] AUTOSAR - Release R26-11 announcement (published 2026-12-01; CP, AP, Foundation and SDV updates): https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available - accessed 2026-12-26.
[R13] AUTOSAR - Foundation Release Overview R26-11 (CP / AP / Foundation interoperability): https://autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_TR_ReleaseOverview.pdf - accessed 2026-12-26.
[R14] AUTOSAR - Adaptive Platform (ARA, SOA, Signal-to-Service Translation, methodology work products): https://www.autosar.org/standards/adaptive-platform - accessed 2026-12-26.
[R15] UNECE - UN Regulation No. 155 [2025/5] (CSMS, supply-chain duties, Annex 5): https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng/pdf - accessed 2026-12-26.
[R16] UNECE - UN Regulation No. 156 (software update and SUMS; §2.2 RXSWIN, §7.1.2.3 auditable register, §7.2.1.2 OBD readability): https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf - accessed 2026-12-26.
[R17] UNECE - ECE/TRANS/WP.29/2025/142, proposal for 01 series of amendments to UN R156 (§7.1.1.3 per-approval RXSWIN; §7.1.4 precondition for updating registered vehicles): https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf - accessed 2026-12-26.
[R18] ISO 14229-1:2026 - Unified diagnostic services (`0x27` SecurityAccess vs `0x29` Authentication): https://www.iso.org/standard/86247.html - accessed 2026-12-26.
[R19] ISO 21448:2022 - Road vehicles, safety of the intended functionality (SOTIF / ODD residual risk): https://www.iso.org/standard/77490.html - accessed 2026-12-26.
[R20] ISO 24089:2023 - Road vehicles, software update engineering (SUMS-aligned processes): https://www.iso.org/obp/ui?_escaped_fragment_=iso%3Astd%3Aiso%3A24089%3Aed-1%3Av1%3Aen - accessed 2026-12-26.

---
*End of role-tag taxonomy, 172-entry index and handoff assignment.*
