# OS and Hypervisor Landscape for Automotive ECUs

**Scope:** operating-system families, real-time kernels, rich OS platforms and hypervisors used on automotive ECUs, domain controllers and central computers.  
**Companion page:** [Hypervisors and Mixed-Criticality Integration](hypervisor-and-mixed-criticality.md) covers virtualization mechanics, isolation and freedom from interference in depth.

Every automotive ECU, domain controller and central computer boots an operating system (OS), a hypervisor, or a hypervisor that hosts several guest OSes. The OS choice is an architectural decision: it fixes the timing model, the isolation mechanisms available for mixed-criticality software, the driver and middleware ecosystem, the update and security surface, and the evidence a functional-safety case can draw on. This page maps the families and where each is used. **Normative** standard behaviour, **Vendor claim** product statements and **Assumption** engineering estimates are labelled separately.

## 1. Where the OS Sits in the Platform Stack

A typical platform stack has applications or software components at the top, middleware (AUTOSAR Runtime Environment or `ara` APIs, SOME/IP, DDS), an OS that owns scheduling and hardware access, optionally a hypervisor underneath one or more guest OSes, and the SoC or MCU at the bottom. On classic MCU ECUs the OS is part of the AUTOSAR basic software; on high-performance computers (HPC) a Type 1 hypervisor often sits directly on the SoC and hosts a safety RTOS alongside Linux or Android guests (see the companion page).

```mermaid
flowchart LR
    MCU["Hard real-time MCU ECU<br/>powertrain, chassis, body"] --> AUTOSAROS["AUTOSAR OS (Classic Platform)<br/>OS-Applications, timing and memory protection"]
    RT["Safety island or real-time partition<br/>gateway, zonal controller, cluster"] --> RTOS["Certified RTOS<br/>QNX OS for Safety, SAFERTOS, INTEGRITY"]
    HPC["Cockpit or central compute HPC"] --> HYP["Type 1 hypervisor<br/>QNX, COQOS, Xen, ACRN, Multivisor"]
    HYP --> SAFEVM["Safety VM<br/>QNX OS for Safety or AUTOSAR OS"]
    HYP --> LINUXVM["Linux VM<br/>AGL or AUTOSAR Adaptive on POSIX"]
    HYP --> AAOSVM["Android Automotive OS VM<br/>IVI and cockpit apps"]
```

*Figure 1 - Where each OS family typically appears. The allocation is a common industry pattern (engineering characterisation), not a normative requirement.*

## 2. The Landscape at a Glance

| Family | Representative examples | Typical target | Key properties | Typical automotive use | Public certification posture |
|---|---|---|---|---|---|
| OSEK/VDX and AUTOSAR OS | AUTOSAR OS (Classic Platform) and vendor implementations | MCU, single- or multi-core | Priority-based tasks, alarms, schedule tables, OS-Applications, memory/timing/service protection, scalability classes SC1-SC4 ([AUTOSAR SWS OS](https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_OS.pdf)) | Hard real-time ECUs: powertrain, chassis, safety functions, body | The specification defines mechanisms, not a certificate. Vendor OS implementations are assessed as safety elements out of context (SEooC); item-level evidence remains with the integrator. |
| POSIX OS under AUTOSAR Adaptive | Linux, QNX, other POSIX OSes | High-performance SoC cores | POSIX PSE51 OS interface required by the Adaptive Platform ([AUTOSAR AP OS Interface](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_OperatingSystemInterface.pdf)) | Central compute, ADAS, OTA, diagnostics, service-oriented functions | Depends on the OS, the Adaptive Platform implementation and the application integration. No generic certificate. |
| Commercial RTOS | QNX Neutrino / QNX OS for Safety, Green Hills INTEGRITY | SoC or MCU | Microkernel or separation kernel, MMU/MPU protection, deterministic scheduling | IVI, cluster, ADAS, gateways, hypervisor host, safety controllers | **Vendor claim:** QNX OS for Safety 2.2 is pre-certified by TUV Rheinland to ISO 26262 ASIL D, IEC 61508 SIL 3 and IEC 62304 Class C ([QNX automotive brief](https://qnx.software/content/dam/qnx-xwalk/pdf/industry-briefs/qnx-automotive-solutions-short.pdf)); INTEGRITY is claimed ISO 26262 ASIL D and Common Criteria EAL 6+ ([Green Hills](https://www.ghs.com/products/rtos/integrity_virtualization.html)) |
| Open-source MCU RTOS | FreeRTOS; SAFERTOS (based on the FreeRTOS functional model) | MCU | Small priority scheduler, low footprint | Body, comfort, zonal I/O nodes, sensors, motor control | Upstream FreeRTOS is not pre-certified. **Vendor claim:** SAFERTOS is pre-certified to ISO 26262 ASIL D and IEC 61508 SIL 3 by TUV SUD ([FreeRTOS partner page](https://freertos.org/Partners/Software/SafeRTOS); [Renesas](https://www.renesas.com/en/products/microcontrollers-microprocessors/ra-cortex-m-mcus/ra-partners/safertos-wittenstein-high-integrity-systems)) |
| Linux | Automotive Grade Linux (AGL), ELISA-based platforms, vendor Linux distributions | SoC application cores | Monolithic kernel, large driver and network stack, containers | IVI, telematics, non-safety HPC VMs, SDV services, tooling | Linux is not automatically ISO 26262 certified. ELISA is a Linux Foundation project creating shared tools and processes to help build and certify Linux-based safety systems ([ELISA launch](https://linuxfoundation.org/en/press-release/the-linux-foundation-launches-elisa-project-enabling-linux-in-safety-critical-systems)). Typical automotive safety designs isolate Linux in a VM or partition. |
| Android Automotive OS (AAOS) | AAOS, AAOS SDV, "Cars with Google built-in" | SoC application cores | Full-stack Android platform, app sandbox, Vehicle HAL; AAOS SDV runs in isolated VirtIO virtual machines | IVI, unified digital cockpit, SDV services | AAOS is a rich, general-purpose OS platform, not positioned by Google as an ASIL D real-time OS. Safety-relevant display paths use separate safety elements such as the SDV safety monitor and DriverUI ([Android Automotive](https://source.android.com/docs/automotive)). |
| Hypervisors | QNX Hypervisor, OpenSynergy COQOS, Xen, ACRN, INTEGRITY Multivisor | SoC; some MCU-class parts with MPU isolation | Virtual machines, memory isolation, vCPU scheduling, device mediation, inter-partition communication | Consolidating safety and non-safety OSes on one SoC: cockpit, central compute, gateways | Product-specific. Safety-certified hypervisor variants exist; details and sources are on the [companion page](hypervisor-and-mixed-criticality.md). |

### 2.1 Typical Allocation by ECU Class

| ECU / compute class | Examples | Typical OS / platform | Why this choice |
|---|---|---|---|
| Deeply embedded safety MCU | Braking, steering, airbag, powertrain | AUTOSAR OS (Classic Platform), certified RTOS, or a bare-metal safety loop | Hard real-time deadlines, small footprint, memory and timing protection for mixed-ASIL software components. |
| Body and comfort MCU | BCM, door, seat, HVAC | AUTOSAR OS, or FreeRTOS / SAFERTOS where no AUTOSAR stack is required | Cost and low-power constraints; AUTOSAR where the OEM toolchain requires it, open-source RTOS where it does not. |
| Zonal controller and gateway | Zonal I/O node, central gateway | AUTOSAR Classic, sometimes with a hypervisor on MCU-class silicon; RTOS plus Linux VM on SoC gateways | Combines CAN/LIN/FlexRay I/O with Ethernet, routing and security services. |
| Cockpit domain controller | Cluster and IVI on one SoC | Type 1 hypervisor hosting a safety RTOS VM and a Linux or Android Automotive VM | Keeps the safety-certified cluster path independent of the rich IVI software ([Green Hills AGL release](https://www.ghs.com/news/2018061918_automotive_grade_linux.html)). |
| Central compute / ADAS HPC | Central computer, ADAS SoC | Hypervisor plus AUTOSAR Adaptive on a POSIX OS, plus a safety island or safety VM | High throughput, service-oriented middleware, mixed criticality (see [Hypervisors and Mixed-Criticality Integration](hypervisor-and-mixed-criticality.md)). |
| Telematics and OTA | T-Box, connectivity unit | Linux or Android Automotive, sometimes QNX | Connectivity stacks, update clients, large application ecosystems; security controls per UNECE R155. |

## 3. OSEK/VDX and AUTOSAR OS

**Normative basis.** The OSEK/VDX operating system is standardised as ISO 17356-3. The AUTOSAR OS specification uses ISO 17356-3 as its basis and is a backwards-compatible superset of the OSEK OS for the AUTOSAR Classic Platform ([AUTOSAR SWS OS](https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_OS.pdf)). In the Classic Platform the architecture separates application software, the Runtime Environment (RTE) and basic software (BSW) running on a microcontroller; the OS is configured as part of the BSW from ARXML descriptions ([AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/)).

**What AUTOSAR OS adds beyond OSEK.** The specification extends the OSEK OS with schedule tables for time-triggered activation, stack monitoring, memory protection, timing protection, service protection, the OS-Application concept (trusted and non-trusted applications) and a protection hook that is invoked when a protection violation is detected ([AUTOSAR SWS OS](https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_OS.pdf); [AUTOSAR SRS OS](https://www.autosar.org/fileadmin/standards/R21-11/CP/AUTOSAR_SRS_OS.pdf)). These features are grouped into scalability classes SC1 to SC4; the protection classes require hardware support such as an MPU or MMU ([AUTOSAR SRS OS](https://www.autosar.org/fileadmin/standards/R21-11/CP/AUTOSAR_SRS_OS.pdf)).

**Why it matters for safety.** OS-Applications are the unit of memory and timing protection: each application can own memory regions and execution-time budgets, and a violation is reported to the protection hook rather than silently corrupting another application. This is one of the mechanisms that lets an ECU host software components of different ASILs, together with the analysis and verification required by ISO 26262-6:2018 Clause 7 (see [Freedom from Interference](hypervisor-and-mixed-criticality.md#4-freedom-from-interference-per-iso-26262-6)).

**Limits (engineering characterisation).** OSEK and AUTOSAR OS target statically configured, deeply embedded ECUs. They do not provide a POSIX process model, a rich application sandbox or the device ecosystem of Linux and Android; those workloads belong on an HPC running Linux, Android Automotive or AUTOSAR Adaptive on a POSIX OS.

## 4. Real-Time Operating Systems: QNX, FreeRTOS, SAFERTOS, INTEGRITY

### 4.1 QNX

QNX is a commercial microkernel real-time OS. QNX OS for Safety and QNX Hypervisor for Safety are the functional-safety variants, and the QNX Hypervisor is built on the same microkernel architecture as QNX OS ([QNX Hypervisor page](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety)). **Vendor claim:** QNX OS for Safety 2.2 is pre-certified by TUV Rheinland to ISO 26262 ASIL D, IEC 61508 SIL 3 and IEC 62304 Class C; QNX describes it as usable as a Safety Element out of Context in items realising safety goals up to ASIL D ([QNX download page](https://www.qnx.com/download/group.html?programid=7807)). QNX products are widely used in infotainment, instrument clusters, ADAS and as the host of mixed-criticality hypervisor systems; the vendor describes the microkernel as proven in hundreds of millions of mission-critical systems ([QNX Hypervisor page](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety)). "Pre-certified" is a statement about the product as a safety element out of context, not a certificate for the vehicle function that integrates it.

### 4.2 FreeRTOS and SAFERTOS

FreeRTOS is an open-source real-time kernel for microcontrollers. Upstream FreeRTOS is not presented as pre-certified for ISO 26262; the FreeRTOS partner page lists SAFERTOS from WITTENSTEIN high integrity systems as a separately developed safety RTOS package based on the FreeRTOS functional model and pre-certified to ISO 26262 ASIL D, with SAFECheckpoints supporting ASIL C and D designs ([FreeRTOS partner page](https://freertos.org/Partners/Software/SafeRTOS); [Renesas partner page](https://www.renesas.com/en/products/microcontrollers-microprocessors/ra-cortex-m-mcus/ra-partners/safertos-wittenstein-high-integrity-systems)). In practice FreeRTOS fits cost-sensitive QM or convenience functions on MCUs, while safety-related functions on the same class of hardware use a safety-certified kernel or an AUTOSAR OS implementation.

### 4.3 Green Hills INTEGRITY

Green Hills INTEGRITY is a commercial separation-kernel RTOS with an optional virtualization service, INTEGRITY Multivisor. **Vendor claim:** INTEGRITY is certified to ISO 26262 ASIL D and Common Criteria EAL 6+ (separation kernel protection profile), and Multivisor lets Linux, Android or other guest OSes run alongside safety-critical partitions on the same multicore SoC ([Green Hills INTEGRITY Multivisor](https://www.ghs.com/products/rtos/integrity_virtualization.html)). Multivisor is covered further on the [companion page](hypervisor-and-mixed-criticality.md).

## 5. Linux and Android Automotive OS

### 5.1 Linux in vehicles

Linux brings a large driver and networking ecosystem, containers and a broad developer base. Automotive Grade Linux (AGL) is a Linux Foundation collaborative project of car manufacturers and suppliers building an open automotive Linux platform; AGL has released the SoDeV reference platform for software-defined vehicles ([Automotive Grade Linux](https://www.automotivelinux.org/)). The Linux Foundation's ELISA project aims to create shared tools and processes that make it easier to build and certify Linux-based safety-critical applications ([ELISA launch press release](https://linuxfoundation.org/en/press-release/the-linux-foundation-launches-elisa-project-enabling-linux-in-safety-critical-systems)). ELISA produces enabling methods and evidence, not a certificate for Linux itself.

In production architecture Linux typically appears in one of two roles:

- **Isolated rich OS**: Linux runs in a VM or memory partition under a Type 1 hypervisor, with the safety claim resting on the hypervisor boundary and the safety VM rather than on Linux (for example, the Xen page describes the AGL SoDeV reference architecture combining Xen, Linux, Zephyr, platform services and vehicle applications) ([Xen embedded and automotive](https://xenproject.org/projects/embedded-and-automotive/)).
- **Safety argument per integration**: Linux (often with real-time patches or a vendor kernel) is used for a safety-related function with a product-specific safety argument and evidence. Whether that argument is accepted depends on the item, the kernel configuration and the integrator's evidence.

### 5.2 Android Automotive OS

Android Automotive OS (AAOS) is a full-stack, open-source, customisable platform from Google that runs directly on in-vehicle hardware and powers in-vehicle infotainment, unified digital cockpits and software-defined vehicles ([Android Automotive](https://source.android.com/docs/automotive)). Google's consumer branding "Cars with Google built-in" refers to vehicles using Android Automotive as the operating system ([Android Automotive OS overview](https://en.wikipedia.org/wiki/Android_Automotive_OS)).

The newer AAOS SDV architecture is built on a lightweight headless Android foundation (SDV Core, similar to Microdroid) and is designed to run as an operating system inside a virtual machine on a VirtIO-capable hypervisor. The platform spans SDV Core, SDV Media and SDV IVI virtual machines, using isolation between VMs and connecting services through SOME/IP, VSIDL service bundles and Vehicle HAL integration ([AAOS SDV system architecture](https://source.android.com/docs/automotive/sdv/sdv-system-architecture)). For a unified digital cockpit, Android IVI is combined with SDV Media, the high availability renderer (HAR), safety monitor and DriverUI for instrument clusters and camera views ([Android Automotive](https://source.android.com/docs/automotive)).

**Safety and security reading.** AAOS gives OEMs a rich application platform with Android's app sandbox, but it is not a substitute for a safety-certified real-time OS. Safety-relevant functions on the same SoC (warning lamps, cluster, camera) need their own safety architecture: a separate safety VM or safety island, a hypervisor that enforces freedom from interference, and clear evidence for any path that crosses from Android into the safety domain. Because AAOS is a connected, app-bearing platform, it is also a major part of the vehicle's cyber-security attack surface addressed by a UNECE R155 cyber security management system (CSMS); see Section 7 below.

## 6. Hypervisors

A hypervisor adds a virtualization layer below one or more guest OSes. On automotive HPCs it is the standard way to place a safety-critical OS (for example QNX OS for Safety) and a rich OS (Linux or Android Automotive) on one SoC while keeping the safety function independent of the rich OS. Public, documented examples include:

| Product / project | Owner | Type | Documented isolation approach | Public safety posture (as stated by the source) |
|---|---|---|---|---|
| QNX Hypervisor 8.0 / QNX Hypervisor for Safety 8.0 | BlackBerry QNX | Type 1, built on the QNX microkernel | Virtual memory, CPUs, interrupt controllers, virtual and para-virtualised devices; SMMU manager service contains DMA devices | **Vendor claim:** QNX Hypervisor for Safety 8.0 pre-certified to ISO 26262 ASIL D, IEC 61508 SIL 3, IEC 62304 Class C ([QNX Hypervisor](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety)) |
| COQOS Hypervisor SDK | OpenSynergy | Type 1 | VIRTIO-based device virtualisation; certifiable as SEooC | **Vendor claim:** certified to ISO 26262:2018 ASIL B by TUV SUD ([OpenSynergy](https://opensynergy.com/coqos-virtual-platform); [Circuit Cellar](https://circuitcellar.com/tech-news/product-news/hypervisor-achieves-compliance-to-new-version-of-iso-26262/)) |
| INTEGRITY Multivisor | Green Hills Software | Virtualization service of the INTEGRITY separation kernel | Static AMP core binding or dynamic SMP scheduling, shared peripherals under access control, health monitoring | **Vendor claim:** INTEGRITY certified to ISO 26262 ASIL D; Multivisor runs Linux, Android, QNX or Windows alongside safety tasks ([Green Hills](https://www.ghs.com/products/rtos/integrity_virtualization.html)) |
| Xen | Xen Project (open source) | Type 1 | Static partitioning of CPU, memory, devices and interrupts; CPU pinning; dom0less boot | No blanket ISO 26262 certificate claimed on the project page; safety evidence is configuration- and integrator-specific ([Xen embedded and automotive](https://xenproject.org/projects/embedded-and-automotive/); [Xen safety](https://xenproject.org/technology/safety/)) |
| ACRN | Linux Foundation project (Intel-originated) | Type 1, hybrid VMM | Pre-launched safety VM with dedicated CPU, memory and devices that does not depend on the Service VM; shared and partitioned models | **Concept approval** from TUV SUD (2020) stating the hypervisor is able to fulfil IEC 61508 SIL 3 requirements; this is not a completed product certificate ([Linux Foundation press release](https://www.linuxfoundation.org/press/press-release/the-acrn-open-source-hypervisor-for-iot-development-announces-acrn-v2-0-and-functional-safety-certification-concept-approval); [ACRN documentation](https://projectacrn.github.io/latest/introduction/)) |

Type 1 versus Type 2 designs, static versus dynamic partitioning, and the ISO 26262 freedom-from-interference mechanisms behind these products are the subject of [Hypervisors and Mixed-Criticality Integration](hypervisor-and-mixed-criticality.md).

## 7. Reading Safety Certification Claims

Certification wording is not interchangeable. Use the table below when a datasheet says an OS or hypervisor is "certified".

| Wording seen in datasheets | What it normally means | What it does not mean |
|---|---|---|
| "Pre-certified to ISO 26262 ASIL D" (for example an OS or hypervisor) | A third party has assessed the product as a Safety Element out of Context (SEooC) for a stated version, configuration and scope, with a safety manual and safety-case artifacts | It is not certification of the vehicle item or ECU that integrates the product. The integrator still performs item-level hazard analysis, integration verification and dependent failure analysis. |
| "Assessed to be compliant with ISO 26262:2018 ASIL B" | Similar to above, usually tied to the latest standard edition and a named assessment body | Compliance is bounded by the certificate scope and any listed limitations or assumptions of use. |
| "Certified to IEC 61508 SIL 3" | Industrial functional-safety certification of the product | A direct ISO 26262 automotive certificate; crossover arguments require automotive-specific evidence. |
| "Functional safety concept approval" (for example ACRN in 2020) | Approval of concept, process and design approach at that stage | A product certificate or a completed safety case. |
| "Designed for safety", "safety-ready", "ASIL-capable" | Marketing or capability language without a defined assessment scope until a certificate is shown | Any evidence for functional safety; assume QM until proven otherwise. |

**Guidance (assumption).** For every vendor claim, ask for the safety manual, the assessment report, the certificate scope (product version, hardware platforms, configuration limits) and the assumptions of use. Check that the exact version you ship is covered, and record how the integrator satisfies each assumption in the item safety case.

**Security and update context: R155 and ISO/SAE 21434.** The OS and hypervisor sit on the vehicle's primary attack surface: boot chain, drivers, virtual device back-ends, inter-VM channels and update mechanisms. UN Regulation No. 155 requires manufacturers to operate a Cyber Security Management System (CSMS) and addresses threats and mitigations listed in Annex 5, including threats to vehicle communication channels, update procedures and the data and code of the vehicle ([UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security); [R155 text](https://unece.org/sites/default/files/2023-02/R155e%20%282%29.pdf)). UN R155 entered into force in January 2021; in the European Union it has been mandatory for new vehicle types since July 2022 and for all new vehicles produced since July 2024 ([UNECE press release](https://unece.org/sustainable-development/press/three-landmark-un-vehicle-regulations-enter-force)). In practice this means secure boot, signed updates, least-privilege partitioning between OS domains, monitored inter-partition communication and evidence under ISO/SAE 21434. R155 is a vehicle type-approval regulation for manufacturers; there is no separate "R155-certified OS", even though OS and hypervisor security features are part of the manufacturer's CSMS evidence. Update strategy and A/B partitions are covered under `book/03-platform/ota/`.

## 8. Selection Heuristics by ECU Class

These are engineering heuristics (**assumption**), not normative rules:

- **Hard real-time MCU with AUTOSAR toolchain** -> AUTOSAR OS on the Classic Platform, with OS-Applications configured for memory and timing protection where mixed-ASIL software components share the ECU.
- **Cost-sensitive MCU without AUTOSAR** -> FreeRTOS for QM or convenience functions; SAFERTOS or another certified RTOS when the function carries an ASIL.
- **Rich application ecosystem and IVI** -> Android Automotive OS or Linux/AGL inside an isolated VM on a hypervisor, never as the only OS on a safety-relevant SoC.
- **Consolidating several OS personalities on one SoC** -> Type 1 hypervisor with statically partitioned safety VM and pinned cores, memory and devices; see the [companion page](hypervisor-and-mixed-criticality.md).
- **Service-oriented high-performance functions** -> AUTOSAR Adaptive Platform on a POSIX OS (Linux or QNX), with the OS selected on certification evidence, driver support and real-time behaviour.
- **Safety island or safety controller** -> certified RTOS (QNX OS for Safety, INTEGRITY, SAFERTOS) or AUTOSAR OS on an MCU, independent of the HPC's rich OS.

## 9. Open Questions and Research Gaps

- Public evidence of which hypervisor runs in which production vehicle program is sparse; vendor customer references are often under NDA. Verify program-level claims before citing them.
- The safety monitor, HAR and DriverUI details of AAOS SDV are documented at architecture level; item-level safety evidence and certification scope are not public.
- Certificate numbers, assessment reports and the exact scope of "pre-certified" claims for QNX, COQOS and INTEGRITY were not retrievable in this pass; obtain them from the vendor safety packages before using the claims in a safety case.
- ISO 26262 is under revision (a draft third edition of Part 6 exists as ISO/DIS 26262-6); re-check clause references when the edition is published.
- Real-time Linux evidence for safety-related use (kernel configuration, PREEMPT_RT, ELISA work products) is progressing but remains integration-specific.

## Reality Cross-Check

| Claim | Reality / source | Notes |
|---|---|---|
| AUTOSAR OS uses ISO 17356-3 (OSEK/VDX OS) as its basis and keeps OSEK OS compatibility | [AUTOSAR SWS OS R20-11](https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_OS.pdf); [OSEK overview](https://en.wikipedia.org/wiki/OSEK) | accessed 2026-12-25. Normative specification text. |
| AUTOSAR OS extends OSEK with schedule tables, memory protection, timing protection, service protection and OS-Applications grouped in scalability classes | [AUTOSAR SWS OS](https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_OS.pdf); [AUTOSAR SRS OS](https://www.autosar.org/fileadmin/standards/R21-11/CP/AUTOSAR_SRS_OS.pdf) | accessed 2026-12-25. SRS OS states hardware support is required for the protection classes. |
| AUTOSAR Classic Platform separates application, RTE and basic software on a microcontroller | [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) | accessed 2026-12-25. |
| AUTOSAR Adaptive Platform requires a POSIX PSE51 OS interface | [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform); [AUTOSAR AP SWS Operating System Interface R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_OperatingSystemInterface.pdf) | accessed 2026-12-25. |
| QNX Hypervisor for Safety 8.0 is pre-certified to ISO 26262 ASIL D, IEC 61508 SIL3 and IEC 62304 Class C | [QNX Hypervisor and Hypervisor for Safety](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety) | accessed 2026-12-25. Vendor claim; certificate scope not public in the page. |
| QNX OS for Safety 2.2 can be used as an SEooC in items realising safety goals up to ASIL D | [QNX download page, QNX OS for Safety 2.2.x](https://www.qnx.com/download/group.html?programid=7807) | accessed 2026-12-25. Vendor claim. |
| SAFERTOS, based on the FreeRTOS functional model, is pre-certified to ISO 26262 ASIL D and IEC 61508 SIL 3 by TUV SUD | [FreeRTOS SafeRTOS partner page](https://freertos.org/Partners/Software/SafeRTOS); [Renesas SAFERTOS page](https://www.renesas.com/en/products/microcontrollers-microprocessors/ra-cortex-m-mcus/ra-partners/safertos-wittenstein-high-integrity-systems) | accessed 2026-12-25. Vendor claim. |
| INTEGRITY is claimed ISO 26262 ASIL D and Common Criteria EAL 6+ | [Green Hills INTEGRITY Multivisor](https://www.ghs.com/products/rtos/integrity_virtualization.html) | accessed 2026-12-25. Vendor claim. |
| AGL is an open automotive Linux platform and has released a SoDeV reference platform for SDVs | [Automotive Grade Linux](https://www.automotivelinux.org/) | accessed 2026-12-25. |
| ELISA is a Linux Foundation project creating shared tools and processes to help build and certify Linux-based safety systems | [Linux Foundation ELISA launch](https://linuxfoundation.org/en/press-release/the-linux-foundation-launches-elisa-project-enabling-linux-in-safety-critical-systems) | accessed 2026-12-25. |
| AAOS is a full-stack open-source platform running directly on in-vehicle hardware for IVI, unified digital cockpits and SDVs | [Android Automotive](https://source.android.com/docs/automotive) | accessed 2026-12-25. |
| AAOS SDV runs across SDV Core, SDV Media and SDV IVI virtual machines on a VirtIO-capable hypervisor and connects services through SOME/IP, VSIDL and VHAL | [AAOS SDV system architecture](https://source.android.com/docs/automotive/sdv/sdv-system-architecture) | accessed 2026-12-25. |
| COQOS Hypervisor SDK is a Type 1 hypervisor certified to ISO 26262:2018 ASIL B | [OpenSynergy COQOS Virtual Platform](https://opensynergy.com/coqos-virtual-platform); [Circuit Cellar report](https://circuitcellar.com/tech-news/product-news/hypervisor-achieves-compliance-to-new-version-of-iso-26262/) | accessed 2026-12-25. Vendor claim. |
| ACRN received TUV SUD concept approval stating it can fulfil IEC 61508 SIL 3 requirements, not a completed certificate | [Linux Foundation press release, 21 July 2020](https://www.linuxfoundation.org/press/press-release/the-acrn-open-source-hypervisor-for-iot-development-announces-acrn-v2-0-and-functional-safety-certification-concept-approval) | accessed 2026-12-25. Concept approval only. |
| UN R155 requires a CSMS and entered into force in January 2021; EU application to new types from July 2022 and all new vehicles from July 2024 | [UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security); [UNECE press release](https://unece.org/sustainable-development/press/three-landmark-un-vehicle-regulations-enter-force) | accessed 2026-12-25. EU timetable; other contracting parties differ. |

## References

1. AUTOSAR, *Specification of Operating System (SWS OS), R20-11, Classic Platform*. https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_OS.pdf (accessed 2026-12-25)
2. AUTOSAR, *Requirements on Operating System (SRS OS), R21-11, Classic Platform*. https://www.autosar.org/fileadmin/standards/R21-11/CP/AUTOSAR_SRS_OS.pdf (accessed 2026-12-25)
3. AUTOSAR, *Classic Platform*. https://www.autosar.org/standards/classic-platform/ (accessed 2026-12-25)
4. AUTOSAR, *Adaptive Platform*. https://www.autosar.org/standards/adaptive-platform (accessed 2026-12-25)
5. AUTOSAR, *Specification of Operating System Interface, R24-11, Adaptive Platform*. https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_OperatingSystemInterface.pdf (accessed 2026-12-25)
6. OSEK/VDX overview, Wikipedia. https://en.wikipedia.org/wiki/OSEK (accessed 2026-12-25)
7. BlackBerry QNX, *QNX Hypervisor and Hypervisor for Safety*. https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety (accessed 2026-12-25)
8. BlackBerry QNX, *QNX OS for Safety 2.2.x download and product statement*. https://www.qnx.com/download/group.html?programid=7807 (accessed 2026-12-25)
9. BlackBerry QNX, *QNX Hypervisor for Safety docs, version 8.0*. https://www.qnx.com/developers/docs/8.0/com.qnx.doc.hypervisor.nav/topic/bookset.html (accessed 2026-12-25)
10. BlackBerry QNX, *QNX automotive solutions brief*. https://qnx.software/content/dam/qnx-xwalk/pdf/industry-briefs/qnx-automotive-solutions-short.pdf (accessed 2026-12-25)
11. FreeRTOS, *Safety Critical Real-Time OS - SAFERTOS*. https://freertos.org/Partners/Software/SafeRTOS (accessed 2026-12-25)
12. Renesas, *SAFERTOS from WITTENSTEIN high integrity systems*. https://www.renesas.com/en/products/microcontrollers-microprocessors/ra-cortex-m-mcus/ra-partners/safertos-wittenstein-high-integrity-systems (accessed 2026-12-25)
13. Green Hills Software, *INTEGRITY Multivisor*. https://www.ghs.com/products/rtos/integrity_virtualization.html (accessed 2026-12-25)
14. Green Hills Software, *INTEGRITY Multivisor and Automotive Grade Linux* (press release, 2018). https://www.ghs.com/news/2018061918_automotive_grade_linux.html (accessed 2026-12-25)
15. Automotive Grade Linux. https://www.automotivelinux.org/ (accessed 2026-12-25)
16. Linux Foundation, *The Linux Foundation Launches ELISA Project Enabling Linux In Safety-Critical Systems*. https://linuxfoundation.org/en/press-release/the-linux-foundation-launches-elisa-project-enabling-linux-in-safety-critical-systems (accessed 2026-12-25)
17. Android Open Source Project, *Android Automotive*. https://source.android.com/docs/automotive (accessed 2026-12-25)
18. Android Open Source Project, *AAOS SDV system architecture*. https://source.android.com/docs/automotive/sdv/sdv-system-architecture (accessed 2026-12-25)
19. Wikipedia, *Android Automotive OS*. https://en.wikipedia.org/wiki/Android_Automotive_OS (accessed 2026-12-25)
20. OpenSynergy, *COQOS Virtual Platform*. https://opensynergy.com/coqos-virtual-platform (accessed 2026-12-25)
21. Circuit Cellar, *Hypervisor Achieves Compliance to New Version of ISO 26262* (COQOS ASIL B). https://circuitcellar.com/tech-news/product-news/hypervisor-achieves-compliance-to-new-version-of-iso-26262/ (accessed 2026-12-25)
22. Xen Project, *Embedded & Automotive*. https://xenproject.org/projects/embedded-and-automotive/ (accessed 2026-12-25)
23. Xen Project, *Safety-Critical Systems*. https://xenproject.org/technology/safety/ (accessed 2026-12-25)
24. Project ACRN, *Introduction*, documentation. https://projectacrn.github.io/latest/introduction/ (accessed 2026-12-25)
25. Linux Foundation, *ACRN v2.0 and Functional Safety Certification Concept Approval* (press release, 21 July 2020). https://www.linuxfoundation.org/press/press-release/the-acrn-open-source-hypervisor-for-iot-development-announces-acrn-v2-0-and-functional-safety-certification-concept-approval (accessed 2026-12-25)
26. UNECE, *UN Regulation No. 155 - Cyber security and cyber security management system*. https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security (accessed 2026-12-25)
27. UNECE, *R155e text (consolidated)*. https://unece.org/sites/default/files/2023-02/R155e%20%282%29.pdf (accessed 2026-12-25)
28. UNECE, *Three landmark UN vehicle regulations enter into force*. https://unece.org/sustainable-development/press/three-landmark-un-vehicle-regulations-enter-force (accessed 2026-12-25)
29. ISO, *ISO 26262-6:2018 Road vehicles - Functional safety - Part 6: Product development at the software level*. https://www.iso.org/standard/68388.html (accessed 2026-12-25)
30. iso26262.academy, *Freedom From Interference* (concept guide referencing ISO 26262-9 Clause 6 and ISO 26262-6 Annex D). https://iso26262.academy/features/concepts/freedom-from-interference (accessed 2026-12-25)
