# ECU-AD-DSSAD Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-dssad.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-dssad.md).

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
