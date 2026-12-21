---
id: NG3_autosar_cp_ap
title: "NG3 — AUTOSAR Classic and Adaptive Platforms: Current State for Open Stacks"
type: report
summary: "Current AUTOSAR CP/AP releases, CAPI, Rust bindings, safety and open-implementation gaps as a standards base for an open automotive stack."
layer: adaptive-platform
tags: [open-platform, next-gen/autosar, autosar/classic, autosar/adaptive, safety/iso26262, architecture/sdv]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-20"
---
# NG3 — AUTOSAR Classic and Adaptive Platforms: Current State for Open Stacks

## 1. Purpose

This report records the **current, primary-source state of AUTOSAR Classic Platform (CP) and Adaptive Platform (AP)** as a possible standards base for a next-generation open automotive software stack. It follows the [NG0 evidence rules](./NG0_scope_method.md): primary sources first; specifications summarised, never reproduced; facts separated from association claims; OEM/Tier-1/Tier-2 role language in prose; `TODO(author)` where a claim cannot be closed.

It is deliberately additive. The problem-side evidence is already in [W2 — AUTOSAR and Middleware](../W2_autosar_middleware.md#w2-003), [Chapter 8](../book/part2_ch8_autosar_middleware.md) (including its 2026-12-14 CAPI/R26-11 update), [Chapter 7](../book/part2_ch7_software_design.md) and [Chapter 28](../book/part5_ch28_sdv.md). Nothing here re-argues those findings; this document asks what the standards bodies actually publish today, and what an open-stack programme could inherit from them.

## 2. CP and AP roles in 2026

**CP** remains the hard-real-time, microcontroller-oriented platform. AUTOSAR describes three layers — application, Runtime Environment (RTE) and Basic Software (BSW), with BSW split into Services, ECU Abstraction, Microcontroller Abstraction and Complex Drivers — and the Virtual Functional Bus (VFB) that decouples applications from infrastructure. The standard also defines a methodology and `.arxml` templates that drive RTE and BSW generation [11]. Its current release is R26-11 [11]. The book's records qualify this with fixed-priority OSEK-lineage OS behaviour, manual multicore distribution, per-ECU RTE generation and ARXML fragility ([W2-006](../W2_autosar_middleware.md#w2-006), [W2-012](../W2_autosar_middleware.md#w2-012), [W2-013](../W2_autosar_middleware.md#w2-013), [W2-015](../W2_autosar_middleware.md#w2-015)).

**AP** specifies a runtime environment for applications on microprocessor systems, called the AUTOSAR Runtime for Adaptive Applications (ARA). It is service-oriented: applications discover and use platform services at runtime, functional clusters sit logically between OS and application without forming strict layers, and signal-to-service translation is provided to connect CP subsystems. It supports redundant backup and fail-operational designs, and since R24-11 an Automotive API for external/cloud systems [10]. Its current release is also R26-11 [10]. The platform abstraction is the **Machine** — physical, fully or para-virtualised, an OS-level container, or another virtualised environment; one AP instance runs per Machine, and multiple Machines may share hardware or several chips may form one Machine [9].

The two platforms are **complementary, not substitutive**. CP supplies most in-vehicle signals and control values; AP adds dynamic service composition for HPC, zonal and ADAS use. The long-term equilibrium is unsettled and hybrid remains current practice ([Chapter 28](../book/part5_ch28_sdv.md); [W2-002](../W2_autosar_middleware.md#w2-002), [W2-016](../W2_autosar_middleware.md#w2-016)).

## 3. Release timeline and stabilization evidence

| Release | Primary-source date / status | Evidence relevant to an open stack |
|---|---|---|
| R23-11 | 2023-11-23 (document change history) | Initial release of the Rust explanation document [8] |
| R24-11 | 2024-11-27 | Declared a **stabilization release**: stable and consistent APIs for production-grade applications, a more predictable environment, better cross-release/vendor compatibility, and predictability for partners; priority on bug fixes with necessary incompatible changes [6] |
| R25-11 | 2025-11-27 | "Remaining issues from the R24-11 stabilization have been solved"; minimum C++ raised to **C++17**; Safe Hardware Acceleration, Suspend-to-RAM, Hardware Test Manager, Remote Persistency, Crypto Rework [5] |
| R26-11 | Published **01.12.2026**; minor release; in Evolution; supersedes R25-11 | New cross-platform concept: Encryption Support in SecOC (AEAD option alongside authentication-only) [1][7] |

Two qualifications matter. First, the C++17 change was made to align with MISRA C++:2023 and because an OS supplier deprecated C++14; AUTOSAR states it is **evaluating** a further move to C++20, not that it has made one [5][7]. Second, stabilization is a specification-intent label, not evidence that vendor implementations converged, and documented technical deficiencies remain in R26-11 (§8).

Foundation is the third standard: its stated purpose is to enforce interoperability between AP and CP, and between AUTOSAR and non-AUTOSAR platforms, through artefacts common to both; since R19-11 all platforms ship as one AUTOSAR release with one schema version [12][13]. `TODO(author)`: confirm what, if anything, R26-11 changes for CP beyond cross-platform SecOC encryption, from the CP release overview rather than the news item alone.

## 4. CAPI in detail

**What it is.** CAPI (Common Adaptive Platform Implementation) is an AUTOSAR code-first initiative: where the AP standard specifies the "what", CAPI aims to provide the "how" as source code. AUTOSAR describes it as a collaborative, pre-competitive foundation for software-defined vehicles and explicitly says it is **not a replacement for the AP standard** but an evolution from blueprint to pre-fabricated foundation [2].

**Version base and clusters.** CAPI 1.0 source code follows **AP R20-11**, with forward-looking compatibility with **some R23-11 interfaces**. It implements **all 15 core functional clusters**, including Communication, Execution Management, Logging and Diagnostics, and ships code generators as source code plus an easy-to-set-up demo. AUTOSAR describes quarterly releases of automotive-grade code [2][3]. The baseline is therefore a common starting point, **not** R25-11/R26-11 parity [3].

**Licensing and governance.** The release page states that files are provided for **information only**, are protected by copyright and intellectual-property rights, and that commercial exploitation requires a licence; it points to a LICENSE file and to AUTOSAR partnership for commercial use. Contribution is limited to members with the right partnership level (Development Partner, Premium Partner, Premium Partner Plus or Attendee). The code is distributed via the AUTOSAR GitHub organisation [3][4]. "Certification-ready" and "designed for ISO 26262 / ISO/SAE 21434" are **AUTOSAR claims** on the project page, not a certificate or assessment report [2]. `TODO(author)`: inspect the CAPI LICENSE file and any third-party assessment in the repository before treating CAPI as reusable open-source code in a product baseline.

## 5. Rust in AP: precise specification status

The relevant document is `AUTOSAR_AP_EXP_ARARustApplications`, an **explanatory** specification. Its own change history records **initial release at R23-11 (2023-11-23)**, with **no content changes in R24-11 or R25-11** [8]; the R26-11 release overview likewise records "No content changes" [7]. Rust therefore did not first appear at R25-11; that release merely carried the unchanged document in the book's snapshot ([Chapter 8](../book/part2_ch8_autosar_middleware.md)).

The document's binding details are specific [8]:

- Bindings are **manually implemented**, not generated, to obtain community-reviewed bindings and avoid inconsistent automated type conversion between languages; the document says this may change if generators become production ready.
- There is **no common binary interoperability between Rust and C++ objects**; an ABI is required.
- The chosen ABI uses the C-compatible subset of Rust and C++. The interface is defined on the Rust side and **`cbindgen` generates C(++) headers** for the C++ adapter. No C code is written for this purpose.
- The described example toolchain includes an `aragen-rs` generator for communication wrappers and C++ shared libraries built with CMake; this is an explanatory implementation, not a normative ARA language binding or a published open SDK.

`TODO(author)`: verify whether any open project implements this EXP toolchain and whether the stated binary-interop limitation still holds for current toolchains.

## 6. Safety, ASIL and mixed-criticality position

The AUTOSAR safety framing is more precise than the usual "AP is ASIL-B" shorthand. The AP Safety Overview states that the **goal** of the AP architecture is to enable and support **systems up to ASIL D**, including mixed criticality from QM to ASIL D within one Machine [14]. In the same document, AUTOSAR says it provides only an architecture definition, functional-block descriptions and a proof-of-concept implementation, so it is **not possible to assign ASIL ratings to individual architectural items**, and whether the AP architecture itself can be considered an SEooC under ISO 26262 part 10 is **unresolved and not verified**. The Foundation safety requirements similarly state that an ASIL rating cannot be added to requirements in that scope [15]. This is a specification-level goal with unassigned ratings — not an AP product certificate.

The book's records report a practical ceiling: Adaptive historically targets ASIL-B with D as a target, while ASIL-D functions stay on Classic, and freedom from interference under dynamic allocation, multi-process scheduling and shared SoCs remains an open problem ([W2-004](../W2_autosar_middleware.md#w2-004), [W2-018](../W2_autosar_middleware.md#w2-018), [W2-014](../W2_autosar_middleware.md#w2-014)). Read together: the architecture aims at ASIL-D systems, but the safety case for a given deployment is project-owned and unproven by the standard.

Mechanisms the specification does provide include MISRA-oriented coding constraints, E2E supervision, memory/data protection, checksums and Platform Health Management; PSE51 is the recommended POSIX profile for safety-relevant real-time embedded systems, exposing threads, priority scheduling and synchronisation while omitting heavier memory management [9][10]. For interference, multi-process address-space separation is required, and Execution Management can assign processes to ResourceGroups with CPU-time or memory limits; standard scheduling policies are SCHED_FIFO and SCHED_RR, while SCHED_DEADLINE is allowed but explicitly non-portable across implementations [9]. `TODO(author)`: confirm whether a Safety Overview revision newer than R18-10 changes the ASIL-D goal or SEooC status.

## 7. UCM, OTA and software clusters

AP treats the **SoftwareCluster** as the atomic updateable/extendable unit, coupled to the UCM Software Package; it can carry its own diagnostic address and server [9]. **UCM** handles update, install, remove and record-keeping of software, described as similar to a Linux package manager but with safe and secure update behaviour; transfer and processing phases can be separated, and data transfer uses `ara::com` [9]. **V-UCM** is the standard UCM client that coordinates and distributes update campaigns across several UCMs in a vehicle, by OTA or from a diagnostic tester, interacting with the backend, vehicle state manager and driver, and providing recovery on failure [9][10].

What is **not** supplied by the standard is the vehicle-side safe state, cross-ECU rollback consistency and bootloader upgradability: these remain OEM/project engineering, with the bootloader outside AUTOSAR scope ([W2-010](../W2_autosar_middleware.md#w2-010); [Chapter 8](../book/part2_ch8_autosar_middleware.md)). Container lifecycle beyond updates is likewise not a standardised AUTOSAR profile ([W2-030](../W2_autosar_middleware.md#w2-030); [Chapter 28](../book/part5_ch28_sdv.md)). `TODO(author)`: verify whether any open implementation offers UCM/V-UCM with safe-state activation and cross-ECU rollback, rather than package transfer alone.

## 8. AP known limitations and open problems

The release overviews themselves carry a "Remarks to Known Technical Deficiencies" section. The pattern is persistent rather than one-off:

- **R24-11** listed Network Management (UdpNM only, no node detection, cannot be master coordinator, no coordinated shutdown via CBV, no passive mode/startup, no user-data service), Persistency (write-only configuration still allows reads), PHM, Core, Time Sync, Diagnostics and IDS Manager [6].
- **R25-11** listed Remote Persistency (service interface still preliminary, no file access), Diagnostics, a misleading Persistency/APMC correspondence table, and Firewall (no runtime rule (de-)activation, no OEM-defined SEVs) [5].
- **R26-11** still lists UdpNM-only Network Management, no node detection and no NM-coordinator role, no CAN NM / partial networking, no PNC gateway, preliminary Remote Persistency service interface without file access, Diagnostics, and several Core items where memory-allocation behaviour of `ara::core::Map`, `Vector` and `String` is merely "implementation-defined" [7].

These are **specification-level** deficiencies; an implementation may fill some of them, but no independent verification of that is asserted here. Alongside them sit the book's open problems: upgrade effort between AP baselines, vendor divergence and platform extensions despite source portability goals ([W2-003](../W2_autosar_middleware.md#w2-003), [W2-017](../W2_autosar_middleware.md#w2-017), [W2-020](../W2_autosar_middleware.md#w2-020)); no standardised end-to-end timing verification across a Classic/Adaptive gateway ([W2-002](../W2_autosar_middleware.md#w2-002)); and unstandardised I/O hardware abstraction below the RTE ([W2-029](../W2_autosar_middleware.md#w2-029)).

## 9. Interface between the standards and open-source implementations

The three candidate "open" paths have materially different relationships to AUTOSAR; conflating them would be an overclaim.

- **CAPI** is the only path where AUTOSAR itself publishes AP source code, but it is R20-11-based and supplied under copyright/IP terms requiring a commercial licence for exploitation [3][4]. It is an AUTOSAR-provided baseline, **not** an open-source-licensed R26-11 stack.
- **OpenBSW** is Apache-2.0, code-first C++ microcontroller BSW with lifecycle, communication and diagnostics primitives such as UDS over DoIP. Its own scope statement puts **AUTOSAR BSW components and the RTE explicitly out of scope** because of AUTOSAR licensing terms; it is AUTOSAR-*adjacent*, not an open implementation of CP BSW, and has no safety certificate [NG1](./NG1_openbsw.md).
- **S-CORE** is Apache-2.0 and shipped v1.0.0 in December 2026 with modules covering communication/IPC, persistency, orchestration, lifecycle, diagnostics (SOVD gateway and UDS-over-DoIP adapter), crypto, time and logging; it uses modern C++/Rust idioms including a Rust async runtime. Those modules are **conceptually adjacent** to several AP functional clusters, but S-CORE does not claim to implement ARA or AP R25-11/R26-11 conformance, and v1.0 explicitly states no safety argumentation or performed safety assessment, with known quality deviations [NG2](./NG2_score.md).

In short: the standards provide concepts, interfaces, schemas and an R20-11 code baseline; the open projects provide adjacent implementations under open licences; none currently supplies a conformant, certified CP or AP platform. `TODO(author)`: recheck NG1/NG2 and CAPI after their next releases, and confirm no open project claims full AP ARA conformance.

## 10. What an open next-gen stack can and cannot inherit

**Can inherit as specification-level assets:** CP layering, VFB and RTE contract ideas, methodology and `.arxml` templates; AP ARA cluster interfaces, the Machine/SoftwareCluster model, UCM/V-UCM semantics, the PSE51 profile, E2E/memory/protection and security mechanisms; Foundation schema/interoperability artefacts; the CAPI R20-11 baseline subject to licence review; and the Rust EXP binding approach as a design reference.

**Cannot inherit as turnkey assets:** production ARXML authoring, MCAL and configured BSW/RTE generators; calibrated deterministic allocators or an AP ASIL rating; qualified compilers, hypervisors and safety/cybersecurity evidence or safety manuals; a standardised container profile; bootloader, safe-state activation and cross-ECU rollback; field-proven SOME/IP/DDS timing behaviour; and cross-vendor conformance enforcement. These remain OEM, Tier-1 or Tier-2 supplied and project-owned ([W2-005](../W2_autosar_middleware.md#w2-005), [W2-009](../W2_autosar_middleware.md#w2-009), [W2-010](../W2_autosar_middleware.md#w2-010), [W2-020](../W2_autosar_middleware.md#w2-020); [Chapter 27](../book/part4_ch27_limitations_existing_solutions.md)).

Open decisions for the synthesis documents: `TODO(author)` decide which CP template/ARXML subset and which AP ARA clusters an open stack will actually implement; `TODO(author)` complete an IP/licence review of AUTOSAR documents and CAPI before any redistribution; `TODO(author)` define how safety evidence will be produced where the standard assigns no ASIL ratings.

---

## Sources (accessed 2026-12-20)

1. https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available — release news, published 01.12.2026.
2. https://www.autosar.org/capi — CAPI overview: code-first rationale, 15 clusters, quarterly releases, claims.
3. https://www.autosar.org/capi/capi-release — CAPI 1.0: R20-11 base, some R23-11 interfaces, information-only licence and contribution rules.
4. https://github.com/AUTOSAR/capi/releases/tag/v1.0.0 — CAPI 1.0 code release referenced by AUTOSAR.
5. https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf — stabilization closure, C++17, Safe Hardware Acceleration, S2R, HTM, Remote Persistency, known deficiencies.
6. https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf — R24-11 stabilization goals and known limitations.
7. https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf — R26-11 minor release, SecOC encryption, still-open deficiencies, Rust "no content changes".
8. https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_ARARustApplications.pdf — Rust binding methodology, manual bindings, cbindgen ABI, no binary interop, change history.
9. https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf — Machine, SoftwareCluster, UCM/V-UCM, PSE51, scheduling, ResourceGroups.
10. https://www.autosar.org/standards/adaptive-platform — ARA, functional clusters, Signal-to-Service Translation, security and diagnostic mechanisms.
11. https://www.autosar.org/standards/classic-platform — CP layers, VFB, methodology/templates, current release.
12. https://www.autosar.org/standards/foundation — Foundation interoperability role.
13. https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_TR_ReleaseOverview.pdf — Foundation purpose, release numbering and schema versioning.
14. https://www.autosar.org/fileadmin/standards/R18-10_R4.4.0_R1.5.0/AP/AUTOSAR_EXP_SafetyOverview.pdf — ASIL-D architectural goal, no ASIL ratings on items, unresolved SEooC status.
15. https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf — safety requirements scope and ASIL-rating limitation.

## See also

- [NG0 — Scope and method](./NG0_scope_method.md) | [NG1 — Eclipse OpenBSW](./NG1_openbsw.md) | [NG2 — Eclipse S-CORE](./NG2_score.md)
- [W2 — AUTOSAR and Middleware](../W2_autosar_middleware.md#w2-003) | [Chapter 8 — AUTOSAR and Middleware Engineering](../book/part2_ch8_autosar_middleware.md)
- [Chapter 7 — Software Design and Development](../book/part2_ch7_software_design.md) | [Chapter 28 — Software-Defined Vehicles](../book/part5_ch28_sdv.md)
- [Book index](../book/INDEX.md)

---
*End of NG3.*
