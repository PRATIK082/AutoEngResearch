# ECU-AD-DSSAD ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-dssad.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-dssad.md).

# ECU-AD-DSSAD — Data Storage System for Automated Driving (DSSAD) vECU: Per-ECU V-Model Deep Dossier

**Level:** `DOM` / `SYS.1` / `HAZ` / `SYS.2` / `HWE` / `SWE.1` / `SWE.2` / `SWE.3` / `SWE.4`  
**Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Canonical ID:** `ECU-AD-DSSAD` (Data Storage System for Automated Driving (DSSAD) vECU; Wave B discovery rank 6, P0, status `Production`, domain D3 — ADAS & Autonomous Driving; provisional until integrated into the canonical catalogue)  
**Input provenance:** `DERIVED` from [Wave B missing-ECU discovery](../audits/missing-ecu-discovery.md) §2 rank 6 and §3 boundary rationale; `WEB-B01` UN R157 Rev.1 clause 8 DSSAD primary anchor; `WEB-B02` AUTOSAR CP R24-11 Dcm (`0x27` / `0x29`); `WEB-B03` ISO 14229-1:2026 / ISO 13400-2:2025; `WEB-B04` ISO 26262-9:2018, ISO 21448:2022, ISO/SAE 21434:2021, UN R155 [2025/5] and UN R156 01 series corpus anchors.  
**Protocol:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d handbook](../README.md)  
**Baseline:** [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md) · [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) · [Wave B discovery audit](../audits/missing-ecu-discovery.md) · Sibling boundaries: [ECU-SY-EDR](./ecu-sy-edr.md), [ECU-AD-ADS](./ecu-ad-ads.md), [ECU-AD-CTRL](./ecu-ad-ctrl.md), [HPC-ADAS](./hpc-adas.md).

Toolchain scaffolding uses GitHub Spec Kit and the local `spec-kit-v-model` v0.7.2 extension; both are local-only and cited here as plain code, never as links. All ASIL, FTTI, cycle, latency, storage, retention, power, memory and DTC numbers are *(illustrative)* or *(assumption)* pending OEM HARA, TARA, SOTIF, type-approval DSSAD data-element dictionary and timing validation, except facts explicitly attributed to a standard or regulation with a URL in [References](#references). Only `flowchart`, `sequenceDiagram` and `stateDiagram-v2` Mermaid blocks with quoted ASCII labels are used; no line breaks inside labels.

---

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-AD-DSSAD` is the **regulator-mandated ADS occurrence recorder** implementing UN R157 Rev.1 clause 8 (Data Storage System for Automated Driving). It captures a defined set of automated-driving occurrences and their associated data elements, time-stamps them against the vehicle timebase, appends them to an **append-only cryptographically sealed occurrence log**, and exposes the sealed bundle through an **authenticated read-only retrieval path** for type-approval, accident investigation and technical-service inspection. It is a *regulatory evidence function*, not a dynamic-control function: it has **no actuator output path**, never writes to safety-supervisor state, and its degradation is reported as a diagnostic/availability flag rather than a motion request.

**Boundary against `ECU-SY-EDR` (mandatory separation, discovery audit §3):** `ECU-SY-EDR` is a **crash/event data recorder** (49 CFR 563 / UN R160) that buffers pre-crash dynamics and latches write-once records on a crash or restraint-deployment trigger. `ECU-AD-DSSAD` is an **ADS-specific regulatory recorder** under UN R157 Rev.1 clause 8, triggered by ADS mode and takeover/MRM/failure occurrences, with its own data-element dictionary, access-control model and sealing chain; finite DSSAD storage is overwritten first-in-first-out once full (UN R157 Rev.1 §8.4.2, as recorded in the repository evidence corpus), whereas crash EDR deployment-event memory is locked against overwriting. Conflating the two leaves ALKS type approval without clause-8 evidence and crash forensics without 49 CFR 563 / UN R160 evidence.

Working principle in one occurrence cycle: (1) subscribe to ADS mode, transition-demand, driver-availability, MRM, emergency-manoeuvre, ODD-exit and severe-failure events from `ECU-AD-ADS`, `ECU-AD-DC`, `ECU-AD-CTRL` and `ECU-AD-CA` via E2E-protected service/signal interfaces; (2) attach StbM / IEEE 802.1AS gPTP time from `ECU-NW-TSYNC` and a monotonic DSSAD sequence number; (3) collect the associated snapshot data elements (event type, absolute time, vehicle speed, longitudinal/lateral acceleration, yaw rate, steering/brake/accelerator status, ADS active state, HMI and driver-availability state, failure and degradation bits) *(assumption: final element list and encoding per OEM type-approval DSSAD specification)*; (4) append the record to tamper-evident non-volatile storage with an HSM-backed seal chain over `(previous_seal_digest || sequence || record_payload)`; (5) on storage saturation apply FIFO overwrite (UN R157 Rev.1 §8.4.2) while preserving seal-chain continuity, and gate any retrieval behind `0x29` Authentication (preferred) or hardened `0x27` SecurityAccess fallback.

### 1.1 Placement Gate Decision (G1–G5)

| Gate | Rule from baseline | Decision for `ECU-AD-DSSAD` | Rationale |
|---|---|---|---|
| **G1** | Emergency deceleration / steering supervision on independent lockstep safety MCU with separate power, clock and CAN FD | **Not hosted here** — supervision remains in `ECU-AD-CTRL` / `ECU-AD-CA` on `SAFETY-ISLAND` | `ECU-AD-DSSAD` records the evidence of transition demand and MRM; it must never command or inhibit a brake or steering request |
| **G2** | Terminate analogue / RF / short-reach sensors in the nearest zone controller | **Not applicable** | No sensor front-end; event ingress is digital via secured backbone/CAN FD gateway |
| **G3** | Centralise cross-zone fusion and compute-bound perception/planning on `HPC-ADAS` | **Event producers stay on `HPC-ADAS`** (`ECU-AD-ADS`, `ECU-AD-DC`); DSSAD logical vECU consumes their signed occurrence notifications | Keeps ADS decision ownership with the fail-operational/fail-silent compute domain while preserving an independent evidence chain |
| **G4** | Split L3/L4 fail-operational functions across HPC and independent safety-island supervisor | **Primary placement: `SAFETY-ISLAND` ASIL-D / SEC sealed-NVM partition** with independent supply, clock and HSM | Prevents an `HPC-ADAS` software or power fault from erasing or rewriting the regulatory record; shared island NVM with `ECU-SY-EDR` / `ECU-SY-SAFE` is an explicit dependent-failure domain for ISO 26262-9 DFA |
| **G5** | Keep supplier-certified front-end algorithms in their own partition behind a secured gateway | **Interface boundary at authenticated UDS DID and E2E-protected occurrence service** | `ECU-SY-EDR` retains its own 49 CFR 563 / UN R160 write-once store and read-only DID; DSSAD exposes only clause-8 sealed bundles |

**Committed gate path:** `G4` primary + `G5` secured retrieval boundary, with `G1` explicitly excluded.

### 1.2 Host, SoC Class, Stack and Envelope

| Attribute | Derivation | Status |
|---|---|---|
| **Host** | `SAFETY-ISLAND` independent safety MCU with tamper-evident NVM and HSM; logical vECU partitioned away from `ECU-SY-EDR` and `ECU-SY-SAFE` storage regions | Baseline G4 + *(assumption)* |
| **SoC class** | ASIL-D lockstep safety MCU class with HSM, monotonic counter and authenticated write-once / append-only flash or FRAM region *(illustrative selection; no specific part number mandated)* | *(illustrative)* |
| **Stack** | AUTOSAR CP R24-11 (`Dcm`, `Dem`, `NvM`, `StbM`, `E2EXf`, `SecOC`, `CSM`, `Fls`) on `SAFETY-ISLAND`; AUTOSAR AP R26-11 `ara::com` DDS/SOME/IP occurrence publishing on `HPC-ADAS`; UDS ISO 14229-1:2026 over DoIP ISO 13400-2:2025 via `ECU-SY-DCM`; IEEE 802.1AS gPTP and MACsec on backbone | Baseline + standard mapping |
| **Power / thermal** | `SAFETY-ISLAND` independent supply with hold-up *(assumption: >= 500 ms post-power-loss ride-through)* sized to complete an in-flight seal commit; partition share *(illustrative: 1–3 W cruise)*; operating ambient *(illustrative: -40 to +85 degC)*; ISO 16750 load-dump and UN R10 EMC qualification | *(illustrative)* / *(assumption)* |
| **Memory / storage** | Append-only sealed log region *(assumption: >= 1000 ADS occurrences or a type-approval-defined retention window)* with FIFO overwrite when full per UN R157 Rev.1 §8.4.2; static record buffer *(assumption: <= 4 KiB per occurrence)*; monotonic seal counter and digest chain protected against rollback | *(assumption)* |
| **Safety target** | ASIL-D *(illustrative)* for recording integrity and loss-of-recording detection, with DFA over the shared `SAFETY-ISLAND` supply/clock/NVM; ISO 26262-9:2018 Clause 5 decomposition tuple pending OEM HARA | *(illustrative)* |
| **Security target** | CAL 3 *(assumption)*; UN R155 [2025/5] Annex 5 threats 21.1 (unauthorised deletion/manipulation of system event logs), 20.5 (unauthorised changes to system diagnostic data) and 18.3 (diagnostic access via OBD dongle); ISO/SAE 21434:2021 TARA pending | *(assumption)* |
| **Variant applicability** | `VAR-CEV-001`: ALKS L3 motorway occurrence set and single DSSAD instance *(assumption)* · `VAR-PSUV-001`: extended driver-availability and dual-channel disagreement data elements *(assumption)* · `VAR-CVAN-001`: market-specific occurrence list and retention policy *(assumption)*; unknown or tampered signed variant manifest fail-closes occurrence sealing | *(assumption)* |

Diagram D1 — Block architecture (traces `SYS2-DSSAD-001`, `HWE-DSSAD-001`, `REQ-DSSAD-IF-001`, `REQ-DSSAD-SAF-001`):

```mermaid
flowchart LR
  ADS["ECU-AD-ADS HPC-ADAS occurrence producer"] -->|"ADS mode and ODD events E2E Profile 5"| CAP["SWC-DSSAD-CAPT occurrence capture"]
  DC["ECU-AD-DC coordination"] -->|"Transition demand and ADS interlock"| CAP
  CTL["ECU-AD-CTRL SAFETY-ISLAND supervisor"] -->|"MRM and severe failure events"| CAP
  CA["ECU-AD-CA independent evaluator"] -->|"Degradation and disagreement events"| CAP
  TSYNC["ECU-NW-TSYNC gPTP and StbM"] -->|"802.1AS domain time and sync status"| CAP
  CAP -->|"Timestamped occurrence snapshot"| SEAL["SWC-DSSAD-SEAL append-only seal chain"]
  HSM["HSM monotonic counter and MAC key"] -->|"Seal digest and anti-rollback"| SEAL
  SEAL --> NVM["Tamper-evident DSSAD NVM with FIFO overwrite"]
  NVM --> RETR["SWC-DSSAD-RETR authenticated read-only retrieval"]
  DCM["ECU-SY-DCM UDS over DoIP"] -->|"0x29 Authentication or 0x27 SecurityAccess"| RETR
  RETR -->|"Sealed occurrence bundle and digest"| TST["Type-approval or forensic tester"]
  SEAL -->|"Recording health and seal status no actuator path"| DEM["ECU-SY-DEM and ECU-AD-DC"]
  EDR["ECU-SY-EDR separate write-once crash store"] -. "FFI barrier ISO 26262-9 Clause 7" .-> SEAL
```

Diagram D2 — Placement-gate and fail-closed decision (traces `G1`–`G5`, `REQ-DSSAD-SAF-002`, `REQ-DSSAD-SEC-002`):

```mermaid
flowchart TD
  A["ADS occurrence notification ingress"] --> B{"G1 actuator control request?"}
  B -->|"yes"| B1["Reject control path and route to ECU-AD-CTRL"]
  B -->|"no"| C{"G4 independent regulator evidence store required?"}
  C -->|"yes"| C1["Host DSSAD on SAFETY-ISLAND sealed NVM"]
  C -->|"no"| D["Return to HPC-ADAS logging partition"]
  C1 --> E{"G5 separate EDR write-once store?"}
  E -->|"yes"| E1["Keep ECU-SY-EDR crash record independent"]
  E -->|"no"| F["Share crash store and log DFA violation"]
  E1 --> G{"Secure boot variant manifest and HSM key OK?"}
  F --> G
  G -->|"no"| Z["Fail-closed sealing and set U1D41 DTC"]
  G -->|"yes"| H{"Timebase E2E and record schema valid?"}
  H -->|"no"| Y["Buffer in bounded volatile queue and flag DEGRADED_RECORDING"]
  H -->|"yes"| I{"Seal commit within power hold-up window?"}
  I -->|"no"| Y
  I -->|"yes"| J["Append sealed occurrence and advance monotonic seal chain"]
```

---

## 2. Use Cases (`UC-DSSAD-*`)

Six concrete use cases derived from the D3 catalogue (`UC-AD-010`, `UC-AD-012`, `UC-AD-006`) and the Wave B §3 boundary rationale; extension IDs are local traces and do not renumber canonical IDs.

| Use-case ID | Use case | Trace to D3 | Preconditions | Successful outcome | Failure / safe-state path |
|---|---|---|---|---|---|
| `UC-DSSAD-001` | Record ALKS/ADS activation and deactivation occurrences with timestamp, vehicle state and ADS mode | `UC-AD-010` | `VAR-PSUV-001` ALKS ODD active, gPTP lock, signed DSSAD manifest *(assumption)* | Sealed activation/deactivation pair with monotonic sequence and HSM digest | Timebase invalid or HSM seal fail -> fail-closed sealing, `DEGRADED_RECORDING` flag, DTC, no ADS control effect |
| `UC-DSSAD-002` | Record transition demand, driver availability loss and unresponsive-driver MRM chain | `UC-AD-010` | Transition demand issued per UN R157 Rev.1 5.4; driver availability recognition active | Occurrence chain covers demand start, escalation latest 4 s, MRM earliest 10 s after demand start, deceleration aim <=4.0 m/s^2, hazard lamps, standstill and restart lock *(sourced: UN R157 Rev.1 §§5.4–5.5)* | Occurrence gap detected by sequence monitor -> seal-chain integrity DTC and `ECU-AD-DC` availability flag |
| `UC-DSSAD-003` | Record severe-failure MRM, emergency manoeuvre and correlate with `ECU-SY-EDR` crash snapshot | `UC-AD-010` | Severe HPC or brake fault triggers immediate MRM per UN R157 Rev.1 5.4.4.1.1 *(sourced)* | Time-aligned DSSAD severe-failure occurrence plus separate read-only `ECU-SY-EDR` crash event reference | DSSAD NVM or supply fault -> independent EDR crash path unaffected, DSSAD reports `DEGRADED_RECORDING` |
| `UC-DSSAD-004` | Type-approval and forensic retrieval of sealed occurrence bundle with chain-of-custody digest | `UC-AD-012` | Vehicle at standstill, authorised tester with `0x29` Authentication or hardened `0x27` fallback | Read-only sealed bundle with sequence numbers, seal digests and RXSWIN mapping *(assumption)* | Missing or failed authentication -> NRC `0x33`/`0x34`, security event logged to `ECU-SY-DEM`, log unchanged |
| `UC-DSSAD-005` | Storage saturation and FIFO overwrite while maintaining seal-chain continuity | `UC-AD-012` | Sealed log region full *(assumption)* | Oldest occurrence overwritten per UN R157 Rev.1 §8.4.2 *(sourced in corpus)*; digest chain remains verifiable | Seal-chain discontinuity or counter rollback -> halt output, report `U1D22` DTC, preserve last valid sealed prefix |
| `UC-DSSAD-006` | Secure boot, signed variant manifest, RXSWIN update and power-loss seal recovery | `UC-AD-012` | Golden A/B slot, HSM provisioning, UN R156 01 series SUMS process | Signed RXSWIN and DSSAD software/config activation with rollback on hash mismatch; in-flight seal completed or rolled back atomically | Tampered manifest or interrupted seal commit -> golden slot / previous sealed prefix, `U1D41` DTC, fail-closed recording |

Diagram D3 — Use-case to SWC allocation (traces all `UC-DSSAD-*` and `REQ-DSSAD-FUN-001..004`):

```mermaid
flowchart LR
  U1["UC-DSSAD-001 ADS activation and deactivation"] --> S1["SWC-DSSAD-CAPT"]
  U2["UC-DSSAD-002 transition demand and MRM chain"] --> S1
  U3["UC-DSSAD-003 severe failure and EDR correlation"] --> S1
  U4["UC-DSSAD-004 authenticated forensic retrieval"] --> S3["SWC-DSSAD-RETR"]
  U5["UC-DSSAD-005 FIFO overwrite and seal continuity"] --> S2["SWC-DSSAD-SEAL"]
  U6["UC-DSSAD-006 secure boot RXSWIN and recovery"] --> S3
  S1 --> S2
  S2 --> S3
  S3 --> O1["Type-approval tester and ECU-SY-DEM"]
```

---

## 3. Requirements (All 8 Mandatory Types)

IDs follow `REQ-DSSAD-<TYPE>-NNN` and trace back to Wave B `ECU-AD-DSSAD` and D3 domain requirements. Every numeric threshold below is *(illustrative)* or *(assumption)* unless explicitly attributed to a cited standard.

### 3.1 Functional Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-DSSAD-FUN-001` | `ECU-AD-DSSAD` shall capture the UN R157 Rev.1 clause 8 specified ADS occurrences (activation/deactivation, transition demand, driver availability/takeover, MRM start/end, emergency manoeuvre, severe failure and defined degradation occurrences) with their associated data elements from `ECU-AD-ADS`, `ECU-AD-DC`, `ECU-AD-CTRL` and `ECU-AD-CA`. | ASIL-D *(illustrative)* / P1 | `UTP-DSSAD-001`, `ITP-DSSAD-003` | `ECU-AD-DSSAD`, `REQ-AD-FUN-009`; `UC-DSSAD-001`, `UC-DSSAD-002` |
| `REQ-DSSAD-FUN-002` | `ECU-AD-DSSAD` shall attach the StbM / IEEE 802.1AS gPTP time, a strictly monotonic occurrence sequence number, variant identifier and RXSWIN reference *(assumption)* to each occurrence record before sealing. | ASIL-D *(illustrative)* / P1 | `ITP-DSSAD-004` | `ECU-AD-DSSAD`, `REQ-AD-IF-005`; `UC-DSSAD-001`, `UC-DSSAD-006` |
| `REQ-DSSAD-FUN-003` | `ECU-AD-DSSAD` shall append each occurrence to tamper-evident NVM as an immutable sealed record with an HSM-backed seal digest chained over the previous digest, sequence number and payload, and shall overwrite the oldest record first when storage is full (UN R157 Rev.1 §8.4.2, corpus-anchored). | ASIL-D *(illustrative)* / P1 | `STP-DSSAD-004`, `UTP-DSSAD-002` | `ECU-AD-DSSAD`, `REQ-AD-SAF-007`; `UC-DSSAD-005` |
| `REQ-DSSAD-FUN-004` | `ECU-AD-DSSAD` shall expose sealed occurrence bundles, seal-chain digests and recording-health status through an **authenticated read-only** UDS retrieval path, and shall reject any write, clear or delete request targeting the DSSAD log region. | CAL 3 *(assumption)* / P1 | `ITP-DSSAD-008`, `ITP-DSSAD-009` | `ECU-AD-DSSAD`, `REQ-AD-DIA-004`; `UC-DSSAD-004` |

### 3.2 Performance and Timing Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-DSSAD-PRF-001` | Occurrence detection to sealed NVM commit shall complete within 20 ms *(illustrative)*, with a capture-to-timestamp latency <=10 ms *(assumption)*; a seal-commit deadline miss exceeding 50 ms *(illustrative)* shall set `DEGRADED_RECORDING` and report a DTC. | ASIL-D *(illustrative)* / P1 | `STP-DSSAD-005` (HIL timestamp and power-cut trace) | `ECU-AD-DSSAD`, `REQ-AD-PRF-001`; `UC-DSSAD-002`, `UC-DSSAD-006` |
| `REQ-DSSAD-PRF-002` | DSSAD occurrence timestamps shall align to the StbM / 802.1AS domain time within +/-2.5 ms *(assumption)*; loss of timebase shall permit volatile bounded buffering for 500 ms *(assumption)* before fail-closed sealing and `U1D13` DTC. | ASIL-D *(illustrative)* / P1 | `ITP-DSSAD-005` | `ECU-AD-DSSAD`, `REQ-AD-PRF-003`; `UC-DSSAD-001`, `UC-DSSAD-003` |
| `REQ-DSSAD-PRF-003` | Sealed retrieval of the configured occurrence bundle over DoIP shall complete within 5000 ms `P2*` *(standard timing assumption aligned to UDS `P2*` baseline)* with chunked transfer and digest verification; an incomplete or digest-mismatched bundle shall be reported as `U1D23` and never presented as type-approval evidence. | QM–ASIL-D / P2 | `ITP-DSSAD-010` | `ECU-AD-DSSAD`, `REQ-AD-DIA-001`; `UC-DSSAD-004` |
| `REQ-DSSAD-PRF-004` | At FIFO saturation the oldest-record overwrite plus seal-chain update shall complete within 20 ms *(illustrative)* without losing chain continuity; NVM write-cycle consumption shall remain within the qualified endurance budget *(assumption: <= 20 % of rated cycles over vehicle life)*. | ASIL-D *(illustrative)* / P1 | `STP-DSSAD-006`, `ITP-DSSAD-011` | `ECU-AD-DSSAD`; `UC-DSSAD-005` |

### 3.3 Safety Requirements (ISO 26262 / ISO 21448 SOTIF)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-DSSAD-SAF-001` | `ECU-AD-DSSAD` implements the allocation of Safety Goal `SG-AD-009` (no loss, corruption or fabrication of ADS occurrence evidence needed for MRM and post-event investigation): ASIL-D *(illustrative)* recording-integrity requirement, decomposed with the `SAFETY-ISLAND` supervision channel per ISO 26262-9:2018 Clause 5 *(illustrative decomposition tuple pending OEM HARA)*. | ASIL-D *(illustrative)* / P1 | `ATP-DSSAD-001`, `HAZ-DSSAD-001`, `STP-DSSAD-007` | `ECU-AD-DSSAD`, `REQ-AD-SAF-007`; `UC-DSSAD-001`, `UC-DSSAD-002` |
| `REQ-DSSAD-SAF-002` | Technical Safety Requirement `TSR-DSSAD-001`: detection of seal-chain break, monotonic counter rollback, NVM write failure, timebase loss and power-hold-up exhaustion shall within the FTTI budget of 100–150 ms *(illustrative)* drive the fail-closed recording safe state (stop sealing new records, preserve last valid sealed prefix, `DEGRADED_RECORDING` flag, DTC) with no actuator path. | ASIL-D *(illustrative)* / P1 | `STP-DSSAD-008`, `ITP-DSSAD-012` | `ECU-AD-DSSAD`, `REQ-AD-SAF-005`; `UC-DSSAD-005`, `UC-DSSAD-006` |
| `REQ-DSSAD-SAF-003` | Freedom from interference shall be demonstrated between `ECU-AD-DSSAD`, `ECU-SY-EDR`, `ECU-SY-SAFE` and QM diagnostic/update partitions via ISO 26262-9:2018 Clause 7 spatial/temporal isolation, separate NVM regions, independent seal keys and resource budgets; shared `SAFETY-ISLAND` supply, clock and storage shall be analysed in DFA. | ASIL-D *(illustrative)* / P1 | `STP-DSSAD-009`, `ITP-DSSAD-013` | `ECU-AD-DSSAD`, `ECU-SY-EDR`; `UC-DSSAD-003` |
| `REQ-DSSAD-SAF-004` | ISO 21448:2022 SOTIF evidence completeness shall be supported by recording ADS ODD-exit, sensor-degradation and trigger-condition occurrences even when no E/E fault is present; occurrence records shall not by themselves allocate legal fallback responsibility. | ASIL-B *(assumption)* / P2 | `ATP-DSSAD-004` (scenario catalogue) | `ECU-AD-DSSAD`, `REQ-AD-SAF-006`; `UC-DSSAD-002` |

### 3.4 Security Requirements (ISO/SAE 21434 / UN R155)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-DSSAD-SEC-001` | The DSSAD log region shall resist unauthorised deletion, manipulation and rollback per UN R155 [2025/5] Annex 5 threats 21.1, 20.5 and 18.3 by append-only sealing, HSM-backed monotonic counter and MAC chain, and by rejecting UDS `0x14` / `0x2E` / `0x2F` / `0x31` commands targeting DSSAD records (NRC `0x33` or `0x34`). | CAL 3 *(assumption)* / P1 | `ITP-DSSAD-014`, `STP-DSSAD-010` | `ECU-AD-DSSAD`, `REQ-AD-SEC-001`; `UC-DSSAD-004` |
| `REQ-DSSAD-SEC-002` | Secure boot with signed image and signed DSSAD data-element/variant manifest shall gate recording activation; a signature failure shall retain the golden A/B slot, fail-close sealing and log a security event to `ECU-SY-DEM`. | CAL 3 *(assumption)* / P1 | `ITP-DSSAD-015` | `ECU-AD-DSSAD`, `REQ-AD-SEC-002`; `UC-DSSAD-006` |
| `REQ-DSSAD-SEC-003` | DSSAD retrieval and any maintenance authentication shall prefer UDS `0x29` Authentication (certificate / challenge-response with role verification per ISO 14229-1:2026 and AUTOSAR CP R24-11 Dcm §7.4.2.10) and may use hardened `0x27` SecurityAccess (seed/key per Dcm §7.4.2.8) only as a legacy workshop fallback; `0x27` and `0x29` are distinct services and shall not be conflated. | CAL 3 *(assumption)* / P1 | `ITP-DSSAD-016` | `ECU-AD-DSSAD`, `REQ-AD-DIA-003`; `UC-DSSAD-004` |
| `REQ-DSSAD-SEC-004` | Any DSSAD software or configuration update shall comply with UN R156 01 series (in force 2026-06-04), including a dedicated RXSWIN per UN Regulation type approval, protection of RXSWIN against unauthorised manipulation, and readability via the declared OBD/DoIP UDS DID before and after the update. | CAL 2 *(assumption)* / P2 | `STP-DSSAD-011`, `ITP-DSSAD-017` | `ECU-AD-DSSAD`, `REQ-AD-SEC-003`; `UC-DSSAD-006` |

### 3.5 Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-DSSAD-DIA-001` | `ECU-AD-DSSAD` shall be reachable via `ECU-SY-DCM` for UDS ISO 14229-1:2026 services `0x10`, `0x19`, `0x22`, `0x27`, `0x29`, `0x3E` and `0x85` over DoIP ISO 13400-2:2025, with `0x2E` / `0x2F` / `0x31` / `0x34`–`0x37` restricted to signed boot/OTA maintenance and never able to modify sealed records. | QM–ASIL-D / P1 | `ITP-DSSAD-018` | `ECU-AD-DSSAD`, `REQ-AD-DIA-001`; `UC-DSSAD-004` |
| `REQ-DSSAD-DIA-002` | Seal-chain break, NVM write/endurance fault, timebase loss, FIFO saturation anomaly, authentication failure, power-hold-up exhaustion and manifest mismatch shall set source-specific DTCs in the `U1D11`–`U1D45` *(assumption; `U1D` prefix reserved for this dossier)* range, with freeze-frame snapshot of sequence counter and seal digest *(assumption)*. | ASIL-D / CAL 3 *(assumption)* / P1 | `STP-DSSAD-012`, `ITP-DSSAD-019` | `ECU-AD-DSSAD`, `REQ-AD-DIA-002`; `UC-DSSAD-005`, `UC-DSSAD-006` |
| `REQ-DSSAD-DIA-003` | Sealed occurrence DID reads shall require an active authenticated session established by `0x29` Authentication or hardened `0x27` SecurityAccess; negative responses shall use NRC `0x33` (security access denied) or `0x34` (authentication required) and emit a timestamped security event. | CAL 3 *(assumption)* / P1 | `ITP-DSSAD-020` | `ECU-AD-DSSAD`, `REQ-AD-SEC-003`; `UC-DSSAD-004` |
| `REQ-DSSAD-DIA-004` | `ECU-AD-DSSAD` shall expose DIDs for sealed occurrence bundle chunks, head/tail sequence numbers, current and previous seal digests, FIFO overwrite count, timebase sync status, active variant manifest hash and per-approval RXSWIN mapping *(assumption)* for type-approval inspection. | QM–ASIL-D / P2 | `STP-DSSAD-013`, `ITP-DSSAD-021` | `ECU-AD-DSSAD`, `REQ-AD-DIA-004`; `UC-DSSAD-004` |

### 3.6 Configuration and Variant Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-DSSAD-CFG-001` | `VAR-CEV-001` *(assumption: base electric vehicle)* shall instantiate the UN R157 Rev.1 clause 8 ALKS occurrence set with a single sealed DSSAD NVM instance and the declared motorway ODD data-element profile *(assumption)*. | ASIL-D *(illustrative)* / P1 | `ATP-DSSAD-005` | `ECU-AD-DSSAD`, `REQ-AD-CFG-001`; `UC-DSSAD-001` |
| `REQ-DSSAD-CFG-002` | `VAR-PSUV-001` *(assumption: premium SUV)* shall enable extended driver-availability, dual-channel disagreement and sensor-degradation data elements *(assumption)* for L3 ALKS and SOTIF occurrence evidence. | ASIL-D *(illustrative)* / P1 | `ATP-DSSAD-006` | `ECU-AD-DSSAD`, `REQ-AD-CFG-002`; `UC-DSSAD-002` |
| `REQ-DSSAD-CFG-003` | `VAR-CVAN-001` *(assumption: commercial van)* shall select market-specific occurrence codes and retention policy *(assumption)*; an unknown, downgraded or tampered signed variant manifest shall fail-close DSSAD sealing and raise `U1D41`. | ASIL-D *(illustrative)* / P1 | `ATP-DSSAD-007`, `ITP-DSSAD-022` | `ECU-AD-DSSAD`, `REQ-AD-CFG-003`, `REQ-AD-CFG-004`; `UC-DSSAD-006` |

### 3.7 Interface Requirements (Signals, Services, Units, Byte Order, E2E)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-DSSAD-IF-001` | Occurrence ingress from `ECU-AD-ADS`, `ECU-AD-DC` and `ECU-AD-CTRL` shall use AUTOSAR AP `ara::com` SOME/IP or DDS services on `HPC-ADAS`, bridged to the `SAFETY-ISLAND` CP RTE over a secured E2E-protected CAN FD or 100BASE-T1 link; the DSSAD data-element schema and capability vector shall be fixed at design time per signed manifest. | ASIL-D *(illustrative)* / P1 | `ITP-DSSAD-023` (schema and capability conformance) | `ECU-AD-DSSAD`, `REQ-AD-IF-001`; `UC-DSSAD-001` |
| `REQ-DSSAD-IF-002` | Consumers shall process occurrence notifications according to the embedded domain timestamp, not arrival time; SI units (m, m/s, m/s^2, rad/s, s) shall apply, with explicit little-endian payload encoding on automotive Ethernet and network byte order in SOME/IP headers; sealed retrieval DID chunks shall carry sequence number, length and digest. | ASIL-D *(illustrative)* / P1 | `ITP-DSSAD-024` | `ECU-AD-DSSAD`, `REQ-AD-IF-002`; `UC-DSSAD-004` |
| `REQ-DSSAD-IF-003` | Safety-related periodic health signals and event notifications shall use AUTOSAR E2E Profile 5 with an 8-bit explicit counter, 16-bit CRC (polynomial 0x1021) and a system-unique 16-bit implicit Data ID; CAN FD segments shall additionally apply SecOC MAC where configured; E2E provides detection only, so `SWC-DSSAD-CAPT` shall implement quarantine and debounce reaction. | ASIL-D *(illustrative)* / P1 | `ITP-DSSAD-025` (E2E and SecOC fault injection) | `ECU-AD-DSSAD`, `REQ-AD-IF-003`; `UC-DSSAD-002` |
| `REQ-DSSAD-IF-004` | IEEE 802.1AS gPTP / AUTOSAR `StbM` shall provide the single domain timebase with 802.1Qbv scheduled gates, 802.1CB frame replication/elimination and MACsec on the backbone; diagnosis and sealed retrieval shall traverse `ECU-SY-DCM` via DoIP ISO 13400-2:2025. | ASIL-D *(illustrative)* / P1 | `STP-DSSAD-014`, `ITP-DSSAD-026` | `ECU-AD-DSSAD`, `REQ-AD-IF-004`, `REQ-AD-IF-005`; `UC-DSSAD-004` |

### 3.8 Environmental, EMC, Thermal and Power Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-DSSAD-ENV-001` | `SAFETY-ISLAND` hosting hardware and sealed NVM shall meet UN R10 electromagnetic compatibility and ISO 16750 mechanical, temperature, humidity and chemical loading for its mounting location. | QM–ASIL-D / P1 | `STP-DSSAD-015` (environmental qualification) | `ECU-AD-DSSAD`; `UC-DSSAD-006` |
| `REQ-DSSAD-ENV-002` | During crank dip or sudden power loss, non-safety loads shall be load-shed while the `SAFETY-ISLAND` branch retains hold-up storage *(assumption: >= 500 ms)* sufficient to finish any in-flight seal commit or roll back to the last valid sealed prefix. | ASIL-D *(illustrative)* / P1 | `STP-DSSAD-016` (crank-dip and power-cut test) | `ECU-AD-DSSAD`, `REQ-AD-ENV-002`; `UC-DSSAD-006` |
| `REQ-DSSAD-ENV-003` | Under thermal derate, QM diagnostic and logging tasks shall be shed first; the ASIL-D occurrence capture, timebase monitor and HSM seal commit shall never be throttled below their static resource group *(assumption)*. | ASIL-D *(illustrative)* / P1 | `STP-DSSAD-017` (thermal chamber + DVFS stress) | `ECU-AD-DSSAD`, `REQ-AD-ENV-003`; `UC-DSSAD-005` |

**Requirement coverage:** 8 mandatory types, 30 rows (4 + 4 + 4 + 4 + 4 + 3 + 4 + 3), exceeding the >=16-row floor.

---

## 4. V-Model Chain and Paired ATP / STP / ITP / UTP

Development levels align with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1 mapping; repository convention `SWE.3 = module/detailed design`, `SWE.4 = code-level design`). Every development artefact carries `**Status**: Approved` before its paired test plan may verify it, and every `**Implements**:` directive names at least one requirement ID from the immediately preceding development level.

- `DOM-DSSAD-001` Domain intent — **Status**: Approved · `ATP-DSSAD-001` **Implements**: `REQ-DSSAD-FUN-001`, `REQ-DSSAD-SAF-001`
- `SYS1-DSSAD-001` Vehicle/system regulatory requirements (UN R157 Rev.1 clause 8 occurrence set, 5.4/5.5 MRM envelope, §8.4.2 finite storage FIFO overwrite, ASIL-D *(illustrative)* safety goal) — **Status**: Approved · **Implements**: `DOM-DSSAD-001` · `ATP-DSSAD-002`, `ATP-DSSAD-003` **Implements**: `REQ-DSSAD-FUN-001`, `REQ-DSSAD-SAF-001`, `REQ-DSSAD-PRF-002`
- `HAZ-DSSAD-001` Hazard analysis and safety goal allocation (`SG-AD-009` evidence integrity, loss-of-recording hazard, FTTI 100–150 ms *(illustrative)*, DFA over shared `SAFETY-ISLAND` NVM/supply/clock) — **Status**: Approved · **Implements**: `SYS1-DSSAD-001` · `ATP-DSSAD-004`, `ATP-DSSAD-005` **Implements**: `REQ-DSSAD-SAF-002`, `REQ-DSSAD-SAF-003`, `REQ-DSSAD-SAF-004`
- `SYS2-DSSAD-001` System allocation and TSR (`TSR-DSSAD-001`, `SAFETY-ISLAND` sealed NVM, `G4` primary, `G5` secured retrieval, EDR boundary, FFI barrier) — **Status**: Approved · **Implements**: `SYS1-DSSAD-001`, `HAZ-DSSAD-001` · `STP-DSSAD-001` **Implements**: `SYS1-DSSAD-001`, `HAZ-DSSAD-001`
- `HWE-DSSAD-001` Hardware requirements (ASIL-D lockstep MCU class, HSM, monotonic counter, tamper-evident NVM, independent power hold-up, UN R10 / ISO 16750) — **Status**: Approved · **Implements**: `SYS2-DSSAD-001` · `STP-DSSAD-002` **Implements**: `SYS2-DSSAD-001`, `HWE-DSSAD-001`
- `SWE1-DSSAD-001` Software requirements / SSR (occurrence schema, monotonic sequence, seal digest chain, FIFO overwrite, E2E reaction, `0x29`/`0x27` access control, DTC/DID) — **Status**: Approved · **Implements**: `SYS2-DSSAD-001` · `ITP-DSSAD-001` **Implements**: `SWE1-DSSAD-001`
- `SWE2-DSSAD-001` Software architecture (three AUTOSAR CP SWCs on `SAFETY-ISLAND` + AP occurrence publisher bridge on `HPC-ADAS`, isolated NVM partition, `Dcm`/`Dem`/`NvM`/`CSM` contracts) — **Status**: Approved · **Implements**: `SWE1-DSSAD-001` · `ITP-DSSAD-002` **Implements**: `SWE1-DSSAD-001`, `SWE2-DSSAD-001`
- `SWE3-DSSAD-001` Module / detailed design (bounded capture queue, seal-chain append and atomic commit, FIFO ring manager, dual-inverted recording enable, chunked retrieval state machine) — **Status**: Approved · **Implements**: `SWE2-DSSAD-001` · `UTP-DSSAD-001` **Implements**: `SWE2-DSSAD-001`, `SWE3-DSSAD-001`
- `SWE4-DSSAD-001` Code-level design (static buffers, compile-time loop caps, explicit initialisation, HSM MAC status checked before NvM commit, MISRA C:2025 / CERT C rules) — **Status**: Approved · **Implements**: `SWE3-DSSAD-001` · `UTP-DSSAD-002` **Implements**: `SWE3-DSSAD-001`, `SWE4-DSSAD-001`

### 4.1 Paired Test Plan Matrix

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion *(illustrative)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-DSSAD-001`..`ATP-DSSAD-007` | `DOM-DSSAD-001`, `SYS1-DSSAD-001`, `HAZ-DSSAD-001` | `REQ-DSSAD-FUN-*`, `REQ-DSSAD-SAF-*`, `REQ-DSSAD-CFG-001..003` | `**Status**: Approved` on `SYS.1` / `HAZ` | All `UC-DSSAD-001..006` scenarios pass; UN R157 Rev.1 clause 8 occurrence and MRM chain evidence signed off by type-approval authority *(assumption: >=95 % known-scenario pass)* |
| System | `STP-DSSAD-001`..`STP-DSSAD-017` | `SYS2-DSSAD-001`, `HWE-DSSAD-001` | `SYS1-DSSAD-001`, `HAZ-DSSAD-001`, `SYS2-DSSAD-001`, `HWE-DSSAD-001` | `**Status**: Approved` on `SYS.2` / `HWE` | HIL fault injection, power-cut during seal commit, FIFO saturation, FFI/DFA and UN R10 / ISO 16750 budgets verified |
| Integration | `ITP-DSSAD-001`..`ITP-DSSAD-026` | `SWE1-DSSAD-001`, `SWE2-DSSAD-001` | `SWE1-DSSAD-001`, `SWE2-DSSAD-001` | `**Status**: Approved` on `SWE.2` | E2E/SecOC/MACsec, AP-to-CP bridge, seal digest chain, `0x29`/`0x27` negative tests, DoIP chunked retrieval and RXSWIN DID verified |
| Unit | `UTP-DSSAD-001`..`UTP-DSSAD-003` | `SWE3-DSSAD-001`, `SWE4-DSSAD-001` | `SWE3-DSSAD-001`, `SWE4-DSSAD-001` | `**Status**: Approved` on `SWE.3` | MISRA/CERT static analysis clean, branch coverage on seal/anti-rollback guards *(assumption: 100 %)*, WCET and stack measurement within budget |

Diagram D4 — V-Model bidirectional trace (traces `DOM-DSSAD-001` through `UTP-DSSAD-002`):

```mermaid
flowchart LR
  D["DOM-DSSAD-001"] --> S1["SYS1-DSSAD-001"]
  S1 --> HZ["HAZ-DSSAD-001"]
  HZ --> S2["SYS2-DSSAD-001"]
  S2 --> HW["HWE-DSSAD-001"]
  HW --> W1["SWE1-DSSAD-001"]
  W1 --> W2["SWE2-DSSAD-001"]
  W2 --> W3["SWE3-DSSAD-001"]
  W3 --> W4["SWE4-DSSAD-001"]
  A["ATP-DSSAD-001"] -.->|"Verifies"| S1
  A -.->|"Verifies"| HZ
  ST["STP-DSSAD-001"] -.->|"Verifies"| S2
  ST -.->|"Verifies"| HW
  I["ITP-DSSAD-001"] -.->|"Verifies"| W1
  I -.->|"Verifies"| W2
  U["UTP-DSSAD-001"] -.->|"Verifies"| W3
  U -.->|"Verifies"| W4
```

---

## 5. SWC Architecture Overview and Cross-SWC Behaviour (SWE.2)

| SWC | Role | ASIL *(illustrative)* | Hosting partition | Scheduling context | Primary inputs | Primary outputs |
|---|---|---|---|---|---|---|
| `SWC-DSSAD-CAPT` | Occurrence ingress, E2E/timestamp validation, data-element snapshot assembly | ASIL-D | `SAFETY-ISLAND` ASIL-D partition + AP-to-CP bridge from `HPC-ADAS` | 10 ms monitor + event-driven on occurrence *(illustrative)* | ADS mode, transition demand, MRM, driver availability, StbM/gPTP time | `OccurrenceSnapshot`, capture health, E2E status |
| `SWC-DSSAD-SEAL` | Append-only sealed NVM commit, HSM digest chain, monotonic counter, FIFO overwrite, power-loss atomicity | ASIL-D / SEC | `SAFETY-ISLAND` ASIL-D partition + HSM + dedicated NVM region | Event-driven on occurrence snapshot + 10 ms monitor *(illustrative)* | `OccurrenceSnapshot`, HSM seal key, variant manifest | Sealed record slot, seal-chain digest, `U1D` DTCs |
| `SWC-DSSAD-RETR` | Authenticated read-only retrieval, UDS DID chunking, chain-of-custody digest, RXSWIN exposure | QM / CAL 3 *(assumption)* | `SAFETY-ISLAND` secured diagnostic partition behind `ECU-SY-DCM` | Event-driven on UDS request, lower priority than ASIL-D runnables *(illustrative)* | `0x29`/`0x27` session state, sealed NVM read, RXSWIN | Sealed bundle chunks, NRC, security event log |

Diagram D5 — Cross-SWC functional decision flow (traces `REQ-DSSAD-FUN-001..004`, `REQ-DSSAD-SAF-002`, `REQ-DSSAD-SEC-001`):

```mermaid
flowchart TD
  A["ADS occurrence notification with gPTP capture time"] --> B{"Signed variant manifest and secure boot OK?"}
  B -->|"no"| Z["Fail-closed sealing and set U1D41 DTC"]
  B -->|"yes"| C{"E2E Profile 5 CRC counter and StbM lock OK?"}
  C -->|"no"| Y["Bounded volatile queue and DEGRADED_RECORDING"]
  C -->|"yes"| D["SWC-DSSAD-CAPT assemble data-element snapshot"]
  D --> E{"Sequence monotonic and record within static size cap?"}
  E -->|"no"| Z
  E -->|"yes"| F["SWC-DSSAD-SEAL compute HSM digest chain"]
  F --> G{"Atomic NVM commit and power hold-up OK?"}
  G -->|"no"| Y
  G -->|"yes"| H{"Storage region full?"}
  H -->|"yes"| I["FIFO overwrite oldest record and preserve chain"]
  H -->|"no"| J["Append sealed record"]
  I --> K["SWC-DSSAD-RETR exposes read-only sealed bundle"]
  J --> K
  U["Authenticated UDS read request"] --> V{"0x29 Authentication or hardened 0x27 session active?"}
  V -->|"no"| W["Return NRC 0x33 or 0x34 and log security event"]
  V -->|"yes"| K
```

Diagram D6 — Occurrence capture-to-seal and power-loss sequence (traces `REQ-DSSAD-PRF-001`, `REQ-DSSAD-IF-003`, `STP-DSSAD-005`):

```mermaid
sequenceDiagram
  participant ADS as "ECU-AD-ADS"
  participant CTL as "ECU-AD-CTRL"
  participant TSYNC as "ECU-NW-TSYNC"
  participant CPT as "SWC-DSSAD-CAPT"
  participant SEAL as "SWC-DSSAD-SEAL"
  participant HSM as "HSM"
  participant NVM as "DSSAD sealed NVM"
  participant DEM as "ECU-SY-DEM"
  TSYNC->>CPT: "StbM and 802.1AS time with sync status"
  ADS->>CPT: "Transition demand occurrence E2E Profile 5"
  CTL->>CPT: "MRM start and severe failure occurrence"
  CPT->>CPT: "Validate E2E counter CRC and monotonic sequence"
  CPT->>SEAL: "Timestamped OccurrenceSnapshot"
  SEAL->>HSM: "Compute MAC over previous digest sequence and payload"
  HSM-->>SEAL: "Seal digest and monotonic counter increment"
  SEAL->>NVM: "Atomic append or FIFO overwrite commit"
  NVM-->>SEAL: "Write verify OK"
  SEAL->>DEM: "Recording health OK"
  Note over ADS,DEM: "Fault injection: power cut during seal commit"
  NVM-->>SEAL: "Commit interrupted within 500 ms hold-up assumption"
  SEAL->>NVM: "Roll back to last valid sealed prefix"
  SEAL->>DEM: "Report U1D21 and DEGRADED_RECORDING"
```

Diagram D7 — `ECU-AD-DSSAD` operating state machine (traces `REQ-DSSAD-SAF-002`, `REQ-DSSAD-DIA-001`, `UC-DSSAD-006`):

```mermaid
stateDiagram-v2
  state "BOOT_SECURE signed boot and HSM key check" as BOOT
  state "MANIFEST_CHECK DSSAD schema and RXSWIN" as MAN
  state "SYNC_WAIT StbM and gPTP lock" as SYNC
  state "RECORDING sealed append active" as REC
  state "BUFFERED volatile bounded queue timebase lost" as BUF
  state "FAIL_CLOSED sealing halted prefix preserved" as CLOSED
  state "SERVICE authenticated read-only retrieval" as SVC
  [*] --> BOOT
  BOOT --> CLOSED : "signature or HSM provision failed"
  BOOT --> MAN : "secure boot pass"
  MAN --> CLOSED : "variant manifest or RXSWIN invalid"
  MAN --> SYNC : "signed manifest accepted"
  SYNC --> BUF : "timebase holdover expired assumption"
  SYNC --> REC : "gPTP lock and E2E OK"
  BUF --> REC : "timebase restored within 500 ms assumption"
  BUF --> CLOSED : "buffer overflow or holdup exhausted"
  REC --> BUF : "timebase lost or seal deadline miss"
  REC --> CLOSED : "seal chain break or NVM write fail"
  CLOSED --> SVC : "authenticated diagnostic session"
  SVC --> BOOT : "signed A/B slot or manifest committed"
```

---

## 6. Per-SWC Design (SWE.2 / SWE.3 / SWE.4)

### 6.1 SWC `SWC-DSSAD-CAPT` — Occurrence Capture and Timebase Alignment

**Role:** subscribe to ADS occurrence notifications, validate E2E/SecOC and domain timestamps, assemble the signed data-element snapshot and hand it to `SWC-DSSAD-SEAL` with a strictly monotonic sequence number. Traces `REQ-DSSAD-FUN-001`, `REQ-DSSAD-FUN-002`, `REQ-DSSAD-PRF-001`, `REQ-DSSAD-IF-001..003`, `UTP-DSSAD-001`.

**AUTOSAR partitioning:** AP `ara::com` DDS/SOME/IP occurrence subscription on `HPC-ADAS` (`ECU-AD-ADS`, `ECU-AD-DC`), secured gateway/E2EXf translation, CP RTE runnables on `SAFETY-ISLAND` receiving `StbM` time and feeding `SWC-DSSAD-SEAL` via a queued sender-receiver port.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `ADS_OccurrenceEvent` | in | `ECU-AD-ADS` via `HPC-ADAS` AP `ara::com` | event *(illustrative)* | Occurrence code, mode, ODD state, E2E Profile 5, MACsec |
| `TdAndMrmEvent` | in | `ECU-AD-DC`, `ECU-AD-CTRL` | event *(illustrative)* | Transition demand, MRM phase, driver availability, SecOC MAC |
| `TimeStamp_StbM` | in | `ECU-NW-TSYNC` / `StbM` | 10 ms + event *(illustrative)* | 802.1AS domain time, sync status, discontinuity flag |
| `VariantSchema` | in | `SWC-DSSAD-RETR` | boot + on signed update | Signed data-element dictionary and checksum |
| `OccurrenceSnapshot` | out | `SWC-DSSAD-SEAL` | event *(illustrative)* | SI units, monotonic sequence, CRC, capture health |
| `CaptureHealth` | out | `SWC-DSSAD-SEAL`, `ECU-SY-DEM` | 10 ms *(illustrative)* | E2E status, timebase status, dropped-event count |

Diagram D8 — `SWC-DSSAD-CAPT` block architecture:

```mermaid
flowchart LR
  SUB["AP ara::com occurrence subscriptions"] --> E2E["E2E Profile 5 and SecOC verify"]
  STB["StbM and 802.1AS time latch"] --> ALIGN["Time validity and sequence gate"]
  E2E --> ALIGN
  SCH["Signed data-element dictionary"] --> ASM["Bounded snapshot assembly"]
  ALIGN --> ASM
  ASM --> SEQ["Monotonic sequence assign and CRC"]
  SEQ --> OUT["OccurrenceSnapshot to SWC-DSSAD-SEAL"]
  ALIGN --> HLTH["CaptureHealth dropped events and sync status"]
  HLTH --> DEM["ECU-SY-DEM"]
```

Diagram D9 — `SWC-DSSAD-CAPT` decision flowchart:

```mermaid
flowchart TD
  A["Receive ADS occurrence event"] --> B{"E2E Profile 5 CRC and counter OK?"}
  B -->|"no"| E["Increment E2E fault counter and report"]
  B -->|"yes"| C{"StbM sync or valid holdover?"}
  C -->|"no"| F["Queue in bounded volatile buffer and set DEGRADED_RECORDING"]
  C -->|"yes"| D{"Timestamp delta and schema version valid?"}
  D -->|"no"| F
  D -->|"yes"| G{"Occurrence sequence strictly monotonic?"}
  G -->|"no"| Z["Reject duplicate or rollback and set U1D12"]
  G -->|"yes"| H["Assemble snapshot within static size cap"]
  H --> I{"Capture within 10 ms assumption?"}
  I -->|"no"| Y["Flag deadline miss and U1D13"]
  I -->|"yes"| J["Publish OccurrenceSnapshot to SWC-DSSAD-SEAL"]
  E --> M["3-cycle debounce assumption then capture quarantine"]
```

Diagram D10 — `SWC-DSSAD-CAPT` sequence (normal + fault):

```mermaid
sequenceDiagram
  participant ADS as "ECU-AD-ADS"
  participant TSYNC as "ECU-NW-TSYNC"
  participant E2E as "E2EXf and SecOC"
  participant CPT as "SWC-DSSAD-CAPT"
  participant SEAL as "SWC-DSSAD-SEAL"
  ADS->>E2E: "Transition demand occurrence with Counter CRC MAC"
  TSYNC->>CPT: "StbM domain time and sync status"
  E2E->>CPT: "Verified occurrence payload"
  CPT->>CPT: "Assign monotonic sequence and assemble snapshot"
  CPT->>SEAL: "OccurrenceSnapshot and capture health"
  Note over ADS,SEAL: "Fault injection: E2E counter jump and StbM discontinuity"
  E2E-->>CPT: "WRONGSEQUENCE frame"
  CPT->>SEAL: "Quarantine event and increment dropped counter"
```

Diagram D11 — `SWC-DSSAD-CAPT` state view:

```mermaid
stateDiagram-v2
  state "INIT load signed schema and sequence" as INIT
  state "ACQUIRE E2E and timebase check" as ACQ
  state "ASSEMBLE bounded snapshot" as ASM
  state "PUBLISH snapshot to sealer" as PUB
  state "BUFFER volatile holdover" as BUF
  state "QUARANTINE capture degraded" as QUAR
  [*] --> INIT
  INIT --> QUAR : "schema checksum failed"
  INIT --> ACQ : "schema valid and timebase locked"
  ACQ --> BUF : "StbM sync lost"
  BUF --> ACQ : "timebase restored within 500 ms assumption"
  BUF --> QUAR : "holdover expired or buffer full"
  ACQ --> QUAR : "E2E error debounce tripped"
  ACQ --> ASM : "valid occurrence and timestamp"
  ASM --> PUB : "size cap and WCET within budget"
  PUB --> ACQ : "next occurrence"
  QUAR --> INIT : "diagnostic reset and signed re-init"
```

**Scheduling:** `DSSAD_CaptureMain()` event-driven on occurrence arrival *(illustrative)*, WCET 2–4 ms *(assumption)*; `DSSAD_TimebaseMonitor()` 10 ms *(illustrative)*, WCET <1 ms *(assumption)*; static occurrence queue *(assumption: <= 16 pending snapshots)*, no heap, bounded loop caps.

**Failure modes and DTC / UDS:**

| Failure mode | Detection mechanism | Debounce | DTC *(assumption)* | UDS service / reaction |
|---|---|---|---|---|
| E2E CRC / counter jump | AUTOSAR E2E Profile 5 `E2E_P05Check` | 3 cycles *(illustrative)* | `U1D11` | `0x19` read, quarantine source, `DEGRADED_RECORDING` |
| Duplicate or regressed sequence | Monotonic sequence comparator | immediate | `U1D12` | `0x19`, `0x22` head/tail sequence DID, reject record |
| StbM / gPTP sync loss | 802.1AS state and 500 ms holdover timer *(assumption)* | immediate on expiry | `U1D13` | `0x19`, bounded volatile queue then fail-closed sealing |
| Signed schema checksum mismatch | HSM hash compare at boot | immediate | `U1D14` | Retain golden manifest, fail-closed sealing |
| Capture queue overflow | Bounded-index guard | immediate | `U1D15` | `0x19`, drop newest non-MRM occurrence, flag partial evidence |

**SWE.3 / SWE.4 design rules:** static snapshot array, compile-time loop bounds, explicit zero-initialisation, E2E status consumed before assembly, dual-inverted `recording_enable` / `recording_enable_inv` words checked by the safety monitor, MISRA C:2025 / CERT C compliant static helpers with no recursion.

---

### 6.2 SWC `SWC-DSSAD-SEAL` — Append-Only Sealed Store and FIFO Manager

**Role:** compute the HSM-backed seal digest chained over `(previous_digest || sequence || payload)`, commit atomically to tamper-evident NVM, enforce monotonic anti-rollback, apply FIFO overwrite on saturation per UN R157 Rev.1 §8.4.2 and manage power-loss recovery to the last valid sealed prefix. Traces `REQ-DSSAD-FUN-003`, `REQ-DSSAD-PRF-001`, `REQ-DSSAD-PRF-004`, `REQ-DSSAD-SAF-001..003`, `REQ-DSSAD-SEC-001`, `UTP-DSSAD-002`.

**AUTOSAR partitioning:** ASIL-D CP RTE runnable on `SAFETY-ISLAND`, using `CSM` for HSM MAC, `NvM` / `Fls` with a dedicated sealed region, `Dem` for DTCs and `StbM` for seal timestamps; no AP services and no network client access.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `OccurrenceSnapshot` | in | `SWC-DSSAD-CAPT` | event *(illustrative)* | CRC, sequence, capture health |
| `HsmSealKey` | in | `ECU-SY-HSM` / `CSM` | boot + on key rotation *(assumption)* | HSM-resident key, never exported |
| `MonotonicSealCounter` | in / out | HSM / sealed NVM header | per commit *(illustrative)* | Anti-rollback counter, sealed header |
| `SealedRecordSlot` | out | Dedicated DSSAD NVM region | event *(illustrative)* | Payload + seal digest + header CRC |
| `SealChainStatus` | out | `SWC-DSSAD-RETR`, `ECU-SY-DEM`, `ECU-AD-DC` | 10 ms + event *(illustrative)* | Head/tail sequence, digest, FIFO count, health |

Diagram D12 — `SWC-DSSAD-SEAL` block architecture:

```mermaid
flowchart LR
  SNAP["OccurrenceSnapshot ingress and header CRC"] --> CHK["Monotonic counter and seal prefix check"]
  KEY["HSM seal key and CSM MAC"] --> MAC["Chained digest over prev digest sequence payload"]
  CHK --> MAC
  MAC --> COMMIT["Atomic dual-header NVM commit"]
  FULL["FIFO saturation monitor"] --> OVR["Oldest-record overwrite pointer"]
  OVR --> COMMIT
  COMMIT --> VER["Read-back verify and digest chain confirm"]
  VER --> STATUS["SealChainStatus and U1D DTC report"]
  PWR["Power hold-up and brownout monitor"] --> COMMIT
```

Diagram D13 — `SWC-DSSAD-SEAL` decision flowchart:

```mermaid
flowchart TD
  A["Receive OccurrenceSnapshot"] --> B{"Monotonic counter and previous seal digest valid?"}
  B -->|"no"| Z["Halt sealing preserve last valid prefix and set U1D21"]
  B -->|"yes"| C{"HSM MAC computed within budget?"}
  C -->|"no"| Z
  C -->|"yes"| D{"Record region full?"}
  D -->|"yes"| E["Advance FIFO overwrite pointer per R157 Rev1 8.4.2"]
  D -->|"no"| F["Allocate next append slot"]
  E --> G["Atomic dual-header write with power hold-up"]
  F --> G
  G --> H{"Read-back CRC and digest chain OK?"}
  H -->|"no"| I["Roll back header to previous valid prefix and set U1D22"]
  H -->|"yes"| J["Advance monotonic counter and publish SealChainStatus"]
```

Diagram D14 — `SWC-DSSAD-SEAL` sequence (commit + rollback):

```mermaid
sequenceDiagram
  participant CPT as "SWC-DSSAD-CAPT"
  participant SEAL as "SWC-DSSAD-SEAL"
  participant HSM as "HSM CSM"
  participant NVM as "Sealed NVM"
  participant DEM as "ECU-SY-DEM"
  CPT->>SEAL: "OccurrenceSnapshot sequence and payload"
  SEAL->>HSM: "Generate MAC over previous digest and payload"
  HSM-->>SEAL: "Seal digest and counter increment"
  SEAL->>NVM: "Write payload and candidate header"
  NVM-->>SEAL: "Read-back CRC OK"
  SEAL->>NVM: "Commit active header and advance tail"
  SEAL->>DEM: "SealChainStatus OK"
  Note over CPT,DEM: "Fault injection: HSM MAC failure or interrupted write"
  HSM-->>SEAL: "MAC generation failed"
  SEAL->>NVM: "Preserve previous active header"
  SEAL->>DEM: "Report U1D21 and fail-closed sealing"
```

Diagram D15 — `SWC-DSSAD-SEAL` state view:

```mermaid
stateDiagram-v2
  state "INIT load sealed prefix and counter" as INIT
  state "VERIFY check chain and HSM key" as VER
  state "MAC compute chained digest" as MAC
  state "COMMIT atomic dual-header write" as COM
  state "FIFO overwrite oldest record" as FIFO
  state "FAIL_CLOSED halt sealing preserve prefix" as CLOSED
  state "RECOVER select last valid header" as REC
  [*] --> INIT
  INIT --> CLOSED : "prefix or HSM key invalid"
  INIT --> VER : "prefix loaded"
  VER --> CLOSED : "seal chain break or counter rollback"
  VER --> MAC : "chain valid"
  MAC --> CLOSED : "MAC failure"
  MAC --> COM : "digest ready and hold-up OK"
  COM --> FIFO : "region full"
  COM --> VER : "commit and read-back OK"
  FIFO --> VER : "FIFO overwrite verified"
  COM --> REC : "interrupted write or read-back mismatch"
  REC --> CLOSED : "no valid prefix recovered"
  REC --> VER : "previous valid prefix restored"
  CLOSED --> INIT : "authenticated service reset"
```

**Scheduling:** `DSSAD_SealCommit()` event-driven, WCET 6–12 ms *(assumption)*; `DSSAD_ChainMonitor()` 10 ms *(illustrative)*, WCET 1–2 ms *(assumption)*; static single active commit buffer *(assumption: <= 4 KiB)*; no dynamic allocation; brownout interrupt aborts candidate header write and leaves previous active header intact.

**Failure modes and DTC / UDS:**

| Failure mode | Detection mechanism | Debounce | DTC *(assumption)* | UDS service / reaction |
|---|---|---|---|---|
| HSM MAC failure or key fault | `CSM` status and digest mismatch | immediate | `U1D21` | `0x19`, `0x22` seal status DID, fail-closed sealing |
| NVM write / read-back CRC mismatch | Dual-header commit and read-back verify | immediate | `U1D22` | `0x19`, rollback to last valid sealed prefix |
| Seal-chain discontinuity or FIFO corruption | Chain walk over head/tail and counter | immediate | `U1D23` | `0x19`, halt retrieval output, preserve prefix |
| NVM endurance window exceeded | Wear-level counter vs qualified limit *(assumption)* | warning threshold *(assumption)* | `U1D24` | `0x19`, plan controlled saturation and FIFO policy |
| Power hold-up exhausted during commit | Brownout monitor and header active flag | immediate | `U1D25` | `0x19`, recover previous valid header on restart |

**MISRA C:2025 / CERT C-oriented snippet (`SWE.4`, `SWC-DSSAD-SEAL`):**

```c
/* Static-capacity sealed append guard; no heap, no recursion, bounded loops.
 * MISRA C:2025 / CERT C oriented: explicit init, dual-inverted enable,
 * integer-checked length, HSM status checked before any NvM commit.
 */
#define DSSAD_REC_MAX_LEN_U16 ((uint16_t)4096U)

typedef struct {
    uint32_t seq;
    uint16_t len;
    uint16_t reserved;
    uint8_t  payload[DSSAD_REC_MAX_LEN_U16];
} Dssad_RecordType;

static Dssad_RecordType s_pending;
static uint32_t         s_last_seq;
static uint8_t          s_commit_enable;
static uint8_t          s_commit_enable_inv;

static boolean Dssad_IsCommitAllowed(const Dssad_RecordType *rec,
                                     uint32_t prev_digest_ok,
                                     uint8_t  hsm_mac_ok)
{
    boolean ok = FALSE;
    if ((rec == NULL) || (s_commit_enable != 0xA5U) ||
        (s_commit_enable_inv != 0x5AU)) {
        ok = FALSE;                       /* fail-closed on inverted-word fault */
    } else if ((rec->len > DSSAD_REC_MAX_LEN_U16) ||
               (rec->seq <= s_last_seq)) {
        ok = FALSE;                       /* bounded size and strict monotonicity */
    } else if ((prev_digest_ok == FALSE) || (hsm_mac_ok == FALSE)) {
        ok = FALSE;                       /* seal chain and HSM gate */
    } else {
        ok = TRUE;
    }
    return ok;
}
```

---

### 6.3 SWC `SWC-DSSAD-RETR` — Authenticated Read-Only Retrieval and Audit Interface

**Role:** enforce UDS `0x29` Authentication (preferred) or hardened `0x27` SecurityAccess fallback, serve sealed occurrence bundle chunks and seal-chain digests read-only over `ECU-SY-DCM` / DoIP, expose RXSWIN and variant manifest hash DIDs, and log every rejected access as a security event. Traces `REQ-DSSAD-FUN-004`, `REQ-DSSAD-DIA-001..004`, `REQ-DSSAD-SEC-001..004`, `UTP-DSSAD-003`.

**AUTOSAR partitioning:** ASIL-D / CAL 3 CP partition on `SAFETY-ISLAND`; AUTOSAR CP R24-11 `Dcm` implements `0x27` SecurityAccess (§7.4.2.8) and `0x29` Authentication (§7.4.2.10, de-authentication, verify certificates, proof of ownership client, role verification); read-only DID callback into sealed NVM with no `NvM_Write` / `NvM_Erase` API exposed to the diagnostic path.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `UDS_Request` | in | Tester via `ECU-SY-DCM` and DoIP ISO 13400-2:2025 | event | `0x10`, `0x19`, `0x22`, `0x27`, `0x29`, `0x3E`, `0x85` |
| `AuthState` | in | `Dcm` authentication state management | event | `0x29` role / `0x27` security level |
| `SealedBundleRead` | in | Dedicated DSSAD NVM region via read-only API | event | Chunk + sequence + seal digest |
| `RxswinAndManifest` | in | Signed A/B slot and variant manifest | boot + on update | Per-approval RXSWIN mapping, manifest hash |
| `SealedBundleResponse` | out | Authorised tester | event | Chunked DID payload, chain-of-custody digest, NRC |
| `SecurityEvents` | out | `ECU-SY-DEM` | event | Failed authentication, log-write attempt, security log |

Diagram D16 — `SWC-DSSAD-RETR` block architecture:

```mermaid
flowchart LR
  UDS["UDS and DoIP dispatcher via ECU-SY-DCM"] --> AUTH["0x29 Authentication or 0x27 SecurityAccess gate"]
  AUTH --> ROLE["Role and security-level check"]
  ROLE --> DID["Read-only DID handler"]
  CHK["NVM write or erase request guard"] --> DENY["Reject with NRC 0x33 or 0x34"]
  DID --> CHUNK["Chunked sealed bundle and digest builder"]
  NVM["Sealed DSSAD NVM prefix"] --> CHUNK
  RX["RXSWIN and signed variant manifest"] --> DID
  CHUNK --> RESP["Positive response to authenticated tester"]
  AUTH --> LOG["Security event log to ECU-SY-DEM"]
  DENY --> LOG
```

Diagram D17 — `SWC-DSSAD-RETR` decision flowchart:

```mermaid
flowchart TD
  A["Receive UDS request"] --> B{"Service targets DSSAD log write clear or erase?"}
  B -->|"yes"| Z["Reject NRC 0x33 or 0x34 and log security event"]
  B -->|"no"| C{"0x29 Authentication or hardened 0x27 session active?"}
  C -->|"no"| Z
  C -->|"yes"| D{"Requested DID and role authorised?"}
  D -->|"no"| Y["Reject NRC 0x31 or 0x33 and log security event"]
  D -->|"yes"| E{"Seal-chain prefix verification OK?"}
  E -->|"no"| X["Report U1D23 and refuse to present as evidence"]
  E -->|"yes"| F["Build chunked sealed bundle with digest"]
  F --> G["Send positive response and log read audit event"]
```

Diagram D18 — `SWC-DSSAD-RETR` sequence (authenticated retrieval + tamper attempt):

```mermaid
sequenceDiagram
  participant TST as "Tester via DoIP"
  participant DCM as "ECU-SY-DCM"
  participant RETR as "SWC-DSSAD-RETR"
  participant NVM as "Sealed DSSAD NVM"
  participant DEM as "ECU-SY-DEM"
  TST->>DCM: "0x29 Authentication request with certificate and challenge response"
  DCM->>RETR: "Authenticated role established"
  TST->>RETR: "0x22 read sealed occurrence bundle DID"
  RETR->>NVM: "Read sealed prefix and chain digest"
  NVM-->>RETR: "Occurrence chunks and head tail sequence"
  RETR-->>TST: "Chunked sealed bundle and chain-of-custody digest"
  RETR->>DEM: "Authenticated read audit event"
  Note over TST,DEM: "Fault injection: unauthenticated 0x2E or 0x14 targeting DSSAD"
  TST->>RETR: "0x2E write or 0x14 clear DTC on DSSAD DID"
  RETR-->>TST: "NRC 0x33 or 0x34"
  RETR->>DEM: "Report U1D42 security event"
```

Diagram D19 — `SWC-DSSAD-RETR` state view:

```mermaid
stateDiagram-v2
  state "LOCKED no authenticated session" as LOCK
  state "AUTH_PENDING 0x29 or 0x27 in progress" as PEND
  state "AUTHENTISED read-only role active" as AUTH
  state "STREAMING chunked sealed bundle" as STR
  state "DENIED security event and backoff" as DENY
  state "DEGRADED chain verification failed" as DEG
  [*] --> LOCK
  LOCK --> PEND : "0x29 Authentication or 0x27 request"
  PEND --> AUTH : "certificate or key verified"
  PEND --> DENY : "authentication failed"
  LOCK --> DENY : "write clear or erase attempted"
  AUTH --> STR : "0x22 sealed bundle DID with valid role"
  STR --> AUTH : "all chunks and digest sent"
  AUTH --> DEG : "seal-chain verification failed"
  DEG --> LOCK : "de-authentication or session timeout"
  DENY --> LOCK : "attempt counter backoff expired assumption"
  AUTH --> LOCK : "0x29 de-authentication or session timeout"
```

**Scheduling:** `DSSAD_AuthHandler()` event-driven at lower priority than ASIL-D capture/seal runnables to preserve FFI; `DSSAD_ReadChunk()` bounded chunk size *(assumption: <= 1 KiB per UDS response)*; `P2Server` 50 ms / `P2*` 5000 ms *(assumption aligned to UDS baseline)*.

**Failure modes and DTC / UDS:**

| Failure mode | Detection mechanism | Debounce | DTC *(assumption)* | UDS service / reaction |
|---|---|---|---|---|
| Unauthenticated read or write attempt | `Dcm` role and security-level check | immediate | `U1D42` *(security event)* | NRC `0x33` / `0x34`, negative-response counter, `ECU-SY-DEM` log |
| `0x29` certificate / `0x27` key failure | `CSM` signature or key compare | 3 attempts *(assumption)* | `U1D43` *(security event)* | NRC `0x33`, backoff *(assumption: 10 s)*, security log |
| Seal-chain verification fail on read | Chain walk and digest compare | immediate | `U1D23` | Refuse evidence output, report degraded prefix |
| Chunk timeout or disconnect | DoIP / UDS session timer | immediate | `U1D44` | Abort transfer, no NVM state change, audit event |
| RXSWIN mismatch or unreadable | Signed RXSWIN register compare | immediate | `U1D45` | Refuse activation/update per UN R156 01 series, `0x22` DID reports invalid |

**SWE.3 / SWE.4 design rules:** read-only NVM API in the diagnostic partition; no direct buffer pointer into active sealed header; chunk index bounds-checked against head/tail sequence; explicit zero-initialisation of response buffers before filling; `0x27` and `0x29` state kept distinct with no shared privilege escalation bypass; MISRA C:2025 / CERT C compliance.

---

## 7. Diagnostics, Calibration and OTA A/B Rollback Contract

| Diagnostic item | ID / service | Details | Source / trace |
|---|---|---|---|
| Diagnostic session control | UDS `0x10` | Default / extended diagnostic session, with no DSSAD log-modification privilege | `REQ-DSSAD-DIA-001` |
| Read DTC information | UDS `0x19` | `U1D11`–`U1D45` *(assumption)* with freeze frame of sequence counter and seal digest; DSSAD security DTCs are not cleared by generic `0x14` | `REQ-DSSAD-DIA-002` |
| Read DID | UDS `0x22` | Sealed occurrence bundle chunks, head/tail sequence, current/previous seal digest, FIFO overwrite count, sync status, variant manifest hash, per-approval RXSWIN; gated by `0x29`/`0x27` | `REQ-DSSAD-DIA-003`, `REQ-DSSAD-DIA-004` |
| Write / IO / routine / flash services | UDS `0x2E` / `0x2F` / `0x31` / `0x34`–`0x37` | Rejected with NRC `0x33`/`0x34` whenever targeting DSSAD records or seal keys; signed A/B maintenance only through `ECU-SY-UCM`/`ECU-SY-HSM` | `REQ-DSSAD-SEC-001`, `REQ-DSSAD-SEC-004` |
| Security access | UDS `0x27` | Seed/key SecurityAccess per ISO 14229-1:2026 and AUTOSAR CP R24-11 Dcm §7.4.2.8; legacy workshop fallback only, audit-logged | `REQ-DSSAD-SEC-003` |
| Authentication | UDS `0x29` | Certificate / challenge-response Authentication per ISO 14229-1:2026 and AUTOSAR CP R24-11 Dcm §7.4.2.10 (de-authentication, verify certificates, proof of ownership client, role definition and verification); **preferred** for DSSAD retrieval | `REQ-DSSAD-SEC-003`, `REQ-DSSAD-DIA-003` |
| Transport timing | DoIP ISO 13400-2:2025 | Routed via `ECU-SY-DCM`; `P2Server` 50 ms / `P2*` 5000 ms *(assumption)* | `REQ-DSSAD-DIA-001`, `REQ-DSSAD-PRF-003` |
| Software identity | UN R156 01 series | Dedicated RXSWIN per type-approval relevant software update, protected against unauthorised manipulation and readable via OBD/DoIP DID (in force 2026-06-04) | `REQ-DSSAD-SEC-004` |

Diagram D20 — Authenticated retrieval, signed A/B activation and tamper rejection sequence (traces `UC-DSSAD-004`, `UC-DSSAD-006`, `REQ-DSSAD-SEC-003`, `REQ-DSSAD-SEC-004`):

```mermaid
sequenceDiagram
  participant TST as "Tester via DoIP"
  participant OTA as "ECU-SY-UCM"
  participant RETR as "SWC-DSSAD-RETR"
  participant HSM as "HSM and secure boot"
  participant NVM as "Sealed NVM and A/B slots"
  participant DEM as "ECU-SY-DEM"
  TST->>RETR: "0x29 Authentication certificate and challenge response"
  RETR->>HSM: "Verify certificate and role"
  HSM-->>RETR: "Authenticated role"
  alt "certificate valid"
    TST->>RETR: "0x22 sealed occurrence bundle and RXSWIN DID"
    RETR->>NVM: "Read sealed prefix and RXSWIN register"
    RETR-->>TST: "Chunked bundle digest and per-approval RXSWIN"
  else "certificate invalid or 0x27 fallback disabled"
    RETR-->>TST: "NRC 0x33 or 0x34"
    RETR->>DEM: "Report U1D42 security event"
  end
  TST->>RETR: "0x2E write or 0x14 clear on DSSAD log"
  RETR-->>TST: "NRC 0x33 or 0x34 log immutable"
  OTA->>HSM: "Signed DSSAD software and RXSWIN update"
  alt "hash and RXSWIN valid"
    HSM-->>NVM: "Activate new A/B slot and retain sealed prefix"
  else "hash or RXSWIN invalid"
    HSM-->>NVM: "Roll back to golden slot and preserve sealed prefix"
    HSM->>DEM: "Report U1D41"
  end
```

---

## 8. Timing Budget and Resource Envelope

All per-stage numbers below are *(illustrative)* / *(assumption)* pending target-hardware WCET measurement; the capture-to-seal chain is bounded well inside the 100–150 ms *(illustrative)* safety FTTI budget so that the independent `SAFETY-ISLAND` supervisor retains margin for MRM actuation.

| Stage | Owner | Budget *(illustrative)* | Mechanism on overrun |
|---|---|---:|---|
| AP-to-CP occurrence bridge and E2E check | `ECU-AD-ADS`, `SWC-DSSAD-CAPT` | 1–4 ms *(assumption)* | Quarantine E2E-faulted source, `U1D11` |
| StbM time latch and snapshot assembly | `SWC-DSSAD-CAPT` | 1–4 ms *(assumption)* | Bounded volatile queue, `DEGRADED_RECORDING` |
| HSM chained digest generation | `SWC-DSSAD-SEAL`, `ECU-SY-HSM` | 2–5 ms *(assumption)* | Fail-closed sealing, `U1D21` |
| Atomic NVM append or FIFO overwrite + read-back | `SWC-DSSAD-SEAL` | 3–8 ms *(assumption)* | Roll back to last valid sealed prefix within 500 ms hold-up *(assumption)*, `U1D22` |
| Health report to `ECU-SY-DEM` / `ECU-AD-DC` | `SWC-DSSAD-SEAL` | 1–2 ms *(assumption)* | Lower-priority diagnostic queue, no actuator path |
| **Total capture-to-sealed-commit** | `ECU-AD-DSSAD` | **<=20 ms *(illustrative)* of the 100–150 ms FTTI budget** | Fail-closed recording, last valid prefix preserved |

---

## Reality Cross-Check

- **UN R157 Rev.1 clause 8 boundary:** UN R157 Rev.1 (01 series of amendments) clause 8 defines the DSSAD obligation for ALKS/ADS occurrence recording, data elements, access control and storage; its §8.4.2 is recorded in the repository's 289-record evidence corpus (`G2_vehicle_domains.md`, sourced to `https://unece.org/sites/default/files/2025-06/R157r1e.pdf`) as finite storage overwritten first-in-first-out once limits are reached. That is a **different lifecycle** from `ECU-SY-EDR` crash-triggered write-once locking under 49 CFR 563.9 / UN R160. DSSAD provisions record specified occurrences but do **not** by themselves allocate operational or legal fallback responsibility (corpus finding, accessed 2026-12-26).
- **Calibration gap on the exact clause-8 dictionary:** the exact occurrence codes, per-occurrence data-element list, bit widths, retention duration, sealing algorithm and type-approval tool format are OEM and technical-service configuration not reproduced as verified numbers here. Direct retrieval of the UNECE PDF and WP.29 clause-8 draft from this environment returned HTTP 403 during websearch/ctx_index fallback, so all clause-8 engineering numbers, DTC allocations, storage capacities and timers remain *(illustrative)* / *(assumption)* and must be calibrated against a licensed copy of UN R157 Rev.1 clause 8 and Annex 4 before any homologation claim. No websearch call succeeded (HTTP 429); `ctx_index` fallback retrieved the AUTOSAR CP R24-11 Dcm primary PDF for the `0x27` / `0x29` verification.
- **UDS `0x27` vs `0x29` precision:** ISO 14229-1:2026 distinguishes `0x27` SecurityAccess (seed/key) from `0x29` Authentication (certificate / challenge-response, introduced in the 2020 edition of ISO 14229-1). AUTOSAR CP R24-11 SWS DiagnosticCommunicationManager §7.4.2.8 specifies `0x27` SecurityAccess and §7.4.2.10 specifies `0x29` Authentication including de-authentication, verify certificates, proof of ownership client and definition/verification of roles (primary PDF retrieved 2026-12-26). DSSAD retrieval prefers `0x29`; `0x27` survives only as an audited legacy fallback, never as a conflated synonym.
- **Safety and security interplay:** ISO 26262:2018 (Parts 3, 4, 6, 9) governs E/E faults and ISO 21448:2022 (SOTIF) covers trigger conditions without E/E faults; DSSAD must preserve evidence for both, while ISO/SAE 21434:2021 TARA and UN R155 [2025/5] Annex 5 threats 21.1/20.5/18.3 govern log integrity and diagnostic authorisation. UN R156 01 series (in force 2026-06-04) adds dedicated per-approval RXSWIN and anti-manipulation/readability obligations for any update to DSSAD software.
- **Production reality gap:** `ECU-AD-DSSAD` is generally a **partitioned logical vECU / sealed-NVM function** on the `SAFETY-ISLAND` or a secured HPC partition, not necessarily a discrete metal box; suppliers commonly integrate the recorder with the ADS domain controller. Sharing `SAFETY-ISLAND` supply, clock or NVM with `ECU-SY-EDR` and `ECU-SY-SAFE` is a deliberate dependent-failure domain requiring ISO 26262-9 DFA and documented FFI. All ASIL, FTTI, latency, storage, retention, power and DTC figures here remain *(illustrative)* / *(assumption)* until the OEM HARA, TARA, DSSAD data-element dictionary and type-approval calibration ledger are closed.
- **Neutrality:** no exact-token forbidden proprietary organisation or vendor name appears in this dossier; silicon and software are described by generic class names, and `cockpit` is used only as the neutral HMI domain substring where referenced.

---

## References

1. UNECE — UN Regulation No. 157 Rev.1 (01 series of amendments, ALKS): clause 8 DSSAD, §§5.4–5.5 transition demand and MRM, Annex 4 documentation package: https://unece.org/sites/default/files/2025-06/R157r1e.pdf — accessed 2026-12-26.
2. UNECE — Addendum 156: UN Regulation No. 157, 01 series of amendments landing page: https://unece.org/transport/documents/2025/03/standards/addendum-156-un-regulation-no-157-rev1-01-series-amendments — accessed 2026-12-26.
3. UNECE WP.29 GRVA — UN R157 clause 8 DSSAD draft document: https://wiki.unece.org/download/attachments/140711890/UNR157-12-08-Rev1.pdf?api=v2 — accessed 2026-12-26.
4. AUTOSAR — CP R24-11 SWS DiagnosticCommunicationManager (§7.4.2.8 Service `0x27` SecurityAccess; §7.4.2.10 Service `0x29` Authentication, de-authentication, verify certificates, proof of ownership client, role verification; primary PDF retrieved via `ctx_index` fallback): https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf — accessed 2026-12-26.
5. ISO — ISO 14229-1:2026 (Road vehicles — Unified diagnostic services — Part 1: Specification and requirements, `0x27` SecurityAccess vs `0x29` Authentication): https://www.iso.org/standard/87962.html — accessed 2026-12-26.
6. ISO — ISO 13400-2:2025 (DoIP): https://www.iso.org/standard/87961.html — accessed 2026-12-26.
7. ISO — ISO 26262-9:2018 (ASIL-oriented and safety-oriented analyses, Clause 5 decomposition, Clause 7 freedom from interference): https://www.iso.org/standard/68391.html — accessed 2026-12-26.
8. ISO — ISO 21448:2022 (Safety of the intended functionality, SOTIF): https://www.iso.org/standard/77490.html — accessed 2026-12-26.
9. ISO — ISO 34503:2023 (Road vehicles — Test scenarios for automated driving systems — Specification for operational design domain): https://www.iso.org/standard/78952.html — accessed 2026-12-26.
10. ISO/SAE — ISO/SAE 21434:2021 (Road vehicles — Cybersecurity engineering): https://www.iso.org/standard/70918.html — accessed 2026-12-26.
11. UNECE / EUR-Lex — UN R155 consolidated [2025/5] (Annex 5 threats 21.1, 20.5, 18.3): https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng — accessed 2026-12-26.
12. UNECE — UN R156 01 series (in force 2026-06-04, dedicated RXSWIN per approval, SUMS and update integrity): https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf — accessed 2026-12-26.
13. AUTOSAR — FO R22-11 E2E Protocol Specification (Profile 5 explicit 8-bit counter, 16-bit CRC polynomial 0x1021, implicit 16-bit Data ID): https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf — accessed 2026-12-26.
14. UNECE / eCFR — EDR boundary contrast: UN R160 01 series and 49 CFR 563.7 / 563.9 (write-once crash event data recorder): https://unece.org/transport/documents/2023/01/standards/un-regulation-no160-revision-1-event-data-recorder-edr-01 · https://www.ecfr.gov/current/title-49/section-563.7 · https://www.ecfr.gov/current/title-49/section-563.9 — accessed 2026-12-26.
15. UNECE — UN R157 original 00-series text (transition demand and MRM timing context): https://wiki.unece.org/download/attachments/128419877/UNR157-08-16.pdf?api=v2 — accessed 2026-12-26.
16. Repository baseline (accessed 2026-12-26): [Wave B missing-ECU discovery](./../audits/missing-ecu-discovery.md), [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [01d handbook](../README.md), [canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md), [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md), [ECU-SY-EDR](./ecu-sy-edr.md), [ECU-AD-ADS](./ecu-ad-ads.md), [ECU-AD-CTRL](./ecu-ad-ctrl.md).

