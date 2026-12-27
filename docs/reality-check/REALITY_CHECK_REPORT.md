# Reality Cross-Check Report

**Date:** 2026-12-25
**Scope:** Domain-first handbook (`book/`), ECU/SWC packages (`ecus/`), flagship V-Model specs (`specs/001..003`), diagrams (`diagrams/`), templates and contributor workflow.
**Evidence base:** 71 fetched/captured sources in [SOURCES.md](./SOURCES.md), with topic findings and corrections in [web-research-sources.md](./web-research-sources.md).
**Companion automated checks:** `node scripts/validate-mermaid.mjs`, `node scripts/check_repo.mjs`, and `scripts/verify-all.ps1` (V-Model coverage + status + hazard gates).

---

## 1. Method and evidence limits

1. Public standards, regulators, vendors, open-source projects and industry bodies were fetched directly where possible. `iso.org`, `unece.org`, `webstore.ansi.org` and several vendor hosts returned 403/404 or reset connections; those canonical URLs were checked through Internet Archive captures instead.
2. Each source in [SOURCES.md](./SOURCES.md) records title/publisher, URL, access date (`2026-12-25`), topic, trust tier and verification note. Sources that could not be fetched are listed separately and are **not** used as evidence.
3. Claims in the repository were compared against those sources and against each other. Where a number or ASIL label is an engineering example rather than a normative value, it must remain marked `(illustrative)` or be tied to an OEM/regulation source.
4. Normative standards text is usually paywalled. Catalogue titles, scopes, editions and public summaries were checked; detailed clause text is not reproduced as if it were read from a purchased copy.
5. This is a documentation and model consistency review, not a safety assessment, homologation test or tool qualification.

---

## 2. Findings that match public reality

| Area | Repository representation | Verification result |
|---|---|---|
| Body ECUs and networks | BCM, door, seat, lighting and zone controllers with CAN FD, LIN and Ethernet; LIN and CAN FD are design choices, not a single mandatory topology | Supported by TI BCM solution/reference material, LIN 2.2A, Bosch CAN FD / ISO 11898-1, and vendor zonal/gateway products (`SRC-001`..`SRC-011`). The handbook treats centralized BCM versus zonal/domain distribution as an OEM-dependent architecture choice. |
| Exterior lighting regulation split | FMVSS 108 as U.S. lighting rule; UNECE R48 installation; R148/R149/R150 device families kept separate | Confirmed by eCFR XML and UNECE addenda (`SRC-012`, `SRC-013`, `SRC-014`). |
| Lighting diagnostics | Open-load detection harder for LEDs than halogen; PWM/freewheeling can cause false open-load indications | TI TIDA034, TI SLVAG33 and ON Semiconductor NCV7755 support the general engineering explanation (`SRC-002`, `SRC-016`, `SRC-017`). |
| Auto light control | OEM function combining switch, ambient-light sensor and logic; 300 ms response and 7000 lux thresholds are illustrative/calibrated values | No fetched regulation mandates a 300 ms auto-light transition or a universal lux threshold; repository text marks these values illustrative (`SRC-012`..`SRC-015`). |
| Power-window anti-pinch | Detection by Hall/position feedback and motor-current/ripple monitoring; 100 N limit; separate FMVSS 118 and UNECE R21 test/reopening rules | Both regimes use 100 N but differ in test band, rod and reopening distance. Repository pages describe the 100 N limit and the two regimes separately and say values are not calibration targets (`SRC-018`..`SRC-020`). |
| Access, keyless entry and cybersecurity | PEPS relay attack threat; ISO/SAE 21434 engineering; UNECE R155/R156 management-system approvals; ISO 24089 update engineering; UNECE R116 anti-theft/alarm | Scope distinctions match public sources and VCA guidance (`SRC-014`, `SRC-021`..`SRC-025`). The 2 s walk-away lock requirement is clearly an OEM/engineering example, not a regulation value. |
| Diagnostics | UDS application services over DoCAN/DoIP; DCM service dispatch; DEM event/DTC storage; U0140 is a receiver-side lost-communication DTC | AUTOSAR DCM/DEM R23-11 tables, ISO 14229/15765/13400 titles and the OBD-Codes U0140 description support these statements (`SRC-026`..`SRC-033`). Repository entries describe U0140 as recorded by receiving ECUs, not a BCM self-fault. |
| AUTOSAR Classic vs Adaptive | Classic for statically configured real-time ECUs, Adaptive for POSIX/service-oriented high-performance ECUs; coexistence in one vehicle; shared Foundation specs | Supported by AUTOSAR Foundation/Classic/Adaptive pages and vendor stacks (`SRC-005`, `SRC-006`, `SRC-034`, `SRC-039`, `SRC-040`). |
| Middleware health and update | Platform Health Management supervises and notifies; UCM is a machine-level update/rollback functional cluster, not the complete OTA ecosystem or R156 compliance | AP EM/PHM/SM/UCM material, Vector MICROSAR Update Manager, ISO 24089 and R156 support this distinction (`SRC-022`, `SRC-023`, `SRC-035`..`SRC-038`, `SRC-043`). |
| Safety and mixed-criticality | ASIL comes from HARA; OS/hypervisor pre-certification is SEooC/product-scope; isolation does not by itself prove FFI | ISO 26262 parts 1/3/6/9, QNX/Vector/EB vendor pages and the FFI discussion agree (`SRC-044`..`SRC-047`, `SRC-049`..`SRC-053`). Repository pages mark ASIL labels as illustrative pending HARA. |
| ADAS | Heterogeneous SoC safety islands are not uniformly ASIL D; SOTIF is separate from ISO 26262; sensor sets vary by platform | TI TDA4VM distinguishes MCU-domain ASIL D/SIL 3 from main-domain ASIL B/SIL 2 on select part numbers; ISO 21448 and Euro NCAP lists support the functional distinctions (`SRC-048`, `SRC-054`..`SRC-057`). |
| Powertrain / VCU | VCU coordinates torque and energy; BMS, inverter, OBC/DC-DC and thermal management are separate subsystems; torque arbitration is an OEM design pattern | TI VCU and EV/HEV pages support subsystem boundaries (`SRC-058`, `SRC-059`). Gear/shift-by-wire remains a documented research gap. |
| Cockpit | Mixed-criticality cockpit designs use Android/Linux/QNX/Adaptive/hypervisor combinations; AAOS is not positioned as an ASIL-D RTOS; safety chime/display paths use separate safety elements | AAOS, AGL and QNX sources support a multi-OS, separated-safety-path description (`SRC-049`, `SRC-060`..`SRC-062`). |
| Diagrams and MBSE | Mermaid is used for GitHub-renderable diagrams; OMG SysML v2 textual files are labeled drafts and are not tool-validated | OMG SysML v2, Mermaid and GitHub diagram docs support this separation (`SRC-063`..`SRC-068`). Required diagrams use stable Mermaid styles (`flowchart`, `stateDiagram-v2`, `sequenceDiagram`). |
| Spec Kit and V-Model extension | GitHub Spec Kit v1.5.1 and community `spec-kit-v-model` v0.7.2 are separate projects; ISO 26262 support is a workflow/domain profile, not certification | Upstream READMEs/releases and changelog confirm versions and scope (`SRC-069`..`SRC-071`). Generated artifacts pass the extension's local validation gates; they are not a safety case. |

---

## 3. Corrections applied during the reality check

| Change | Location | Reason |
|---|---|---|
| Replaced NXP MC09XS3400 references with ON Semiconductor NCV7755 | `book/02-domains/body/README.md`, `book/02-domains/body/02-ecus-and-components.md`, `book/07-problem-patterns/PP-BODY-002-exterior-led-open-load-false-dtc.md` | The NXP datasheet URL returned 404 at check time and could not be archived. NCV7755 load switching, PWM and open-load diagnostic capability is supported by a fetched vendor datasheet (`SRC-016`). The unverified `OLLED` bit detail was removed. |
| Replaced non-hex seat DTC placeholder `B1G01` with illustrative `B1E50` | Seat function page, seat deep dive, body diagnostics pages | `G` is not valid hex in SAE J2012-style 5-character DTCs. `B1E50` is explicitly documented as an illustrative body code, not an OEM allocation. |
| Tightened U0140 wording | Diagnostic catalogue, exterior lighting and door pages | U0140 is a generic receiver-side timeout ("Lost Communication With Body Control Module"), not proof of a failed BCM or a BCM self-fault. |
| Clarified illustrative status of timings | Auto-light and door/window pages, flagship specs | 300 ms low-beam target, 2 s walk-away lock, 100 ms/50 ms reversal targets and 20/100/200/300 ms supervision timings are engineering/OEM examples unless a cited standard fixes them. |
| Added source-verification caveats for standards | `SOURCES.md`, `web-research-sources.md` | ISO/UNECE pages were checked via archive captures where live hosts blocked automated access; R21 wording is from Rev.2 Amend.2 and current consolidated text must be confirmed before homologation. |
| Aligned traceability rows to real SWCs | `book/04-requirements/traceability-matrix.md` | Replaced planned placeholders with `SWC-DDM-LOCK`, `SWC-BCM-LIGHT`, `SWC-LIGHT-BEAM`, `SWC-DDM-WIN` and their real requirement/scenario IDs where those pages existed. |

---

## 4. Deliberately retained limitations and open verification items

These items are **not** hidden as facts. They are recorded as assumptions, open questions, or follow-up work.

### 4.1 Standards and regulatory values
- **300 ms auto-light timing** is not found in FMVSS 108, UNECE R48, R148, R149 or R150. Keep it illustrative until an OEM requirement or sensor/lighting component specification is attached (`SRC-012`..`SRC-015`).
- **Anti-pinch reopening distances** differ between FMVSS 118 (125 mm or start/200 mm rod options) and UNECE R21 (50 mm or start/200 mm options; 200-4 mm test band). The spec must keep the regimes separate and confirm the current consolidated R21 text with the approval authority (`SRC-018`..`SRC-020`).
- **100 N** is a compliance limit under specified test rods/bands, not a calibration target. Design margins for seal stiffness, temperature, voltage, ageing and measurement tolerance remain required.
- **Walk-away locking within 2 s** is an OEM/engineering requirement, not a value fixed by R155, R156 or ISO/SAE 21434 (`SRC-014`, `SRC-021`..`SRC-023`).
- **R155/R156** are type-approval management-system regulations (CSMS/SUMS) for manufacturers; a feature or ECU is not "R155 certified" by itself.
- **QNX certification**: vendor material states ASIL D / IEC 61508 SIL 3 on one product page, while a 2026 press item claims SIL 4. Treat both as vendor statements to be checked against the exact certificate scope (`SRC-049`..`SRC-051`).
- **ASIL labels** in body, ADAS, VCU and cockpit pages are labelled illustrative until project HARA outputs exist. A feature name does not determine ASIL (`SRC-044`..`SRC-047`).

### 4.2 Vendor material that could not be fetched
- **A2B audio bus**: Analog Devices pages returned connection resets and no archive capture was available. The infotainment/cockpit pages use A2B as a vendor/illustrative example, with Ethernet AVB/TSN and I2S/TDM noted as alternatives. Any future quantitative A2B bandwidth/topology claim requires a fetched ADI source (listed as unverified in `web-research-sources.md`).
- **Microchip AVR480 application note (`doc7559`)**: returned HTTP 403 and no archive capture was found. Current-ripple anti-pinch sensing is also described in the academic paper and TI Hall-sensor material, but detailed AVR480-specific claims (blocking-point learning, test-rod deflection) should be treated as vendor background until the PDF is retrieved and attached (`SRC-003`, academic source in `web-research-sources.md`).
- **ISO 15031-6 / SAE J2012 official pages** were not fetched; U0140 wording relies on secondary OBD references and AUTOSAR DEM DTC-format material. Confirm the official DTC text before production use.
- **Qualcomm Snapdragon cockpit pages** are JavaScript-only shells; no technical claims from those pages are used.
- **NXP TJA1101B, ST BCM, and other guessed vendor pages** were not used as evidence unless fetched. Only fetched vendor URLs remain in the handbook.

### 4.3 Cross-document consistency backlog
The automated gates check duplicate IDs, link integrity and per-spec coverage. They do not prove that two independently authored pages use identical timing assumptions. Known items to reconcile in a follow-up calibration pass:

| Topic | Difference observed | Handling now |
|---|---|---|
| Auto-light sensor persistence | BCM SWC uses 1 s fail/debounce values; spec 002 uses 60 ms/100 ms illustrative values | Spec 002 open questions/dependencies already flag reconciliation; document as illustrative design alternatives until a functional timing spec is approved. |
| Door/body network | Door-control page uses CAN FD 20 ms supervision / 200 ms timeout; door-module SWCs use body LIN 20 ms frames / 100-300 ms timeouts | Describes different OEM network allocations (centralized CAN FD vs LIN door module); choose one per vehicle variant before detailed design. |
| Anti-pinch sampling | Spec 003 uses 10 ms master cycle; some body/DDM pages mention 20 ms | Keep detection-to-reversal requirement (<=100 ms illustrative, 50 ms design target) as the binding requirement; sample-rate values are implementation choices. |
| Cockpit ECU naming | `ECU-IVI-CDC` in cockpit pages vs `ECU-INF-CDC` in infotainment page | Rename/alias in a future metadata cleanup; no functional contradiction. |
| `SCN-BODY-EXT-021..023` | Earlier draft index differed; current body README and deep-dive block agree | No action; checked in this pass. |
| `SYS`/`SWC` traceability | Non-body domains have illustrative IDs but no allocated validation blocks | Domain READMEs mark ID blocks as proposed/open; traceability matrix keeps them `planned`. |

---

## 5. Task.md and Spec Kit / V-Model conformance

- **Top-level structure:** `book/`, `ecus/`, `specs/`, `diagrams/`, `templates/`, `adr/`, `.github/`, `docs/`, `scripts/` are present. Existing `research/` and `engineering/` content was not removed.
- **Body domain:** README, scope, 11-row ECU/component map, 9 function pages, 3 deep dives, requirements, scenarios, interfaces, diagnostics, failure modes and diagram index are present. The 9 function pages use the required H2 sequence and each has a Mermaid state/sequence diagram, requirements, Given/When/Then scenarios, DTCs, safety/security, failure modes and interfaces.
- **Required examples:** `REQ-BODY-EXT-011`, `SCN-BODY-EXT-012`, `REQ-BODY-DOOR-014` (with the 2 s walk-away lock, ASIL QM, StR-BODY-ACCESS-003 and SCN-BODY-DOOR-021/022), `StR-BODY-ACCESS-003`, `PP-BODY-001` and its battery-drain pattern, ADR-001/002/003, and the required state/sequence/context diagrams are present.
- **Spec Kit two-layer model:** Layer 1 is the handbook/ECU traceability; Layer 2 is `specs/NNN-*/` with Spec Kit `spec.md`, `plan.md`, `tasks.md` and the extension's paired V-Model artifacts (`requirements`, `acceptance-plan`, `system-design`, `system-test`, `architecture-design`, `integration-test`, `module-design`, `unit-test`, `hazard-analysis`, generated `traceability-matrix`).
- **V-Model gates:** all three specs have `**Status**: Approved`, complete REQ->ATP->SCN, SYS->STP->STS, ARCH->ITP->ITS, MOD->UTP->UTS and HAZ coverage, and build-matrix generated matrices. PowerShell 5.1 compatibility fixes were applied to the installed extension scripts (UTF-8 BOM and removal of PS7-only `??`); CI targets PowerShell 7 on `ubuntu-latest`.
- **Spec Kit caveat:** the extension provides a structured workflow and gating, not ISO 26262 certification, HARA, safety case or tool qualification (`SRC-070`). The repository says this in the playbook and docs.

---

## 6. Residual-risk summary

| Risk | Level | Mitigation / owner action |
|---|---|---|
| Standards clauses not read in full (paywall) | Medium | Attach licensed standard excerpts or OEM specs before safety sign-off; keep current edition notes in `book/08-standards`. |
| Timing values differ across documents | Medium | Freeze a body timing/interface spec per vehicle variant; reconcile the items in section 4.3 during DVP planning. |
| Vendor-only claims (A2B, AVR480, QNX certification scope) | Medium | Fetch vendor PDFs/product certificates and attach exact document IDs; mark unverified claims in the affected pages. |
| ASIL/HARA not performed | High for safety claims | Treat all ASIL labels as illustrative until a project HARA and safety plan exist; do not use this repository as a safety case. |
| Homologation test details (FMVSS 118, UN R21, lighting) | Medium | Verify current consolidated regulation text with the approval authority/test lab before design freeze. |
| SysML v2 files not tool-validated | Low | Import the textual models into a SysML v2 tool and replace the "draft" status once validated; Mermaid remains the rendered layer. |
| Spec-Kit/V-Model gates are not certification | Low (process) | Keep validation logs and review evidence; do not claim certification from passing gates. |

---

## 7. Verdict

**PASS with documented open items.** The repository's domain, ECU, SWC, scenario and V-Model content is consistent with the fetched public evidence at the level of architecture, functional boundaries, standards scopes and diagnostics concepts. Normative values that are not fixed by public sources are marked illustrative or tracked as open questions.

No claim in this report should be read as an ISO 26262 safety assessment, a UNECE/FMVSS homologation approval, a cybersecurity certification, or a statement that vendor pre-certification covers the reader's ECU. Those require project-specific HARA, TARA, validation and approval activities.

---

## 8. Calibration reconciliation ledger addendum (2026-12-26)

The cross-document consistency backlog in section 4.3 is retained above as the original finding record. The canonical, line-cited resolution ledger is [calibration-reconciliation.md](../../book/01d-domain-ecu-vmodel/audits/calibration-reconciliation.md), which expands the backlog into **20 numbered conflicts (CR-001..CR-020)** with Source A / Source B file:line values, 2026 normative primary sources (accessed 2026-12-26), authoritative resolutions or OEM-decision owners, status and affected files.

| Status | Count | Conflict IDs | Representative resolution |
|---|---:|---|---|
| Resolved | 6 | CR-001, CR-006, CR-008, CR-009, CR-012, CR-016 | UN R48 Annex 13 <= 2 s ON below 1,000 lx and > 5 s / <= 300 s OFF above 7,000 lx supersede the 300 ms illustrative target; 100 N / 4–200 mm aligned across UN R21, GB 11552, FMVSS 118 and QC/T 1210-2024; tailgate 50/150 N split and FMVSS 118 exclusion; `ECU-IF-CDC` canonical with `ECU-IVI-CDC` / `ECU-INF-CDC` legacy aliases; hazard-derived FTTI replaces blanket chassis values including the 113 ms RWS design example; `B1G01` retired and `U0140` receiver-side semantics fixed. |
| Variant-specific | 2 | CR-003, CR-007 | Door-control CAN FD 20/200 ms vs LIN 100/300 ms and UN R21/GB 11552 50 mm vs FMVSS 118 125 mm reopening are selected by vehicle variant / market coding, never mixed inside one variant. |
| Owned-by-OEM | 12 | CR-002, CR-004, CR-005, CR-010, CR-011, CR-013, CR-014, CR-015, CR-017, CR-018, CR-019, CR-020 | RLS profile, anti-pinch cadence/reversal, `ECU-BD-HLD-L` SWC inventory, parked current (LV 124 E-19 <= 0.1 mA vs mA budgets), gPTP 50 ms vs 180 ms field recovery, ASIL/FTTI/WCET/RAM/bus-load and 2 s walk-away require OEM HARA, TARA, WCET, LDF and calibration sign-off. |

**Binding rule (CR-RULE-1):** every unresolved item in the ledger remains *(illustrative)* / *(assumption)* in all affected documents and requires OEM HARA, TARA, WCET and calibration evidence before design freeze or homologation; the ledger records who decides, not a promoted normative requirement.
