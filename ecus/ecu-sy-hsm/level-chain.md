# ECU-SY-HSM Level Chain

> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-hsm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-hsm.md).

## 4. V-Model Level Chain and Paired Test Artifacts

The `Implements`-directive guard applies: no `MOD` or `SWE.3` artifact may claim `Implements: SYS1-HSM-001` directly; every level must be Approved and paired with its verification artifact.

```mermaid
flowchart TD
  DOM["DOM REQ-HSM-DOM-001"] --> S1["SYS.1 SYS1-HSM-001"]
  S1 --> HAZ["HAZ HAZ-HSM-001"]
  HAZ --> S2["SYS.2 SYS2-HSM-001"]
  S2 --> HWE["HWE ARCH-HSM-HWE-001"]
  S2 --> SW1["SWE.1 REQ-HSM-SWE-001"]
  SW1 --> SW2["SWE.2 ARCH-HSM-SWC-001"]
  SW2 --> SW3["SWE.3 MOD-HSM-001"]
  SW3 --> SW4["SWE.4 MOD-HSM-002"]
  DOM -. "paired" .-> ATP["ATP-HSM-001"]
  S1 -. "paired" .-> STP["STP-HSM-001"]
  HAZ -. "paired" .-> STP2["STP-HSM-002"]
  S2 -. "paired" .-> STP3["STP-HSM-003"]
  HWE -. "paired" .-> ITP["ITP-HSM-001"]
  SW1 -. "paired" .-> ITP2["ITP-HSM-002"]
  SW2 -. "paired" .-> ITP3["ITP-HSM-003"]
  SW3 -. "paired" .-> UTP["UTP-HSM-001"]
  SW4 -. "paired" .-> UTP2["UTP-HSM-002"]
```

### 4.1 Level Chain (DOM to SWE.4)

| Level | Development artifact | Paired test artifact | Normative statement | ASIL / Focus | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `REQ-HSM-DOM-001` | `ATP-HSM-001` | Vehicle trust-anchor scope: ISO/SAE 21434 key protection, UN R155 [2025/5] Annex 5 threats 12.4/19.3/26.1/28.2 and UN R156 01-series SUMS evidence across all variants. | SEC | `REQ-SY-DOM-001`, `UC-HSM-001`..`006` | **Status**: Approved · `Implements: REQ-SY-DOM-001` |
| `SYS.1` | `SYS1-HSM-001` | `STP-HSM-001` | Cybersecurity goal: protect signing and boot keys in hardware, prevent downgrade and replay, and produce verifiable device attestation without impairing safe stop. | SEC / ASIL-B(D) context | `SYS-SY-001`, `REQ-SY-SEC-001`, `REQ-SY-SAFE-003` | **Status**: Approved · `Implements: REQ-HSM-DOM-001` |
| `HAZ` | `HAZ-HSM-001` | `STP-HSM-002` | Joint HARA/TARA: key extraction, counter rollback, TRNG failure, HSM reset during activation, shared power/NVM dependent failure; ASIL-B(D) decomposition prerequisites *(illustrative pending OEM HARA)*. | ASIL-B(D) / SEC | `HAZ-SY-001`, `REQ-SY-SAFE-004` | **Status**: Approved · `Implements: SYS1-HSM-001` |
| `SYS.2` | `SYS2-HSM-001` | `STP-HSM-003` | Allocation of crypto, key management, monotonic counter and attestation to isolated HSM partitions on `HPC-CENTRAL` and `ZCU-*`, with G4 handle boundary and request-only safety link. | SEC / ASIL-B(D) | `SYS-SY-002`, `REQ-SY-IF-004` | **Status**: Approved · `Implements: SYS1-HSM-001`, `HAZ-HSM-001` |
| `HWE` | `ARCH-HSM-HWE-001` | `ITP-HSM-001` | Dedicated HSM CPU, TRNG, AES/public-key accelerators, protected key NVM, bus bridge access firewall, isolated power/clock and sealed boot anchor. | ASIL-B(D) / SEC | `HWE-SDV-002`, `HWE-SY-001` | **Status**: Approved · `Implements: SYS2-HSM-001` |
| `SWE.1` | `REQ-HSM-SWE-001` | `ITP-HSM-002` | Software requirements and SSR: handle-only API, atomic counter increment, TRNG health gate, sealed key hierarchy, attestation quote and Dem reporting. | SEC / ASIL-B(D) | `REQ-HSM-FUN-001`..`004`, `REQ-SY-SWE-001` | **Status**: Approved · `Implements: SYS2-HSM-001` |
| `SWE.2` | `ARCH-HSM-SWC-001` | `ITP-HSM-003` | SWC partitioning `SWC-HSM-CRYPTO`, `SWC-HSM-KEYMGR`, `SWC-HSM-MONOTONIC`, `SWC-HSM-ATTEST` over CSM/Crypto and AP crypto provider with queue arbitration. | SEC / ASIL-B(D) | `SWE2-SDV-001`, `ARCH-SY-SWC-001` | **Status**: Approved · `Implements: REQ-HSM-SWE-001` |
| `SWE.3` | `MOD-HSM-001` | `UTP-HSM-001` | Module design: key-handle state table, atomic counter commit protocol, algorithm allowlist, attestation quote layout and error code matrix. | SEC / ASIL-B(D) | `SWE3-SDV-001`, `MOD-SY-001` | **Status**: Approved · `Implements: ARCH-HSM-SWC-001` |
| `SWE.4` | `MOD-HSM-002` | `UTP-HSM-002` | Code-level design: static buffers, constant-time MAC compare, zero dynamic allocation, TRNG health gating and MISRA C:2025 / CERT C guards. | SEC / ASIL-B(D) | `SWE4-SDV-001`, `MOD-SY-002` | **Status**: Approved · `Implements: MOD-HSM-001` |

### 4.2 Paired ATP / STP / ITP / UTP Verification Specifications

| Test ID | Level | Paired dev ID | Objective | Pass criteria | Method / fixture | Status |
|---|---|---|---|---|---|---|
| `ATP-HSM-001` | Acceptance | `REQ-HSM-DOM-001`, `REQ-HSM-FUN-001` | Signature and anti-rollback gate | Valid chain boots; tampered image and counter regression rejected; known-good slot selected | HIL boot bench with signed/unsigned image set | **Status**: Approved |
| `ATP-HSM-002` | Acceptance | `REQ-HSM-SEC-001`, `REQ-HSM-CFG-003` | Key non-export and anchor immutability | Key read attempts denied at bus bridge and handle API; boot anchor immutable | Silicon probe + handle fuzzer | **Status**: Approved |
| `ATP-HSM-003` | Acceptance | `REQ-HSM-DIAG-003`, `REQ-HSM-FUN-003` | Authenticated key rotation | `0x29` APCE + `0x84` required; unsigned or downgraded blob rejected; old key grace window enforced | UDS tester + signed rotation authority | **Status**: Approved |
| `ATP-HSM-004` | Acceptance | `REQ-HSM-FUN-004`, `REQ-HSM-SEC-005` | Attestation quote integrity | Quote signature valid, reflects measured state and sync status; TRNG failure blocks quote | PKI verifier + fault injection | **Status**: Approved |
| `ATP-HSM-005` | Acceptance | `REQ-HSM-SAFE-002`, `REQ-HSM-ENV-002` | Fail-closed on HSM fault | TRNG/NVM/CRC fault blocks new ops while safety heartbeat and active slot remain intact | Fault injection + thermal/power bench | **Status**: Approved |
| `STP-HSM-001` | System | `SYS1-HSM-001` | Vehicle trust-goal coverage | Every TARA high-risk path has HSM-backed key or counter control; attestation fields complete | Traceability + penetration test | **Status**: Approved |
| `STP-HSM-002` | System | `HAZ-HSM-001`, `REQ-HSM-SAFE-003` | DFA and decomposition closure | Shared power/clock/NVM/bus DFA closed; parent ASIL and hardware metric retention recorded | Joint safety and CSMS review | **Status**: Approved |
| `STP-HSM-003` | System | `SYS2-HSM-001` | Cross-host allocation | HPC and ZCU instances provisioned with distinct VIN-bound identities and variant key profiles | Variant matrix + provisioning audit | **Status**: Approved |
| `ITP-HSM-001` | Integration | `ARCH-HSM-HWE-001`, `REQ-HSM-SEC-004` | Hardware isolation and debug closure | Bus firewall denies non-HSM master; JTAG/production debug closed | Board-level probe | **Status**: Approved |
| `ITP-HSM-002` | Integration | `REQ-HSM-SWE-001`, `REQ-HSM-PERF-001` | Boot and SecOC crypto path | ECDSA verify and CMAC throughput within envelope; counter checked before core release | Boot and bus load bench | **Status**: Approved |
| `ITP-HSM-003` | Integration | `ARCH-HSM-SWC-001`, `REQ-HSM-IF-001` | Handle API and middleware binding | CSM/Crypto and AP provider calls succeed with handle IDs; no key bytes on bus | Middleware integration bench | **Status**: Approved |
| `ITP-HSM-004` | Integration | `REQ-HSM-PERF-002`, `REQ-HSM-FUN-002` | SecOC concurrency and freshness | Verify-attempt threshold and counter saturation handled without safety heartbeat jitter | CAN FD fault injector | **Status**: Approved |
| `ITP-HSM-005` | Integration | `REQ-HSM-DIAG-001`, `REQ-HSM-IF-003` | Dem, DCM and status E2E integration | Symbolic DFC matured with freeze frame; E2E status CRC/counter verified | UDS tester + Dem trace | **Status**: Approved |
| `ITP-HSM-006` | Integration | `REQ-HSM-ENV-003`, `REQ-HSM-SAFE-001` | Atomic NVM under power loss and FFI | Key/counter CRC-valid after write interruption; safety plane unaffected by HSM reset | Power-cut rig | **Status**: Approved |
| `UTP-HSM-001` | Unit | `MOD-HSM-001` | Handle and counter state contracts | Handle lifetime, algorithm allowlist, atomic counter commit and saturation match spec | C unit harness | **Status**: Approved |
| `UTP-HSM-002` | Unit | `MOD-HSM-002` | Code guards and constant-time checks | Constant-time MAC compare, bounded loops, zero dynamic allocation, TRNG gate | Static analysis + unit tests | **Status**: Approved |

---
