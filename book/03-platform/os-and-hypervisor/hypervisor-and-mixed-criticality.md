# Hypervisors and Mixed-Criticality Integration

**Scope:** why and how automotive high-performance computers (HPC) and central computers run software of different criticality on one SoC; hypervisor types, static versus dynamic partitioning, freedom from interference (FFI) per ISO 26262-6, memory, time and communication isolation, and public product examples.  
**Companion page:** [OS and Hypervisor Landscape for Automotive ECUs](README.md) covers AUTOSAR OS, QNX, FreeRTOS, Linux and Android Automotive OS.

A mixed-criticality system hosts software elements of different ASILs, including QM elements, on shared hardware. ISO 26262 allows a QM element to remain QM in such a system only when there is evidence that it cannot violate the safety requirements of the higher-ASIL elements it shares resources with; without that evidence it inherits the highest ASIL it shares with ([iso26262.academy, FFI blog](https://iso26262.academy/blog/freedom-from-interference-qm-code-shares-an-ecu-with-asil-d)). A hypervisor is the automotive industry's main structural answer to that problem on application-class SoCs: it owns the hardware and keeps each guest OS, and the functions inside it, inside a separately enforced boundary.

## 1. Why Mixed Criticality Drives Hypervisor Use

Consolidation is the economic driver. One cockpit SoC can run an instrument cluster (safety-relevant) and infotainment (rich, non-safety), and one central computer can run ADAS, vehicle services, connectivity and OTA functions. The QNX product page states the pattern plainly: QNX Hypervisor consolidates embedded systems with different reliability and security requirements onto one SoC, and QNX Hypervisor for Safety 8.0 enables mixed-criticality consolidation where safety and non-safety operating systems, including Android and Linux, run side by side in strongly isolated domains ([QNX Hypervisor](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety), **vendor claim**).

Automotive platform vendors are now designing this in from the start. The AAOS SDV architecture is designed to operate as an operating system inside a virtual machine on a VirtIO-capable hypervisor, with SDV Core, SDV Media and SDV IVI as separate isolated virtual machines ([AAOS SDV system architecture](https://source.android.com/docs/automotive/sdv/sdv-system-architecture)). The Automotive Grade Linux SoDeV reference architecture combines Xen, Linux, Zephyr, platform services and vehicle applications in one open automotive stack ([Xen embedded and automotive](https://xenproject.org/projects/embedded-and-automotive/)).

A hypervisor only helps if it provides **freedom from interference** between the partitions it hosts. That requirement is what separates an automotive-grade virtualization design from a data-centre one, and it drives the choices in the following sections.

## 2. Type 1 versus Type 2 Hypervisors

The classical taxonomy distinguishes bare-metal from hosted hypervisors:

- **Type 1 (bare-metal, native) hypervisor**: runs directly on the host hardware and manages guest operating systems; there is no underlying host OS ([Hypervisor overview](https://en.wikipedia.org/wiki/Hypervisor); [IBM Developer, hypervisor comparison](https://developer.ibm.com/articles/cl-hypervisorcompare)).
- **Type 2 (hosted) hypervisor**: runs as an application on top of a host operating system, which owns the hardware and provides drivers ([Hypervisor overview](https://en.wikipedia.org/wiki/Hypervisor); [VMware glossary](https://vmware.com/topics/glossary/content/cloud-hypervisor)).

The boundary is not always clean. KVM is implemented as part of the Linux kernel, so it is variously described as a Type 1 or Type 2 (hybrid) design; QNX itself describes its hypervisor as continuing "hybrid (Type1/Type2) virtualization designs" alongside QNX SDP 8.0 features ([QNX Hypervisor](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety)). For automotive safety work, the useful question is not the label but **what is in the trusted computing base and who owns the hardware**: whichever software runs at the highest privilege level and controls CPU, memory, interrupts and DMA is the software the freedom-from-interference argument must cover.

| Property | Type 1 hypervisor | Type 2 hypervisor |
|---|---|---|
| Privilege | Highest privilege; runs directly on hardware and owns the hardware resources | Runs as a process on a host OS; host kernel owns hardware |
| Trusted computing base | Hypervisor kernel, virtual device back-ends and boot firmware | Host OS, drivers, hypervisor process and management stack |
| Interrupt and timer ownership | Hypervisor controls physical interrupts and timers for guests | Host OS controls them; guest timer paths pass through the host |
| Determinism and worst-case timing | Can be designed for bounded latency with static or priority scheduling | Harder to bound because the host scheduler and drivers add unquantified delay |
| Typical automotive role | Production mixed-criticality host on cockpit, ADAS and central compute SoCs | Development, test and virtual prototyping on host PCs; rarely the production safety host |
| Examples | QNX Hypervisor, OpenSynergy COQOS, Xen, ACRN, INTEGRITY Multivisor | VirtualBox, VMware Workstation; KVM when viewed as hosted on the Linux kernel |

*The "typical automotive role" row is an engineering characterisation (**assumption**), not a normative classification.*

**Why production automotive designs favour Type 1 (assumption).** A safety case for mixed criticality needs a small, auditable trusted computing base and control over every interrupt, timer and DMA path a guest can reach. A Type 2 design adds the host OS and its drivers to that base. That is why the products with public functional-safety claims are Type 1 microkernel or separation-kernel designs: QNX Hypervisor is built on the QNX microkernel, COQOS Hypervisor SDK is a Type 1 hypervisor, Xen and ACRN are Type 1, and INTEGRITY Multivisor is the virtualization service of the INTEGRITY separation kernel ([QNX](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety); [OpenSynergy](https://opensynergy.com/coqos-virtual-platform); [Xen](https://xenproject.org/projects/embedded-and-automotive/); [ACRN](https://projectacrn.github.io/latest/introduction/); [Green Hills](https://www.ghs.com/products/rtos/integrity_virtualization.html)).

## 3. Static versus Dynamic Partitioning

Partitioning describes how CPU, memory and devices are assigned to virtual machines. Two archetypes and a hybrid are in use:

**Static partitioning (spatial and temporal partitioning fixed at build/boot time).** Each VM owns dedicated CPU cores (pinned), a fixed physical memory range, exclusive devices and explicitly routed interrupts. Xen's embedded and automotive page describes this model as making CPU, memory, device and interrupt ownership part of the platform design, including CPU pinning and dom0less boot, where guests start without a traditional control domain ([Xen embedded and automotive](https://xenproject.org/projects/embedded-and-automotive/)). ACRN's partitioned model and pre-launched safety VM follow the same idea: a VM launched at boot with dedicated CPU, memory and I/O devices, unknown to other VMs and not dependent on the Service VM ([ACRN documentation](https://projectacrn.github.io/latest/introduction/)). Research surveys of Arm-based static partitioning hypervisors evaluate Jailhouse, Xen (dom0less), Bao and seL4 CAmkES VMM against mixed-criticality real-time requirements ([arXiv 2303.11186](https://arxiv.org/html/2303.11186v2)).

**Dynamic partitioning (shared resources mediated or scheduled at run time).** Multiple VMs share physical CPUs under a hypervisor scheduler (credit, priority or time-slice based), share memory through mediated mechanisms, and reach shared devices through virtual device models or para-virtualisation such as virtio. QNX Hypervisor provides virtual memory, CPUs, interrupt controllers, devices and para-virtualised devices ([QNX](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety)); COQOS Hypervisor SDK uses VIRTIO-based device virtualisation ([OpenSynergy](https://opensynergy.com/coqos-virtual-platform)); ACRN's shared model runs post-launched user VMs whose I/O is mediated by a privileged Service VM ([ACRN](https://projectacrn.github.io/latest/introduction/)).

**Hybrid designs** combine both: a pre-launched, statically partitioned safety VM plus post-launched, sharing-based VMs for Linux or Android. ACRN documents a hybrid scenario of exactly this form, where the pre-launched safety VM stays independent of a reboot or failure of the Service VM ([ACRN](https://projectacrn.github.io/latest/introduction/)). INTEGRITY Multivisor similarly lets designers bind guest OSes statically to cores in an AMP model or schedule workloads dynamically in an SMP model ([Green Hills](https://www.ghs.com/products/rtos/integrity_virtualization.html)).

| Aspect | Static partitioning | Dynamic partitioning |
|---|---|---|
| CPU | Cores dedicated and pinned to a VM | vCPUs of several VMs time-share physical cores |
| Memory | Fixed physical ranges assigned at boot | Hypervisor maps and may overcommit or rebalance |
| Devices | Exclusive assignment or passthrough per VM | Virtual devices or para-virtual devices mediated by the hypervisor or a service VM |
| Timing analysis | Simplest: per-core schedules and interference on shared SoC fabrics still need analysis | Harder: shared scheduler, device mediation and shared caches add delay paths |
| Freedom-from-interference evidence | Smaller shared state, fewer inter-partition paths, easier to argue | More shared state and services; each mediated device and channel needs its own argument |
| Flexibility and utilisation | Low: idle cores cannot be lent to other VMs | High: sharing and consolidation of rich with real-time workloads |
| Typical use | Safety VM or safety island with dedicated core and memory | IVI, connectivity and services VM; general-purpose workloads |
| Public examples | Xen static partitioning and dom0less VMs, ACRN partitioned/pre-launched VM, Jailhouse, Bao | QNX virtual devices, COQOS VIRTIO, ACRN shared model, Multivisor SMP mode |

```mermaid
flowchart TD
    subgraph SOC["Central compute SoC - illustrative partition layout"]
        subgraph SV["Safety partition - ASIL D"]
            SC["Cluster and warning-lamp application"]
            SRTOS["Safety RTOS: QNX OS for Safety or AUTOSAR OS"]
            SC --> SRTOS
        end
        subgraph HYP["Type 1 hypervisor - small trusted computing base"]
            VSCHED["vCPU scheduling and time partitioning"]
            VDEV["Virtual devices, shared memory and SMMU control"]
        end
        subgraph QMP["Non-safety partitions - QM"]
            LINUX["Linux VM: connectivity and OTA"]
            AAOS["Android Automotive VM: IVI"]
        end
        HW["SoC hardware: CPU cores, stage-2 MMU, SMMU, interrupt controller, GPU, display"]
    end
    SRTOS --> VSCHED
    LINUX --> VDEV
    AAOS --> VDEV
    VSCHED --> HW
    VDEV --> HW
    AAOS -. "explicit shared-memory channel only" .-> SC
```

*Figure 1 - Block diagram of a mixed-criticality HPC layout. The safety partition never depends on the hypervisor's shared-device back-ends or on a non-safety VM for its critical outputs.*

## 4. Freedom from Interference per ISO 26262-6

**Normative context.** ISO 26262-1:2018 defines freedom from interference as the absence of cascading failures from one element to another that could violate a safety requirement. ISO 26262-6:2018, Clause 7 (software architectural design) requires partitioning between software elements, with partitioning at ASIL D backed by dedicated hardware features such as a memory protection unit, or by means shown to be equivalent, and its effectiveness demonstrated during integration and verification ([iso26262.academy, FFI blog](https://iso26262.academy/blog/freedom-from-interference-qm-code-shares-an-ecu-with-asil-d)). ISO 26262-9:2018, Clause 6 sets the coexistence rule: a QM element may stay QM only with evidence that it cannot break the safety requirements of elements it shares with, otherwise it inherits the highest ASIL it shares with ([iso26262.academy, FFI blog](https://iso26262.academy/blog/freedom-from-interference-qm-code-shares-an-ecu-with-asil-d)). ISO 26262-6:2018 Annex D (informative) groups interference between software elements into three channels: memory, timing and execution, and exchange of information ([iso26262.academy, FFI concept](https://iso26262.academy/features/concepts/freedom-from-interference)).

A clean argument needs evidence for each channel separately: memory protection tests say nothing about processor time, and a response-time bound says nothing about a stale value ([iso26262.academy, FFI blog](https://iso26262.academy/blog/freedom-from-interference-qm-code-shares-an-ecu-with-asil-d)).

| Interference channel (ISO 26262-6 Annex D) | Typical failure examples | Hypervisor and platform mechanisms | Evidence to collect |
|---|---|---|---|
| Memory (spatial) | Wild pointer writes, stack overflow, out-of-bounds DMA, a guest writing another guest's memory | Per-VM stage-2 MMU translation; MPU regions on MCU-class parts; SMMU/IOMMU for DMA-capable devices; explicit, minimal shared-memory windows | Memory-map and configuration review, MMU/SMMU register audit, fault-injection tests showing traps, DMA containment tests |
| Timing and execution (temporal) | A QM VM hogs a CPU, interrupt storm, a guest blocks a shared device, cache or memory-bandwidth contention, deadline miss | Pinned cores and static time windows; execution budgets and deadline monitoring; priority scheduling with bounded latency; interrupt routing and throttling; cache and bandwidth allocation where the SoC supports it | Worst-case response-time analysis at highest load, timing fault injection, deadline-monitoring tests, load tests on shared caches and memory |
| Exchange of information (communication) | Corrupted shared buffer, stale data, spoofed message, lost or delayed notification | Bounded shared-memory channels with access control, virtio with validated descriptors, SMMU-protected DMA, end-to-end protection and integrity checks at application level | Interface control documents, channel access-control review, end-to-end protection tests, fuzz and penetration tests of every channel |

**Dependent failures.** Even with perfect per-channel mechanisms, the hypervisor, shared caches, memory controllers, interconnect, clocks, power supply and safety mechanisms common to several partitions are shared causes. They belong in a dependent failure analysis (ISO 26262-9) and must be listed as assumptions of use in the hypervisor's safety manual. Configuration reviews matter as much as tests, because drivers, DMA and privileged services can bypass a boundary that looks sound on paper ([iso26262.academy, FFI concept](https://iso26262.academy/features/concepts/freedom-from-interference)).

## 5. Memory, MPU and MMU Isolation

**MCU-class parts (MPU).** Cost-sensitive automotive MCUs often have a memory protection unit rather than a full MMU. Isolation is region-based: each OS-Application or VM is confined to its assigned memory and peripheral regions, and a violation raises an exception. AUTOSAR OS uses this model for OS-Applications ([AUTOSAR SWS OS](https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_OS.pdf)); OpenSynergy's COQOS Micro SDK is documented as using the MPU to isolate VMs on real-time microcontrollers and states freedom from interference as the design goal (**vendor claim**, up to the highest ASIL per the vendor's description) ([OpenSynergy COQOS Micro SDK](https://opensynergy.com/hypervisor-for-realtime-processors)).

**Application-class SoCs (MMU and SMMU).** Two-stage MMU translation gives each VM its own view of physical memory: the guest OS manages its own virtual-to-intermediate mappings, and the hypervisor owns the second stage that maps intermediate physical addresses to real memory. A guest cannot reach memory outside its stage-2 map even if its own kernel is compromised. Interrupts are virtualised through an interrupt-controller virtualisation interface, so a guest can only inject interrupts into itself.

**DMA is the classic escape route.** A device programmed by a QM guest can write anywhere physical memory unless its transactions are translated and checked too. Automotive hypervisors therefore depend on a System Memory Management Unit: QNX Hypervisor includes an SMMU manager service that works with hardware SMMUs to contain DMA devices ([QNX Hypervisor](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety)), and Green Hills describes shared peripherals such as GPUs and Ethernet as shared only under a strict access-control model ([Green Hills](https://www.ghs.com/products/rtos/integrity_virtualization.html)). Device passthrough without an IOMMU/SMMU turns a guest driver bug into a whole-SoC memory corruption.

**Domain reset and health monitoring.** Isolation also means a failing VM can be stopped or restarted without touching the safety partition. ACRN documents that failures in other VMs or a reboot of the Service VM do not directly impact execution of a pre-launched safety VM ([ACRN](https://projectacrn.github.io/latest/introduction/)); INTEGRITY Multivisor lists health monitoring that can detect faults and restart guest OSes and applications ([Green Hills](https://www.ghs.com/products/rtos/integrity_virtualization.html)).

## 6. Time Partitioning and Scheduling

Spatial isolation without temporal isolation is not enough: a QM workload that starves a safety task of CPU time violates FFI just as surely as a wild write.

- **Static time partitioning.** A cyclic schedule gives each partition fixed execution windows, with a timer enforcing window boundaries. This is the model proven in avionics (ARINC 653-style partitioning) and it maps well onto single-core pinning and on Arm cores with a dedicated timer per core. It gives the simplest temporal argument because each partition's worst-case latency is bounded by the schedule table, at the cost of unused time slots when a partition does not need its full budget.
- **Priority or budget-based scheduling.** When several vCPUs share a core, the hypervisor scheduler must bound how long a lower-priority vCPU can delay a higher-priority one. Priority-based scheduling, execution-time budgets and deadline monitoring are the tools; the safety argument needs a worst-case response-time analysis at maximum load plus a runtime mechanism that limits or detects overload ([iso26262.academy, FFI blog](https://iso26262.academy/blog/freedom-from-interference-qm-code-shares-an-ecu-with-asil-d)).
- **Bounded latency and safe state.** QNX describes QNX Hypervisor for Safety 8.0 as maintaining deterministic scheduling, bounded latency and strong domain separation, with safe transitions to a Design Safe State when a guest threatens safety-critical components (**vendor claim**) ([QNX Hypervisor](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety)).
- **Shared-fabric effects.** Shared caches, memory bandwidth and the interconnect can delay a safety task even when its core is dedicated. ACRN's documentation lists cache allocation technology and memory bandwidth allocation among the Intel features it uses to improve real-time VM performance ([ACRN documentation](https://projectacrn.github.io/latest/introduction/)). Where such controls exist, their configuration becomes part of the timing evidence; where they do not, cache and bandwidth interference must be measured or bounded by analysis.
- **Watchdogs and deadline monitoring.** Each partition should have its own watchdog or deadline monitor, and a missed deadline in a QM partition should trigger containment (restart or shutdown of that partition), not a system-wide reset.

## 7. Inter-Partition Communication

Partitions that never communicate are rare: the cluster needs vehicle signals, navigation or media information; the safety VM may send status to the IVI; diagnostics and OTA need to reach multiple guests. Every communication path is both an FFI channel (exchange of information) and a security attack surface.

**Design principles (engineering guidance, assumption):**

- **Minimal and explicit.** Declare every shared memory region and every notification channel in configuration; no implicit sharing through global memory, caches or device registers.
- **Bounded.** Fixed-size ring buffers, bounded queue depths, validated lengths and descriptors. A QM producer must not be able to make a safety consumer wait indefinitely.
- **Asynchronous for critical paths.** The safety partition should poll or receive notifications on its own schedule and never block on a QM partition.
- **Validated at the consumer.** The safety side checks message length, sequence counters and integrity values (end-to-end protection) even when the transport is trusted; corrupted or stale data must be rejected, not consumed.
- **One-directional where possible.** Control from safety to QM, telemetry from QM to safety, reduces reciprocal dependency.

**Mechanisms in public products.** Shared memory plus hypervisor notifications and para-virtualised devices (virtio) are the standard transport. QNX Hypervisor provides para-virtualised devices ([QNX](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety)); COQOS Hypervisor SDK is based on VIRTIO device virtualisation ([OpenSynergy](https://opensynergy.com/coqos-virtual-platform)); INTEGRITY Multivisor provides IPC between guest operating systems and critical functions ([Green Hills](https://www.ghs.com/products/rtos/integrity_virtualization.html)). On the software side, AAOS SDV connects its virtual machines using SOME/IP, VSIDL service bundles and Vehicle HAL integration ([AAOS SDV](https://source.android.com/docs/automotive/sdv/sdv-system-architecture)), which is the same SOME/IP service pattern used across automotive Ethernet. Virtual Ethernet between VMs is attractive because it lets teams reuse service-oriented middleware, but it also puts a network stack and a virtual switch in the path, both of which must be in the FFI and security analysis.

**Security.** Inter-partition channels are listed among vehicle communication channels that the UNECE R155 threat catalogue and mitigation set cover at vehicle level ([UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security); [R155 text](https://unece.org/sites/default/files/2023-02/R155e%20%282%29.pdf)). Validate every field coming from a QM guest, authenticate privileged requests where the architecture requires it, and monitor for flooding or malformed descriptors.

## 8. Mixed Criticality on HPC and Central Compute

Typical deployment patterns (engineering characterisation, **assumption**):

- **Cockpit domain controller.** Cluster (safety-relevant) runs in a safety VM or on a safety island; infotainment runs in Android Automotive or Linux. Green Hills documented a 2020 demonstration with MARELLI where INTEGRITY and Multivisor consolidated Android IVI and safety-critical cluster services on one Qualcomm Snapdragon Automotive Cockpit platform ([Green Hills and MARELLI](https://www.ghs.com/news/2020225_ew_integrity_marelli_automotive_cockpit.html), **vendor demo**), and a 2018 demonstration running AGL infotainment alongside a safety-critical instrument cluster ([Green Hills and AGL](https://www.ghs.com/news/2018061918_automotive_grade_linux.html), **vendor demo**).
- **Software-defined vehicle HPC.** AAOS SDV splits the platform into SDV Core, SDV Media and SDV IVI virtual machines on a VirtIO hypervisor and integrates with Android IVI; for instrument clusters and camera views the platform combines high availability renderer (HAR), safety monitor and DriverUI ([AAOS SDV architecture](https://source.android.com/docs/automotive/sdv/sdv-system-architecture); [Android Automotive](https://source.android.com/docs/automotive)). The safety claim for the display path must be established by the integrator using those components and the underlying isolation.
- **Central compute and ADAS.** Safety functions run either on a dedicated safety island (MCU or lockstep core running AUTOSAR OS or a certified RTOS) that monitors the HPC, or in a statically partitioned safety VM. AUTOSAR Adaptive applications often run on a POSIX OS in a separate VM.
- **Zonal controllers and gateways.** Real-time I/O and routing run on AUTOSAR Classic or a certified RTOS; Linux or Android side is used for services. Where both share an SoC, the same hypervisor rules apply.

**Design rules for a defensible mixed-criticality HPC (assumption, synthesised from the sources above):**

1. Keep the safety-critical computing element and the hypervisor trusted computing base as small as possible.
2. Statically partition what is safety-critical: dedicated CPU, memory, devices, interrupt routes and, where available, SMMU contexts.
3. Never make a safety-critical output depend on a QM VM, a shared-device back-end or a service VM.
4. Boot the safety VM first; start QM VMs only after the safety function is ready, and record the boot sequence in the safety case.
5. Put every shared resource (cache, GPU, display controller, memory bandwidth, Ethernet, storage, clocks, power domains) into the interference and dependent-failure analysis.
6. Constrain and monitor communication; validate all data on the safety side.
7. Adopt the hypervisor vendor's safety manual explicitly: list each assumption of use and where the item satisfies it.
8. Re-run integration verification after any change to hypervisor configuration, VM memory map, device assignment or scheduling.
9. Treat security and safety together: secure boot chain, signed updates, least privilege for guests, monitoring, and incident response under ISO/SAE 21434 and R155.

## 9. Real Public Product Examples

| Product / project | Type and isolation model | Notable documented features | Public safety statement (as published) |
|---|---|---|---|
| **QNX Hypervisor 8.0 / QNX Hypervisor for Safety 8.0** (BlackBerry QNX) | Type 1 hypervisor built on the QNX OS microkernel; also described as continuing hybrid Type 1/Type 2 designs | Virtual memory, CPUs, interrupt controllers, virtual and para-virtualised devices; SMMU manager service to contain DMA; safety and non-safety OSes such as Android, Linux and QNX run side by side in isolated VMs | **Vendor claim:** QNX Hypervisor for Safety 8.0 is pre-certified to ISO 26262 ASIL D, IEC 61508 SIL3 and IEC 62304 Class C; deterministic scheduling, bounded latency, safe transitions to Design Safe State ([QNX Hypervisor](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety); [QNX Hypervisor 8.0 docs](https://www.qnx.com/developers/docs/8.0/com.qnx.doc.hypervisor.nav/topic/bookset.html)) |
| **QNX OS for Safety 2.2** (BlackBerry QNX) | Microkernel RTOS used as safety VM or standalone OS | Safety manual and certification artifacts offered with the product | **Vendor claim:** certified by TUV Rheinland to ISO 26262 ASIL D, IEC 61508 SIL 3 and IEC 62304 Class C; usable as an SEooC in items realising safety goals up to ASIL D ([QNX download page](https://www.qnx.com/download/group.html?programid=7807)) |
| **COQOS Hypervisor SDK** (OpenSynergy) | Type 1 hypervisor; VIRTIO-based device virtualisation; can be certified as SEooC | Designed for high-end SoCs and mixed-criticality consolidation | **Vendor claim:** certified to ISO 26262:2018 ASIL B by TUV SUD ([OpenSynergy](https://opensynergy.com/coqos-virtual-platform); [Circuit Cellar](https://circuitcellar.com/tech-news/product-news/hypervisor-achieves-compliance-to-new-version-of-iso-26262/)). A separate OpenSynergy product, COQOS Micro SDK, targets real-time microcontrollers with MPU-based VM isolation ([OpenSynergy](https://opensynergy.com/hypervisor-for-realtime-processors)) |
| **Xen** (Xen Project, open source) | Type 1; static resource partitioning with CPU pinning, device and interrupt ownership; dom0less boot; also credit and other schedulers | Runs Linux, RTOS workloads and service domains on shared hardware; used in the AGL SoDeV reference architecture | No blanket ISO 26262 certificate claimed on the project pages; the project presents isolation, CPU assignment and device ownership as explicit platform design inputs, with safety evidence depending on the configuration ([Xen embedded and automotive](https://xenproject.org/projects/embedded-and-automotive/); [Xen safety](https://xenproject.org/technology/safety/)) |
| **ACRN** (Linux Foundation, Intel-originated) | Type 1 hybrid VMM; partitioned, shared and hybrid VM models; pre-launched safety VM with dedicated resources launched at boot | Small footprint (about 40K lines per vendor docs), Service VM for I/O mediation, post-launched real-time VMs, passthrough, shared memory inter-VM communication | **Concept approval** from TUV SUD (2020) stating the ACRN hypervisor is able to fulfil the requirements of IEC 61508 SIL 3; this is a concept and process approval, not a claim of completed product certification ([ACRN documentation](https://projectacrn.github.io/latest/introduction/); [Linux Foundation press release](https://www.linuxfoundation.org/press/press-release/the-acrn-open-source-hypervisor-for-iot-development-announces-acrn-v2-0-and-functional-safety-certification-concept-approval)) |
| **INTEGRITY Multivisor** (Green Hills Software) | Virtualization service of the INTEGRITY separation-kernel RTOS; static AMP core binding or dynamic SMP scheduling | Runs Linux, Android, Windows or QNX guests alongside safety tasks; shared GPU/Ethernet under strict access control; health monitoring and guest restart; IPC between guests and critical functions | **Vendor claim:** INTEGRITY is certified to ISO 26262 ASIL D and Common Criteria EAL 6+; Multivisor lets ISO 26262-certified applications run alongside general-purpose guest OSes with freedom from interference ([Green Hills](https://www.ghs.com/products/rtos/integrity_virtualization.html)) |
| **Static partitioning hypervisors in research**: Jailhouse, Bao, seL4 CAmkES VMM | Static partitioning research prototypes and projects on Arm | Evaluated for real-time and mixed-criticality requirements alongside Xen dom0less | Research platforms; not presented as automotive-certified products in the cited survey ([arXiv 2303.11186](https://arxiv.org/html/2303.11186v2)) |

## 10. Sequence: Boot, Communication and Fault Containment

The sequence below shows the interaction pattern for a statically partitioned safety VM plus a QM guest. It is an illustrative design pattern (**assumption**), not a description of the internal boot sequence of any specific product.

```mermaid
sequenceDiagram
    participant HW as SoC hardware
    participant HYP as Type 1 hypervisor
    participant SVM as Safety VM - ASIL D
    participant QVM as Linux or Android VM - QM
    HYP->>HW: Configure stage-2 MMU, SMMU and interrupt routing
    HYP->>SVM: Start pre-launched safety VM with dedicated CPU and memory
    SVM->>HYP: Register shared buffer and notification channel
    HYP->>QVM: Start non-safety VM after safety VM is ready
    QVM->>HYP: Write bounded message and notify
    HYP->>SVM: Deliver notification within budget
    SVM->>SVM: Validate length and checksum, reject bad input
    Note over QVM,HYP: Fault case - QM VM crashes or floods notifications
    HYP->>HYP: Trap fault, throttle notifications, restart QM VM
    HYP-->>SVM: Safety VM continues unaffected
    SVM->>HW: Drive warning output through dedicated device path
```

*Figure 2 - Sequence diagram of boot ordering, a bounded inter-partition message and fault containment. The critical output path from the safety VM to its dedicated device never traverses the QM VM or a shared-device back-end.*

## 11. Failure Modes and Anti-Patterns

| Anti-pattern or failure mode | Interference channel | Why it breaks the argument | Mitigation and evidence |
|---|---|---|---|
| Safety function depends on a QM VM for storage, network, display mediation or time | Timing and information | The QM VM becomes an undeclared part of the safety function; its crash or hang causes a safety failure | Give the safety VM dedicated devices or a service path inside the trusted base; demonstrate independence by fault injection on the QM VM |
| Shared GPU, display controller or Ethernet without access control or budgets | Timing and memory | A QM driver can starve or overwrite shared device state used by safety rendering | Use hardware access control and IOMMU/SMMU, pin and budget shared engines, or avoid sharing on the critical path ([Green Hills](https://www.ghs.com/products/rtos/integrity_virtualization.html)) |
| Device passthrough without SMMU/IOMMU | Memory | A guest driver or DMA-capable device can write any physical address | Enable SMMU/IOMMU translation, restrict device assignment, test DMA containment ([QNX Hypervisor](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety)) |
| Shared memory without bounds checks, sequence counters or integrity protection | Information | A QM guest can send malformed, stale or replayed data that the safety side trusts | Bounded ring buffers, consumer-side validation, end-to-end protection and negative testing |
| Notification flooding or interrupt storms from a QM guest | Timing | Safety VM's CPU budget is consumed by handling notifications | Rate limiting, interrupt routing and throttling, budgets and deadline monitoring, fault injection |
| Safety VM boots after, or depends on, the QM VM or Service VM | Timing | A slow or corrupted rich OS blocks or delays the safety function at start-up | Pre-launch the safety VM with dedicated resources before the service or QM VMs; verify boot order ([ACRN](https://projectacrn.github.io/latest/introduction/)) |
| Treating a vendor "ASIL D pre-certified" statement as an item certificate | All | The integrator's assumptions of use, configuration and dependent failures are left unaddressed | Obtain the safety manual and assessment scope; map every assumption of use to item evidence; run dependent failure analysis |
| Assuming Linux or Android is "safe because it runs in a VM" | All | Isolation is only as good as the hypervisor configuration and the shared-resource analysis | Verify stage-2 mappings, SMMU, shared devices, timing budgets and channels; test with fault injection |
| Configuration drift after release | All | A changed memory map, device assignment or scheduler setting invalidates earlier evidence | Put hypervisor and VM configuration under change control and re-run integration verification |

## 12. Security and Regulation Context: UNECE R155 and ISO/SAE 21434

UN Regulation No. 155 requires vehicle manufacturers to operate a Cyber Security Management System (CSMS) covering development, production and post-production phases, and to assess risks and mitigations from its Annex 5 threat catalogue, which includes threats to vehicle communication channels, update procedures and vehicle data and code ([UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security); [R155 text](https://unece.org/sites/default/files/2023-02/R155e%20%282%29.pdf)). The regulation entered into force in January 2021; in the European Union it has been mandatory for new vehicle types since July 2022 and for all new vehicles produced since July 2024 ([UNECE press release](https://unece.org/sustainable-development/press/three-landmark-un-vehicle-regulations-enter-force)).

For a hypervisor-based HPC this has two consequences. First, the hypervisor is **part of the mitigation**: it isolates the safety and security-critical domain from a large, internet-connected Android or Linux attack surface, and limits the blast radius of a compromised guest. Second, the hypervisor, its virtual device back-ends, the inter-VM channels and the update path are themselves **attack surface**: a hypervisor escape or a misconfigured shared-memory channel defeats both the security and the safety architecture. Relevant controls include a verified boot chain up to the hypervisor, signed and rollback-protected updates, least-privilege device assignment, SMMU enforcement, monitoring and logging of rejected inter-partition traffic, and a documented incident-response path. These controls are typically structured under ISO/SAE 21434 and evidenced through the manufacturer's CSMS; R155 does not issue an "R155 certificate" for an OS or hypervisor product, and an ISO 26262 safety certificate does not by itself demonstrate cyber-security.

## 13. Open Questions and Research Gaps

- Public certificate numbers, assessment reports and the exact scope (versions, SoC platforms, configuration limits) of QNX, COQOS and INTEGRITY safety claims were not retrieved in this pass; verify them from vendor safety packages before relying on the claims.
- Detailed timing-interference data for shared caches, memory bandwidth and GPU/display engines across automotive SoCs is vendor- and configuration-specific and rarely public.
- The internal isolation mechanisms and safety evidence for AAOS SDV's safety monitor, HAR and DriverUI are not publicly documented at that depth; confirm with Google's SDV documentation and the OEM safety case.
- How AGL SoDeV and Xen-based automotive stacks map to item-level ISO 26262 evidence is an open integration question; the project pages describe architecture and isolation features, not a certified item.
- The draft third edition of ISO 26262-6 (ISO/DIS 26262-6) may revise software-level references; re-check Clause 7 and Annex D citations when it is published.
- Security threat catalogues specific to hypervisors on automotive SoCs (escape, virtual device abuse, shared-memory attacks) are still an emerging area; map them explicitly into the R155 Annex 5 analysis rather than assuming generic IT virtualization threats are sufficient.

## Reality Cross-Check

| Claim | Reality / source | Notes |
|---|---|---|
| ISO 26262-6:2018 Clause 7 requires software partitioning, with ASIL D partitioning backed by dedicated hardware such as an MPU or equivalent means, and effectiveness shown during integration and verification | [iso26262.academy, Freedom from Interference: When QM Code Shares an ECU with ASIL D](https://iso26262.academy/blog/freedom-from-interference-qm-code-shares-an-ecu-with-asil-d); [ISO 26262-6:2018 catalogue entry](https://www.iso.org/standard/68388.html) | accessed 2026-12-25. Clause numbers and Annex D structure per the secondary guide; the standard text is paywalled. |
| ISO 26262-6:2018 Annex D groups interference into memory, timing and execution, and exchange of information | [iso26262.academy, Freedom From Interference](https://iso26262.academy/features/concepts/freedom-from-interference); [ISO 26262-6:2018 preview table of contents](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+26262-6-2018.pdf) | accessed 2026-12-25. Annex D is informative. |
| ISO 26262-9:2018 Clause 6 allows a QM element to stay QM only with evidence it cannot violate higher-ASIL requirements, otherwise it inherits the highest ASIL it shares with | [iso26262.academy, FFI blog](https://iso26262.academy/blog/freedom-from-interference-qm-code-shares-an-ecu-with-asil-d); [iso26262.academy, FFI concept](https://iso26262.academy/features/concepts/freedom-from-interference) | accessed 2026-12-25. |
| Type 1 hypervisors run directly on hardware; Type 2 hypervisors run on a host OS | [Hypervisor overview](https://en.wikipedia.org/wiki/Hypervisor); [IBM Developer hypervisor comparison](https://developer.ibm.com/articles/cl-hypervisorcompare) | accessed 2026-12-25. |
| QNX Hypervisor for Safety 8.0 is pre-certified to ISO 26262 ASIL D, IEC 61508 SIL3 and IEC 62304 Class C, and includes an SMMU manager service | [QNX Hypervisor and Hypervisor for Safety](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety); [QNX automotive solutions brief](https://qnx.software/content/dam/qnx-xwalk/pdf/industry-briefs/qnx-automotive-solutions-short.pdf) | accessed 2026-12-25. Vendor claim. |
| COQOS Hypervisor SDK is a Type 1, ISO 26262:2018 ASIL B certified hypervisor using VIRTIO-based device virtualisation | [OpenSynergy COQOS Virtual Platform](https://opensynergy.com/coqos-virtual-platform); [Circuit Cellar](https://circuitcellar.com/tech-news/product-news/hypervisor-achieves-compliance-to-new-version-of-iso-26262/) | accessed 2026-12-25. Vendor claim. |
| Xen embedded and automotive supports static resource partitioning, CPU pinning and dom0less boot for mixed-criticality consolidation | [Xen Project, Embedded & Automotive](https://xenproject.org/projects/embedded-and-automotive/); [Xen Project, Safety-Critical Systems](https://xenproject.org/technology/safety/) | accessed 2026-12-25. No blanket ISO 26262 certificate claim on the pages. |
| ACRN pre-launched safety VMs own dedicated CPU, memory and devices and are not impacted by failures in other VMs or a Service VM reboot | [Project ACRN Introduction](https://projectacrn.github.io/latest/introduction/); [ACRN HLD overview](https://projectacrn.github.io/latest/developer-guides/hld/hld-overview.html) | accessed 2026-12-25. |
| ACRN received TUV SUD concept approval stating it can fulfil IEC 61508 SIL 3 requirements; this is not a completed product certificate | [Linux Foundation press release, 21 July 2020](https://www.linuxfoundation.org/press/press-release/the-acrn-open-source-hypervisor-for-iot-development-announces-acrn-v2-0-and-functional-safety-certification-concept-approval) | accessed 2026-12-25. Concept and process approval. |
| INTEGRITY Multivisor runs Linux, Android, QNX or Windows guests alongside ISO 26262 ASIL D-certified INTEGRITY tasks with shared peripherals under access control and health monitoring | [Green Hills INTEGRITY Multivisor](https://www.ghs.com/products/rtos/integrity_virtualization.html); [Green Hills and MARELLI cockpit demonstration](https://www.ghs.com/news/2020225_ew_integrity_marelli_automotive_cockpit.html) | accessed 2026-12-25. Vendor claim and vendor demonstration. |
| Jailhouse, Xen dom0less, Bao and seL4 CAmkES VMM are evaluated as static partitioning hypervisors for Arm mixed-criticality systems | [arXiv 2303.11186, Shedding Light on Static Partitioning Hypervisors for Arm-based Mixed-Criticality Systems](https://arxiv.org/html/2303.11186v2) | accessed 2026-12-25. Research survey. |
| AAOS SDV runs SDV Core, SDV Media and SDV IVI as virtual machines on a VirtIO-capable hypervisor | [AAOS SDV system architecture](https://source.android.com/docs/automotive/sdv/sdv-system-architecture); [Android Automotive](https://source.android.com/docs/automotive) | accessed 2026-12-25. |
| AGL SoDeV reference architecture combines Xen, Linux, Zephyr, platform services and vehicle applications | [Xen Project, Embedded & Automotive](https://xenproject.org/projects/embedded-and-automotive/); [Automotive Grade Linux](https://www.automotivelinux.org/) | accessed 2026-12-25. |
| UN R155 requires a CSMS with Annex 5 threat and mitigation analysis; in force January 2021, EU application July 2022 for new types and July 2024 for all new vehicles | [UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security); [UNECE press release](https://unece.org/sustainable-development/press/three-landmark-un-vehicle-regulations-enter-force) | accessed 2026-12-25. EU timetable; other contracting parties differ. |

## References

1. iso26262.academy, *Freedom From Interference* (concept guide). https://iso26262.academy/features/concepts/freedom-from-interference (accessed 2026-12-25)
2. iso26262.academy, *Freedom from Interference: When QM Code Shares an ECU with ASIL D* (blog). https://iso26262.academy/blog/freedom-from-interference-qm-code-shares-an-ecu-with-asil-d (accessed 2026-12-25)
3. ISO, *ISO 26262-6:2018 Road vehicles - Functional safety - Part 6: Product development at the software level*. https://www.iso.org/standard/68388.html (accessed 2026-12-25)
4. ANSI Webstore, *ISO 26262-6:2018 preview pages (table of contents, Annex D)*. https://webstore.ansi.org/preview-pages/ISO/preview_ISO+26262-6-2018.pdf (accessed 2026-12-25)
5. ISO, *ISO 26262 series (2018) publication overview*. https://www.iso.org/publication/PUB200262.html (accessed 2026-12-25)
6. Wikipedia, *Hypervisor*. https://en.wikipedia.org/wiki/Hypervisor (accessed 2026-12-25)
7. IBM Developer, *Hypervisors and virtualization in a cloud environment*. https://developer.ibm.com/articles/cl-hypervisorcompare (accessed 2026-12-25)
8. VMware, *What is a cloud hypervisor?* https://vmware.com/topics/glossary/content/cloud-hypervisor (accessed 2026-12-25)
9. BlackBerry QNX, *QNX Hypervisor and Hypervisor for Safety*. https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety (accessed 2026-12-25)
10. BlackBerry QNX, *QNX Hypervisor for Safety 8.0 documentation*. https://www.qnx.com/developers/docs/8.0/com.qnx.doc.hypervisor.nav/topic/bookset.html (accessed 2026-12-25)
11. BlackBerry QNX, *QNX OS for Safety 2.2.x download and product statement*. https://www.qnx.com/download/group.html?programid=7807 (accessed 2026-12-25)
12. BlackBerry QNX, *QNX automotive solutions brief*. https://qnx.software/content/dam/qnx-xwalk/pdf/industry-briefs/qnx-automotive-solutions-short.pdf (accessed 2026-12-25)
13. OpenSynergy, *COQOS Virtual Platform*. https://opensynergy.com/coqos-virtual-platform (accessed 2026-12-25)
14. OpenSynergy, *COQOS Micro SDK - hypervisor for real-time processors*. https://opensynergy.com/hypervisor-for-realtime-processors (accessed 2026-12-25)
15. Circuit Cellar, *Hypervisor Achieves Compliance to New Version of ISO 26262*. https://circuitcellar.com/tech-news/product-news/hypervisor-achieves-compliance-to-new-version-of-iso-26262/ (accessed 2026-12-25)
16. Xen Project, *Embedded & Automotive*. https://xenproject.org/projects/embedded-and-automotive/ (accessed 2026-12-25)
17. Xen Project, *Safety-Critical Systems*. https://xenproject.org/technology/safety/ (accessed 2026-12-25)
18. Project ACRN, *Introduction* (documentation). https://projectacrn.github.io/latest/introduction/ (accessed 2026-12-25)
19. Project ACRN, *High-Level Design Overview* (documentation). https://projectacrn.github.io/latest/developer-guides/hld/hld-overview.html (accessed 2026-12-25)
20. Linux Foundation, *The ACRN Open Source Hypervisor for IoT Development Announces ACRN v2.0 and Functional Safety Certification Concept Approval* (21 July 2020). https://www.linuxfoundation.org/press/press-release/the-acrn-open-source-hypervisor-for-iot-development-announces-acrn-v2-0-and-functional-safety-certification-concept-approval (accessed 2026-12-25)
21. Green Hills Software, *INTEGRITY Multivisor*. https://www.ghs.com/products/rtos/integrity_virtualization.html (accessed 2026-12-25)
22. Green Hills Software, *INTEGRITY Multivisor and Automotive Grade Linux* (press release, 2018). https://www.ghs.com/news/2018061918_automotive_grade_linux.html (accessed 2026-12-25)
23. Green Hills Software, *INTEGRITY Multivisor Powers Multi-Operating System Automotive Cockpit Platforms for MARELLI* (press release, 2020). https://www.ghs.com/news/2020225_ew_integrity_marelli_automotive_cockpit.html (accessed 2026-12-25)
24. arXiv, *Shedding Light on Static Partitioning Hypervisors for Arm-based Mixed-Criticality Systems* (2303.11186). https://arxiv.org/html/2303.11186v2 (accessed 2026-12-25)
25. Android Open Source Project, *Android Automotive*. https://source.android.com/docs/automotive (accessed 2026-12-25)
26. Android Open Source Project, *AAOS SDV system architecture*. https://source.android.com/docs/automotive/sdv/sdv-system-architecture (accessed 2026-12-25)
27. Automotive Grade Linux. https://www.automotivelinux.org/ (accessed 2026-12-25)
28. UNECE, *UN Regulation No. 155 - Cyber security and cyber security management system*. https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security (accessed 2026-12-25)
29. UNECE, *R155e text (consolidated)*. https://unece.org/sites/default/files/2023-02/R155e%20%282%29.pdf (accessed 2026-12-25)
30. UNECE, *Three landmark UN vehicle regulations enter into force*. https://unece.org/sustainable-development/press/three-landmark-un-vehicle-regulations-enter-force (accessed 2026-12-25)
31. AUTOSAR, *Specification of Operating System (SWS OS), R20-11, Classic Platform*. https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_OS.pdf (accessed 2026-12-25)
