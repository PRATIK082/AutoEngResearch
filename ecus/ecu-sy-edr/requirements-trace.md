# ECU-SY-EDR Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-edr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-edr.md).

## 3. Mandatory Requirements (8 Types, 18 Rows)

All rows inherit the [D8 domain requirement catalogue](../domains/08-safety-cyber-ota-diagnostics.md) as single source of truth; ECU-local IDs refine rather than renumber canonical IDs. Unsourced numeric values are explicitly marked *(illustrative)* or *(assumption)*.

### 3.1 Functional Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-EDR-FUN-001` | `ECU-SY-EDR` shall continuously capture indicated speed, throttle/pedal percentage and service brake status over `-20 to 0 s` at `10 Hz` *(49 CFR 563.7 Table I; pre-2031 phase-in `-5.0 to 0 s` at `2 Hz`)* and capture longitudinal delta-V over `0 to 250 ms` or End of Event Time plus `30 ms`, whichever is shorter, at `100 Hz`. | `SWE.1` / 49 CFR 563.7 | ASIL-D · P1 | `ATP-EDR-001`, replay of recorded CAN FD/fuel-gauge trace against golden sample table | `UC-EDR-001`, `UC-EDR-002` |
| `REQ-EDR-FUN-002` | The recorder shall compute maximum longitudinal delta-V and time of maximum over `0-300 ms` or End of Event Time plus `30 ms`, and record ignition cycle at crash and at download, driver belt status and frontal airbag warning lamp at `-1.0 s`, airbag deployment times, multi-event count, time from event 1 to 2 and "complete file recorded" flag. | `SWE.1` / 49 CFR 563.7, 563.8 | ASIL-D · P1 | `ATP-EDR-001`, synthetic crash-profile conformance bench | `UC-EDR-002`, `UC-EDR-003` |
| `REQ-EDR-FUN-003` | Event recording shall trigger when longitudinal or lateral velocity change exceeds `8 km/h` within `150 ms or less`, or on non-reversible occupant restraint activation, or on vulnerable-road-user secondary safety system activation where fitted, whichever occurs first *(GRSG ECE/TRANS/WP.29/GRSG/2021-32e sec 3.3.1; 49 CFR 563.5)*. | `SYS.2` / 49 CFR 563.5 | ASIL-D · P1 | `ATP-EDR-002`, threshold sweep and restraint pulse injection | `UC-EDR-002` |

### 3.2 Performance and Timing Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-EDR-PERF-001` | Reported data elements shall meet 49 CFR 563.8 Table III format: longitudinal delta-V `-100 to +100 km/h` at `±10%` and `1 km/h` resolution; indicated speed `0-200 km/h` at `±1 km/h` and `1 km/h`; time of maximum delta-V accuracy `±3 ms` and `2.5 ms` resolution. | `SWE.1` / 49 CFR 563.8 | ASIL-D · P1 | `ATP-EDR-001`, calibrated accelerometer and speed-simulator accuracy sweep | `UC-EDR-002` |
| `REQ-EDR-PERF-002` | Trigger-to-freeze and write-once commit shall complete within *(illustrative: 10 ms trigger detection, 500 ms post-crash NVM commit with independent supply hold-up)* and preserve pre-crash samples without gap across time zero. | `SYS.2` / `REQ-SY-PERF-002` | ASIL-D · P1 | `ATP-EDR-003`, power-cut-at-write HIL and timestamp continuity audit | `UC-EDR-003` |

### 3.3 Safety Requirements (ISO 26262)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-EDR-SAFE-001` | On any valid trigger the recorder shall lock the deployment event memory against future overwriting (49 CFR 563.9(a)) and shall never allow a diagnostic or OTA actor to clear, overwrite or modify a locked record. | `SYS.1` / 49 CFR 563.9; `REQ-SY-SAFE-003` | ASIL-D · P1 | `ATP-EDR-004`, overwrite-attempt fault injection via UDS and OTA plane | `UC-EDR-003`, `UC-EDR-004` |
| `REQ-EDR-SAFE-002` | Freedom from interference: `ECU-SY-EDR` shall have no direct actuator output, shall share only the documented `SAFETY-ISLAND` supply/clock/NVM domain with `ECU-SY-SAFE`, and shall not depend on `HPC-CENTRAL` availability for capture or latching; dependent failure analysis shall cover shared power, clock, bus and NVM. | `DOM` / `SYS.2` / ISO 26262-9 Clause 7 | ASIL-D · P1 | `STP-EDR-003`, DFA report and island isolation bench | `UC-EDR-001`, `UC-EDR-005` |
| `REQ-EDR-SAFE-003` | Loss of StbM/gPTP timebase, E2E/CAN FD channel health or storage write verification shall not corrupt a locked record; the recorder shall mark affected channels or evidence as degraded, latch a timestamped diagnostic event and preserve a safe default timestamp policy *(assumption: monotonic local safety-island counter with free-run drift flag)*. | `SYS.2` / `REQ-SY-SAFE-004` | ASIL-D · P1 | `ITP-EDR-004`, clock fault and bus fault injection | `UC-EDR-001`, `UC-EDR-005` |

### 3.4 Security Requirements (ISO/SAE 21434 / UN R155 / UN R156)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-EDR-SEC-001` | Locked records shall be protected by HSM-backed MAC and a monotonic, non-rollbackable event counter; deletion, manipulation or re-ordering attempts shall be detected and reported as timestamped security events (UN R155 Annex 5 threat 21.1, ITU-T X.1380), with no exposure of private key material. | `SYS.2` / `REQ-SY-SEC-001`, `REQ-SY-SEC-003` | SEC · P1 | `ATP-EDR-004`, NVM bit-flip and counter-regression fault injection | `UC-EDR-004`, `UC-EDR-005` |
| `REQ-EDR-SEC-002` | Retrieval shall be authenticated and read-only; debug/JTAG access to the evidence store shall be disabled in production and gated by `ECU-SY-PKI` identity and `ECU-SY-BOOT` secure-boot state (UN R155 Annex 5 threat 28.2). | `SYS.2` / `REQ-SY-SEC-003` | SEC · P1 | `ITP-EDR-005`, debugger and unauthenticated-read negative suite | `UC-EDR-004` |

### 3.5 Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-EDR-DIAG-001` | Authenticated retrieval shall use UDS `0x10` extended session plus `0x29` Authentication (APCE/ACR) and `0x22` readDataByIdentifier for locked EDR evidence and chain-of-custody metadata; `0x27` SecurityAccess remains a hardened fallback for legacy workshop tooling *(ISO 14229-1:2026 retains both services)*. | `SWE.1` / `REQ-SY-DIAG-001`, `REQ-SY-DIAG-003` | ASIL-D / SEC · P1 | `ATP-EDR-005`, UDS conformance and negative-response suite | `UC-EDR-004` |
| `REQ-EDR-DIAG-002` | `0x2E`/`0x2F` writes, `0x11` ECUReset clearing locked memory and `0x14` clearDiagnosticInformation targeting locked evidence shall be rejected with NRC `0x33` (securityDenied) or `0x34` (authenticationRequired); `0x19` readDTCInformation shall expose storage-health and channel-degradation DTC `SY_EDR_STORAGE_FAULT` *(illustrative)* and receiver loss-of-communication `U0140-87` (FTB `0x87`). | `SWE.1` / `REQ-SY-DIAG-001` | ASIL-D / SEC · P1 | `ATP-EDR-005`, destructive-service rejection and DTC read | `UC-EDR-005` |

### 3.6 Configuration and Variant Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-EDR-CFG-001` | Market-specific EDR applicability, trigger thresholds, pre-crash sampling duration, optional *if recorded* channel list and event-capacity shall be CRC-protected variant calibration with last-known-good fallback; `VAR-CVAN-001` heavy-duty EDR mapping is *(assumption)*. | `DOM` / `REQ-SY-CFG-001`, `REQ-SY-CFG-004` | ASIL-D · P1 | `ATP-EDR-006`, variant matrix and NVM CRC corruption test | `UC-EDR-001`, `UC-EDR-002` |
| `REQ-EDR-CFG-002` | Trigger and timing calibration values cited in this dossier are *(illustrative)* or *(assumption)* except primary-standard values from 49 CFR 563.7/563.8 and GRSG 2021-32e; OEM freeze and type-approval mapping remain open. | `DOM` / `REQ-SY-CFG-004` | QM · P2 | `ATP-EDR-006`, calibration provenance audit | `UC-EDR-001` |

### 3.7 Interface Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-EDR-IF-001` | Vehicle dynamics and restraint channels shall be consumed over CAN FD with E2E CRC/counter/DataID and, where configured, SecOC Profile 1 `24Bit-CMAC-8Bit-FV` freshness/MAC; missing, stale or MAC-failed PDUs shall be flagged as degraded without corrupting the locked record. | `SYS.2` / `REQ-SY-IF-001` | ASIL-D · P1 | `ITP-EDR-002`, bus fault and SecOC freshness replay injector | `UC-EDR-001`, `UC-EDR-005` |
| `REQ-EDR-IF-002` | Timebase shall be supplied by `StbM`/gPTP (IEEE 802.1AS) with sync-status propagation to `ECU-SY-SOC` and `ECU-SY-VHM`; DTC and evidence-degradation status shall be reported to `ECU-SY-DEM` and diagnostic readout routed via `ECU-SY-DCM` (DoIP ISO 13400-2:2025). | `SYS.2` / `REQ-SY-IF-002` | ASIL-D · P1 | `ITP-EDR-003`, time-sync and routed diagnostic conformance | `UC-EDR-004`, `UC-EDR-005` |

### 3.8 Environmental, EMC, Thermal and Power Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-EDR-ENV-001` | The safety-island recorder shall meet UN R10 EMC and ISO 16750 / LV 124 load-dump, transient and temperature qualification; crash pulse survivability *(assumption: qualification to the OEM crash-pulse profile)* shall not erase locked evidence. | `HWE` / `REQ-SY-ENV-001` | ASIL-D · P1 | `ATP-EDR-007`, EMC, thermal and mechanical shock chamber | `UC-EDR-002`, `UC-EDR-003` |
| `REQ-EDR-ENV-002` | Independent supply hold-up *(illustrative: >= 500 ms)* and atomic dual-inverted CRC NVM commits shall preserve locked records and the monotonic counter through power loss during write; `ECU-SY-SAFE` remains authoritative on the same independent supply domain. | `HWE` / `REQ-SY-ENV-002`, `REQ-SY-ENV-004` | ASIL-D · P1 | `ITP-EDR-001`, board-level power-cut-at-write rig | `UC-EDR-003` |

---
