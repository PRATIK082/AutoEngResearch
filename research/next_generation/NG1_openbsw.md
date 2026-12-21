---
id: NG1_openbsw
title: "NG1 — Eclipse OpenBSW: Open-Source Classic AUTOSAR Basic Software"
type: report
summary: "Eclipse OpenBSW is an Apache-2.0, code-first embedded C++ BSW stack for microcontrollers; AUTOSAR BSW/RTE explicitly out of scope; active 2026 releases, CI and demos."
layer: open-platform
tags: [open-platform, next-gen/openbsw, autosar/classic, autosar/classic/com, diagnostics/uds, process/toolchain]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-20"
---
# NG1 — Eclipse OpenBSW: Open-Source Classic AUTOSAR Basic Software

> **Scope note.** The title follows the established research label, but the project's own scope statement says AUTOSAR BSW components and RTE are explicitly *out of scope* because of AUTOSAR licensing terms [1][2][4]. OpenBSW is therefore an open, AUTOSAR-*adjacent* microcontroller BSW stack, not an open implementation of AUTOSAR Classic BSW.

## Purpose and scope

This report records what the Eclipse OpenBSW project actually publishes about itself, as of 2026-12-20: identity and governance, module inventory, standards alignment, build/CI, maturity signals, demos and production gaps. It adds primary-source detail to the existing high-level treatment in [W4-004](../W4_toolchain_standards.md#w4-004), [W4-025](../W4_toolchain_standards.md#w4-025) and [W4-032](../W4_toolchain_standards.md#w4-032), and to the landscape chapters [24](../book/part4_ch24_opensource_tools.md), [27](../book/part4_ch27_limitations_existing_solutions.md) and the [toolchain map](../artefacts/toolchain_map.md). Those records are not repeated here as evidence; this document is strictly additive.

The project describes itself as an open-source SDK/stack for embedded, automotive microcontroller software, designed to be modular and composed from C++ objects, with a reference application that runs on any POSIX platform without hardware [5][6]. The founding proposal argued that conventional model-driven ECU workflows hinder developer attractiveness, CI/CD integration and openness, and proposed "configuration as code" with text-based models and ordinary git/IDE workflows [2][26][29]. The initial contribution was explicitly declared *not complete or production ready* [2].

## Project identity and governance

- **Home and identifier:** Eclipse Foundation project `automotive.openbsw`, under Eclipse Automotive and affiliated with the Eclipse Software Defined Vehicle working group [1][4].
- **Proposal:** published 2024-05-25; creation review successful, with the review period ending 2024-06-19 [2][3].
- **State:** Incubating; licensed Apache License 2.0; some binaries/sources may carry different terms recorded in file headers and NOTICE files [1].
- **Repository:** `eclipse-openbsw/openbsw`, created 2024-10-01, default branch `main` [5]. A second active repository, `openbsw-zephyr`, is an example of using the stack under Zephyr [22][32].
- **Contribution model:** GitHub issues and discussions plus the `openbsw-dev` mailing list; fork-and-PR; Eclipse Contributor Agreement required before acceptance; code of conduct; web commit sign-off enforced; automated builds and tests expected [6][7][5]. Project guidance accepts AI-assisted contributions but asks contributors neither to mark nor disclose them, while remaining fully responsible for review and testing [7].
- **Community process:** monthly and separate architecture meetings are documented in public discussions; minutes show release planning, build-system choices, OS-version decisions and hardware-testing policy being settled in the open [24][25]. A release-team discussion dated 2026-03-03 records open questions on versioning, branches, bugfix policy and what an Eclipse release adds beyond `main` [24]. Eclipse metrics list 9 registered committers (7 active in the last 12 months) and 9 organisations represented by committer commits over that period [22]. Tailoring of the governance model remains on the roadmap presented in 2025 [26].

## Architecture and module inventory

The layering reported by the official documentation is: application/demo → lifecycle and "Systems" → transport/routing → DoCAN/DoIP/UDS → CAN/Ethernet abstraction → BSP/drivers → OS/platform [8][9][10][11]. The `async` module provides an execution-context abstraction; the reference implementation maps contexts to FreeRTOS tasks, and an `asyncThreadX` implementation is listed alongside `asyncFreeRtos` [9][19]. Lower modules do not know higher ones; composition is by dependency injection, per project presentations [26][27].

Inventory below is taken from the published module index and feature pages [9][10][11][12][13]; it is a list of module *names*, not a claim of AUTOSAR BSW module conformance.

| Area | Modules / features recorded | Notes from primary sources |
|---|---|---|
| Lifecycle & runtime | `lifecycle`, `runtime`, `timer`, `async`, `asyncImpl`, `asyncFreeRtos`, `asyncThreadX` | Runlevel-based bring-up/tear-down; `LifecycleManager` with `LifecycleComponent` subclasses; FreeRTOS port per platform [8][9] |
| Communication — CAN | `cpp2can`, `docan`, `transport`, `transportRouterSimple`, `routing` | `docan` is an ISO 15765-2 CAN-TP implementation; normal, extended, range-extended and normal-fixed addressing, physical/functional, SF/FF/CF/FC [10][11] |
| Communication — Ethernet | `cpp2ethernet`, `lwipSocket`, `doip`, `cpp2someip`, `middleware` | Basic TCP/UDP; DoIP server; SOME/IP abstractions; inter-core signal/RPC framework with shared-memory queues and a code generator [9][19] |
| Diagnostics | `uds`, `doip`, `docan` | UDS example services incl. ReadDataByIdentifier, ECU reset, in-memory DTC read/clear/control, security access, VIN write, routine control; ISO 15765-4 OBD tester addressing and a programming session option [11][13] |
| Memory/storage | `storage`, `blob`, `shed` | EEPROM/flash persistent storage; listed as new on `main` in the README features table [6][19] |
| Platform & I/O | `bsp`, `io`, `bspCharInputOutput`, `bspDynamicClient`, `bspInputManager`, `bspInterrupts`, `bspOutputManager`, `bspOutputPwm` | ADC/PWM/GPIO, UART, CAN, Ethernet, watchdog/clock drivers via BSP rather than an AUTOSAR MCAL interface [6][9] |
| Safety | `safeMemory`, `safeLifecycle`, `safeSupervisor`, `safeWatchdog`, `safeIo`, `safeMonitor`, `safeUtils` | ISO 26262-*supporting* mechanisms demonstrated in the reference app; platform-specific part on S32K1XX [12] |
| Developer tooling | `logger`, `loggerIntegration`, `stdioConsoleInput`, `asyncConsole`, `util`, `common`, UdsTool, Puncover, `cr_checker` | Console with addable commands, per-component logging, Python UDS tool, stack-usage reports, copyright checker [6][8][9][19] |
| OS/platform targets | POSIX, S32K1xx (S32K148 evaluation board), STM32 Nucleo boards; Zephyr example repository | POSIX is the no-hardware target; FreeRTOS and ThreadX configurations are documented [8][9][19][32] |

There is no AUTOSAR MCAL module in this inventory and no NvM/Dcm/Dem/FiM module name: the project uses its own BSP, `storage` and `uds` abstractions. This is the concrete reason the [toolchain map](../artefacts/toolchain_map.md) records "incomplete BSW coverage" for this class of stack.

## AUTOSAR release alignment and interoperability

- The project scope statement, repeated on the overview, governance and metrics pages, excludes AUTOSAR BSW and RTE because of licensing terms [1][2][4][22]. Alignment is at the level of *protocols and architectural ideas*, not of AUTOSAR deliverables.
- Protocol alignment is explicit: DoCAN to ISO 15765-2, OBD-style tester addressing to ISO 15765-4, DoIP version 2 to ISO 13400-2:2012 in the reference app, and UDS service identifiers in the usual ISO 14229 style [10][11][13].
- Project presentations from 2025 and 2026 describe an *additional*, non-open-source layer that makes an AUTOSAR ICC1-style integration possible — SWCs on an RTE, ARXML handling and diagnostic adapters — and describe the core as usable with or without AUTOSAR [26][27]. This layer is not in the repository inventory above.
- **No specific AUTOSAR Classic release (e.g. an R2x-xx version) is claimed in the primary sources reviewed.** TODO(author): verify whether the ICC1 add-on maps to a named AUTOSAR release and whether any conformance or interoperability certificate exists.
- Observed interoperability: at the 2026 SDV HackFest, an OpenBSW-based virtual ECU was connected to an open diagnostics adapter, with UDS over DoIP, simulated DTCs and sensor values exposed through a REST API and dashboards [28]. This demonstrates integration intent, not AUTOSAR conformance.

## Build, integration and toolchain support

- Two build systems are supported: CMake presets (`posix-freertos`, `s32k148-freertos`) and Bazel (`bazel build //...`, `--config=s32k148`), with a Docker development image binding the working directory so debugger paths match host and container [6].
- The 2026-10 notes record Bazel support across `libs/bsp`, `libs/bsw`, `libs/safety`, FreeRTOS, ThreadX, lwIP, reference app and unit tests, an `arm_none_eabi` GCC toolchain, CMake preset restructuring, Docker images on Ubuntu 24.04 with GCC 14.3.rel1 for the target architecture, and a change of minimum language level from C++14 to C++17 with migration from the in-house container library to ETL 20.49.0 [17][19].
- CI is GitHub Actions: `ci.yml` runs on pull requests and the merge queue, calling reusable verification workflows (build, Bazel, clang-tidy, coverage, copyright, Doxygen, format, pytest on POSIX, Sphinx docs, third-party checks, Python unit tests); `ci-gate` is the sole required status check besides the Eclipse ECA check [23]. Documentation and release tags are the only `push`-triggered workflows [23].
- Hardware-in-the-loop is not automated: meeting minutes from 2025-12 and 2026-02 state that hardware testing would be manual and that no automatic hardware runner was available, with discussion of a label-based merge gate [25][31]. A Hardware Testing Guide now exists in the docs [8].
- Component-level evidence is published as line/function coverage badges and a stack-usage (Puncover) report [6][9]. TODO(author): record the current badge percentages and the exact coverage scope if a stable figure is needed.

## Certification, safety and security status

- The functional-safety feature page states that OpenBSW provides mechanisms to *support compliance* with ISO 26262 and that these are demonstrated in the reference application: watchdog with startup test, MPU protection of safety RAM and stack, ECC for RAM and flash, CRC checks over ROM regions, IO configuration monitoring and safety-event handling leading to reset [12].
- The same page is explicit that functional safety depends on platform-specific features and must be developed against the controller safety manual and project requirements; the S32K1XX implementation is platform-specific, and the reference app is a demonstration to be adapted by users [12]. Future additions listed include no-init RAM, improved error handling and an MPU startup test [12].
- Project talks describe a "safety shell" on a non-ASIL OS and list improved ASIL-D-oriented safety as future work [26][27]. **No functional-safety certificate, assessment report or safety manual for OpenBSW itself was found in the sources reviewed.** TODO(author): confirm absence with the project and check for any third-party assessment.
- Security modules are not in the open-source inventory: a Rust-based HSM integration and security features appear on roadmaps, and security-related items in the architecture diagrams are associated with a non-open add-on layer [26][27]. No ISO/SAE 21434 conformance evidence was found. TODO(author): verify current security work and whether any secure-onboard-communication or crypto module has since been upstreamed.
- Positive process signals exist: the Eclipse metrics page reports an OSS-best-practices badge, two-factor enforcement on the GitHub organisation, IP due-diligence issues recorded and green health KPIs for committer activity, commit activity, committer diversity, issue tracking and reviews [22]. These are process indicators, not product certification.

## Maturity evidence (releases, issues, CI)

- **Tags:** `v0.1.0`, `v0.2.0` and `2026-10` [17]. Project changelog data dates 0.1.0 to 2024-10-17 and 0.2.0 to 2024-11-19 [33]; the `2026-10` tag points to a commit authored 2026-10-02 and committed 2026-10-03 that sets version `2026.10.0` [34].
- **Release notes:** files exist for `0.1.0`, `0.2.0`, `2026-10` and `2027-01` on `main` [19][20][21]. The `2027-01` file contains middleware migration notes and empty Added/Fixed/Removed sections, and no corresponding tag was present on 2026-12-20. TODO(author): confirm whether `2027-01` is a planned release and whether it has since been tagged.
- **Formal releases:** the GitHub Releases API returned an empty list, and the Eclipse metrics page reports "No releases found for this project" with a red Project-releases KPI, despite green review and activity KPIs [18][22]. The 2026.03 progress review took place 2026-03-25 and a 2027.03 review is scheduled [4][22]. The gap between `main`/tags and registered Eclipse releases is documented in project discussions, with a proposed twice-yearly cadence [24][25].
- **Activity (metrics page, fetched 2026-12-20; dataset window 2025-12-02 to 2026-12-16):** 511 commits by 46 people across two repositories, 64 issues by 23 people, 361 reviews by 51 people; the main repository shows 510 commits, 358 reviews and 64 issues [22]. Repository metadata at 2026-12-18 showed 154 stars, 99 forks and 78 open items (GitHub's open-issues count includes pull requests) [16].
- **Known defect status:** issue #737 ("after an early FC.WAIT, a later FC.CTS is ignored…") was opened 2026-11-22 and closed 2026-12-03 with state `closed` / status `Done`; the reporter stated the finding came from code reading and a state-machine model and was not compiled or run on a target [15]. Fix PR #740 ("Accept flow control after early FC.WAIT in docan transmitter"), opened 2026-11-24 and merged 2026-12-03, states "Fixes #737" and changes 2 files (+36/−1) [16]. This confirms and updates the [W4-032](../W4_toolchain_standards.md#w4-032) record: the defect is fixed upstream, not outstanding.
- The same UDS tutorial that motivated the W4-032 record shows a generic CAN frame-injection tool timing out because it does not send the expected flow-control frame, and then succeeding with the project's UDS tool [14]. That remains a live illustration of test-tool semantics, independent of the fixed defect.

## Usage and demo evidence

- The reference app demonstrates ADC, PWM, GPIO, UDS, CAN and Ethernet, organised as `Systems` added to a `LifecycleManager` at runlevels 1–9 (runtime, CAN, transport, DoCAN/Ethernet, DoIP, UDS, sysadmin, demo) [8][9][14]. CAN examples use SocketCAN/`vcan0`; UDS read-by-identifier works over CAN and over DoIP with configured logical addresses [14].
- The 2026 SDV HackFest (28–29 April, about 50 participants) produced an OpenBSW + diagnostics-adapter demo: an OpenBSW virtual ECU simulated UDS over DoIP, a diagnostics adapter translated a REST API into UDS/DoIP, and dashboards visualised sensor and fault data; the demo repository and architecture notes were published [28]. This is the strongest public evidence of cross-project integration using the stack.
- A 2025 SDV hackathon scenario used an OpenBSW-based zonal controller in a child-presence-detection demonstration [35]; a 2025 foundation year-in-review lists OpenBSW among projects used by teams [30].
- Project presentations claim a production heritage of embedded stacks in series vehicles and current use on several MCUs, described in role terms rather than naming customers [26][27]. TODO(author): quantify "on the road" claims with independently checkable evidence before using them as adoption data.

## Gaps versus production needs

1. **Not an AUTOSAR BSW/RTE implementation.** The central gap is deliberate scope, not an omission [1][2]. An integrator needing ASIL-relevant DEM/DCM/NvM artefacts or ARXML-driven configuration must supply them separately; see [W4-004](../W4_toolchain_standards.md#w4-004) and [W4-025](../W4_toolchain_standards.md#w4-025).
2. **No registered Eclipse release.** Tags and release notes exist, but the foundation reports no formal releases; downstream consumers relying on versioned support have no registered release to pin [18][22].
3. **Hardware verification is manual.** No automated target runner was reported in the 2025-12/2026-02 minutes, so regression confidence on real silicon rests on manual testing [25][31].
4. **Safety and security evidence absent in reviewed sources.** ISO 26262-supporting mechanisms are demonstrated, but no assessment, safety manual, ASIL claim or cybersecurity evidence was found [12][22]. TODO(author): re-check after the next progress review.
5. **AUTOSAR version mapping unknown.** No named Classic release is tied to the ICC1 add-on in the primary sources. TODO(author): establish the mapping.
6. **DoCAN parameter choices are project work.** The docs present example timeouts (1 s), 1 ms ticks and block size 0, but state that timeout values and performance characteristics are integrator decisions [10]. TODO(author): determine what values any production integration actually uses.
7. **Coverage and adoption unquantified here.** Coverage badges exist but were not captured numerically; "several MCUs"/"15+ years" claims are presentation assertions [6][26][27]. TODO(author): collect stable figures and independent corroboration.
8. **Roadmap items still open in 2025 material** (DoIP flashing via UDS, independent signal DSL, multi-core, SOME/IP, broader BSP cover) require status re-check against the 2026-10 and 2027-01 notes [19][20][26][27]. TODO(author): map each roadmap item to merged code or an open issue.

## How it fits next-generation open stacks

OpenBSW occupies the microcontroller rung of an emerging open E/E stack: it supplies lifecycle, communication and diagnostics primitives below service-oriented layers, and the 2026 HackFest showed it wired to diagnostics tooling and dashboards rather than used in isolation [28]. Its "code-first" thesis — plain C++ in git, locally testable on POSIX, CI-friendly — addresses the configuration-tool lock-in and slow round-trip problems described in [W4-004](../W4_toolchain_standards.md#w4-004) and [W4-025](../W4_toolchain_standards.md#w4-025), while leaving safety evidence, AUTOSAR deliverables and release registration unresolved as recorded in [Chapter 27](../book/part4_ch27_limitations_existing_solutions.md). It is therefore best read as an open reference runtime and integration substrate for experiments and constrained teams, not yet a like-for-like substitute for a qualified commercial Classic stack.

## Sources (accessed 2026-12-20)

1. https://projects.eclipse.org/projects/automotive.openbsw — project overview: Incubating state, Apache 2.0, SDV working-group affiliation, scope summary.
2. https://projects.eclipse.org/proposals/eclipse-openbsw — 2024-05-25 proposal: scope, explicit AUTOSAR exclusions, initial modules, two-platform demo, roadmap and "not production ready" caveat.
3. https://projects.eclipse.org/projects/reviews/eclipse-openbsw-creation-review — creation review record, successful, review period ended 2024-06-19.
4. https://projects.eclipse.org/projects/automotive.openbsw/governance — governance tab: scope, out-of-scope statement and review list (2026.03, 2027.03).
5. https://github.com/eclipse-openbsw/openbsw — repository landing page: description, Apache-2.0, default branch and top-level layout.
6. https://raw.githubusercontent.com/eclipse-openbsw/openbsw/main/README.md — feature/support table, CMake and Bazel build commands, roadmap link and legal notice.
7. https://raw.githubusercontent.com/eclipse-openbsw/openbsw/main/CONTRIBUTING.md — issue/PR workflow, Eclipse Contributor Agreement and AI-contribution policy.
8. https://eclipse-openbsw.github.io/openbsw/sphinx_docs/doc/dev/index.html — documentation root: stack structure, demo scope, unit-test and coverage approach, navigation to feature pages.
9. https://eclipse-openbsw.github.io/openbsw/sphinx_docs/doc/dev/modules/common.html — authoritative module index for BSW, BSP and safety libraries.
10. https://eclipse-openbsw.github.io/openbsw/sphinx_docs/libs/bsw/docan/doc/user/index.html — CAN-TP basics, addressing modes, frame layouts, integrator parameters and example integration values.
11. https://eclipse-openbsw.github.io/openbsw/sphinx_docs/libs/bsw/docan/doc/user/normalfixedaddressing.html — normal-fixed 29-bit addressing, tester allow-list and initialisation parameters (DoCAN parameterisation detail).
12. https://eclipse-openbsw.github.io/openbsw/sphinx_docs/doc/dev/features/functional_safety.html — ISO 26262-supporting mechanisms, platform dependence and future additions.
13. https://eclipse-openbsw.github.io/openbsw/sphinx_docs/doc/dev/features/diagnostics.html — OBD tester addressing option, programming-session option and demo UDS services.
14. https://eclipse-openbsw.github.io/openbsw/sphinx_docs/doc/dev/learning/uds/index.html — UDS over CAN/DoIP tutorial; generic CAN tool flow-control timeout and successful UdsTool run.
15. https://api.github.com/repos/eclipse-openbsw/openbsw/issues/737 — issue #737 metadata: opened 2026-11-22, closed 2026-12-03, status Done, reporter's code-reading caveat.
16. https://api.github.com/repos/eclipse-openbsw/openbsw/pulls/740 — PR #740 metadata: opened 2026-11-24, merged 2026-12-03, "Fixes #737", 2 files changed; response also carries repository statistics.
17. https://api.github.com/repos/eclipse-openbsw/openbsw/tags — tags v0.1.0, v0.2.0 and 2026-10.
18. https://api.github.com/repos/eclipse-openbsw/openbsw/releases — empty release list (no GitHub Releases published).
19. https://raw.githubusercontent.com/eclipse-openbsw/openbsw/main/doc/release_notes/2026-10.md — 2026-10 release notes: C++17, ETL migration, DoIP, SOME/IP, STM32, Rust, Bazel and fixes.
20. https://raw.githubusercontent.com/eclipse-openbsw/openbsw/main/doc/release_notes/2027-01.md — 2027-01 notes present on main with middleware migration entries and empty Added/Fixed/Removed sections.
21. https://api.github.com/repos/eclipse-openbsw/openbsw/contents/doc/release_notes — directory listing of the four release-note files.
22. https://metrics.eclipse.org/projects/automotive.openbsw/ — foundation metrics: 12-month activity counts, committer diversity, health KPIs, no registered releases, IPLab records and OSS badge.
23. https://raw.githubusercontent.com/eclipse-openbsw/openbsw/main/.github/workflows/README.md — CI design: reusable workflows, merge queue, `ci-gate`, manual testing step, push-triggered publish/release.
24. https://github.com/eclipse-openbsw/openbsw/discussions/382 — 2026-03-03 release-team discussion on versioning, branches and Eclipse release expectations.
25. https://github.com/eclipse-openbsw/openbsw/discussions/365 — 2026-02 monthly minutes: release planning, twice-yearly cadence, manual hardware testing, SOME/IP and Rust plans.
26. https://eclipsesdv.org/wp-content/uploads/2025/12/Thomas-Fleischmann-A-fresh-view-on-Microcontroller-Basic-Software.pdf — 2025-12 presentation: ICC1 add-on statement, safety-shell approach, status and roadmap (indexed excerpt; direct PDF fetch unsupported by the fetch tool).
27. https://eclipsesdv.org/wp-content/uploads/2026/08/OpenBSW_Eclipse_Community_Day_Talk_Nov_2026-final.pdf — 2026-12 community-day presentation: upstream activity figures and architecture/roadmap claims (indexed excerpt; direct PDF fetch unsupported).
28. https://eclipsesdv.org/blogs/the-first-sdv-hackfest-esslingen-2026-hands-on-integration-real-vehicles-and-open-code — 2026-05-04 blog: OpenBSW virtual-ECU diagnostics demo, integration findings and published demo links.
29. https://www.linkedin.com/pulse/openbsw-our-code-first-software-platform-automotive-open-horn-d7xhe — 2024-11 announcement article describing open-sourcing, v0.1 platforms and roadmap.
30. https://blogs.eclipse.org/post/sara-gallian/eclipse-sdv-2025-all-roads-lead-open-source — 2025-12 foundation year-in-review listing OpenBSW among hackathon projects (indexed excerpt).
31. https://github.com/eclipse-openbsw/openbsw/discussions/317 — 2025-12 monthly minutes: hardware-testing approach, label-based merge gate and release naming discussion.
32. https://api.github.com/repos/eclipse-openbsw/openbsw-zephyr — Zephyr example repository metadata, created 2025-06-04.
33. https://api.github.com/repos/eclipse-openbsw/openbsw/commits/85668e6f4d0fd3cd58aa5125b2131528116d3014 — changelog commit carrying 0.1.0 (2024-10-17) and 0.2.0 (2024-11-19) dates.
34. https://api.github.com/repos/eclipse-openbsw/openbsw/commits/6e06d96195c95cf9161ffb8a2adb758efd77da6a — version-bump commit setting CMake/Bazel version to 2026.10.0.
35. https://www.eventbrite.com/e/eclipse-sdv-hackathon-chapter-four-registration-1998344883340 — 2025 hackathon event page describing the OpenBSW-based zonal-controller scenario.

## See also

- [README.md](README.md) — sibling hub for this research area.
- [Chapter 24 — Open-Source Engineering Tools](../book/part4_ch24_opensource_tools.md)
- [KNOWLEDGE_INDEX.md](../KNOWLEDGE_INDEX.md)
