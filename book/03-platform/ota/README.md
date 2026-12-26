# OTA Software Update Platform

Over-the-air (OTA) software updates move a validated, signed software package from an OEM backend to one or more ECUs in a vehicle and activate it under controlled conditions. This page treats OTA as a platform domain: backend campaign system, connectivity path, on-vehicle update master, target ECU update agents (AUTOSAR UCM/V-UCM, Classic FOTA and flash bootloaders, Android A/B slots), and the evidence required by UNECE R156 (Software Update Management System, SUMS), UNECE R155 (Cyber Security Management System, CSMS), ISO 24089:2023 and ISO/SAE 21434:2021.

Companion page: [OTA update lifecycle](update-lifecycle.md) (phase-by-phase activities, state machines, preconditions, failure handling). Evidence labels follow [Notation and conventions](../../00-front-matter/notation-and-conventions.md): **Normative**, **Vendor**, **Assumption**, *(illustrative)*.

## 1. Domain Scope and Boundaries

### 1.1 What this domain owns

- **Campaign definition and governance** - update content, target vehicle selection by VIN and configuration, staged rollout waves, pause and abort criteria, approval records and audit trail.
- **Package engineering and signing** - software packages, vehicle packages, delta packages, manifests, hashes, signatures and signing-key usage (with the cybersecurity organisation).
- **Distribution** - backend notification or offer, download over cellular or Wi-Fi, resumable transfer, integrity verification and on-vehicle staging.
- **On-vehicle update orchestration** - the OTA master / update manager role: inventory collection, compatibility and dependency checks, distribution to targets, precondition gating, activation sequencing, commit or rollback, result reporting.
- **Target-side update execution** - defined by each target platform: AUTOSAR Adaptive UCM, Classic flash bootloader or FOTA, Android A/B or virtual A/B slots.
- **Software inventory and RXSWIN bookkeeping** - installed software versions with integrity validation data, the auditable register and OBD-readable identifiers.
- **User interaction for updates** - pre-update information and consent, scheduling, progress, post-update success or failure notice.
- **SUMS and CSMS evidence** - per-update records, targeting and compatibility evidence, verification and validation confirmation, and security monitoring hooks.

### 1.2 What this domain does not own

- **Connectivity transport** - modem, eSIM, cellular and Wi-Fi attachment, TLS transport and the hand-off to the vehicle update manager belong to the [connectivity domain](../../02-domains/connectivity/README.md); the OTA platform owns campaign execution and policy.
- **Functional software development, calibration and variant coding** - OTA delivers what release engineering builds. AUTOSAR UCM does not cover calibration or variant coding that does not change a software version; such a change requires a software package and produces a new Software Cluster version ([AUTOSAR EXP PlatformDesign R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf), 13.1).
- **Base platform** - OS and hypervisor, middleware services and diagnostic stacks are owned by [OS and hypervisor](../os-and-hypervisor/README.md), [middleware](../middleware/README.md) and [diagnostics](../diagnostics/README.md); OTA uses them.
- **CSMS operations and homologation sign-off** - security monitoring, incident response and type-approval decisions sit with the manufacturer's cybersecurity and compliance functions; OTA supplies evidence.
- **Functional safety of updated functions** - the function owner keeps the ISO 26262 safety case; OTA must preserve it.

### 1.3 Operating conditions that shape the domain

- **Download vs installation and activation.** Downloading a package may run while the vehicle is driven if it cannot affect safety ([UNECE R156](https://eur-lex.europa.eu/eli/reg/2021/388/oj/eng), 00 series para 7.1.4.1, renumbered 7.1.5.1 by the 01 series). Writing an inactive partition can also happen in the background while driving: AUTOSAR Classic FOTA programs the new software over several driving cycles while the current software keeps running ([AUTOSAR CP EXP FOTA](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_EXP_FirmwareOverTheAir.pdf), 1). Activation must happen in a safe vehicle state.
- **Safe state and standstill.** Where execution may affect safety, the manufacturer must show that the update runs only in a state where it can be executed safely (R156 7.2.2.1.3). If execution while driving may not be safe, the vehicle must be prevented from being driven and the driver must not be able to use functions that would affect safety or the update (R156 7.2.2.3). AUTOSAR CP FOTA names "stand-still, engine off and applied parking brake" as an example vehicle safe state ([AUTOSAR CP EXP FOTA](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_EXP_FirmwareOverTheAir.pdf), 1).
- **Energy.** An update may execute only when the vehicle has enough power to complete it, including a possible recovery to the previous version or into a safe state (R156 7.2.2.1.2).
- **Connectivity and time windows.** Downloads must survive interruption and may be scheduled overnight; users can defer or schedule installation (see OEM examples in section 5.4.4).
- **Memory and flash technology.** Staging needs space: A/B slots leave the running system untouched while the other slot is written ([AOSP A/B](https://source.android.com/docs/core/ota/ab)); Classic FOTA needs read-while-write flash and a second partition or external flash ([AUTOSAR CP EXP FOTA](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_EXP_FirmwareOverTheAir.pdf), 2.1).
- **User availability.** The user must be informed before execution and after completion (R156 7.2.2.2 and 7.2.2.4); some updates require a skilled person afterwards (R156 00 series para 7.1.4.2, renumbered 7.1.5.2 by the 01 series).

## 2. Typical ECUs, Sensors, Actuators, and Network Interfaces

OTA is a software and platform capability; state sensors, power sources and HMI appear as supporting elements rather than as update targets.

| Element | Type | Typical examples | Interfaces / networks |
|---|---|---|---|
| OEM update backend | Off-board platform service | Campaign manager, package repository and delta service, signing service with HSM, PKI, vehicle and software inventory, telemetry ingest | HTTPS/TLS to vehicles; internal APIs; HSM and PKI services |
| TCU / connectivity unit | ECU | Modem, eSIM, Wi-Fi client or hotspot, TLS, downloader with resume, AUTOSAR OTA Client or OEM agent | Cellular (LTE/5G), Wi-Fi, vehicle Ethernet to gateway or HPC ([connectivity domain](../../02-domains/connectivity/README.md)) |
| Central gateway / vehicle network | ECU | Routing between external-facing ECUs and vehicle buses, diagnostic routing, network and sleep management | Automotive Ethernet, CAN FD, LIN; DoIP and UDS routing ([diagnostics](../diagnostics/README.md)) |
| OTA master / update manager | ECU software role (on HPC, gateway or TCU) | AUTOSAR V-UCM or OEM update manager: vehicle package handling, target distribution, precondition gating, campaign state and rollback | Vehicle Ethernet, SOME/IP, DoIP and UDS to targets ([AUTOSAR SWS V-UCM](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf)) |
| Target HPC / Adaptive Machine | ECU | AUTOSAR UCM managing Software Clusters, State Management, A/B or recovery storage | Ethernet, SOME/IP; UCM PackageManagement service |
| Target Classic ECU | ECU | Flash bootloader or boot manager, optionally an AUTOSAR FOTA Handler, application and calibration data | CAN, CAN FD, LIN, FlexRay or Ethernet; UDS (ISO 14229-1) through Dcm ([Vector Flash Bootloader](https://cdn.vector.com/cms/content/products/Flash_Bootloader/Docs/FlashBootloader_ProductInformation_EN.pdf)) |
| Infotainment / cockpit ECU | ECU | Android Automotive or Linux update engine and A/B or virtual A/B slots | Ethernet, Wi-Fi; update packages from OTA master or local staging |
| Power and vehicle-state sources | Sensors / functions | 12 V battery sensor and battery management, HV battery management system, ignition or terminal status, standstill and park-brake state, charging state | CAN FD, Ethernet; summarised by a Vehicle State Manager or gateway |
| HMI and mobile app | HMI | In-vehicle display, mobile app, notifications, scheduling, release notes | In-vehicle HMI services, OEM cloud and app |

## 3. Core Functions and Subfunctions

| Function | Subfunctions | Owning ECU or entity (typical) | Safety relevance |
|---|---|---|---|
| Campaign management | Target selection by VIN and configuration, compatibility check, rollout waves, pause/resume/abort, campaign state and audit trail | Backend campaign manager; OTA master executes on vehicle | Process control (QM by default); must be controlled when it gates safety-related software |
| Package engineering and signing | Software and vehicle packages, manifests, delta generation, hashing, signing, optional encryption, duration and size metadata | Release engineering, OTA backend, HSM and PKI | Security-critical; safety impact is inherited from package content |
| Distribution | Offer, download, resume, CDN or mirror selection, rate limiting, package verification and staging | Backend, TCU, OTA master | QM for transport; integrity is security-critical |
| On-vehicle update orchestration | Vehicle package validation, inventory sync, dependency resolution, transfer to targets, sequencing, precondition gate, activation sync, commit, rollback, reporting | OTA master (V-UCM or OEM agent) | Safety-relevant when it updates ASIL-rated software; OTA logic is QM unless a safety mechanism depends on it **(assumption)** |
| Target update execution | Write inactive slot or flash, verify image, activate or reboot, health check, revert | UCM on Adaptive Machine; bootloader and FOTA Handler on Classic ECU; update engine on Android | Inherits ASIL of the updated function; boot and recovery code may be QM or safety-related per project |
| Version and RXSWIN inventory | Collect installed versions and integrity data, maintain auditable RXSWIN register, expose RXSWIN or versions via OBD | OTA platform, backend inventory, gateway | Legal and type-approval relevance (R156 7.2.1.2); QM |
| User interaction | Pre-update notice, consent, schedule, progress, success or failure notice, release notes | HMI, mobile app, OTA master | Legal requirement (R156 7.2.2.2, 7.2.2.4); safety-adjacent because it prevents use during an unsafe update |
| Security and trust | Signature verification, anti-rollback, TLS/mTLS, secure boot, key rotation and revocation, security logging | OTA master, target ECU security modules, backend security services | Security-critical (R155, ISO/SAE 21434) |
| Records and compliance evidence | Per-update documentation, campaign results, type-approval impact checks, authority-facing register | Backend and compliance functions | Compliance-critical; QM |

## 4. Software Platform Choices

The backend is normally a cloud-native service set (artifact repository, database, signing service and HSM, PKI, campaign engine, telemetry). Neither R156 nor ISO 24089 prescribes a specific technology or architecture; ISO 24089 explicitly does not prescribe technologies or solutions for software update engineering ([ISO 24089:2023](https://www.iso.org/standard/77796.html)).

| Platform / ECU class | Update agent or mechanism | Unit of update | Staging and rollback | Notes and sources |
|---|---|---|---|---|
| Backend | Campaign service, package repository, signing service, inventory, telemetry | Campaign, vehicle package, software package | Versioned artifacts; "rollback" means re-offering the previous version or a fix campaign | R156 SUMS processes; ISO 24089 infrastructure and campaign levels; repository roles in [MDPI MT-SOTA](https://www.mdpi.com/2076-3417/13/16/9397) |
| AUTOSAR Adaptive Platform (HPC, domain controller) | UCM (`ara::ucm`) per Adaptive Machine; V-UCM (formerly UCM Master) coordinates a vehicle campaign | Software Cluster / Software Package; a Vehicle Package spans targets | UCM atomic activation, `Rollback()` and `RevertProcessedSwPackages()`; A/B partitions or other backup; V-UCM campaign rollback | UCM also updates functional clusters and the OS; unit is the Software Cluster; not for calibration or variant coding that keeps the software version ([AUTOSAR RS UCM](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_RS_UpdateAndConfigurationManagement.pdf), [AUTOSAR SWS V-UCM](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf), [AUTOSAR EXP PlatformDesign](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf)) |
| AUTOSAR Classic Platform ECU | Flash bootloader and UDS Dcm (OEM-specific download spec); optional FOTA Handler (CDD) steered by a FOTA Master in the Adaptive Platform | OEM-defined image; UDS data chunks; partial or incremental updates possible | Inactive partition, prior software kept, ECU-internal or master-triggered rollback; bootloader verifies CRC or signature | [AUTOSAR CP EXP FOTA](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_EXP_FirmwareOverTheAir.pdf); FOTA Handler is a CDD, FOTA Master is realised in the Adaptive Platform; vendor bootloaders such as [Vector Flash Bootloader](https://cdn.vector.com/cms/content/products/Flash_Bootloader/Docs/FlashBootloader_ProductInformation_EN.pdf) |
| Android Automotive / Linux infotainment | `update_engine` or OEM update agent | Slot images or partition sets | Legacy A/B slots, or virtual A/B snapshots merged after a successful boot; dm-verity and boot-success marking | [AOSP A/B](https://source.android.com/docs/core/ota/ab), [AOSP virtual A/B](https://source.android.com/docs/core/ota/virtual_ab), [AOSP implement A/B](https://source.android.com/docs/core/ota/ab/ab_implement); Android automotive SDV uses non-virtual A/B ([AOSP SDV system updates](https://source.android.com/docs/automotive/sdv/workstreams/core/system-updates)) |
| TCU or gateway as OTA master | OTA Client toward backend plus V-UCM or OEM agent inside the vehicle | Vehicle package and campaigns | Buffers or streams packages; resumes after interruption; reports versions | [MDPI MT-SOTA](https://www.mdpi.com/2076-3417/13/16/9397) notes the OTA master usually resides in telematics or gateway modules; [AUTOSAR SWS V-UCM](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf) defines OTA Client and Backend roles |

Platform choices in practice:

- **Use Adaptive UCM/V-UCM when an Adaptive Machine is present.** UCM manages applications, functional clusters and the OS; V-UCM is the vehicle-level campaign coordinator and can stream to UCMs and to flashing adapters for Classic or proprietary ECUs ([AUTOSAR RS UCM](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_RS_UpdateAndConfigurationManagement.pdf), [AUTOSAR SWS V-UCM](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf)). V-UCM was split from the UCM specification in R23-11 and was formerly called UCM Master ([AUTOSAR Release Overview R23-11](https://www.autosar.org/fileadmin/standards/R23-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf); [AUTOSAR SWS V-UCM](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf), terminology). Only one V-UCM is allowed per vehicle (V-UCM constraint `SWS_VUCM_CONSTR_00018`).
- **Classic ECUs depend on the bootloader and memory layout.** There is no single standardised Classic A/B scheme; flash bootloaders, routine identifiers, memory layout and signature schemes are OEM- or supplier-specific ([AUTOSAR CP EXP FOTA](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_EXP_FirmwareOverTheAir.pdf); [Vector Flash Bootloader Technical Reference](https://cdn.vector.com/cms/content/products/Flash_Bootloader/Docs/Vector_Flash_Bootloader_Technical_Reference.pdf)). Many OEMs define their own download specification; the bootloader can be interrupted and re-flashed, and verifies the image by CRC or digital signature ([Vector Flash Bootloader](https://cdn.vector.com/cms/content/products/Flash_Bootloader/Docs/FlashBootloader_ProductInformation_EN.pdf)).
- **AUTOSAR FOTA Master sits in the Adaptive Platform.** AUTOSAR decided to place the FOTA Master (UCM-Master, now V-UCM) in the Adaptive Platform because those ECUs are more powerful, and it can steer Classic targets ([AUTOSAR CP EXP FOTA](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_EXP_FirmwareOverTheAir.pdf), 2.2). The Classic-side FOTA Handler is currently a Complex Device Driver (CDD) rather than a released BSW module, so project-specific integration is expected ([AUTOSAR CP EXP FOTA](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_EXP_FirmwareOverTheAir.pdf), 5.1.1).
- **Android and Linux HPCs use slot-based updates or UCM.** Android A/B is the reference "seamless" mechanism with fallback; virtual A/B reduces extra space by snapshotting and compressing the delta ([AOSP A/B](https://source.android.com/docs/core/ota/ab), [AOSP virtual A/B](https://source.android.com/docs/core/ota/virtual_ab)). An Adaptive Machine can instead be updated through UCM at Software Cluster granularity.

## 5. Safety, Security, Diagnostics, and Update Concerns

### 5.1 Safety

- **R156 vehicle-level OTA requirements.** The vehicle must be able to restore systems to their previous version after a failed or interrupted update or be placed into a safe state (7.2.2.1.1); updates may execute only with enough power to complete and recover (7.2.2.1.2); safety-affecting execution must happen only in a state where it can be executed safely (7.2.2.1.3). Where execution while driving may be unsafe, the vehicle must not be drivable and safety-relevant functions must be unavailable during execution (7.2.2.3). Preconditions must be met before execution (7.2.2.5). "Safe state" is defined as an operating mode after an item failure without an unreasonable level of risk (R156 2.7; see also [EUR-Lex R156](https://eur-lex.europa.eu/eli/reg/2021/388/oj/eng)).
- **ISO 26262 impact.** An update that changes ASIL-rated software must stay inside the ISO 26262 safety lifecycle: impact analysis decides which safety requirements, analyses and tests must be re-run before release ([ISO 26262-1:2018](https://www.iso.org/standard/68383.html) gives the vocabulary; process detail is in parts 2-9). The OTA platform itself is typically QM, unless a project relies on it as a safety mechanism **(assumption)**.
- **Safe activation and rollback.** AUTOSAR CP FOTA requires activation in a vehicle safe state and keeps the previous software for ECU-internal rollback; after rollback, ECU software and user data must match the pre-update state ([AUTOSAR CP EXP FOTA](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_EXP_FirmwareOverTheAir.pdf), 1, 5.2.1.4). V-UCM waits for safe conditions from a Vehicle State Manager before activation and can cancel and roll back a campaign ([AUTOSAR SWS V-UCM](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf)).
- **SOTIF.** Updates that change ADAS or automated-driving behaviour can invalidate assumptions behind an ISO 21448 (SOTIF) argument; treat SOTIF evidence as part of the release gate (engineering practice; see the [standards catalogue](../../08-standards/README.md)).
- **User-visible degradation.** During activation, vehicle functions may be unavailable; the user must be told which functions are affected and for how long (R156 7.2.2.2(c),(d)). Tesla, for example, states that the vehicle cannot be driven during the install phase and that some safety systems and door or window functions may be limited ([Tesla Software Updates](https://www.tesla.com/support/software-updates); [Tesla Model 3 Owner's Manual](https://www.tesla.com/ownersmanual/model3/en_us/GUID-A5A60CB3-7659-4B08-B2FD-AFD12C2D6EE1.html)).

### 5.2 Security

- **Regulatory frame.** UN R155 requires a certified Cyber Security Management System covering development, production and post-production (R155 7.2.2.1), continual monitoring including vehicles after first registration (7.2.2.4), a vehicle-type risk assessment that considers all Annex 5 Part A threats (7.3.3), and mitigations including relevant Annex 5 Part B and C measures (7.3.4) ([EUR-Lex R155](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng)). Annex 5 Part A lists update threats 12.1-12.4 and 13.1; Table B2 lists mitigations M16 "secure software update procedures shall be employed", M11 for protecting cryptographic keys of the software provider and M3 for back-end systems ([EUR-Lex R155](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng), Annex 5).
- **Engineering frame.** ISO/SAE 21434:2021 specifies cybersecurity risk management across concept, development, production, operation, maintenance and decommissioning; Clause 13 (operations and maintenance) covers cybersecurity incident response and updates, Clause 8 covers continual activities such as monitoring and vulnerability management, and Clause 15 defines TARA methods ([ISO/SAE 21434 preview](https://webstore.ansi.org/preview-pages/ISO/preview_ISO%2BSAE%2B21434-2021.pdf); [ISO](https://www.iso.org/standard/70918.html); [SAE](https://www.sae.org/standards/isosae21434-road-vehicles-cybersecurity-engineering)).
- **End-to-end trust, not only transport trust.** R156 requires authenticity and integrity of software updates to be protected so that compromise and invalid updates are reasonably prevented (7.2.1.1). A TLS channel protects only the download; the package and manifest must be verified at the OTA master and again at the target, because a compromised gateway, TCU or storage area is inside the threat model.
- **AUTOSAR mechanisms.** V-UCM authenticates the Vehicle Package at transfer exit and rejects unauthenticated packages, and must prevent processing of compromised Vehicle Packages (RS_UCM_00039); its specification notes that a stored Vehicle Package remains a tamper and information-disclosure target while the campaign runs ([AUTOSAR SWS V-UCM](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf)). The AUTOSAR update service interface exposes integrity errors such as `kPackageInconsistent`, `kPackageManifestInvalid` and `kAuthenticationFailed` ([AUTOSAR SWS V-UCM](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf)). These are platform controls that support, but do not replace, the manufacturer's CSMS.
- **Anti-rollback.** Rejecting older versions is needed against downgrade and replay attacks; AOSP records the most recent version in tamper-evident storage and refuses to boot if the image is lower, per partition ([AOSP Verify boot](https://source.android.com/docs/security/features/verifiedboot/verified-boot)); V-UCM reports `kOldVersion` when a package version is too old ([AUTOSAR SWS V-UCM](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf)). Legitimate rollback after a failed update and anti-rollback must be reconciled by an authorised recovery path **(design assumption)**.
- **Supply chain.** ISO 24089 can be applied across the supply chain, while R156 only addresses the OEM's compliance; the two are harmonised ([TÜV SÜD ISO 24089 interview](https://www.tuvsud.com/en/knowledge-hub/technical-updates/automotive-essentials/an-interview-with-christa-budke-about-the-new-standard-iso-24089)). ISO/SAE 21434 Clause 7 assigns cybersecurity responsibilities between customer and supplier ([ISO/SAE 21434 preview](https://webstore.ansi.org/preview-pages/ISO/preview_ISO%2BSAE%2B21434-2021.pdf)).
- **Resilient repositories.** An open automotive update framework such as Uptane distributes trust across a hierarchy of repositories and is designed so that compromise of servers or networks does not immediately yield arbitrary code acceptance (vendor/community claim; [Uptane](https://uptane.org/)). The MDPI threat model similarly treats the repositories, OTA master and ECUs as attack surfaces and includes spoofing, splicing and replay of old images ([MDPI MT-SOTA](https://www.mdpi.com/2076-3417/13/16/9397)).

| Threat or failure | Primary controls | Platform examples |
|---|---|---|
| Tampered package, manifest or image | End-to-end signature over package and manifest, keys in HSM, reject on verification failure | R156 7.2.1.1; R155 Annex 5 M16 and M11; V-UCM package authentication; Vector bootloader CRC or signature verification |
| Replay or downgrade to a vulnerable version | Anti-rollback counters in tamper-evident storage, version freshness checks | AOSP verified boot rollback protection; V-UCM `kOldVersion`; replay threat in MDPI threat model |
| Splicing or mix-and-match between ECUs or vehicles | Signed manifest binds image to ECU and vehicle; dependency and compatibility checks | MDPI threat model; V-UCM manifest authentication and `CheckPackageDependencies` |
| Compromised signing keys or backend | HSM, key separation and rotation, dual control, monitoring, repository hierarchy | R155 Annex 5 M11 and M3; Uptane repository hierarchy |
| Update server denial of service or outage | Backend controls and recovery, retries, mirrors and alternate download URIs, resumable downloads | R155 Annex 5 threat 13.1 and M3; V-UCM primary and secondary download URIs |
| Rogue V-UCM or unauthorised campaign | One V-UCM per vehicle, access control and identity management, signed vehicle packages | V-UCM uniqueness constraint; R155 Annex 5 access-control mitigations; ISO/SAE 21434 Clause 10 |

### 5.3 Diagnostics

- **UDS is the transfer and programming protocol for local and Classic flashing.** ISO 14229-1 defines the Unified Diagnostic Services; the 2020 Edition 3 added the Authentication service and security sub-layer, and has since been revised by ISO 14229-1:2026 ([ISO 14229-1:2020](https://www.iso.org/standard/72439.html)). Typical flashing sequences use `0x10` DiagnosticSessionControl (programming session), `0x27` SecurityAccess or `0x29` Authentication, `0x34` RequestDownload, `0x36` TransferData, `0x37` RequestTransferExit, `0x31` RoutineControl (erase, check), `0x11` ECUReset, `0x28` CommunicationControl, and `0x3E` TesterPresent; data can be read back with `0x22`, `0x23`, `0x2E` or `0x3D` ([ISO 14229-1:2020 preview](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+14229-1-2020.pdf)). Exact sequences are OEM-specific ([Vector Flash Bootloader Technical Reference](https://cdn.vector.com/cms/content/products/Flash_Bootloader/Docs/Vector_Flash_Bootloader_Technical_Reference.pdf)); service semantics are described in [UDS Services and Diagnostic Transports](../diagnostics/uds-services.md).
- **OTA is built on the same services.** AUTOSAR CP FOTA transfers data chunks through Dcm and UDS `TransferData`; the FOTA Handler reports status through ReadDataByIdentifier, WriteDataByIdentifier or RoutineControl ([AUTOSAR CP EXP FOTA](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_EXP_FirmwareOverTheAir.pdf), 5.2.1 and 5.2.3). V-UCM can update the complete vehicle over the air or by a diagnostic tester, using a Diagnostic Application and flashing adapters for non-Adaptive targets ([AUTOSAR SWS V-UCM](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf)).
- **Readable identities and records.** RXSWIN must be uniquely identifiable and easily readable in a standardised way at least via the OBD port; where RXSWINs are not held on the vehicle, the manufacturer declares software versions and keeps them readable on the vehicle ([UNECE R156](https://eur-lex.europa.eu/eli/reg/2021/388/oj/eng), 7.2.1.2.1-7.2.1.2.2). RXSWIN and software versions must be protected against unauthorised modification (7.2.1.2.3).
- **Fault reporting.** A failed or interrupted update should set a DTC and report the result to the OTA master and backend, alongside the user-visible success or failure notice required by R156 7.2.2.4 **(engineering practice)**. Diagnostic transport details (ISO-TP, DoIP) are covered in [Diagnostics platform](../diagnostics/README.md).

### 5.4 Update Concerns

#### 5.4.1 Packages, manifests and signatures

R156 requires the authenticity and integrity of software updates to be protected (R156 7.2.1.1), and the SUMS must be able to identify every initial and updated software version with its integrity validation data (R156 7.1.1.2 of the 00 series) and keep an auditable register per RXSWIN (R156 7.1.2.3). R155 Annex 5 Table B2 requires secure software update procedures (M16) and protection of the software provider's cryptographic keys (M11) ([EUR-Lex R155](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng)).

| Artifact | Scope | Typical content | Signed / verified where |
|---|---|---|---|
| Software Package | One target unit: a Software Cluster on Adaptive, an OEM-defined image on Classic | Payload, version and revision labels, action (add, update, remove), dependencies, hash, packager signature, download URI, sizes, estimated duration, delta applicability | Built by supplier or OEM; packager signature on the package; verified by V-UCM/UCM and, where supported, by the target bootloader or image verifier ([AUTOSAR SWS V-UCM](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf)) |
| Vehicle Package | One campaign for one vehicle | Manifest of target UCMs or ECUs, referenced Software Packages, orchestration and dependency rules, estimated and maximum duration, driver notification and approval flag, package signature | Issued and signed by the OEM; authenticated by V-UCM at transfer exit (`kAuthenticationFailed` on failure) ([AUTOSAR SWS V-UCM](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf)) |
| Delta package | One declared base version to one target version | Binary diff or patch plus metadata naming the base Software Cluster version | `DeltaPackageApplicableVersion` restricts it to that base; UCM/V-UCM or backend falls back to the full package otherwise ([AUTOSAR SWS V-UCM](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf); [AOSP implement A/B](https://source.android.com/docs/core/ota/ab/ab_implement)) |
| Transport envelope | Network transfer | Compressed or encrypted archive inside TLS | Protects the channel only; it does not replace end-to-end package signatures |

Design notes:

- **Signature verification does not replace compatibility and dependency checks.** V-UCM validates manifest signatures, checks dependencies and compatibility before processing, and the backend must confirm compatibility with the target vehicle's last known configuration before issuing (R156 7.1.1.7 of the 00 series, renumbered 7.1.1.8 by the 01 series).
- **Hash and signature algorithm choices are project-specific.** R156 and ISO 24089 do not prescribe cryptographic algorithms; select them with the CSMS and key-management strategy.
- **Manifests are structured data.** In AUTOSAR V-UCM, Vehicle Package and Software Package manifests are ARXML; non-ARXML manifests are rejected with `kPackageManifestInvalid` ([AUTOSAR SWS V-UCM](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf)).

#### 5.4.2 A/B partitions, delta updates and rollback

| Mechanism | How it works | Rollback path | Cost and constraint | Sources |
|---|---|---|---|---|
| Single-bank with flash bootloader | Bootloader starts first, checks for a valid application; erases and programs flash, optionally using a RAM flash driver; verifies CRC or signature; interrupted flashing can be restarted | Re-flash the previous image from an on-vehicle cache, OTA master or backend; may take seconds to minutes | No second slot, but the ECU or vehicle may be unusable during programming; bootloader must stay intact | [Vector Flash Bootloader](https://cdn.vector.com/cms/content/products/Flash_Bootloader/Docs/FlashBootloader_ProductInformation_EN.pdf); [Guissouma et al.](https://publikationen.bibliothek.kit.edu/1000085665/55661574) |
| A/B (dual-bank) slots | Run from the active slot, write and verify the inactive slot, mark it active, reboot, mark successful after boot verification; bootloader can switch back | Reboot into the old slot if boot or verification fails; instant compared with re-flashing | Roughly doubles flash for updated partitions and adds validation and bootloader logic; MCU and OS support varies | [AOSP A/B](https://source.android.com/docs/core/ota/ab); [AUTOSAR CP EXP FOTA](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_EXP_FirmwareOverTheAir.pdf); [Guissouma et al.](https://publikationen.bibliothek.kit.edu/1000085665/55661574) |
| Virtual A/B (Android 10+) | Writes the delta into a snapshot and merges it into the base partition after a successful boot; only bootloader partitions are duplicated | Automatic rollback if the new OS fails to boot; merge resumes after interruption | Minimises extra space; Android-specific copy-on-write format; compression cuts snapshot size by about 45% for full and about 55% for incremental OTAs | [AOSP virtual A/B](https://source.android.com/docs/core/ota/virtual_ab); [AOSP A/B](https://source.android.com/docs/core/ota/ab) |
| AUTOSAR Adaptive UCM and V-UCM | UCM processes and activates Software Clusters atomically; V-UCM sequences transfer, processing and activation and calls `Finish()` or `Rollback()` | UCM `Rollback()` and `RevertProcessedSwPackages()`; V-UCM rolls back activated or verifying clusters on entering `kCancelling`; `kRollingBackFailed` if a revert fails | Needs staging space and backup; relies on State Management and a Vehicle State Manager; one V-UCM per vehicle | [AUTOSAR RS UCM](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_RS_UpdateAndConfigurationManagement.pdf); [AUTOSAR SWS V-UCM](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf) |
| Delta (incremental) update | Transfers a diff against the exact installed base version and applies it to an inactive slot or staging buffer | Not a rollback mechanism by itself; rollback still needs the old image or slot | Smallest download when the base version matches; fragile against the wrong base or modified current slot; needs backend build matrix and extra test coverage | [AUTOSAR SWS V-UCM](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf); [AOSP implement A/B](https://source.android.com/docs/core/ota/ab/ab_implement); [Guissouma et al.](https://publikationen.bibliothek.kit.edu/1000085665/55661574); [MDPI MT-SOTA](https://www.mdpi.com/2076-3417/13/16/9397) |

Notes:

- **A/B "seamless" updates are the reference for fault tolerance.** AOSP states that A/B keeps the unused slot as a fallback so the system can roll back to the old slot if an error occurs during or immediately after an update, and that no partition used by the current slot should be updated ([AOSP A/B](https://source.android.com/docs/core/ota/ab)). After reboot, `update_verifier` runs the dm-verity integrity check before other services start and marks the boot successful only after it passes ([AOSP A/B](https://source.android.com/docs/core/ota/ab)).
- **A/B cost.** Dual-bank storage doubles the flash needed for updated partitions; Guissouma et al. note that A/B swap enables rollback at the price of doubled memory, while a replace approach needs a re-flash of the previous image ([Guissouma et al.](https://publikationen.bibliothek.kit.edu/1000085665/55661574)). On Classic MCUs, read-while-write flash and a second partition or external flash are prerequisites for the AUTOSAR FOTA concept ([AUTOSAR CP EXP FOTA](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_EXP_FirmwareOverTheAir.pdf), 2.1).
- **Delta updates depend on the base version.** AOSP warns that during incremental or delta updates the binary data from the current slot is used to generate the new slot, so any modification of the current slot may fail verification ([AOSP implement A/B](https://source.android.com/docs/core/ota/ab/ab_implement)); AUTOSAR models this with `DeltaPackageApplicableVersion` ([AUTOSAR SWS V-UCM](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf)).
- **Rollback is a first-class requirement.** R156 7.2.2.1.1 requires the vehicle to be able to restore systems to the previous version or enter a safe state after a failed or interrupted update. A/B fallback, UCM/V-UCM rollback and bootloader re-flashing are three implementation patterns; rollback must also restore user data to the pre-update state where the platform claims a full revert ([AUTOSAR CP EXP FOTA](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_EXP_FirmwareOverTheAir.pdf), 5.2.1.4).
- **Anti-rollback interacts with rollback.** Version counters that prevent downgrade (AOSP verified boot; V-UCM `kOldVersion`) must still allow an authorised recovery rollback after a failed update; this is a design decision to be documented in the TARA and safety case **(design assumption)**.

#### 5.4.3 Update coordination across ECUs

A modern vehicle update often spans several ECUs: an HPC with multiple Software Clusters, Classic ECUs, and an infotainment unit. Coordinate the "consistency set" - the ECUs whose software versions must stay compatible - rather than updating each ECU independently.

- **AUTOSAR V-UCM campaign model.** V-UCM (formerly UCM Master) receives packages from the backend or a diagnostic tool, parses the Vehicle Package, transfers or streams Software Packages to target UCMs or flashing adapters, and orchestrates processing, activation and eventual rollback; this sequence is a campaign ([AUTOSAR SWS V-UCM](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf)). V-UCM requirements include reporting vehicle-wide version information (RS_UCM_00033), recording action history (RS_UCM_00034), coordinating updates across multiple ECUs (RS_UCM_00035), ensuring it is safe to modify the vehicle (RS_UCM_00037), interacting with the driver (RS_UCM_00038) and preventing processing of compromised Vehicle Packages (RS_UCM_00039) ([AUTOSAR RS UCM](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_RS_UpdateAndConfigurationManagement.pdf)).
- **Campaign states.** V-UCM R26-11 defines `kIdle`, `kSyncing`, `kVehiclePackageTransferring`, `kSoftwarePackage_Transferring`, `kProcessing`, `kActivating`, `kVehicleChecking`, `kCancelling` and `kRollingBackFailed` ([AUTOSAR SWS V-UCM](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf)). On entering `kCancelling`, V-UCM shall roll back activated or verifying Software Clusters and revert processed packages on the participating UCMs; `kRollingBackFailed` means at least one UCM failed to revert ([AUTOSAR SWS V-UCM](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf)).
- **Dependencies and approval.** Dependency resolution can happen in V-UCM or in the backend; V-UCM checks vehicle-level dependencies, collects safety conditions from a Vehicle State Manager, and waits for driver approval when the Vehicle Package sets `ApprovalRequired` ([AUTOSAR SWS V-UCM](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf)). The Vehicle Package carries estimated and maximum campaign durations and the driver notification.
- **Classic plus Adaptive.** A FOTA Master in the Adaptive Platform caches images, handles inter-ECU dependencies and decides when activation happens, because a Classic target cannot see other ECUs' update status ([AUTOSAR CP EXP FOTA](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_EXP_FirmwareOverTheAir.pdf), 5.2.1 and 5.2.2). FOTA activation is centrally triggered once all affected ECUs have installed the new software in their inactive partitions.
- **Backend and vehicle split.** The backend decides *what* should be offered to which vehicle (target selection and compatibility); the vehicle decides *whether and when* it is safe to execute based on live state (standstill, power, driver approval, charging, active features). R156's user-information and preconditions requirements apply at the point of execution (R156 7.2.2.2, 7.2.2.5).

| Failure point in a multi-ECU campaign | Detection | Recovery action | Residual risk |
|---|---|---|---|
| One target rejects the package (manifest, signature, dependency) | V-UCM/UCM error codes (`kAuthenticationFailed`, `kPackageManifestInvalid`, `kPackageInconsistent`, `kPackageVersionIncompatible`) | Cancel campaign before activation; fix package or target list; re-offer | None if detected before activation; log and report |
| Power loss or bus interruption while writing inactive slots | Target bootloader or slot state, missing verify status | Resume transfer or re-flash; old slot still bootable | Update delayed; vehicle stays on old software |
| Activation succeeds on some ECUs and fails on others | V-UCM `kActivating`/`kVehicleChecking` status, per-target results | V-UCM enters `kCancelling`, calls `Rollback()` and `RevertProcessedSwPackages()`; if revert fails, `kRollingBackFailed` and safe state per R156 7.2.2.1.1 | Mixed versions until recovery; may need workshop service |
| Post-activation health check fails | V-UCM `CheckVehicle`/OEM checks, target self-test, DTCs | Roll back the consistency set; do not mark boot successful on A/B; block vehicle use if safety-relevant | Vehicle may be in a degraded safe state until rollback completes |
| Campaign cancelled by operator or user before activation | Backend or V-UCM command | UCM reverts processed packages; target partitions invalidated; report to backend | Staged data may need cleanup; no functional impact |

#### 5.4.4 Power, battery and precondition conditions

R156 requires sufficient power for the complete update including recovery (7.2.2.1.2), compliance with preconditions before execution (7.2.2.5), and safe execution only in a safe vehicle state (7.2.2.1.3). In practice the OTA master and the Vehicle State Manager evaluate a precondition set and defer or abort the campaign step when any condition is not met.

| Precondition | Typical source / owner | R156 or standard hook | Behaviour if not met |
|---|---|---|---|
| Vehicle standstill or parked, park brake applied, engine off for activation | Vehicle State Manager, brake and stability system, BCM, engine management | R156 7.2.2.1.3, 7.2.2.3, 7.2.2.5; AUTOSAR CP FOTA "safe state" example | Activation deferred; user notified; campaign waits or reschedules |
| Sufficient energy, including recovery reserve | 12 V battery sensor and battery management, BMS, DC/DC converter | R156 7.2.2.1.2 | Defer and request charging; abort before a destructive flash step if reserve is lost |
| Charging state consistent with installation | BMS, charger, OBC | Vendor practice, not prescribed by R156 | Tesla, for example, stops charging during the install phase and resumes afterwards ([Tesla Software Updates](https://www.tesla.com/support/software-updates)) |
| User informed and, where required, approval granted | HMI, mobile app | R156 7.2.2.2 and 7.2.2.4 | Show required information; wait for approval or a scheduled time |
| Compatibility and dependency check passed | Backend, V-UCM, UCM | R156 7.1.1 processes; V-UCM dependency checks | Do not offer, or cancel before processing; report mismatch |
| Skilled action available after installation, if needed | HMI, service process | R156 00 series 7.1.4.2 (renumbered 7.1.5.2 by the 01 series) | Block completion or activation until a skilled person is present or in control |
| Update-friendly vehicle mode (e.g. not in camping, pet or climate-hold mode) | HMI and vehicle state | Vendor practice | Defer installation; Tesla lists Keep Climate On, Pet Mode and Camp Mode as blocking installation ([Tesla Model 3 Owner's Manual](https://www.tesla.com/ownersmanual/model3/en_us/GUID-A5A60CB3-7659-4B08-B2FD-AFD12C2D6EE1.html)) |
| Adequate network and storage for download | TCU, OTA master | Not safety-related | Resume later; prefer Wi-Fi or a better connection |

Power design notes:

- **Energy budget.** Size the budget for download (if powered by the vehicle), verification, flash or slot write, activation, post-activation checks and a recovery reserve; R156 explicitly includes recovery energy. V-UCM Vehicle Packages carry an estimated and a maximum campaign duration so the vehicle can plan the keep-awake window ([AUTOSAR SWS V-UCM](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf)).
- **Public vendor examples show the pattern.**
  - Tesla: scheduled automatic installation at 2 a.m. requires the vehicle to be parked at its Home location with more than 10% energy remaining; the vehicle cannot be driven during installation; charging stops during installation ([Tesla Model 3 Owner's Manual](https://www.tesla.com/ownersmanual/model3/en_us/GUID-A5A60CB3-7659-4B08-B2FD-AFD12C2D6EE1.html)). Some updates take approximately 30 minutes and some "several hours" ([Tesla Software Updates](https://www.tesla.com/support/software-updates)). A Tesla service bulletin requires at least 10% state of charge and states that a degraded 12 V battery prevents software updates ([NHTSA Tesla Service Bulletin SB-20-00-001](https://static.nhtsa.gov/odi/tsbs/2020/MC-10172384-9999.pdf)).
  - BMW: with Remote Software Upgrade, medium to large upgrades need the vehicle parked for about 20 minutes (2020) ([BMW Group, 2020](https://www.bmwgroup.com/en/news/general/2020/upgrades.html)); downloads can go directly to the vehicle or through the BMW Connected app via home Wi-Fi and then synchronise ([BMW Group, 2020](https://www.bmwgroup.com/en/news/general/2020/upgrades.html)).
  - Ford: Power-Up updates install automatically where possible; updates that need a reboot can be scheduled at convenient times, for example overnight ([Ford Media Center, 2021](https://media.ford.com/content/fordmedia/feu/de/de/news/2021/05/140/_ford-power-up_--over-the-air-updates-fuer-die-kontinuierliche-a.html); [Autoweek](https://www.autoweek.com/news/technology/a36412171/ford-launches-new-software-updates-called-power-up/)).
- **Thresholds are OEM-specific.** Values other than the cited examples are calibrations that must be validated across battery age, temperature and vehicle state; do not reuse a single 12 V threshold across fleets without validation **(engineering assumption)**.

#### 5.4.5 Regulatory and legal compliance

| Instrument | Status and scope | OTA-relevant obligations | What the OTA platform must produce |
|---|---|---|---|
| UN R156, 00 series ([EUR-Lex 2021/388](https://eur-lex.europa.eu/eli/reg/2021/388/oj/eng)); 01 series in force 4 June 2026 ([C.N.237.2026](https://treaties.un.org/doc/Publication/CN/2026/CN.237.2026-Eng.pdf)) | UN type approval for software update and SUMS; a SUMS certificate is valid for a maximum of three years (6.6); existing vehicle type approvals do not lose validity when the certificate expires (6.10) | SUMS processes and records (7.1.1-7.1.2); protection against manipulation (7.1.3); OTA safety during driving and skilled-action gating (7.1.4 of the 00 series, 7.1.5 after renumbering); authenticity and integrity, RXSWIN (7.2.1); recovery, power, safe execution, user information, driving inhibition, preconditions (7.2.2) | SUMS documentation, target vehicle lists, compatibility assessments, signed packages, RXSWIN register, per-campaign results, recovery and precondition evidence |
| UN R155 ([EUR-Lex 2021/387](https://eur-lex.europa.eu/eli/reg/2021/387/oj/eng); Supplement 3 [EUR-Lex 2025/5](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng), in force 10 January 2025) | CSMS certificate valid for a maximum of three years (6.7); vehicle-type risk assessment and mitigations; monitoring and reporting | Secure update procedures and key protection (Annex 5 Table B2: M16, M11, M3); update threats 12.1-12.4 and 13.1 in risk assessment; continual monitoring (7.2.2.4); report at least annually or more often if relevant (7.4.1) | TARA inputs for the update path, security control evidence, monitoring and incident records, supplier risk evidence |
| ISO 24089:2023 + Amd 1:2024 ([ISO](https://www.iso.org/standard/77796.html)) | Voluntary engineering standard for software update engineering at organisational and project level; no technology prescription | Governance, project management, infrastructure, vehicle, package and campaign processes | Campaign plan, package records, configuration data, risk records, campaign completion records |
| ISO/SAE 21434:2021 ([ISO](https://www.iso.org/standard/70918.html)) | Voluntary cybersecurity engineering lifecycle for E/E systems | TARA (Clause 15), continual activities (Clause 8), operations and maintenance including incident response and updates (Clause 13) | Cybersecurity requirements and claims for the update path, validation evidence, monitoring and incident records |
| ISO 26262:2018 ([ISO 26262-1:2018](https://www.iso.org/standard/68383.html)) | Functional safety for road vehicle E/E systems | Impact analysis and re-verification when safety-related software changes; safety goals and safe states remain valid | Safety impact analysis, verification evidence, safe-state definition, confirmation measures |

Compliance notes:

- **R156 01 series (in force 4 June 2026) adds RXSWIN gating.** It inserts a new 7.1.1.3 requiring a process that assigns a dedicated RXSWIN to every UN Regulation No. X type approval for which the manufacturer updates type-approval-relevant software, and a new 7.1.4 stating that the manufacturer shall not execute software updates on already registered vehicles approved to the 01 series unless an RXSWIN has been assigned to every Regulation No. X approval assessed in the update process. Original-version approvals are accepted until 1 September 2028 for first issue and 1 September 2030 generally, with exceptions for unaffected vehicles and extensions ([ECE/TRANS/WP.29/2025/142](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf); [C.N.237.2026](https://treaties.un.org/doc/Publication/CN/2026/CN.237.2026-Eng.pdf)).
- **Paragraph numbering.** Citations in this page use the 00 series unless marked otherwise. The 01 series inserts new 7.1.1.3 and new 7.1.4, renumbering old 7.1.1.3-7.1.1.12 to 7.1.1.4-7.1.1.13 and old 7.1.4-7.1.4.2 to 7.1.5-7.1.5.2; the 7.2.x requirements are unchanged ([ECE/TRANS/WP.29/2025/142](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf)).
- **Type-approval impact.** The SUMS must assess whether an update affects type-approved systems, system parameters or functions present at type approval; such changes may require an extension or new type approval (R156 7.1.1 and 7.2.1.2.1; R156 7.1.2.5 documentation items).
- **ISO 24089 is not named in R156.** UNECE interpretation guidance says referenced standards are examples, not mandatory, and that a coherence check showed ISO 24089:2023 "can be very supportive in implementing the requirements on the SUMS" ([ECE/TRANS/WP.29/2026/46](https://unece.org/sites/default/files/2026-06/ECE-TRANS-WP.29-2026-46e.pdf), 2.1).
- **User information is a legal deliverable.** Before execution the user must be able to see the purpose (including whether the update is for recall, safety or security), changes, expected duration, functions unavailable during execution and instructions; after execution the user must be informed of success or failure ([EUR-Lex R156](https://eur-lex.europa.eu/eli/reg/2021/388/oj/eng), 7.2.2.2, 7.2.2.4).

## 6. Key Requirement Categories

IDs in this section are platform-local requirement examples for this page (`REQ-OTA-<AREA>-NNN`); they are not allocated handbook IDs and do not replace the V-Model requirement sets in `specs/`.

| Category | What belongs here | Example IDs |
|---|---|---|
| Functional - campaign and targeting | Campaign creation, VIN and configuration targeting, compatibility checks, rollout waves, pause and abort | REQ-OTA-CAM-001, REQ-OTA-CAM-002 |
| Functional - packages | Package identity, manifests, hashes, signatures, delta applicability, duration metadata | REQ-OTA-PKG-001, REQ-OTA-PKG-002 |
| Functional - execution | Preconditions, activation in safe state, user information, coordination and rollback | REQ-OTA-EXE-001, REQ-OTA-EXE-002, REQ-OTA-COORD-001, REQ-OTA-REC-001 |
| Safety | Recovery to previous version or safe state, no unsafe driving during execution, power reserve | REQ-OTA-EXE-001, REQ-OTA-EXE-002, REQ-OTA-REC-001 |
| Security | Authenticity and integrity, anti-rollback, key protection, log and audit | REQ-OTA-SEC-001, REQ-OTA-SEC-002 |
| Performance and timing | Resumable download, duration reporting, campaign completion time, retry behaviour | REQ-OTA-PERF-001, REQ-OTA-PERF-002 |
| Diagnostics and configuration | Version and RXSWIN reporting, DTC on failure, OBD readability, diagnostic flashing compatibility | REQ-OTA-INV-001, REQ-OTA-DIAG-001 |
| Legal and records | SUMS documentation, user notices, auditable register, authority access | REQ-OTA-USER-001, REQ-OTA-USER-002, REQ-OTA-LEG-001 |

Representative platform requirements:

| ID | Requirement (shall) | Source | Verification |
|---|---|---|---|
| REQ-OTA-CAM-001 | The backend shall offer a software update only to vehicles whose last known hardware and software configuration is compatible with the package, and shall record the compatibility assessment. | R156 7.1.1 processes (target identification, compatibility); R156 7.1.2.5 | Analysis of targeting rules; test with mismatched VIN and software configurations |
| REQ-OTA-CAM-002 | The backend shall support staged rollout waves, pause and abort, and per-VIN campaign state reporting. | ISO 24089 campaign processes; R156 7.1.2.5 | Campaign simulation; audit of campaign state and reports |
| REQ-OTA-PKG-001 | Every Software Package and Vehicle Package shall carry a unique identity, version, integrity hash and signature; the OTA master shall reject a package or manifest whose signature or hash does not verify. | R156 7.1.1.2 and 7.2.1.1; R155 Annex 5 M16 and M11 | Negative tests with tampered package, manifest and signature; key-management audit |
| REQ-OTA-PKG-002 | The OTA master shall verify package compatibility, dependencies and delta base version before processing; an inapplicable delta shall fall back to a complete package or be rejected. | R156 7.1.1 processes; AUTOSAR SWS V-UCM (`DeltaPackageApplicableVersion`) | Dependency-injection tests; delta base mismatch test |
| REQ-OTA-EXE-001 | Installation and activation shall start only when the precondition set is satisfied: safe vehicle state, sufficient energy including recovery reserve, user information or approval, and no blocking vehicle mode. | R156 7.2.2.1.2, 7.2.2.1.3, 7.2.2.2, 7.2.2.5 | HIL fault injection for each precondition; vehicle test at low battery and while driving |
| REQ-OTA-EXE-002 | Where execution while driving may be unsafe, the vehicle shall prevent driving and block driver use of functions that would affect safety or the update during execution. | R156 7.2.2.3 | Vehicle test of drive inhibit and function lockout; review of safe-state design |
| REQ-OTA-COORD-001 | A multi-ECU campaign shall validate the consistency set, sequence installation and activation, and roll back the set when activation fails on any target. | R156 7.1.1 processes (interdependencies); AUTOSAR SWS V-UCM; AUTOSAR CP EXP FOTA | Multi-target HIL test with one failing target; rollback verification |
| REQ-OTA-REC-001 | After a failed or interrupted update the vehicle shall restore the previous software version or enter a safe state, and shall report the outcome. | R156 7.2.2.1.1, 7.2.2.4 | Power-loss injection during write and activation; boot-failure fallback test; report check |
| REQ-OTA-SEC-001 | The OTA master and target shall verify package authenticity and integrity before activation; a verification failure shall not activate the image and shall be logged. | R156 7.2.1.1; R155 Annex 5 M16 | Tampered-image negative test on each target class; log inspection |
| REQ-OTA-SEC-002 | The target shall reject software versions older than the installed version unless an authorised recovery package is explicitly permitted. | R155 Annex 5; AOSP verified boot; AUTOSAR SWS V-UCM `kOldVersion` | Downgrade attempt test; authorised rollback test |
| REQ-OTA-INV-001 | The vehicle shall maintain readable installed software versions and integrity data and an RXSWIN where used; RXSWIN shall be readable via the OBD port or declared and version-readable as required. | R156 7.1.1, 7.1.2.3, 7.2.1.2.1-7.2.1.2.3 | OBD read test; register reconciliation against fleet inventory |
| REQ-OTA-USER-001 | Before execution the user shall be informed of purpose (including recall, safety or security criticality), changes, expected duration, unavailable functions and instructions. | R156 7.2.2.2 | HMI review; usability test of notice and scheduling screens |
| REQ-OTA-USER-002 | After execution the user shall be informed of success or failure and of changes and user-manual updates; failure shall set a DTC and report to the backend. | R156 7.2.2.4 | HMI review; fault-injection test for failure notice and DTC |
| REQ-OTA-PERF-001 | Package download shall be resumable after network loss without re-downloading completed blocks; updating in the background shall not degrade driving functions. | R156 7.1.4.1 (00 series; 7.1.5.1 after renumbering); R156 7.2.2.3 | Network-loss and handover tests; vehicle test for background installation |
| REQ-OTA-PERF-002 | The OTA master shall report estimated and actual campaign duration per vehicle and pause a campaign when a failure rate or rollback rate threshold is exceeded. | ISO 24089 campaign monitoring; R156 7.1.2.5 | Campaign simulation; review of rollout dashboards |
| REQ-OTA-DIAG-001 | Installation status and software versions shall be readable through the diagnostic interface; interrupted or failed updates shall be diagnosable. | ISO 14229-1 services; R156 7.2.1.2.2 | Diagnostic tester read test; DTC verification |
| REQ-OTA-LEG-001 | The manufacturer shall retain per-update documentation and per-campaign records and make them available to the approval authority or technical service on request. | R156 7.1.1.1, 7.1.2, 7.1.2.5 | Records audit and traceability sampling |

## 7. Key Scenario Categories

Scenario IDs below are platform-local examples (`SCN-OTA-<AREA>-NNN`). Scenario templates and conventions are in the [scenario template](../../../templates/scenario-template.md) and [scenario library](../../05-scenarios/README.md); the companion [update lifecycle](update-lifecycle.md) contains further scenario outlines.

| Category | Example scenarios | Expected behaviour | See |
|---|---|---|---|
| Normal OTA campaign | Scheduled infotainment and ECU update at night with user approval (SCN-OTA-CAM-001) | Offer, inform, download, verify, install, activate, commit, report | 8.2, 8.3; [update lifecycle](update-lifecycle.md) |
| Preconditions not met | Low 12 V battery or HV state of charge; vehicle not parked; blocking mode active (SCN-OTA-EXE-001) | Defer before destructive step; notify user; resume when conditions are met | 5.4.4 |
| Driving or activation interlocks | Driver attempts to drive during install; drive inhibit and function block (SCN-OTA-EXE-002) | Vehicle cannot be driven; safety-relevant functions unavailable; clear recovery after success or rollback | 5.1, 5.4.3 |
| Network loss | Cellular handover or Wi-Fi loss during download | Download pauses and resumes; no partial package is processed | 5.4.1, 5.4.2 |
| Tampered or invalid package | Signature or hash failure at OTA master or target (SCN-OTA-SEC-001) | Reject package, do not activate, log security event, report failure | 5.2, 5.4.1 |
| Power loss or interrupted install | Supply lost during slot write or bootloader flash (SCN-OTA-REC-001) | Previous slot or re-flash path restores previous version or enters safe state; report on next wake | 5.1, 5.4.2 |
| Multi-ECU partial failure | HPC commits, Classic ECU or second UCM fails activation | Roll back the consistency set or enter safe state; report per-target results | 5.4.3 |
| User interaction edge cases | User declines, defers repeatedly, or misses a recall-critical update | Respect consent; re-offer per policy; escalate safety or recall notice | 5.4.5 |
| Workshop update fallback | OTA unavailable; update through diagnostic tester | V-UCM or bootloader path installs the same signed package through UDS | 4, 5.3 |
| Campaign stop | Field failure signal triggers campaign pause or forward fix | Stop rollout waves, assess fleet state, issue fix or rollback campaign | 5.4.3; [update lifecycle](update-lifecycle.md) |

Selected Given/When/Then scenarios:

**SCN-OTA-CAM-001 - Scheduled OTA update with user approval**
- **Given** the vehicle is parked at home, connected to Wi-Fi, above the energy threshold, and a compatible package is offered with `ApprovalRequired = true`,
- **When** the user approves the scheduled installation time and the OTA master has verified the package and dependencies,
- **Then** the package is staged, the vehicle shows the update notice, installation runs in the approved window, and success or failure is reported and shown to the user.
- **Fault injection:** Wi-Fi lost during download. **Recovery:** resume download; if still incomplete at the scheduled time, defer installation and keep the old software.

**SCN-OTA-EXE-001 - Update deferred because energy is insufficient**
- **Given** an update is downloaded and staged, and the 12 V battery state of charge or health falls below the calibrated threshold or the HV state of charge is below the threshold,
- **When** the OTA master evaluates preconditions for installation or activation,
- **Then** installation does not start, the user is told that charging is required, and the campaign remains pending.
- **Fault injection:** battery voltage collapses during slot write. **Recovery:** abort the write, keep the active slot, and enter the energy-safe behaviour defined by the power management function.

**SCN-OTA-REC-001 - Power loss during activation**
- **Given** the new software is installed in the inactive slot and the vehicle starts activation,
- **When** power is lost or the new slot fails its boot integrity check,
- **Then** the bootloader falls back to the previous slot (or the master-triggered rollback restores the previous version), the vehicle reports the failed update and no inconsistent software set remains active.
- **Fault injection:** corrupt new-slot image or interrupt boot before the success marker. **Recovery:** boot old slot, report failure, clear or keep a DTC per diagnostic policy.

## 8. Domain-Level Diagrams

All diagrams use the repository Mermaid conventions and are validated with `node scripts/validate-mermaid.mjs`.

### 8.1 End-to-end OTA architecture and context

```mermaid
flowchart LR
    subgraph CLOUD["OEM backend (off-board)"]
        CAMP["Campaign and rollout manager"]
        REPO["Package repository and delta service"]
        SIGN["Signing service and HSM"]
        INV["Vehicle and software inventory"]
        MON["Telemetry and compliance records"]
    end
    subgraph VEH["Vehicle"]
        TCU["TCU / connectivity unit<br/>TLS, download and resume"]
        OTA["OTA master / update manager<br/>V-UCM or OEM agent"]
        GW["Central gateway and vehicle network"]
        HPC["Target HPC / Adaptive Machine<br/>AUTOSAR UCM"]
        FBL["Target Classic ECU<br/>Flash bootloader and UDS"]
        INF["Infotainment / Android<br/>A or B slots"]
        PWR["Power and vehicle state<br/>BMS, battery, ignition, standstill"]
        HMI["HMI, mobile app and driver approval"]
    end
    INV --> CAMP
    CAMP --> TCU
    REPO --> TCU
    SIGN --> REPO
    PWR --> OTA
    HMI --> OTA
    TCU --> OTA
    OTA --> GW
    GW --> HPC
    GW --> FBL
    GW --> INF
    OTA -.-> MON
    HPC -.-> MON
```

### 8.2 OTA campaign sequence

```mermaid
sequenceDiagram
    autonumber
    participant BE as OEM update backend
    participant TCU as TCU and connectivity
    participant OTA as OTA master and V-UCM
    participant ECU as Target ECU
    participant HMI as HMI and driver
    BE->>TCU: Campaign offer with vehicle package
    TCU->>OTA: Deliver vehicle package over TLS
    OTA->>OTA: Authenticate manifest and check dependencies
    OTA->>HMI: Inform update purpose, duration, changes and limits
    HMI-->>OTA: User approval or schedule
    OTA->>TCU: Request software packages, optionally delta
    TCU->>OTA: Stream packages, resumable
    OTA->>OTA: Check power, standstill and safety state
    OTA->>ECU: Transfer package to UCM or bootloader
    ECU->>ECU: Verify image and write inactive slot or flash
    OTA->>HMI: Block driving and unavailable functions if required
    ECU->>ECU: Activate on reboot and run self test
    ECU-->>OTA: Report activation and health status
    alt All targets healthy
        OTA->>ECU: Commit and finish campaign
        OTA->>BE: Report success, versions and RXSWIN change
    else Verification failed or power lost
        OTA->>ECU: Roll back consistency set or enter safe state
        OTA->>BE: Report failure and recovery result
    end
    BE->>BE: Update software register and SUMS records
```

### 8.3 A/B slot update and fallback

```mermaid
stateDiagram-v2
    [*] --> ActiveSlot
    ActiveSlot --> WritingInactive: Update approved, write other slot
    WritingInactive --> ActiveSlot: Download or write aborted
    WritingInactive --> Staged: Image written, hash and signature verified
    Staged --> TrialBoot: Reboot into new slot
    TrialBoot --> Committed: Health check passes, slot marked successful
    TrialBoot --> Fallback: Retries exhausted or health check fails
    Fallback --> ActiveSlot: Boot previous slot
    Committed --> ActiveSlot: Next update targets old slot
    Committed --> [*]
    Fallback --> [*]
```

## 9. Open Questions and Research Gaps

- **Where does the OTA master live in zonal and central-compute architectures?** In older vehicles it is usually the TCU or gateway; in new architectures V-UCM runs on an HPC. Which ECU owns the campaign when the HPC is off or asleep, and how the TCU hands over, is not standardised and is not publicly documented for most OEMs.
- **Hybrid coordination.** V-UCM can drive flashing adapters for Classic targets, and AUTOSAR CP FOTA places the FOTA Master in the Adaptive Platform, yet the Classic FOTA Handler is still a CDD. Real multi-vendor interoperability and certification evidence are sparse.
- **R156 01 series effects on existing fleets.** How manufacturers assign an RXSWIN to every UN Regulation approval and what it means for vehicles approved before 4 June 2026 is still being interpreted; guidance is evolving ([ECE/TRANS/WP.29/2026/46](https://unece.org/sites/default/files/2026-06/ECE-TRANS-WP.29-2026-46e.pdf)).
- **Rollback versus anti-rollback.** Public descriptions rarely show how safety rollback and security downgrade protection are reconciled, especially after key revocation or bootloader updates.
- **Quantified field data.** Rollback rates, download sizes, update durations and failure distributions are mostly proprietary; only fragmented OEM examples exist (for example BMW and Tesla milestones cited above).
- **Delta update practice.** How widely delta packages are used per ECU class, and how fallback to full packages is handled across mixed fleets, is not publicly measured.
- **ISO 24089 adoption.** There is no public conformity register; the standard's relationship to R156 is guidance-based, not a legal presumption of conformity.
- **Post-quantum and long-lived keys.** Lifecycle key management, cryptographic agility and update verification for 15+ year vehicle lifetimes remain open engineering topics under ISO/SAE 21434 and R155 monitoring.
- **Heavy vehicles, trailers and agricultural variants.** R156 scope includes these categories, but most public OTA engineering examples describe passenger cars.

## 10. Related Domains and Links

- [Connectivity domain](../../02-domains/connectivity/README.md) - TCU, eSIM, cellular and Wi-Fi transport, OTA download path and hand-off.
- [OTA update lifecycle](update-lifecycle.md) - phases, state machine, preconditions, failure handling and R156/ISO 24089 mapping.
- [Platform middleware](../middleware/README.md) - Classic and Adaptive AUTOSAR overview.
- [Adaptive AUTOSAR platform](../middleware/adaptive-autosar.md) - UCM, V-UCM and Software Clusters.
- [Classic AUTOSAR platform](../middleware/classic-autosar.md) - bootloader and UDS flashing context.
- [Diagnostics platform](../diagnostics/README.md) and [UDS services](../diagnostics/uds-services.md) - diagnostic services and transports used for version reads and flashing.
- [HPC platform](../hpc/README.md) - central compute, virtualisation and update concerns.
- [OS and hypervisor](../os-and-hypervisor/README.md) - A/B, verified boot and OS update context.
- [Standards catalogue](../../08-standards/README.md) - R155, R156, ISO 24089, ISO/SAE 21434 and related standards.
- [Requirements traceability](../../04-requirements/traceability-matrix.md) and [scenario library](../../05-scenarios/README.md).
- [Notation and conventions](../../00-front-matter/notation-and-conventions.md).

## Reality Cross-Check

| Claim | Reality / source | Notes |
|---|---|---|
| UN R156 was adopted on 24 June 2020 and entered into force on 22 January 2021 | [UN Treaty Collection R156](https://treaties.un.org/pages/ViewDetails.aspx?chapter=11&clang=_en&mtdsg_no=XI-B-16-156&src=TREATY); [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) | accessed 2026-12-25 |
| R156 01 series entered into force on 4 June 2026; adds 7.1.1.3 and 7.1.4 on RXSWIN assignment, with transitions dated 1 September 2028 and 1 September 2030 | [C.N.237.2026](https://treaties.un.org/doc/Publication/CN/2026/CN.237.2026-Eng.pdf); [ECE/TRANS/WP.29/2025/142](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf) | accessed 2026-12-25 |
| A SUMS certificate is valid for at most three years; existing vehicle type approvals do not lose validity when it expires | [EUR-Lex R156 2021/388](https://eur-lex.europa.eu/eli/reg/2021/388/oj/eng), 6.6, 6.10 | accessed 2026-12-25 |
| R156 OTA rules: restore previous version or safe state after failed or interrupted update (7.2.2.1.1); enough power including recovery (7.2.2.1.2); safe execution state (7.2.2.1.3); user information (7.2.2.2); no driving when unsafe (7.2.2.3); preconditions (7.2.2.5) | [EUR-Lex R156 2021/388](https://eur-lex.europa.eu/eli/reg/2021/388/oj/eng), 7.2.2 | accessed 2026-12-25 |
| UN R155 entered into force on 22 January 2021; Supplement 3 is in force since 10 January 2025; CSMS certificate valid for at most three years | [UN Treaty Collection R155](https://treaties.un.org/pages/ViewDetails.aspx?chapter=11&clang=_en&mtdsg_no=XI-B-16-155&src=TREATY); [EUR-Lex R155 2025/5](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng) | accessed 2026-12-25 |
| R155 Annex 5 lists update threats 12.1-12.4 and 13.1 and mitigations M16 (secure software update procedures), M11 (key protection) and M3 (back-end controls) | [EUR-Lex R155 2025/5](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng), Annex 5 Part A and Table B2 | accessed 2026-12-25 |
| In the EU, R155 became mandatory for all new vehicle types from July 2022 and for all new vehicles produced from July 2024 | [UNECE press release, 5 February 2021](https://unece.org/media/press/352397) | accessed 2026-12-25 |
| ISO 24089:2023 Edition 1 was published in February 2023 with 24 pages, and was amended by Amd 1:2024 | [ISO 24089:2023](https://www.iso.org/standard/77796.html); [ISO 24089:2023/Amd 1:2024](https://www.iso.org/standard/87522.html) | accessed 2026-12-25 |
| ISO 24089 is voluntary and can be applied across the supply chain; R156 does not reference it as mandatory, and UNECE guidance calls it supportive for SUMS implementation | [TÜV SÜD interview](https://www.tuvsud.com/en/knowledge-hub/technical-updates/automotive-essentials/an-interview-with-christa-budke-about-the-new-standard-iso-24089); [ECE/TRANS/WP.29/2026/46](https://unece.org/sites/default/files/2026-06/ECE-TRANS-WP.29-2026-46e.pdf), 2.1 | accessed 2026-12-25 |
| ISO/SAE 21434:2021 Edition 1 was published in August 2021 with 81 pages; Clause 13 covers operations and maintenance including incident response and updates; Clause 15 covers TARA methods | [ISO/SAE 21434](https://www.iso.org/standard/70918.html); [ISO/SAE 21434 preview](https://webstore.ansi.org/preview-pages/ISO/preview_ISO%2BSAE%2B21434-2021.pdf); [SAE](https://www.sae.org/standards/isosae21434-road-vehicles-cybersecurity-engineering) | accessed 2026-12-25 |
| ISO 14229-1:2020 (Edition 3) was withdrawn in June 2026 and revised by ISO 14229-1:2026 | [ISO 14229-1:2020](https://www.iso.org/standard/72439.html) | accessed 2026-12-25 |
| AUTOSAR Adaptive Platform R26-11 defines V-UCM (formerly UCM Master) campaign states, rollback, driver approval and safety conditions; UCM performs atomic activation and rollback of Software Clusters | [AUTOSAR SWS V-UCM](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf); [AUTOSAR RS UCM](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_RS_UpdateAndConfigurationManagement.pdf) | accessed 2026-12-25 |
| AUTOSAR Classic FOTA installs in the background during driving over several driving cycles, requires a vehicle safe state for activation, and keeps the previous software for ECU-internal rollback; the FOTA Handler is a CDD | [AUTOSAR CP EXP FOTA](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_EXP_FirmwareOverTheAir.pdf) | accessed 2026-12-25 |
| Android A/B slots keep the unused slot as a fallback and can roll back after a failed update; virtual A/B compresses snapshots by about 45% for full and 55% for incremental OTAs | [AOSP A/B](https://source.android.com/docs/core/ota/ab); [AOSP virtual A/B](https://source.android.com/docs/core/ota/virtual_ab) | accessed 2026-12-25 |
| Android verified boot rollback protection records the most recent version in tamper-evident storage and refuses to boot a lower version | [AOSP Verify boot](https://source.android.com/docs/security/features/verifiedboot/verified-boot) | accessed 2026-12-25 |
| BMW Remote Software Upgrade has been offered since 2018 and passed 10 million installed updates by September 2024 with more than nine million update-capable vehicles | [BMW Group newsroom, 2024](https://newsroom.bmwgroup.com/global/10-million-and-counting-software-updates-delivered-to-the-bmw-group-vehicle-fleet-reach-a-new-milestone/); [BMW Group newsroom, 2021](https://newsroom.bmwgroup.com/global/bmw-group-innovations-from-bmw-idrive-to-the-new-driving-simulation-centre/) | accessed 2026-12-25 |
| Volkswagen delivered ID. Software 3.0 by free OTA to already delivered ID. models from Q2 2022 | [Volkswagen Newsroom, 21 March 2022](https://www.volkswagen-newsroom.com/en/press-releases/cloud-based-and-with-swarm-intelligence-new-software-generation-30-with-additional-innovative-boost-for-the-id-family-7813) | accessed 2026-12-25 |
| Ford launched Power-Up OTA in 2021 with first updates on the 2021 F-150 and Mustang Mach-E and targeted 33 million OTA-capable vehicles by 2028 | [Ford Media Center, 2021](https://media.ford.com/content/fordmedia/feu/de/de/news/2021/05/140/_ford-power-up_--over-the-air-updates-fuer-die-kontinuierliche-a.html); [Autoweek, 2021](https://www.autoweek.com/news/technology/a36412171/ford-launches-new-software-updates-called-power-up/) | accessed 2026-12-25 |
| Tesla blocks driving during installation, can schedule automatic installs at 2 a.m. at Home above 10% energy, and a Tesla service bulletin requires at least 10% state of charge and a healthy 12 V battery | [Tesla Software Updates](https://www.tesla.com/support/software-updates); [Tesla Model 3 Owner's Manual](https://www.tesla.com/ownersmanual/model3/en_us/GUID-A5A60CB3-7659-4B08-B2FD-AFD12C2D6EE1.html); [NHTSA Tesla service bulletin](https://static.nhtsa.gov/odi/tsbs/2020/MC-10172384-9999.pdf) | accessed 2026-12-25 |

## References

1. UNECE, "UN Regulation No. 156 - Software update and software update management system" - <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update> (accessed 2026-12-25)
2. EUR-Lex, "UN Regulation No 156 - Uniform provisions concerning the approval of vehicles with regards to software update and software update management system [2021/388]" - <https://eur-lex.europa.eu/eli/reg/2021/388/oj/eng> (accessed 2026-12-25)
3. United Nations Treaty Collection, "United Nations Regulation No. 156" status - <https://treaties.un.org/pages/ViewDetails.aspx?chapter=11&clang=_en&mtdsg_no=XI-B-16-156&src=TREATY> (accessed 2026-12-25)
4. UNECE, "Proposal for a new 01 series of amendments to UN Regulation No. 156 (Software Update and Software Update Management System)", ECE/TRANS/WP.29/2025/142 - <https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf> (accessed 2026-12-25)
5. United Nations Treaty Collection, depositary notification C.N.237.2026 (amendments to UN Regulation No. 156), 12 June 2026 - <https://treaties.un.org/doc/Publication/CN/2026/CN.237.2026-Eng.pdf> (accessed 2026-12-25)
6. UNECE, "Proposal for amendments to the Interpretation Document for UN Regulation No. 156", ECE/TRANS/WP.29/2026/46, 15 April 2026 - <https://unece.org/sites/default/files/2026-06/ECE-TRANS-WP.29-2026-46e.pdf> (accessed 2026-12-25)
7. UNECE, "Three landmark UN vehicle regulations enter into force", 5 February 2021 - <https://unece.org/media/press/352397> (accessed 2026-12-25)
8. UNECE, "UN Regulations on Cybersecurity and Software Updates to pave the way for mass roll out of connected vehicles", 24 June 2020 - <https://unece.org/press/un-regulations-cybersecurity-and-software-updates-pave-way-mass-roll-out-connected-vehicles> (accessed 2026-12-25)
9. UNECE, "UN Regulation No. 155 - Cyber security and cyber security management system" - <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security> (accessed 2026-12-25)
10. EUR-Lex, "UN Regulation No 155 - Uniform provisions concerning the approval of vehicles with regards to cyber security and cyber security management system [2021/387]" - <https://eur-lex.europa.eu/eli/reg/2021/387/oj/eng> (accessed 2026-12-25)
11. EUR-Lex, "UN Regulation No 155 - ... [2025/5]", Supplement 3, in force 10 January 2025 - <https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng> (accessed 2026-12-25)
12. United Nations Treaty Collection, "United Nations Regulation No. 155" status - <https://treaties.un.org/pages/ViewDetails.aspx?chapter=11&clang=_en&mtdsg_no=XI-B-16-155&src=TREATY> (accessed 2026-12-25)
13. ISO, "ISO 24089:2023 Road vehicles - Software update engineering" - <https://www.iso.org/standard/77796.html> (accessed 2026-12-25)
14. ISO, "ISO 24089:2023/Amd 1:2024 Road vehicles - Software update engineering - Amendment 1" - <https://www.iso.org/standard/87522.html> (accessed 2026-12-25)
15. TÜV SÜD, "ISO 24089 explained: interview with Christa Budke" - <https://www.tuvsud.com/en/knowledge-hub/technical-updates/automotive-essentials/an-interview-with-christa-budke-about-the-new-standard-iso-24089> (accessed 2026-12-25)
16. ISO, "ISO/SAE 21434:2021 Road vehicles - Cybersecurity engineering" - <https://www.iso.org/standard/70918.html> (accessed 2026-12-25)
17. SAE International, "ISO/SAE 21434 Road Vehicles - Cybersecurity Engineering" - <https://www.sae.org/standards/isosae21434-road-vehicles-cybersecurity-engineering> (accessed 2026-12-25)
18. ISO/SAE, "ISO/SAE 21434:2021 preview" (ANSI webstore) - <https://webstore.ansi.org/preview-pages/ISO/preview_ISO%2BSAE%2B21434-2021.pdf> (accessed 2026-12-25)
19. ISO, "ISO 26262-1:2018 Road vehicles - Functional safety - Part 1: Vocabulary" - <https://www.iso.org/standard/68383.html> (accessed 2026-12-25)
20. ISO, "ISO 14229-1:2020 Road vehicles - Unified diagnostic services (UDS) - Part 1: Application layer" - <https://www.iso.org/standard/72439.html> (accessed 2026-12-25)
21. ISO, "ISO 14229-1:2020 preview" (ANSI webstore) - <https://webstore.ansi.org/preview-pages/ISO/preview_ISO+14229-1-2020.pdf> (accessed 2026-12-25)
22. AUTOSAR, "Requirements on Update and Configuration Management", AUTOSAR AP R26-11 (UID 887) - <https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_RS_UpdateAndConfigurationManagement.pdf> (accessed 2026-12-25)
23. AUTOSAR, "Specification of Vehicle Update and Configuration Management", AUTOSAR AP R26-11 (UID 1090) - <https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf> (accessed 2026-12-25)
24. AUTOSAR, "Explanation of Adaptive Platform Design", AUTOSAR AP R25-11 - <https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf> (accessed 2026-12-25)
25. AUTOSAR, "Adaptive Platform Release Overview", AUTOSAR AP R23-11 (Document ID 782) - <https://www.autosar.org/fileadmin/standards/R23-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf> (accessed 2026-12-25)
26. AUTOSAR, "Explanation of Firmware Over-The-Air", AUTOSAR CP R25-11 (Document ID 945) - <https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_EXP_FirmwareOverTheAir.pdf> (accessed 2026-12-25)
27. Vector, "Flash Bootloader - Product Information" - <https://cdn.vector.com/cms/content/products/Flash_Bootloader/Docs/FlashBootloader_ProductInformation_EN.pdf> (accessed 2026-12-25)
28. Vector, "Flash Bootloader OEM - Technical Reference, Vector UDS (SLP3) Download Sequence Specification" - <https://cdn.vector.com/cms/content/products/Flash_Bootloader/Docs/Vector_Flash_Bootloader_Technical_Reference.pdf> (accessed 2026-12-25)
29. Android Open Source Project, "A/B (seamless) system updates" - <https://source.android.com/docs/core/ota/ab> (accessed 2026-12-25)
30. Android Open Source Project, "Implement A/B updates" - <https://source.android.com/docs/core/ota/ab/ab_implement> (accessed 2026-12-25)
31. Android Open Source Project, "Virtual A/B updates" - <https://source.android.com/docs/core/ota/virtual_ab> (accessed 2026-12-25)
32. Android Open Source Project, "Verify boot - Rollback protection" - <https://source.android.com/docs/security/features/verifiedboot/verified-boot> (accessed 2026-12-25)
33. Android Open Source Project, "System updates" (Automotive SDV) - <https://source.android.com/docs/automotive/sdv/workstreams/core/system-updates> (accessed 2026-12-25)
34. H. Guissouma, A. Diewald, E. Sax, "A Generic System for Automotive Software Over The Air (SOTA) Updates Allowing Efficient Variant and Release Management", Karlsruhe Institute of Technology, 2018 - <https://publikationen.bibliothek.kit.edu/1000085665/55661574> (accessed 2026-12-25)
35. "MT-SOTA: A Merkle-Tree-Based Approach for Secure Software Updates over the Air in Automotive Systems", Applied Sciences 13(16):9397, 2023 - <https://www.mdpi.com/2076-3417/13/16/9397> (accessed 2026-12-25)
36. Uptane, "A Secure Software Update Framework for Automobiles" - <https://uptane.org/> (accessed 2026-12-25)
37. Tesla, "Software Updates" support page - <https://www.tesla.com/support/software-updates> (accessed 2026-12-25)
38. Tesla, "Model 3 Owner's Manual - Software Updates" - <https://www.tesla.com/ownersmanual/model3/en_us/GUID-A5A60CB3-7659-4B08-B2FD-AFD12C2D6EE1.html> (accessed 2026-12-25)
39. NHTSA, Tesla Service Bulletin SB-20-00-001, February 2020 - <https://static.nhtsa.gov/odi/tsbs/2020/MC-10172384-9999.pdf> (accessed 2026-12-25)
40. BMW Group, "Upgrades for half a million BMW vehicles - quick and easy to install, like on a smartphone", 8 May 2020 - <https://www.bmwgroup.com/en/news/general/2020/upgrades.html> (accessed 2026-12-25)
41. BMW Group, "10 million and counting: software updates delivered to the BMW Group vehicle fleet reach a new milestone", 14 October 2024 - <https://newsroom.bmwgroup.com/global/10-million-and-counting-software-updates-delivered-to-the-bmw-group-vehicle-fleet-reach-a-new-milestone/> (accessed 2026-12-25)
42. BMW Group, "BMW Group Innovation Workshop at IAA Mobility 2021", 7 September 2021 - <https://newsroom.bmwgroup.com/global/bmw-group-innovations-from-bmw-idrive-to-the-new-driving-simulation-centre/> (accessed 2026-12-25)
43. Volkswagen Newsroom, "Cloud-based and with swarm intelligence: new software generation 3.0 with additional innovative boost for the ID. family", 21 March 2022 - <https://www.volkswagen-newsroom.com/en/press-releases/cloud-based-and-with-swarm-intelligence-new-software-generation-30-with-additional-innovative-boost-for-the-id-family-7813> (accessed 2026-12-25)
44. Ford Media Center, "Ford Power-Up: Over-the-air updates for continuous improvement", 14 May 2021 - <https://media.ford.com/content/fordmedia/feu/de/de/news/2021/05/140/_ford-power-up_--over-the-air-updates-fuer-die-kontinuierliche-a.html> (accessed 2026-12-25)
45. Autoweek, "Ford Launches New Software Updates Called Power-Up", 13 May 2021 - <https://www.autoweek.com/news/technology/a36412171/ford-launches-new-software-updates-called-power-up/> (accessed 2026-12-25)
