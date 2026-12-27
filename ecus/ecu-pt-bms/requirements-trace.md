# ECU-PT-BMS Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-bms.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-bms.md).

## 3. Mandatory Requirement Types (8 Groups, 28 Rows)

All numeric thresholds without a cited standard clause are marked *(illustrative)* or *(assumption)*. Every row traces to canonical D1 IDs from [01-powertrain-propulsion.md](../domains/01-powertrain-propulsion.md).

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-BMS-FUN-001` | `SWE.1` | `ECU-PT-BMS` shall acquire `CMU_CellV[1..N]` in mV and `CMU_CellTemp[1..M]` in deg C, verify chain CRC and packet counter, and reject implausible samples | Cell sensor is primary overcharge and runaway prevention input | ASIL-D *(illustrative)* / P0 | `REQ-PT-FUN-004`; `ECU-PT-CMU`; `ECU-PT-BMS` | `UTP-BMS-001`, `ITP-BMS-001` | `UC-BMS-01` |
| `REQ-PT-BMS-FUN-002` | `SWE.1` | `ECU-PT-BMS` shall estimate SOC, SOH and instantaneous charge/discharge power limits from cell limits, temperature and ageing model | Torque and regen arbitration depend on a single bounded energy envelope | ASIL-D *(illustrative)* / P0 | `REQ-PT-FUN-002`; `ECU-PT-VCU`; `ECU-PT-BMS` | `UTP-BMS-002`, `ATP-BMS-001` | `UC-BMS-01`, `UC-BMS-06` |
| `REQ-PT-BMS-FUN-003` | `SYS.2` / `SWE.1` | `ECU-PT-BMS` and `ECU-PT-HV-JB` shall verify HVIL continuity, insulation resistance and precharge DC-link convergence before closing main contactors | Prevents energisation into a shorted or unsafe HV bus | ASIL-D *(illustrative)* / P0 | `REQ-PT-FUN-003`; `ECU-PT-HV-JB` | `STP-BMS-002`, `ITP-BMS-002` | `UC-BMS-02` |
| `REQ-PT-BMS-FUN-004` | `SWE.1` | `ECU-PT-BMS` shall execute passive or active balancing only when all cell voltages are plausible and temperature lies inside the calibrated window *(illustrative)* | Balancing on faulty data can drive a cell out of limits | ASIL-B *(illustrative)* / P1 | `REQ-PT-FUN-004`; `ECU-PT-CMU` | `UTP-BMS-003` | `UC-BMS-06` |

### 3.2 Performance / timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-BMS-PERF-001` | `SYS.2` | Cell scan and SOC/power-limit update shall execute every 10 ms *(illustrative)* with maximum jitter 1 ms *(illustrative)* | Bounds staleness of `PT_BMS_PowerLimits` consumed at 2–10 ms by `ECU-PT-VCU` | ASIL-D *(illustrative)* / P0 | `REQ-PT-PERF-002`; `ECU-PT-BMS` | `STP-BMS-001`, `ITP-BMS-001` | `UC-BMS-01` |
| `REQ-PT-BMS-PERF-002` | `HWE` / `SWE.3` | HVIL open shall be detected by hardware interrupt within 10 ms *(illustrative)* independent of CAN FD or Ethernet scheduling | Interlock must not depend on bus load | ASIL-D *(illustrative)* / P0 | `REQ-PT-PERF-004`; `ECU-PT-BMS`; `ECU-PT-HV-JB` | `STP-BMS-002`, `ITP-BMS-002` | `UC-BMS-03` |
| `REQ-PT-BMS-PERF-003` | `SYS.2` | Isolation-fault and cell-limit violation shall reach the contactor-open safe state within 20 ms FTTI *(illustrative)* including IMD debounce and driver output | Allocation of ISO 26262 FTTI to BMS safety path | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-002`; `ECU-PT-BMS`; `ECU-PT-HV-JB` | `STP-BMS-002`, `ATP-BMS-002` | `UC-BMS-03`, `UC-BMS-04` |
| `REQ-PT-BMS-PERF-004` | `SWE.2` | Precharge shall converge DC-link voltage within 500 ms *(illustrative)* and abort on timeout; main contactors shall close only after convergence | Prevents welded or inrush-damaged contacts | ASIL-D *(illustrative)* / P0 | `REQ-PT-FUN-003`; `ECU-PT-HV-JB` | `ITP-BMS-002` | `UC-BMS-02` |

### 3.3 Safety requirements (ISO 26262 ASIL / FTTI / safe state)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-BMS-SAF-001` | `SYS.1` | Safety Goal `SG-PT-002`: HV bus shall not remain energised on isolation fault, HVIL open, contactor weld or cell overtemperature | HARA for HV shock and thermal event; ISO 26262-3:2018 scope excludes shock/fire unless directly caused by malfunctioning E/E, therefore paired with UN R100 | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-002`; `ECU-PT-BMS`; `ECU-PT-HV-JB` | `ATP-BMS-002`, `STP-BMS-002` | `UC-BMS-03`, `UC-BMS-04` |
| `REQ-PT-BMS-SAF-002` | `SYS.2` | TSR `TSR-PT-BMS-01`: contactor weld shall be detected when a commanded-open contactor voltage stays near DC-link voltage for more than 100 ms *(illustrative)*; pyrofuse path shall be available | Independent hardware separation of detection and mitigation | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-004`; `ECU-PT-HV-JB` | `STP-BMS-002`, `ITP-BMS-002` | `UC-BMS-03` |
| `REQ-PT-BMS-SAF-003` | `SWE.1` | SSR `SSR-PT-BMS-01`: every safety-related signal (`PT_BMS_PowerLimits`, `CMU_CellV`, `HVIL_State`, `IMD_Resistance`) shall be checked for E2E CRC, live counter and timeout before use | AUTOSAR E2E black-channel protection per R24-11; E2E Library alone is insufficient for ASIL-D without profile and network analysis | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-005`; `ECU-PT-BMS`; `ECU-PT-CMU` | `UTP-BMS-001`, `ITP-BMS-001` | `UC-BMS-01` |
| `REQ-PT-BMS-SAF-004` | `SWE.3` / `SWE.4` | Safety enables shall use dual-inverted storage with independent read-back and WdgM alive/logical supervision in ASIL-D runnables | Detects stuck-at and single-point faults; [AUTOSAR_FO_RS_Safety.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf) RS_SAF_31101..31103, accessed 2026-12-26 | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-006`; `ECU-PT-BMS` | `UTP-BMS-004`, `ITP-BMS-003` | `UC-BMS-02`, `UC-BMS-03` |
| `REQ-PT-BMS-SAF-005` | `SYS.1` | On any ASIL-D BMS fault the defined safe state shall be torque zero plus contactor open or active discharge, with propulsion-unavailable flag to `ECU-PT-VCU` | Matches D1 safe state and brake-system expectation | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-008`; `ECU-PT-BMS`; `ECU-PT-VCU` | `ATP-BMS-002`, `STP-BMS-002` | `UC-BMS-03`, `UC-BMS-04` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156 / SecOC / TLS)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-BMS-SEC-001` | `SYS.2` | BMS shall perform authenticated secure boot with HSM-stored keys and reject unsigned calibration or OTA images | UN R156 SUMS and ISO/SAE 21434 supply-chain integrity | SEC P0 | `REQ-PT-SEC-001`; `ECU-PT-BMS` | `STP-BMS-004`, `ITP-BMS-003` | `UC-BMS-07` |
| `REQ-PT-BMS-SEC-002` | `SWE.2` | Safety-related CAN FD frames shall carry SecOC authenticity and freshness (MAC + monotonic counter per CP R24-11) | Prevents spoofed power-limit or contactor-command frames | SEC P0 | `REQ-PT-SEC-002`; `ECU-PT-BMS`; `ECU-PT-VCU` | `ITP-BMS-003` | `UC-BMS-08` |
| `REQ-PT-BMS-SEC-003` | `SYS.2` | ISO 15118-20 charging sessions shall use TLS 1.3 with mutual X.509 authentication (`TLS_AES_256_GCM_SHA384`, `secp521r1` per [CharIN TLS guide](https://www.charin.global/media/pages/technology/knowledge-base/03858ecdca-1779802496/20260418_charin_implementation_guide_for_tls_with_iso_15118_-_avoidance_and_handling_of_wrong_implementations_-2.pdf), accessed 2026-12-26), isolated from the torque partition | ISO 15118-20 mandates TLS 1.3 mutual auth; isolation prevents TLS complexity from breaching ASIL-D FFI | SEC P0 | `REQ-PT-SEC-004`; `ECU-PT-BMS` | `STP-BMS-004`, `ITP-BMS-004` | `UC-BMS-05` |
| `REQ-PT-BMS-SEC-004` | `SWE.2` | Calibration shall not be flashable in `READY` or `HV_PRECHARGE`; failed signature or A/B activation shall roll back to last known-good slot with anti-rollback counter | UN R156 safe state and rollback | SEC P0 | `REQ-PT-SEC-005`; `ECU-PT-BMS` | `ITP-BMS-003`, `STP-BMS-004` | `UC-BMS-07` |
| `REQ-PT-BMS-SEC-005` | `SWE.2` | Authentication failure counter exceeding calibrated threshold *(illustrative)* shall cause fail-silent rejection and latch a security DTC with audit log | Contains replay or spoofing without disturbing hardware HVIL | SEC P1 | `REQ-PT-SEC-006`; `ECU-PT-BMS` | `ITP-BMS-003` | `UC-BMS-08` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-BMS-DIA-001` | `SWE.1` | BMS shall implement UDS services `0x10` DiagnosticSessionControl, `0x27` SecurityAccess, `0x22` ReadDataByIdentifier, `0x2E` WriteDataByIdentifier, `0x31` RoutineControl, `0x19` ReadDTCInformation and `0x14` ClearDiagnosticInformation per [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), accessed 2026-12-26 | Standard workshop and end-of-line access | QM / P0 | `REQ-PT-DIA-001`; `ECU-PT-BMS` | `ITP-BMS-004` | `UC-BMS-07` |
| `REQ-PT-BMS-DIA-002` | `SWE.1` | BMS shall expose DID `0xF190` VIN, `0xF195` ECU serial, `0xF18C` boot SW ID, `0xF40A` HV pack SOC and `0xF40B` cell-voltage delta *(illustrative DID allocation)* | Reuses D1 DID map with BMS-specific data | QM / P1 | `REQ-PT-DIA-002`; `ECU-PT-BMS` | `ITP-BMS-004` | `UC-BMS-07` |
| `REQ-PT-BMS-DIA-003` | `SWE.1` | RoutineIdentifier `0x0301` contactor test and `0x0302` AFE balancing test shall execute only in `SERVICE` with HV de-energised *(illustrative RID allocation)* | Prevents workshop actuation of live HV contactors | ASIL-D *(illustrative)* / P0 | `REQ-PT-DIA-003`; `ECU-PT-BMS`; `ECU-PT-HV-JB` | `ITP-BMS-004`, `STP-BMS-002` | `UC-BMS-07` |
| `REQ-PT-BMS-DIA-004` | `SYS.2` | DTCs `P0A80`, `P0AA6`, `P0A93`, `U0100`, `U0293` and `P1Axx` shall store freeze frame with DC-link voltage, cell delta, SOC and E2E counter | Field diagnosability and safety case evidence | ASIL-D *(illustrative)* / P0 | `REQ-PT-DIA-005`; `ECU-PT-BMS` | `ITP-BMS-004` | `UC-BMS-03`, `UC-BMS-07` |

### 3.6 Configuration / variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-BMS-CFG-001` | `DOM` / `SYS.1` | `VAR-CEV-001` shall select unidirectional charge, single CMU chain and passive balancing; `VAR-PSUV-001` shall enable bidirectional V2G, active balancing and expanded CMU chain | Variant-specific pack topology and charging feature set | ASIL-D *(illustrative)* / P0 | `REQ-PT-CFG-001`; `ECU-PT-BMS`; `ECU-PT-CMU` | `ATP-BMS-003`, `STP-BMS-003` | `UC-BMS-01`, `UC-BMS-05` |
| `REQ-PT-BMS-CFG-002` | `SYS.2` | Signed configuration data shall bind cell count `N`, cell chemistry lookup table, HV nominal voltage and contactor timing at secure boot | Prevents mismatched calibration across packs | ASIL-D *(illustrative)* / P0 | `REQ-PT-CFG-006`; `ECU-PT-BMS` | `STP-BMS-003`, `ITP-BMS-003` | `UC-BMS-02`, `UC-BMS-07` |
| `REQ-PT-BMS-CFG-003` | `SWE.2` | Variant mismatch between pack limits, inverter limits and `HPC-CENTRAL` energy policy shall inhibit `READY` | Single consistent energy envelope across domains | ASIL-D *(illustrative)* / P0 | `REQ-PT-CFG-006`; `ECU-PT-BMS`; `ECU-PT-VCU` | `STP-BMS-003` | `UC-BMS-02` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-BMS-IF-001` | `SWE.2` | `PT_BMS_PowerLimits` shall carry charge and discharge power in kW, pack voltage in V, SOC in percent and max cell temperature in deg C, little-endian, E2E Profile 4/1 with CRC and live counter | Matches D1 interface contract and AUTOSAR E2E transformer invocation | ASIL-D *(illustrative)* / P0 | `REQ-PT-IF-002`; `ECU-PT-BMS`; `ECU-PT-VCU` | `ITP-BMS-001`, `UTP-BMS-001` | `UC-BMS-01` |
| `REQ-PT-BMS-IF-002` | `SWE.2` | `CMU_CellV[1..N]` in mV and `CMU_CellTemp[1..M]` in deg C shall traverse the isolated serial chain with CRC, packet counter and chain-break detection *(illustrative physical layer)* | Primary HV measurement integrity | ASIL-D *(illustrative)* / P0 | `REQ-PT-IF-004`; `ECU-PT-CMU`; `ECU-PT-BMS` | `ITP-BMS-001` | `UC-BMS-01` |
| `REQ-PT-BMS-IF-003` | `SWE.2` | Contactor control and precharge enable to `ECU-PT-HV-JB` shall use a hard-wired dual-channel interface with independent read-back plus a CAN FD diagnostic mirror | Safety actuator path independent of bus arbitration | ASIL-D *(illustrative)* / P0 | `REQ-PT-FUN-003`; `ECU-PT-HV-JB` | `STP-BMS-002`, `ITP-BMS-002` | `UC-BMS-02` |
| `REQ-PT-BMS-IF-004` | `SYS.2` | ISO 15118-20 EVCC messages and charge setpoints shall cross a signed, rate-limited gateway with no direct write path to contactor drive | FFI between QM security domain and ASIL-D HV domain | ASIL-D / SEC P0 | `REQ-PT-SEC-004`; `ECU-PT-BMS` | `ITP-BMS-004` | `UC-BMS-05` |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-BMS-ENV-001` | `HWE` | BMS electronics shall withstand UN R10 07 series immunity test levels: 30 V/m ALSE over 90 percent of 20–2000 MHz and 10 V/m over 2000–6000 MHz; ISO 7637-2 pulses -75 V / +37 V / +10 V on 12 V supply per [R10r6am4e.pdf](https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf), accessed 2026-12-26 | UN R10 notes immunity levels also serve as an external environment for ISO 26262 functional safety | ASIL-D *(illustrative)* / P0 | `REQ-PT-ENV-002`; `ECU-PT-BMS` | `STP-BMS-005`, `ATP-BMS-003` | `UC-BMS-01`, `UC-BMS-03` |
| `REQ-PT-BMS-ENV-002` | `HWE` | BMS shall meet LV 124 electrical environmental classes and ISO 16750-1:2023 / ISO 16750-2:2023 general and electrical-load tests for voltage class B installations per [ISO 16750-1:2023](https://www.iso.org/standard/77578.html) and [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), accessed 2026-12-26 | Component-level environmental robustness (severity by OEM) | ASIL-D *(illustrative)* / P0 | `REQ-PT-ENV-003`; `ECU-PT-BMS` | `STP-BMS-005` | `UC-BMS-01` |
| `REQ-PT-BMS-ENV-003` | `HWE` | BMS control electronics shall remain operational during `PWR-LV-CRITICAL` cold-crank dip with hold-up capacitance and auxiliary shedding | Prevents loss of HV supervision at low supply | ASIL-D *(illustrative)* / P0 | `REQ-PT-ENV-005`; `ECU-PT-BMS` | `STP-BMS-005`, `ITP-BMS-002` | `UC-BMS-11` |
| `REQ-PT-BMS-ENV-004` | `HWE` | Pack-mounted BMS and `ECU-PT-CMU` shall maintain galvanic isolation and insulation monitoring between HV and 12 V domains; UN R100 isolation resistance requirement of 100 ohm/V for HV REESS per [ECE-TRANS-WP.29-2026-49e.pdf](https://unece.org/sites/default/files/2026-02/ECE-TRANS-WP.29-2026-49e.pdf), accessed 2026-12-26 | HV shock prevention and isolation-fault detection | ASIL-D *(illustrative)* / P0 | `REQ-PT-ENV-006`; `ECU-PT-BMS`; `ECU-PT-CMU` | `STP-BMS-005`, `ATP-BMS-003` | `UC-BMS-03` |

---
