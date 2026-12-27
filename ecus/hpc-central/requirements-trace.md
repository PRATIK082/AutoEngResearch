# HPC-CENTRAL Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [hpc-central.md](../../book/01d-domain-ecu-vmodel/ecus/hpc-central.md).

## 3. Mandatory Requirements (8 types, 24 rows)

All IDs follow the `REQ` schema of `spec-kit-v-model` (plain-code local toolchain) and trace to the D7 domain baseline and the 153-entry catalogue. Every numeric value not defined by a cited standard is marked *(illustrative)* or *(assumption)*.

### 3.1 Functional requirements

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace to canonical ID / baseline | Source / basis |
|---|---|---|---|---|---|
| `REQ-HPC-FR-001` | `HPC-CENTRAL` shall arbitrate power-mode, energy and thermal demands using an explicit priority order (safety > propulsion/thermal > comfort > infotainment) and publish the authoritative mode to `ZCU-*`, `HPC-COCKPIT` and `HPC-ADAS`. | HIL demand-conflict matrix; verify deterministic priority outcome and mode distribution. | ASIL-B(D) / P1 | `HPC-CENTRAL`, `ECU-EN-PWR`, `ECU-EN-TSUP`; `ALG-SDV-003`, `REQ-NW-FR-004` | D7 baseline §8; [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) |
| `REQ-HPC-FR-002` | The vehicle-state orchestrator shall aggregate E2E-protected zone signals into a coherent state snapshot carrying sequence counter and StbM timestamp, and substitute a configured safe default for any invalid PDU rather than forwarding it. | Inject corrupt PDU and stale event; verify default substitution and `Dem` event. | ASIL-B(D) / P1 | `HPC-CENTRAL`, `ZCU-*`, `ECU-ZC-REF`; `IF-SDV-001`, `REQ-NW-FR-001` | D7 baseline §8; AUTOSAR CP/AP S2S |
| `REQ-HPC-FR-003` | `SWC-HPC-UCM-BROKER` shall coordinate vehicle-wide update campaigns via `ara::vucm` and local package installation via `ara::ucm`, exposing `PackageManagement` over `ara::com` and reporting `GetProgress`, `GetHistory` and `GetSwClusterInfo`. | Bench campaign with two target ECUs; verify phase transitions, progress, history and rollback. | ASIL-B / SEC / P1 | `HPC-CENTRAL`, `ECU-SY-OTA`, `ECU-SY-UCM`; `NFR-SDV-004` | AUTOSAR AP R24-11 [SWS UCM](https://autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf) — accessed 2026-12-26 |

### 3.2 Performance and timing requirements

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace to canonical ID / baseline | Source / basis |
|---|---|---|---|---|---|
| `REQ-HPC-PERF-001` | Power-mode arbitration shall produce a decision within 50 ms *(illustrative)* of the last contributing input, and the coherent vehicle-state snapshot shall be published at 20 ms period *(illustrative)* with bounded jitter <= 5 ms *(illustrative)*. | Timestamped HIL latency and jitter trace under CPU load stress. | ASIL-B(D) / P1 | `HPC-CENTRAL`; `REQ-NW-PERF-003`, `ALG-SDV-003` | *(illustrative)* engineering targets |
| `REQ-HPC-PERF-002` | The hypervisor shall guarantee safety-MCU and supervisor partition CPU reservation of 20 percent *(assumption)* with WCET budget <= 8 ms per 20 ms cycle *(illustrative)*, independent of QM guest load. | Resource-starvation stress test; measure supervisor tick overrun count = 0. | ASIL-D(D) / P1 | `HPC-CENTRAL`, `ECU-SY-SAFE`; `HWE-SDV-003`, `REQ-NW-SF-004` | PSE51 process isolation and OS resource policing, AP R24-11 [Platform Design](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf) — accessed 2026-12-26 |
| `REQ-HPC-PERF-003` | DoIP/UDS routing through `ECU-NW-DIAG` and `HPC-CENTRAL` shall add <= 10 ms per direction while preserving ISO 14229-2 P2/P2* timing *(illustrative)*; gPTP client shall track grandmaster within the automotive TSN profile. | DoIP round-trip bench plus gPTP offset measurement on planes A and B. | ASIL-B / P2 | `ECU-NW-DIAG`, `ECU-NW-TSYNC`, `HPC-CENTRAL`; `REQ-NW-PERF-001`, `REQ-NW-PERF-004` | ISO 13400-2:2025; IEEE 802.1AS / 802.1DG *(profile selection assumption)* |

### 3.3 Safety requirements (ISO 26262)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace to canonical ID / baseline | Source / basis |
|---|---|---|---|---|---|
| `REQ-HPC-SF-001` | Loss, reset or wrong-mode behaviour of `HPC-CENTRAL` shall not remove braking, steering, airbag, HV contactor or propulsion-inhibition paths; safe state is entered via `ECU-SY-SAFE` and local G1/G4 islands within FTTI <= 20 ms *(illustrative)*. | FMEA/FTA plus HIL power-cut of one compute SoC; verify local actuator path intact. | ASIL-D / P1 | `HPC-CENTRAL`, `ECU-SY-SAFE`, `ZCU-*`; `SF-SDV-001`, `REQ-NW-SF-001` | ISO 26262-9:2018 [ISO page](https://www.iso.org/standard/68391.html) — accessed 2026-12-26 |
| `REQ-HPC-SF-002` | If ASIL decomposition is applied to central mode supervision, redundant safety requirements shall be allocated to sufficiently independent elements (for example ASIL B(D) + ASIL B(D) or ASIL D(D) + QM(D)), with dependent failure analysis evidencing independence and random hardware metrics retained at the original ASIL. | DFA report and FTA; inspect allocation and independent supply/clock evidence. | ASIL-D (decomposed) / P1 | `HPC-CENTRAL` safety MCU, `ECU-SY-SAFE`; `SF-SDV-004` | ISO 26262-9:2018 Clause 5 and Table 1 — accessed 2026-12-26 |
| `REQ-HPC-SF-003` | Freedom from interference shall be enforced between QM guests and ASIL supervisory/control partitions by hypervisor CPU/memory/IO partitioning, PSE51-restricted adaptive applications, TSN protected windows and firewall rules forbidding direct actuator assertion from `HPC-CENTRAL`. | FFI audit and resource-starvation fault injection across all guest VMs. | ASIL-B(D) / P1 | `HPC-CENTRAL`, `ECU-NW-FW`, `HPC-COCKPIT`; `HWE-SDV-003`, `REQ-NW-SF-004` | AP R24-11 [Platform Design](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf) — accessed 2026-12-26 |

### 3.4 Security requirements (ISO/SAE 21434, UN R155/R156)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace to canonical ID / baseline | Source / basis |
|---|---|---|---|---|---|
| `REQ-HPC-SEC-001` | A TARA shall be maintained for `HPC-CENTRAL` external interfaces (backend TLS, DoIP, SOME/IP-SD, DDS bridge), with CSMS/SUMS controls and security-event logging carrying StbM-synchronised timestamps. | TARA review, negative test of unauthorised offers, SIEM upload verification. | SEC / P1 | `HPC-CENTRAL`, `ECU-SY-SEC`, `ECU-SY-SOC`; `SEC-SDV-002` | ISO/SAE 21434:2021 [ISO page](https://www.iso.org/standard/70918.html); UN R155 — accessed 2026-12-26 |
| `REQ-HPC-SEC-002` | Ethernet links shall use MACsec with MKA and HSM-backed key storage, legacy CAN FD PDU groups shall use SecOC, and the UCM client/campaign channel shall be authenticated by `ara::iam` plus signature verification because UCM itself provides no client authentication. | Wire capture of MACsec ICV and SecOC MAC; unauthenticated `ProcessSwPackage()` rejected. | SEC / P1 | `HPC-CENTRAL`, `ECU-NW-FW`, `ECU-SY-HSM`; `REQ-NW-SEC-002` | AUTOSAR AP R24-11 [SWS UCM §4.1](https://autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf); [MACsec guideline](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_MACsec.pdf) — accessed 2026-12-26 |
| `REQ-HPC-SEC-003` | OTA packages and campaigns shall satisfy UN R156 SUMS: authenticity and integrity validation, dependency checks, updatable-state confirmation, rollback to a known functional state, and RXSWIN reporting (`DID 0xF195` *(illustrative)*). | Signed-package tamper test, dependency failure test, rollback and RXSWIN read. | ASIL-B / SEC / P1 | `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-SY-BOOT`; `NFR-SDV-004` | UN R156 [UNECE page](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update); AP R24-11 [RS UCM](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_RS_UpdateAndConfigurationManagement.pdf) — accessed 2026-12-26 |

### 3.5 Diagnostics requirements (UDS / DoIP / DTC / DID / RID)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace to canonical ID / baseline | Source / basis |
|---|---|---|---|---|---|
| `REQ-HPC-DIAG-001` | `HPC-CENTRAL` shall support UDS `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31`, `0x34`–`0x37`, `0x3E`, `0x84` and `0x85`, with DID `0xF190` VIN, `0xF189` software version and `0xF195` RXSWIN *(illustrative)*, and RID `0x0201` partition integrity self-test and `0x0202` A/B slot CRC *(illustrative)*. | UDS service matrix and DID/RID conformance test over DoIP. | ASIL-B / P1 | `ECU-SY-DCM`, `ECU-SY-DEM`, `ECU-NW-DIAG`; `REQ-NW-DIAG-002` | ISO 14229-1:2020 *(cross-referenced from D7 baseline §3.5)* — accessed 2026-12-26 |
| `REQ-HPC-DIAG-002` | Write, actuator and flash UDS services shall be gated by `0x29` Authentication (preferred over `0x27`), standstill < 5 km/h *(illustrative)* and supply-voltage checks; unauthenticated writes return NRC `0x34`. | Negative diagnostic test with certificate replay and moving-vehicle condition. | ASIL-B / SEC / P1 | `ECU-SY-DCM`, `ECU-NW-DIAG`; `REQ-NW-SEC-003` | ISO 13400-2:2025 *(cross-referenced from D7 baseline)*; ISO 14229-1 — accessed 2026-12-26 |
| `REQ-HPC-DIAG-003` | `Dem` shall record DTC with status byte, fault occurrence counter, freeze-frame and StbM timestamp for supervisor, partition and UCM faults, and suppress cascade DTCs during update sessions using `0x85 02`. | Fault injection matrix; verify DTC status bits, freeze frame and no cascade storm during OTA. | ASIL-B / P2 | `ECU-SY-DEM`, `HPC-CENTRAL`; `REQ-NW-DIAG-002` | D7 baseline §9; ISO 14229-1 `0x19`/`0x85` |

### 3.6 Configuration / variant requirements

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace to canonical ID / baseline | Source / basis |
|---|---|---|---|---|---|
| `REQ-HPC-CFG-001` | Variant selection (`VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001`) shall be bound to a signed vehicle description stored in HSM-backed storage; partition sizing, SOME/IP service instances and feature flags shall follow that description. | Variant matrix bench; tamper with variant descriptor and verify secure boot refusal. | ASIL-B / SEC / P1 | `HPC-CENTRAL`, `ECU-SY-PKI`, `ECU-SY-HSM`; `VAR-CEV-001` | D7 baseline §10 open calibration items |
| `REQ-HPC-CFG-002` | The hypervisor configuration shall pin vCPU cores, memory regions, DMA boundaries and TSN VLAN priorities per variant, and shall prevent any dynamic CPU or memory overcommit for ASIL partitions. | Static configuration audit plus runtime resource audit over 24 h stress *(illustrative)*. | ASIL-D(D) / P1 | `HPC-CENTRAL`; `HWE-SDV-003` | *(assumption)* engineering rule; PSE51 isolation basis |
| `REQ-HPC-CFG-003` | UCM software-cluster manifests shall declare dependencies, compatibility and updatable-state conditions per `ara::vucm` vehicle package, and campaigns shall be rejected when the active variant is outside the package applicability set. | Negative test with mismatched variant package; verify campaign abort with logged reason. | ASIL-B / SEC / P2 | `ECU-SY-OTA`, `ECU-SY-UCM`; `NFR-SDV-004` | AUTOSAR AP R24-11 [Adaptive Platform overview](https://www.autosar.org/standards/adaptive-platform) — accessed 2026-12-26 |

### 3.7 Interface requirements

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace to canonical ID / baseline | Source / basis |
|---|---|---|---|---|---|
| `REQ-HPC-IF-001` | Zone and central services shall exchange `ZoneHeartbeat`, `PowerMode`, `ThermalDemand`, `DoorLockCommand` and `VehicleStateSnapshot` via SOME/IP with E2E profile *(profile selection assumption)*, explicit units (W, C, km/h, ms), little-endian wire encoding and a configurable timeout of 60 ms *(illustrative)*. | Wire conformance test, E2E CRC/counter injection and timeout test. | ASIL-B(D) / P1 | `HPC-CENTRAL`, `ZCU-*`, `ECU-NW-CGW`; `IF-SDV-001`, `IF-NET-005` | D7 baseline §8; AUTOSAR AP R24-11 `ara::com` |
| `REQ-HPC-IF-002` | `ECU-NW-CGW` signal-to-service translation shall map CP sender/receiver PDUs to AP SOME/IP events while preserving payload serialisation and E2E protection; `ECU-NW-BGW` shall bridge allowlisted SOME/IP and DDS services without conflating the two protocols. | CP-to-AP and AP-to-CP conformance plus negative DDS participant injection. | ASIL-B / P1 | `ECU-NW-CGW`, `ECU-NW-BGW`, `HPC-CENTRAL`; `REQ-NW-FR-002`, `REQ-NW-SEC-004` | AUTOSAR AP R24-11 [Release Overview](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf) — accessed 2026-12-26 |
| `REQ-HPC-IF-003` | Diagnostics shall terminate ISO 13400-2 DoIP (UDP 13400 discovery, TCP 13400 / TLS 3496 *(assumption)*) and route UDS to CAN FD/LIN targets with preserved P2/P2* timing; time distribution shall publish `SyncStatus` (synced / holdover / free-running). | DoIP conformance plus `SyncStatus` fault injection. | ASIL-B / P2 | `ECU-NW-DIAG`, `ECU-NW-TSYNC`, `HPC-CENTRAL`; `IF-SDV-003`, `IF-SDV-004` | ISO 13400-2:2025; IEEE 802.1AS *(cross-referenced from D7 baseline)* |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace to canonical ID / baseline | Source / basis |
|---|---|---|---|---|---|
| `REQ-HPC-ENV-001` | The ECU shall satisfy UN R10 EMC limits and ISO 16750 load-dump, reverse-polarity and cold-crank transients without reset of the safety MCU partition. | EMC chamber and electrical transient bench test. | ASIL-D(D) / P1 | `HPC-CENTRAL`, `ECU-SY-SAFE`; `HWE-SDV-002` | Protocol §2 primary-source anchors (UN R10, ISO 16750) |
| `REQ-HPC-ENV-002` | Under coolant inlet temperature up to 65 C *(assumption)* and ambient 85 C *(assumption)*, thermal control shall shed QM VMs first and never exceed the safety MCU junction limit of 105 C *(assumption)*. | Thermal chamber with CPU stress and coolant-flow fault injection. | ASIL-B(D) / P1 | `HPC-CENTRAL`, `ECU-EN-TSUP`; `HWE-SDV-003` | *(assumption)* envelope; D7 baseline §8 |
| `REQ-HPC-ENV-003` | Quiescent current in sleep-with-stay-alive shall be < 5 W equivalent at 12 V *(illustrative)*, with wake attribution and partial-networking retention intact; LV 124 test profile shall be applied to the power input stage. | Quiescent-current measurement and LV 124 profile bench. | ASIL-B / P2 | `HPC-CENTRAL`, `ECU-EN-PWR`; `NFR-SDV-003` | *(illustrative)* target; LV 124 per protocol §2 |

---
