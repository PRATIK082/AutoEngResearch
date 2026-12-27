# Level-Chain Framework: Industry-Standard Accuracy Review

**Date:** 2026-12-26  
**Scope:** Framework and standards accuracy only (`docs/REQUIREMENT_DECOMPOSITION_STANDARD.md`, `templates/level-chain-template.md`, and the cited standards/regulations). In-progress level-chain documents are **not** reviewed here.  
**Evidence base:** Existing verified register [SOURCES.md](./SOURCES.md) (`SRC-001`..`SRC-071`, accessed 2026-12-25), findings in [web-research-sources.md](./web-research-sources.md) and [REALITY_CHECK_REPORT.md](./REALITY_CHECK_REPORT.md), plus new URLs introduced in section 2.2 (accessed 2026-12-26).  
**Evidence limit:** Normative standards text is generally paywalled. Catalogue titles, process names/purposes, published PDF previews and official regulation text were checked; clause-level quotations are not reproduced as if a licensed copy had been read. This is a documentation accuracy review, not an ASPICE assessment, ISO 26262 safety assessment, cybersecurity certification or homologation approval.

---

## 1. ASPICE 4.1 Process Mapping: Normative Names vs Repository Level Labels

Automotive SPICE 4.1 (PRM/PAM, VDA QMC Working Group 13, released 2026-08-24) is a process reference and assessment model based on ISO/IEC 330xx. It assesses process capability for embedded automotive system/software/hardware development; it is neither a lifecycle model nor a functional-safety standard and does not assign ASIL or FTTI (`LC-REF-001`, `LC-REF-002`). The table below separates **normative ASPICE 4.1 process names** from **this repository's documentation labels** in [REQUIREMENT_DECOMPOSITION_STANDARD.md](../REQUIREMENT_DECOMPOSITION_STANDARD.md) section 1.1 and [level-chain-template.md](../../templates/level-chain-template.md).

| Repo level label | Repo documentation meaning | ASPICE 4.1 normative process ID and name | ASPICE 4.1 stated purpose (abridged, `LC-REF-001`) | ISO 26262:2018 counterpart | Accuracy flag |
|---|---|---|---|---|---|
| `DOM` (Domain / OEM) | Vehicle/domain intent, regulations, OEM feature policy; "SYS.1 extraction context" | No dedicated ASPICE process; input context to `SYS.1 Requirements Elicitation` | Stakeholder needs and requirements gathered, analysed and tracked | Part 3: HARA, Safety Goals (`SRC-045`) | **Repo label only.** Do not write "DOM = ASPICE SYS.1". |
| `SYS.1` (Vehicle / OEM system req.) | Customer-visible function, vehicle-level safety goal, timing, regulation | `SYS.1 Requirements Elicitation` | Gather, analyse and track evolving stakeholder needs and requirements to establish agreed requirements | Part 3: stakeholder requirements, HARA, Safety Goals (`SRC-045`) | **Paraphrase flag.** Standard 1.1 says "SYS.1 Extract System Requirements"; that is not the ASPICE 4.1 name. Safety Goals come from ISO 26262-3, not ASPICE SYS.1. |
| `SYS.2` (System req.) | ECU/system allocation, TSR, FTTI, redundant signals, hardware-disable gates | `SYS.2 System Requirements Analysis` | Establish a structured, analysed set of system requirements consistent with stakeholder requirements | Part 4: TSR, system architecture, safety mechanism allocation (`LC-REF-006`) | **Paraphrase + scope flag.** Standard 1.1 says "SYS.2 Analyze System Requirements; SYS.3 Allocate"; actual ECU allocation is `SYS.3 System Architectural Design`. |
| `SYS.3` (named in requirement group 7; not a row in standard 1.1) | ECU, network and HW/SW element allocation | `SYS.3 System Architectural Design` | Establish an analysed system architecture (static and dynamic aspects) consistent with system requirements | Part 4: system architectural design, allocation of safety requirements (`LC-REF-006`) | **Coverage gap.** Group 7 heading mentions `SYS.3`, but the level definition table omits it. Map ECU allocation rows to `SYS.3` explicitly. |
| `HWE` (`HWE.1`-`HWE.3` in standard 1.1 and template) | Sensors, actuators, H-bridge, current sense, supply, pins, ASIC/PMIC | `HWE.1 Hardware Requirements Analysis`; `HWE.2 Hardware Design`; `HWE.3 Verification against Hardware Design`; `HWE.4 Verification against Hardware Requirements` | Establish hardware requirements; provide analysed, manufacturing-suitable design; verify production data against design; verify complete hardware against requirements | Part 5: hardware requirements, hardware architecture, hardware safety mechanisms (`LC-REF-007`) | **Omission flag.** ASPICE 4.1 has `HWE.4`; repository stops at `HWE.3`, leaving hardware requirements verification without a level label. |
| `SWE.1` (Software req.) | Software requirements, SSR, E2E checks, plausibility, diagnostic behaviour | `SWE.1 Software Requirements Analysis` | Establish a structured, analysed set of software requirements consistent with system requirements and system architecture | Part 6: software safety requirements (SSR) (`SRC-046`) | **Paraphrase flag.** Standard 1.1 says "SWE.1 Specify Software Requirements"; use the normative name in process references. |
| `SWE.2` (Software architecture) | SWC partitioning, AUTOSAR layers, RTE/VFB, scheduling, ports/interfaces | `SWE.2 Software Architectural Design` | Establish an analysed software architecture (static and dynamic aspects) consistent with software requirements | Part 6: software architectural design, software safety analysis (`SRC-046`) | Accurate mapping; keep normative name. |
| `SWE.3` (Module / detailed design) | Runnables, state machines, internal data structures, error handling, return codes | `SWE.3 Software Detailed Design and Unit Construction` | Establish a detailed design (static and dynamic aspects) **and construct the software units** consistent with that design | Part 6: software unit design and implementation (`SRC-046`) | **DIVERGENCE (explicit).** ASPICE 4.1 `SWE.3` includes both detailed design and unit construction; the repo's `SWE.3` label covers detailed/module design only. |
| `SWE.4` (Code-level design) | Concrete C/C++ patterns, static allocation, MISRA/CERT compliance, bit storage, guards | `SWE.4 Software Unit Verification` | Verify that software units are consistent with the software detailed design | Part 6: software unit verification (`SRC-046`) | **DIVERGENCE (explicit).** The repo's `SWE.4` label is a code-level design/implementation documentation record, **not** ASPICE unit verification evidence. |

### 1.1 Justification and boundary of the SWE.3 / SWE.4 convention

- **Why the convention exists.** [REQUIREMENT_DECOMPOSITION_STANDARD.md](../REQUIREMENT_DECOMPOSITION_STANDARD.md) section 1 explicitly defines `SWE.3 = module/detailed design` and `SWE.4 = code-level design and implementation constructs` as a **documentation convention** inherited from the five-label worked example (`SYS.1`, `SYS.2`, `SWE.1`, `SWE.3`, `SWE.4`), so that a feature traces continuously from vehicle intent to a concrete MISRA C:2025/CERT C construct. It is an additive documentation split, not a redefinition of ASPICE.
- **Condition for use.** Every level-chain document must report the ASPICE mapping alongside its labels (`docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` section 1; [level-chain-template.md](../../templates/level-chain-template.md)). In a `Reality Cross-Check` or `References` note, state that `SWE.3` (repo) maps to part of ASPICE `SWE.3`, and `SWE.4` (repo) maps to ASPICE `SWE.3` unit construction plus the input baseline for ASPICE `SWE.4` verification.
- **Boundary.** A C snippet in `SWE.4` is **not** evidence that ASPICE `SWE.4 Software Unit Verification` was performed. Unit verification requires specified and selected verification measures (unit tests, static analysis, reviews), recorded results and traceability to the detailed design (`LC-REF-001`). Likewise, ASPICE 4.1 split combined traceability outcomes into more explicit outcomes across `SWE.3`/`SWE.4`/`SWE.5`/`SWE.6` (`LC-REF-001`); a documentation table does not satisfy those outcomes by itself.

### 1.2 ASPICE processes with no dedicated level label

`SYS.4 System Integration and Integration Verification`, `SYS.5 System Verification`, `SWE.5 Software Component Verification and Integration Verification`, `SWE.6 Software Verification`, `HWE.4 Verification against Hardware Requirements` and `VAL.1 Validation` have no separate level label. Their evidence belongs in the `Verification` columns, test matrices and validation records referenced by the chain document, not in an invented level ID. Never claim an ASPICE capability level from a level-chain document alone.

---

## 2. Verified Claims

Status legend: **Standard** = normative catalogue/specification text or official regulation; **Verified** = confirmed in a public authoritative source or the existing reality-check register; **Vendor claim** = supplier statement; **(illustrative)** = engineering example, not a normative value.

### 2.1 Claims using existing `SRC-*` IDs (all accessed 2026-12-25)

| Claim | Existing source ID and URL | Accessed | Status |
|---|---|---|---|
| `https://www.automotivespice.com/` is the ASPICE portal cited by the template (no clause-level evidence taken from it) | [ASPICE portal](https://www.automotivespice.com/) (template reference) | 2026-12-25 | Reference (template URL); use `LC-REF-001`/`002` for normative process names and version evidence |
| ISO 26262-1:2018 defines functional-safety vocabulary (ASIL, FTTI) for E/E systems in series-production road vehicles, excluding mopeds | `SRC-044`: [ISO 26262-1:2018](https://www.iso.org/standard/68383.html) | 2026-12-25 | Standard |
| ISO 26262-3:2018 covers the concept phase including HARA and Safety Goals; ASIL is determined by HARA (severity, exposure, controllability), never by a feature name | `SRC-045`: [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) | 2026-12-25 | Standard |
| ISO 26262-6:2018 covers software-level product development (SSR, software architectural design, software unit design/implementation, unit verification); Annex D (informative) is FFI between software elements, Annex E (informative) is software safety analyses and dependent failure analysis | `SRC-046`: [ISO 26262-6:2018](https://www.iso.org/standard/68388.html) | 2026-12-25 | Standard |
| ISO 26262-9:2018 covers ASIL-oriented and safety-oriented analyses (including ASIL decomposition and dependent failure analysis) | `SRC-047`: [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) | 2026-12-25 | Standard |
| ISO 21448:2022 (SOTIF) addresses absence of unreasonable risk due to functional insufficiencies, foreseeable misuse, design/V&V/operation guidance; it is not an ASIL and does not replace ISO 26262 | `SRC-048`: [ISO 21448:2022](https://www.iso.org/standard/77490.html) | 2026-12-25 | Standard |
| ISO/SAE 21434:2021 is the road-vehicle cybersecurity engineering standard (clauses 5-15; clause 15 TARA methods); it does not mandate a specific relay countermeasure | `SRC-021`: [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) | 2026-12-25 | Standard |
| UNECE R155 (cybersecurity / CSMS) and R156 (software update / SUMS) are type-approval management-system regulations for manufacturers; R148/R149/R150 and R48 are distinct lighting regulations | `SRC-014`: [UNECE 1958 Agreement addenda 141-160](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-141-160); `SRC-023`: [VCA Cyber Security and Software Updating](https://www.vehicle-certification-agency.gov.uk/connected-and-automated-vehicles/cyber-security-and-software-updating/) | 2026-12-25 | Standard / Verified (VCA guidance) |
| ISO 24089:2023 covers software update engineering at organisational and project level; it complements R156 SUMS | `SRC-022`: [ISO 24089:2023](https://www.iso.org/standard/77796.html) | 2026-12-25 | Standard |
| AUTOSAR Classic (BSW, RTE, ARXML SWCs) and Adaptive (ARA functional clusters, POSIX/service-oriented) coexist in one vehicle and share Foundation specs | `SRC-005`: [Classic Platform](https://www.autosar.org/standards/classic-platform/); `SRC-006`: [Foundation](https://www.autosar.org/standards/foundation/); `SRC-034`: [Adaptive Platform](https://www.autosar.org/standards/adaptive-platform/) | 2026-12-25 | Standard |
| AUTOSAR Classic DCM handles UDS service dispatch (0x10, 0x11, 0x14, 0x19, 0x22, 0x27, 0x2E, 0x31, 0x3E, 0x85); DEM owns event/DTC storage, UDS status byte and clear/enable settings. DCM does not store DTCs | `SRC-029`: [DCM R23-11](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf); `SRC-030`: [DEM R23-11](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) | 2026-12-25 | Standard |
| U0140 "Lost Communication With Body Control Module" is a generic receiver-side lost-communication DTC; it is not proof of a failed BCM or a BCM self-fault, and format mapping to UDS DTCs must be explained | `SRC-033`: [U0140](https://www.obd-codes.com/u0140); `SRC-030`: [DEM R23-11](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) | 2026-12-25 | Verified (secondary reference; official SAE J2012/ISO 15031-6 text not fetched) |
| AUTOSAR Adaptive UCM is a machine-level update/rollback functional cluster (ara::com, State Management UpdateRequest, A/B partitions or backups); it is not the complete OTA ecosystem or R156 compliance | `SRC-037`: [UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf); `SRC-043`: [MICROSAR Connect Update Manager](https://www.vector.com/en/product/microsar-connect/update-manager/) | 2026-12-25 | Standard / Vendor claim |
| AP Platform Health Management (Alive/Deadline/Logical supervision) notifies State Management; it does not by itself prove ISO 26262 FFI | `SRC-036`: [PHM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_PlatformHealthManagement.pdf); `SRC-035`: [EM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_ExecutionManagement.pdf) | 2026-12-25 | Standard |
| 300 ms auto-light response, 2 s walk-away locking and the body timing values are not fixed by FMVSS 108, UN R48/R148/R149/R150, R155, R156 or ISO/SAE 21434 | `SRC-012`: [FMVSS 108](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.108); `SRC-013`: [UNECE 41-60 / R48](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-41-60); `SRC-014`; `SRC-021`..`SRC-023` | 2026-12-25 | Verified (absence); all such values remain `(illustrative)` |
| FMVSS 118 and UN R21 both use a 100 N anti-pinch compliance limit under specified test rods, but test band and reopening options differ (FMVSS 118: 125 mm or start/200 mm rod; UN R21: 50 mm or start/200 mm rod in the 200-4 mm band) | `SRC-018`: [FMVSS 118](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.118); `SRC-020`: [UN R21 Rev.2 Amend.2](https://www.unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/r021r2a2e.pdf) | 2026-12-25 | Standard (confirm current consolidated R21 text before homologation) |
| UN R48 = installation; R148 = light-signalling devices; R149 = road illumination devices; R150 = retro-reflective devices; FMVSS 108 = U.S. lighting standard | `SRC-012`, `SRC-013`, `SRC-014` (URLs above) | 2026-12-25 | Standard |
| "Pre-certified ASIL D" for an OS/hypervisor is an SEooC/product-scope vendor statement; isolation does not by itself prove FFI | `SRC-049`..`SRC-053` in [SOURCES.md](./SOURCES.md) | 2026-12-25 | Standard / Vendor claim |
| Mermaid v13 block-diagram docs use `block columns N` and contain no `block-beta` token; GitHub docs advise checking deployed Mermaid version with `mermaid info` | `SRC-066`: [Mermaid block syntax](https://mermaid.js.org/syntax/block.html); `SRC-067`: [GitHub Creating diagrams](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/creating-diagrams); `SRC-068`: [mermaid@13.0.0](https://github.com/mermaid-js/mermaid/releases/tag/mermaid%4013.0.0) | 2026-12-25 | Verified (tooling docs) |

### 2.2 New URLs cited in this note (local reference table)

These `LC-REF-*` IDs are **local to this note** and are not entries in the canonical [SOURCES.md](./SOURCES.md) register. All were accessed **2026-12-26**.

| Local ID | Title / publisher | URL | Accessed | Tier and verification note |
|---|---|---|---|---|
| `LC-REF-001` | Automotive SPICE Process Reference Model / Process Assessment Model Version 4.1, VDA QMC WG13, dated 2026-08-24 | https://vda-qmc.de/wp-content/uploads/2026/09/Automotive-SPICE-PAM-v41.pdf | 2026-12-26 | Normative; live PDF HTTP 200, 159 pages, process IDs/names/purposes extracted |
| `LC-REF-002` | Automotive SPICE Publications, VDA QMC (v4.1 English authoritative; release 4.1 / August 2026) | https://vda-qmc.de/en/automotive-spice/automotive-spice-veroeffentlichungen/ | 2026-12-26 | Normative publisher; live HTTP 200 |
| `LC-REF-003` | MISRA C:2025 product page, The MISRA Consortium Limited | https://misra.org.uk/product/misra-c2025/ | 2026-12-26 | Normative publisher; live HTTP 200; states updated March 2025, current version, supersedes 2023/2019/2012/2004/1998 |
| `LC-REF-004` | MISRA FAQs (version history of MISRA C) | https://misra.org.uk/faqs | 2026-12-26 | Normative publisher; live HTTP 200; confirms MISRA C:2025 published March 2025 |
| `LC-REF-005` | Specification of SW-C End-to-End Communication Protection Library, AUTOSAR CP R23-11, Document ID 428 | https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf | 2026-12-26 | Normative; live PDF HTTP 200, 230 pages; E2E profiles with CRC/counter/Data ID, E2E State Machine; receiver timeout explicitly outside E2E Library |
| `LC-REF-006` | ISO 26262-4:2018, Product development at the system level | https://www.iso.org/standard/68386.html | 2026-12-26 | Normative catalogue; edition 2, 2018-12; title/abstract via ISO catalogue snapshot (live host 403 to automated client) |
| `LC-REF-007` | ISO 26262-5:2018, Product development at the hardware level | https://www.iso.org/standard/68387.html | 2026-12-26 | Normative catalogue; edition 2, 2018-12; title/abstract via ISO catalogue snapshot (live host 403) |
| `LC-REF-008` | ISO 26262-8:2018, Supporting processes | https://www.iso.org/standard/68390.html | 2026-12-26 | Normative catalogue; edition 2, 2018-12; title/abstract via ISO catalogue snapshot (live host 403) |
| `LC-REF-009` | 49 CFR 571.135 / FMVSS No. 135, Light vehicle brake systems | https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.135 | 2026-12-26 | Normative; text verified via eCFR current section and Cornell LII mirror https://www.law.cornell.edu/cfr/text/49/571.135 (HTTP 200) |
| `LC-REF-010` | UN Regulation No. 13, Uniform provisions concerning the approval of vehicles of categories M, N and O with regard to braking (consolidated 2026 text [2026/746]) | https://eur-lex.europa.eu/eli/reg/2026/746/oj/eng | 2026-12-26 | Normative; live HTTP 200 HTML; paragraph 1.1 scope M2/M3/N/O and M1 braking exclusively in R13-H confirmed |

### 2.3 Claims from the new URLs

| Claim | Local ID and URL | Accessed | Status |
|---|---|---|---|
| ASPICE 4.1 normative process names: `SYS.1 Requirements Elicitation`, `SYS.2 System Requirements Analysis`, `SYS.3 System Architectural Design`, `SWE.1 Software Requirements Analysis`, `SWE.2 Software Architectural Design`, `SWE.3 Software Detailed Design and Unit Construction`, `SWE.4 Software Unit Verification`, `HWE.1 Hardware Requirements Analysis`, `HWE.2 Hardware Design`, `HWE.3 Verification against Hardware Design`, `HWE.4 Verification against Hardware Requirements` | `LC-REF-001`: https://vda-qmc.de/wp-content/uploads/2026/09/Automotive-SPICE-PAM-v41.pdf | 2026-12-26 | Standard |
| ASPICE 4.1 is a maintenance revision of 4.0 (removal of MLE.2 BP5 and editorial changes); English version on vda-qmc.de is authoritative | `LC-REF-001`, `LC-REF-002` (URLs above) | 2026-12-26 | Standard |
| ISO 26262:2018 part structure supporting the chain: Part 3 HARA/Safety Goal, Part 4 system-level TSR and safety mechanism allocation, Part 5 hardware level, Part 6 software level (SSR, software safety mechanisms, unit design/implementation, unit verification), Part 8 supporting processes, Part 9 ASIL-oriented and safety-oriented analyses | `LC-REF-006`, `LC-REF-007`, `LC-REF-008` plus `SRC-045`, `SRC-046`, `SRC-047` | 2026-12-26 / 2026-12-25 | Standard (catalogue-level) |
| MISRA C:2025 is the current MISRA C edition, published March 2025; it supersedes MISRA C:2023, 2019, 2012, 2004 and 1998 | `LC-REF-003`: https://misra.org.uk/product/misra-c2025/; `LC-REF-004`: https://misra.org.uk/faqs | 2026-12-26 | Standard |
| AUTOSAR CP E2E Library R23-11 (doc ID 428) detects communication faults (repetition, loss, delay, insertion, masquerade, incorrect sequence/addressing, corruption) with profiles using CRC, sequence counter and Data ID, plus an E2E State Machine; for an event-driven receiver a timeout mechanism is required but **"The timeout mechanism is not a part of E2E Library"** | `LC-REF-005`: https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf | 2026-12-26 | Standard |
| FMVSS No. 135 specifies service brake and associated parking brake requirements for passenger cars and light vehicles (GVWR <= 3,500 kg); parking brake must be friction type with solely mechanical means to retain engagement; ABS cannot be manually disabled | `LC-REF-009`: https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.135 | 2026-12-26 | Standard |
| UN R13 scope paragraph 1.1 applies to vehicles of categories M2, M3, N and O with regard to braking; braking requirements for category M1 are exclusively in UN R13-H | `LC-REF-010`: https://eur-lex.europa.eu/eli/reg/2026/746/oj/eng | 2026-12-26 | Standard |

### 2.4 Correct ISO 26262 safety-chain decomposition for level-chain documents

| Chain step | Normative basis | What to write in a level-chain row | What not to write |
|---|---|---|---|
| HARA -> Safety Goal | ISO 26262-3:2018 (`SRC-045`) | Hazard, hazardous event, ASIL derived from S/E/C, Safety Goal statement | "Anti-pinch is ASIL B" without a project HARA |
| Safety Goal -> TSR | ISO 26262-4:2018 (`LC-REF-006`) | Technical safety requirements, FTTI allocation, safe state, vehicle-level architecture constraints | A universal FTTI number such as "FTTI = 100 ms from ISO 26262" |
| TSR -> hardware and software allocation | ISO 26262-4 (`LC-REF-006`), Part 5 (`LC-REF-007`), Part 6 (`SRC-046`) | TSR allocated to HWE elements and SWE.1 SSR; FFI/DFA via Part 6 Annex D/E (informative) and Part 9 (`SRC-047`) | Treating hardware and software safety mechanisms as interchangeable without allocation evidence |
| SSR -> safety mechanism | ISO 26262-6:2018 (`SRC-046`) | Software safety mechanism (plausibility, E2E check, monitor, safe-state transition) at module level (`SWE.3` repo) | Calling the Safety Goal itself a "safety mechanism" |
| Safety mechanism -> code guard | ISO 26262-6:2018 (`SRC-046`); MISRA C:2025 (`LC-REF-003`) | Defensive guard in the `SWE.4` code snippet (bounds check, E2E status check, Dem event report, fail-safe default) | Claiming the snippet is unit verification evidence for ASPICE `SWE.4` |

---

## 3. Common Misconceptions to Avoid

| # | Misconception | Correct position | Evidence |
|---|---|---|---|
| 1 | "This feature is ASIL D/B because of its name" (e.g. "anti-pinch = ASIL B", "EPB = ASIL D", "VCU = ASIL D") | ASIL is the outcome of a project HARA (severity, exposure, controllability) in ISO 26262-3. Until a HARA exists, mark every ASIL `(illustrative)` or `(assumption)`. | `SRC-044`, `SRC-045`, `SRC-047`, `REALITY_CHECK_REPORT.md` section 4.1 |
| 2 | "300 ms is an auto-light regulatory deadline" | No fetched lighting regulation fixes 300 ms; it is an OEM/engineering example. Keep `(illustrative)` or tie to a named OEM spec. Same for 2 s walk-away locking and body supervision timings. | `SRC-012`..`SRC-015`, `SRC-021`..`SRC-023`; `REALITY_CHECK_REPORT.md` section 4.1 |
| 3 | "The feature/ECU is R155 certified" | R155 (CSMS) and R156 (SUMS) are audit-based type-approval management systems obtained by vehicle manufacturers, not per-feature or per-ECU certificates. ISO/SAE 21434 is the engineering process standard; ISO 24089 covers software update engineering. | `SRC-014`, `SRC-021`, `SRC-022`, `SRC-023` |
| 4 | "Using AUTOSAR Adaptive UCM gives full OTA / R156 compliance" | UCM is a machine-level update/rollback functional cluster; OTA also needs backend campaign orchestration, vehicle-level update management, connectivity/security and SUMS/ISO 24089 evidence. | `SRC-037`, `SRC-043`, `SRC-022`, `SRC-023`, `SRC-014` |
| 5 | "U0140 means the BCM has failed, and it is a UDS DTC" | U0140 is a generic receiver-side "Lost Communication With Body Control Module" DTC recorded by other modules. AUTOSAR DEM separates SAE J2012_4 DTCs from UDS DTCs; explain format mapping before calling it a UDS DTC. | `SRC-033`, `SRC-030`, `SRC-032` |
| 6 | "MISRA C:2025 is a draft / MISRA C:2023 or MISRA C:2012 is current" | MISRA C:2025 (March 2025) is the current edition and supersedes MISRA C:2023 (which itself superseded 2019/2012). Cite MISRA C:2025 explicitly; CERT C is a separate guideline set. | `LC-REF-003`, `LC-REF-004` |
| 7 | "Repo SWE.3 = ASPICE SWE.3 and repo SWE.4 = ASPICE SWE.4" | ASPICE 4.1 `SWE.3` covers detailed design AND unit construction; `SWE.4` is Software Unit Verification. Repo labels are a documentation convention and must be reported with their ASPICE mapping. | `LC-REF-001`, `REQUIREMENT_DECOMPOSITION_STANDARD.md` section 1 |
| 8 | "ASPICE 4.1 defines ASIL/FTTI, or passing a V-Model gate gives ASPICE/ISO 26262 certification" | ASPICE assesses process capability (ISO/IEC 330xx); ISO 26262 defines functional safety. Spec Kit V-Model gates are workflow gates, not certification, HARA, safety case or tool qualification. | `LC-REF-001`, `SRC-044`..`SRC-047`, `SRC-070`, `SRC-071` |
| 9 | "UN R13 is the passenger-car braking rule" | UN R13 applies to M2/M3/N/O; M1 passenger-car braking is exclusively in UN R13-H. In the U.S., FMVSS 135 covers light-vehicle brake systems. Match vehicle category and jurisdiction. | `LC-REF-010`, `LC-REF-009` |
| 10 | "FMVSS 118 and UN R21 are the same anti-pinch rule" | Both use 100 N under specified test rods, but test band and reopening options differ (125 mm vs 50 mm; 200-4 mm band belongs to R21). 100 N is a compliance limit, not a calibration target. | `SRC-018`, `SRC-020`, `web-research-sources.md` section 3 |
| 11 | "AUTOSAR DCM stores the DTC" | DCM dispatches UDS services (0x14 ClearDiagnosticInformation, 0x19 ReadDTCInformation, 0x85 ControlDTCSetting, 0x27 SecurityAccess, 0x3E TesterPresent); DEM owns event/DTC storage and UDS status availability. | `SRC-029`, `SRC-030` |
| 12 | "AUTOSAR E2E Library also provides the message timeout" | E2E profiles protect CRC/counter/Data ID and use an E2E State Machine; for event-driven receivers a separate timeout mechanism is required and is explicitly **not** part of the E2E Library. | `LC-REF-005` |
| 13 | "A pre-certified ASIL D OS/hypervisor makes the whole ECU ASIL D" | Vendor certificates cover specific products/assumptions of use (SEooC). The integrator still owns HARA, configuration, dependent failure analysis, FFI evidence and the safety case; check exact certificate scope. | `SRC-049`..`SRC-053`; `REALITY_CHECK_REPORT.md` section 4.1 |
| 14 | "SOTIF is an ASIL level or replaces ISO 26262" | ISO 21448:2022 SOTIF addresses functional insufficiencies and foreseeable misuse; it complements ISO 26262 for ADAS/perception and is not an ASIL. | `SRC-048`, `SRC-046` |
| 15 | "`block-beta` is safe in all GitHub Mermaid renders" | Mermaid v13 block docs use `block columns N` and contain no `block-beta` token; GitHub does not pin a version in its docs. Prefer `flowchart`, `sequenceDiagram`, `stateDiagram-v2` and verify `block-beta` on the target renderer before use. | `SRC-066`, `SRC-067`, `SRC-068` |

---

## 4. Checklist for Reviewing Any Level-Chain Document

### 4.1 Process and label accuracy
- [ ] State the documentation convention and report the ASPICE 4.1 normative mapping for every level label used (use section 1 of this note; no paraphrases such as "Extract System Requirements" presented as ASPICE names).
- [ ] Explicitly flag `SWE.3` (repo module/detailed design) and `SWE.4` (repo code-level design) as diverging from ASPICE 4.1 `SWE.3` (detailed design + unit construction) and `SWE.4` (Software Unit Verification).
- [ ] Mark `DOM` as OEM/domain context (not an ASPICE ID) and map ECU allocation to `SYS.3 System Architectural Design`; note that `HWE.4 Verification against Hardware Requirements` has no separate repo level label.
- [ ] Make no claim of ASPICE capability level, ISO 26262 certification, R155/R156 approval or SOTIF compliance from a level-chain document alone.

### 4.2 Safety chain and values
- [ ] Each Safety Goal traces to a HARA item; ASIL is either project-HARA sourced or explicitly `(illustrative)` / `(assumption)`. Never infer ASIL from the feature name.
- [ ] TSR, SSR, safety mechanism and code guard are distinct rows; FTTI, safe state and fault detection/reaction times are item-specific and sourced or marked illustrative.
- [ ] FFI/DFA references use ISO 26262-6:2018 Annex D/E (informative) and ISO 26262-9:2018; hardware mechanisms trace to ISO 26262-5:2018.
- [ ] All numeric thresholds (timing, current, force, lux, debounce, sample rate, DTC numbers, pin numbers) are sourced to an identified standard/datasheet or marked `(illustrative)` / `(assumption)`.
- [ ] Regulatory regimes are kept separate: FMVSS vs UNECE, UN R13 vs R13-H, FMVSS 118 vs UN R21, FMVSS 108 vs R48/R148/R149/R150. No invented "300 ms" or "125 mm in R21" numbers.
- [ ] Check every numeric value against the canonical [calibration-reconciliation.md](../../book/01d-domain-ecu-vmodel/audits/calibration-reconciliation.md) ledger (CR-001..CR-020). Any item marked Resolved uses the cited 2026 primary source; any item marked Owned-by-OEM or Variant-specific stays *(illustrative)* / *(assumption)* until OEM HARA, TARA, WCET and calibration sign-off.

### 4.3 Traceability and ID discipline
- [ ] All nine mandatory requirement-group H2 sections are present and non-empty (or justified `N/A -- reason`), each with the 8 required columns.
- [ ] All four chain tables exist with all required level rows (`SYS.1`, `SYS.2`, `SWE.1`, `SWE.3`, `SWE.4`; `DOM`, `HWE.1`-`HWE.3` in the hardware/domain chain), minimum 20 requirement rows and 20 chain rows.
- [ ] Every requirement row cites at least one real canonical ID (`REQ-BODY-*`, `REQ-DDM-*`, `REQ-001`, `SWC-*`, etc.); chain IDs use the standard prefixes (`DOM-`, `SYS1-`, `SYS2-`, `HWE-`, `SWE1-`, `SWE2-`, `SWE3-`, `SWE4-`, `SF-`, `NFR-`, `IF-`, `SEC-`, `ALG-`) and never collide with or renumber existing IDs.
- [ ] Bidirectional consistency holds between requirement groups, chain tables, scenario IDs and existing traceability matrices.

### 4.4 Interface, diagnostics, security and OTA
- [ ] E2E protection (CRC/counter/Data ID, E2E State Machine) is paired with a separate receiver-side timeout/supervision mechanism; do not attribute timeout to the E2E Library.
- [ ] UDS service IDs are correct (0x14 clear, 0x19 read, 0x85 ControlDTCSetting, 0x27 SecurityAccess, 0x3E TesterPresent, 0x10/0x11 session/reset, 0x22/0x2E DID read/write, 0x31 RoutineControl); DCM dispatch is distinguished from DEM event/DTC storage.
- [ ] U0140, if mentioned, is described as receiver-side lost communication with the BCM, not a BCM self-fault; UDS vs SAE J2012_4 DTC format mapping is explained.
- [ ] Security rows link to ISO/SAE 21434 TARA and keep R155 (CSMS), R156 (SUMS), ISO 24089 and AUTOSAR AP UCM scopes distinct.

### 4.5 Code-level and diagrams
- [ ] `SWE.4` snippet follows MISRA C:2025 (and CERT C where claimed): no dynamic allocation in safety-related units, bounded loops, explicit initialisation, static const lookup tables, E2E/Dem guards before actuation, dual-inverted safety storage where ASIL applies; marked illustrative.
- [ ] All seven mandatory H2 views exist: six valid Mermaid diagrams plus the SWE.3 module contract and SWE.4 code snippet; diagram labels are ASCII-only (no arrows, smart quotes, degree/micro symbols) and punctuation-containing labels are quoted.
- [ ] Mermaid uses `flowchart`, `sequenceDiagram` and `stateDiagram-v2` as the safe baseline; `block-beta` only after verifying rendering on the target GitHub Mermaid version (`SRC-066`, `SRC-067`, `SRC-068`). Do not label Mermaid as SysML v2 (`SRC-063`).
- [ ] `## Reality Cross-Check` and `## References` are present, with inline URLs, access dates (2026-12-25/26), `SRC-*` IDs where available, new URLs listed in a local reference table, and status tags (`Standard`, `Vendor claim`, `Verified`, `(illustrative)`).

### 4.6 Automated checks
- [ ] `node scripts/validate-mermaid.mjs` -- pass (or report errors only in the file under review).
- [ ] `node scripts/check_repo.mjs` -- no broken relative links or duplicate body ID definitions in the file under review.
- [ ] `node scripts/validate-level-chains.mjs` -- no errors in the file under review (concurrent in-progress files may fail independently).
- [ ] For flagship specs, `scripts/verify-all.ps1` V-model validators remain 100%.

---

## References

**Local framework and evidence documents**
1. [Requirement Decomposition Standard](../REQUIREMENT_DECOMPOSITION_STANDARD.md) -- authoritative repository level labels and chain rules.
2. [Level-chain template](../../templates/level-chain-template.md) -- H2/H3 order and column layouts.
3. [Source Register](./SOURCES.md), [Reality Cross-Check Report](./REALITY_CHECK_REPORT.md), [Web Research Findings](./web-research-sources.md) -- pre-existing verified evidence (accessed 2026-12-25).

**New URLs introduced in this note (all accessed 2026-12-26)**
4. `LC-REF-001`: [Automotive SPICE PRM/PAM v4.1, VDA QMC](https://vda-qmc.de/wp-content/uploads/2026/09/Automotive-SPICE-PAM-v41.pdf) -- accessed 2026-12-26, Standard.
5. `LC-REF-002`: [Automotive SPICE Publications, VDA QMC](https://vda-qmc.de/en/automotive-spice/automotive-spice-veroeffentlichungen/) -- accessed 2026-12-26, Standard.
6. `LC-REF-003`: [MISRA C:2025, The MISRA Consortium Limited](https://misra.org.uk/product/misra-c2025/) -- accessed 2026-12-26, Standard.
7. `LC-REF-004`: [MISRA FAQs](https://misra.org.uk/faqs) -- accessed 2026-12-26, Standard.
8. `LC-REF-005`: [AUTOSAR CP SWS E2E Library R23-11 (Document ID 428)](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) -- accessed 2026-12-26, Standard.
9. `LC-REF-006`: [ISO 26262-4:2018](https://www.iso.org/standard/68386.html) -- accessed 2026-12-26, Standard (catalogue snapshot).
10. `LC-REF-007`: [ISO 26262-5:2018](https://www.iso.org/standard/68387.html) -- accessed 2026-12-26, Standard (catalogue snapshot).
11. `LC-REF-008`: [ISO 26262-8:2018](https://www.iso.org/standard/68390.html) -- accessed 2026-12-26, Standard (catalogue snapshot).
12. `LC-REF-009`: [49 CFR 571.135 / FMVSS No. 135](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.135) and [Cornell LII mirror](https://www.law.cornell.edu/cfr/text/49/571.135) -- accessed 2026-12-26, Standard.
13. `LC-REF-010`: [UN Regulation No. 13 (consolidated 2026 text, EUR-Lex)](https://eur-lex.europa.eu/eli/reg/2026/746/oj/eng) -- accessed 2026-12-26, Standard.

**Key pre-existing sources reused (full register in `SOURCES.md`, all accessed 2026-12-25)**
14. `SRC-014`: [UNECE 1958 Agreement addenda 141-160 (R148/R149/R150/R155/R156)](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-141-160) -- Standard.
15. `SRC-018`: [49 CFR 571.118 / FMVSS No. 118](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.118) -- Standard.
16. `SRC-020`: [UN R21 Rev.2 Amend.2](https://www.unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/r021r2a2e.pdf) -- Standard (confirm current consolidated text).
17. `SRC-021`: [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html); `SRC-022`: [ISO 24089:2023](https://www.iso.org/standard/77796.html); `SRC-023`: [VCA Cyber Security and Software Updating](https://www.vehicle-certification-agency.gov.uk/connected-and-automated-vehicles/cyber-security-and-software-updating/) -- Standard / Verified.
18. `SRC-029`: [AUTOSAR CP DCM R23-11](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf); `SRC-030`: [AUTOSAR CP DEM R23-11](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf); `SRC-033`: [U0140](https://www.obd-codes.com/u0140) -- Standard / Verified.
19. `SRC-037`: [AUTOSAR AP UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf); `SRC-043`: [MICROSAR Connect Update Manager](https://www.vector.com/en/product/microsar-connect/update-manager/) -- Standard / Vendor claim.
20. `SRC-044`..`SRC-048`: [ISO 26262-1:2018](https://www.iso.org/standard/68383.html), [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), [ISO 21448:2022](https://www.iso.org/standard/77490.html) -- Standard.
21. `SRC-066`, `SRC-067`, `SRC-068`: [Mermaid block syntax](https://mermaid.js.org/syntax/block.html), [GitHub Creating diagrams](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/creating-diagrams), [mermaid@13.0.0](https://github.com/mermaid-js/mermaid/releases/tag/mermaid%4013.0.0) -- Verified (tooling docs).

---
*This note is an independent standards accuracy review of the framework. It does not review any in-progress chain documents and is not a safety assessment or homologation statement.*
