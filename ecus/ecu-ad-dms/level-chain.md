# ECU-AD-DMS Level Chain

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-dms.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-dms.md).

## 4. V-Model Level Chain and Paired ATP / STP / ITP / UTP

Development levels follow the repository requirement decomposition standard with ASPICE 4.1 mapping and ISO 26262 work products. `**Status**: Approved` gates every level; each test plan carries an `**Implements**:` directive pointing to the immediately preceding development artefact; bidirectional links live in the Spec Kit `v-model/traceability-matrix.md` artefact (local-only toolchain path, plain-code reference).

| Level | Development ID and artefact | Statement / design constraint | ASPICE 4.1 | ISO 26262 work product | Paired test ID | Verification objective | Trace to canonical ID |
|---|---|---|---|---|---|---|---|
| `DOM` | `DOM-DMS-001` Domain intent | Cabin driver-state observation supports Euro NCAP Driver Engagement and UN R157 ALKS availability without raw-image egress | SYS.1 context | Stakeholder requirements, SOTIF ODD context | `ATP-DMS-001` | Vehicle acceptance of regulatory and rating scope | `ECU-AD-DMS`, `ECU-AD-ADS` |
| `SYS.1` | `SYS1-DMS-001` Vehicle/system requirements | `SG-DMS-001` false-available prevention; 10 s ALKS transition-demand context; Euro NCAP state definitions | SYS.1 Extract | HARA, Safety Goals | `ATP-DMS-002` | Proving-ground and laboratory driver-state scenario acceptance | `ECU-AD-DMS`, `ECU-SY-EDR` |
| `SYS.2` | `SYS2-DMS-001` System allocation and TSR | Allocate NIR front-end to G5 partition, inference/arbitration to `HPC-COCKPIT`, fallback interface to `SAFETY-ISLAND`; `TSR-DMS-001` | SYS.2 / SYS.3 | TSR, system architectural design | `STP-DMS-001` | HIL fault injection, FFI and safe-state verification | `ECU-AD-DMS`, `ECU-AD-ADS` |
| `HWE` | `HWE-DMS-001` Hardware requirements | NIR imager, pulsed LED driver with current sense, deserialiser CRC, protected power rail, HSM, thermal sensor | HWE.1–HWE.3 | Hardware reqs, hardware safety mechanisms | `STP-DMS-002` | Optical, EMC, thermal and crank-dip qualification | `ECU-AD-DMS` |
| `SWE.1` | `SWE1-DMS-001` Software requirements / SSR | E2E Profile 5, plausibility, confidence gating, occlusion notification, DTC/UDS, privacy confinement, fail-safe UNAVAILABLE | SWE.1 | SSR, software requirements | `ITP-DMS-001` | Interface, safety-mechanism and privacy integration test | `ECU-AD-DMS` |
| `SWE.2` | `SWE2-DMS-001` Software architecture | Four AUTOSAR Adaptive SWCs on `ara::com` DDS/SOME/IP plus Classic front-end SWC on RTE/VFB via signal-to-service translation | SWE.2 | Software architectural design | `ITP-DMS-002` | SWC/service integration, scheduling and FFI test | `ECU-AD-DMS` |
| `SWE.3` | `SWE3-DMS-001` Module / detailed design | Runnables, PERCLOS ring buffer, gaze-zone state machine, dual-inverted availability enable, bounded debounce counters | SWE.3 (detail design) | Software detailed design, unit spec | `UTP-DMS-001` | Module unit test with boundary and fault-injection vectors | `ECU-AD-DMS` |
| `SWE.4` | `SWE4-DMS-001` Code-level design | Static allocation, bounded loops, explicit init, finite-value checks, E2E CRC/counter guard before availability publication, MISRA C:2025 / CERT C | SWE.3 construction + SWE.4 verify | SW unit implementation and verification evidence | `UTP-DMS-002` | Static analysis, branch coverage *(assumption: 100 % for ASIL-B/D guards)*, WCET measurement | `ECU-AD-DMS` |

### 4.1 Paired Test Plan Matrix (spec-kit-v-model)

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion *(illustrative coverage)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-DMS-001`..`ATP-DMS-012` | `DOM-DMS-001`, `SYS1-DMS-001` | `REQ-DMS-FUN-*`, `REQ-DMS-SAF-001`, `REQ-DMS-CFG-001..003` | `**Status**: Approved` on `SYS.1` | All `UC-DMS-001..008` scenarios passed; Euro NCAP noise-variable matrix and UN R157 availability criteria demonstrated |
| System | `STP-DMS-001`..`STP-DMS-019` | `SYS2-DMS-001`, `HWE-DMS-001` | `SYS1-DMS-001`, `SYS2-DMS-001`, `HWE-DMS-001` | `**Status**: Approved` on `SYS.2` / `HWE` | HIL fault injection passes; 150 ms *(assumption)* availability fail-safe FTTI; FFI, gPTP and 2–4 W *(illustrative)* power budget verified |
| Integration | `ITP-DMS-001`..`ITP-DMS-012` | `SWE1-DMS-001`, `SWE2-DMS-001` | `SWE1-DMS-001`, `SWE2-DMS-001` | `**Status**: Approved` on `SWE.2` | E2E/SecOC/MACsec, SOME/IP-SD, DDS QoS, UDS/DoIP, privacy non-egress and `0x29` gating verified |
| Unit | `UTP-DMS-001`..`UTP-DMS-004` | `SWE3-DMS-001`, `SWE4-DMS-001` | `SWE3-DMS-001`, `SWE4-DMS-001` | `**Status**: Approved` on `SWE.3` | MISRA/CERT static analysis clean, boundary/fault vectors pass, WCET <= allocation *(illustrative)* |

---
