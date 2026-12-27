# ECU-SY-VHM Level Chain

> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-vhm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-vhm.md).

## 4. V-Model Level Chain and Paired Test Artifacts

The `Implements`-directive guard applies: no `MOD` or `SWE.3` artifact may claim `Implements: SYS1-VHM-001` directly; every level must be Approved and paired with its verification artifact.

```mermaid
flowchart TD
  DOM["DOM REQ-VHM-DOM-001"] --> S1["SYS.1 SYS1-VHM-001"]
  S1 --> HAZ["HAZ HAZ-VHM-001"]
  HAZ --> S2["SYS.2 SYS2-VHM-001"]
  S2 --> HWE["HWE ARCH-VHM-HWE-001"]
  S2 --> SW1["SWE.1 REQ-VHM-SWE-001"]
  SW1 --> SW2["SWE.2 ARCH-VHM-SWC-001"]
  SW2 --> SW3["SWE.3 MOD-VHM-001"]
  SW3 --> SW4["SWE.4 MOD-VHM-002"]
  DOM -. "paired" .-> ATP["ATP-VHM-001"]
  S1 -. "paired" .-> STP["STP-VHM-001"]
  HAZ -. "paired" .-> STP2["STP-VHM-002"]
  S2 -. "paired" .-> STP3["STP-VHM-003"]
  HWE -. "paired" .-> ITP["ITP-VHM-001"]
  SW1 -. "paired" .-> ITP2["ITP-VHM-002"]
  SW2 -. "paired" .-> ITP3["ITP-VHM-003"]
  SW3 -. "paired" .-> UTP["UTP-VHM-001"]
  SW4 -. "paired" .-> UTP2["UTP-VHM-002"]
```

### 4.1 Level Chain (DOM to SWE.4)

| Level | Development artifact | Paired test artifact | Normative statement | ASIL / Focus | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `REQ-VHM-DOM-001` | `ATP-VHM-001` | Vehicle health scope: `USER-58` workshop/fleet diagnostics, UN R155 [2025/5] forensic continuity, UN R156 01-series RXSWIN health and ISO 24089:2023 update readiness across variants. | QM / ASIL-B / SEC | `REQ-SY-DOM-001`, `UC-VHM-001`..`006` | **Status**: Approved · `Implements: REQ-SY-DOM-001` |
| `SYS.1` | `SYS1-VHM-001` | `STP-VHM-001` | Health and compliance goal: provide accurate, integrity-protected vehicle health and RXSWIN status for service, fleet and OTA gating without impairing safe stop. | QM / ASIL-B / SEC | `SYS-SY-001`, `REQ-SY-FUN-003`, `REQ-SY-SEC-004` | **Status**: Approved · `Implements: REQ-VHM-DOM-001` |
| `HAZ` | `HAZ-VHM-001` | `STP-VHM-002` | Joint HARA/TARA/SOTIF: stale health masking, tampered fleet report, RXSWIN mismatch, HPC loss, latent thermal/12 V degradation; ASIL-B(D) FFI prerequisites *(illustrative pending OEM HARA)*. | ASIL-B(D) / SEC | `HAZ-SY-001`, `REQ-SY-SAFE-004` | **Status**: Approved · `Implements: SYS1-VHM-001` |
| `SYS.2` | `SYS2-VHM-001` | `STP-VHM-003` | Allocation of ingest, degradation, report and fleet/RXSWIN functions to `ECU-SY-VHM` on `HPC-CENTRAL`, with G3/G4/G5 gates and ZCU cache fallback. | QM / ASIL-B / SEC | `SYS-SY-002`, `REQ-SY-IF-002` | **Status**: Approved · `Implements: SYS1-VHM-001`, `HAZ-VHM-001` |
| `HWE` | `ARCH-VHM-HWE-001` | `ITP-VHM-001` | HPC partition resources, HSM signing handle access, StbM/gPTP time base, CRC-checked NVM health ring and supply/clock separation from safety island. | ASIL-B(D) / SEC | `HWE-SDV-002`, `HWE-SY-001` | **Status**: Approved · `Implements: SYS2-VHM-001` |
| `SWE.1` | `REQ-VHM-SWE-001` | `ITP-VHM-002` | Software requirements and SSR: integrity-checked ingest, bounded degradation index, fail-safe verdict, signed report, RXSWIN summary and store-and-forward handoff. | QM / ASIL-B / SEC | `REQ-VHM-FUN-001`..`004`, `REQ-SY-SWE-001` | **Status**: Approved · `Implements: SYS2-VHM-001` |
| `SWE.2` | `ARCH-VHM-SWC-001` | `ITP-VHM-003` | SWC partitioning `SWC-VHM-INGEST`, `SWC-VHM-DEGRADE` (refines `SWC-SY-VHMAGG`), `SWC-VHM-REPORT`, `SWC-VHM-FLEET` over SOME/IP/DDS, HSM, PKI and OTA ports. | QM / ASIL-B / SEC | `SWE2-SDV-001`, `ARCH-SY-SWC-001` | **Status**: Approved · `Implements: REQ-VHM-SWE-001` |
| `SWE.3` | `MOD-VHM-001` | `UTP-VHM-001` | Module design: source-freshness table, saturating degradation index, validation bands, RXSWIN register checker and signed report layout. | QM / ASIL-B / SEC | `SWE3-SDV-001`, `MOD-SY-001` | **Status**: Approved · `Implements: ARCH-VHM-SWC-001` |
| `SWE.4` | `MOD-VHM-002` | `UTP-VHM-002` | Code-level design: static health vector, bounded fan-in loops, saturating arithmetic, explicit sync-status emission and MISRA C:2025 / CERT C guards. | QM / ASIL-B / SEC | `SWE4-SDV-001`, `MOD-SY-002` | **Status**: Approved · `Implements: MOD-VHM-001` |

### 4.2 Paired ATP / STP / ITP / UTP Verification Specifications

| Test ID | Level | Paired dev ID | Objective | Pass criteria | Method / fixture | Status |
|---|---|---|---|---|---|---|
| `ATP-VHM-001` | Acceptance | `REQ-VHM-DOM-001`, `REQ-VHM-FUN-001` | Multi-source health aggregation | Dem/EDR/thermal/12 V/RXSWIN sources fused with sync status; corrupted sources quarantined | Vehicle HIL with injected source faults | **Status**: Approved |
| `ATP-VHM-002` | Acceptance | `REQ-VHM-FUN-003`, `REQ-VHM-SEC-001` | Signed health report and secured DID | HSM signature valid; unauthenticated DID read denied `0x33`/`0x34`; sync status present | UDS tester + HSM verifier | **Status**: Approved |
| `ATP-VHM-003` | Acceptance | `REQ-VHM-SAFE-001`, `REQ-VHM-SAFE-002` | Fail-safe verdict and HPC loss | Missing/stale sources or VHM fault produce defer-campaign verdict; safety heartbeat unchanged; ZCU cache retained | HPC reset + bus fault injection | **Status**: Approved |
| `ATP-VHM-004` | Acceptance | `REQ-VHM-FUN-004`, `REQ-VHM-SEC-003` | RXSWIN compliance summary | Dedicated RXSWIN per approval reported; tampered register detected and SEv emitted | PKI test authority + register audit | **Status**: Approved |
| `STP-VHM-001` | System | `SYS1-VHM-001` | Health and compliance goal coverage | Every TARA high-risk report and RXSWIN path has integrity/authorisation control | Traceability + penetration test | **Status**: Approved |
| `STP-VHM-002` | System | `HAZ-VHM-001`, `REQ-VHM-SAFE-003` | FFI, DFA and SOTIF closure | Safety plane unaffected by VHM fault; shared power/clock/bus DFA closed; latent degradation flagged | Integrated power/bus fault bench | **Status**: Approved |
| `STP-VHM-003` | System | `SYS2-VHM-001` | Cross-host allocation and cache fallback | HPC fusion and ZCU cache fallback consistent across variants | Vehicle HIL | **Status**: Approved |
| `ITP-VHM-001` | Integration | `ARCH-VHM-HWE-001`, `REQ-VHM-ENV-001` | Hardware and EMC isolation | EMC/transient survive without safety island reset; NVM CRC valid | Board-level bench | **Status**: Approved |
| `ITP-VHM-002` | Integration | `REQ-VHM-SWE-001`, `REQ-VHM-IF-001` | E2E ingest and Dem/EDR integration | CRC/counter/DataID faults detected; sources quarantined with symbolic DFC | Bus fault injector + Dem trace | **Status**: Approved |
| `ITP-VHM-003` | Integration | `ARCH-VHM-SWC-001`, `REQ-VHM-PERF-002` | OTA health verdict SOA interface | SOME/IP verdict within latency budget; defer on stale sources | V-UCM integration bench | **Status**: Approved |
| `ITP-VHM-004` | Integration | `REQ-VHM-IF-003`, `REQ-VHM-SEC-002` | HSM signing and SOC mTLS handoff | Signature valid; store-and-forward delivers after link drop; sync status preserved | HSM + mTLS fleet emulator | **Status**: Approved |
| `ITP-VHM-005` | Integration | `REQ-VHM-DIAG-001`, `REQ-VHM-CFG-002` | Dem self-report and RXSWIN register link | Symbolic DFC matured; RXSWIN mismatch from PKI blocks readiness | UDS tester + PKI emulator | **Status**: Approved |
| `ITP-VHM-006` | Integration | `REQ-VHM-SAFE-001`, `REQ-VHM-ENV-003` | NVM power-cut and FFI | Health ring CRC-valid after write interruption; safety plane unaffected by VHM reset | Power-cut rig | **Status**: Approved |
| `UTP-VHM-001` | Unit | `MOD-VHM-001` | Index and verdict contracts | Source freshness, saturation, validation bands and RXSWIN register check match spec | C/C++ unit harness | **Status**: Approved |
| `UTP-VHM-002` | Unit | `MOD-VHM-002` | Code guards and boundaries | Static vector, bounded fan-in loops, no dynamic allocation, explicit sync-status field | Static analysis + unit tests | **Status**: Approved |

---
