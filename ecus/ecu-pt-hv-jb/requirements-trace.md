# ECU-PT-HV-JB Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-hv-jb.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-hv-jb.md).

## 3. Mandatory Requirement Types (8 Groups, 30 Rows)

All numeric thresholds without a cited standard clause are marked *(illustrative)* or *(assumption)*. Every row traces to canonical D1 IDs in [01-powertrain-propulsion.md](../domains/01-powertrain-propulsion.md).

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-HVJB-FUN-001` | `SYS.2` / `SWE.1` | HV-JB shall accept a dual-channel hard-wired main contactor command from `ECU-PT-BMS`, verify channel agreement and independent read-back, and energise main contactors only after precharge convergence | Prevents single-channel stuck-at closure into an uncharged DC link | ASIL-D *(illustrative)* / P0 | `REQ-PT-FUN-003`; `ECU-PT-BMS`; `ECU-PT-HV-JB` | `STP-HVJB-002`, `ITP-HVJB-001` | `UC-HVJB-01` |
| `REQ-PT-HVJB-FUN-002` | `SWE.1` | HV-JB shall decode HVIL send/return window comparator states plus redundant shunt current into one of closed, open, short-to-battery or short-to-ground, and treat every non-closed state as a contactor-open demand | Current sense alone misses send-to-return shorts [S-08] | ASIL-D *(illustrative)* / P0 | `G-09`; `REQ-PT-SAF-002`; `ECU-PT-BMS` | `STP-HVJB-001`, `ITP-HVJB-002` | `UC-HVJB-02` |
| `REQ-PT-HVJB-FUN-003` | `SWE.1` | HV-JB shall command active discharge of the DC link on any HV de-energisation demand and confirm voltage below the safe threshold | Residual HV energy is a shock hazard after contactor opening [S-11] | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-002`; `ECU-PT-MCU` | `ITP-HVJB-002`, `ATP-HVJB-002` | `UC-HVJB-05` |
| `REQ-PT-HVJB-FUN-004` | `SWE.1` | HV-JB shall publish contactor state, precharge state, HVIL state and active-discharge status on E2E-protected CAN FD with CRC, counter and timeout | BMS and MCU need confirmed HV state for torque and charge gating | ASIL-D *(illustrative)* / P0 | `REQ-PT-IF-002`; `ECU-PT-BMS`; `ECU-PT-MCU` | `ITP-HVJB-001`, `UTP-HVJB-001` | `UC-HVJB-01`, `UC-HVJB-04` |

### 3.2 Performance / timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-HVJB-PERF-001` | `HWE` / `SWE.3` | HVIL transition to hardware contactor-disable shall occur within 10 ms *(illustrative)* independent of CAN FD or Ethernet scheduling | Interlock must not depend on bus arbitration [S-08] | ASIL-D *(illustrative)* / P0 | `REQ-PT-PERF-004`; `G-09` | `STP-HVJB-001`, `ITP-HVJB-002` | `UC-HVJB-02` |
| `REQ-PT-HVJB-PERF-002` | `SYS.2` | HVIL open, isolation loss or weld detection shall lead to contactors open and active discharge complete in **<1 s** | Sourced xEV service safety guidance [S-11]; consistent with disconnect response [S-14] | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-002`; `G-09` | `ATP-HVJB-002`, `STP-HVJB-002` | `UC-HVJB-02`, `UC-HVJB-05` |
| `REQ-PT-HVJB-PERF-003` | `SWE.2` | Precharge shall converge DC-link voltage within 500 ms *(illustrative)* drive / 3 s EVSE capability and abort by 7 s overall timeout (SAE J1772, DIN, ISO 15118-2) or 10 s (ISO 15118-20) | Sourced charging precharge envelope [S-12][S-13] | ASIL-D *(illustrative)* / P0 | `REQ-PT-FUN-003`; `G-09` | `ITP-HVJB-003`, `STP-HVJB-002` | `UC-HVJB-01`, `UC-HVJB-04` |
| `REQ-PT-HVJB-PERF-004` | `SWE.3` | Contactor weld shall be declared when a commanded-open contactor voltage stays within calibrated DC-link proximity for more than 100 ms *(illustrative)* | Explicit voltage-decay weld criterion requested by `G-09` | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-004`; `G-09` | `ITP-HVJB-002`, `UTP-HVJB-003` | `UC-HVJB-03` |

### 3.3 Safety requirements (ISO 26262 ASIL / FTTI / safe state)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-HVJB-SAF-001` | `SYS.1` | Safety Goal `SG-PT-002`: HV bus shall not remain energised on HVIL open, contactor weld, isolation fault or active-discharge failure | Hazard of electric shock and arc; ISO 26262-3 excludes shock unless caused by E/E malfunction, so paired with UN R100 [S-01][S-09] | ASIL-B shock / ASIL-D contactor control *(illustrative pending OEM HARA)* / P0 | `REQ-PT-SAF-002`; `ECU-PT-BMS` | `ATP-HVJB-002`, `HAZ-HVJB-001` | `UC-HVJB-02`, `UC-HVJB-03` |
| `REQ-PT-HVJB-SAF-002` | `SYS.2` | TSR `TSR-PT-HVJB-01`: HVIL source, window comparators on send and return, and redundant shunt current sense shall be independent of MCU software and of the contactor coil drive | Reference design demonstrates hardware state recognition and redundant sensing [S-08] | ASIL-D *(illustrative)* / P0 | `G-09`; `REQ-PT-SAF-005` | `STP-HVJB-001`, `ITP-HVJB-002` | `UC-HVJB-02` |
| `REQ-PT-HVJB-SAF-003` | `SYS.2` | TSR `TSR-PT-HVJB-02`: on confirmed contactor weld, an independent pyrofuse path shall sever the HV pack connection where the variant is equipped | Independence of detection and mitigation (ISO 26262-9 Clause 5.4.9 / Table 1 composition) | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-004`; `G-09` | `STP-HVJB-002`, `ATP-HVJB-002` | `UC-HVJB-03` |
| `REQ-PT-HVJB-SAF-004` | `SWE.1` | SSR `SSR-PT-HVJB-01`: safety enable words shall be dual-inverted with independent read-back; loss of E2E, SecOC freshness or watchdog supervision shall drive contactors open | AUTOSAR safety requirements for WdgM and dual-inverted storage | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-006`; [AUTOSAR_FO_RS_Safety.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf) | `UTP-HVJB-004`, `ITP-HVJB-003` | `UC-HVJB-01`, `UC-HVJB-07` |
| `REQ-PT-HVJB-SAF-005` | `SWE.3` | Closed-state confirmation shall require both coil-current read-back and post-closure contactor voltage drop; a single-channel discrepancy shall open contactors and latch a DTC | Detects welded, stalled or unseated contacts | ASIL-D *(illustrative)* / P0 | `G-09`; `REQ-PT-SAF-005` | `UTP-HVJB-003`, `ITP-HVJB-002` | `UC-HVJB-01`, `UC-HVJB-03` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156 / SecOC)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-HVJB-SEC-001` | `SYS.2` | HV-JB shall perform authenticated secure boot with HSM-stored keys and reject unsigned contactor-calibration or OTA images | UN R156 SUMS and ISO/SAE 21434 supply-chain integrity | SEC P0 | `REQ-PT-SEC-001`; [ecu-sy-ota.md](./ecu-sy-ota.md) | `STP-HVJB-004`, `ITP-HVJB-003` | `UC-HVJB-06` |
| `REQ-PT-HVJB-SEC-002` | `SWE.2` | `PT_HVJB_ContactorState` and HVIL status CAN FD frames shall carry SecOC MAC and freshness; incoming BMS closure commands shall require SecOC plus dual hard-wired agreement | Prevents spoofed closure or state spoofing [S-18] | SEC P0 | `REQ-PT-SEC-002`; [ecu-sy-sec.md](./ecu-sy-sec.md) | `ITP-HVJB-003` | `UC-HVJB-07` |
| `REQ-PT-HVJB-SEC-003` | `SYS.2` | Pyrofuse firing and active-discharge outputs shall have no diagnostic or network write path; UDS routines cannot energise HV contactors | FFI between QM workshop access and ASIL-D actuator path | ASIL-D / SEC P0 | `REQ-PT-SEC-006` | `STP-HVJB-004`, `ITP-HVJB-004` | `UC-HVJB-06`, `UC-HVJB-07` |
| `REQ-PT-HVJB-SEC-004` | `SWE.2` | SecurityAccess `0x27` failure counter above calibrated threshold *(illustrative)* shall lock diagnostics, latch a security event and never alter hardware HVIL | UN R155 containment without creating an unsafe state | SEC P1 | `REQ-PT-SEC-006` | `ITP-HVJB-003` | `UC-HVJB-07` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-HVJB-DIA-001` | `SWE.1` | HV-JB shall implement UDS `0x10`, `0x27` SecurityAccess, `0x22`, `0x2E`, `0x31`, `0x19`, `0x14` and `0x29` Authentication where OEM PKI is deployed, distinguishing `0x27` from `0x29` per [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) | Standard workshop and end-of-line access | QM / P0 | `REQ-PT-DIA-001` | `ITP-HVJB-004` | `UC-HVJB-06` |
| `REQ-PT-HVJB-DIA-002` | `SWE.1` | HV-JB shall expose DID `0xF190` VIN, `0xF195` serial, `0xF18C` boot SW ID, `0xF40C` contactor states and `0xF40D` HVIL send/return window status *(illustrative DID allocation)* | Field diagnosability of `G-09` HVIL signals | QM / P1 | `REQ-PT-DIA-002` | `ITP-HVJB-004` | `UC-HVJB-06` |
| `REQ-PT-HVJB-DIA-003` | `SWE.1` | RID `0x0310` contactor test, `0x0311` HVIL window verification and `0x0312` weld-sense self-test shall execute only in `SERVICE` with HV de-energised and active discharge confirmed *(illustrative RID allocation)* | Prevents workshop actuation of live HV hardware | ASIL-D *(illustrative)* / P0 | `REQ-PT-DIA-003` | `ITP-HVJB-004`, `STP-HVJB-002` | `UC-HVJB-06` |
| `REQ-PT-HVJB-DIA-004` | `SYS.2` | DTCs `P0AA6`, `P1A01`, `P1A02`, `P1A03`, `U0100`, `U0293` shall store freeze frame with HVIL send/return voltages, DC-link voltage, contactor coil current and discharge state | Evidence for weld and HVIL field investigation | ASIL-D *(illustrative)* / P0 | `REQ-PT-DIA-005`; `G-09` | `ITP-HVJB-004` | `UC-HVJB-02`, `UC-HVJB-03` |

### 3.6 Configuration / variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-HVJB-CFG-001` | `DOM` / `SYS.1` | Signed configuration shall bind HV bus class, contactor count, HVIL connector count/loop resistance, precharge resistor rating and pyrofuse presence at secure boot | Variant-specific HVIL window and contactor timing | ASIL-D *(illustrative)* / P0 | `REQ-PT-CFG-001`; `G-09` | `ATP-HVJB-003`, `STP-HVJB-003` | `UC-HVJB-01`, `UC-HVJB-02` |
| `REQ-PT-HVJB-CFG-002` | `SYS.2` | HVIL window thresholds, loop current and shunt gain shall be bound to the signed harness/connector dataset and inhibited on mismatch with `ECU-PT-BMS` | Prevents wrong window thresholds across connector counts | ASIL-D *(illustrative)* / P0 | `REQ-PT-CFG-006`; `G-09` | `STP-HVJB-003`, `ITP-HVJB-002` | `UC-HVJB-02` |
| `REQ-PT-HVJB-CFG-003` | `SWE.2` | Variant mismatch between HV-JB contactor rating, BMS pack voltage and MCU DC-link rating shall inhibit `READY` | Single consistent HV envelope | ASIL-D *(illustrative)* / P0 | `REQ-PT-CFG-006` | `STP-HVJB-003` | `UC-HVJB-01` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-HVJB-IF-001` | `SWE.2` | `PT_HVJB_ContactorState` shall carry main/charge/precharge/discharge states, HVIL state and DC-link voltage in V, little-endian, E2E Profile 4 with 16-bit counter, 32-bit CRC and Data ID | Matches D1 interface contract and AUTOSAR P4 for CAN FD [S-17] | ASIL-D *(illustrative)* / P0 | `REQ-PT-IF-002`; `ECU-PT-BMS`; `ECU-PT-MCU` | `ITP-HVJB-001`, `UTP-HVJB-001` | `UC-HVJB-01` |
| `REQ-PT-HVJB-IF-002` | `HWE` / `SWE.2` | BMS-to-HV-JB closure command shall be dual-channel hard-wired with independent read-back plus CAN FD diagnostic mirror; no CAN FD frame alone may close a contactor | Hardware safety path independent of bus arbitration [S-08] | ASIL-D *(illustrative)* / P0 | `REQ-PT-FUN-003`; `ECU-PT-BMS` | `STP-HVJB-001`, `ITP-HVJB-001` | `UC-HVJB-01`, `UC-HVJB-07` |
| `REQ-PT-HVJB-IF-003` | `HWE` | HVIL send and return shall be sourced from `ECU-PT-BMS` with ~10 mA constant loop current and terminated through HV-JB and all HV connectors with break-before-make pins; window comparators on both lines plus redundant shunt current sense | Resolves `G-09` production HVIL detail [S-08] | ASIL-D *(illustrative)* / P0 | `G-09`; `ECU-PT-BMS` | `STP-HVJB-001`, `ITP-HVJB-002` | `UC-HVJB-02` |
| `REQ-PT-HVJB-IF-004` | `SYS.2` | Isolation-resistance status from BMS/IMD and charge authorisation from D6 charge controller shall cross a rate-limited, signed gateway with no direct pyrofuse or contactor-write path | FFI between QM charging policy and ASIL-D HV cut path | ASIL-D / SEC P0 | `REQ-PT-SEC-004`; `ECU-PT-BMS` | `ITP-HVJB-004` | `UC-HVJB-04` |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-HVJB-ENV-001` | `HWE` | HV-JB electronics shall withstand UN R10 07 series immunity levels (30 V/m ALSE over 90 percent of 20–2000 MHz, 10 V/m over 2000–6000 MHz) and ISO 7637-2 pulses -75 V / +37 V / +10 V on 12 V supply | UN R10 immunity forms part of the external environment for functional safety | ASIL-D *(illustrative)* / P0 | `REQ-PT-ENV-002` | `STP-HVJB-005`, `ATP-HVJB-003` | `UC-HVJB-02` |
| `REQ-PT-HVJB-ENV-002` | `HWE` | HV-JB shall meet LV 124 and ISO 16750-1:2023 / ISO 16750-2:2023 electrical and environmental loads for voltage class B installations | Component robustness; EMC tested separately to UN R10 | ASIL-D *(illustrative)* / P0 | `REQ-PT-ENV-003` | `STP-HVJB-005` | `UC-HVJB-01` |
| `REQ-PT-HVJB-ENV-003` | `HWE` | Control and contactor-disable supply shall survive `PWR-LV-CRITICAL` cold-crank dip with hold-up capacitance; pyrofuse firing energy shall have an independent reserve path | Prevents loss of HV cut capability at low supply | ASIL-D *(illustrative)* / P0 | `REQ-PT-ENV-005` | `STP-HVJB-005`, `ITP-HVJB-002` | `UC-HVJB-02`, `UC-HVJB-03` |
| `REQ-PT-HVJB-ENV-004` | `HWE` | HV-LV barrier, creepage/clearance and isolation monitoring shall satisfy 100 Ω/V DC and 500 Ω/V AC (or 500 Ω/V combined) per UN R100 and FMVSS 305 | Regulatory HV shock protection [S-09][S-10] | ASIL-D *(illustrative)* / P0 | `REQ-PT-ENV-006`; `G-09` | `STP-HVJB-005`, `ATP-HVJB-003` | `UC-HVJB-02` |
| `REQ-PT-HVJB-ENV-005` | `HWE` | Precharge resistor and contactor thermal model shall stay within rated temperature over fleet duty cycle and cold-temperature contact-resistance envelope | Open calibration item from D1 checklist #7 | ASIL-D *(illustrative)* / P1 | `REQ-PT-ENV-004` | `STP-HVJB-005` | `UC-HVJB-01` |

---
