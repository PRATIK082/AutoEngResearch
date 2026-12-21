---
id: NG4_automotive_linux
title: "NG4 — Automotive Linux for Next-Generation Open Vehicle Software"
type: report
summary: "Primary-source account of AGL, AutoSD, Yocto, PREEMPT_RT, safety evidence, virtualization and OTA as the Linux pillar of an open vehicle stack."
layer: os-scheduling
tags: [open-platform, next-gen/automotive-linux, process/toolchain, safety/iso26262, architecture/sdv, architecture/hpc]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-20"
---
# NG4 — Automotive Linux for Next-Generation Open Vehicle Software

## 1. Purpose

This report records what Automotive Linux **actually is and publishes** as of 2026-12-20, so that the next-generation open-stack synthesis in [NG0](./NG0_scope_method.md) can treat the operating-system layer as evidence rather than aspiration. It covers the open-source distribution projects (Automotive Grade Linux, AutoSD), the build tooling (Yocto Project, Automotive Image Builder), the upstream kernel real-time work (PREEMPT_RT), the safety-evidence landscape (ELISA, SIL2LinuxMP, vendor claims), and the virtualization/update patterns used to assemble an HPC software stack.

It is deliberately additive: IVI OS fragmentation and app-ecosystem problems are recorded in [G2-016](../G2_vehicle_domains.md#g2-016); the HPC slot for Linux / QNX / Adaptive is in [DOMAIN_MAP](../DOMAIN_MAP.md); and the vehicle-domain, SDV and certification context is in [Chapter 3](../book/part1_ch3_vehicle_domains.md), [Chapter 28](../book/part5_ch28_sdv.md) and [Chapter 12](../book/part2_ch12_hil_vehicle_certification.md). Those records are linked, not repeated.

**Evidence rule applied below.** Upstream code, releases and kernel merges are *upstream facts*. Statements by distributions and vendors are *distro/vendor claims* and are labelled as such. Reference platforms and research projects are *integration prototypes*, not production certifications. No company names appear in prose; OEM / Tier-1 / Tier-2 roles and project or product names are used instead, following [NG0 §3](./NG0_scope_method.md).

## 2. What "Automotive Linux" covers

The label spans three distinct layers that are often conflated:

| Layer | What it is | Representative artefacts in this report |
|---|---|---|
| Distribution / image | A built, deployable Linux system for in-vehicle use | AGL Unified Code Base (UCB) [3]; AutoSD [9] |
| Kernel and real-time | Upstream kernel plus deterministic-scheduling work | PREEMPT_RT in mainline since 6.12 [15][16]; `kernel-automotive` in AutoSD [11] |
| Build and lifecycle tooling | How images are made, isolated and updated | Yocto Project [14]; Automotive Image Builder / OSBuild [9]; OSTree, RAUC, Uptane, aktualizr [21]–[24] |

Two conclusions follow from this separation. First, a Linux *distribution* is not the same thing as a *certification*: none of the upstream distribution pages reviewed asserts an ISO 26262 certificate for the distribution itself. Second, a *real-time-capable kernel* is not the same thing as a *deterministic, certifiable system*: the Real-Time Linux project states explicitly that "Real-Time Linux does not mean fast Linux" and describes its goal as reducing latency and jitter through a fully preemptible configuration [15]. These distinctions are the axis along which the rest of this report is organised.

In vehicle terms, Automotive Linux currently sits where the existing domain map places it: dominant on HPC / central compute and telematics, common on cockpit / IVI, and rare on powertrain, chassis, braking and steering, where Classic AUTOSAR and MCU-class safety operating systems remain dominant ([DOMAIN_MAP](../DOMAIN_MAP.md); [Chapter 28, §28.3](../book/part5_ch28_sdv.md)).

## 3. AGL status and architecture

**Identity and governance (upstream fact).** Automotive Grade Linux (AGL) describes itself as a Linux Foundation collaborative project developing an open platform for software-defined vehicles, uniting automakers, suppliers and technology companies around a shared stack for infotainment, instrument clusters and telematics [1][2]. Governance is published: an Advisory Board sets overall direction and budget, a Steering Committee runs day-to-day activity, the System Architecture Team owns overall technical architecture, and Expert Groups are formed for technical or non-technical work [5]. Membership is tiered (Platinum, Gold, Silver, Bronze) [6]; five additional members were announced in May 2026 [2]. The project announced that its legacy wiki would retire on 2026-12-31, with release notes moving to its Confluence site — so citation targets for historical release notes are in flux [12].

**Licence (upstream fact, partial).** AGL contribution guidance states that AGL uses different licences for code and recipes: Apache-2.0 for source code developed by AGL as a project, and MIT for Yocto recipes and layers [7]. Individual layers also carry other licence files (for example GPL-2.0-only files in `meta-agl`), so the licence position is per-component rather than a single blanket licence. TODO(author): perform a per-component SPDX audit before asserting a distribution-wide licence claim.

**Unified Code Base (UCB).** UCB is a Yocto-based Linux distribution built jointly by automakers and suppliers for in-vehicle infotainment and connected-car use. Its stated goal is to provide "70–80% of the starting point" for a production project, leaving 20–30% for differentiation [3]. Published key features include the AGL Application Framework, ConnMan network management, vehicle bus messaging with built-in security, audio routing and mixing, multiple-display support (front and rear seat), an IP Network Manager with Wi-Fi and LTE, a Linux Security Module, device profiles for telematics and instrument clusters, and speech-recognition APIs [3]. Earlier release notes also list application-service APIs for navigation, voice, Bluetooth, audio, tuner and **CAN signalling**, an SDK with application templates, OTA capability and role-based access control [3]. Supported targets include reference boards and QEMU emulation [3]. This is the concrete answer to "does AGL cover CAN and IVI?" — yes at the API/profile level, but the sources reviewed do not evidence an ASIL-rated CAN stack.

**Release history (published dates only).** The UCB page enumerates the early releases below [3].

| Release | Version | Date published by project |
|---|---|---|
| Agile Albacore | 1.0 | 2016-01-04 |
| Brilliant Blowfish | 2.0 | 2016-07 |
| Charming Chinook | 3.0 | 2017-01 |
| Daring Dab | 4.0 | 2017-08 |
| Electric Eel | 5.0 | 2018-01 |
| Funky Flounder | 6.0 | 2018-10 |
| Grumpy Guppy | 7.0 | 2019-03 |
| Happy Halibut | 8.0 | 2019-08 |

Intermediate codenames between Happy Halibut and 2026 are not enumerated on that page. TODO(author): complete the intermediate release history from the project's Confluence release notes.

**Latest status as of 2026-12-20.**

- **Vibrant Vimba v22.0.0**, announced 2026-10-20, is described by the project as the *latest stable release*, based on Yocto Project Wrynose 6.0.2. It adds Flutter 3.38.3, Qt 6.12.0-beta3, a new base Xen layer (`meta-agl-xen`), container support in `meta-agl-ic-container`, and initial Slint support; SPDX SBOMs are published for pre-built images [4]. The known-issues list is explicit (for example R-Car Gen3 not yet available in that release) [4].
- **Ultimate Unagi** was the release that carried the first AGL SoDeV platform (2026-05-14). It was based on Yocto Scarthgap LTS 5.0.16 and was stated to be supported for two years with updates roughly three weeks after each Scarthgap release [2].

**SoDeV reference platform (integration prototype, not a product certification).** AGL announced SoDeV on 2025-12-05 and made an initial version available on 2026-05-14 [1][2]. It combines UCB with Linux containers, VirtIO, Xen (type-1 hypervisor), Yocto Project, Zephyr RTOS and collaboration with ELISA in one pre-integrated package intended to run on automotive SoCs, virtual machines or in the cloud [1]. The stated aim is ECU consolidation, hardware abstraction through virtualization and cloud integration, decoupling software development from hardware availability [1]. AGL describes the SoDeV effort as led by an OEM and a Tier-1 with the AGL SDV Expert Group, with contributions from other OEMs and Tier-1/Tier-2 organisations; the initial release runs on a named reference board and cloud environments, with broader SoC support planned through 2026 [1][2]. Planned broader support remains a roadmap item, not an achieved milestone. TODO(author): verify current SoC support matrix and whether any series-production programme uses SoDeV.

## 4. AutoSD and enterprise distro offerings

**AutoSD (distro fact).** The Automotive SIG documentation describes AutoSD as an upstream binary distribution serving as the public, in-development preview of a downstream In-Vehicle OS product, built on CentOS Stream with automotive-specific optimisations and intended to enable mixed-criticality workloads for software-defined vehicles [9]. The documentation set notes that AutoSD 9 is no longer actively maintained and that AutoSD 10 is the current line [9]. Its own comparison with CentOS Stream and the downstream product is documented by the SIG; this report follows that wording rather than inferring a release relationship.

Technical characteristics published by the project [9]–[11]:

- **Build:** Automotive Image Builder based on OSBuild with YAML manifests; RPM-based package management [9].
- **Isolation:** containers (Podman, Quadlet, systemd integration) plus a preconfigured **QM partition** under `/usr/lib/qm` with its own systemd, Podman, cgroups, SELinux and seccomp instances; root-partition processes can observe and stop QM processes, while QM processes cannot interfere with processes outside the partition. The kernel may stop the whole QM partition under memory pressure [10].
- **Safety boundary:** the documentation states plainly that the safety-related requirements and documents are available only to customers of the downstream product, and that the QM partition is available in AutoSD for experimentation [9][10]. That is a deliberate evidence limit: the public distribution does **not** publish the safety manual or certificate.
- **Kernel:** an automotive real-time kernel using the PREEMPT_RT feature set, a real-time scheduler with static priorities and priority inheritance, `mlock`/`munlock` behaviour, and POSIX clocks via `clock_gettime()` [11].
- **Update:** OSTree-based immutable images with atomic A/B updates, rollback and bandwidth-efficient static deltas [9].
- **Orchestration and hardware:** BlueChi for service orchestration across nodes [9]; documentation includes provisioning paths for several reference boards and a hypervisor-based path on one architecture [9].

**Enterprise distro offerings.** The AutoSD documentation gives a mixed-virtualisation picture: existing VMs for non-critical applications can be retained, or containers can be used as the isolation mechanism, and diagrams show a Linux VM with containers alongside a separate safety-OS VM [10]. This is a project-described integration pattern, not a certification of the combined configuration.

**corbos Linux (vendor claim, Tier-2 product).** A Tier-2 product page markets "EB corbos Linux for Safety Applications" as an open-source-based operating solution using a hypervisor-hosted external monitoring component to validate kernel actions, with an advertised ASIL B / SIL 2 target based on a *positive technical assessment feasibility report* from an external assessment body, QEMU emulation, and a long maintenance commitment [13]. The same page states that the freely downloadable package is for prototyping, not mass production [13]. This is a **vendor claim**; no assessment report, scope statement or certificate was independently verified here, and no ASIL D claim was evidenced in the consulted sources. TODO(author): obtain and verify the assessment report, its exact version/scope and the corresponding safety manual before using this claim in synthesis.

## 5. Yocto / base build layer

The Yocto Project describes itself as an open-source collaboration project providing templates, tools and methods for creating custom Linux-based systems for embedded deployments regardless of hardware architecture; it is a collaborative project under the Linux Foundation umbrella, governed hierarchically by maintainers and a Governance Board, with goals centred on standardisation, reuse and a single OpenEmbedded-derived build infrastructure [14].

Its relevance here is as the **common base for AGL**, not for every automotive Linux distribution. AGL UCB is explicitly a Yocto-built distribution, with `meta-agl`, `meta-agl-demo` and related layers [3][4]; AGL's OTA path uses the `meta-updater` Yocto layer [8]. AutoSD, by contrast, is documented as OSBuild/RPM-based [9]. Confusing the two would produce an incorrect "everything is Yocto" synthesis. The Yocto Project itself does not claim ISO 26262 certification or automotive ASIL capability; it supplies build tooling, not a safety case.

## 6. Real-time and determinism (PREEMPT_RT status)

**Upstream status (fact).** The official Real-Time Linux project states that real-time is enabled by an upstream kernel configuration setting producing a fully preemptible scheduler with fewer interrupt-disabled regions, and that with Linux 6.12 the real-time configuration was included in the mainline kernel for x86, ARM64 and RISC-V on an unmodified kernel [15]. The project also states that even for kernels at or above 6.12 it is recommended to apply the latest PREEMPT_RT patch [15]. A secondary reference adds that PREEMPT_RT was fully merged on 2024-09-20, making 6.12 the first release with baked-in real-time capability, and lists supported architectures including x86, x86_64, ARM, ARM64, RISC-V and LoongArch [16]. TODO(author): cite the kernel.org merge commit directly for the architecture list (direct fetch was bot-blocked on 2026-12-20).

**What it does and does not establish.** The project's aim is lower latency and jitter for time-sensitive tasks, not a guarantee of worst-case execution time [15]. AutoSD's documentation claims determinism and preemption for its automotive kernel through PREEMPT_RT, the real-time scheduler and POSIX clocks [11]. Neither source supplies a target-specific WCET measurement, an interrupt-latency bound for a production SoC, or a functional-safety claim. The existing research record already flags timing analysis on consolidated compute as unsolved ([W1-010](../W1_requirements_system.md#w1-010), [G2-002](../G2_vehicle_domains.md#g2-002)); a mainline PREEMPT_RT merge removes a *patch-integration* obstacle but does not close that timing-analysis gap. TODO(author): add measured latency/WCET evidence on a production-representative target before asserting determinism.

## 7. Safety / certification evidence and its limits

**The upstream evidence position.** The Linux Foundation's ELISA launch statement (2019-02-21) says that *because there is no clear method for certifying Linux*, demonstrating that a Linux-based system meets safety objectives is difficult; ELISA was created to develop shared tools, processes, documentation and feedback with certification authorities, building on SIL2LinuxMP and the Real-Time Linux project [17]. The same historical statement records AGL working with ELISA towards functional-safety certification for instrument-cluster, head-up-display and ADAS use cases [17]. That is a recorded intent from 2019, **not** evidence that such certification was achieved.

**SIL2LinuxMP is a research/project approach, not a certificate.** Its project page explains why conventional certification routes do not transfer directly to the Linux kernel: "compliant development" cannot be used because open-source development does not follow a safety-standard process end to end; "proven in use" is impractical because evidence is tied to a specific hardware/software version and must be restarted when details change; the project therefore pursued "compliant non-compliant development" [18]. Its scope was base components — boot loader, root filesystem, Linux kernel and C-library bindings — excluding user-space applications except minimal utilities [18]. TODO(author): verify the current status and phase results of SIL2LinuxMP rather than inferring completion from the archived page.

**S-CORE shows the same boundary in a 2026 open project.** The Eclipse Foundation's S-CORE 1.0 announcement (2026-12-15) describes reusable middleware and engineering artefacts — requirements, architecture documentation, tests and safety-related evidence — intended to help adopters meet ISO 26262 software requirements, while stating that adopters remain responsible for demonstrating compliance in their own implementations [27]. The project site likewise says each series programme remains responsible for the compliance of its final system, including functional-safety, cybersecurity and process requirements [28]. "Designed to support certification" must not be rewritten as "certified".

**Distribution-level limits.** AutoSD's public documentation withholds safety requirements and documents from the public preview and makes them available only to customers of the downstream product [9][10]. AGL's published material offers OTA security design and SBOMs [4][8], not an ISO 26262 safety case. In short: public sources evidence *mechanisms and process scaffolding* (partitioning, signed updates, safety artefacts, assessment approaches), but no public source consulted here evidences a certified Linux distribution at a stated ASIL for a production vehicle programme. This is consistent with the book's finding that ISO 26262 evidence cost and mixed-criticality certification remain open problems ([Chapter 12](../book/part2_ch12_hil_vehicle_certification.md), [Chapter 22](../book/part3_ch22_quality_safety_cybersecurity.md)).

**Regulatory relevance (UNECE).** UN Regulation No. 155 concerns cyber security and the Cyber Security Management System; UN Regulation No. 156 concerns software update and the Software Update Management System [25][26]. UNECE-hosted working-party documents indicate that a SUMS cannot be implemented without a CSMS and that type approval depends on a Certificate of Compliance for the management system [25][26]. These are type-approval and organisational-process obligations on the vehicle manufacturer, **not** certifications of a Linux kernel or distribution. Direct HTTP retrieval of the regulation pages and PDFs from unece.org returned 403 on 2026-12-20; only titles and scope statements surfaced by the UNECE search index were used. TODO(author): verify exact paragraph numbers, amendment series and dates from the official regulation text before relying on them.

## 8. Virtualization, containers and OTA patterns

**Virtualization (upstream facts).** Xen is an open-source type-1 hypervisor and Linux Foundation project with a dedicated embedded/automotive project and a published safety-engineering initiative launched in August 2026; Xen 4.22 was released 2026-08-05 with a stated five-year security support lifecycle [19]. QEMU is an open-source machine emulator and virtualizer offering full-system emulation, user-mode emulation and virtualisation that runs KVM and Xen virtual machines [20]. AGL SoDeV integrates Xen and VirtIO with containers [1]; AGL and AutoSD both use QEMU as an emulation/virtual environment [3][9]; and the Tier-2 product in §4 uses a hypervisor-hosted monitoring component as its safety mechanism [13]. KVM itself appears in the consulted material through QEMU's KVM support [20]. None of these sources evidences a certified hypervisor configuration for a production vehicle; the Xen safety initiative is a shared-engineering programme, not a certificate [19]. TODO(author): verify whether any automotive Xen/KVM configuration has a published safety element certificate matching a production baseline.

**Containers (distro fact).** AutoSD's QM partition is an application of Linux kernel isolation primitives (cgroups, SELinux, namespaces, seccomp) plus dedicated systemd and Podman instances, intended to preserve freedom from interference between QM and higher-criticality workloads on one OS [10]. AGL SoDeV likewise uses Linux containers to allow functions such as instrument cluster and infotainment to share a processor [1]. Containers solve isolation and lifecycle packaging; they do not by themselves provide timing-proof resource partitioning, which the existing HPC records leave open ([Chapter 28, §28.3](../book/part5_ch28_sdv.md)).

**OTA and image update (upstream facts).**

- **OSTree / libostree** uses a git-like content-addressed store for bootable filesystem trees and manages bootloader configuration; features include transactional upgrades with rollback, incremental HTTP replication with GPG signatures and pinned TLS, and multiple bootable roots; the code licence is LGPLv2+ [21]. AGL's older security blueprint notes that `aktualizr` uses libostree with binary diffs, storing current and previous firmware versions to permit rollback, with version hashes signed in Uptane metadata [8].
- **RAUC** is an open-source update client LGPL-2.1-licensed, using X.509-signed bundles, fail-safe full-system updates on redundant A/B systems, optional per-recipient encryption, HTTP(S) streaming and a D-Bus API; it integrates with Yocto, Buildroot and PTXdist [22].
- **Uptane** is a Linux Foundation Joint Development Foundation project describing a secure software-update framework for automobiles designed to resist compromise at different levels of the supplier/service/network/vehicle stack rather than degrading all at once [23].
- **aktualizr** is an MPL-2.0 C++ Uptane client that authenticates to an update server over TLS, reports installed hardware/software configuration, checks, downloads and installs updates, generates installation reports, and can use OSTree for host OS management [24]. The AGL documentation's `agl-sota` feature wires `meta-updater`, Uptane and `aktualizr` together [8].

These tools address update integrity, atomicity and rollback; they do **not** produce the fleet-campaign evidence (eligibility, safe-state activation, cross-ECU consistency, type-approval traceability) that UNECE R156 and the SDV record require ([Chapter 28, §28.5](../book/part5_ch28_sdv.md), [26]). TODO(author): establish whether any of these update stacks is deployed in series production with R156-compliant campaign evidence.

## 9. Role versus Adaptive AUTOSAR and OpenBSW / S-CORE

A layered reading, consistent with the domain map ([DOMAIN_MAP](../DOMAIN_MAP.md)) and the SDV chapter ([Chapter 28, §28.2](../book/part5_ch28_sdv.md)):

| Layer | Open / standardised candidate | What the primary sources support |
|---|---|---|
| MCU / Classic rung | Eclipse OpenBSW | An Apache-2.0, code-first microcontroller stack; AUTOSAR BSW/RTE explicitly out of scope in its project scope statement (see [NG1](./NG1_openbsw.md)) |
| HPC OS layer | AGL UCB, AutoSD, PREEMPT_RT kernel | Yocto-built AGL distribution [3]; OSBuild/RPM-based AutoSD with container QM partition [9][10]; upstream PREEMPT_RT [15] |
| Safety-oriented middleware above an OS | Eclipse S-CORE 1.0 | Safety-certifiable, modular middleware for HPCs, Apache-2.0, services between OS and applications; adopters own final compliance [27][28] |
| Service-oriented standard middleware | Adaptive AUTOSAR | POSIX PSE51 interface to a platform-chosen OS, service-oriented communication; documented in the existing book rather than duplicated here ([Chapter 8](../book/part2_ch8_autosar_middleware.md), [Chapter 28](../book/part5_ch28_sdv.md)) |
| Update / lifecycle | OSTree, RAUC, Uptane, aktualizr | See §8 |

The important negative result is that **no consulted primary source demonstrates a production open stack assembled from all of these layers with a safety case and type-approval evidence**. AGL SoDeV is a reference platform [1][2]; AutoSD is a public preview with customer-only safety documents [9][10]; S-CORE 1.0 makes adopters responsible for their final system [27][28]; the Tier-2 Linux safety product is a vendor claim with a prototyping-only free package [13]. Any target-architecture synthesis must therefore be labelled as a hypothesis with explicit evidence gaps, not as an available product. The synthesis itself is out of scope here; see the reading path in [NG0](./NG0_scope_method.md).

## 10. Open gaps and TODO(author)

1. TODO(author): produce a per-component SPDX/licence audit for an AGL UCB image; the published position is a mixture of Apache-2.0 project code, MIT layers and other per-file licences [7].
2. TODO(author): complete the AGL UCB release history between Happy Halibut 8.0 and Ultimate Unagi from the project's Confluence release notes, given the legacy-wiki retirement [3][12].
3. TODO(author): verify current AGL SoDeV SoC support and whether any series-production programme deploys it [2].
4. TODO(author): verify the corbos Linux assessment report, exact ASIL/SIL scope, version, assessment-body statement and safety manual; no independent copy was reviewed [13].
5. TODO(author): verify UNECE R155/R156 paragraph numbers, amendment series and dates from official regulation text; direct HTTP retrieval returned 403 on 2026-12-20 [25][26].
6. TODO(author): obtain measured latency/WCET evidence for a production-representative SoC with PREEMPT_RT; no target-specific numbers are published in the consulted sources [11][15][16].
7. TODO(author): confirm the status and phase results of SIL2LinuxMP and whether ELISA has produced an accepted certification method for Linux; the consulted pages describe aims and approach, not an accepted certificate [17][18].
8. TODO(author): verify whether any public safety manual, certificate or FFI evidence exists for the AutoSD QM partition outside customer-only documentation [10].
9. TODO(author): verify whether any Xen/KVM configuration used in automotive has a published safety-element certificate matching a production baseline [19][20].
10. TODO(author): establish whether OSTree/RAUC/Uptane/aktualizr deployments exist in series production with R156-compliant campaign evidence [8][21]–[24][26].
11. TODO(author): if quantitative adoption or market-share statements are needed for synthesis, source them from primary programme data; none are asserted here.
12. TODO(author): re-check AGL release-note links and the Confluence migration after 2026-12-31 [12].

## Sources (accessed 2026-12-20)

1. https://automotivelinux.org/announcements/sodev — AGL SoDeV launch, 2025-12-05: components (UCB, containers, VirtIO, Xen, Yocto, Zephyr, ELISA), leadership roles, planned early-2026 availability.
2. https://automotivelinux.org/announcements/automotive-grade-linux-releases-open-source-sodev-reference-platform-for-software-defined-vehicles-and-welcomes-five-new-members — 2026-05-14: initial SoDeV availability via Ultimate Unagi, Yocto Scarthgap 5.0.16, two-year support statement, new members, FAQ.
3. https://automotivelinux.org/software/unified-code-base — UCB purpose (70–80% starting point), feature list including CAN signalling APIs, early release history with dates, hardware/QEMU support.
4. https://www.automotivelinux.org/blog/automotive-grade-linux-announces-vibrant-vimba-v22-0-0/ — Vibrant Vimba v22.0.0, 2026-10-20: Yocto Wrynose 6.0.2, Flutter/Qt versions, Xen layer, SPDX SBOMs, known issues.
5. https://www.automotivelinux.org/about/governance/ — Linux Foundation project; Advisory Board, Steering Committee, System Architecture Team, Expert Groups.
6. https://www.automotivelinux.org/about/members/ — published membership tiers; member logos/names not reproduced in prose.
7. https://docs.automotivelinux.org/en/master/07_How_To_Contribute/08_AI-coding-assistants — AGL licensing: Apache-2.0 project code, MIT Yocto recipes/layers; DCO/Signed-off-by rule.
8. https://docs.automotivelinux.org/en/octopus/03_Architecture_Guides/02_Security_Blueprint/09_Update_%28Over_The_Air%29 — AGL OTA blueprint: meta-updater, Uptane, aktualizr, libostree binary diffs, signed hashes, rollback, `agl-sota`.
9. https://sigs.centos.org/automotive/autosd-9 — AutoSD landing page: upstream/downstream relationship, CentOS Stream base, OSBuild/RPM, OSTree A/B updates, containers/BlueChi, safety disclaimer; AutoSD 10 noted as current line.
10. https://sigs.centos.org/automotive/autosd-9/features-and-concepts/con_mixed-criticality/ — QM partition at `/usr/lib/qm`, dedicated systemd/Podman/cgroups/SELinux/seccomp, FFI intent, customer-only safety documents.
11. https://sigs.centos.org/automotive/autosd-9/about/con_real-time-linux-kernel/ — PREEMPT_RT feature set in the automotive kernel, RT scheduler/static priorities, mlock, POSIX clocks.
12. https://automotivelinux.org/news/announcements — AGL announcements index: legacy-wiki retirement notice (2026-12-31) and Confluence migration (indexed snippet, not directly fetched).
13. https://www.elektrobit.com/products/ecu/eb-corbos/linux-for-safety-applications/ — Tier-2 vendor claim: ASIL B/SIL 2 target with an external technical-assessment feasibility report, hypervisor-based monitoring, QEMU emulation, prototyping-only free package.
14. https://www.yoctoproject.org/about/project-overview/ — Yocto Project overview: Linux Foundation umbrella, governance, standardisation/reuse goals.
15. https://realtime-linux.org/ — official Real-Time Linux project: upstream config, 6.12 mainline inclusion, recommendation to apply latest patch, "not fast Linux" caveat.
16. https://en.wikipedia.org/wiki/PREEMPT_RT — secondary cross-check: 2024-09-20 full merge, 6.12 first release, architecture list.
17. https://linuxfoundation.org/press/press-release/the-linux-foundation-launches-elisa-project-enabling-linux-in-safety-critical-systems — ELISA launch, 2019-02-21: no clear method for certifying Linux, build on SIL2LinuxMP/RTL, goals and historical AGL collaboration statement.
18. https://www.osadl.org/SIL2LinuxMP.sil2-linux-project.0.html — SIL2LinuxMP rationale and certification routes: compliant development unusable for Linux kernel, proven-in-use limits, compliant non-compliant development, base-component scope.
19. https://xenproject.org/ — type-1 hypervisor, Linux Foundation project, embedded/automotive project, 2026 safety initiative, Xen 4.22 release and security support statement.
20. https://www.qemu.org/ — generic emulator/virtualizer; full-system/user-mode emulation; KVM and Xen VM support; 11.2.0 release dated 2026-12-16.
21. https://github.com/ostreedev/ostree — libostree git-like bootable trees, transactional upgrades/rollback, GPG-signed incremental replication, LGPLv2+, aktualizr/Uptane note.
22. https://rauc.io/ — RAUC A/B fail-safe updates, X.509 bundles, encryption, HTTP(S) streaming, D-Bus API, LGPL-2.1, build-system integration.
23. https://uptane.github.io/ — Uptane secure software-update framework for automobiles, layered compromise resistance, JDF/Linux Foundation project status.
24. https://github.com/uptane/aktualizr — C++ Uptane client, TLS, configuration reporting, OSTree support, MPL-2.0.
25. https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security — official UN R155 landing page; scope/type-approval statements taken from UNECE-hosted documents surfaced by search; direct fetch returned 403 on 2026-12-20.
26. https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update — official UN R156 landing page; SUMS/CSMS relationship from UNECE-hosted documents; direct fetch returned 403 on 2026-12-20.
27. https://newsroom.eclipse.org/news/announcements/automotive-industry-delivers-landmark-open-source-software-platform-eclipse-s — Eclipse S-CORE 1.0, 2026-12-15: safety-certifiable HPC middleware, ISO 26262 artefacts, Apache 2.0, adopter responsibility.
28. https://eclipse.dev/score — S-CORE project site: 1.0 shipped, qualifiable, series programmes responsible for final compliance.

## See also

- [NG0 — Scope and method](./NG0_scope_method.md) — evidence rules and reading path for this topic.
- [NG1 — Eclipse OpenBSW](./NG1_openbsw.md) — the microcontroller rung of the open stack.
- [Next-generation research index](./README.md) and [book index](../book/INDEX.md).
- [G2-016 — IVI OS fragmentation](../G2_vehicle_domains.md#g2-016) — why a shared open IVI platform is attractive and why fragmentation persists.
- [DOMAIN_MAP](../DOMAIN_MAP.md) — HPC / zonal ECU rows and the Classic/Adaptive/non-AUTOSAR usage matrix.
- [Chapter 3 — Vehicle domains](../book/part1_ch3_vehicle_domains.md), [Chapter 12 — HIL and certification](../book/part2_ch12_hil_vehicle_certification.md), [Chapter 24 — Open-source tools](../book/part4_ch24_opensource_tools.md), [Chapter 28 — SDV](../book/part5_ch28_sdv.md).
- [W1-010](../W1_requirements_system.md#w1-010) — timing-analysis gap that PREEMPT_RT does not by itself close; [W4-025](../W4_toolchain_standards.md#w4-025) — open-platform maturity limitations.

---
*End of NG4. No certification, production-readiness or adoption claim is made beyond what the cited primary source states.*
