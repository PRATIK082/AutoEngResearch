# ECU-AD-DSSAD Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-dssad.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-dssad.md).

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
