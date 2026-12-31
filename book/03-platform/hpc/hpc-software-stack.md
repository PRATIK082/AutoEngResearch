# HPC Software Stack

> Companion page to [Central High-Performance Compute (HPC) Platform](README.md). It describes how the software layers on a central HPC are organized and which public standards, products and OEM examples support each layer. Evidence labels: **normative** = standard or regulation requirement; **vendor** = public supplier or OEM claim; **assumption** = engineering estimate. All sources accessed 2026-12-25.

## 1. Layered View

```mermaid
flowchart TB
    subgraph L5["Applications and services"]
        ADAS["ADAS and automated driving"]
        IVI["Cockpit and IVI apps"]
        BODY["Body, comfort and energy logic"]
        CONN["Connectivity and data services"]
    end
    subgraph L4["Middleware and platform services"]
        COM["Service communication<br/>SOME/IP, DDS, ara::com"]
        MGMT["State, health and diagnostics<br/>Execution Management, State Management, ara::diag"]
        UCM["Update management<br/>V-UCM and UCM"]
        SEC["Security services<br/>secure boot, IAM, crypto"]
    end
    subgraph L3["Virtual machines and operating systems"]
        QM["QM guest<br/>Android Automotive or Linux"]
        SAFE["Safety guest<br/>QNX OS for Safety or Linux with AUTOSAR Adaptive"]
    end
    subgraph L2["Virtualization and boot"]
        HYPER["Type 1 hypervisor<br/>QNX Hypervisor or COQOS"]
        BOOT["Secure boot chain<br/>HSM root of trust"]
    end
    subgraph L1["Hardware"]
        APP["Application SoC<br/>CPU, GPU, NPU, ISP"]
        SI["Safety island<br/>lockstep real-time cores, AUTOSAR Classic"]
        HSM["Hardware security module"]
        MCU["Companion safety MCU"]
        NET["TSN Ethernet switch and PCIe fabric"]
    end
    L5 --> L4
    L4 --> L3
    L3 --> L2
    L2 --> L1
    SI -- "fault reports and watchdog" --> MCU
    HSM --> BOOT
```

The layers are logical, not a mandatory product architecture. OEMs and suppliers may merge or split them (for example, some platforms place the update client in the connectivity module rather than the HPC, and some run safety functions directly on a companion MCU).

## 2. Boot, Root of Trust, and Secure Startup

- **Hardware root of trust.** Production HPC SoCs integrate a hardware security module or security subsystem that anchors boot: NXP's HSE2 provides platform root-of-trust functions including secure boot/execution, key management, debug access control and secure firmware updates ([NXP](https://community.nxp.com/t5/NXP-Tech-Blog/A-Walk-Around-the-S32N55-Vehicle-Super-Integration-Processor/ba-p/1845244?profile.language=en)); Renesas R-Car Gen 5 uses an RSIP-M security CPU that executes the first-stage IPL before releasing the real-time cores ([Renesas SDK overview](https://www.renesas.com/en/document/mas/sdk-sdk-overview-sdk-v4250)); NVIDIA Thor integrates a platform security controller and security engines ([NVIDIA SoC spec](https://cdck-file-uploads-global.s3.dualstack.us-west-2.amazonaws.com/nvidia/original/4X/a/0/8/a0808d84bcb2524b5ee54ddea208b294887cd42e.pdf)).
- **Typical boot chain (generic).** Boot ROM -> HSM verifies first-stage bootloader -> second-stage bootloader initializes DRAM, clocks and safety mechanisms -> hypervisor starts -> safety island/real-time cores start their safety software -> guest operating systems start in a defined order. Renesas' published flow shows the security CPU running the first IPL, then second IPLs for the Cortex-R52 safety/real-time cores, followed by FreeRTOS/AUTOSAR on real-time cores and Linux on application cores ([Renesas SDK overview](https://www.renesas.com/en/document/mas/sdk-sdk-overview-sdk-v4250)).
- **Secure boot vs measured/authenticated boot.** EVITA-class HSMs support secure boot (firmware verified before execution) and measured-boot/attestation variants ([AUTOSAR Security Overview](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf), [EVITA project](https://evita-project.org/Publications/WG11.pdf)). Failures must lead to a defined recovery or fail-safe behavior rather than silent continuation (assumption: project-specific policy).

## 3. Hypervisor and Mixed-Criticality Partitioning

A Type 1 hypervisor runs directly on the SoC application cores and creates virtual machines with isolated CPU, memory and device access ([QNX Hypervisor](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety), [OpenSynergy case study](https://armkeil.blob.core.windows.net/developer/Files/pdf/case-study/opensynergy-fusa-case-study.pdf)).

| Partition (typical) | Typical OS / runtime | Criticality | Notes and public examples |
|---|---|---|---|
| Infotainment / QM guest | Android Automotive OS or Linux | QM | Audi E3 1.2 infotainment is based on Android Automotive OS ([Audi](https://www.audi.com/en/media-releases/a-technological-leap-for-electric-mobility-the-premium-platform-electric-and-the-e3-12-electronic-architecture-15954)); Android + ASIL-B cluster + ADAS demonstrated on Snapdragon Ride Flex with a Type 1 hypervisor ([Red Hat/DXC](https://www.redhat.com/en/blog/one-soc-two-worlds-zero-compromise-how-red-hat-vehicle-operating-system-and-dxc-amber-come-together-mixed-criticality-software-defined-vehicle-solution)) |
| Cluster / safety HMI | QNX OS for Safety or Linux with safety hardening | ASIL A/B (typically) | Qualcomm's onQ article describes QM, ASIL-B and ASIL-D workloads coexisting with a safe hypervisor supporting Linux, Android and QNX ([Qualcomm](https://www.qualcomm.com/news/onq/2023/01/snapdragon-ride-flex-soc-central-compute-solution-bringing-software-defined-vehicle-vision-to-reality)) |
| ADAS / automated driving | QNX, Linux or AUTOSAR Adaptive | ASIL B to ASIL D | NVIDIA DRIVE Thor marketing describes running Linux, QNX and Android concurrently with domain isolation ([NVIDIA blog](https://blogs.nvidia.com/blog/drive-thor/)); a technical paper on a DRIVE Thor platform describes QNX Safety OS on the main cluster with AUTOSAR Classic on the safety island and a Renesas safety MCU ([Yao 2026, DRIVE Thor functional safety paper](https://computing.hit.edu.cn/_upload/article/files/e6/09/af6342bf4a04b4424067230d1610/b5c339c5-f97e-4d1b-b98f-e56695edb3da.pdf)) |
| Real-time vehicle control / safety supervision | AUTOSAR Classic on lockstep real-time cores from the safety island, or a companion MCU | ASIL D | Qualcomm states the ASIL-D safety island hosts AUTOSAR Classic system-level safety functions ([Qualcomm](https://www.qualcomm.com/news/onq/2023/01/snapdragon-ride-flex-soc-central-compute-solution-bringing-software-defined-vehicle-vision-to-reality)); NVIDIA provides AUTOSAR MCALs/CDDs and safety services on the Functional Safety Island ([NVIDIA DriveOS guide](https://developer.nvidia.com/docs/drive/drive-os/7.2.5/public/drive-os-migration-guide/fsissp_changes.html)); NXP S32N55 isolates integrated ECUs with core-to-pin resources, per-ECU reset and an XRDC firewall ([NXP](https://www.nxp.com/docs/en/fact-sheet/S32N55FS.pdf)) |

**Isolation mechanisms.**

- **Software:** hypervisor spatial partitioning (second-stage translation, memory protection, device assignment) and temporal partitioning (schedulers, bounded latency, interrupt routing) ([QNX product brief](https://qnx.software/content/dam/qnx-xwalk/pdf/product-briefs/qnx-hypervisor-for-safety-8-product-brief.pdf), [OpenSynergy case study](https://armkeil.blob.core.windows.net/developer/Files/pdf/case-study/opensynergy-fusa-case-study.pdf)). QNX Hypervisor for Safety is pre-certified to ISO 26262 ASIL D by TÜV Rheinland ([QNX](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety)); OpenSynergy's COQOS Hypervisor was assessed for ISO 26262 up to ASIL B and used in a production multi-display cockpit ([Arm case study](https://armkeil.blob.core.windows.net/developer/Files/pdf/case-study/opensynergy-fusa-case-study.pdf), [Renesas](https://www.renesas.com/en/about/press-room/renesas-and-opensynergy-adopted-parrot-faurecia-automotive-s-safe-multi-display-cockpit)).
- **Hardware:** Arm Cortex-R52/R52+ dual-core lockstep and split-lock configurations; Cortex-A720AE split, hybrid (ASIL B with transient fault protection and software test libraries) and lock (ASIL D) modes ([Arm](https://www.arm.com/products/silicon-ip-cpu/cortex-a/cortex-a720ae), [Arm product brief](https://armkeil.blob.core.windows.net/developer/Files/pdf/product-brief/arm-cortex-a720ae-product-brief.pdf)); NXP XRDC resource domains ([NXP](https://community.nxp.com/t5/NXP-Tech-Blog/A-Walk-Around-the-S32N55-Vehicle-Super-Integration-Processor/ba-p/1845244?profile.language=en)); Renesas Region ID, memory protection and QoS-based hardware FFI (vendor claims) ([Renesas](https://www.renesas.com/en/blogs/advance-development-centralized-car-compute-and-sdv-architectures-r-car-gen-5-soc)).
- **Safety island and companion MCU:** the safety island monitors the SoC, collects faults, runs watchdog services and can reset or safe-state partitions; the companion MCU controls SoC power/reset, monitors an error pin and keeps the vehicle interface alive when the SoC fails ([arXiv:2307.11940](https://arxiv.org/abs/2307.11940), [NVIDIA DriveOS guide](https://developer.nvidia.com/docs/drive/drive-os/7.2.5/public/drive-os-migration-guide/fsissp_changes.html), [Yao 2026](https://computing.hit.edu.cn/_upload/article/files/e6/09/af6342bf4a04b4424067230d1610/b5c339c5-f97e-4d1b-b98f-e56695edb3da.pdf)).
- **Inter-partition communication:** virtio virtual devices and shared display/GPU virtualization are used so guests share hardware without direct uncontrolled access ([OpenSynergy case study](https://armkeil.blob.core.windows.net/developer/Files/pdf/case-study/opensynergy-fusa-case-study.pdf), [Renesas press kit](https://presse.hbi.de/pub/Renesas/Presskits/electronica2024/R-Car_X5H_Press_Conf_Presentation_final2.pdf)).

**Vendor caveat.** Renesas argues that software methods alone such as hypervisors cannot guarantee full freedom from interference and that hardware measures are needed (vendor position) ([Renesas](https://www.renesas.com/en/about/newsroom/renesas-unveils-industry-s-first-automotive-multi-domain-soc-built-3-nm-process-technology)). Whatever the product mix, ISO 26262 requires a system-level FFI argument, not just a hypervisor certificate ([ISO 26262 Academy](https://iso26262.academy/features/concepts/hypervisors-mixed-criticality)).

## 4. Operating Systems and Platform Frameworks

| OS / framework | Typical role on the HPC | Key facts | Sources |
|---|---|---|---|
| Android Automotive OS | Infotainment, navigation, app ecosystem | Used for Audi E3 1.2 infotainment; Android Automotive OS + ASIL-B cluster + ADAS demonstrated on Snapdragon Ride Flex with a Type 1 hypervisor | [Audi](https://www.audi.com/en/media-releases/a-technological-leap-for-electric-mobility-the-premium-platform-electric-and-the-e3-12-electronic-architecture-15954), [Red Hat/DXC](https://www.redhat.com/en/blog/one-soc-two-worlds-zero-compromise-how-red-hat-vehicle-operating-system-and-dxc-amber-come-together-mixed-criticality-software-defined-vehicle-solution) |
| Linux | General-purpose guest, ADAS/cockpit services, container host | Listed among supported mixed-criticality guests; base for SOAFEE EWAOL reference implementation | [NVIDIA blog](https://blogs.nvidia.com/blog/drive-thor/), [SOAFEE architecture](https://architecture.docs.soafee.io/en/latest/contents/architecture.html) |
| QNX OS for Safety | Safety-relevant real-time guest or host | Microkernel OS; QNX Hypervisor for Safety built on it; used on DRIVE Thor platforms per technical paper | [QNX](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety), [Yao 2026](https://computing.hit.edu.cn/_upload/article/files/e6/09/af6342bf4a04b4424067230d1610/b5c339c5-f97e-4d1b-b98f-e56695edb3da.pdf) |
| AUTOSAR Adaptive Platform | Service-oriented middleware and application runtime on POSIX OS | Functional clusters include Execution Management, State Management, Diagnostic Management, Platform Health Management, Update and Configuration Management; V-UCM coordinates vehicle-level campaigns | [AUTOSAR AP](https://www.autosar.org/standards/adaptive-platform), [AP software architecture](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf), [V-UCM](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf) |
| AUTOSAR Classic Platform | Safety island, real-time cores and companion safety MCUs | OS, RTE, BSW and MCAL with watchdog and E2E protection; Qualcomm places AUTOSAR Classic safety functions on the ASIL-D safety island; NVIDIA delivers MCALs/CDDs on the Functional Safety Island | [Qualcomm/onQ](https://www.qualcomm.com/news/onq/2023/01/snapdragon-ride-flex-soc-central-compute-solution-bringing-software-defined-vehicle-vision-to-reality), [NVIDIA DriveOS guide](https://developer.nvidia.com/docs/drive/drive-os/7.2.5/public/drive-os-migration-guide/fsissp_changes.html), [Yao 2026](https://computing.hit.edu.cn/_upload/article/files/e6/09/af6342bf4a04b4424067230d1610/b5c339c5-f97e-4d1b-b98f-e56695edb3da.pdf) |
| SOAFEE / cloud-native stack | Cloud-to-vehicle parity, containerized mixed-criticality workloads | Defines OCI-compliant container engine/runtime, Kubernetes-compatible orchestration and EWAOL reference implementation | [SOAFEE architecture](https://architecture.docs.soafee.io/en/latest/contents/architecture.html), [SOAFEE about](https://www.soafee.io/about-soafee) |

**Service communication.** ZVEI notes that HPCs and zone controllers are linked by bus systems supporting service-oriented communication, high bandwidth or DDS ([ZVEI](https://www.zvei.org/fileadmin/user_upload/Presse_und_Medien/Publikationen/2026/Juni/Whitepaper_Neue_E-E-Architektur/2026-06-23_Whitepaper_-_New_EE_Architecture.pdf)). AUTOSAR Adaptive applications use ara::com services; cross-partition communication on the SoC uses shared memory and virtual devices (for example, NVIDIA's FSI and application cluster communicate over a shared DRAM carveout) ([NVIDIA DriveOS guide](https://developer.nvidia.com/docs/drive/drive-os/7.2.5/public/drive-os-migration-guide/fsissp_changes.html)).

## 5. Update and Configuration Management

- **Adaptive side.** UCM installs, updates and removes software clusters and keeps an inventory; V-UCM receives packages from the backend or diagnostic tool, parses vehicle packages, streams them to target UCMs, orchestrates activation and rollback, and coordinates the campaign across in-vehicle UCMs ([AUTOSAR V-UCM](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf)).
- **Classic and real-time side.** AUTOSAR FOTA installs new software into an inactive partition in the background while the vehicle is operating, verifies authenticity and integrity, requires a vehicle safe state (standstill, engine off, parking brake applied) for activation, keeps the previous software and supports rollback and A/B partition switching ([AUTOSAR FOTA](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_EXP_FirmwareOverTheAir.pdf)).
- **Regulation.** **Normative** UNECE R156 requires a software update management system, protection of update authenticity and integrity, software identification, documentation and specific OTA provisions ([UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update)); ISO 24089 covers software update engineering ([ISO 24089](https://www.iso.org/standard/77796.html)).
- **OEM practice.** Audi buffers the complete package, validates checksums and certificates, and installs only when the vehicle is stationary ([Audi](https://www.audi.com/en/media-releases/the-new-audi-e3-12-electronic-architecture-brings-vorsprung-durch-technik-to-life-15925)). Mercedes-Benz states the new CLA can receive over-the-air updates of the entire vehicle software, including driving assistance systems ([Mercedes-Benz Media](https://media.mercedes-benz.com/en/press-kit/512dd185-9ea7-49cb-89b5-c24a2be1b257/article/864f744f-0589-41e3-ad39-bc20c057ec4d)).
- **Lifecycle orchestration.** State Management triggers Function Group transitions and Execution Management starts/stops processes accordingly; updates and safe states must be coordinated across hypervisor, VMs, safety island and companion MCU ([AUTOSAR AP](https://www.autosar.org/standards/adaptive-platform), [AUTOSAR AP software architecture](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf)).

## 6. Cross-Cutting Safety, Security, and Diagnostics

- **Safety:** safety island supervision and platform health management detect failures; Execution Management and State Management control restart, degraded or safe-state behavior; E2E protection covers communication; the system safety case must show freedom from interference between QM and ASIL partitions ([AUTOSAR AP software architecture](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf), [ISO 26262 Academy](https://iso26262.academy/features/concepts/hypervisors-mixed-criticality), [arXiv:2307.11940](https://arxiv.org/abs/2307.11940), [ISO 26262-1:2018](https://www.iso.org/standard/68383.html)). ADAS/AI performance limitations fall under ISO 21448 SOTIF (assumption: function-specific analysis required).
- **Security:** root of trust and secure boot from the HSM, key management and crypto services, identity and access management, secure on-board communication, debug protection and authenticated diagnostics/updates. **Normative** context: UNECE R155 cybersecurity management system ([UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security)); engineering context: ISO/SAE 21434 ([ISO](https://www.iso.org/standard/70918.html)); AUTOSAR's security overview describes HSM, SHE and TPM hardware trust anchors (HSMs are often EVITA-based) and secure boot ([AUTOSAR Security Overview](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf)).
- **Diagnostics:** UDS (ISO 14229-1:2026) over DoIP (ISO 13400-2:2025) is the Ethernet-based diagnostic path; DoIP includes routing to vehicle sub-components and optional TLS/firewall features ([ISO 14229-1](https://www.iso.org/standard/87962.html), [ISO 13400-2](https://www.iso.org/standard/13400-2)). On the HPC, AUTOSAR Adaptive Diagnostic Management and Classic Dem/Dcm serve the tester and store DTCs ([AUTOSAR AP software architecture](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf)).

## 7. Reality Cross-Check

| Claim | Reality / source | Notes |
|---|---|---|
| "One OS can host infotainment and safety functions on the HPC." | Mixed-criticality platforms run multiple OSes concurrently: Qualcomm describes QM, ASIL-B and ASIL-D workloads with Linux, Android, QNX and a safe hypervisor ([Qualcomm](https://www.qualcomm.com/news/onq/2023/01/snapdragon-ride-flex-soc-central-compute-solution-bringing-software-defined-vehicle-vision-to-reality)); NVIDIA DRIVE Thor marketing cites Linux, QNX and Android on one SoC ([NVIDIA blog](https://blogs.nvidia.com/blog/drive-thor/)); Audi uses Android Automotive for infotainment while safety functions are separate ([Audi](https://www.audi.com/en/media-releases/a-technological-leap-for-electric-mobility-the-premium-platform-electric-and-the-e3-12-electronic-architecture-15954)). | accessed 2026-12-25. Partitioning is by design, not a single monolithic OS. |
| "Hypervisor certification proves the HPC is safe." | QNX Hypervisor for Safety is pre-certified to ISO 26262 ASIL D ([QNX](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety)), but Renesas states hardware measures are needed in addition to software isolation ([Renesas](https://www.renesas.com/en/about/newsroom/renesas-unveils-industry-s-first-automotive-multi-domain-soc-built-3-nm-process-technology)) and ISO 26262 requires a system FFI argument ([ISO 26262 Academy](https://iso26262.academy/features/concepts/hypervisors-mixed-criticality)). | accessed 2026-12-25. Component certificates are inputs; the OEM safety case covers system integration. |
| "AUTOSAR Adaptive replaces AUTOSAR Classic on HPCs." | Qualcomm places AUTOSAR Classic system-level safety functions on the ASIL-D safety island while also supporting rich OSes ([Qualcomm](https://www.qualcomm.com/news/onq/2023/01/snapdragon-ride-flex-soc-central-compute-solution-bringing-software-defined-vehicle-vision-to-reality)); NVIDIA provides AUTOSAR MCALs/CDDs on the Functional Safety Island ([NVIDIA DriveOS guide](https://developer.nvidia.com/docs/drive/drive-os/7.2.5/public/drive-os-migration-guide/fsissp_changes.html)); NXP describes a lockstep Cortex-M7 system manager and real-time Cortex-R52 cores on S32N55 ([NXP](https://www.nxp.com/docs/en/fact-sheet/S32N55FS.pdf)). | accessed 2026-12-25. Classic and Adaptive coexist on different cores/partitions; Adaptive serves the POSIX/service world, Classic serves deterministic safety and vehicle-interface functions. |
| "An HPC OTA update is a single-device flash." | AUTOSAR FOTA keeps the previous software, requires a safe vehicle state for activation and defines rollback ([AUTOSAR FOTA](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_EXP_FirmwareOverTheAir.pdf)); UNECE R156 requires an audited software update management system ([UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update)); Audi only installs while stationary ([Audi](https://www.audi.com/en/media-releases/the-new-audi-e3-12-electronic-architecture-brings-vorsprung-durch-technik-to-life-15925)). | accessed 2026-12-25. Version consistency across VM, hypervisor, safety island and edge ECUs is the hard part. |
| "SOAFEE containers are already the production standard on HPCs." | SOAFEE specifies OCI-compliant container runtime and Kubernetes-compatible orchestration plus the EWAOL reference implementation ([SOAFEE architecture](https://architecture.docs.soafee.io/en/latest/contents/architecture.html)); Renesas/Arm and other vendors participate, but public evidence of volume production HPCs running containerized safety workloads is limited (assumption based on available public sources). | accessed 2026-12-25. Treat SOAFEE as an emerging standardized framework, not a universal production baseline. |

## References

All URLs accessed 2026-12-25.

1. [AUTOSAR - Adaptive Platform](https://www.autosar.org/standards/adaptive-platform)
2. [AUTOSAR - Explanation of Adaptive Platform Software Architecture, R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf)
3. [AUTOSAR - Specification of Vehicle Update and Configuration Management, R26-11](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf)
4. [AUTOSAR - Explanation of Firmware Over-The-Air, Classic Platform R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_EXP_FirmwareOverTheAir.pdf)
5. [AUTOSAR - Explanation of Security Overview, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf)
6. [QNX - QNX Hypervisor and Hypervisor for Safety](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety)
7. [QNX - QNX Hypervisor for Safety 8.0 product brief](https://qnx.software/content/dam/qnx-xwalk/pdf/product-briefs/qnx-hypervisor-for-safety-8-product-brief.pdf)
8. [Arm - OpenSynergy case study: COQOS Hypervisor SDK](https://armkeil.blob.core.windows.net/developer/Files/pdf/case-study/opensynergy-fusa-case-study.pdf)
9. [Renesas - Renesas and OpenSynergy adopted by Parrot Faurecia Automotive's safe multi-display cockpit (2018)](https://www.renesas.com/en/about/press-room/renesas-and-opensynergy-adopted-parrot-faurecia-automotive-s-safe-multi-display-cockpit)
10. [Qualcomm - Snapdragon Ride Flex SoC: The central compute solution (2023-01-04)](https://www.qualcomm.com/news/onq/2023/01/snapdragon-ride-flex-soc-central-compute-solution-bringing-software-defined-vehicle-vision-to-reality)
11. [Red Hat - One SoC. Two worlds. Zero compromise (2026-10-14)](https://www.redhat.com/en/blog/one-soc-two-worlds-zero-compromise-how-red-hat-vehicle-operating-system-and-dxc-amber-come-together-mixed-criticality-software-defined-vehicle-solution)
12. [NVIDIA Blog - DRIVE Thor Unites AV and Cockpit on a Single SoC](https://blogs.nvidia.com/blog/drive-thor/)
13. [NVIDIA - DRIVE OS 7 Migration Guide: FSI and Safety Services Package changes](https://developer.nvidia.com/docs/drive/drive-os/7.2.5/public/drive-os-migration-guide/fsissp_changes.html)
14. [NVIDIA - Thor Series System-on-Chip specification v1.1 (2025-11-19)](https://cdck-file-uploads-global.s3.dualstack.us-west-2.amazonaws.com/nvidia/original/4X/a/0/8/a0808d84bcb2524b5ee54ddea208b294887cd42e.pdf)
15. [NXP Tech Blog - A Walk Around the S32N55 Vehicle Super-Integration Processor Block Diagram (2024-04-11)](https://community.nxp.com/t5/NXP-Tech-Blog/A-Walk-Around-the-S32N55-Vehicle-Super-Integration-Processor/ba-p/1845244?profile.language=en)
16. [NXP - S32N55 Vehicle Super-Integration Processor Factsheet](https://www.nxp.com/docs/en/fact-sheet/S32N55FS.pdf)
17. [Renesas - Renesas Unveils Industry's First Automotive Multi-Domain SoC Built with 3-nm Process Technology (2024-11-13)](https://www.renesas.com/en/about/newsroom/renesas-unveils-industry-s-first-automotive-multi-domain-soc-built-3-nm-process-technology)
18. [Renesas - Advance the Development of Centralized Car Compute and SDV Architectures with R-Car Gen 5 SoC](https://www.renesas.com/en/blogs/advance-development-centralized-car-compute-and-sdv-architectures-r-car-gen-5-soc)
19. [Renesas - R-Car X5H Electronica 2024 press conference presentation](https://presse.hbi.de/pub/Renesas/Presskits/electronica2024/R-Car_X5H_Press_Conf_Presentation_final2.pdf)
20. [Renesas - Overview of R-Car Gen5 SDK Ver.4.25.0](https://www.renesas.com/en/document/mas/sdk-sdk-overview-sdk-v4250)
21. [Arm - Cortex-A720AE](https://www.arm.com/products/silicon-ip-cpu/cortex-a/cortex-a720ae)
22. [Arm - Cortex-A720AE product brief](https://armkeil.blob.core.windows.net/developer/Files/pdf/product-brief/arm-cortex-a720ae-product-brief.pdf)
23. [Yao Hang - Functional safety design and application of DRIVE Thor advanced driver assistance platform (2026)](https://computing.hit.edu.cn/_upload/article/files/e6/09/af6342bf4a04b4424067230d1610/b5c339c5-f97e-4d1b-b98f-e56695edb3da.pdf)
24. [Abella et al. - Envisioning a Safety Island to Enable HPC Devices in Safety-Critical Domains (arXiv:2307.11940, 2023)](https://arxiv.org/abs/2307.11940)
25. [ISO 26262 Academy - Hypervisors and mixed-criticality systems](https://iso26262.academy/features/concepts/hypervisors-mixed-criticality)
26. [ISO - ISO 26262-1:2018 Road vehicles - Functional safety](https://www.iso.org/standard/68383.html)
27. [ISO - ISO/SAE 21434:2021 Road vehicles - Cybersecurity engineering](https://www.iso.org/standard/70918.html)
28. [ISO - ISO 24089:2023 Road vehicles - Software update engineering](https://www.iso.org/standard/77796.html)
29. [ISO - ISO 14229-1:2026 Unified diagnostic services, application layer](https://www.iso.org/standard/87962.html)
30. [ISO - ISO 13400-2:2025 Diagnostic communication over Internet Protocol, transport protocol and network layer services](https://www.iso.org/standard/13400-2)
31. [UNECE - UN Regulation No. 156: Software update and software update management system](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update)
32. [UNECE - UN Regulation No. 155: Cyber security and cyber security management system](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security)
33. [Audi - A technological leap for electric mobility: the Premium Platform Electric and the E3 1.2 electronic architecture (2024-03-18)](https://www.audi.com/en/media-releases/a-technological-leap-for-electric-mobility-the-premium-platform-electric-and-the-e3-12-electronic-architecture-15954)
34. [Audi - The new Audi E3 1.2 electronic architecture brings Vorsprung durch Technik to life (2024-03-18)](https://www.audi.com/en/media-releases/the-new-audi-e3-12-electronic-architecture-brings-vorsprung-durch-technik-to-life-15925)
35. [Mercedes-Benz Media - The all-new Mercedes-Benz CLA: the Mercedes-Benz Operating System and driving assistance systems](https://media.mercedes-benz.com/en/press-kit/512dd185-9ea7-49cb-89b5-c24a2be1b257/article/864f744f-0589-41e3-ad39-bc20c057ec4d)
36. [SOAFEE - Architecture documentation](https://architecture.docs.soafee.io/en/latest/contents/architecture.html)
37. [SOAFEE - About SOAFEE](https://www.soafee.io/about-soafee)
38. [EVITA project - Design, Implementation, and Evaluation of a Vehicular Hardware Security Module (2011)](https://evita-project.org/Publications/WG11.pdf)
39. [ZVEI - New E/E Vehicle Architecture whitepaper (2026-06)](https://www.zvei.org/fileadmin/user_upload/Presse_und_Medien/Publikationen/2026/Juni/Whitepaper_Neue_E-E-Architektur/2026-06-23_Whitepaper_-_New_EE_Architecture.pdf)
