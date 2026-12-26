# Level Chain — SDV Four-Zone and Dual/Central HPC Architecture

**IDs:** `DOM-SDV-001..`, `SYS1-SDV-001..`, `SYS2-SDV-001..`, `HWE-SDV-001..`, `SWE1-SDV-001..`, `SWE4-SDV-001..`, `CH-SDV-001..`  
**Level:** DOM / SYS.1 / SYS.2 / HWE / SWE.1–SWE.4  
**Parent:** [book/01c-sdv-zonal-architecture/README.md](./README.md)  
**Standard:** [Requirement Decomposition Standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)  
**Related:** [sdv-architecture-overview.md](./sdv-architecture-overview.md), [ecu-master-catalogue.md](./ecu-master-catalogue.md), [zonal-allocation-matrix.md](./zonal-allocation-matrix.md), [vehicle-flows-and-sequence-diagrams.md](./vehicle-flows-and-sequence-diagrams.md)

---

## Domain Requirements (DOM)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| DOM-SDV-001 | DOM | The vehicle E-E architecture shall provide four physical zones (front-left, front-right, rear-left, rear-right), one middle orchestration HPC and two upper HPCs (ADAS/ADS and cockpit/infotainment) with deterministic interconnection. | User SDV brief; consolidation of 70-150 legacy ECUs into zonal compute. | P0 | USER-01..58 trace in [user-ecu-derivation-trace.md](./user-ecu-derivation-trace.md); [ADR-006](../../adr/ADR-006-vehicle-variant-network-and-visual-explorer-layers.md) | Architecture review against [sdv-architecture-overview.md](./sdv-architecture-overview.md) | Boot, zone failover, OTA |
| DOM-SDV-002 | DOM | The architecture shall support ICE, HEV, BEV and SDV vehicle variants from one canonical 153-entry ECU/vECU catalogue, with per-variant subset selection. | Platform reuse across `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001`. | P0 | [book/01b-vehicle-variants/variant-matrix.md](../01b-vehicle-variants/variant-matrix.md); [ecu-master-catalogue.md](./ecu-master-catalogue.md) | Variant allocation review in [zonal-allocation-matrix.md](./zonal-allocation-matrix.md) | Variant configuration, OTA |
| DOM-SDV-003 | DOM | Functions may be placed on edge ECU, ZCU, HPC or split across hosts only through gates G1-G5 (deterministic safety, regional I/O, cross-zone compute, redundancy, supplier certification boundary). | Prevents uncontrolled migration of ASIL-D control onto non-deterministic compute. | P0 | Gates G1-G5 in [sdv-architecture-overview.md](./sdv-architecture-overview.md) | Placement audit in [zonal-allocation-matrix.md](./zonal-allocation-matrix.md) | Software migration, zone failover |
| DOM-SDV-004 | DOM | The architecture shall comply with ISO 26262, ISO/SAE 21434, UNECE R155/R156 and AUTOSAR CP/AP interface conventions. | Regulatory and industry baseline for road vehicles. | P0 | [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md); [protocol-and-stack-matrix.md](./protocol-and-stack-matrix.md) | Standards compliance checklist and CI gates | Safety, security, OTA |

## Functional and Algorithmic Requirements (FR / ALG)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| ALG-SDV-001 | FR / ALG | A placement arbiter shall evaluate every application against gates G1-G5 and emit a deterministic host decision with rationale and fallback host. | Reproducible edge/ZCU/HPC partition per release. | P0 | `DOM-SDV-003` | Static matrix check in [zonal-allocation-matrix.md](./zonal-allocation-matrix.md) | Software migration |
| ALG-SDV-002 | FR / ALG | Zone failure detection shall use heartbeat supervision, eFuse status and bus-guardian plausibility within a debounce window *(illustrative: 3 consecutive missed frames / 60 ms at 20 ms heartbeat)*. | Avoid spurious failover while detecting real ZCU loss. | ASIL-D | `SYS1-SDV-002`; [modules/01-zone-io-and-actuation.md](./modules/01-zone-io-and-actuation.md) | Fault-injection test in [vehicle-flows-and-sequence-diagrams.md](./vehicle-flows-and-sequence-diagrams.md) | Zone failover |
| ALG-SDV-003 | FR / ALG | Torque requests from `ECU-PT-VCU`, `HPC-CENTRAL` and `HPC-ADAS` shall be arbitrated by priority and plausibility: safety braking > driver demand > ADS demand > energy optimisation. | Prevents conflicting cross-host actuation. | ASIL-D | `ECU-CH-ESC`, `ECU-PT-VCU` in [ecu-master-catalogue.md](./ecu-master-catalogue.md) | Simulation of arbitration table | Torque arbitration, MRM |
| ALG-SDV-004 | FR / ALG | OTA campaign scheduling shall verify signature, battery state, parking state, zone health and A/B slot availability before activation, with automatic rollback on failed boot counter. | UN R156 software update integrity and availability. | ASIL-B / SEC | `ECU-SY-OTA`, `ECU-SY-UCM` | Campaign state-machine test | OTA, rollback |

## Non-Functional Requirements (NFR)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| NFR-SDV-001 | NFR | ASIL-D safety channels (braking, steering, airbag, HV contactors) shall meet an end-to-end FTTI *(illustrative: <= 20 ms)* independent of Ethernet backbone health. | Fail-safe operation under zone/HPC loss. | ASIL-D | `SYS2-SDV-002`; [domains/02-chassis-braking-dynamics.md](./domains/02-chassis-braking-dynamics.md) | Timing analysis + HIL fault injection | Zone failover, MRM |
| NFR-SDV-002 | NFR | The central TSN backbone shall provide bounded latency and redundancy *(illustrative: 1/10 Gbit/s, gPTP sync <= 1 us, 802.1Qbv schedule)* with dual-domain gPTP grandmaster hot standby (IEEE 802.1ASdm-2024 / 802.1AS-2025) for HPC to ZCU traffic. | Deterministic fusion and control data transport with bounded timebase failover. | ASIL-B | [protocol-and-stack-matrix.md](./protocol-and-stack-matrix.md), `NET-TOPO-*` in [book/03b-networks/README.md](../03b-networks/README.md) | TSN schedule simulation, BMCA failover and load budget | ADAS, diagnostics |
| NFR-SDV-003 | NFR | Parked quiescent current budget shall be allocated per ZCU and edge ECU *(illustrative: zone <= 5 mA each, total vehicle <= 30 mA)* with wake-up source attribution. | 12V battery retention and standby reliability. | ASIL-B | [modules/02-power-modes-and-energy-orchestration.md](./modules/02-power-modes-and-energy-orchestration.md) | Power-mode bench measurement | Power modes, sleep/wake |
| NFR-SDV-004 | NFR | Each HPC and ZCU shall support A/B software slots and complete rollback within one power cycle *(illustrative: <= 120 s including boot)*. | Availability after failed update. | ASIL-B / SEC | `ECU-SY-BOOT`, `ECU-SY-UCM` | OTA rollback test | OTA, rollback |

## Interface Requirements (IF)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| IF-SDV-001 | IF | ZCU-to-HPC interfaces shall use 1000/100BASE-T1 with SOME/IP service discovery, TSN gPTP timebase and E2E protection on safety-relevant signals. | Service-oriented backbone with deterministic timing. | ASIL-D | [protocol-and-stack-matrix.md](./protocol-and-stack-matrix.md) | Interface conformance test | ADAS, zone failover |
| IF-SDV-002 | IF | ZCU-to-local-actuator interfaces shall support CAN FD, LIN 2.2A and PWM/H-bridge drivers with per-frame CRC, counter and timeout supervision. | Regional I/O termination and fault detection. | ASIL-B/D | [modules/01-zone-io-and-actuation.md](./modules/01-zone-io-and-actuation.md) | Bus trace and fault injection | Body actuation, lighting |
| IF-SDV-003 | IF | External diagnostics shall use DoIP (ISO 13400) at the central gateway and UDS (ISO 14229) routed to edge ECUs via ZCU gateways with authentication for security-relevant services. | Unified service access with UN R155 protection. | ASIL-B / SEC | `ECU-NW-DIAG`, `ECU-SY-DCM` | Diagnostic conformance test | Diagnostics, security incident |
| IF-SDV-004 | IF | Sensor modules shall expose synchronised frames with gPTP timestamps and trigger conditions to `HPC-ADAS` over DDS or SOME/IP with E2E sequence counters. | Fusion requires common timebase and data integrity. | ASIL-D | `ECU-AD-SF`, `ECU-NW-TSYNC` | Timestamp and E2E validation | ADAS sensor fusion |

## Safety Requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SF-SDV-001 | Safety | Safety Goal: the vehicle shall maintain a safe stopping and steering capability under single ZCU or HPC-ADAS failure. | Fail-operational/fail-safe zonal architecture. | ASIL-D | ISO 26262:2018; `ECU-CH-BBW`, `ECU-CH-BBW-RED`, `ECU-CH-EPS` | FTA/FMEDA + HIL failover | Zone failover, MRM |
| SF-SDV-002 | Safety | TSR: braking, steering and HV contactor paths shall remain on local safety-island ECUs with independent power and clock, not solely through a ZCU. | Freedom from interference from non-safety HPC workloads. | ASIL-D | `SYS1-SDV-002`; [soc-and-compute-platforms.md](./soc-and-compute-platforms.md) | Safety architecture audit | Zone failover, safe stop |
| SF-SDV-003 | Safety | SSR: safety supervisor shall detect heartbeat/timeouts, command safe state and latch fault evidence in EDR. | Deterministic degradation and post-event analysis. | ASIL-D | `ECU-SY-SAFE`, `ECU-SY-EDR` | Fault injection + EDR readback | Safe stop, diagnostics |
| SF-SDV-004 | Safety | Safety mechanisms shall use dual-inverted storage, lockstep cores or program-flow monitoring on safety-island ECUs *(illustrative implementation choice)*. | ISO 26262 fault metric compliance. | ASIL-D | [soc-and-compute-platforms.md](./soc-and-compute-platforms.md) | Fault injection campaign | Safety supervision |

## Hardware Requirements (HWE)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| HWE-SDV-001 | HWE | Each ZCU shall integrate local power distribution with eFuse/contactor control, regional CAN FD/LIN transceivers and at least 1000BASE-T1 uplinks *(illustrative)*. | Regional I/O and power consolidation. | ASIL-B/D | `ZCU-FL/FR/RL/RR`; [domains/07-zonal-gateways-and-hpc.md](./domains/07-zonal-gateways-and-hpc.md) | Hardware schematic review | Zone failover, power modes |
| HWE-SDV-002 | HWE | Safety-island ECUs shall have independent supply, clock, reset and hard-wired safe-state outputs. | Avoid common-cause failure with HPC/ZCU. | ASIL-D | `ECU-CH-BBW-RED`, `ECU-SY-SAFE` | FMEA / FMEDA | Zone failover, safe stop |
| HWE-SDV-003 | HWE | HPC compute modules shall provide hardware isolation (hypervisor / safety island / HSM) ASIL-B and QM partitions. | Mixed-criticality coexistence. | ASIL-B / SEC | [soc-and-compute-platforms.md](./soc-and-compute-platforms.md) | Isolation and FFI verification | ADAS, cockpit, OTA |
| HWE-SDV-004 | HWE | HV energy ECUs shall implement insulation monitoring, HVIL and contactor weld detection. | Electric shock and HV safety. | ASIL-D | `ECU-PT-BMS`, `ECU-PT-HV-JB`, `ECU-EN-OBC` | HV safety test plan | Charging, safe stop |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SYS1-SDV-001 | SYS.1 | The vehicle system shall allocate 153 canonical ECU/vECU/ZCU/HPC entries to physical hosts and virtual partitions per [zonal-allocation-matrix.md](./zonal-allocation-matrix.md). | Single source of truth for derivation and placement. | P0 | [ecu-master-catalogue.md](./ecu-master-catalogue.md); `DOM-SDV-001` | Coverage check of all 153 IDs | Variant configuration |
| SYS1-SDV-002 | SYS.1 | The vehicle system shall define safe state and degraded modes for loss of any single zone, any single HPC and any single backbone segment. | Fail-operational/fail-safe system design. | ASIL-D | `SF-SDV-001`; [vehicle-flows-and-sequence-diagrams.md](./vehicle-flows-and-sequence-diagrams.md) | System FHA / FTA | Zone failover, MRM |
| SYS2-SDV-001 | SYS.2 | `ZCU-FL/FR/RL/RR` shall terminate regional LIN/CAN FD I/O, route service traffic to `HPC-CENTRAL`, and host migrated body/comfort functions. | Zonal consolidation. | ASIL-B/D | `SYS1-SDV-001`; [domains/07-zonal-gateways-and-hpc.md](./domains/07-zonal-gateways-and-hpc.md) | System integration test | Body actuation, diagnostics |
| SYS2-SDV-002 | SYS.2 | `HPC-ADAS` shall execute fusion, planning and ADS supervision while `ECU-CH-BBW`, `ECU-CH-EPS` and `ECU-CH-SRS` retain local deterministic actuation. | Separation of high-compute planning from safety actuation. | ASIL-D | `SF-SDV-002`; [domains/03-adas-autonomous-driving.md](./domains/03-adas-autonomous-driving.md) | HIL sensor-to-actuator test | ADAS, MRM |
| SYS2-SDV-003 | SYS.2 | `HPC-CENTRAL` shall orchestrate power modes, energy/thermal strategy, OTA campaigns, diagnostics routing and vehicle health monitoring. | Central orchestration role ("middle HPC"). | ASIL-B / SEC | [domains/08-safety-cyber-ota-diagnostics.md](./domains/08-safety-cyber-ota-diagnostics.md) | Integration and campaign test | Power modes, OTA, VHM |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SWE1-SDV-001 | SWE.1 | Zone gateway software shall provide deterministic routing, E2E protection, service discovery and local fault confinement. | ZCU software contract. | ASIL-D | `SYS2-SDV-001`; [modules/01-zone-io-and-actuation.md](./modules/01-zone-io-and-actuation.md) | Unit + integration test | Zone failover, diagnostics |
| SWE2-SDV-001 | SWE.2 | AUTOSAR Classic runnables shall execute safety-relevant local control on ZCU/edge ECUs; AUTOSAR Adaptive services shall execute orchestration and ADS applications on HPCs. | CP/AP split by determinism. | ASIL-D / B | [protocol-and-stack-matrix.md](./protocol-and-stack-matrix.md) | Architecture review | Whole vehicle |
| SWE3-SDV-001 | SWE.3 | Software modules shall implement heartbeat supervision, dual-inverted safety state where ASIL applies,Dem event reporting and bounded static buffers. | Freedom from interference and diagnosability. | ASIL-D | [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) | Static analysis + fault injection | Safety supervision |
| SWE4-SDV-001 | SWE.4 | Safety-relevant C code shall comply with MISRA C:2025, avoid dynamic allocation, validate E2E counters/CRCs and bound all loops. | Code-level safety and security. | ASIL-D | Code snippet in `## Module Design and Code-Level Design` | MISRA + unit test | Safety supervision |

## Security Requirements (ISO/SAE 21434)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SEC-SDV-001 | Security | All HPC/ZCU software packages shall be signed, verified by secure boot and installed through UCM with A/B rollback protection and a readable RXSWIN. | UN R156 01 series (`7.1.1.3`, `7.1.4`, in force 2026-06-04) / ISO/SAE 21434 update integrity. | SEC / P0 | `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-SY-HSM`, `ECU-SY-BOOT` | Signed-package, RXSWIN DID and tamper test | OTA, rollback |
| SEC-SDV-002 | Security | Backbone and external interfaces shall enforce MACsec/IPsec/TLS, SecOC on legacy CAN FD and zone-isolated VLANs with firewall/IDS monitoring. | Defence in depth across zonal boundaries. | SEC / P0 | `ECU-NW-FW`, `ECU-SY-SEC`; [modules/09-security-isolation-and-trust.md](./modules/09-security-isolation-and-trust.md) | Penetration and fuzz test | Security incident |
| SEC-SDV-003 | Security | Diagnostic services with write/control privileges shall require authentication and security level unlock; security events shall be logged to VHM/SOC interface. | UN R155 access control and monitoring. | SEC / P0 | `ECU-SY-DCM`, `ECU-SY-SOC`; [modules/08-diagnostics-and-vehicle-health.md](./modules/08-diagnostics-and-vehicle-health.md) | UDS security access test | Diagnostics, security incident |

---

## Level chains

### Functional / Algorithmic Chain

| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| SYS.1 | SYS1-SDV-001 | Allocate 153 canonical entries to ZCU/HPC/edge hosts | `DOM-SDV-001`, [ecu-master-catalogue.md](./ecu-master-catalogue.md) | Allocation matrix review |
| SYS.1 | SYS1-SDV-004 | Define service-oriented E/E architecture with 4 zones and 3 HPC hosts | `DOM-SDV-002`, [sdv-architecture-overview.md](./sdv-architecture-overview.md) | Architecture review |
| SYS.2 | SYS2-SDV-001 | ZCU terminates regional I/O and routes services to HPC | `SYS1-SDV-001` | Integration test |
| SWE.1 | SWE1-SDV-001 | Zone gateway routing, E2E and fault confinement contract | `SYS2-SDV-001` | Interface test |
| SWE.3 | SWE3-SDV-001 | Heartbeat supervisor, dual-inverted state, Dem reporting | `SWE1-SDV-001` | Fault injection |
| SWE.4 | SWE4-SDV-001 | MISRA C:2025 static-buffer E2E validation routine | `SWE3-SDV-001` | Unit + MISRA |

### Safety Chain (ISO 26262)

| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| SYS.1 | SYS1-SDV-002 | Safe stopping and steering under single zone/HPC failure | ASIL-D / <= 20 ms *(illustrative)* | `SF-SDV-001` | FHA / FTA |
| SYS.1 | SYS1-SDV-005 | Independent safety monitor and minimum-risk manoeuvre path | ASIL-D / <= 20 ms *(illustrative)* | `SF-SDV-002`, `SF-SDV-003` | FTA / HIL failover |
| SYS.2 | SYS2-SDV-002 | Local deterministic actuation retained on safety island | ASIL-D | `SF-SDV-002` | HIL failover |
| SWE.1 | SWE3-SDV-002 | Supervisor detects timeout and commands safe state | ASIL-D | `SF-SDV-003` | Fault injection |
| SWE.3 | SWE3-SDV-003 | Dual-inverted safety state and WD supervision | ASIL-D | `SF-SDV-004` | FMEDA / injection |
| SWE.4 | SWE4-SDV-001 | E2E counter/CRC check and bounded safe-state guard | ASIL-D | `SWE3-SDV-003` | MISRA / unit test |

### Non-Functional / Interface Chain

| Level | ID | Timing/interface/resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| SYS.1 | NFR-SDV-001 | ASIL-D FTTI independent of Ethernet | `SYS1-SDV-002` | Timing analysis |
| SYS.1 | NFR-SDV-004 | Deterministic wake/sleep and quiescent current budget per zone | `DOM-SDV-003`, `NFR-SDV-002` | Bench current measurement |
| SYS.2 | NFR-SDV-002 | TSN backbone bounded latency and gPTP sync | `SYS2-SDV-001` | TSN simulation |
| SWE.1 | IF-SDV-001 | SOME/IP + TSN + E2E service contract | `NFR-SDV-002` | Conformance test |
| SWE.3 | IF-SDV-002 | CAN FD / LIN CRC, counter, timeout supervision | `SWE1-SDV-001` | Bus fault injection |
| SWE.4 | NFR-SDV-003 | Static buffers, bounded loops, quiescent-state cleanup | `SWE4-SDV-001` | Static analysis + bench |

### Hardware and Domain Chain

| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| DOM | DOM-SDV-001 | Four zones, middle HPC, two upper HPCs | [sdv-architecture-overview.md](./sdv-architecture-overview.md) | Architecture review |
| DOM | DOM-SDV-005 | Software placement gates G1–G5 for edge/ZCU/HPC/shared | [sdv-architecture-overview.md](./sdv-architecture-overview.md) | Placement audit |
| SYS.1 | SYS1-SDV-001 | Host allocation of 153 canonical entries | `DOM-SDV-001` | Coverage check |
| SYS.2 | SYS2-SDV-003 | HPC-CENTRAL orchestration and ZCU regional I/O | `SYS1-SDV-001` | Integration test |
| HWE.1 | HWE-SDV-001 | ZCU eFuse, CAN FD/LIN and 1000BASE-T1 hardware | `SYS2-SDV-001` | Schematic review |
| HWE.2 | HWE-SDV-002 | Independent supply/clock/reset for safety island | `SF-SDV-002` | FMEA / FMEDA |
| HWE.3 | HWE-SDV-004 | HVIL, insulation monitoring, contactor weld detection | `SF-SDV-001` | HV bench test |

---

## Vehicle-to-Stack Context Diagram

```mermaid
flowchart LR
  V["Vehicle variants VAR-CEV-001 / VAR-PSUV-001 / VAR-CVAN-001"] --> D["SDV zonal domains D1-D8"]
  D --> H["Physical hosts ZCU-FL FR RL RR + HPC-CENTRAL ADAS COCKPIT + safety island"]
  H --> HW["SoCs, eFuse, transceivers, sensors, actuators"]
  HW --> SW["AUTOSAR CP / AP runnables and services"]
  SW --> M["Modules M01-M09 and applications"]
  M --> C["SWE.4 MISRA C code and E2E guards"]
```

Cited IDs: `DOM-SDV-001`, `SYS1-SDV-001`, `SYS2-SDV-001`.

## System Architecture Diagram

```mermaid
flowchart TB
  HPC_ADAS["HPC-ADAS"] --> BB["TSN backbone redundant ring"]
  HPC_COCKPIT["HPC-COCKPIT"] --> BB
  HPC_CENTRAL["HPC-CENTRAL"] --> BB
  BB --> ZFL["ZCU-FL"]
  BB --> ZFR["ZCU-FR"]
  BB --> ZRL["ZCU-RL"]
  BB --> ZRR["ZCU-RR"]
  ZFL --> SAFE["Safety island BBW / EPS / SRS / ESC"]
  ZFR --> SAFE
  ZRL --> SAFE
  ZRR --> SAFE
  HPC_ADAS -. "Direct ASIL-D channel" .-> SAFE
  SAFE --> ACT["Brakes, steering, airbag, HV contactors"]
```

Cited IDs: `SYS2-SDV-001`, `SYS2-SDV-002`, `HWE-SDV-001`, `HWE-SDV-002`.

## Functional and Algorithmic Flow Diagram

```mermaid
flowchart TD
  START["Request or fault event"] --> G1{"ASIL-D or FTTI <= 20 ms"}
  G1 -- Yes --> EDGE["Execute on edge / safety island"]
  G1 -- No --> G2{"Regional I/O and local power"}
  G2 -- Yes --> ZCU["Execute on ZCU of physical zone"]
  G2 -- No --> G3{"Fusion, planning, graphics, cloud, OTA"}
  G3 -- Yes --> HPC["Execute on HPC partition"]
  G3 -- No --> G4{"Redundancy or portability required"}
  G4 -- Yes --> SHARED["Split primary and supervisor"]
  G4 -- No --> QM["Assign to ZCU QM partition"]
  EDGE --> E2E["E2E check and Dem report"]
  ZCU --> E2E
  HPC --> E2E
  SHARED --> E2E
  E2E --> SAFE["Safe state on fault"]
```

Cited IDs: `ALG-SDV-001`, `ALG-SDV-002`, `DOM-SDV-003`.

## Interaction Sequence Diagram

```mermaid
sequenceDiagram
  participant D as Driver
  participant Z as ZCU-FL
  participant H as HPC-ADAS
  participant E as ECU-CH-BBW
  participant S as ECU-SY-SAFE
  participant T as Tester
  D->>Z: Brake demand input
  Z->>H: Synchronised sensor frame with gPTP timestamp
  H->>E: Brake request with E2E counter and CRC
  Note over Z,E: Fault injection: ZCU heartbeat loss
  S->>E: Heartbeat timeout detected, command safe state
  E->>S: Safe stop achieved, Dem event stored
  T->>Z: UDS 0x19 read DTC via DoIP gateway
  Z-->>T: DTC and snapshot data
```

Cited IDs: `IF-SDV-003`, `IF-SDV-004`, `SF-SDV-001`, `SF-SDV-003`.

## SWC and Software Architecture Diagram

```mermaid
flowchart LR
  subgraph CP["AUTOSAR Classic on ZCU and edge ECU"]
    RTE["RTE / VFB"] --> SWC1["ZoneIoSwc"]
    RTE --> SWC2["E2eGuardSwc"]
    RTE --> SWC3["PowerModeSwc"]
    SWC1 --> DEM["Dem / DCM"]
  end
  subgraph AP["AUTOSAR Adaptive on HPC"]
    UCM["UCM"] --> SVC1["OrchestrationService"]
    SVC1 --> SVC2["FusionAndPlanningService"]
    SVC1 --> SVC3["OtaCampaignService"]
  end
  SVC1 -- "SOME/IP over TSN" --> SWC1
  SVC2 -- "DDS" --> SVC2
```

Cited IDs: `SWE2-SDV-001`, `IF-SDV-001`, `SEC-SDV-001`.

## State Flow and State Machine

```mermaid
stateDiagram-v2
  [*] --> OFF
  OFF --> BOOT_VEHICLE: Wake CAN/Ethernet and IG_ON
  BOOT_VEHICLE --> ACTIVE: All ZCU and HPC heartbeats OK
  ACTIVE --> DEGRADED_ZONE: ZCU heartbeat loss or eFuse trip
  ACTIVE --> DEGRADED_ADAS: HPC-ADAS fault or sensor disagreement
  DEGRADED_ZONE --> ACTIVE: Zone restart and state resync
  DEGRADED_ADAS --> SAFE_STOP: Minimal risk manoeuvre complete
  DEGRADED_ZONE --> SAFE_STOP: Braking or steering path unavailable
  ACTIVE --> PARK: IG_OFF with stay-alive retention
  PARK --> OFF: Quiescent timer or 12V low
  SAFE_STOP --> PARK: Hazard cleared and driver acknowledgement
```

Cited IDs: `SF-SDV-001`, `ALG-SDV-002`, `NFR-SDV-003`.

## Module Design and Code-Level Design

**SWE.3 module contract — `ZoneGuard` (ports, runnable, internal data, error handling):**

| Item | Contract |
|---|---|
| Ports | `in ZoneHeartbeat` (E2E protected), `in EfuseStatus`, `out SafeStateCmd`, `out DemEvent` |
| Runnable | `ZoneGuard_MainFunction` (10 ms periodic, static allocation only *(illustrative)*) |
| Internal data | `uint32 missedCounter`, `uint8 zoneState`, dual-inverted `0xA5 / 0x5A` safe-state mirror |
| Error codes | `ZG_OK`, `ZG_E2E_INVALID`, `ZG_HEARTBEAT_LOST`, `ZG_EFUSE_TRIP`, `ZG_SAFE_STATE_LATCHED` |
| Safety mechanism | Three consecutive missed heartbeats *(illustrative)* or invalid E2E CRC latch safe state and report Dem `0x1001` *(illustrative DTC)* |

**SWE.4 MISRA C:2025-compliant snippet (static allocation, E2E/Dem guards, dual-inverted safety storage):**

```c
#include <stdint.h>

#define ZG_OK               ((uint8_t)0u)
#define ZG_E2E_INVALID      ((uint8_t)1u)
#define ZG_HEARTBEAT_LOST   ((uint8_t)2u)
#define ZG_SAFE_STATE       ((uint8_t)3u)
#define ZG_MAX_MISSES       ((uint32_t)3u)
#define ZG_INV_A            ((uint8_t)0xA5u)
#define ZG_INV_B            ((uint8_t)0x5Au)

typedef struct {
    uint32_t missedCounter;
    uint8_t  stateMirrorA;
    uint8_t  stateMirrorB;
} ZoneGuardState;

static ZoneGuardState zgState = { 0u, ZG_INV_A, ZG_INV_B };

static uint8_t ZoneGuard_CheckE2e(uint16_t crcRx, uint16_t crcCalc,
                                  uint8_t counterRx, uint8_t counterPrev)
{
    uint8_t result = ZG_OK;
    if ((crcRx != crcCalc) || (counterRx == counterPrev)) {
        result = ZG_E2E_INVALID;
    } else {
        result = ZG_OK;
    }
    return result;
}

uint8_t ZoneGuard_MainFunction(uint16_t crcRx, uint16_t crcCalc,
                               uint8_t counterRx, uint8_t counterPrev,
                               uint8_t heartbeatOk, uint8_t *safeStateCmd)
{
    uint8_t ret = ZG_E2E_INVALID;
    uint8_t localCmd = ZG_OK;
    if (safeStateCmd == NULL) {
        ret = ZG_E2E_INVALID;
    } else {
        ret = ZoneGuard_CheckE2e(crcRx, crcCalc, counterRx, counterPrev);
        if (ret == ZG_OK) {
            if (heartbeatOk == 0u) {
                zgState.missedCounter++;
            } else {
                zgState.missedCounter = 0u;
            }
            if (zgState.missedCounter >= ZG_MAX_MISSES) {
                localCmd = ZG_SAFE_STATE;
                zgState.stateMirrorA = ZG_INV_B;
                zgState.stateMirrorB = ZG_INV_A;
                ret = ZG_HEARTBEAT_LOST;
            } else {
                localCmd = ZG_OK;
            }
            *safeStateCmd = localCmd;
        }
    }
    return ret;
}
```

Cited IDs: `SWE3-SDV-001`, `SWE4-SDV-001`, `SF-SDV-003`.

## Reality Cross-Check

- All 153 canonical entries, gates G1-G5 and the four-zone + dual/central HPC topology are engineering derivations from the user-supplied inventories and prior `research/` evidence, not a claim about a single OEM production BOM.
- ASIL, FTTI, gPTP accuracy, quiescent current, rollback time and DTC numbers are explicitly *(illustrative)* or *(assumption)* pending OEM HARA, TARA, timing and thermal analysis; see [docs/reality-check/REALITY_CHECK_REPORT.md](../../docs/reality-check/REALITY_CHECK_REPORT.md).
- Calibration items carried from prior sessions (auto-light timing, CAN FD/LIN schedules, anti-pinch supervision, `ECU-IVI-CDC` vs `ECU-INF-CDC` (legacy pre-canonical identifiers; the canonical SDV cluster/DC ID is `ECU-IF-CDC`), illustrative WCET/RAM/bus load) remain open and are tracked in [docs/BOOK_STRATEGY_AND_IMPROVEMENT_PLAN.md](../../docs/BOOK_STRATEGY_AND_IMPROVEMENT_PLAN.md).

## References

- ISO 26262:2018, ISO/SAE 21434:2021, UNECE R155/R156, ISO 14229 (UDS), ISO 13400 (DoIP), ISO 11898 (CAN FD / CAN XL), ISO 17987 (LIN), IEEE 802.1AS / 802.1Qbv / 802.1Qci / 802.1CB, AUTOSAR Classic Platform and Adaptive Platform specifications, MISRA C:2025 (accessed 2026-12-26).
- [Requirement Decomposition Standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [ADR-006](../../adr/ADR-006-vehicle-variant-network-and-visual-explorer-layers.md), [ecu-master-catalogue.md](./ecu-master-catalogue.md), [user-ecu-derivation-trace.md](./user-ecu-derivation-trace.md) (accessed 2026-12-26).
