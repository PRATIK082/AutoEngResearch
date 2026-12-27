# HPC-CENTRAL ECU Package

> Canonical package generated from 01d dossier. Source of truth: [hpc-central.md](../../book/01d-domain-ecu-vmodel/ecus/hpc-central.md).

# HPC-CENTRAL — Central Vehicle Compute HPC: Per-ECU V-Model Deep Dossier

**Level:** DOM / SYS.1 / SYS.2 / HWE / SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Status:** Approved (per-ECU derivation baseline, 2026-12-26)  
**Canonical ID:** `HPC-CENTRAL` (Central Vehicle Compute HPC, "middle" HPC of the four-zone plus three-HPC reference topology)  
**Parent:** [01d Domain- and ECU-Based V-Model Deep Research](../README.md)  
**Domain baseline:** [D7 — Zonal Gateways, Central HPC and Networking](../domains/07-zonal-gateways-and-hpc.md)  
**Protocol and standard:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)  
**Canonical catalogue:** [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md)  
**Toolchain (plain-code references, local-only):** `specify`, `/speckit.specify`, `/speckit.plan`, `/speckit.tasks`, `/speckit.implement`, `REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP`, `**Status**: Approved`, `Implements`-directive guard.

---

## 1. Working Concept, Placement Gates and Envelope

### 1.1 ECU working concept

`HPC-CENTRAL` is the vehicle-wide orchestration and transport host, positioned between the four zonal controllers (`ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`) and the two upper HPCs (`HPC-ADAS`, `HPC-COCKPIT`). It does **not** close time-critical actuator loops. Governing rule: **determinism before consolidation** — G1 ASIL-D loops remain on local edge ECUs or safety islands, while `HPC-CENTRAL` owns cross-zone optimisation, power/energy/thermal arbitration, vehicle-state distribution, diagnostics routing, OTA campaign control and allowlisted service brokering.

The ECU is physically a dual high-performance compute SoC plus an independent safety MCU with ECC DDR, A/B UFS/eMMC storage, dual 1000BASE-T1 PHYs, an HSM and a liquid cold plate, per the [canonical catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md). Virtualised AP machines host the following catalogue vECUs: `ECU-NW-CGW`, `ECU-NW-FW`, `ECU-NW-SW`, `ECU-NW-BGW`, `ECU-NW-TSYNC`, `ECU-NW-DIAG`, `ECU-EN-PWR`, `ECU-EN-ISO15118`, `ECU-EN-TSUP`, `ECU-SY-OTA`, `ECU-SY-VHM`, `ECU-SY-SEC`, `ECU-SY-UCM`, `ECU-SY-DCM`, `ECU-SY-PKI`, `ECU-SY-BOOT`, plus shared hosts `ECU-PT-TMS`, `ECU-IF-TEL` and `ECU-SY-HSM` (also on `ZCU-*`). Its safety supervisor cooperates with `ECU-SY-SAFE` and the zone safety islands; ASIL-D mode supervision is decomposed across sufficiently independent elements per ISO 26262-9 Clause 5, while the safety goal itself is never decomposed.

```mermaid
flowchart TD
    VEH["Vehicle intent, driver request, OEM backend, workshop tester"]
    ZCU["ZCU-FL FR RL RR with safety islands and rim I/O"]
    SAF["ECU-SY-SAFE independent supervisor"]
    HPC["HPC-CENTRAL dual compute SoC plus safety MCU"]
    ADP["HPC-ADAS fusion and planning"]
    CKP["HPC-COCKPIT HMI and warning overlay"]
    HYP["SWC-HPC-HYP-PRM hypervisor and partition manager"]
    ORCH["SWC-HPC-VSTATE-ORCH vehicle state and energy orchestration"]
    UCM["SWC-HPC-UCM-BROKER UCM campaign and service broker"]
    SUP["Safety MCU supervisor and heartbeat watchdog"]
    EDGE["G1 local ASIL-D actuator loops: brake, steer, HV"]
    VEH -->|"SOME/IP, DoIP, TLS 1.3"| HPC
    ZCU -->|"ZoneHeartbeat, CAN FD S2S, 1000BASE-T1"| HPC
    HPC -->|"Arbitrated power mode, thermal demand, rim commands"| ZCU
    HPC <-->|"Vehicle state, time sync status, service offers"| ADP
    HPC <-->|"HMI state, tell-tale and warning requests"| CKP
    HPC -->|"Heartbeat and mode digest"| SAF
    SAF -->|"Safe-state assertion on loss"| EDGE
    HYP --> ORCH
    HYP --> UCM
    HYP --> SUP
    SUP -->|"Independent reset and FFI enforcement"| HYP
    HPC --> HYP
```

**Diagram trace:** `DOM-SDV-001`, `DOM-SDV-003`, `SYS1-SDV-001`, `SYS2-SDV-003`, `SF-SDV-001`, `HWE-SDV-003`, `REQ-NW-FR-004`.

### 1.2 Placement gate decisions G1–G5

| Gate | Criterion (D7 baseline) | `HPC-CENTRAL` decision | Rationale and trace |
|---|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms *(illustrative)*, fail-safe actuator loop | **Exclude** direct actuation; transport supervision only | Brake, steering, airbag, HV contactor and propulsion inhibition stay on local edge ECUs with independent power and clock; `REQ-NW-SF-001`, `SF-SDV-001` |
| `G2` | Regional I/O, LIN/CAN FD rim buses, high channel count, local power switching | **Exclude** physical I/O | `ZCU-FL/FR/RL/RR` own rim buses and eFuse rails; `HPC-CENTRAL` consumes aggregated zone state via `ECU-ZC-REF` S2S translation |
| `G3` | Cross-zone fusion, optimisation, OTA campaign, PKI, cloud, diagnostics orchestration | **Place** primary execution here | Power-mode/energy/thermal arbitration, VHM aggregation, `ara::ucm`/`ara::vucm` campaign, DoIP/UDS routing, service broker; `ALG-SDV-003`, `NFR-SDV-004` |
| `G4` | Safety redundancy or OEM variant portability required | **Shared** primary plus independent supervisor | ASIL B(D) + ASIL B(D) or ASIL D(D) + QM(D) decomposition *(illustrative; subject to DFA)* across `HPC-CENTRAL` safety MCU and `ECU-SY-SAFE`; ISO 26262-9:2018 Clause 5 |
| `G5` | Legacy certified black-box algorithm | **Integrate through secured gateway**, do not port | Retain dedicated ECU and bridge through `ECU-NW-CGW` / `ECU-NW-FW` allowlist |

### 1.3 Host, SoC class, software stack and power/thermal envelope

| Attribute | Engineering baseline | Marking / basis |
|---|---|---|
| Compute host | Dual high-performance compute SoC in independent power/clock domains, plus lockstep-capable safety MCU *(assumption)* | [canonical catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) `HPC-CENTRAL` row |
| Memory and storage | ECC-protected LPDDR5-class DRAM 16–32 GiB *(illustrative)*; A/B UFS/eMMC 128–256 GiB *(illustrative)*; HSM-backed key store | Partition memory budgeting per hypervisor; *(illustrative)* capacities |
| Networking | 2 x 1000BASE-T1 to redundant TSN planes A/B *(assumption)*; CAN FD via `ZCU-*` gateway; DoIP on OBD path via `ECU-NW-DIAG` | D7 baseline §8 and `NET-TOPO-012`, `NET-TOPO-014` |
| Virtualisation and OS | Type-1 hypervisor with fixed CPU/memory/IO partitioning; AP guest restricted to POSIX PSE51; safety RTOS on safety MCU *(assumption)* | AUTOSAR AP R24-11 [Platform Design](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf) — accessed 2026-12-26 |
| AP functional clusters | `ara::com` (SOME/IP, SD, DDS binding, S2S, IEEE 1722), `ara::exec`, `ara::sm`, `ara::iam`, `ara::log`, `ara::diag`, `ara::ucm`, `ara::vucm`, `ara::phm` | AUTOSAR AP R24-11 [Release Overview](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf) — accessed 2026-12-26 |
| Classic island | AUTOSAR CP on safety MCU for CP PDU routing, `Dcm`/`Dem`, watchdog and safe-state driver *(assumption)* | D7 baseline §8 |
| Security stack | HSM secure boot, MACsec + MKA on Ethernet (IEEE 802.1AE / 802.1X-2020), SecOC on legacy CAN FD, TLS 1.3 to backend, X.509 PKI | AUTOSAR AP R24-11 [MACsec guideline](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_MACsec.pdf) — accessed 2026-12-26 |
| Power envelope | Nominal 12 V supply; active 55–90 W dual-SoC peak *(illustrative)*; sleep-with-stay-alive < 5 W *(illustrative)*; cold-crank ride-through per LV 124 *(assumption)* | *(illustrative)* / *(assumption)*; LV 124 referenced in protocol §2 |
| Thermal envelope | Liquid cold plate; junction limit 105 C *(assumption)*; throttle at 95 C case *(illustrative)*; sustained derate of QM VMs before safety MCU impact | *(assumption)* / *(illustrative)*; no vendor datasheet cited |

### 1.4 Variant applicability

| Variant | Applicability of `HPC-CENTRAL` | Configuration delta |
|---|---|---|
| `VAR-CEV-001` (battery electric) | Full function set | `ECU-EN-ISO15118`, `ECU-EN-TSUP`, `ECU-EN-PWR`, active thermal pumping demand; high-voltage interlock supervision via `ECU-SY-SAFE` *(assumption)* |
| `VAR-PSUV-001` (premium SUV) | Full function set plus comfort feature orchestration | Extended zone state, audio/HMI feature arbitration with `HPC-COCKPIT`, optional dual cold-plate loop *(assumption)* |
| `VAR-CVAN-001` (commercial van) | Reduced feature set, same safety envelope | ISO 15118 and rear-seat features disabled; extended duty-cycle thermal calibration and fleet VHM upload profile *(assumption)* |

---

## 2. Use Cases

| UC ID | Use case | Actors | Trigger | Main flow | Postcondition | Trace |
|---|---|---|---|---|---|---|
| `UC-HPC-001` | Deterministic boot, attributed wake and partition startup | Wake source, `ZCU-*`, `ECU-NW-CGW`, `HPC-CENTRAL`, `ECU-SY-SAFE` | Authenticated door/PEPS wake or scheduled timer *(assumption)* | Partial-networking wake → eFuse rails stable → HSM verified boot → hypervisor launches safety MCU and AP VMs in fixed order → gPTP converge → `ZoneHeartbeat` and SOME/IP-SD offers | All four zones heartbeating; A/B slot confirmed; supervisor armed | `UC-NW-001`, `NFR-SDV-003`, `NET-TOPO-016` |
| `UC-HPC-002` | Power-mode, energy and thermal demand arbitration | `ECU-EN-PWR`, `ECU-EN-TSUP`, `ECU-PT-BMS`, `ZCU-*`, `HPC-COCKPIT` | Mode request or thermal limit crossing | Zone telemetry and BMS limits → priority arbiter → SOME/IP `PowerMode`, `ThermalDemand` → ZCU rim demand and HMI warning | Last authoritative mode held on fault; ASIL-B warning rendered even if QM guest fails | `ALG-SDV-003`, `SYS2-SDV-003`, `REQ-NW-FR-004` |
| `UC-HPC-003` | Vehicle-state aggregation and cross-HPC feature orchestration | `ZCU-*`, `HPC-CENTRAL`, `HPC-ADAS`, `HPC-COCKPIT` | State change event or 20 ms periodic tick *(illustrative)* | E2E-checked zone signals → S2S translation → canonical vehicle-state store → publish to AP consumers | Consumers see coherently stamped state with sequence counters | `IF-SDV-001`, `SWE1-SDV-001` |
| `UC-HPC-004` | Hypervisor resource isolation and FFI enforcement under QM fault | `SWC-HPC-HYP-PRM`, QM guest, safety MCU | QM CPU/memory starvation or runaway DMA | Partition budget policing → quarantine or restart QM VM → safety MCU keeps supervisory heartbeat and mode digest bounded | No QM fault can assert an actuator or starve safety MCU | `HWE-SDV-003`, `REQ-NW-SF-004` |
| `UC-HPC-005` | OTA campaign staging, activation, confirmation and rollback | OEM backend, `ara::vucm`, `ara::ucm`, `ECU-SY-HSM`, `ZCU-*`, `HPC-ADAS`, `HPC-COCKPIT` | Signed vehicle package and updatable-state consent | Backend authentication → download to inactive A/B slot → CRC and signature check → `0x10 0x02`/`0x28`/`0x85 02` → `Activate()` → State Management Verify → confirmation or `Rollback()` | Updated slot active or previous known-good slot retained; RXSWIN reported | `NFR-SDV-004`, `UC-NW-011`, `REQ-HPC-SEC-003` |
| `UC-HPC-006` | Cross-HPC service broker and allowlisted SOME/IP ↔ DDS bridging | `ECU-NW-BGW`, `HPC-ADAS`, `ECU-NW-FW`, IDS mirror | `OfferService`/`SubscribeEvent` or DDS participant discovery | Signed service allowlist check → QoS compatibility check → bridge instance creation → mirrored security event with StbM timestamp | Only authorised service paths active; unsolicited offers denied | `REQ-NW-SEC-004`, `REQ-NW-PERF-002` |
| `UC-HPC-007` | Central supervisor loss and safe-state handover | `HPC-CENTRAL`, `ECU-SY-SAFE`, `ZCU-*`, `ECU-CH-BBW`/`ECU-CH-ESC` | Heartbeat miss, supervisor lockstep error or thermal shutdown | 3-miss debounce / 60 ms *(illustrative)* → freeze orchestration → hold last authoritative mode → `ECU-SY-SAFE` asserts safe state | Controlled deceleration; OTA and diagnostic writes blocked; EDR evidence latched | `UC-NW-012`, `SF-SDV-001`, `REQ-NW-PERF-003` |

---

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

## 4. V-Model Chain and Paired Test Artefacts

The chain is bidirectional and maintains `**Status**: Approved` gates with the `Implements`-directive guard (local-only toolchain, plain-code reference). `HAZ`/`ARCH`/`MOD` records supplement the ASPICE level labels.

| Level | Development artefact ID and content | Paired test artefact ID and content | Canonical / baseline trace | Verification method |
|---|---|---|---|---|
| `DOM` | `DOM-SDV-001`, `DOM-SDV-003`, `DOM-NET-001`..`004` — vehicle intent, placement policy, CSMS/SUMS scope | `ATP-HPC-001` — acceptance criteria for E/E architecture placement and regulation coverage | `HPC-CENTRAL`; D7 baseline §1 | Review with OEM system engineering and safety assessor |
| `SYS.1` | `SYS1-SDV-001`, `SYS1-SDV-002`, `SYS1-NET-001`..`003` — customer-visible function, safety goals, FTTI, operational situations | `ATP-HPC-002` — vehicle-level HIL acceptance of power mode, warning, OTA and safe-state goals | `ALG-SDV-003`, `SF-SDV-001` | Vehicle HIL and fault-injection campaign |
| `SYS.2` | `SYS2-SDV-001`..`003`, `SYS2-NET-001`..`005` — allocation to HPC, ZCU, safety MCU, network; TSR and ASIL decomposition | `STP-HPC-001` — system test of allocation, FFI, TSN and time-sync behaviour | `HWE-SDV-003`, `REQ-NW-SF-004` | Integration bench with four ZCU simulators |
| `HWE` | `HAZ-HPC-001`, `HWE-SDV-002`, `HWE-SDV-003` — dual SoC, ECC DDR, HSM, safety MCU, cold plate, independent supply/clock | `STP-HPC-002` — hardware fault injection (power-cut, ECC, thermal, clock) and EMC/LV 124 | `HPC-CENTRAL` catalogue row | HIL electrical and thermal stress |
| `SWE.1` | `SWE1-SDV-001`, `SWE1-HPC-001`..`003` — software requirements and SSR mapped from `REQ-HPC-*` | `ITP-HPC-001` — software requirements integration test on target ECU | `REQ-HPC-FR-001`..`003`, `REQ-HPC-SF-001`..`003` | Automated target-bench tests |
| `SWE.2` | `SWE2-SDV-001`, `ARCH-HPC-001` — hypervisor partitions, AP/CP split, `ara::com` service ports, scheduling | `ITP-HPC-002` — partition isolation, S2S translation, service broker and UDS routing integration | `SWC-HPC-HYP-PRM`, `SWC-HPC-VSTATE-ORCH`, `SWC-HPC-UCM-BROKER` | FFI stress and protocol conformance |
| `SWE.3` | `SWE3-SDV-001`, `MOD-HPC-001`..`003` — runnable design, state machines, E2E checks, dual-inverted safety state | `UTP-HPC-001` — module-level unit tests including fault injection and boundary values | Per-SWC design §5.1–§5.3 | Unit test harness with code coverage |
| `SWE.4` | `SWE4-HPC-001`..`003` — PSE51-conformant C/C++ constructs, static allocation in safety partition, MISRA/CERT guards | `UTP-HPC-002` — static analysis, MISRA/CERT compliance, Dem reporting unit checks | Requirement Decomposition Standard §7 | Static analysis plus unit verification |

### 4.1 Paired ATP / STP / ITP / UTP matrix

| Test ID | Paired with | Scope | Pass criterion |
|---|---|---|---|
| `ATP-HPC-001` / `ATP-HPC-002` | `DOM` / `SYS.1` | G1–G5 placement, safe-state handover, OTA campaign and regulatory acceptance | Zero G1 actuator paths routed solely through `HPC-CENTRAL`; safe state reached within FTTI *(illustrative)* |
| `STP-HPC-001` / `STP-HPC-002` | `SYS.2` / `HWE` | Allocation, FFI, TSN, SoC power-cut, ECC and thermal fault injection | Supervisor tick overrun = 0; local G1/G4 path intact |
| `ITP-HPC-001` / `ITP-HPC-002` | `SWE.1` / `SWE.2` | Service interfaces, S2S, UCM phases, UDS/DoIP routing, partition isolation | E2E invalid PDUs substituted; unauthenticated writes return NRC `0x34` |
| `UTP-HPC-001` / `UTP-HPC-002` | `SWE.3` / `SWE.4` | Runnable logic, state machine guards, static analysis, Dem calls | 100 percent branch coverage on ASIL module *(illustrative target)*; zero MISRA violations |

```mermaid
flowchart LR
    DOM["DOM vehicle and regulatory intent"]
    SYS1["SYS.1 vehicle requirements and safety goals"]
    SYS2["SYS.2 allocation TSR and FFI"]
    HWE["HWE dual SoC safety MCU HSM"]
    SWE1["SWE.1 software requirements and SSR"]
    SWE2["SWE.2 partitions SWCs and services"]
    SWE3["SWE.3 runnables and state machines"]
    SWE4["SWE.4 implementation constructs"]
    ATP["ATP-HPC acceptance verification"]
    STP["STP-HPC system and hardware verification"]
    ITP["ITP-HPC software integration verification"]
    UTP["UTP-HPC module and unit verification"]
    DOM --> SYS1 --> SYS2 --> HWE
    SYS2 --> SWE1 --> SWE2 --> SWE3 --> SWE4
    DOM -.-> ATP
    SYS1 -.-> ATP
    SYS2 -.-> STP
    HWE -.-> STP
    SWE1 -.-> ITP
    SWE2 -.-> ITP
    SWE3 -.-> UTP
    SWE4 -.-> UTP
    ATP -.-> UTP
    STP -.-> ITP
    ITP -.-> UTP
```

**Diagram trace:** `REQ-HPC-FR-001`, `REQ-HPC-SF-002`, `REQ-HPC-DIAG-001`, Requirement Decomposition Standard §3.

---

## 5. SWC Architecture and Per-SWC Design

### 5.0 SWC inventory

| SWC ID | Name | Allocation | ASIL / SEC *(illustrative / assumption)* | Primary requirements |
|---|---|---|---|---|
| `SWC-HPC-HYP-PRM` | Hypervisor and Partition Resource Manager | Hypervisor control partition plus safety MCU agent | ASIL-D(D) supervisor agent / QM hypervisor control | `REQ-HPC-SF-003`, `REQ-HPC-PERF-002`, `REQ-HPC-CFG-002`, `REQ-HPC-ENV-002` |
| `SWC-HPC-VSTATE-ORCH` | Vehicle State, Energy and Feature Orchestration | AUTOSAR AP adaptive application in ASIL-B(D) VM | ASIL-B(D) / P1 | `REQ-HPC-FR-001`, `REQ-HPC-FR-002`, `REQ-HPC-PERF-001`, `REQ-HPC-IF-001` |
| `SWC-HPC-UCM-BROKER` | OTA/UCM and Cross-HPC Service Broker | AUTOSAR AP `ara::vucm`/`ara::ucm` client plus `ECU-NW-BGW` broker VM | ASIL-B / SEC | `REQ-HPC-FR-003`, `REQ-HPC-SEC-002`, `REQ-HPC-SEC-003`, `REQ-HPC-DIAG-001` |

---

### 5.1 `SWC-HPC-HYP-PRM` — Hypervisor and Partition Resource Manager

Owns deterministic partition creation, CPU/memory/DMA budgeting, startup ordering, thermal/QM shedding, and the independent safety-MCU heartbeat channel. It never interprets vehicle actuation requests; it only enforces isolation and liveness.

#### 5.1.1 Block architecture

```mermaid
flowchart LR
    Boot["HSM verified boot and vehicle variant descriptor"]
    Cfg["Static partition manifest from REQ-HPC-CFG-002"]
    Hyp["SWC-HPC-HYP-PRM hypervisor control"]
    CPU["CPU and vCPU budget police"]
    MEM["Memory and DMA boundary police"]
    THM["Thermal policy agent"]
    SUP["Safety MCU supervisor agent"]
    AP1["ASIL-B(D) vehicle state VM"]
    AP2["QM UCM and broker VM"]
    SAF["ECU-SY-SAFE and safety MCU watchdog"]
    Dem["Dem and security event log"]
    Boot --> Hyp
    Cfg --> Hyp
    Hyp --> CPU --> AP1
    CPU --> AP2
    Hyp --> MEM --> AP1
    MEM --> AP2
    THM --> Hyp
    Hyp --> SUP --> SAF
    Hyp --> Dem
```

#### 5.1.2 Decision flowchart

```mermaid
flowchart TD
    Start["20 ms supervisor tick illustrative"]
    CheckHB["Check safety MCU and AP partition heartbeats"]
    CheckRes["Check CPU memory and DMA budgets"]
    CheckThm["Check case temperature against 95 C threshold illustrative"]
    HB_OK{"All mandatory heartbeats valid?"}
    Res_OK{"Budget overrun detected?"}
    Thm_OK{"Thermal budget exceeded?"}
    Quarantine["Quarantine or restart offending QM VM"]
    Shed["Shed QM VMs first and notify ECU-EN-TSUP"]
    Hold["Hold safety MCU reservation and mode digest"]
    Safe["Assert degraded state to ECU-SY-SAFE within FTTI"]
    Report["Report Dem event and timestamped security log"]
    Start --> CheckHB --> CheckRes --> CheckThm --> HB_OK
    HB_OK -->|"No"| Safe
    HB_OK -->|"Yes"| Res_OK
    Res_OK -->|"Yes"| Quarantine --> Report --> Hold
    Res_OK -->|"No"| Thm_OK
    Thm_OK -->|"Yes"| Shed --> Report --> Hold
    Thm_OK -->|"No"| Hold
    Safe --> Report
```

#### 5.1.3 Interaction sequence

```mermaid
sequenceDiagram
    participant BOOT as "HSM and verified boot"
    participant HYP as "SWC-HPC-HYP-PRM"
    participant SAF as "Safety MCU and ECU-SY-SAFE"
    participant VM1 as "ASIL-B(D) vehicle state VM"
    participant VM2 as "QM UCM and broker VM"
    participant DEM as "Dem"
    BOOT->>HYP: "Variant descriptor signature OK and A slot confirmed"
    HYP->>SAF: "Arm independent heartbeat and mode digest check"
    HYP->>VM1: "Launch with pinned vCPU memory and DMA limits"
    HYP->>VM2: "Launch QM partition with strict budget"
    loop Every 20 ms illustrative
        VM1->>HYP: "Partition heartbeat and mode digest"
        VM2->>HYP: "Partition heartbeat and resource usage"
        HYP->>SAF: "Supervisor heartbeat and last authoritative mode"
        SAF-->>HYP: "Supervisor acknowledgement or safe-state assertion"
    end
    alt QM VM overrun
        HYP->>VM2: "Quarantine and bounded restart"
        HYP->>DEM: "Report partition overrun event"
    else Safety MCU heartbeat lost
        SAF->>SAF: "Three-miss debounce and 60 ms timer illustrative"
        SAF->>VM1: "Freeze orchestration writes"
    end
```

#### 5.1.4 State machine

```mermaid
stateDiagram-v2
    state "Power Off" as OFF
    state "Secure Boot and Manifest Check" as BOOT
    state "Partition Startup" as START
    state "Active Isolated" as ACTIVE
    state "QM Shed and Quarantine" as DEG
    state "Thermal Derate" as THM
    state "Supervisor Safe Handover" as SAFE
    state "Controlled Restart" as REST
    [*] --> OFF
    OFF --> BOOT : "Authenticated wake and eFuse rails stable"
    BOOT --> START : "HSM signature and A/B slot confirmed"
    START --> ACTIVE : "All mandatory heartbeats valid and resource budgets armed"
    ACTIVE --> DEG : "QM CPU memory or DMA overrun"
    ACTIVE --> THM : "Case temperature above 95 C illustrative"
    DEG --> ACTIVE : "QM VM restarted within budget"
    THM --> ACTIVE : "Thermal demand satisfied and cool-down complete"
    ACTIVE --> SAFE : "Supervisor heartbeat lost or lockstep error"
    DEG --> SAFE : "Safety MCU reservation violated"
    THM --> SAFE : "Junction limit approach with coolant fault"
    SAFE --> REST : "Power cycle with UCM confirmation"
    REST --> BOOT : "Verified restart"
    SAFE --> [*] : "Vehicle off and EDR latched"
```

#### 5.1.5 Inputs and outputs

| Direction | Port / signal | Protocol / encoding | Unit / timing | E2E / protection | Source / sink |
|---|---|---|---|---|---|
| IN | `VariantDescriptor` | HSM-signed blob | variant ID, manifest CRC | Signature + HSM | `ECU-SY-PKI` / boot ROM |
| IN | `PartitionHeartbeat` | `ara::com` event / IPC | 20 ms period *(illustrative)* | Sequence counter + deadline | AP VMs |
| IN | `ThermalStatus` | SOME/IP event | C, throttle flag | E2E CRC + counter | `ECU-EN-TSUP` |
| OUT | `SupervisorHeartbeat` | Dedicated safety channel | 20 ms period *(illustrative)* | Dual-inverted safety state *(assumption)* | `ECU-SY-SAFE` |
| OUT | `QuarantineCommand` | Hypervisor IPC | immediate | Authenticated control | QM VM / `ara::exec` |
| OUT | `DemEvent` | AP `ara::diag` / CP `Dem` | on detection | StbM timestamp | `ECU-SY-DEM` |

#### 5.1.6 Scheduling and FFI budget

| Attribute | Value | Marking |
|---|---|---|
| Execution context | Safety MCU RTOS plus hypervisor control thread pinned to reserved core *(assumption)* | *(assumption)* |
| Period / WCET | 20 ms / <= 8 ms *(illustrative)* | `REQ-HPC-PERF-002` |
| Priority | Highest non-interrupt safety task; QM VM scheduling strictly lower | *(assumption)* |
| FFI budget | 20 percent reserved CPU, locked memory pages, DMA isolation via IOMMU *(assumption)* | `REQ-HPC-CFG-002` |

#### 5.1.7 Calibration

| Parameter | Default | Range | Variant | Safety class |
|---|---|---|---|---|
| `HB_PERIOD_MS` | 20 *(illustrative)* | 10–50 *(illustrative)* | All | ASIL-D(D) |
| `HB_MISS_DEBOUNCE` | 3 *(illustrative)* | 2–5 *(illustrative)* | All | ASIL-D(D) |
| `QM_CPU_BUDGET_PCT` | 60 *(assumption)* | 40–70 *(assumption)* | PSUV/CEV | QM |
| `THERMAL_SHED_C` | 95 *(assumption)* | 85–100 *(assumption)* | CVAN higher duty | ASIL-B(D) |

#### 5.1.8 Failure modes and DTC / UDS

| Failure mode | Detection | FTTI | Safe state | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|---|
| Supervisor heartbeat loss | `ECU-SY-SAFE` 3-miss debounce / 60 ms *(illustrative)* | <= 20 ms *(illustrative)* | Freeze orchestration; `ECU-SY-SAFE` asserts controlled deceleration | `U3000-49` | `0x19`, `0x22` read-only; `0x10 0x02` blocked |
| QM VM CPU or DMA overrun | Hypervisor budget police | <= 20 ms *(illustrative)* | Quarantine QM VM; ASIL VM unaffected | `B1D00-49` *(illustrative)* | `0x31 0x0201` self-test, `0x14` clear |
| Thermal shutdown | Case temperature above limit | <= 100 ms *(illustrative)* | QM shed then safe handover | `U3003-16` *(illustrative)* | `0x22` temperature DID; `0x85 02` suppression during OTA |
| Partition manifest CRC fault | HSM boot check | At boot | Refuse launch; last known-good A/B slot | `U0300-56` *(illustrative)* | `0x29` required before `0x2E` |

---

### 5.2 `SWC-HPC-VSTATE-ORCH` — Vehicle State, Energy and Feature Orchestration

Aggregates zone signals into a coherent vehicle-state snapshot, arbitrates power-mode, energy and thermal demands, and distributes authoritative decisions to zones and upper HPCs. Implements `ECU-EN-PWR`, `ECU-EN-TSUP`, `ECU-PT-TMS` and VHM aggregation aspects on `HPC-CENTRAL`.

#### 5.2.1 Block architecture

```mermaid
flowchart LR
    ZCU["ZCU-FL FR RL RR state and rim telemetry"]
    BMS["ECU-PT-BMS energy and HV limits"]
    ADAS["HPC-ADAS mode and warning requests"]
    HMI["HPC-COCKPIT HMI and thermal requests"]
    E2E["E2E check and safe-default substitution"]
    S2S["S2S translation and StbM stamping"]
    STORE["Coherent VehicleStateSnapshot"]
    ARB["Priority arbiter safety then propulsion then comfort"]
    PRM["SWC-HPC-HYP-PRM resource and thermal policy"]
    PUB["SOME/IP publish PowerMode ThermalDemand VehicleState"]
    VHM["ECU-SY-VHM health aggregation"]
    SAF["ECU-SY-SAFE mode digest"]
    ZCU --> E2E --> S2S --> STORE
    BMS --> E2E
    ADAS --> E2E
    HMI --> E2E
    STORE --> ARB --> PUB
    PRM --> ARB
    ARB --> VHM
    ARB --> SAF
    PUB --> ZCU
    PUB --> ADAS
    PUB --> HMI
```

#### 5.2.2 Decision flowchart

```mermaid
flowchart TD
    Tick["20 ms arbitration cycle illustrative"]
    Collect["Collect E2E-checked zone BMS ADAS and HMI demands"]
    Valid{"All critical inputs valid and fresh?"}
    Default["Substitute configured safe default and report Dem"]
    Thermal{"Thermal or energy limit active?"}
    Shed["Apply comfort shedding and publish ThermalDemand"]
    Safety{"Safety demand or supervisor constraint present?"}
    Priority["Select highest priority authoritative mode"]
    Delta{"Mode changed since last cycle?"}
    Hold["Hold last authoritative mode and publish snapshot"]
    Digest["Send mode digest to ECU-SY-SAFE and publish SOME/IP"]
    Tick --> Collect --> Valid
    Valid -->|"No"| Default --> Thermal
    Valid -->|"Yes"| Thermal
    Thermal -->|"Yes"| Shed --> Safety
    Thermal -->|"No"| Safety
    Safety -->|"Yes"| Priority
    Safety -->|"No"| Delta
    Priority --> Delta
    Delta -->|"Yes"| Digest
    Delta -->|"No"| Hold --> Digest
```

#### 5.2.3 Interaction sequence

```mermaid
sequenceDiagram
    participant ZCU as "ZCU-FL"
    participant BMS as "ECU-PT-BMS"
    participant ORCH as "SWC-HPC-VSTATE-ORCH"
    participant PRM as "SWC-HPC-HYP-PRM"
    participant SAF as "ECU-SY-SAFE"
    participant HMI as "HPC-COCKPIT"
    ZCU->>ORCH: "Zone telemetry and DoorLockCommand status with E2E"
    BMS->>ORCH: "HV energy limit and thermal budget"
    ORCH->>ORCH: "Verify E2E CRC counter and StbM freshness"
    alt Invalid PDU detected
        ORCH->>ORCH: "Substitute safe default and report Dem"
    end
    PRM->>ORCH: "Thermal shed level and partition budget status"
    ORCH->>ORCH: "Arbitrate authoritative power mode"
    ORCH->>SAF: "Mode digest with sequence counter"
    ORCH->>ZCU: "SOME/IP PowerMode and ThermalDemand"
    ORCH->>HMI: "SOME/IP VehicleStateSnapshot and warning flags"
    SAF-->>ORCH: "Supervisor acknowledgement or safe-state assertion"
```

#### 5.2.4 State machine

```mermaid
stateDiagram-v2
    state "Boot and State Resync" as RESYNC
    state "Active Arbitration" as ACTIVE
    state "Thermal or Energy Shed" as SHED
    state "Zone Degraded" as DEG
    state "Frozen Last Mode" as FROZEN
    state "Safe Handover" as SAFE
    [*] --> RESYNC
    RESYNC --> ACTIVE : "Four valid zone heartbeats and coherent snapshot"
    ACTIVE --> SHED : "Thermal or energy demand above threshold illustrative"
    SHED --> ACTIVE : "Demand within threshold and comfort restored"
    ACTIVE --> DEG : "One zone heartbeat invalid or E2E fault"
    DEG --> ACTIVE : "Zone restarted and state resynced"
    ACTIVE --> FROZEN : "Supervisor requests hold or diagnostic session active"
    DEG --> FROZEN : "Multiple zone losses"
    FROZEN --> ACTIVE : "Fault cleared and supervisor release"
    SHED --> SAFE : "Coolant fault and junction limit approach"
    FROZEN --> SAFE : "Supervisor heartbeat lost at ECU-SY-SAFE"
    SAFE --> [*] : "EDR latched and controlled deceleration complete"
```

#### 5.2.5 Inputs and outputs

| Direction | Port / signal | Protocol / encoding | Unit / timing | E2E / protection | Source / sink |
|---|---|---|---|---|---|
| IN | `ZoneState` | SOME/IP event via S2S | 20 ms *(illustrative)* | E2E CRC + counter | `ZCU-*` |
| IN | `EnergyLimit` / `HVLimits` | SOME/IP field | kW, C, V | E2E + TLS for cloud-derived limits | `ECU-PT-BMS` |
| IN | `ThermalStatus` | SOME/IP event | C, W | E2E CRC | `ECU-EN-TSUP`, `ECU-PT-TMS` |
| OUT | `PowerMode` | SOME/IP event | enum, 20 ms *(illustrative)* | E2E + freshness timestamp | `ZCU-*`, `HPC-COCKPIT` |
| OUT | `ThermalDemand` | SOME/IP event | W, pump/fan duty | E2E + counter | `ZCU-*`, `ECU-EN-TSUP` |
| OUT | `ModeDigest` | Safety channel | 20 ms *(illustrative)* | Dual-inverted safety state *(assumption)* | `ECU-SY-SAFE` |

#### 5.2.6 Scheduling and FFI budget

| Attribute | Value | Marking |
|---|---|---|
| Execution context | AP adaptive application on ASIL-B(D) VM, PSE51 threads *(assumption)* | AUTOSAR AP R24-11 PSE51 |
| Period / WCET | 20 ms / <= 12 ms *(illustrative)* | `REQ-HPC-PERF-001` |
| Priority | Highest AP VM thread; no direct actuator port | *(assumption)* |
| Resource cap | 2 vCPU, 512 MiB locked RAM *(illustrative)* | `REQ-HPC-CFG-002` |

#### 5.2.7 Calibration

| Parameter | Default | Range | Variant | Safety class |
|---|---|---|---|---|
| `ARB_CYCLE_MS` | 20 *(illustrative)* | 10–50 *(illustrative)* | All | ASIL-B(D) |
| `INPUT_FRESHNESS_MS` | 60 *(illustrative)* | 40–100 *(illustrative)* | All | ASIL-B(D) |
| `COMFORT_SHED_C` | 90 *(assumption)* | 80–98 *(assumption)* | CVAN extended duty | QM |
| `MODE_HYSTERESIS_MS` | 200 *(illustrative)* | 100–500 *(illustrative)* | All | ASIL-B(D) |

#### 5.2.8 Failure modes and DTC / UDS

| Failure mode | Detection | FTTI | Safe state | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|---|
| Corrupt or stale `ZoneState` | E2E CRC/counter or age > 60 ms *(illustrative)* | <= 60 ms *(illustrative)* | Safe-default substitution, freeze mode changes | `U0140-87` | `0x19`, `0x22` zone DID, `0x85 02` during OTA |
| Implausible BMS energy limit | Plausibility range and cross-check with HV status | <= 100 ms *(illustrative)* | Hold last authoritative mode, request safe handover | `U0401-87` | `0x22` power-mode DID; `0x2E` gated by `0x29` |
| SOME/IP publish deadline miss | Execution-management deadline supervision *(assumption)* | <= 60 ms *(illustrative)* | Freeze orchestration; supervisor mode digest held | `U0422-87` *(illustrative)* | `0x31 0x0201`, `0x14` |
| Thermal demand conflict with cooling availability | `ECU-EN-TSUP` arbitration rejection | <= 100 ms *(illustrative)* | Comfort shed then `ECU-SY-SAFE` handover | `U0293-87` *(illustrative)* | `0x22` thermal DID |

---

### 5.3 `SWC-HPC-UCM-BROKER` — OTA/UCM and Cross-HPC Service Broker

Implements the vehicle-level campaign controller (`ara::vucm`) and local update client (`ara::ucm`) on `HPC-CENTRAL`, plus the allowlisted `ECU-NW-BGW` service broker. UCM is specified as an `ara::com` service (not direct APIs and not diagnostic services), exposes `PackageManagement` with transfer, process, activate, rollback, finish and history operations, and explicitly does **not** enforce client authentication or initiate the update itself; those duties are assigned to this SWC together with `ara::iam`, HSM signature verification and `ECU-SY-OTA`.

#### 5.3.1 Block architecture

```mermaid
flowchart LR
    BACK["OEM backend signed vehicle package"]
    TLS["TLS 1.3 and mutual PKI"]
    IAM["ara::iam and HSM signature verification"]
    TARA["TARA policy and updatable-state gate"]
    VUCM["ara::vucm campaign coordinator"]
    UCM["ara::ucm PackageManagement daemon"]
    SM["ara::sm State Management"]
    AB["A/B inactive slot and UFS"]
    BRK["ECU-NW-BGW allowlisted SOME/IP and DDS broker"]
    FW["ECU-NW-FW policy and IDS mirror"]
    DCM["ECU-SY-DCM Dcm and Dem"]
    BACK --> TLS --> IAM --> TARA --> VUCM
    VUCM --> UCM --> SM --> AB
    VUCM <-->|"Campaign state and consent"| DCM
    VUCM --> BRK --> FW
    BRK <-->|"Authorised offers"| SVC["HPC-ADAS and HPC-COCKPIT services"]
```

#### 5.3.2 Decision flowchart

```mermaid
flowchart TD
    Recv["Receive signed vehicle package or service offer"]
    Auth{"HSM signature and ara::iam authorisation OK?"}
    Deny["Deny and log timestamped security event"]
    State{"Vehicle in updatable state and variant compatible?"}
    Defer["Defer campaign and report vehicle condition"]
    Transfer["TransferStart TransferData TransferExit to inactive A/B slot"]
    CRC{"Package CRC and dependency check OK?"}
    Revert["RevertProcessedSwPackages and report Dem"]
    Activate["Activate via ara::sm Verify function groups"]
    Verify{"Activation verification OK?"}
    Rollback["Rollback to known functional state and retain RXSWIN"]
    Finish["Finish cleanup and publish GetHistory GetProgress"]
    Recv --> Auth
    Auth -->|"No"| Deny
    Auth -->|"Yes"| State
    State -->|"No"| Defer
    State -->|"Yes"| Transfer --> CRC
    CRC -->|"No"| Revert
    CRC -->|"Yes"| Activate --> Verify
    Verify -->|"No"| Rollback
    Verify -->|"Yes"| Finish
```

#### 5.3.3 Interaction sequence

```mermaid
sequenceDiagram
    participant BACK as "OEM backend"
    participant VUCM as "ara::vucm campaign"
    participant UCM as "ara::ucm PackageManagement"
    participant SM as "ara::sm State Management"
    participant DCM as "ECU-SY-DCM"
    participant TGT as "ZCU-FL target ECU"
    BACK->>VUCM: "Authenticated vehicle package and campaign consent"
    VUCM->>VUCM: "Verify signature variant applicability and dependencies"
    VUCM->>DCM: "Request updatable state 0x10 0x02 0x28 0x85 02"
    DCM-->>VUCM: "Standstill and voltage conditions satisfied"
    VUCM->>UCM: "TransferStart TransferData TransferExit"
    UCM->>UCM: "ProcessSwPackage into inactive A/B slot"
    VUCM->>UCM: "Activate with GetProgress monitoring"
    UCM->>SM: "Request update session and stop outdated processes"
    SM-->>UCM: "Function groups set to Verify"
    alt Verification positive
        UCM-->>VUCM: "Activate confirmed"
        VUCM->>BACK: "Confirmation and RXSWIN 0xF195 illustrative"
    else Verification failure
        UCM->>SM: "Rollback to previous Software Clusters"
        UCM-->>VUCM: "Rollback complete and Dem event reported"
    end
    VUCM->>TGT: "Dispatch signed target package over secured gateway"
    VUCM->>UCM: "Finish cleanup and GetHistory"
```

#### 5.3.4 State machine

```mermaid
stateDiagram-v2
    state "Idle and Version Reporting" as IDLE
    state "Package Authenticated and Buffered" as BUFFER
    state "Preparation Transfer and Process" as PREP
    state "Activation and Verify" as ACT
    state "Cleanup and Confirmation" as CLEAN
    state "Revert Processed Packages" as REVERT
    state "Rollback to Known Good" as ROLL
    state "Service Broker Active" as BROKER
    [*] --> IDLE
    IDLE --> BUFFER : "HSM signature and IAM authorisation OK"
    BUFFER --> PREP : "Updatable state granted and resources sufficient"
    BUFFER --> IDLE : "Campaign deferred or cancelled"
    PREP --> ACT : "Activate called after dependency checks"
    PREP --> REVERT : "Transfer or CRC error"
    REVERT --> IDLE : "RevertProcessedSwPackages complete"
    ACT --> CLEAN : "State Management Verify positive"
    ACT --> ROLL : "Verify failure or timeout illustrative"
    ROLL --> IDLE : "Previous known functional state restored"
    CLEAN --> IDLE : "Finish cleanup and history recorded"
    IDLE --> BROKER : "Allowlisted SOME/IP-SD or DDS participant"
    BROKER --> IDLE : "Subscription cancelled or policy revoked"
```

#### 5.3.5 Inputs and outputs

| Direction | Port / signal | Protocol / encoding | Unit / timing | E2E / protection | Source / sink |
|---|---|---|---|---|---|
| IN | `VehiclePackage` | TLS 1.3 + signed manifest | bytes, campaign ID | X.509 mTLS + HSM signature | OEM backend |
| IN/OUT | `PackageManagement` | `ara::com` service interface | `TransferData` blocks, `GetProgress` | `ara::iam` access control *(added by this SWC)* | `ECU-SY-OTA`, diagnostic client |
| OUT | `UpdateSessionRequest` | UDS `0x10 0x02`, `0x28`, `0x85 02` | gated on standstill | `0x29` Authentication | `ECU-SY-DCM`, `ZCU-*` |
| IN/OUT | `ServiceOffer` / `SubscribeEvent` | SOME/IP-SD and DDS discovery | event-driven | Signed allowlist + MACsec | `ECU-NW-BGW`, `HPC-ADAS` |
| OUT | `SecurityEvent` | StbM-timestamped log | on rejection | HSM-backed integrity | `ECU-SY-SEC`, `ECU-SY-SOC` |
| OUT | `RXSWIN` | UDS `DID 0xF195` *(illustrative)* | on read | Read-only after confirmation | Workshop tester / R156 audit |

#### 5.3.6 Scheduling and FFI budget

| Attribute | Value | Marking |
|---|---|---|
| Execution context | AP adaptive application in QM VM with controlled access to `ara::vucm`/`ara::ucm` daemons *(assumption)* | *(assumption)* |
| Campaign progress tick | 100 ms *(illustrative)*; UCM transfer bounded by available storage | *(illustrative)* |
| Broker offer processing | <= 20 ms per discovery burst *(illustrative)* | `REQ-NW-PERF-002` |
| FFI rule | Broker has no actuator service IDs; safety-related mode updates never depend on campaign progress | `REQ-HPC-SF-003` |

#### 5.3.7 Calibration

| Parameter | Default | Range | Variant | Safety class |
|---|---|---|---|---|
| `CAMPAIGN_CONSENT_REQUIRED` | true | true/false | CEV/PSUV; fleet policy CVAN | SEC |
| `ACTIVATION_TIMEOUT_MS` | 30000 *(illustrative)* | 10000–60000 *(illustrative)* | All | ASIL-B / SEC |
| `MAX_CONCURRENT_TRANSFERS` | 2 *(assumption)* | 1–4 *(assumption)* | All | QM |
| `BROKER_ALLOWLIST_REVISION` | signed hash | HSM-managed | All | SEC |

#### 5.3.8 Failure modes and DTC / UDS

| Failure mode | Detection | FTTI | Safe state | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|---|
| Tampered or replayed package | HSM signature and monotonic campaign counter | At transfer start | Reject package; log security event | `U0300-56` *(illustrative)* | `0x27`/`0x29` required; NRC `0x34` on writes |
| Activation verification failure | `ara::sm` Verify negative response | `ACTIVATION_TIMEOUT_MS` *(illustrative)* | `Rollback()` to known functional state; keep RXSWIN | `U0300-56` / `B1D00-49` *(illustrative)* | `0x19`, `0x22 0xF195`, `0x31 0x0202` |
| Unlisted SOME/IP-SD or DDS offer | Signed service allowlist in `ECU-NW-BGW` | <= 20 ms *(illustrative)* | Drop offer, rate-limit source, IDS mirror | `U0101-87` *(illustrative)* | `0x22` security-event DID |
| UDS write attempted while moving | Standstill check < 5 km/h *(illustrative)* | Immediate | Reject with NRC `0x22` / `0x34` | No DTC (security event logged) | `0x2E`/`0x31`/`0x34` gated by `0x29` |

---

## 6. Cross-SWC Failure, Safe-State and Diagnostics Orchestration

The sequence below integrates G1–G5 placement with ISO 26262 safe-state handover and ISO/SAE 21434 forensic logging. `HPC-CENTRAL` freezes orchestration and holds the last authoritative mode; `ECU-SY-SAFE` and local G1/G4 islands carry the vehicle to a safe state, while OTA and diagnostic writes are blocked.

```mermaid
sequenceDiagram
    participant ZCU as "ZCU-FL"
    participant ORCH as "SWC-HPC-VSTATE-ORCH"
    participant HYP as "SWC-HPC-HYP-PRM"
    participant SAF as "ECU-SY-SAFE"
    participant EDGE as "G1 local brake and steer ECU"
    participant UCM as "SWC-HPC-UCM-BROKER"
    participant TST as "Diagnostic tester"
    ZCU->>ORCH: "ZoneHeartbeat with sequence counter"
    ORCH->>HYP: "Mode digest and partition liveness"
    HYP->>SAF: "Supervisor heartbeat"
    Note over HYP,SAF: Fault injection: compute SoC power cut
    SAF->>SAF: "Three-miss debounce and 60 ms timer illustrative"
    SAF->>EDGE: "Assert safe-state request on independent channel"
    EDGE->>EDGE: "Controlled deceleration and HV inhibition"
    SAF->>UCM: "Block campaign activation and diagnostic writes"
    TST->>UCM: "UDS 0x2E write attempt"
    UCM-->>TST: "NRC 0x22 conditions not correct"
    SAF->>SAF: "Latch EDR evidence and timestamped security log"
```

### 6.1 Consolidated DTC and UDS discipline

| DTC *(illustrative)* | Condition | Owner SWC | Primary UDS services |
|---|---|---|---|
| `U3000-49` | Supervisor heartbeat loss or internal control module failure | `SWC-HPC-HYP-PRM` | `0x19`, `0x22`, `0x14` |
| `B1D00-49` *(illustrative)* | Partition overrun or UCM activation failure | `SWC-HPC-HYP-PRM`, `SWC-HPC-UCM-BROKER` | `0x19`, `0x31 0x0201`, `0x14` |
| `U0140-87` | Lost communication with zonal/body controller | `SWC-HPC-VSTATE-ORCH` | `0x19`, `0x22` |
| `U0401-87` | Implausible powertrain/BMS data | `SWC-HPC-VSTATE-ORCH` | `0x19`, `0x22` |
| `U0300-56` *(illustrative)* | Incompatible or unverified software / variant mismatch | `SWC-HPC-UCM-BROKER` | `0x22 0xF195`, `0x31 0x0202` |
| `U3003-16` *(illustrative)* | Supply voltage out of range | `SWC-HPC-HYP-PRM` | `0x19`, `0x22` |

**Diagnostic gate:** `0x29` Authentication (preferred over `0x27`) plus standstill < 5 km/h *(illustrative)* and voltage checks precede `0x2E`, `0x2F`, `0x31`, `0x34`–`0x37`; `0x85 02` suppresses cascade DTCs during update sessions; DoIP terminates at `ECU-NW-DIAG` with TLS on port 3496 *(assumption)*.

---

## 7. Open Calibration Ledger and Gaps

- Confirm partition CPU/memory/DMA budgets and thermal thresholds against the selected silicon and cooling solution; all power, thermal and timing figures above are *(illustrative)* or *(assumption)*.
- Close the DFA for ASIL decomposition between `HPC-CENTRAL` safety MCU and `ECU-SY-SAFE`, including common-cause supply, clock and software update dependencies (ISO 26262-9 Clause 5).
- Select the E2E profile, TSN 802.1DG profile, DoIP TLS enablement and gPTP grandmaster/backup role for each variant; record the decision in the variant manifest.
- Allocate `ECU-NW-*` vECU instances between `HPC-CENTRAL` and `ZCU-*` per `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` (D7 baseline §10).
- Confirm SOTIF ODD assumptions for orchestrated comfort/thermal features where no functional-safety ASIL applies.

---

## Reality Cross-Check

- **Derived reference architecture:** the four-zone plus three-HPC topology and the three SWCs of this dossier are an engineering derivation from the 153-entry [canonical catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) and the [D7 domain derivation](../domains/07-zonal-gateways-and-hpc.md), not a bill of materials of one production vehicle.
- **Standard-defined facts checked against primary sources:** AUTOSAR AP R24-11 `ara::ucm` exposes `PackageManagement` via `ara::com` with `TransferStart`/`TransferData`/`TransferExit`, `ProcessSwPackage`, `Activate`, `Rollback`, `Finish`, `GetProgress`, `GetHistory` and `GetSwClusterInfo`; UCM does **not** initiate the update, does **not** expose diagnostic services, and explicitly does **not** enforce client authentication, access control or confidentiality, which are assigned here to `ECU-SY-OTA`, `ara::iam`, HSM verification and TLS; `ara::vucm` coordinates vehicle-wide campaigns, vehicle state, driver consent and recovery; activation requests an update session from State Management and verifies function groups in `Verify` mode; AP adaptive applications are restricted to POSIX PSE51 for freedom from interference; MACsec is a Layer 2 IEEE 802.1AE mechanism with an MKA daemon (IEEE 802.1X-2020), transparent to `ara::com`, with configurable bypass rules; AP R24-11 adds MACsec cryptographic protection and IEEE 1722 signal-service-translation support in Communication Management.
- **ASIL decomposition checked:** ISO 26262-9:2018 Clause 5 permits decomposition of safety *requirements* (not safety goals) to sufficiently independent elements per Table 1, requires dependent failure analysis to justify independence (homogeneous redundancy alone is insufficient), and leaves random hardware failure metrics at the original ASIL. This dossier therefore caps `HPC-CENTRAL` with an independent safety MCU plus `ECU-SY-SAFE` and never places G1 ASIL-D actuation solely on the central HPC.
- **Cybersecurity and update regulation checked:** ISO/SAE 21434:2021 is a technology-agnostic risk-management framework covering concept through decommissioning and supports UNECE WP.29 compliance; UN R155 governs CSMS and UN R156 governs SUMS, software identification (RXSWIN), authenticated updates and recovery. Because neither standard prescribes concrete cryptography, TLS 1.3, MACsec, SecOC, `0x29` Authentication and HSM-backed signing are recorded as explicit engineering decisions *(assumption)*.
- **Contradictions resolved:** (1) DoIP base transport offers no authentication or encryption by itself, so TLS on port 3496 *(assumption)* and `0x29` Authentication are mandatory engineering gates; (2) UCM provides no client authentication, so campaign authorization and signature verification sit above UCM in `SWC-HPC-UCM-BROKER`; (3) DDS and SOME/IP-SD are distinct middleware bindings, so `ECU-NW-BGW` performs allowlisted service bridging rather than treating them as one protocol; (4) S2S translation in R24-11 is specified for CP↔AP interoperability, so the gateway translation SWC is the single conversion point.

---
`HPC-CENTRAL` consolidation, interference and storage-lifetime controls map to `G5-029`, `G5-030`, `G5-031`, `W2-009`, `G1-037`, `G1-044` and `G8-009` on SOA deployment, hypervisor qualification, accelerator determinism and thermal/storage wear.

## References

1. AUTOSAR — *Specification of Update and Configuration Management (AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf)*, R24-11 — <https://autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf> — accessed 2026-12-26.
2. AUTOSAR — *Requirements on Update and Configuration Management (AUTOSAR_AP_RS_UpdateAndConfigurationManagement.pdf)*, R24-11 — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_RS_UpdateAndConfigurationManagement.pdf> — accessed 2026-12-26.
3. AUTOSAR — *Explanation of Adaptive Platform Design (PSE51, Machine, OS)*, R24-11 — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf> — accessed 2026-12-26.
4. AUTOSAR — *Adaptive Platform Release Overview (Communication Management changes)*, R24-11 — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf> — accessed 2026-12-26.
5. AUTOSAR — *Explanation of MACsec and MKA Protocols implementation and configuration guidelines*, R24-11 — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_MACsec.pdf> — accessed 2026-12-26.
6. AUTOSAR — *Adaptive Platform overview (`ara::ucm`, `ara::vucm`, POSIX OS)* — <https://www.autosar.org/standards/adaptive-platform> — accessed 2026-12-26.
7. ISO — *ISO 26262-9:2018, Road vehicles — Functional safety — Part 9: ASIL-oriented and safety-oriented analyses* — <https://www.iso.org/standard/68391.html> — accessed 2026-12-26.
8. ISO/SAE — *ISO/SAE 21434:2021, Road vehicles — Cybersecurity engineering* — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26.
9. UNECE — *UN Regulation No. 155 — Cyber security and cyber security management system* — <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security> — accessed 2026-12-26.
10. UNECE — *UN Regulation No. 156 — Software update and software update management system* — <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update> — accessed 2026-12-26.
11. ISO — *ISO 14229-1:2020, Road vehicles — Unified diagnostic services (UDS)* — <https://www.iso.org/standard/72439.html> — accessed 2026-12-26.
12. ISO — *ISO 13400-2:2025, Road vehicles — Diagnostic communication over Internet Protocol (DoIP)* — <https://www.iso.org/standard/87961.html> — accessed 2026-12-26.
[Frozen research evidence index](../../../research/KNOWLEDGE_INDEX.md)

