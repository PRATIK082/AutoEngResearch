# V-Model Plan 103 — ADAS/ADS Perception-to-Actuation Fail-Operational Chain and MRM

**Feature Branch**: `103-adas-fail-operational-mrm`  
**Created**: 2026-12-26  
**Status**: Approved  
**Toolchain**: GitHub Spec Kit 1.5.1 + `spec-kit-v-model` v0.7.2 (plain-code references only; local-only installations are never linked)  
**Input**: [specification.md](./specification.md) · [tasks.md](./tasks.md) · [design.md](./design.md) · [traceability-matrix.md](./traceability-matrix.md) · [level-chain.md](./level-chain.md)  
**Baseline**: [153-ID canonical ECU census](../../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [SDV V-Model Deep Research Protocol](../../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [D3 web-evidence](../../web-evidence/03-adas-autonomous-driving.md)

---

## 1. Planning Premise and Level Contract

This plan implements the ASPICE 4.1 and ISO 26262:2018 V-Model levels `SYS.1`, `SYS.2`, `HWE`, `SWE.1`, `SWE.2`, `SWE.3` and `SWE.4` for the perception-to-actuation fail-operational chain and minimum-risk manoeuvre (MRM). Every development work product is paired with a verification plan (`ATP`, `STP`, `ITP`, `UTP`), carries `**Status**: Approved` at its exit gate, and declares an explicit **Implements**: directive pointing to at least one requirement or design ID from the immediately preceding development level.

**Production-class constraint:** production L2+ chains in this plan are **ASIL-D fail-silent without actuator redundancy** *(assumption)*. The dual-compute, independent safety-island evaluator, `ECU-CH-BBW-RED` switchover and hands-off MRM path are **forward-looking L3/L4** and are developed as conditional work products gated on OEM HARA, ISO 26262-9:2018 Clause 5 decomposition/DFA evidence, SOTIF acceptance and UN R157 type approval for the declared ODD. No plan task asserts a production L3/L4 certification claim.

**Canonical ID discipline:** `ECU-AD-SAFETY-ISLAND` is a role alias for the `SAFETY-ISLAND`-hosted canonical IDs `ECU-AD-CA` and `ECU-AD-CTRL`; it is not an additional row in the 153-ID census. `SAFETY-ISLAND` is the canonical host token.

**Architecture layers and responsibility split:**
1. Sensor rim and zonal terminations: `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` aggregate ISO 23150/ADI logical sensor interfaces, eFuse power and zone heartbeats.
2. TSN backbone and timebase: `ECU-NW-TSYNC`, `ECU-NW-SW`, `ECU-NW-FW` distribute IEEE 802.1AS `gPTP`/StbM, Qbv/Qci/FRER and MACsec.
3. Central ADAS compute (`HPC-ADAS`): `ECU-AD-DC`, `ECU-AD-SF`, `ECU-AD-PLN`, `ECU-AD-ADS`, `ECU-AD-CA` primary path with SEooC assumptions of use and FFI.
4. Independent safety island (`SAFETY-ISLAND`): `ECU-AD-CTRL`, `ECU-AD-CA` redundant evaluator, `ECU-SY-SAFE`, `ECU-CH-BBW`, `ECU-CH-BBW-RED`, `ECU-CH-EPS`, `ECU-SY-EDR`.
5. Actuation authority stays in D2: D3 emits requests; D2 arbitrates against driver input, dynamics and its own diagnostics.

---

## 2. Development Work Products (`SYS-*`, `ARCH-*`, `MOD-*`)

### 2.1 SYS.1 — Vehicle and System Requirements

| ID | Work product and statement | ASPICE / ISO 26262 | **Implements**: | Paired test | Gate |
|---|---|---|---|---|---|
| `SYS-MRM-001` | Item definition, ODD declaration (ISO 34503:2023 taxonomy), L2+ fail-silent versus L3 fail-operational boundary and stakeholder requirements for perception-to-actuation. | SYS.1 / Item definition, Stakeholder reqs | `REQ-MRM-FUN-001`, `REQ-MRM-CFG-001`, `REQ-MRM-CFG-002` | `ATP-MRM-001`, `ATP-MRM-015` | **Status**: Approved |
| `SYS-MRM-002` | HARA and Safety Goal `SG-MRM-001` (ASIL-D *(illustrative)*) with hazards `HAZ-MRM-001`..`HAZ-MRM-010`, FTTI and safe states; SOTIF hazard and trigger-condition analysis per ISO 21448:2022. | SYS.1 / HARA, Safety Goals, SOTIF | `REQ-MRM-SAF-001`, `REQ-MRM-SAF-004`, `HAZ-MRM-001`..`010` | `ATP-MRM-002`, `ATP-MRM-003`, `ATP-MRM-005` | **Status**: Approved |
| `SYS-MRM-003` | Vehicle-level functional and timing concept: ISO 23150 sensor health, `gPTP` timebase, zone degradation, end-to-end latency and capture-skew budgets. | SYS.1 / Functional safety concept | `REQ-MRM-PRF-001`, `REQ-MRM-PRF-002`, `REQ-MRM-PRF-003`, `REQ-MRM-IF-003` | `ATP-MRM-002`, `ATP-MRM-004` | **Status**: Approved |
| `SYS-MRM-004` | ISO 26262-9:2018 Clause 5 ASIL decomposition concept (`ASIL B(D) + ASIL B(D)` *(illustrative Table 1 tuple)*), SEooC assumptions of use for the AP and hypervisor, and DFA plan for dependent failures. | SYS.1 / Functional safety concept | `REQ-MRM-SAF-001`, `REQ-MRM-SAF-002` | `ATP-MRM-005` | **Status**: Approved |
| `SYS-MRM-005` | UN R157 Rev.1 transition-demand, driver handover and MRM system requirements, including 4 s escalation, earliest 10 s MRM, immediate severe-failure MRM, <=4.0 m/s² aim, hazard lights, standstill and restart lock. | SYS.1 / Regulatory concept | `REQ-MRM-FUN-003`, `REQ-MRM-PRF-004`, `REQ-MRM-SAF-005` | `ATP-MRM-006`, `ATP-MRM-007` | **Status**: Approved |
| `SYS-MRM-006` | Redundant actuation concept for `ECU-CH-BBW` / `ECU-CH-BBW-RED` and `ECU-CH-EPS`, plus UN R152 Supp 6 draft AEBS/ADS arbitration interlock. | SYS.1 / Functional safety concept | `REQ-MRM-FUN-004`, `REQ-MRM-FUN-005`, `REQ-MRM-SAF-006` | `ATP-MRM-008`, `ATP-MRM-009`, `ATP-MRM-010` | **Status**: Approved |
| `SYS-MRM-007` | Independent safety-plane concept: `ECU-SY-SAFE` hard-wired safe-state gate, `ECU-SY-EDR` evidence and FFI/dependent-failure constraints on power, clock, bus and key material. | SYS.1 / Functional safety concept | `REQ-MRM-SAF-003`, `REQ-MRM-DIA-003`, `REQ-MRM-SEC-004` | `ATP-MRM-011`, `ATP-MRM-012` | **Status**: Approved |
| `SYS-MRM-008` | SOTIF ODD-exit, trigger-condition catalogue and scenario acceptance criteria per ISO 21448:2022 Clauses 6–7 and ISO 34505:2025. | SYS.1 / SOTIF concept | `REQ-MRM-SAF-004`, `REQ-MRM-ENV-005` | `ATP-MRM-003` | **Status**: Approved |
| `SYS-MRM-009` | Diagnostics, security and variant/update concept (CSMS, SUMS, RXSWIN, secured EDR retrieval). | SYS.1 / Regulated concept | `REQ-MRM-DIA-001`..`004`, `REQ-MRM-SEC-001`..`004`, `REQ-MRM-CFG-004` | `ATP-MRM-013`, `ATP-MRM-014`, `ATP-MRM-015` | **Status**: Approved |
| `SYS-MRM-010` | TARA and threat scenarios for spoofed motion requests, forged MRM inhibit, V2X certificate abuse and bus flooding; environmental qualification concept. | SYS.1 / TARA and environmental concept | `REQ-MRM-SEC-001`..`004`, `REQ-MRM-SAF-006`, `REQ-MRM-ENV-001`..`005` | `ATP-MRM-013`, `ATP-MRM-016` | **Status**: Approved |

### 2.2 SYS.2 — System Architectural Design and Technical Safety Requirements

| ID | Work product and statement | **Implements**: | Paired test | Gate |
|---|---|---|---|---|
| `SYS2-MRM-001` | Allocate perception-to-fusion to `HPC-ADAS` (`ECU-AD-DC`, `ECU-AD-SF`), rim termination to `ZCU-*`, independent evaluator to `SAFETY-ISLAND` (`ECU-AD-CA`, `ECU-AD-CTRL`), and actuation authority to D2. | `SYS-MRM-001`, `REQ-MRM-FUN-001` | `STP-MRM-001` | **Status**: Approved |
| `SYS2-MRM-002` | Technical Safety Requirements `TSR-MRM-001`..`TSR-MRM-006`: independent envelope check, mismatch -> MRM, sensor quarantine, timebase freeze, safe-state gate and independent supply/clock/CAN FD. | `SYS-MRM-002`, `SYS-MRM-004`, `REQ-MRM-SAF-001`, `REQ-MRM-SAF-002` | `STP-MRM-002`, `STP-MRM-006` | **Status**: Approved |
| `SYS2-MRM-003` | Timebase and network architecture: `gPTP` grandmaster redundancy, BMCA, StbM, Qbv gates, Qci filtering, FRER dual planes, MACsec and zone heartbeat supervision. | `SYS-MRM-003`, `REQ-MRM-PRF-003`, `REQ-MRM-IF-003` | `STP-MRM-003` | **Status**: Approved |
| `SYS2-MRM-004` | Fault-degradation matrix for every sensor, fusion, timebase, compute, brake, steering and supply fault with explicit safe state and FTTI. | `SYS2-MRM-002`, `HAZ-MRM-001`..`010` | `STP-MRM-002`, `STP-MRM-008` | **Status**: Approved |
| `SYS2-MRM-005` | FFI and dependent-failure argument for shared GPU/NPU/DDR, hypervisor partitions, resource groups, independent power/clock/bus and security/diagnostic isolation. | `SYS-MRM-004`, `SYS-MRM-007`, `REQ-MRM-SAF-002` | `STP-MRM-009`, `STP-MRM-010` | **Status**: Approved |

### 2.3 HWE — Hardware Requirements

| ID | Work product and statement | **Implements**: | Paired test | Gate |
|---|---|---|---|---|
| `HWE-MRM-001` | `HPC-ADAS` compute class: dual ADAS SoC partition class, lockstep safety MCU interface, HSM, time-space partitioning and memory protection; AP SEooC hardware assumptions. | `SYS2-MRM-001`, `SYS2-MRM-005`, `REQ-MRM-PRF-005` | `STP-MRM-005` | **Status**: Approved |
| `HWE-MRM-002` | Independent unswitched 12 V branch, hold-up storage *(assumption: 10 s)*, independent clock, dedicated CAN FD transceiver and eFuse separation for `ECU-CH-BBW` / `ECU-CH-BBW-RED` / `ECU-SY-SAFE`. | `SYS-MRM-006`, `SYS-MRM-007`, `REQ-MRM-ENV-002` | `STP-MRM-007` | **Status**: Approved |
| `HWE-MRM-003` | `ECU-SY-SAFE` hardware safe-state gate: dual-inverted safety state storage, windowed watchdog, program-flow/lockstep monitoring and direct hard-wired outputs. | `SYS-MRM-007`, `REQ-MRM-SAF-003` | `STP-MRM-007`, `ATP-MRM-011` | **Status**: Approved |
| `HWE-MRM-004` | UN R10 EMC, ISO 16750 / LV 124 electrical and environmental qualification, thermal derate hierarchy and power budget verification across `HPC-ADAS`, `ZCU-*` and safety island. | `SYS-MRM-010`, `REQ-MRM-ENV-001`, `REQ-MRM-ENV-003`, `REQ-MRM-ENV-004` | `STP-MRM-011` | **Status**: Approved |

### 2.4 SWE.1 — Software Requirements and SSR

| ID | Work product and statement | **Implements**: | Paired test | Gate |
|---|---|---|---|---|
| `SWE1-MRM-001` | Software safety requirements for ISO 23150/ADI ingestion, `CapabilityVector` check, sensor health aggregation and source quarantine. | `SYS2-MRM-002`, `REQ-MRM-FUN-002`, `REQ-MRM-IF-001` | `ITP-MRM-001`, `ITP-MRM-002` | **Status**: Approved |
| `SWE1-MRM-002` | Software requirements for gPTP/StbM status consumption, holdover supervision and fusion freeze on timebase invalidity. | `SYS2-MRM-003`, `REQ-MRM-PRF-003`, `REQ-MRM-IF-003` | `ITP-MRM-003` | **Status**: Approved |
| `SWE1-MRM-003` | Software safety requirements for E2E Profile 5 and SecOC checks, timeout/liveliness ownership, DDS QoS deadline and safe-default substitution. | `SYS2-MRM-002`, `REQ-MRM-IF-002`, `REQ-MRM-SEC-001` | `ITP-MRM-004` | **Status**: Approved |
| `SWE1-MRM-004` | Software requirements for MRM state machine, transition-demand timing, handover, target stop area, hazard lights and restart lock. | `SYS-MRM-005`, `REQ-MRM-FUN-003` | `ITP-MRM-005` | **Status**: Approved |
| `SWE1-MRM-005` | Software requirements for brake switchover supervision, EPS torque limiting and AEBS/ADS mode interlock. | `SYS-MRM-006`, `REQ-MRM-FUN-004`, `REQ-MRM-FUN-005`, `REQ-MRM-SAF-006` | `ITP-MRM-006` | **Status**: Approved |
| `SWE1-MRM-006` | Diagnostic, security and variant software requirements for `0x29` auth, DTC/EDR reporting, signed manifest and OTA gating. | `SYS-MRM-009`, `REQ-MRM-DIA-001`..`004`, `REQ-MRM-SEC-003`, `REQ-MRM-CFG-004` | `ITP-MRM-009`, `ITP-MRM-010`, `ITP-MRM-011` | **Status**: Approved |

### 2.5 SWE.2 — Software Architectural Design (`ARCH-*`)

| ID | Work product and statement | Paired SWC | **Implements**: | Paired test | Gate |
|---|---|---|---|---|---|
| `ARCH-MRM-001` | AUTOSAR AP SWC partition on `HPC-ADAS`: `ara::adi::sensoritf` adapter, `ECU-AD-SF` fusion, `ECU-AD-PLN` planning, `ECU-AD-ADS` ODD supervisor, isolated ASIL-D resource group. | `SWC-MRM-FUSION-HEALTH` | `SWE1-MRM-001`, `SYS2-MRM-001` | `ITP-MRM-001` | **Status**: Approved |
| `ARCH-MRM-002` | Fusion health monitor SWC contract, ISO 23150-20 signal map and degradation bitmask publication. | `SWC-MRM-FUSION-HEALTH` | `SWE1-MRM-001` | `ITP-MRM-002` | **Status**: Approved |
| `ARCH-MRM-003` | Timebase and network adaptation SWC/BSW contract on `ZCU-*` and `HPC-ADAS`: StbM, gPTP sync status, Qbv/Qci/FRER and MACsec. | Platform BSW and `SWC-MRM-FUSION-HEALTH` | `SWE1-MRM-002` | `ITP-MRM-003` | **Status**: Approved |
| `ARCH-MRM-004` | E2E/SecOC protection layer: Profile 5 CRC/counter/DataID, freshness manager, safe-default substitution and consumer-owned timeout supervision. | RTE / `ara::com` E2E and SecOC adapters | `SWE1-MRM-003` | `ITP-MRM-004` | **Status**: Approved |
| `ARCH-MRM-005` | MRM arbitrator SWC contract on `ECU-AD-CTRL` / `ECU-AD-ADS` with state machine, transition-demand timer, AEBS/ADS interlock and target-stop-area selection. | `SWC-MRM-ARBITER` | `SWE1-MRM-004`, `SWE1-MRM-005` | `ITP-MRM-005` | **Status**: Approved |
| `ARCH-MRM-006` | Redundant brake supervisor and EPS torque limiter SWC contracts on `SAFETY-ISLAND`, direct isolated CAN FD channels and D2 authority arbitration. | `SWC-MRM-BRAKE-SUP`, `SWC-MRM-EPS-LIM` | `SWE1-MRM-005` | `ITP-MRM-006` | **Status**: Approved |
| `ARCH-MRM-007` | Safety-island watchdog SWC and `ECU-SY-SAFE` hard-wired gate integration, dual-inverted state storage and heartbeat supervision. | `SWC-MRM-SI-WDG` | `SYS2-MRM-002`, `SYS2-MRM-005` | `ITP-MRM-007` | **Status**: Approved |
| `ARCH-MRM-008` | FFI partition boundary: ASIL-D supervisor versus QM/NPU/GPU/DDR, temporal protection, memory protection and resource-group budgets. | All five SWCs | `SYS2-MRM-005`, `HWE-MRM-001` | `ITP-MRM-008` | **Status**: Approved |
| `ARCH-MRM-009` | SOME/IP + SOME/IP-SD service architecture (`ModeArbitration`, `SensorHealth`, `ODDStatus`, `MRMStatus`) and CP-to-AP Translation SWC at ZCU boundaries. | AP services and ZCU Translation SWC | `SWE1-MRM-001`, `SWE1-MRM-004` | `ITP-MRM-005` | **Status**: Approved |
| `ARCH-MRM-010` | Security architecture: SecOC/MACsec/TLS/ITS certificates, firewall allow-list, `0x29` authentication and IDS event channel. | Security adapters and `ECU-SY-SEC` | `SWE1-MRM-003`, `SWE1-MRM-006` | `ITP-MRM-009`, `ITP-MRM-010` | **Status**: Approved |
| `ARCH-MRM-011` | Dem/Dcm/EDR architecture: DTC maturity, freeze-frame, health bitmask DID, MRM reason DID and secured EDR retrieval. | `SWC-MRM-ARBITER` diagnostic port and `ECU-SY-DEM` | `SWE1-MRM-006` | `ITP-MRM-011` | **Status**: Approved |
| `ARCH-MRM-012` | Signed variant manifest, RXSWIN mapping, OTA campaign gate and golden A/B slot rollback architecture. | `ECU-AD-DC`, `ECU-SY-OTA`, `ECU-SY-UCM` | `SWE1-MRM-006` | `ITP-MRM-012` | **Status**: Approved |

### 2.6 SWE.3 — Module Detailed Design (`MOD-*`)

| ID | Module and detailed-design contract | Owning SWC | **Implements**: | Paired test | Gate |
|---|---|---|---|---|---|
| `MOD-MRM-001` | `AdiCapabilityInit`: capability-vector check, service subscription and optional-element freeze at init per `SWS_ADI_00010`. | `SWC-MRM-FUSION-HEALTH` | `ARCH-MRM-001`, `ARCH-MRM-002` | `UTP-MRM-001` | **Status**: Approved |
| `MOD-MRM-002` | `HealthAggregator`: ISO 23150-20 performance/health/calibration bitmask, debounce and minimum-sensor-set evaluation. | `SWC-MRM-FUSION-HEALTH` | `ARCH-MRM-002` | `UTP-MRM-001` | **Status**: Approved |
| `MOD-MRM-003` | `TimebaseGate`: StbM sync status, holdover timer and fusion-freeze decision. | `SWC-MRM-FUSION-HEALTH` | `ARCH-MRM-003` | `UTP-MRM-002` | **Status**: Approved |
| `MOD-MRM-004` | `E2eSecocGuard`: Profile 5 CRC/counter/DataID, SecOC freshness, timeout and safe-default substitution. | All SWC inputs | `ARCH-MRM-004` | `UTP-MRM-002` | **Status**: Approved |
| `MOD-MRM-005` | `MrmStateMachine`: explicit states, guarded transitions, transition-demand and MRM timers, restart lock. | `SWC-MRM-ARBITER` | `ARCH-MRM-005` | `UTP-MRM-003` | **Status**: Approved |
| `MOD-MRM-006` | `EnvelopeAndDiversityCheck`: primary request envelope check, diverse evaluator comparison and mismatch vote. | `SWC-MRM-ARBITER` | `ARCH-MRM-005`, `ARCH-MRM-008` | `UTP-MRM-003` | **Status**: Approved |
| `MOD-MRM-007` | `ModeArbiter`: AEBS/ADS interlock, driver override priority and single actuation authority gate. | `SWC-MRM-ARBITER` | `ARCH-MRM-005` | `UTP-MRM-004` | **Status**: Approved |
| `MOD-MRM-008` | `BrakeSwitchover`: primary BBW health debounce, `ECU-CH-BBW-RED` takeover command, EPB hold and achieved-deceleration plausibility. | `SWC-MRM-BRAKE-SUP` | `ARCH-MRM-006` | `UTP-MRM-004` | **Status**: Approved |
| `MOD-MRM-009` | `EpsTorqueLimit`: bounded torque and rate clipping, lane-keeping assist, driver-override and passive-safe release. | `SWC-MRM-EPS-LIM` | `ARCH-MRM-006` | `UTP-MRM-005` | **Status**: Approved |
| `MOD-MRM-010` | `WatchdogAndDualInvertedState`: windowed watchdog servicing, dual-inverted safety state, heartbeat supervision and hard-wired gate request. | `SWC-MRM-SI-WDG` | `ARCH-MRM-007` | `UTP-MRM-006` | **Status**: Approved |
| `MOD-MRM-011` | `DiagnosticAndEdrWriter`: DTC/degraded-bitmask DID, MRM reason snapshot, decision hash and secured EDR handoff. | `SWC-MRM-ARBITER` | `ARCH-MRM-011` | `UTP-MRM-006` | **Status**: Approved |
| `MOD-MRM-012` | `GuardC`: MISRA C:2025 / CERT C-oriented static guard implementation for switchover, E2E validation, dual-inverted enable and Dem reporting. | All safety SWCs | `MOD-MRM-004`, `MOD-MRM-008`, `MOD-MRM-010`, `MOD-MRM-011` | `UTP-MRM-007`, `UTP-MRM-008` | **Status**: Approved |

---

## 3. Verification Matrix (`ATP` / `STP` / `ITP` / `UTP`)

| Test ID | Level | Verification objective and method | **Implements**: | Pass criterion *(illustrative coverage unless sourced)* | Gate |
|---|---|---|---|---|---|
| `ATP-MRM-001`..`016` | Acceptance | Vehicle proving ground, scenario replay and HIL acceptance of the 14 `UC-MRM-*` use cases | `REQ-MRM-*` all 8 types via `SYS-MRM-001`..`010` | All 16 acceptance criteria passed; SOTIF scenario set signed off | **Status**: Approved |
| `STP-MRM-001` | System | End-to-end capture-to-brake latency and envelope trace on HIL | `SYS-MRM-001`, `SYS-MRM-003`, `SYS2-MRM-001` | PRF-001 latency and E2E/SecOC integrity met | **Status**: Approved |
| `STP-MRM-002` | System | Sensor health and fault-degradation matrix, E2E and timeout injection | `SYS2-MRM-002`, `SYS2-MRM-004` | Every fault maps to specified quarantine, ODD exit or MRM | **Status**: Approved |
| `STP-MRM-003` | System | `gPTP` grandmaster failover, holdover expiry and BMCA convergence | `SYS2-MRM-003` | Fusion freeze before holdover expiry; sync status DID correct | **Status**: Approved |
| `STP-MRM-004` | System | Brake switchover and MRM timing on HIL with primary BBW fault | `SYS-MRM-005`, `SYS-MRM-006`, `SYS2-MRM-004` | UN R157 timing and <=20 ms *(illustrative)* switchover met | **Status**: Approved |
| `STP-MRM-005` | System | HPC load, DVFS and WCET stress on target silicon | `HWE-MRM-001` | PRF-005 budgets met under thermal derate | **Status**: Approved |
| `STP-MRM-006` | System | ASIL decomposition, DFA and FFI audit with fault injection | `SYS-MRM-002`, `SYS-MRM-004`, `SYS2-MRM-002`, `SYS2-MRM-005` | Independence evidence accepted at pre-decomposition ASIL-D | **Status**: Approved |
| `STP-MRM-007` | System | Independent supply, eFuse separation, clock fault and watchdog injection | `HWE-MRM-002`, `HWE-MRM-003` | MRM path survives single supply/clock/compute loss | **Status**: Approved |
| `STP-MRM-008` | System | SOTIF scenario campaign and AEBS/ADS interlock vehicle test | `SYS-MRM-006`, `SYS-MRM-008` | No unreasonable risk; no concurrent AEBS and ADS braking | **Status**: Approved |
| `STP-MRM-009` | System | Security penetration suite: SecOC replay, MACsec tamper, V2X cert and UDS auth negative tests | `SYS2-MRM-005`, `SYS-MRM-010` | All forged or replayed frames rejected; no MRM inhibit | **Status**: Approved |
| `STP-MRM-010` | System | Deny-by-default firewall and IDS flood with safety-heartbeat jitter measurement | `SYS-MRM-007`, `SYS2-MRM-005` | No safety-heartbeat jitter increase; no actuator assertion | **Status**: Approved |
| `STP-MRM-011` | System | UN R10 EMC, ISO 16750 / LV 124, thermal chamber and power measurement | `HWE-MRM-004` | No unintended brake/steer/MRM under stress; budgets met | **Status**: Approved |
| `STP-MRM-012` | System | EDR evidence integrity and secured retrieval after MRM | `SYS-MRM-007`, `SYS-MRM-009` | Tamper-evident snapshot matches MRM reason and decision hash | **Status**: Approved |
| `ITP-MRM-001` | Integration | `ara::adi::sensoritf` service discovery, CapabilityVector and ISO 23150 schema conformance | `SWE1-MRM-001`, `ARCH-MRM-001` | All required optional elements present; no unquoted source | **Status**: Approved |
| `ITP-MRM-002` | Integration | Sensor health/degradation bitmask and DTC DID propagation | `ARCH-MRM-002`, `MOD-MRM-002` | Bitmask and Dem events consistent across ZCU and HPC | **Status**: Approved |
| `ITP-MRM-003` | Integration | StbM/gPTP status propagation and 802.1Qbv/FRER traffic matrix | `ARCH-MRM-003`, `MOD-MRM-003` | Sync status and holdover state propagated to fusion | **Status**: Approved |
| `ITP-MRM-004` | Integration | E2E Profile 5 and SecOC fault injection; consumer timeout ownership | `ARCH-MRM-004`, `MOD-MRM-004` | Corrupt/repeated/reordered/delayed PDUs rejected | **Status**: Approved |
| `ITP-MRM-005` | Integration | MRM arbitrator state transitions, SOME/IP services and handover timing | `SWE1-MRM-004`, `ARCH-MRM-005`, `ARCH-MRM-009` | All guards and timers conform to UN R157 Rev.1 | **Status**: Approved |
| `ITP-MRM-006` | Integration | Brake supervisor and EPS limiter integration over direct safety CAN FD | `SWE1-MRM-005`, `ARCH-MRM-006` | Switchover and torque clipping within envelope | **Status**: Approved |
| `ITP-MRM-007` | Integration | `ECU-SY-SAFE` heartbeat, dual-inverted state and hard-wired gate integration | `ARCH-MRM-007` | Gate asserts on heartbeat loss or state mismatch | **Status**: Approved |
| `ITP-MRM-008` | Integration | FFI partition stress between ASIL-D and QM/NPU/DDR workloads | `ARCH-MRM-008` | No ASIL-D deadline miss or memory corruption | **Status**: Approved |
| `ITP-MRM-009` | Integration | SecOC, MACsec, TLS and ETSI ITS certificate/CRL conformance | `ARCH-MRM-010`, `SWE1-MRM-003` | Invalid chain, expired cert or stale CRL rejected | **Status**: Approved |
| `ITP-MRM-010` | Integration | Secure boot, signature and monotonic anti-rollback negative tests | `ARCH-MRM-010` | Tampered or downgraded image selects golden slot | **Status**: Approved |
| `ITP-MRM-011` | Integration | DoIP/UDS service and authentication matrix (`0x29`, NRC, P2/P2*) | `ARCH-MRM-011`, `SWE1-MRM-006` | Conformance across all participating ECUs | **Status**: Approved |
| `ITP-MRM-012` | Integration | OTA campaign gating, RXSWIN DID and rollback on aborted session | `ARCH-MRM-012` | Campaign deferred during MRM; `0x85`/`0x28` restored | **Status**: Approved |
| `UTP-MRM-001` | Unit | `AdiCapabilityInit` and `HealthAggregator` boundary and fault-vector tests | `MOD-MRM-001`, `MOD-MRM-002` | Full branch/decision coverage of safety paths *(assumption: 100 %)* | **Status**: Approved |
| `UTP-MRM-002` | Unit | `TimebaseGate` and `E2eSecocGuard` boundary, wrap-around and stale-counter tests | `MOD-MRM-003`, `MOD-MRM-004` | All invalid CRC/counter/timeout inputs force safe default | **Status**: Approved |
| `UTP-MRM-003` | Unit | `MrmStateMachine` and `EnvelopeAndDiversityCheck` transition and mismatch tests | `MOD-MRM-005`, `MOD-MRM-006` | No illegal transition; mismatch always reaches MRM | **Status**: Approved |
| `UTP-MRM-004` | Unit | `ModeArbiter` and `BrakeSwitchover` priority and switchover tests | `MOD-MRM-007`, `MOD-MRM-008` | AEBS never active with ADS; no brake torque gap | **Status**: Approved |
| `UTP-MRM-005` | Unit | `EpsTorqueLimit` clipping, rate limit and driver-override tests | `MOD-MRM-009` | Bounded torque under all input corners | **Status**: Approved |
| `UTP-MRM-006` | Unit | `WatchdogAndDualInvertedState` and `DiagnosticAndEdrWriter` fault tests | `MOD-MRM-010`, `MOD-MRM-011` | Single-bit upset cannot clear safe state; snapshot CRC valid | **Status**: Approved |
| `UTP-MRM-007` | Unit | Static analysis (MISRA C:2025 / CERT C) and `GuardC` unit coverage | `MOD-MRM-012` | Zero required-rule violations; no dynamic allocation | **Status**: Approved |
| `UTP-MRM-008` | Unit | WCET and stack measurement of ASIL-D safety-island units | `MOD-MRM-012`, `HWE-MRM-001` | WCET <=1.0 ms in 2 ms task *(illustrative)* | **Status**: Approved |

---

## 4. Entry and Exit Gates

| Gate | Entry criteria | Exit criteria | Status |
|---|---|---|---|
| G0 Spec Kit charter | Canonical 153-ID census and D3/D2/D7/D8 baselines reviewed; production L2+ versus forward-looking L3/L4 boundary stated | [specification.md](./specification.md) with all 8 requirement types, 14 use cases, 16 ATPs and 10 hazards approved | **Status**: Approved |
| G1 SYS.1 | HARA, SOTIF ODD and UN R157/R152 applicability inputs available | `SYS-MRM-001`..`010` and `ATP-MRM-001`..`016` approved; Safety Goal and safe states signed off | **Status**: Approved |
| G2 SYS.2 / HWE | G1 exit; ISO 26262-9 Table 1 tuple and FFI/DFA evidence plan agreed | `SYS2-MRM-001`..`005`, `HWE-MRM-001`..`004`, `STP-MRM-001`..`012` approved; **Implements**: directives verified | **Status**: Approved |
| G3 SWE.1 / SWE.2 | G2 exit; ISO 23150/ADI and E2E/SecOC interface control document frozen | `SWE1-MRM-001`..`006`, `ARCH-MRM-001`..`012`, `ITP-MRM-001`..`012` approved; FFI partition budget signed off | **Status**: Approved |
| G4 SWE.3 / SWE.4 | G3 exit; module contracts and C coding rules frozen | `MOD-MRM-001`..`012`, `UTP-MRM-001`..`008`, [design.md](./design.md) approved; static analysis clean | **Status**: Approved |
| G5 Integration and verification | All four code-level modules integrated on target/HIL | All STP/ITP/UTP/ATP pass; open calibration gaps recorded with owners; [traceability-matrix.md](./traceability-matrix.md) and [level-chain.md](./level-chain.md) bidirectional PASS | **Status**: Approved |

**Implements**: `SYS-MRM-001`, `SYS2-MRM-001`, `HWE-MRM-001`, `SWE1-MRM-001`, `ARCH-MRM-001`, `MOD-MRM-001` are each paired with `ATP-MRM-*`, `STP-MRM-*`, `ITP-MRM-*` and `UTP-MRM-*` in Section 3.

**Directive guard:** every implementation task in [tasks.md](./tasks.md) carries an `Implements:` directive naming at least one `MOD-*`, `ARCH-*` or `REQ-MRM-*` from the preceding level plus a `traces-to` comment; no task may skip a level.

---

## Reality Cross-Check

- **Production versus forward-looking:** production L2+ domain controllers are typically ASIL-D fail-silent without redundancy *(assumption)*; the fail-operational MRM chain here is conditional on OEM HARA, DFA and UN R157 type approval, and is not a production certification claim.
- **ASIL decomposition:** ISO 26262-9:2018 Table 1 permits `ASIL D -> ASIL B(D) + ASIL B(D)`, `ASIL C(D) + ASIL A(D)` or `ASIL D(D) + QM(D)`, but clause 5.4.3 requires DFA evidence of technical independence and 5.4.5 keeps random hardware failure evaluation at the initial ASIL-D. Homogenous redundancy alone does not justify ASIL reduction.
- **SEooC and FFI:** AUTOSAR AP R24-11 is at best a Safety Element out of Context; `ECU-AD-DC`/`SF`/`PLN`/`ADS` ASIL-D labels are integration-dependent, requiring hypervisor, memory-protection and resource-group evidence for shared GPU/NPU/DDR.
- **Sensor interfaces:** ISO 23150-20:2026 and `ara::adi::sensoritf` supersede private degradation flags; raw coax camera video and raw point clouds are outside ISO 23150.
- **E2E and timebase:** AUTOSAR E2E is detection-only for periodic/semi-periodic data; event-based DDS/SOME/IP topics require explicit consumer-owned timeout and liveliness supervision. The +/-500 ns gPTP figure is an AVB link target, not a cross-modality capture-skew guarantee; <1 ms skew and 100 ms holdover remain *(assumption)*.
- **Regulatory timing:** UN R157 Rev.1 5.4.3.2 (escalate <=4 s), 5.4.4.1 (MRM earliest 10 s), 5.5.2 (<=4.0 m/s² aim), 5.5.4–5.5.5 (standstill, deactivation and restart lock) are sourced; UN R152 Supp 6 draft AEBS/ADS interlock is adopted by WP.29 with entry into force pending and a 12-month transition.
- **Canonical census:** `ECU-AD-SAFETY-ISLAND` is a role alias; `SAFETY-ISLAND` and `ECU-AD-CA`/`ECU-AD-CTRL` are the canonical tokens. No 154th ID is added.

## References

1. ISO 26262-9:2018, Clause 5 and Table 1 — `https://www.iso.org/standard/68391.html` — accessed 2026-12-26.
2. ISO 21448:2022 (SOTIF), ISO 34503:2023 and ISO 34505:2025 — `https://www.iso.org/standard/77490.html` · `https://www.iso.org/standard/78952.html` · `https://www.iso.org/standard/78954.html` — accessed 2026-12-26.
3. UNECE UN Regulation No. 157 Rev.1 (01 series) — `https://unece.org/sites/default/files/2025-06/R157r1e.pdf` — accessed 2026-12-26.
4. UNECE WP.29 ECE/TRANS/WP.29/2026/84 (UN R152 Supp 6 draft) — `https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf` — accessed 2026-12-26.
5. ISO 23150-1:2026, -2:2026, -20:2026 — `https://www.iso.org/standard/87975.html` · `https://www.iso.org/standard/87971.html` · `https://www.iso.org/standard/87976.html` — accessed 2026-12-26.
6. AUTOSAR AP R24-11 Sensor Interfaces and Platform Design — `https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf` · `https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf` — accessed 2026-12-26.
7. AUTOSAR FO R24-11 E2E Protocol and TSN Features — `https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf` · `https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf` — accessed 2026-12-26.
8. ISO/SAE 21434:2021, UN R155 / R156, ISO 14229-1, ISO 13400-2 — `https://www.iso.org/standard/70918.html` · `https://unece.org/transport/vehicle-regulations` · `https://www.iso.org/standard/72439.html` · `https://www.iso.org/standard/87961.html` — accessed 2026-12-26.
9. [D3 web-evidence reality cross-check](../../web-evidence/03-adas-autonomous-driving.md) — accessed 2026-12-26.
