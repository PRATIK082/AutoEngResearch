# ZCU-FL Level Chain

> Canonical package generated from 01d dossier. Source of truth: [zcu-fl.md](../../book/01d-domain-ecu-vmodel/ecus/zcu-fl.md).

## 4. V-Model Level Chain with Paired ATP / STP / ITP / UTP

The chain follows ASPICE 4.1 SYS.1/SYS.2/HWE/SWE.1-SWE.4 and the [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §1.1, preserving the `REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP` ID schema of the v-model extension.

| Level | ID | Work product / statement | Paired test artifact | Trace to existing ID | Verification method |
|---|---|---|---|---|---|
| `DOM` | `DOM-ZFL-001` | Four-zone plus three-HPC superset, G1-G5 placement policy, `VAR-CEV-001`/`VAR-PSUV-001`/`VAR-CVAN-001` scope | `ATP-ZFL-001` — OEM feature policy, regulatory scope and variant coverage review | `DOM-SDV-003`, `REQ-NW-CFG-001` | Acceptance review of variant matrix and placement gates |
| `SYS.1` | `SYS1-ZFL-001` | Safety goal: no single `ZCU-FL` fault shall violate braking, steering, airbag, HV or pyro safety goals; ASIL D *(illustrative)* | `ATP-ZFL-002` — vehicle-level HIL power-cut and safety-goal validation | `SF-SDV-001`, `REQ-ZFL-SF-001` | HARA/FTA and vehicle HIL safety validation |
| `SYS.1` | `SYS1-ZFL-002` | Customer-visible FL body/lighting/wake function and diagnostic usability across variants | `ATP-ZFL-003` — vehicle acceptance drive-cycle and workshop test | `UC-ZFL-001`, `UC-ZFL-002`, `UC-ZFL-008` | Vehicle acceptance test and diagnostic workshop check |
| `SYS.2` | `SYS2-ZFL-001` | TSR: FTTI <= 20 ms, heartbeat 20 ms / 3-miss debounce, safe state = comfort rails off + safety island hold *(illustrative)* | `STP-ZFL-001` — system fault-injection and timing test | `REQ-ZFL-SF-002`, `REQ-ZFL-PERF-003`, `REQ-NW-PERF-003` | System integration HIL with timestamped fault injection |
| `SYS.2` | `SYS2-ZFL-002` | Allocation to `ZCU-FL` host, rim LIN/CAN FD, dual TSN plane, `ECU-ZC-REF` baseline, G1/G4 boundaries | `STP-ZFL-002` — network topology, failover and FFI system test | `REQ-ZFL-IF-001`, `REQ-ZFL-SF-004`, `ZCU-FL` | Topology audit, plane A/B failover and FFI stress test |
| `HWE` | `HWE-ZFL-001` | Hardware requirements: lockstep safety island, independent supply/clock, HSM, smart power switches, TC10 PHY, ISO 16750/UN R10 | `ITP-ZFL-001` — hardware-in-loop electrical, EMC and fault-injection test | `REQ-ZFL-ENV-001`, `REQ-ZFL-ENV-003`, `HWE-SDV-002` | Bench electrical qualification, EMC chamber, lockstep injection |
| `SWE.1` | `SWE1-ZFL-001` | SSR: E2E/SecOC checks before actuation/forwarding, safe-default substitution, Dem reporting, secureTranslation | `ITP-ZFL-002` — SWC integration conformance and fault-injection test | `REQ-ZFL-FR-001`, `REQ-ZFL-SF-003`, `REQ-ZFL-SEC-002` | Integration test on target with corrupted PDU/MAC injection |
| `SWE.2` | `SWE2-ZFL-001` | Software architecture: 3 primary SWCs + `ECU-ZC-REF` baseline composition, RTE/VFB, CP BSW stack, partition mapping | `ITP-ZFL-003` — RTE integration, scheduling and resource headroom test | `REQ-ZFL-CFG-003`, `REQ-ZFL-SF-004`, `ARCH-ZFL-001` | RTE trace, WCET/CPU-load measurement, partition audit |
| `SWE.3` | `SWE3-ZFL-001` | Module/detailed design: runnables, state machines, dual-inverted safety storage, bounded loops, DTC/Dem contracts | `UTP-ZFL-001` — module unit tests and state-transition coverage | `REQ-ZFL-DIAG-002`, `MOD-ZFL-001` | Unit test with branch/MC-DC coverage *(ASIL-D target per ISO 26262-6)* |
| `SWE.4` | `SWE4-ZFL-001` | Code-level design: static allocation, MISRA C:2025 / CERT C guards, CRC/counter/MAC check before actuation | `UTP-ZFL-002` — code-level unit verification and static analysis | `REQ-ZFL-SF-003`, `REQ-ZFL-SEC-001` | Static analysis, unit fault injection, code review |

**Safety analysis link:** `HAZ-ZFL-001` (HARA for loss of FL zone supervision / corrupted FL wheel-speed signal / unintended eFuse rail activation) feeds `SYS1-ZFL-001`, `SYS2-ZFL-001`, `SWE1-ZFL-001` and `HWE-ZFL-001`; ASIL decomposition `D(D) + QM(D)` or `C(D) + A(D)` shall be justified by independence evidence per [ISO 26262-9](https://www.iso.org/standard/68392.html) — accessed 2026-12-26 *(decomposition scheme is an assumption pending safety case)*.

---
