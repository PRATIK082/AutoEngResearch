# ECU-SY-OTA Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-ota.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-ota.md).

## 1. ECU Working Concept, Placement and Envelope

### 1.1 Working Concept

`ECU-SY-OTA` is the **vehicle-level campaign orchestrator and UCM Master** for software updates. It receives a signed campaign manifest and encrypted package chunks from the backend through the connectivity gateway, verifies authenticity and integrity through `ECU-SY-HSM`, evaluates vehicle preconditions via `ECU-SY-VHM` and zone/HPC status, stages the image into the inactive A/B slot through `ECU-SY-UCM` (AUTOSAR Adaptive Platform `ara::com` Update and Configuration Management functional cluster), and coordinates controlled reboot, boot confirmation, rollback and RXSWIN/evidence reporting via `ECU-SY-BOOT`, `ECU-SY-SAFE`, `ECU-SY-EDR`, `ECU-SY-DEM` and `ECU-SY-DCM`.

A critical standard-aligned boundary: **AUTOSAR AP `ara::com` UCM is not the initiator of an update, does not manage the backend download, does not expose diagnostic services, and does not enforce authentication, access control, confidentiality or DoS protection** ([AUTOSAR AP R24-11 UCM SWS](https://autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf), accessed 2026-12-26). Therefore `ECU-SY-OTA` implements the **UCM Client / Master role** around the `ara::com` UCM service; signature verification, anti-rollback, diagnostic gating and safety-plane inhibition are explicit orchestrator responsibilities, not assumed UCM features.

**Design invariant (freedom from interference, ISO 26262-9 Clause 7 / dependent failure analysis):** the update plane (`ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-SY-BOOT`, `ECU-SY-DCM`) has **no direct actuator output path**. The safety plane (`ECU-SY-SAFE`, `ECU-SY-EDR`, independent supply, clock and hard-wired gates) remains powered and authoritative throughout download, programming, reboot and rollback. A campaign may be deferred or aborted, but it can never inhibit a safe stop or minimal-risk manoeuvre.

### 1.2 Placement Gate Walkthrough G1-G5

| Gate | Decision question | Verdict for `ECU-SY-OTA` | Rationale and gate consequence |
|---|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms *(illustrative)*, or fail-safe actuator loop? | **Not primary** | `ECU-SY-OTA` is ASIL-B(D) / SEC; the ASIL-D hard-wired safe-state loop is owned by `ECU-SY-SAFE` on `SAFETY-ISLAND` |
| `G2` | Regional I/O, LIN/CAN FD local bus, high channel count, local power switching? | **Not primary** | No direct regional loads; programming transport to ZCU/edge targets is routed through `ECU-SY-DCM` and `ECU-NW-CGW` |
| `G3` | Cross-zone fusion, optimisation, cloud/PKI, OTA campaign? | **Yes — primary** | OTA campaign orchestration, backend TLS session and RXSWIN/type-approval compatibility are central HPC functions; allocates to `HPC-CENTRAL` |
| `G4` | Safety redundancy or OEM variant portability required? | **Yes — secondary (SHARED)** | Primary update logic on `HPC-CENTRAL`; independent supervision on `ECU-SY-SAFE` plus rollback authority in `ECU-SY-BOOT` on each A/B host; heartbeat and state mirroring required |
| `G5` | Legacy certified supplier black box retained? | **No** | No certified legacy algorithm is hosted here; A/B bootloader on each target may itself be G5-retained and is integrated through signed, secured interfaces |

**Committed gate path:** `G3 + G4`, matching the D8 domain derivation row for `ECU-SY-OTA`. Secondary `G1` and `G4` obligations are discharged by `ECU-SY-SAFE` and `ECU-SY-BOOT`, not by this ECU.

### 1.3 Host, SoC Class, Stack and Envelope

| Attribute | Derivation |
|---|---|
| Canonical ID / input | `ECU-SY-OTA`, `USER-57` ([master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md)) |
| Host | `HPC-CENTRAL`, virtualised HPC partition with dedicated HSM partition; paired with `SAFETY-ISLAND` supervisor via `G4` |
| SoC class | Dual high-performance HPC SoC + safety MCU + S32G3-class gateway MCU; `HPC partition + HSM` per canonical catalogue *(illustrative selection)* |
| OS / middleware | Adaptive AUTOSAR POSIX OS; `ara::com` (SOME/IP + SOME/IP-SD), State Management (SM), Execution Management (EM), StbM, Dem/DCM bridge, UCM functional cluster (R24-11) |
| Update transport | TLS 1.3 chunk stream from connectivity gateway; `TransferStart` / `TransferData` / `TransferExit` over `ara::com`; `blockCounter` starts at `0x01` and increments per block (sourced: AUTOSAR R24-11 UCM `[SWS_UCM_00145]`) |
| Diagnostics | DoIP ISO 13400-2 over Ethernet, UDS ISO 14229-1 (`0x10 0x02`, `0x29` Authentication, `0x28` CommunicationControl, `0x85 02/01`, `0x34/0x36/0x37`, `0x19`, `0x2E`) via `ECU-SY-DCM`; UDSonCAN ISO 14229-3 / UDSonLIN ISO 14229-7 via ZCU gateway |
| In-vehicle protection | SecOC freshness/MAC on CAN FD, MACsec or equivalent on Ethernet, deny-by-default firewall, gPTP timebase, HSM-backed PKCS#11-like sign/verify and monotonic counters |
| Power / thermal | Base partition share *(illustrative: 4-8 W of the 25-45 W HPC-CENTRAL envelope, peak 65 W)*; campaign incremental draw *(illustrative: 5-15 W across active HPC and ZCU targets, per D8 `REQ-SY-ENV-003`)*; 12 V state-of-charge floor *(assumption: 30 percent)*; junction limit *(illustrative: 105 degC)* with thermal throttling inhibit; sleep contribution *(assumption: less than 1.0 W for the HPC host)* |
| Environmental / EMC | UN R10 EMC; ISO 16750 / LV 124 load-dump, transient and temperature qualification; campaign ambient window *(illustrative: -20 to +65 degC)* |
| Storage | Dual independently verifiable A/B slots on every updated host with unlocked margin *(assumption: at least 2x active image size per A/B host, per D8 `REQ-SY-CFG-003`)*; atomic CRC-checked commit record and RXSWIN register |

### 1.4 Variant Applicability

| Variant | `ECU-SY-OTA` scope | RXSWIN / A&B policy | Trace |
|---|---|---|---|
| `VAR-CEV-001` | Included, full campaign orchestration | A/B slots and rollback mandatory; RXSWIN per affected UN Regulation type approval | D8 Section 8; 01 series R156 |
| `VAR-PSUV-001` | Included, full campaign scope | Full campaign scope with predictive-health precondition checks | D8 Section 8 |
| `VAR-CVAN-001` | Reduced fleet scope *(assumption)* | A/B slots and rollback still mandatory; reduced campaign cadence *(assumption)*; RXSWIN obligations per market | D8 Section 8 |

### 1.5 Plane Separation and Working Context

```mermaid
flowchart LR
  BACKEND["OEM backend signed manifest and encrypted chunks"] --> GW["Connectivity gateway over TLS 1.3"]
  GW --> OTA["ECU-SY-OTA UCM Master"]
  VHM["ECU-SY-VHM health precondition record"] --> OTA
  HSM["ECU-SY-HSM signature and counter verdict"] --> OTA
  PKI["ECU-SY-PKI X.509 revocation status"] --> OTA
  OTA --> UCM["ECU-SY-UCM ARA-UCM functional cluster"]
  UCM --> SLOT["Inactive A/B slot on HPC and ZCU targets"]
  OTA --> DCM["ECU-SY-DCM UDS and DoIP session gate"]
  DCM --> ZCU["ZCU and edge target programming agents"]
  OTA --> BOOT["ECU-SY-BOOT commit flag and rollback"]
  BOOT --> SAFE["ECU-SY-SAFE independent safety plane"]
  SAFE --> EDR["ECU-SY-EDR write-once evidence"]
  OTA --> DEM["ECU-SY-DEM DTC and DFC maturity"]
  OTA --> SOC["ECU-SY-SOC timestamped security event"]
  SAFE -- "Hard-wired safe-state gate only" --> ACT["Actuator safe state"]
  OTA -. "FFI barrier ISO 26262-9 Clause 7 no actuator path" .-> ACT
```

Diagram 1 traces `REQ-SY-SAFE-003`, `REQ-SY-SAFE-004`, `REQ-SY-IF-002` and the domain invariant.

---
