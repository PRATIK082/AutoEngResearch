# ECU-SY-DEM Level Chain

> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-dem.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-dem.md).

## 4. V-Model Level Chain and Paired Test Artifacts

The `Implements`-directive guard applies: no `MOD` or `SWE.3` artifact may claim `Implements: SYS1-DEM-001` directly; every level must be Approved and paired with its verification artifact.

```mermaid
flowchart TD
  DOM["DOM REQ-DEM-DOM-001"] --> S1["SYS.1 SYS1-DEM-001"]
  S1 --> HAZ["HAZ HAZ-DEM-001"]
  HAZ --> S2["SYS.2 SYS2-DEM-001"]
  S2 --> HWE["HWE ARCH-DEM-HWE-001"]
  S2 --> SW1["SWE.1 REQ-DEM-SWE-001"]
  SW1 --> SW2["SWE.2 ARCH-DEM-SWC-001"]
  SW2 --> SW3["SWE.3 MOD-DEM-001"]
  SW3 --> SW4["SWE.4 MOD-DEM-002"]
  DOM -. "paired" .-> ATP["ATP-DEM-001"]
  S1 -. "paired" .-> STP["STP-DEM-001"]
  HAZ -. "paired" .-> STP2["STP-DEM-002"]
  S2 -. "paired" .-> STP3["STP-DEM-003"]
  HWE -. "paired" .-> ITP["ITP-DEM-001"]
  SW1 -. "paired" .-> ITP2["ITP-DEM-002"]
  SW2 -. "paired" .-> ITP3["ITP-DEM-003"]
  SW3 -. "paired" .-> UTP["UTP-DEM-001"]
  SW4 -. "paired" .-> UTP2["UTP-DEM-002"]
```

### 4.1 Level Chain (DOM to SWE.4)

| Level | Development artifact | Paired test artifact | Normative statement | ASIL / Focus | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `REQ-DEM-DOM-001` | `ATP-DEM-001` | Vehicle diagnostics scope: AUTOSAR Dem/DFC maturity, UDS `0x19`/`0x14`, FiM inhibition and UN R155 [2025/5] Annex 5 threats 20.5/21.1 across all variants. | ASIL-B / SEC | `REQ-SY-DOM-001`, `UC-DEM-001`..`006` | **Status**: Approved · `Implements: REQ-SY-DOM-001` |
| `SYS.1` | `SYS1-DEM-001` | `STP-DEM-001` | Diagnostic integrity goal: mature, store and disclose fault evidence accurately while protecting logs against manipulation and preventing interference with the safety plane. | ASIL-B / SEC | `SYS-SY-001`, `REQ-SY-FUN-004`, `REQ-SY-SEC-004` | **Status**: Approved · `Implements: REQ-DEM-DOM-001` |
| `HAZ` | `HAZ-DEM-001` | `STP-DEM-002` | Joint HARA/TARA: suppressed safety fault, NvM corruption, event storm, unauthorised DTC clear, latent degradation under ISO 21448:2022; ASIL-B(D) decomposition prerequisites *(illustrative pending OEM HARA)*. | ASIL-B(D) / SEC | `HAZ-SY-001`, `REQ-SY-SAFE-004` | **Status**: Approved · `Implements: SYS1-DEM-001` |
| `SYS.2` | `SYS2-DEM-001` | `STP-DEM-003` | Allocation of event reception, maturity, storage and FiM coordination to `ECU-SY-DEM` on `ZCU-*` and `HPC-*`, with G2/G3/G4 gates and independent safety mirror. | ASIL-B / SEC | `SYS-SY-002`, `REQ-SY-IF-003` | **Status**: Approved · `Implements: SYS1-DEM-001`, `HAZ-DEM-001` |
| `HWE` | `ARCH-DEM-HWE-001` | `ITP-DEM-001` | Host NvM with dual-copy CRC-checked blocks, isolated supply/clock from safety island, HSM integrity-tag access and E2E-protected event transport. | ASIL-B(D) / SEC | `HWE-SDV-002`, `HWE-SY-001` | **Status**: Approved · `Implements: SYS2-DEM-001` |
| `SWE.1` | `REQ-DEM-SWE-001` | `ITP-DEM-002` | Software requirements and SSR: debounce, DTC status byte, freeze frame, aging/healing, FiM notification, authenticated clear and integrity tag. | ASIL-B / SEC | `REQ-DEM-FUN-001`..`004`, `REQ-SY-SWE-001` | **Status**: Approved · `Implements: SYS2-DEM-001` |
| `SWE.2` | `ARCH-DEM-SWC-001` | `ITP-DEM-003` | SWC partitioning `SWC-DEM-EVENT`, `SWC-DEM-MATURITY` (refines `SWC-SY-DEMMAT`), `SWC-DEM-STORAGE`, `SWC-DEM-FIM` over CP Dem/NvM/FiM and AP DFC-equivalent service. | ASIL-B / SEC | `SWE2-SDV-001`, `ARCH-SY-SWC-001` | **Status**: Approved · `Implements: REQ-DEM-SWE-001` |
| `SWE.3` | `MOD-DEM-001` | `UTP-DEM-001` | Module design: counter/time debounce, DTC status-bit transition table, priority eviction, dual-copy NvM commit and FiM inhibition state. | ASIL-B / SEC | `SWE3-SDV-001`, `MOD-SY-001` | **Status**: Approved · `Implements: ARCH-DEM-SWC-001` |
| `SWE.4` | `MOD-DEM-002` | `UTP-DEM-002` | Code-level design: static event table, saturating debounce counters, atomic commit flags, CRC validation and MISRA C:2025 / CERT C guards. | ASIL-B / SEC | `SWE4-SDV-001`, `MOD-SY-002` | **Status**: Approved · `Implements: MOD-DEM-001` |

### 4.2 Paired ATP / STP / ITP / UTP Verification Specifications

| Test ID | Level | Paired dev ID | Objective | Pass criteria | Method / fixture | Status |
|---|---|---|---|---|---|---|
| `ATP-DEM-001` | Acceptance | `REQ-DEM-DOM-001`, `REQ-DEM-FUN-001` | Debounce and DTC maturity | Pending then confirmed status bits set at calibrated threshold; aging/healing transitions correct | Fault injection + Dem trace | **Status**: Approved |
| `ATP-DEM-002` | Acceptance | `REQ-DEM-FUN-002`, `REQ-DEM-SEC-001` | Freeze-frame integrity | Snapshot includes StbM sync status; HSM integrity tag valid; tampered record rejected | Storage probe + HSM verifier | **Status**: Approved |
| `ATP-DEM-003` | Acceptance | `REQ-DEM-PERF-003` | Event storm and priority eviction | Confirmed safety-relevant DTCs preserved; throughput within envelope; SEv emitted | 1000 events/s fault generator | **Status**: Approved |
| `ATP-DEM-004` | Acceptance | `REQ-DEM-SAFE-002` | Safety fault mirror independence | Safety latch present at `ECU-SY-EDR` even when Dem NvM write fails | Dual fault injection | **Status**: Approved |
| `ATP-DEM-005` | Acceptance | `REQ-DEM-SEC-002`, `REQ-DEM-SEC-003` | Clear protection and forensic report | Unauthenticated `0x14` denied `0x33`/`0x34`; tamper attempt reported to SIEM | UDS tester + SIEM emulator | **Status**: Approved |
| `STP-DEM-001` | System | `SYS1-DEM-001` | Diagnostic integrity goal coverage | Every TARA high-risk diagnostic-data path has integrity or authorisation control | Traceability + penetration test | **Status**: Approved |
| `STP-DEM-002` | System | `HAZ-DEM-001`, `REQ-DEM-SAFE-003` | FFI, DFA and SOTIF closure | Safety heartbeat unaffected by Dem fault; shared power/clock/NVM DFA closed; latent degradation flagged | Integrated power/fault bench | **Status**: Approved |
| `STP-DEM-003` | System | `SYS2-DEM-001` | Cross-host allocation | ZCU and HPC Dem instances expose consistent DTC status and health summaries | Vehicle HIL | **Status**: Approved |
| `ITP-DEM-001` | Integration | `ARCH-DEM-HWE-001`, `REQ-DEM-ENV-001` | NvM hardware and EMC isolation | EMC/transient survive without safety island reset; NvM CRC valid | Board-level bench | **Status**: Approved |
| `ITP-DEM-002` | Integration | `REQ-DEM-SWE-001`, `REQ-DEM-IF-001` | SWC/BSW event interface | Event IDs bounded, debounce timing within envelope, status codes deterministic | Integration harness | **Status**: Approved |
| `ITP-DEM-003` | Integration | `ARCH-DEM-SWC-001`, `REQ-DEM-IF-003` | Storage and HSM tag integration | Freeze frame stored atomically with tag; power-cut retains last known good | Power-cut integration rig | **Status**: Approved |
| `ITP-DEM-004` | Integration | `REQ-DEM-FUN-003`, `REQ-DEM-IF-003` | FiM inhibition and healing | Confirmed DTC inhibits function; healed DTC restores inhibition | FiM/Dem integration bench | **Status**: Approved |
| `ITP-DEM-005` | Integration | `REQ-DEM-IF-002`, `REQ-DEM-DIAG-001` | DCM and VHM readout | `0x19` status/snapshot/extended data matches NvM; health summary consistent | UDS tester + VHM probe | **Status**: Approved |
| `ITP-DEM-006` | Integration | `REQ-DEM-SAFE-001`, `REQ-DEM-SEC-003` | Suspension restore and FFI | `0x85 01` restores storage; safety reporting unaffected by `0x85 02`; SEv on tamper | UDS tester + power fault bench | **Status**: Approved |
| `UTP-DEM-001` | Unit | `MOD-DEM-001` | Debounce and status-bit contracts | Counter/time debounce, 8-bit status transitions, eviction priority match spec | C unit harness | **Status**: Approved |
| `UTP-DEM-002` | Unit | `MOD-DEM-002` | Atomic commit and code guards | CRC check before commit, saturating counters, zero dynamic allocation, bounded loops | Static analysis + unit tests | **Status**: Approved |

---
