# ECU-NW-HCPM Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-hcpm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-hcpm.md).

## 5. ECU Context and Software Architecture

### 5.1 Boundary context and host mapping

| Physical host | `ECU-NW-HCPM` instantiation | Cooperating canonical IDs | Placement gate |
|---|---|---|---|
| `HPC-CENTRAL` | Type-1 host `PART`/`BUDG`/`FFI`/`DIA` plus companion lockstep safety MCU `ISL`; supervises orchestration, gateway, VHM and OTA guests | `ECU-SY-SAFE`, `ECU-NW-CGW`, `ECU-NW-FW`, `ECU-NW-TSYNC`, `ECU-SY-UCM`, `ECU-NW-DIAG` | G3 + G4 |
| `HPC-ADAS` | Same 5-SWC set with stricter GPU/NPU/DMA ceilings and fusion timebase checks | `ECU-SY-SAFE`, `ECU-NW-TSYNC`, `ECU-NW-BGW`, `ECU-AD-ODD` *(derived)* | G3 + G4 + G1 boundary |
| `HPC-COCKPIT` | Same 5-SWC set with ASIL-B warning-overlay VM and QM consumer VM split | `ECU-SY-SAFE`, `ECU-IF-IC`, `ECU-NW-FW` | G3 + G4 |
| `ZCU-FL/FR/RL/RR` | **No** `ECU-NW-HCPM` SWC; zone safety islands are safe-state sinks and heartbeat sources only | `ECU-ZC-REF`, `ECU-SY-SAFE`, G1 edge ECUs | G2 boundary |

**Trace:** [hpc-central.md](./hpc-central.md), [hpc-adas.md](./hpc-adas.md), [hpc-cockpit.md](./hpc-cockpit.md), [07-zonal-gateways-and-hpc.md](../domains/07-zonal-gateways-and-hpc.md) §12.

### 5.2 Software component inventory

| SWC ID | AUTOSAR CP/AP partition | Responsibility | Interface / service contract | ASIL / SEC *(illustrative)* |
|---|---|---|---|---|
| `SWC-NW-HCPM-PART` | AP platform / hypervisor host; CP on safety island for boot handshake | Static partition manifest verification, core pinning, memory and IOMMU/S2TT setup, measured launch digest | `PartitionManifest_Read`, `LaunchDigest_Send`, `GuestStart_Control`; HSM verified boot | `ASIL-D(D)` / SEC P0 |
| `SWC-NW-HCPM-BUDG` | AP platform health and hypervisor host governor | CPU, GPU/NPU, DMA, bandwidth and cache way budget enforcement; throttle or quarantine QM guest | `BudgetPolicy_Set`, `BudgetViolation_Event`, `GuestThrottle_Control`; `ara::phm` | `ASIL-B(D)` / SEC P0 |
| `SWC-NW-HCPM-ISL` | AUTOSAR CP on lockstep safety MCU / in-SoC island | Heartbeat and deadline supervision, dual-inverted safe-state arbitration, independent reset and clock gating | `IslandMode_Send`, `SafeState_Request`, `HostReset_Control`; point-to-point E2E channel | `ASIL-D(D)` / SEC P0 |
| `SWC-NW-HCPM-FFI` | AP `ara::log` and platform evidence service | Signed interference and dependent-failure ledger, WCET and cache-contention telemetry, DFA export | `FfiJournal_Append`, `FfiEvidenceReady_Event`, `DfaExport_Read`; StbM timestamp | `ASIL-B` / SEC P1 |
| `SWC-NW-HCPM-DIA` | AP `ara::diag` / CP `Dcm`+`Dem` bridge on island | UDS `0x29`/`0x27` write gate, DID/RID services, RXSWIN and A/B activation interlocks | `UdsService_Dispatch`, `DemEvent_Report`, `Rxswin_Read`; DoIP via `ECU-NW-DIAG` | `ASIL-B` / SEC P0 |

---
