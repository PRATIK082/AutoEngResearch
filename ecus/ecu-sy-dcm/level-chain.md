# ECU-SY-DCM Level Chain

> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-dcm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-dcm.md).

## 4. V-Model Level Chain and Paired Test Artifacts

The `Implements`-directive guard applies: no `MOD` or `SWE.3` artifact may claim `Implements: SYS1-DCM-001` directly; every level must be Approved and paired with its verification artifact.

```mermaid
flowchart TD
  DOM["DOM REQ-DCM-DOM-001"] --> S1["SYS.1 SYS1-DCM-001"]
  S1 --> HAZ["HAZ HAZ-DCM-001"]
  HAZ --> S2["SYS.2 SYS2-DCM-001"]
  S2 --> HWE["HWE ARCH-DCM-HWE-001"]
  S2 --> SW1["SWE.1 REQ-DCM-SWE-001"]
  SW1 --> SW2["SWE.2 ARCH-DCM-SWC-001"]
  SW2 --> SW3["SWE.3 MOD-DCM-001"]
  SW3 --> SW4["SWE.4 MOD-DCM-002"]
  DOM -. "paired" .-> ATP["ATP-DCM-001"]
  S1 -. "paired" .-> STP["STP-DCM-001"]
  HAZ -. "paired" .-> STP2["STP-DCM-002"]
  S2 -. "paired" .-> STP3["STP-DCM-003"]
  HWE -. "paired" .-> ITP["ITP-DCM-001"]
  SW1 -. "paired" .-> ITP2["ITP-DCM-002"]
  SW2 -. "paired" .-> ITP3["ITP-DCM-003"]
  SW3 -. "paired" .-> UTP["UTP-DCM-001"]
  SW4 -. "paired" .-> UTP2["UTP-DCM-002"]
```

### 4.1 Level Chain (DOM to SWE.4)

| Level | Development artifact | Paired test artifact | Normative statement | ASIL / Focus | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `REQ-DCM-DOM-001` | `ATP-DCM-001` | Vehicle diagnostic access scope: ISO 14229-1:2026 UDS, ISO 13400-2:2025 DoIP, UN R155 [2025/5] Annex 5 threats 18.3/20.5 and UN R156 01-series RXSWIN readability across variants. | ASIL-B / SEC | `REQ-SY-DOM-001`, `UC-DCM-001`..`006` | **Status**: Approved · `Implements: REQ-SY-DOM-001` |
| `SYS.1` | `SYS1-DCM-001` | `STP-DCM-001` | Diagnostic security goal: allow authorised workshop/fleet/OTA access with NRC discipline while preventing privilege escalation and safety-plane interference. | ASIL-B / SEC | `SYS-SY-001`, `REQ-SY-DIAG-001`, `REQ-SY-SAFE-004` | **Status**: Approved · `Implements: REQ-DCM-DOM-001` |
| `HAZ` | `HAZ-DCM-001` | `STP-DCM-002` | Joint HARA/TARA: spoofed diagnostic session, OBD dongle attack, DoIP flood, unsafe actuator routine, shared-resource dependent failure; ASIL-B(D) decomposition prerequisites *(illustrative pending OEM HARA)*. | ASIL-B(D) / SEC | `HAZ-SY-001`, `REQ-SY-SAFE-004` | **Status**: Approved · `Implements: SYS1-DCM-001` |
| `SYS.2` | `SYS2-DCM-001` | `STP-DCM-003` | Allocation of routing, session, authentication and service dispatch to `ECU-SY-DCM` on `HPC-CENTRAL` and `ZCU-*`, with G3/G4/G5 gates and request-only safety boundary. | ASIL-B / SEC | `SYS-SY-002`, `REQ-SY-IF-003` | **Status**: Approved · `Implements: SYS1-DCM-001`, `HAZ-DCM-001` |
| `HWE` | `ARCH-DCM-HWE-001` | `ITP-DCM-001` | Ethernet MAC and CAN FD/LIN controllers, HSM-backed key storage, independent supply/clock separation from safety island, NVM for session/DID configuration. | ASIL-B(D) / SEC | `HWE-SDV-002`, `HWE-SY-001` | **Status**: Approved · `Implements: SYS2-DCM-001` |
| `SWE.1` | `REQ-DCM-SWE-001` | `ITP-DCM-002` | Software requirements and SSR: UDS service table, session timers, `0x29`/`0x27` auth, NRC map, Dem query, DoIP routing allowlist and TX/RX buffer bounds. | ASIL-B / SEC | `REQ-DCM-FUN-001`..`004`, `REQ-SY-SWE-001` | **Status**: Approved · `Implements: SYS2-DCM-001` |
| `SWE.2` | `ARCH-DCM-SWC-001` | `ITP-DCM-003` | SWC partitioning `SWC-DCM-ROUTER`, `SWC-DCM-SESSION`, `SWC-DCM-AUTH`, `SWC-DCM-SVC` over CP DCM / AP diagnostic service with HSM, Dem and gateway ports. | ASIL-B / SEC | `SWE2-SDV-001`, `ARCH-SY-SWC-001` | **Status**: Approved · `Implements: REQ-DCM-SWE-001` |
| `SWE.3` | `MOD-DCM-001` | `UTP-DCM-001` | Module design: session FSM, token-bucket routing guard, auth state machine, service dispatch table, NRC matrix and freshness of `0x84` session key. | ASIL-B / SEC | `SWE3-SDV-001`, `MOD-SY-001` | **Status**: Approved · `Implements: ARCH-DCM-SWC-001` |
| `SWE.4` | `MOD-DCM-002` | `UTP-DCM-002` | Code-level design: bounded message parser, static buffers, explicit initialisation, default-deny dispatch, MISRA C:2025 / CERT C guards. | ASIL-B / SEC | `SWE4-SDV-001`, `MOD-SY-002` | **Status**: Approved · `Implements: MOD-DCM-001` |

### 4.2 Paired ATP / STP / ITP / UTP Verification Specifications

| Test ID | Level | Paired dev ID | Objective | Pass criteria | Method / fixture | Status |
|---|---|---|---|---|---|---|
| `ATP-DCM-001` | Acceptance | `REQ-DCM-DOM-001`, `REQ-DCM-FUN-001` | UDS/DoIP conformance | Allowlisted routing, service dispatch and positive/negative responses conform to ISO 14229-1:2026 and ISO 13400-2:2025 | DoIP/UDS conformance tester | **Status**: Approved |
| `ATP-DCM-002` | Acceptance | `REQ-DCM-SEC-002`, `REQ-DCM-PERF-002` | Routing activation flood and allowlist | DoIP flood dropped, SEv emitted, P2/P2* preserved for legitimate tester | Traffic generator + firewall bench | **Status**: Approved |
| `ATP-DCM-003` | Acceptance | `REQ-DCM-SEC-003`, `REQ-DCM-FUN-004` | Secured remote diagnostic | `0x29` APCE with DHE + `0x84` required; revoked tester certificate denied | mTLS emulator + PKI test authority | **Status**: Approved |
| `ATP-DCM-004` | Acceptance | `REQ-DCM-DIAG-004` | RXSWIN readout | Dedicated RXSWIN for each approval readable over OBD/DoIP with manipulation status | DoIP tester + RXSWIN register | **Status**: Approved |
| `STP-DCM-001` | System | `SYS1-DCM-001` | Vehicle diagnostic security goal | Every TARA high-risk diagnostic path gated by `0x29` or hardened `0x27`; no safety actuator authority | Traceability + penetration test | **Status**: Approved |
| `STP-DCM-002` | System | `HAZ-DCM-001`, `REQ-DCM-SAFE-003` | FFI and decomposition closure | Safety heartbeat unaffected by UDS flood or session fault; shared power/clock/bus DFA closed | Integrated network + power fault bench | **Status**: Approved |
| `STP-DCM-003` | System | `SYS2-DCM-001` | Cross-host allocation | HPC/DoIP and ZCU/UDSonCAN instances enforce consistent auth and variant policy | Vehicle HIL | **Status**: Approved |
| `ITP-DCM-001` | Integration | `ARCH-DCM-HWE-001`, `REQ-DCM-ENV-001` | Hardware and isolation | EMC/transient survive without safety island reset; debug port closed | Board-level bench | **Status**: Approved |
| `ITP-DCM-002` | Integration | `REQ-DCM-SWE-001`, `REQ-DCM-PERF-001` | Multi-transport timing | P2/P2*/S3 met on DoIP and UDSonCAN gateway path | Gateway integration bench | **Status**: Approved |
| `ITP-DCM-003` | Integration | `ARCH-DCM-SWC-001`, `REQ-DCM-SEC-001` | Auth and HSM integration | `0x29` APCE/ACR and `0x27` HMAC-SHA256 verified via HSM handles; no key export | HSM + UDS tester | **Status**: Approved |
| `ITP-DCM-004` | Integration | `REQ-DCM-DIAG-002`, `REQ-DCM-IF-003` | Dem readout integration | `0x19` status/freeze frame and RXSWIN DID match Dem/PKI data | Dem integration bench | **Status**: Approved |
| `ITP-DCM-005` | Integration | `REQ-DCM-SAFE-002`, `REQ-DCM-FUN-003` | Privileged request-only gate | `0x2F`/`0x31` denied without standstill and safety request approval | Safety gate HIL | **Status**: Approved |
| `ITP-DCM-006` | Integration | `REQ-DCM-SEC-004`, `REQ-DCM-ENV-003` | Security event and NVM fallback | Failed auth emits SEv; corrupted config falls back to default session | SIEM emulator + power-cut rig | **Status**: Approved |
| `UTP-DCM-001` | Unit | `MOD-DCM-001` | FSM and dispatch contracts | Session timers, token bucket, auth state and NRC matrix match module spec | C/C++ unit harness | **Status**: Approved |
| `UTP-DCM-002` | Unit | `MOD-DCM-002` | Parser and code guards | Bounded UDS/DoIP parser, static buffers, default-deny dispatch, zero dynamic allocation | Static analysis + unit tests | **Status**: Approved |

---
