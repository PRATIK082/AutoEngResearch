# ECU-SY-SEC Level Chain

> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-sec.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-sec.md).

## 4. V-Model Level Chain and Paired Test Artifacts

The `Implements`-directive guard applies: no `MOD` or `SWE.3` artifact may claim `Implements: SYS1-SECSW-001` directly; every level must be Approved and paired with its verification artifact.

```mermaid
flowchart TD
  DOM["DOM REQ-SECSW-DOM-001"] --> S1["SYS.1 SYS1-SECSW-001"]
  S1 --> S2["SYS.2 SYS2-SECSW-001"]
  S2 --> HWE["HWE ARCH-SECSW-HWE-001"]
  S2 --> SW1["SWE.1 REQ-SECSW-SWE-001"]
  SW1 --> SW2["SWE.2 ARCH-SECSW-SWC-001"]
  SW2 --> SW3["SWE.3 MOD-SECSW-001"]
  SW3 --> SW4["SWE.4 MOD-SECSW-002"]
  DOM -. "paired" .-> ATP["ATP-SECSW-001"]
  S1 -. "paired" .-> STP["STP-SECSW-001"]
  S2 -. "paired" .-> STP2["STP-SECSW-002"]
  HWE -. "paired" .-> ITP["ITP-SECSW-001"]
  SW1 -. "paired" .-> ITP2["ITP-SECSW-002"]
  SW2 -. "paired" .-> ITP3["ITP-SECSW-003"]
  SW3 -. "paired" .-> UTP["UTP-SECSW-001"]
  SW4 -. "paired" .-> UTP2["UTP-SECSW-002"]
```

### 4.1 Level Chain (DOM to SWE.4)

| Level | Development artifact | Paired test artifact | Normative statement | ASIL / Focus | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `REQ-SECSW-DOM-001` | `ATP-SECSW-001` | Vehicle regulatory scope: UN R155 [2025/5] CSMS and post-production monitoring, ISO/SAE 21434:2021 TARA and defence-in-depth across all variants. | SEC | `REQ-SY-DOM-001`, `UC-SEC-001`..`007` | **Status**: Approved |
| `SYS.1` | `SYS1-SECSW-001` | `STP-SECSW-001` | Vehicle cybersecurity goal: detect and prevent in-vehicle attacks, support continual fleet monitoring and preserve forensic evidence without impairing safe stop. | SEC / ASIL-B(D) context | `REQ-SY-SAFE-001`, `REQ-SY-SEC-002`..`004` | **Status**: Approved |
| `HAZ` | `HAZ-SECSW-001` | `STP-SECSW-002` | Joint HARA/TARA: spoofed SecOC MAC, MACsec replay, DoIP flood, ruleset tampering and shared-resource dependent failures; ASIL decomposition and FFI criteria. | ASIL-D context / SEC | `HAZ-SY-001`, `REQ-SY-SAFE-004` | **Status**: Approved |
| `SYS.2` | `SYS2-SECSW-001` | `STP-SECSW-002` | Allocation of IDS, policy enforcement and event log to `ECU-SY-SEC` on `HPC-CENTRAL` with G3/G4 gates, HSM handles and request-only safety boundary. | SEC / ASIL-B(D) | `SYS-SY-002`, `SYS2-SDV-003` | **Status**: Approved |
| `HWE` | `ARCH-SECSW-HWE-001` | `ITP-SECSW-001` | MACsec-capable Ethernet MAC, switch mirror tap, HSM isolated keystore, tamper-evident NVM and independent supply/clock separation from safety island. | ASIL-D context / SEC | `HWE-SDV-002`, `HWE-SDV-003` | **Status**: Approved |
| `SWE.1` | `REQ-SECSW-SWE-001` | `ITP-SECSW-002` | Software requirements and SSR: anomaly scoring, ordered rule evaluation, SecOC/MACsec verification, rate limiting, event integrity and Dem reporting. | SEC / ASIL-B(D) | `REQ-SECSW-FUN-001`..`003`, `REQ-SECSW-SEC-001`..`004` | **Status**: Approved |
| `SWE.2` | `ARCH-SECSW-SWC-001` | `ITP-SECSW-003` | SWC partitioning `SWC-SEC-IDS`, `SWC-SEC-FW`, `SWC-SEC-LOG` over AP Firewall/IdsM and CP SecOC, RTE/VFB ports, HSM API and runnable scheduling. | SEC / ASIL-B(D) | `SWE2-SDV-001`, `ARCH-SY-SWC-001` | **Status**: Approved |
| `SWE.3` | `MOD-SECSW-001` | `UTP-SECSW-001` | Module design: token-bucket state, anomaly-score hysteresis, ordered ACL matcher, dual-inverted quarantine enable, event ring and error codes. | SEC / ASIL-B(D) | `SWE3-SDV-001`..`003`, `MOD-SY-001` | **Status**: Approved |
| `SWE.4` | `MOD-SECSW-002` | `UTP-SECSW-002` | Code-level design: static allocation, bounded loops, explicit initialisation, MISRA C:2025 / CERT C guards, CRC check before rule activation and Dem fault reporting. | SEC / ASIL-B(D) | `SWE4-SDV-001`, `MOD-SY-002` | **Status**: Approved |

### 4.2 Paired ATP / STP / ITP / UTP Verification Specifications

| Test ID | Level | Paired dev ID | Objective | Pass criteria | Method / fixture | Status |
|---|---|---|---|---|---|---|
| `ATP-SECSW-001` | Acceptance | `REQ-SECSW-DOM-001`, `REQ-SECSW-FUN-001` | Attack detection coverage | Spoof, replay, flood and topology anomalies raise timestamped events with correct zone and class | Traffic generator + vehicle HIL | **Status**: Approved |
| `ATP-SECSW-002` | Acceptance | `REQ-SECSW-FUN-002`, `REQ-SECSW-DIAG-003` | Deny-by-default and DoIP/SOME/IP fuzz | Unmatched packets silently dropped, SEv emitted, P2/P2* preserved for allowlisted tester | Protocol fuzzer + DoIP tester | **Status**: Approved |
| `ATP-SECSW-003` | Acceptance | `REQ-SECSW-FUN-003`, `REQ-SECSW-SEC-004` | Event integrity and upload handoff | Integrity tag valid, sync status present, `ECU-SY-SOC` queue receives every event | mTLS SIEM emulator with link drop | **Status**: Approved |
| `STP-SECSW-001` | System | `SYS1-SECSW-001` | Vehicle security goal coverage | Every TARA high-risk path has IDS or firewall control; forensic fields complete | Traceability + penetration test | **Status**: Approved |
| `STP-SECSW-002` | System | `HAZ-SECSW-001`, `SYS2-SECSW-001` | FFI and DFA closure | Safety-plane heartbeat unaffected under IDS/flood self-fault; shared power/clock/bus/key DFA closed | Integrated network + power fault bench | **Status**: Approved |
| `ITP-SECSW-001` | Integration | `ARCH-SECSW-HWE-001` | Mirror tap and MACsec hardware path | Line-rate mirror intact; MACsec replay window rejects duplicate packet number | Board-level fault injection | **Status**: Approved |
| `ITP-SECSW-002` | Integration | `REQ-SECSW-SWE-001`, `REQ-SECSW-SEC-001` | SecOC and firewall interaction | Authenticator/freshness failure increments verify-attempt counter and drops PDU at threshold | Bus fault injector + HSM probe | **Status**: Approved |
| `ITP-SECSW-003` | Integration | `ARCH-SECSW-SWC-001`, `REQ-SECSW-SEC-003` | Signed manifest and runtime rule activation | Unsigned or downgraded manifest rejected; runtime API only toggles pre-defined rules | Manifest test authority | **Status**: Approved |
| `ITP-SECSW-004` | Integration | `REQ-SECSW-DIAG-001`, `REQ-SECSW-IF-003` | Dem, DCM and SOC integration | Symbolic DFC/DTC matured with freeze frame; secured-session DID read denied without `0x29` | UDS tester + Dem trace | **Status**: Approved |
| `UTP-SECSW-001` | Unit | `MOD-SECSW-001` | Algorithm and state contracts | Token bucket, hysteresis, ACL ordering and dual-inverted quarantine enable match module spec | C/C++ unit harness | **Status**: Approved |
| `UTP-SECSW-002` | Unit | `MOD-SECSW-002` | Code-level guards and boundaries | Zero dynamic allocation, bounded loops, CRC fallback, *(assumption: 100 percent MC/DC for FFI guards)* | Static analysis + unit tests | **Status**: Approved |

---
