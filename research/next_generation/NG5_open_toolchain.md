---
id: NG5_open_toolchain
title: "NG5 — Open-Source Toolchain and Stack Inventory for Next-Generation Automotive Software"
type: report
summary: "Primary-source inventory of open-source engineering tools by lifecycle stage, with licences, maturity evidence and gaps."
layer: build-toolchain
tags: [open-platform, next-gen/open-toolchain, process/toolchain, testing/hil, autosar/arxml, debugging]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-20"
---

# NG5 — Open-Source Toolchain and Stack Inventory for Next-Generation Automotive Software

**Status note (2026-12-20).** This is an inventory, not a validated toolchain. Every row below is backed by a project page, repository, licence file or standards-body page reached on 2026-12-20. Maturity evidence is reported as published (release dates, project state, repository activity) and is not a claim of production suitability, tool qualification or certification. Where a claim could not be established from a primary source it is marked `TODO(author)` rather than filled in.

## 1. Purpose

The question addressed here is narrow: **which real, open-source projects could occupy each stage of a next-generation automotive software engineering toolchain, and what evidence exists for their licence, function and maintenance?** The inventory complements — and does not repeat — the platform deep dives in [NG1 — Eclipse OpenBSW](./NG1_openbsw.md) and [NG2 — Eclipse S-CORE](./NG2_score.md). Those documents are the place to read about BSW coverage, S-CORE 1.0 and process-assessment detail; this document lists the surrounding tools.

The lifecycle-stage labels follow the [toolchain map](../artefacts/toolchain_map.md): Stage 1 requirements, Stage 2 system engineering/architecture, Stage 3 software design and development, Stage 4 configuration and engineering data, Stage 5 integration, Stage 6 testing and validation, Stage 7 vehicle-level validation, Stage 9 release and production, Stage 10 field/maintenance, plus cross-cutting CI/CD and safety/security.

## 2. Inventory method and evidence rule

- **Sources used:** project homepages, Eclipse Foundation project pages, repository README/LICENSE/NOTICE files, package registries (crates.io, PyPI, pkg.go.dev), and standards-body pages. Search results were used to find sources; facts were taken only from the primary page.
- **Licence rule:** the licence string is the one declared in the repository licence/NOTICE file or the project's own PMI page. Where sources conflict, the conflict is stated and `TODO(author)` is attached.
- **Maturity rule:** "active", "Mature", "Incubating", "lapsed", "Beta" etc. are quoted from the project's own state labels or observed release/activity evidence at access time. No uptime, adoption or defect-rate statistics are inferred.
- **Exclusion rule:** an idea, product name or community without an identifiable licenced artefact is not entered as a tool. It is either omitted or recorded as `TODO(author)` in the gaps section.
- **Company rule:** prose uses OEM / Tier-1 / Tier-2 roles; project names, standards bodies and URLs are retained. Names appearing only inside a URL are not prose claims.

## 3. Inventory by category

### 3.1 ARXML, configuration and AUTOSAR-adjacent models

This is the thinnest category and the one most affected by [W4-025](../W4_toolchain_standards.md#w4-025) and [W4-004](../W4_toolchain_standards.md#w4-004): open tools cover file handling and upstream design, not production RTE/BSW integration.

| Project | Licence | Function | Lifecycle stage | Maturity evidence | URL |
|---|---|---|---|---|---|
| ARForge | Apache-2.0 | YAML-first AUTOSAR Classic SWC/composition design, semantic validation, deterministic ARXML export, PlantUML and C skeletons | Stage 3–4 (design, configuration) | Releases through v1.5.0 (2026-05-05); author reports 191 validation rules; design layer only — no RTE headers, no BSW config, no ARXML import | [github.com/bzivkovic1986/arforge](https://github.com/bzivkovic1986/arforge) |
| `autosar-data` (Rust crate) | MIT OR Apache-2.0 | Read, modify, write and validate AUTOSAR 4 ARXML; AUTOSAR paths and cross-references; multi-file models | Stage 4 (configuration/engineering data) | v0.24.1 at access; 31 versions published; 23 AUTOSAR 4 revisions in companion specification crate; CI and coverage badges | [docs.rs/autosar-data](https://docs.rs/autosar-data/latest/autosar_data) (registry: crates.io/crates/autosar-data) |
| Eclipse S-CORE | Apache-2.0 | Modular, qualifiable safety-oriented vehicle core with an entirely open toolchain (Bazel, docs-as-code, CI checks) | Stage 3–5 (development/integration) | v1.0 announced 2026-12-15; Eclipse Foundation project; see [NG2](./NG2_score.md) for module/process detail — not repeated here | [eclipse.dev/score](https://eclipse.dev/score/) |
| Eclipse OpenBSW | Apache-2.0 | C++ basic-software modules for microcontrollers, including CAN, UDS/DoCAN and lifecycle | Stage 3–4, Stage 10 (diagnostics) | Eclipse **Incubating**; README lists CAN/UDS/DoCAN since release 0.1; AUTOSAR BSW and RTE explicitly out of scope; see [NG1](./NG1_openbsw.md) | [github.com/eclipse-openbsw/openbsw](https://github.com/eclipse-openbsw/openbsw) |

**Evidence note.** AUTOSAR itself is a standard, not an open tool; the licence boundaries of its BSW/RTE specifications are given by the standards body, and the OpenBSW scope statement above is the project's own reasoning for excluding them.

### 3.2 Modelling and MBSE

| Project | Licence | Function | Lifecycle stage | Maturity evidence | URL |
|---|---|---|---|---|---|
| Eclipse Papyrus | EPL-2.0 | UML 2.5 / SysML 1.6 modelling platform; SysML, MARTE, Moka and code-generation extensions | Stage 1–2 (requirements, system/software architecture) | Papyrus-Desktop 7.0 based on Eclipse 2025-06; SysML 1.6 marketplace entry updated 2025-11-24; Papyrus-Classic marked end-of-life | [eclipse.dev/papyrus](https://eclipse.dev/papyrus/) |
| Eclipse Capella | EPL-2.0 | MBSE workbench implementing the Arcadia method for system, software and hardware architecture | Stage 2 (system engineering/architecture) | Eclipse project state **Mature**; releases 7.1.0 (2026-07-10) and 7.1.1 (2026-11-23); open add-ons exist, collaboration/requirements connectors are partly commercial | [projects.eclipse.org/projects/polarsys.capella](https://projects.eclipse.org/projects/polarsys.capella) |
| Eclipse SysON | EPL-2.0 | Web-based SysML v2 editors (graphical, textual, form) on Sirius Web; co-design with Papyrus and Capella; standard API and textual interchange | Stage 2 (system architecture) | Eclipse state **Incubating**; cadence of releases through 2026.7.0 (2026-07-10) and documentation version 2026.11.0 | [projects.eclipse.org/projects/modeling.syson](https://projects.eclipse.org/projects/modeling.syson) |

### 3.3 Requirements and traceability

ReqIF is an [OMG standard](https://www.omg.org/reqif/) for exchanging requirements between tools; it is a format, not an implementation. The rows below are implementations or alternatives.

| Project | Licence | Function | Lifecycle stage | Maturity evidence | URL |
|---|---|---|---|---|---|
| Eclipse RMF / ProR | EPL-1.0 | Reference implementation of ReqIF (RMF Core) plus ProR GUI for inspecting/editing ReqIF and ReqIFz | Stage 1 (requirements) | Eclipse state **Incubating**; last listed release 0.14.0 (2016-03-01); Eclipse metrics page reports no active repositories and a 2022 progress review → effectively lapsed | [projects.eclipse.org/projects/modeling.rmf](https://projects.eclipse.org/projects/modeling.rmf) |
| OSRMT | GPL-2.0 per repository metadata (a secondary source reports GPL-3.0 — `TODO(author)` reconcile) | Database-backed requirements management with feature→requirement→design→test traceability; desktop and web clients | Stage 1 (requirements) | GitHub repo created 2019-02-03; v1.8 files dated 2019-07-07; development-branch last commit reported as 2020-04-24 by a secondary source — `TODO(author)` confirm → lapsed | [github.com/osrmt/osrmt](https://github.com/osrmt/osrmt) |
| StrictDoc | Apache-2.0 | Requirements/documentation as plain text in Git; bidirectional traceability to source code, tests and test reports; traceability matrix and diff | Stage 1, Stage 6 (requirements, verification evidence) | v0.33.0 on PyPI (2026-12-02); repository is actively developed; project reports use under DO-178C/IEC 62443 contexts | [github.com/strictdoc-project/strictdoc](https://github.com/strictdoc-project/strictdoc) |
| TRLC | GPL-3.0 | Typed requirements DSL (`.rsl`/`.trlc`) with static analysis/linter and Bazel integration | Stage 1, Stage 3 (requirements as code) | Language Reference Manual 3.5; PyPI package published 2026-12-08 and classified Production/Stable; developed by an OEM software-engineering group | [github.com/bmw-software-engineering/trlc](https://github.com/bmw-software-engineering/trlc) |

### 3.4 Static analysis and coding-standard checking

**Qualification limit up front:** none of these projects ships an ISO 26262 tool-qualification kit in the material reviewed. They are analysis aids, not qualified verifiers.

| Project | Licence | Function | Lifecycle stage | Maturity evidence | URL |
|---|---|---|---|---|---|
| Cppcheck | GPL-3.0 | C/C++ defect static analysis; `misra.py` addon for MISRA C 2012 | Stage 3 (implementation/static verification) | Repository moved to `cppcheck-opensource/cppcheck`; 30,593 commits at access; addon docs state MISRA rule texts are not shipped and open checks cover rules only partially — full coverage is a separate product tier | [github.com/cppcheck-opensource/cppcheck](https://github.com/cppcheck-opensource/cppcheck) |
| clang-tidy | Apache-2.0 with LLVM exceptions | Clang-based C++ linter; extensible checks; can run Clang Static Analyzer checks; consumes a compilation database | Stage 3 (implementation/static verification) | Part of LLVM; documentation tracked at 24.0.0git; generated from compile commands, e.g. via CMake | [clang.llvm.org/extra/clang-tidy](https://clang.llvm.org/extra/clang-tidy/) |
| Frama-C | Mostly LGPL-2.1; per-file BSD, CC0, CDDL, GPLv2-with-linking-exception and QPL; docs CC-BY-SA 4.0 | C program analysis and deductive verification via plugins (value analysis, specifications) | Stage 3 (formal/static verification) | Actively maintained (LICENSE file history in 2025); project reporting describes use in certification contexts — `TODO(author)` verify any tool-qualification claim from primary evidence | [git.frama-c.com/pub/frama-c](https://git.frama-c.com/pub/frama-c/) |

### 3.5 Build, version control and CI/CD

| Project | Licence | Function | Lifecycle stage | Maturity evidence | URL |
|---|---|---|---|---|---|
| CMake | BSD-3-Clause | Cross-platform build generation; compile-command database export used by analyzers | Stage 3–5 (build, integration) | Licensed as stated on the project licensing page; long-standing, widely used | [cmake.org/licensing](https://cmake.org/licensing/) |
| Bazel | Apache-2.0 | Hermetic, multi-repository build with modules (bzlmod) | Stage 3–6 (build, test) | Apache-2.0 LICENSE in repository; adopted as the build system of Eclipse S-CORE | [github.com/bazelbuild/bazel](https://github.com/bazelbuild/bazel) |
| Yocto Project (Poky / OpenEmbedded / BitBake) | Poky is a mix of GPL-2.0-only and MIT (per its LICENSE files) | Build complete custom embedded Linux images; license manifests for product compliance | Stage 3–5, Stage 9 (build, integration, release) | Project documentation describes Poky as reference distribution/test configuration; ongoing releases; provides a license manifest | [yoctoproject.org/development/technical-overview](https://www.yoctoproject.org/development/technical-overview) |
| GitLab CE | MIT Expat for core code (docs CC BY-SA 4.0; enterprise directories separately licensed where present) | Self-hosted Git hosting, merge requests and CI/CD pipelines | Cross-cutting (CI/CD, configuration management) | MIT text in the `gitlabhq` LICENSE file | [gitlab.com/gitlab-org/gitlab](https://gitlab.com/gitlab-org/gitlab) |
| GitHub Actions | Proprietary hosted service — **not open source** | Hosted CI/CD workflows; used by Eclipse S-CORE for automated steps | Cross-cutting (CI/CD) | Service, not a licenced distribution; included here because S-CORE's open toolchain description names it — assess lock-in honestly | [github.com/features/actions](https://github.com/features/actions) |

### 3.6 Test, scenario generation and simulation

| Project | Licence | Function | Lifecycle stage | Maturity evidence | URL |
|---|---|---|---|---|---|
| CARLA | MIT for code; assets CC-BY; Unreal Engine under its own terms | Autonomous-driving simulator with configurable sensors and environments | Stage 6–7 (SIL/scenario validation) | MIT LICENSE in repository; dependencies and engine licence stated in README — budget for engine terms | [github.com/carla-simulator/carla](https://github.com/carla-simulator/carla) |
| Eclipse SUMO | EPL-2.0 OR GPL-2.0-or-later (NOTICE.md) | Microscopic, continuous multi-modal traffic simulation and scenario tooling | Stage 6–7 (traffic/scenario simulation) | Eclipse project; 54,285 commits at access; 1.29.0 download advertised on project page; esmini documents a SUMO co-simulation integration | [eclipse.dev/sumo](https://eclipse.dev/sumo/) |
| esmini | MPL-2.0 | OpenSCENARIO XML player (application and shared library) with OpenDRIVE/ASAM-oriented tooling | Stage 6–7 (SIL/scenario replay) | 3,970 commits at access; user guide documents standalone and library use and SUMO integration | [github.com/esmini/esmini](https://github.com/esmini/esmini) |
| scenariogeneration | MPL-2.0 | Python generation of linked OpenSCENARIO (`.xosc`) and OpenDRIVE (`.xodr`) files; parameterisation; esmini viewing | Stage 6 (scenario authoring) | v0.16.7 on PyPI (2026-10-08), classified Beta; predecessor `pyoscx` states it was absorbed into this project | [github.com/pyoscx/scenariogeneration](https://github.com/pyoscx/scenariogeneration) |
| Robot Framework | Apache-2.0 | Generic acceptance-test/RPA automation framework with plain-text syntax and pluggable libraries | Stage 6 (acceptance/system testing) | 15,709 commits at access; development sponsored by a non-profit foundation | [github.com/robotframework/robotframework](https://github.com/robotframework/robotframework) |
| GoogleTest | BSD-3-Clause | C++ unit testing and mocking framework | Stage 3–6 (unit testing) | 4,707 commits at access; CMake and Bazel build files in repository | [github.com/google/googletest](https://github.com/google/googletest) |
| Criterion | MIT | C/C++ unit tests with per-test process isolation and crash reporting | Stage 3–6 (unit testing) | v2.5.0 released 2026-10; CI and codecov badges in repository | [github.com/Snaipe/Criterion](https://github.com/Snaipe/Criterion) |

### 3.7 SIL/HIL and lab automation

| Project | Licence | Function | Lifecycle stage | Maturity evidence | URL |
|---|---|---|---|---|---|
| OpenHiL community | No single tool or licence identified | Community/forum for sharing HIL system designs, CI/CD practice and test hardware experience | Stage 6–7 (HIL practice) | Site describes itself as a forum, not a product → `TODO(author)` identify any licenced tool emerging from it | [openhil.github.io](https://openhil.github.io/) |
| labgrid | LGPL-2.1-or-later | Embedded-board control library: power/reset, serial/SSH, USB/SD multiplexing, flashing, remote coordinator/exporter; pytest plugin; QEMU/Docker integration | Stage 6–7 (board-level HIL, lab automation) | PyPI 26.1 / release v26.0.1 (2026-10); classified Production/Stable; 4,207 commits at access | [github.com/labgrid-project/labgrid](https://github.com/labgrid-project/labgrid) |
| QEMU | GPL-2.0 (per-file exceptions; TCG largely BSD/MIT) | Machine emulation and virtualisation for virtual ECUs and SIL; also used by labgrid | Stage 6–7 (SIL/vECU) | 135,859 commits at access; licence clarified in project documentation | [qemu.org/docs/master/about/license.html](https://www.qemu.org/docs/master/about/license.html) |

### 3.8 Diagnostics and UDS

| Project | Licence | Function | Lifecycle stage | Maturity evidence | URL |
|---|---|---|---|---|---|
| Eclipse OpenBSW — DoCAN/UDS | Apache-2.0 | ISO 15765-2 (ISO-TP) DoCAN transport and ISO 14229 UDS service framework for microcontrollers | Stage 4–5, Stage 10 (integration, diagnostics) | Feature table lists CAN/UDS/DoCAN since release 0.1; Eclipse Incubating project | [github.com/eclipse-openbsw/openbsw](https://github.com/eclipse-openbsw/openbsw) |
| python-udsoncan | MIT | Python UDS (ISO 14229) client: payload build/interpretation, negative-response handling | Stage 6, Stage 10 (diagnostic testing, field service) | v1.26.1 on PyPI (2026-06-25), classified Beta; documentation states not all services are implemented and standard coverage is partial — single maintainer | [github.com/pylessard/python-udsoncan](https://github.com/pylessard/python-udsoncan) |

### 3.9 Flashing, secure boot and OTA

| Project | Licence | Function | Lifecycle stage | Maturity evidence | URL |
|---|---|---|---|---|---|
| RAUC | LGPL-2.1-or-later | A/B or recovery-slot updates for embedded Linux; signed bundles, verity format | Stage 9–10 (release, field updates) | 5,033 commits at access; copyright notice runs to 2026 | [github.com/rauc/rauc](https://github.com/rauc/rauc) |
| OSTree | LGPL-2.0-or-later | Content-addressed, git-like OS tree deployment; image-based updates; used by bootc-oriented workflows | Stage 9–10 (release, field updates) | Project documentation states current code licence as LGPLv2+ | [ostreedev.github.io/ostree](https://ostreedev.github.io/ostree/) |
| Uptane | Specification (not a licenced implementation) | Automotive update-security framework derived from TUF, with primary/secondary roles | Stage 9–10 (update security design) | Referenced as a framework by the client project; `TODO(author)` confirm current specification version from the standards site | [uptane.github.io](https://uptane.github.io/) |
| aktualizr | MPL-2.0 | C++ Uptane OTA client; TLS, provisioning, reporting; OSTree integration; can be used as a library | Stage 9–10 (client-side OTA) | Repository present with 5,431 commits, but few open issues/pull requests at access; a secondary register reports a 2024 archival elsewhere — `TODO(author)` confirm maintenance status | [github.com/uptane/aktualizr](https://github.com/uptane/aktualizr) |
| MCUboot | Apache-2.0 | Secure bootloader for 32-bit microcontrollers: signed images, swap/test-confirm, anti-rollback; Zephyr integration | Stage 3, Stage 9–10 (boot, release, recovery) | 3,256 commits at access; CI badges for simulator and multiple RTOS targets | [github.com/mcu-tools/mcuboot](https://github.com/mcu-tools/mcuboot) |

### 3.10 Operating systems and virtualisation

| Project | Licence | Function | Lifecycle stage | Maturity evidence | URL |
|---|---|---|---|---|---|
| Zephyr | Apache-2.0 (with declared third-file exceptions) | Scalable RTOS for resource-constrained devices; Kconfig/devicetree; MCU support | Stage 3–5 (runtime platform) | Linux Foundation hosted project; documentation lists licensing exceptions centrally via REUSE | [docs.zephyrproject.org/latest/LICENSING.html](https://docs.zephyrproject.org/latest/LICENSING.html) |
| FreeRTOS | MIT for the kernel and libraries | Minimal RTOS kernel for microcontrollers; separate commercial support options exist | Stage 3–5 (runtime platform) | Licence comparison published on the project site | [freertos.org/.../Licensing](https://www.freertos.org/Documentation/02-Kernel/01-About-the-FreeRTOS-kernel/04-Licensing) |
| PREEMPT_RT (Linux) | GPL-2.0 (Linux kernel licensing) | Fully preemptible real-time Linux configuration; mainline-supported since kernel 6.12 with out-of-tree patches continuing | Stage 3–5 (runtime platform) | Real-time Linux guide documents mainline support from 6.12 and ongoing patches; kernel Kconfig contains `CONFIG_PREEMPT_RT` | [realtime-linux.org — PREEMPT_RT guide](https://realtime-linux.org/getting-started-with-preempt_rt-guide/) (also kernel.org patch index) |
| Xen | GPLv2 (interface headers and some files have relaxed exceptions) | Type-1 hypervisor; isolated domains; mixed-criticality embedded/automotive use | Stage 3–5 (virtualisation) | Linux Foundation project; Xen 4.21 announced 2025-11-19; support matrix published | [xenproject.org/projects/hypervisor](https://xenproject.org/projects/hypervisor) |
| KVM | GPL-2.0 (kernel module in Linux; userspace in QEMU) | Kernel-based virtualisation for Linux hosts | Stage 3–5, Stage 6–7 (virtualisation, vECU hosts) | Kernel documentation describes the KVM kernel module and userspace in QEMU; mainline since kernel 2.6.20 / QEMU 1.3 | [docs.kernel.org/virt/kvm](https://docs.kernel.org/virt/kvm/) |
| QEMU | GPL-2.0 | Generic machine emulator/virtualiser used for SIL and board automation | Stage 6–7 (emulation) | See row in §3.7 | [www.qemu.org/docs/master/about/license.html](https://www.qemu.org/docs/master/about/license.html) |

### 3.11 Middleware and communication

| Project | Licence | Function | Lifecycle stage | Maturity evidence | URL |
|---|---|---|---|---|---|
| COVESA vSomeIP | MPL-2.0 | SOME/IP stack: shared library, configuration, service discovery and E2E protection modules | Stage 3–5 (communication) | COVESA project page lists vSomeIP-Lib 3.5.5 as latest release; 1,542 commits at access | [covesa.global/project/vsomeip](https://covesa.global/project/vsomeip/) |
| Eclipse Cyclone DDS | EPL-2.0 OR BSD-3-Clause (EDL-1.0) | OMG DDS / DDSI-RTPS implementation | Stage 3–5 (communication) | Eclipse IoT project; repository NOTICE declares SPDX `EPL-2.0 OR BSD-3-Clause`; CI/coverage badges | [projects.eclipse.org/projects/iot.cyclonedds](https://projects.eclipse.org/projects/iot.cyclonedds) |
| Fast DDS | Apache-2.0 | OMG DDS / RTPS implementation with tooling ecosystem | Stage 3–5 (communication) | Apache-2.0 LICENSE in repository; actively maintained | [github.com/eProsima/Fast-DDS](https://github.com/eProsima/Fast-DDS) |
| Eclipse iceoryx | Apache-2.0 (some files dual MIT) | True zero-copy inter-process communication (shared memory) | Stage 3–5 (communication) | 10,038 commits at access; README states **iceoryx classic is in maintenance mode** with no further major releases — `TODO(author)` assess successor status before adoption | [github.com/eclipse-iceoryx/iceoryx](https://github.com/eclipse-iceoryx/iceoryx) |

### 3.12 Safety, security process and SBOM tooling

| Project | Licence | Function | Lifecycle stage | Maturity evidence | URL |
|---|---|---|---|---|---|
| Eclipse Trustable Software Framework (TSF) | `TODO(author)` — licence not established from the project page at access | Evidence-based methodology: Tenets/Assertions as a DAG in Git linking expectations to evidence, with `trudag` tooling and trust scores | Cross-cutting (safety/security argumentation) | Eclipse technology project; approved framework under EFFSP; an independent assessment body reported a successful IEC 61508 / ISO 26262-aligned ASIL D assessment (2025) — a framework assessment, not a product certificate | [projects.eclipse.org/projects/technology.tsf](https://projects.eclipse.org/projects/technology.tsf) |
| Eclipse Foundation Functional Safety Process (EFFSP) | Eclipse Foundation governance document (not software) | Governance overlay for safety-critical Eclipse projects; requires an approved Functional Safety Framework | Cross-cutting (process) | Published process and operations guide; lists TSF as an approved framework | [eclipse.org/projects/effsp](https://www.eclipse.org/projects/effsp/) |
| SPDX | Standard (SPDX / Linux Foundation family) | SBOM exchange standard and licence-list identifiers | Cross-cutting (compliance, release) | Standards site lists open-source tools and supported SPDX versions | [spdx.dev/tools/open-source-tools](https://spdx.dev/tools/open-source-tools) |
| SPDX Python libraries (`tools-python`) | Apache-2.0 | Consume, produce and translate SPDX documents from Python | Cross-cutting (compliance automation) | Listed by the SPDX tool catalogue with version support 2.0–2.3 | [github.com/spdx/tools-python](https://github.com/spdx/tools-python) |
| ScanCode Toolkit | Apache-2.0 overall; reference datasets CC-BY-4.0; third-party components under several licences | Scan source and binaries for licences, copyrights, package manifests and dependencies; SPDX output | Cross-cutting (licence compliance, SBOM) | v33.0.0 on PyPI (2026-12-01) | [github.com/aboutcode-org/scancode-toolkit](https://github.com/aboutcode-org/scancode-toolkit) |
| Syft | Apache-2.0 | Generate SBOMs from container images and filesystems in SPDX, CycloneDX and other formats | Stage 9, cross-cutting (release, compliance) | v1.57.2 published in 2026; SPDX tool catalogue and CycloneDX tool centre both list it | [github.com/anchore/syft](https://github.com/anchore/syft) |
| CycloneDX CLI | Apache-2.0 | Analyse, merge, diff, convert, sign and verify SBOMs; CycloneDX ↔ SPDX JSON conversion | Cross-cutting (compliance) | Apache-2.0 licence in repository; tool centre documents lifecycle coverage | [github.com/CycloneDX/cyclonedx-cli](https://github.com/CycloneDX/cyclonedx-cli) |
| REUSE | GPL-3.0 per a secondary tooling survey — `TODO(author)` confirm from the tool repository | Add/license file headers, check REUSE compliance and generate an SBOM | Cross-cutting (licence hygiene) | Listed by SPDX as supporting SPDX 2.1–2.3 | [reuse.software](https://reuse.software/) |

## 4. Gaps in the open toolchain

1. **Qualification and certification evidence.** No row above provides an out-of-the-box ISO 26262 tool-qualification kit. Cppcheck's open MISRA addon checks a subset and does not ship rule texts; Frama-C's certification-usage reports are secondary; TSF's assessment is of a methodology, and S-CORE's status is a process assessment with interim findings (see [NG2](./NG2_score.md)). `TODO(author)` collect primary qualification/certification artefacts for each analyzer intended for a safety lifecycle, and state which standard clauses each covers.
2. **ARXML interoperability.** ARForge exports but does not import ARXML and generates neither RTE contract headers nor BSW configuration; `autosar-data` validates structure/references but is not an AUTOSAR-conformance checker; RMF/ProR is lapsed; no open 3-way semantic ARXML merge was identified. This is the mechanism behind [W4-004](../W4_toolchain_standards.md#w4-004) and [W4-025](../W4_toolchain_standards.md#w4-025). `TODO(author)` test a round-trip between at least two open ARXML producers/consumers on a real ECU extract and record divergences.
3. **HIL fidelity.** OpenHiL is a forum rather than a tool; labgrid automates boards (power, serial, USB, flashing) but does not provide a real-time automotive HIL bench with calibrated I/O, failure injection and timing guarantees. CARLA/SUMO/esmini cover scenario and traffic-level simulation, not electrical-level ECU stimulation. `TODO(author)` determine whether any open project supplies real-time HIL I/O and fault injection from primary sources; treat vendor benches as the baseline in [chapter 12](../book/part2_ch12_hil_vehicle_certification.md).
4. **Safety cases and evidence continuity.** TSF offers an evidence DAG and tracing, and StrictDoc offers requirement↔code↔test links, but neither provides a ready-made safety case for a series ECU, and the published TSF case studies are community reports. `TODO(author)` assemble and review an end-to-end example (requirement → model → code → test → evidence) with explicit confidence arguments.
5. **Maintenance concentration.** ARForge, `autosar-data`, udsoncan, OSRMT and RMF/ProR are small or single-maintainer/lapsed; iceoryx classic is in maintenance mode; aktualizr's activity needs confirmation. `TODO(author)` record bus-factor, release cadence and fork/continuation options for each project selected for a program.
6. **Licence boundaries.** MISRA rule texts are copyrighted and are not shipped by the open checker; AUTOSAR BSW/RTE is explicitly excluded from OpenBSW on licensing grounds; CARLA's engine and asset licences differ from its code licence; Capella's collaboration/requirements connectors are partly commercial. `TODO(author)` produce a per-component licence and dependency manifest (SPDX/CycloneDX) before any adoption decision.
7. **Coverage not found.** No primary-verified entry was established for a `reqif` Python library, a licenced SysML v2 implementation other than SysON/SysIDE-class tools, or an open source-licensed full HIL bench; these names are excluded rather than asserted. `TODO(author)` revisit on the next review date.

## 5. Mapping to the existing book's tool chapters

| Existing location | What it already establishes | Inventory rows that extend it |
|---|---|---|
| [Chapter 24 §24.3 — ARXML parsers/editors/validators](../book/part4_ch24_opensource_tools.md) | Open ARXML handling and validation are partial | §3.1 ARForge, `autosar-data`, plus the ARXML round-trip gap (gap 2 in §4) |
| [Chapter 24 §24.4 — open AUTOSAR platforms and BSW](../book/part4_ch24_opensource_tools.md) | Open BSW/stack limitations, including missing BSW coverage | §3.1 OpenBSW and S-CORE rows (detail deferred to [NG1](./NG1_openbsw.md)/[NG2](./NG2_score.md)) |
| [Chapter 24 §24.5 — build, version control and CI/CD](../book/part4_ch24_opensource_tools.md) | Open build/CI baseline | §3.5 CMake, Bazel, Yocto, GitLab CE, and the GitHub Actions caveat |
| [Chapter 24 §24.6 — test frameworks and static analysis](../book/part4_ch24_opensource_tools.md) | Open test/analysis landscape | §3.4 Cppcheck/clang-tidy/Frama-C and §3.6 GoogleTest/Criterion/Robot Framework |
| [Chapter 24 §24.7 — simulation, vECU and HIL automation](../book/part4_ch24_opensource_tools.md) | Simulation/vECU/HIL automation state | §3.6 CARLA/SUMO/esmini/scenariogeneration and §3.7 labgrid/QEMU |
| [Chapter 24 §24.8 — requirements/documentation/knowledge](../book/part4_ch24_opensource_tools.md) | Open requirements tooling and its weaknesses | §3.3 StrictDoc/TRLC plus the lapsed RMF/ProR and OSRMT rows |
| [Chapter 24 §24.9 — VDA Automotive Grade OSS MoU and path forward](../book/part4_ch24_opensource_tools.md) | Governance/maturity path, TSF and EFFSP assessment framing | §3.12 TSF/EFFSP and the qualification caveat (gap 1 in §4) |
| [Chapter 18 §18.2/§18.3/§18.5/§18.9/§18.12 — interop, lock-in, MISRA, bench scarcity, open-tool immaturity](../book/part3_ch18_toolchain_interop_problems.md) | Problem records W4-002…W4-025 | §4 gaps; [W4-025](../W4_toolchain_standards.md#w4-025) remains the anchor for open-tool immaturity |
| [Toolchain map §2 and §5 — lifecycle tools and open-source landscape](../artefacts/toolchain_map.md) | Stage-based tool placement | Stage labels used throughout §3 and the assembly sequence in §6 |

## 6. How to assemble a coherent open stack (evidence-bound)

The following is a **candidate assembly**, not a proven configuration. No source reviewed documents this exact combination qualified or in series production, so each step is limited to what the cited projects actually claim.

1. **Governance and requirements (Stages 1, cross-cutting).** Adopt the [EFFSP](https://www.eclipse.org/projects/effsp/) governance overlay with [TSF](https://projects.eclipse.org/projects/technology.tsf) as the approved framework; keep requirements as text with [StrictDoc](https://github.com/strictdoc-project/strictdoc) or [TRLC](https://github.com/bmw-software-engineering/trlc), and exchange ReqIF using the OMG format where partners require it. Limit: RMF/ProR is lapsed; no qualified requirements tool is established.
2. **Architecture (Stage 2).** Use [Capella](https://projects.eclipse.org/projects/polarsys.capella) for Arcadia-based system architecture and [SysON](https://projects.eclipse.org/projects/modeling.syson) for SysML v2, with [Papyrus](https://eclipse.dev/papyrus/) where UML/SysML 1.6 is required. Limit: no qualified model-to-code path or verified semantic hand-off to ARXML was found.
3. **Configuration and platform data (Stage 4).** Use [`autosar-data`](https://docs.rs/autosar-data/latest/autosar_data) for ARXML read/write/validation and [ARForge](https://github.com/bzivkovic1986/arforge) for greenfield Classic SWC design. Limit: no RTE/BSW generation, no round-trip import (gap 2 in §4); downstream platform choices are the subject of [NG1](./NG1_openbsw.md) and [NG2](./NG2_score.md).
4. **Build and CI (Stages 3–6, cross-cutting).** [CMake](https://cmake.org/licensing/) or [Bazel](https://github.com/bazelbuild/bazel) for builds (S-CORE demonstrates Bazel at scale), self-hosted [GitLab CE](https://gitlab.com/gitlab-org/gitlab) for repositories/pipelines, [Yocto](https://www.yoctoproject.org/development/technical-overview) for target images; [GitHub Actions](https://github.com/features/actions) is a hosted service, not an open component — record it as a dependency, not a portable stack element.
5. **Static analysis and unit/acceptance testing (Stages 3, 6).** [Cppcheck](https://github.com/cppcheck-opensource/cppcheck) + [clang-tidy](https://clang.llvm.org/extra/clang-tidy/) from a common compilation database, [Frama-C](https://git.frama-c.com/pub/frama-c/) where formal C verification is justified, [GoogleTest](https://github.com/google/googletest)/[Criterion](https://github.com/Snaipe/Criterion) for unit tests and [Robot Framework](https://github.com/robotframework/robotframework) for acceptance tests. Limit: MISRA coverage is partial and no tool-qualification kit is included (gap 1 in §4).
6. **SIL and scenario validation (Stages 6–7).** [esmini](https://github.com/esmini/esmini) + [scenariogeneration](https://github.com/pyoscx/scenariogeneration) for OpenSCENARIO/OpenDRIVE, [SUMO](https://eclipse.dev/sumo/) for traffic, [CARLA](https://github.com/carla-simulator/carla) for ADAS scenarios, [QEMU](https://www.qemu.org/docs/master/about/license.html) for vECU emulation. Limit: these are simulation-level, not electrical-level HIL (gap 3 in §4).
7. **Board/HIL automation (Stages 6–7).** [labgrid](https://github.com/labgrid-project/labgrid) for reproducible board control and pytest-based system tests. Limit: it does not replace a real-time automotive HIL bench.
8. **Diagnostics, boot and OTA (Stages 9–10).** [OpenBSW DoCAN/UDS](https://github.com/eclipse-openbsw/openbsw) on the ECU side and [python-udsoncan](https://github.com/pylessard/python-udsoncan) on the tester side; [MCUboot](https://github.com/mcu-tools/mcuboot) for signed boot, [RAUC](https://github.com/rauc/rauc) or [OSTree](https://ostreedev.github.io/ostree/) for Linux image updates, with [Uptane](https://uptane.github.io/) as the update-security design. Limit: aktualizr maintenance is unconfirmed; confirm before selection.
9. **Supply-chain evidence (cross-cutting, Stage 9).** [ScanCode Toolkit](https://github.com/aboutcode-org/scancode-toolkit) and [syft](https://github.com/anchore/syft) to produce [SPDX](https://spdx.dev/tools/open-source-tools) / CycloneDX SBOMs, [cyclonedx-cli](https://github.com/CycloneDX/cyclonedx-cli) for conversion, [REUSE](https://reuse.software/) for header hygiene, and [StrictDoc](https://github.com/strictdoc-project/strictdoc) + TSF to tie artefacts back to requirements.

**Honest conclusion.** The open stack is credible for authoring, building, simulating and evidencing software; it is not yet credible as a single qualified, supported product. The decisive unresolved items are qualification evidence, ARXML round-trip semantics, HIL fidelity and a complete safety case (gaps 1–4 in §4). `TODO(author)` validate this assembly on one representative ECU project before treating it as a reference toolchain.

## Sources (accessed 2026-12-20)

- ARXML/configuration: https://github.com/bzivkovic1986/arforge · https://crates.io/crates/autosar-data · https://eclipse.dev/score/ · https://github.com/eclipse-openbsw/openbsw · https://projects.eclipse.org/projects/automotive.openbsw
- MBSE: https://eclipse.dev/papyrus/ · https://projects.eclipse.org/projects/polarsys.capella · https://projects.eclipse.org/projects/modeling.syson · https://mbse-syson.org/ · https://www.omg.org/spec/SysML
- Requirements: https://projects.eclipse.org/projects/modeling.rmf · https://eclipse.dev/rmf · https://www.omg.org/reqif/ · https://github.com/osrmt/osrmt · https://github.com/strictdoc-project/strictdoc · https://strictdoc-project.github.io/ · https://github.com/bmw-software-engineering/trlc
- Static analysis: https://github.com/cppcheck-opensource/cppcheck · https://cppcheck.sourceforge.io/misra.php · https://clang.llvm.org/extra/clang-tidy/ · https://git.frama-c.com/pub/frama-c/ · https://git.frama-c.com/pub/frama-c/-/blob/master/LICENSE
- Build/CI: https://cmake.org/licensing/ · https://raw.githubusercontent.com/bazelbuild/bazel/master/LICENSE · https://www.yoctoproject.org/development/technical-overview · https://docs.yoctoproject.org/overview-manual/yp-intro.html · https://raw.githubusercontent.com/gitlabhq/gitlabhq/master/LICENSE · https://github.com/features/actions
- Test/simulation: https://github.com/carla-simulator/carla · https://github.com/eclipse-sumo/sumo · https://github.com/esmini/esmini · https://esmini.github.io/ · https://github.com/pyoscx/scenariogeneration · https://github.com/robotframework/robotframework · https://github.com/google/googletest · https://github.com/Snaipe/Criterion
- SIL/HIL: https://openhil.github.io/ · https://github.com/labgrid-project/labgrid · https://pypi.org/project/labgrid/ · https://www.qemu.org/docs/master/about/license.html
- Diagnostics: https://github.com/eclipse-openbsw/openbsw · https://github.com/pylessard/python-udsoncan · https://udsoncan.readthedocs.io/en/latest/index.html
- OTA/boot: https://github.com/rauc/rauc · https://ostreedev.github.io/ostree/ · https://uptane.github.io/ · https://github.com/uptane/aktualizr · https://github.com/mcu-tools/mcuboot
- OS/virtualisation: https://docs.zephyrproject.org/latest/LICENSING.html · https://www.freertos.org/Documentation/02-Kernel/01-About-the-FreeRTOS-kernel/04-Licensing · https://realtime-linux.org/getting-started-with-preempt_rt-guide/ · https://cdn.kernel.org/pub/linux/kernel/projects/rt/ · https://xenproject.org/projects/hypervisor · https://docs.kernel.org/virt/kvm/ · https://www.qemu.org/docs/master/about/license.html
- Middleware: https://covesa.global/project/vsomeip/ · https://projects.eclipse.org/projects/iot.cyclonedds · https://github.com/eclipse-cyclonedds/cyclonedds/blob/master/NOTICE.md · https://github.com/eProsima/Fast-DDS/blob/master/LICENSE · https://github.com/eclipse-iceoryx/iceoryx
- Safety/SBOM: https://projects.eclipse.org/projects/technology.tsf · https://www.eclipse.org/projects/effsp/ · https://spdx.dev/tools/open-source-tools · https://github.com/spdx/tools-python · https://github.com/aboutcode-org/scancode-toolkit · https://github.com/anchore/syft · https://github.com/CycloneDX/cyclonedx-cli · https://reuse.software/
- Existing research: https://github.com/topics/autosar-classic (topic index used only to locate projects, not as licence evidence)

## See also

- [NG0 — Scope and method](./NG0_scope_method.md) · [NG1 — Eclipse OpenBSW](./NG1_openbsw.md) · [NG2 — Eclipse S-CORE](./NG2_score.md) · [Next-generation research index](./README.md)
- [W4-004 — AUTOSAR configuration tool lock-in](../W4_toolchain_standards.md#w4-004) · [W4-025 — Open-source AUTOSAR tooling immaturity](../W4_toolchain_standards.md#w4-025)
- [Chapter 24 — Open-source tools](../book/part4_ch24_opensource_tools.md) · [Chapter 18 — Toolchain and interoperability problems](../book/part3_ch18_toolchain_interop_problems.md) · [Chapter 12 — HIL and certification](../book/part2_ch12_hil_vehicle_certification.md)
- [Toolchain map](../artefacts/toolchain_map.md) · [Research master index](../README.md)

---
*End of NG5.*
