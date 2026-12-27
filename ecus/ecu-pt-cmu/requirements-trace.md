# ECU-PT-CMU Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-cmu.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-cmu.md).

## 3. Mandatory Requirement Types (8 Groups, 26 Rows)

All numeric thresholds without a cited standard clause are marked *(illustrative)* or *(assumption)*. Traceability follows [D1 domain](../domains/01-powertrain-propulsion.md) §3 and [web-evidence](../web-evidence/01-powertrain-propulsion.md) §4 `G-01`/`G-07`.

### 3.1 Functional requirements

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-CMU-FUN-001` | The CMU shall acquire differential cell voltages and cell/module temperatures over 7–14 voltage channels and NTC GPIO inputs and publish them with 8-bit chain CRC. | `UC-CMU-01`; [S-07] AFE class | `ATP-CMU-001`, `ITP-CMU-001` | **Status**: Approved |
| `REQ-PT-CMU-FUN-002` | The CMU shall assert an AFE hardware fault pin on OV/UV/OT independently of software and chain communication. | [S-07][S-43] | `STP-CMU-002`, `ITP-CMU-002` | **Status**: Approved |
| `REQ-PT-CMU-FUN-003` | The CMU shall execute timed balancing only inside the calibrated cell-delta and temperature window and report balancing state to `ECU-PT-BMS`. | `UC-CMU-04` | `ITP-CMU-003`, `UTP-CMU-002` | **Status**: Approved |
| `REQ-PT-CMU-FUN-004` | The CMU shall maintain sleep-mode OV/UV/OT monitoring and wake the master on limit breach. | [S-07] sleep-mode monitoring; `UC-CMU-05` | `STP-CMU-005` | **Status**: Approved |

### 3.2 Performance / timing requirements

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-CMU-PERF-001` | Cell-limit violation shall be detectable within 100 ms *(sourced sample NMC OV fault <100 ms [S-42])* and reported to `ECU-PT-BMS` inside SG1 FTTI <= 800 ms [S-06]. | [S-06][S-42] | `STP-CMU-001`, `ITP-CMU-002` | **Status**: Approved |
| `REQ-PT-CMU-PERF-002` | Cell-voltage measurement total error shall not exceed ±3.9 mV after aging over 1.5–4.3 V and -40..85 deg C *(sourced AFE class)*. | [S-07] and [public cell-controller datasheet](https://www.nxp.com/docs/en/fact-sheet/MC33771C2CFS.pdf), accessed 2026-12-26 | `STP-CMU-005`, `ITP-CMU-001` | **Status**: Approved |
| `REQ-PT-CMU-PERF-003` | Isolated daisy-chain communication shall operate at 2.0 Mbps class with 8-bit CRC and loopback over up to 63 nodes *(sourced AFE class)*. | `G-07`, [S-07] | `STP-CMU-001`, `ITP-CMU-004` | **Status**: Approved |

### 3.3 Safety requirements (ISO 26262 ASIL / FTTI / safe state)

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-CMU-SAF-001` | **Safety Goal `SG-PT-CMU-001` (supports BMS SG1):** prevent thermal runaway from cell OV/UV/OC/OT; `ASIL-D` *(illustrative)*, FTTI <= 800 ms *(sourced [S-06])*, safe state balancing off and master-initiated current interrupt/contactor open. | ISO 26262-3 [S-01], [S-06]; >60 C warn / >65 C interrupt / >70 C independent HW trip [S-43] | `HAZ-CMU-001`, `ATP-CMU-002`, `STP-CMU-002` | **Status**: Approved |
| `REQ-PT-CMU-SAF-002` | **Safety Goal `SG-PT-CMU-002` (supports BMS SG2):** avoid electric shock from crash/HV insulation loss; `ASIL-B` *(illustrative)*, FTTI <= 30 ms *(sourced [S-06])*; CMU shall not command contactors and shall report isolation-relevant cell/chain faults to BMS. | [S-06][S-09][S-10] | `HAZ-CMU-002`, `STP-CMU-002` | **Status**: Approved |
| `REQ-PT-CMU-SAF-003` | Chain CRC/counter failure, open sense wire, shorted sense line, missing slave or loopback mismatch shall disable balancing and assert the highest-severity fault report to `ECU-PT-BMS`. | [S-07] internal/external fault detection | `ITP-CMU-004`, `UTP-CMU-003` | **Status**: Approved |
| `REQ-PT-CMU-SAF-004` | SEooC-FFI: CMU integrator shall implement all AFE Safety Manual assumptions and demonstrate freedom from interference between measurement, balancing and hardware fault-pin paths. | [S-07] Safety Manual caveat; ISO 26262-9:2018 Cl. 5.4.9 / Table 1 | `STP-CMU-006`, `ITP-CMU-004` | **Status**: Approved |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156 / SecOC)

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-CMU-SEC-001` | Signed chain topology, slave addressing and calibration dataset shall be bound at `ECU-PT-BMS` boot with anti-rollback under UN R156 01 series; CMU shall accept only authenticated master commands. | UN R156 01 series; `UC-CMU-07` | `STP-CMU-004`, `ITP-CMU-004` | **Status**: Approved |
| `REQ-PT-CMU-SEC-002` | Balancing or chain self-test routines tunneled by BMS shall require SecurityAccess `0x27` or Authentication `0x29` (ISO 14229-1:2026) at the master boundary and HV de-energisation. | ISO 14229-1:2026; `UC-CMU-06` | `ITP-CMU-004`, `UTP-CMU-004` | **Status**: Approved |
| `REQ-PT-CMU-SEC-003` | Any unauthenticated or freshness-failed chain command shall be rejected fail-silent with balancing disabled and no measurement suppression. | ISO/SAE 21434:2021; `REQ-PT-SEC-006` | `ITP-CMU-004` | **Status**: Approved |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-CMU-DIA-001` | Cell-level faults shall be reported to `ECU-PT-BMS` for master-owned DTC storage `P0A80` (cell voltage delta / replace battery pack), `P0AA6` (HV isolation fault), `P0A93` (thermal management performance) and `U0293` (lost comm with CMU chain). | SAE J2012:202509 [S-26], ISO 15031-6 [S-27], [ecu-pt-bms.md](./ecu-pt-bms.md) §7 | `ITP-CMU-003`, `ATP-CMU-004` | **Status**: Approved |
| `REQ-PT-CMU-DIA-002` | CMU-local manufacturer-specific codes `P1A81` cell OV, `P1A82` sense wire open and `P1A83` daisy-chain CRC/counter fault *(illustrative)* shall be exposed through BMS UDS proxy with freeze frame. | `UC-CMU-03` *(illustrative)* | `ITP-CMU-003`, `ITP-CMU-004` | **Status**: Approved |
| `REQ-PT-CMU-DIA-003` | UDS `0x19`, `0x22` DID `0xF40B` (cell voltage/temperature vector) and `0x31` RID `0x0302` (chain loopback self-test) shall be reachable via `ECU-PT-BMS` DoIP/CAN FD gateway. | ISO 14229-1:2026, ISO 13400; [ecu-pt-bms.md](./ecu-pt-bms.md) §7 | `ITP-CMU-004` | **Status**: Approved |

### 3.6 Configuration / variant requirements

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-CMU-CFG-001` | Slave count and channel map shall be derived from pack series cell count divided by 7–14 AFE channels per device and verified by chain loopback at boot. | `G-07`, [S-07] | `STP-CMU-004`, `ATP-CMU-003` | **Status**: Approved |
| `REQ-PT-CMU-CFG-002` | Cell chemistry thresholds (`OV_mV`, `UV_mV`, `DerateStart_degC`, `Interrupt_degC`, `HWTrip_degC`, balancing window) shall come from a signed pack-chemistry dataset; mismatched dataset shall inhibit `READY`. | [S-42] sample NMC thresholds *(illustrative)* | `STP-CMU-004`, `ITP-CMU-004` | **Status**: Approved |
| `REQ-PT-CMU-CFG-003` | Passive-only or active balancing topology shall be variant-bound; active balancing current limit is *(assumption)* and disabled where hardware is passive. | `UC-CMU-04` | `STP-CMU-004` | **Status**: Approved |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-CMU-IF-001` | Cell voltage/temperature frames shall use isolated differential daisy-chain serial at 2.0 Mbps class with 8-bit CRC, device addressing and 48-bit *(sourced class)* message framing; big-endian within frame *(assumption)*. | `G-07`, [S-07] and [public cell-controller datasheet](https://www.nxp.com/docs/en/fact-sheet/MC33771C2CFS.pdf), accessed 2026-12-26 | `ITP-CMU-001` | **Status**: Approved |
| `REQ-PT-CMU-IF-002` | CMU shall expose `CMU_CellV[1..N]` in mV, `CMU_CellTemp[1..M]` in deg C, balancing bitmask and AFE fault flags to `ECU-PT-BMS`; CAN FD is used **only** by the BMS master to VCU/TMS with E2E Profile 4/11. | `G-07`, D1 §6 | `ITP-CMU-001`, `ITP-CMU-003` | **Status**: Approved |
| `REQ-PT-CMU-IF-003` | Hardware fault-pin output shall be wired to the BMS/HV-JB independent safety path without MCU software arbitration. | [S-07][S-43] | `STP-CMU-002`, `STP-CMU-006` | **Status**: Approved |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-CMU-ENV-001` | The CMU/AFE and isolated daisy chain shall survive pack-level UN R10 EMC and ISO 7637-2 transients on the LV side with galvanic barrier intact. | UN R10 [S-50]; ISO 16750 excludes EMC | `STP-CMU-005` | **Status**: Approved |
| `REQ-PT-CMU-ENV-002` | Cell-voltage measurement accuracy ±3.9 mV *(sourced)* shall hold over -40..85 deg C and after aging; local thermal derate above 60 deg C *(sourced [S-43] warning class)*. | [S-07][S-43] | `STP-CMU-005`, `ITP-CMU-001` | **Status**: Approved |
| `REQ-PT-CMU-ENV-003` | Sleep-mode current shall support pack quiescent targets with AFE OV/UV/OT monitoring active; pack-side supply transient up to 75 V for 14-channel class *(sourced)*. | [S-07] datasheet class | `STP-CMU-005` | **Status**: Approved |

---
