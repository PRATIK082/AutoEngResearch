# ECU-PT-HV-JB ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-hv-jb.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-hv-jb.md).

# ECU-PT-HV-JB — High-Voltage Junction Box / PDU Controller Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-PT-HV-JB` · **Canonical name:** High-Voltage Junction Box / PDU Controller · **Domain:** `D1 — Powertrain & Propulsion` · **Layer:** `01d` living engineering handbook  
**Baseline:** [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) row `DERIVED` — `EDGE-LOCAL` / `S32K3 + HV contactor driver` / `CAN FD, HVIL` / `ASIL-D` / `EDGE`  
**Parent derivation:** [01-powertrain-propulsion.md](../domains/01-powertrain-propulsion.md) · **Web evidence:** [01-powertrain-propulsion.md](../web-evidence/01-powertrain-propulsion.md) (gap `G-09` resolved here) · **Protocol:** [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · **Decomposition rules:** [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)  
**Diagram rules:** [ADR-005-mermaid-and-sysml-v2-diagram-standard.md](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) (only `flowchart`, `sequenceDiagram`, `stateDiagram-v2`; quoted ASCII labels; no HTML breaks)  
**Date / evidence access:** 2026-12-26 · **V-Model gate status:** `**Status**: Approved` for `DOM`..`SWE.4` subject to OEM HARA/TARA, HVIL electrical design and contactor-weld calibration sign-off *(assumption)*  
**Companion dossiers:** [ecu-pt-bms.md](./ecu-pt-bms.md) (HVIL source, isolation and power limits), [ecu-pt-mcu.md](./ecu-pt-mcu.md) (DC-link load and active discharge), [ecu-sy-ota.md](./ecu-sy-ota.md) (signed updates), [ecu-sy-sec.md](./ecu-sy-sec.md) (key management)

---

## 1. ECU Working Concept, Placement and Envelope

`ECU-PT-HV-JB` is the high-voltage junction box / power distribution unit controller of the electrified powertrain. It hosts the main positive/negative HV contactors, the DC charge contactors, the precharge contactor and resistor, the active-discharge path, HVIL loop termination and supervision electronics, current shunts and a pyrofuse driver. It executes contactor commands from [ECU-PT-BMS](./ecu-pt-bms.md) over a hard-wired dual-channel safety interface with independent read-back, mirrors contactor state and fault evidence over CAN FD, and enforces an independent hardware HVIL and weld-containment path so that a software fault or bus outage cannot keep the HV bus energised.

**Working concept in one paragraph.** After secure boot and contactor self-test in `HV_DEENERGISED`, the HV-JB validates the HVIL send/return window and redundant shunt current, insulation-resistance status from the BMS/IMD, and the dual-channel command pair from the BMS. On `IG_ON` or plug-in charge it closes the precharge contactor, monitors DC-link voltage convergence against pack voltage, and only then permits main or charge contactor closure; a convergence timeout aborts precharge and opens all contactors. While energised, the HV-JB continuously monitors HVIL continuity, contactor coil current and post-command contactor voltage decay. If a commanded-open contactor remains at near DC-link voltage beyond the calibrated weld window *(illustrative 100 ms)*, or if HVIL opens, shunts disagree or insulation drops below the regulatory floor, it asserts hardware contactor open, requests active discharge of the DC link to a safe voltage in **<1 s** *(sourced [S-11])*, fires the pyrofuse on a weld or crash-isolation path where equipped, and reports DTC/freeze-frame evidence. Charging and drive contactor states are published on E2E-protected CAN FD to `ECU-PT-BMS`, `ECU-PT-MCU` and the charge-port controller; no Ethernet or SOME/IP message can close or hold a contactor.

### 1.1 Placement gate G1–G5 decision for `ECU-PT-HV-JB`

| Gate | Criterion (from [architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md), applied in [D1 domain](../domains/01-powertrain-propulsion.md)) | Assessment for `ECU-PT-HV-JB` | Placement consequence |
|---|---|---|---|
| `G1` | Hard real-time / ASIL-D loop with short FTTI or HV isolation consequence | **Triggered.** HVIL open, contactor weld and isolation fault have direct electric-shock and arc consequence; HVIL and coil-disable must be hardware-driven, not bus-scheduled | Retain on `EDGE-LOCAL` safety MCU with lockstep core, independent window comparators, shunt sense, external watchdog and hold-up supply |
| `G2` | Regional I/O with 50–300 ms tolerance *(illustrative)*, QM/ASIL-B | **Not triggered** for contactor/HVIL core; applies to cabin service-disconnect tell-tale routed through `ZCU-RL` | No migration of contactor drive or HVIL to a zone controller |
| `G3` | Cross-domain optimisation needing vehicle-wide state | **Partially triggered** for charge handoff with D6 `ECU-EN-OBC` / `ECU-EN-CCM` | `HPC-CENTRAL` may request charge scheduling; HV-JB retains local interlock authority and last-safe fallback |
| `G4` | Shared / split logic with supervisor | **Triggered.** `ECU-PT-BMS` owns HVIL source, IMD and power limits while HV-JB owns contactor actuators, precharge and weld detection | Explicit BMS↔HV-JB contract: BMS source and logic, HV-JB dual independent supervision and pyrofuse; FFI by hardware separation |
| `G5` | Certified algorithm or supplier IP reuse requiring stable MCU and toolchain | **Triggered.** Contactor driver ASIC, pyrofuse firing qualification and window-comparator analogue front end are fixed-platform certified items | Keep stable AUTOSAR CP R24-11 `EDGE-LOCAL` toolchain; isolate diagnostic/EVCC gateway from the ASIL-D contactor partition |

### 1.2 Host, SoC class, stack and envelopes

| Attribute | Baseline / derivation | Notes |
|---|---|---|
| Host | `EDGE-LOCAL`, pack- or PDU-mounted HV enclosure with LV/HV galvanic barrier | Baseline catalogue; directly connected to BMS hard-wired safety interface, HV pack, DC link and `ECU-PT-MCU` |
| SoC class | `S32K3` 32-bit lockstep automotive MCU + HV contactor driver + HSM *(illustrative selection from catalogue)* | Independent analogue window comparators and shunt amplifier outside MCU software control; pyrofuse driver on dedicated supply |
| Stack | AUTOSAR Classic Platform R24-11, CAN FD (PT-CAN) with E2E Profile 4/11 and SecOC, UDS on DoCAN/DoIP, HVIL hard-wired loop | CP E2E Library and SecOC per [AUTOSAR_CP_SWS_E2ELibrary.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) and [AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf), accessed 2026-12-26 |
| HVIL electrical envelope *(sourced [S-08])* | 12 V LV input stepped to 5 V loop LDO; ~10 mA constant loop current; 200 Ω load for four HV connectors; modified window comparators with 1.67 V lower / 3.33 V upper reference in the reference design; redundant shunt current sense; break-before-make HVIL pins | Reference-design values are for a 4-connector 200 Ω loop; production thresholds are OEM-calibrated to connector count and harness resistance *(illustrative)* |
| Power / thermal envelope | 12 V nominal LV supply, 9–16 V functional range *(illustrative)*; coil and control 6–18 W steady, 45–70 W peak during coil inrush *(assumption)*; operating -40..+85 deg C board, contactor ambient up to +105 deg C *(illustrative)* | Cold-crank hold-up per `PWR-LV-CRITICAL`; standby current aligned with ~100 µA buck class [S-48]; HV-LV isolation per UN R100 [S-09] and FMVSS 305 [S-10] |
| Memory / CPU budget | 2–4 MB Flash, 256–512 KB RAM *(assumption)*; ASIL-D task set <= 60 percent CPU load at 2 ms safety cycle *(assumption)*; A/B OTA slot headroom 10–30 percent *(assumption)* | Static allocation only; pyrofuse and contactor-disable latch outside scheduler |

### 1.3 Variant applicability

Variants follow [01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md) and D1 allocation:

| Variant | `ECU-PT-HV-JB` configuration *(assumption)* | Active SWC set and calibration |
|---|---|---|
| `VAR-CEV-001` (Compact EV) | 400 V class single HV pack, 2 main contactors + precharge, 1 DC charge pair, no pyrofuse *(illustrative)* | `ContactorDrv_SW`, `PrechargeSup_SW`, `HvilGuard_SW`; `PyroGuard_SW` limited to weld detection and active-discharge request |
| `VAR-PSUV-001` (Premium SUV) | 800 V class HV bus, dual main + charge contactors, pyrofuse, 6–8 HVIL loop connectors *(illustrative)* | All 4 SWCs active; higher HI-pot and creepage, dual redundant shunt channels, bidirectional DC charge handoff |
| `VAR-CVAN-001` (Commercial van) | Fleet high-cycle duty, depot DC charging, reinforced precharge resistor thermal model and 24 V LV option *(illustrative)* | All 4 SWCs active; extended weld-cycle counter and contactor endurance logging for service diagnostics |

**Trace:** `REQ-PT-FUN-003`, `REQ-PT-SAF-004`, `REQ-PT-PERF-004`, `REQ-PT-ENV-006`, `UC-PT-02`, `UC-PT-07`, `UC-PT-13`; gap `G-09`.

---

## 2. Use-Case Catalogue (`UC-HVJB-01..07`)

| Use case | Actor | Trigger | Precondition | Postcondition | Safe state | Trace |
|---|---|---|---|---|---|---|
| `UC-HVJB-01` Precharge and main-contactor closure | `ECU-PT-BMS`, driver `IG_ON` | Valid dual-channel closure command | HVIL closed; IMD resistance above limit; DC link discharged; no blocking DTC | Precharge completes, DC-link convergence confirmed, main contactors closed and read-back matches | Precharge abort, all contactors open, `P1A02` | `UC-PT-02`; `REQ-PT-HVJB-FUN-001`, `REQ-PT-HVJB-PERF-003` |
| `UC-HVJB-02` HVIL open or short containment | HV connectors, service disconnect | Send/return window violation or shunt disagreement | HV bus energised or energising | Contactors open and active discharge started within sourced <1 s bound [S-11] | All contactors open, active discharge on, tell-tale | `UC-PT-02`, `UC-PT-13`; `REQ-PT-HVJB-SAF-002`, `REQ-PT-HVJB-IF-003` |
| `UC-HVJB-03` Contactor weld detection and pyrofuse isolation | Contactor voltage sense | Commanded-open contactor voltage near DC link beyond debounce *(illustrative 100 ms)* | Weld criterion calibrated; pyrofuse supply healthy | Weld DTC latched, pyrofuse fired where present, propulsion unavailable | Independent pyrofuse open + active discharge | `UC-PT-13`; `REQ-PT-HVJB-SAF-003` (gap `G-09`) |
| `UC-HVJB-04` DC charge contactor handoff | `ECU-PT-BMS`, `ECU-EN-OBC`, EVSE | Plug-in and ISO 15118-20 charge authorisation | Charge HVIL closed; insulation OK; charge precharge converged | Charge contactors closed; charge limits mirrored to BMS | Charge contactors open, discharge through EVSE/OBC per `S-12` |
| `UC-HVJB-05` Active discharge and safe-voltage confirmation | `ECU-PT-MCU`, `ECU-PT-BMS` | HV de-energisation request or fault | Discharge switch and DC-link voltage sense healthy | DC link discharged below safe threshold within <1 s [S-11] | Discharge inhibited only on verified sensor fault with dual fault evidence |
| `UC-HVJB-06` Workshop diagnostics and HV-de-energised routines | Authorised tester | UDS `0x10 0x03`, `0x27`, `0x31` | HV de-energised and discharge confirmed; SecurityAccess passed | DID/RID readout, contactor test, weld-sense self-test | Abort routine and keep contactors open on any HVIL or voltage anomaly |
| `UC-HVJB-07` Cyber incident containment on CAN FD or diagnostic link | Security monitor, gateway | SecOC freshness failure, spoofed contactor command, brute-force `0x27` | HSM keys and Freshness Manager provisioned | Fail-silent command rejection and security DTC; never close contactors from network alone | All contactors open; hardware interlock unaffected |

---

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

## 4. V-Model Chain (`DOM` → `SWE.4`) with Paired `ATP` / `STP` / `ITP` / `UTP`

Status gates follow the Spec Kit + v-model ID schema (`REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP`) in [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md); local toolchain configuration is referenced only as plain code (`spec-kit-v-model` v0.7.2, `.specify/`, `.opencode/`, `Task.md`, `docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`) and is never linked from published Markdown.

| Level | Artifact / ID | Requirement or design statement | Traced REQ IDs | Paired test artifact | Verification focus | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-HVJB-001` | HV junction box shall safely connect, isolate and disconnect the HV RESS and DC link under drive, charge and service; UN R100, FMVSS 305, UN R10 | `REQ-PT-HVJB-SAF-001`, `REQ-PT-HVJB-ENV-001`, `REQ-PT-HVJB-ENV-004` | `ATP-HVJB-003` | Regulatory conformance and scope completeness | **Status**: Approved |
| `SYS.1` | `SYS1-HVJB-001` | Safety Goal `SG-PT-002`: HV bus shall not remain energised on HVIL open, contactor weld, isolation fault or discharge failure; driver warning on HV fault | `REQ-PT-HVJB-SAF-001`, `REQ-PT-HVJB-PERF-002` | `ATP-HVJB-002` | HARA coverage, FTTI, safe state | **Status**: Approved |
| `SYS.1` | `SYS1-HVJB-002` | Vehicle-level HV energisation and charging contactor function shall enforce BMS-sourced HVIL, dual-channel command and signed variant binding before HV closure | `REQ-PT-HVJB-FUN-001`, `REQ-PT-HVJB-CFG-001`, `REQ-PT-HVJB-SEC-001` | `ATP-HVJB-001` | Use-case and security-goal validation | **Status**: Approved |
| `HAZ` | `HAZ-HVJB-001` | Hazards: electric shock on connector unplug, arc on precharge into shorted DC link, inability to disconnect welded contactor, residual HV after shutdown; ISO 26262-3 scope boundary paired with UN R100 | `REQ-PT-HVJB-SAF-001`, `REQ-PT-HVJB-SAF-002`, `REQ-PT-HVJB-SAF-003` | `ATP-HVJB-002` | Hazard analysis and safety-goal derivation | **Status**: Approved |
| `SYS.2` | `SYS2-HVJB-001` | Allocate BMS-sourced HVIL loop with send/return window comparators and redundant shunt current to `ECU-PT-HV-JB` hardware; HVIL-to-contactor-disable <10 ms *(illustrative)* | `REQ-PT-HVJB-FUN-002`, `REQ-PT-HVJB-PERF-001`, `REQ-PT-HVJB-IF-003` | `STP-HVJB-001` | HVIL fault-injection matrix, FFI boundary | **Status**: Approved |
| `SYS.2` | `SYS2-HVJB-002` | Allocate precharge supervision, contactor voltage-decay weld detection, pyrofuse and active discharge with <1 s total de-energisation [S-11] | `REQ-PT-HVJB-FUN-001`, `REQ-PT-HVJB-PERF-002`, `REQ-PT-HVJB-PERF-004` | `STP-HVJB-002` | Precharge and weld bench injection | **Status**: Approved |
| `SYS.2` | `SYS2-HVJB-003` | Bind signed HVIL loop/contactor/precharge variant dataset at boot; inhibit closure on BMS/HV-JB/MCU mismatch | `REQ-PT-HVJB-CFG-001`..`003` | `STP-HVJB-003` | Variant matrix and signature tests | **Status**: Approved |
| `SYS.2` | `SYS2-HVJB-004` | Terminate charge-authorisation and diagnostic security outside the contactor safety loop; SecOC on CAN FD with HSM key storage | `REQ-PT-HVJB-SEC-001`..`004` | `STP-HVJB-004` | TARA, SecOC freshness, restricted routine tests | **Status**: Approved |
| `HWE` | `HWE-HVJB-001` | Dual-channel contactor driver with coil-current read-back, contactor voltage sense, window comparators, shunt amplifier, hardware disable latch, pyrofuse driver, discharge switch, external watchdog, hold-up supply and HV-LV isolation | `REQ-PT-HVJB-PERF-001`, `REQ-PT-HVJB-IF-002`, `REQ-PT-HVJB-IF-003`, `REQ-PT-HVJB-ENV-003`, `REQ-PT-HVJB-ENV-004` | `STP-HVJB-005` | FMEDA, EMC, LV 124/ISO 16750, HI-pot, HVIL loop test | **Status**: Approved |
| `SWE.1` | `SWE1-HVJB-001` | Software safety requirements: E2E CRC/counter/timeout check, dual-inverted safety enable, HVIL four-state decoding, weld debounce and Dem reporting | `REQ-PT-HVJB-FUN-004`, `REQ-PT-HVJB-SAF-004`, `REQ-PT-HVJB-SAF-005` | `ITP-HVJB-001`, `UTP-HVJB-001` | SSR bidirectional trace and E2E fault injection | **Status**: Approved |
| `SWE.2` | `SWE2-HVJB-001` | Partition 4 SWCs on AUTOSAR CP R24-11: `ContactorDrv_SW`, `PrechargeSup_SW`, `HvilGuard_SW`, `PyroGuard_SW`; RTE/VFB, E2E Transformer, SecOC, WdgM, Dem/DCM, FiM | `REQ-PT-HVJB-SAF-004`, `REQ-PT-HVJB-SEC-002`, `REQ-PT-HVJB-IF-001` | `ITP-HVJB-003` | FFI, CPU/WCET budget, WdgM supervision | **Status**: Approved |
| `SWE.3` | `SWE3-HVJB-001` | Module design: `ContactorCmd_Run`, `ReadbackSup_Run`, `Precharge_Run`, `Discharge_Run`, `HvilDecode_Run`, `WeldDetect_Run`, `PyroFire_Run`, `DiagServ_Run` with state machines and error codes | `REQ-PT-HVJB-PERF-003`, `REQ-PT-HVJB-PERF-004`, `REQ-PT-HVJB-DIA-003` | `UTP-HVJB-002`, `UTP-HVJB-003` | Control-flow, debounce and boundary values | **Status**: Approved |
| `SWE.4` | `SWE4-HVJB-001` | Code-level patterns: static allocation, bounded loops, MISRA C:2025 / CERT C, dual-inverted enable words, E2E return-code validation before use, Dem event reporting, no dynamic memory in ASIL-D partition | `REQ-PT-HVJB-SAF-004`, `REQ-PT-HVJB-SEC-004` | `UTP-HVJB-004` | Unit test MC/DC, static analysis, compiler warnings | **Status**: Approved |

**Bidirectional closure:** `ATP` verifies `DOM`/`SYS.1`/`HAZ` against regulation and HARA; `STP` verifies `SYS.2`/`HWE` allocation, HVIL electrical design and safety mechanisms; `ITP` verifies `SWE.1`/`SWE.2` integration, E2E, SecOC and UDS; `UTP` verifies `SWE.3`/`SWE.4` runnables and defensive code.

**Implements**: `REQ-PT-HVJB-FUN-001..004`, `REQ-PT-HVJB-PERF-001..004`, `REQ-PT-HVJB-SAF-001..005`, `REQ-PT-HVJB-SEC-001..004`, `REQ-PT-HVJB-DIA-001..004`, `REQ-PT-HVJB-CFG-001..003`, `REQ-PT-HVJB-IF-001..004`, `REQ-PT-HVJB-ENV-001..005` at their respective ASPICE 4.1 / ISO 26262 levels.

```mermaid
flowchart LR
    DOM["DOM HVJB 001"] --> SYS1["SYS1 HVJB 001"]
    SYS1 --> HAZ["HAZ HVJB 001"]
    HAZ --> SYS2["SYS2 HVJB 001 to 004"]
    SYS2 --> HWE["HWE HVJB 001"]
    SYS2 --> SWE1["SWE1 HVJB 001"]
    SWE1 --> SWE2["SWE2 HVJB 001"]
    SWE2 --> SWE3["SWE3 HVJB 001"]
    SWE3 --> SWE4["SWE4 HVJB 001"]
    ATP["ATP HVJB 001 to 003"] -. verifies .-> HAZ
    STP["STP HVJB 001 to 005"] -. verifies .-> HWE
    ITP["ITP HVJB 001 to 004"] -. verifies .-> SWE2
    UTP["UTP HVJB 001 to 004"] -. verifies .-> SWE4
```

---

## 5. ECU Context and Software Architecture

**Diagram 1 — Functional and block architecture.**

```mermaid
flowchart TD
    BMS["ECU PT BMS HVIL source and command master"] -->|"Dual hard wired command and 5 V 10 mA HVIL loop"| HJB["ECU PT HV JB"]
    BMS -->|"CAN FD E2E and SecOC mirror"| HJB
    HJB --> MAIN["Main positive and negative contactors"]
    HJB --> PRE["Precharge contactor and resistor"]
    HJB --> CHG["DC charge contactors"]
    HJB --> DIS["Active discharge switch and sense"]
    HJB --> PYRO["Pyrofuse firing path"]
    PACK["HV RESS pack"] --> MAIN
    PACK --> PRE
    PACK --> PYRO
    MAIN --> DC["HV DC link"]
    PRE --> DC
    CHG --> DC
    DIS --> DC
    DC --> MCU["ECU PT MCU and inverter DC link"]
    DC --> OBC["ECU EN OBC and charge port"]
    LOOP["HV connectors service disconnect"] -->|"Break before make HVIL pins"| HJB
    HJB -->|"CAN FD E2E contactor HVIL weld status"| BMS
    HJB -->|"CAN FD E2E HV state"| MCU
    ZCU["ZCU RL tell tale gateway"] -. "QM status mirror only" .-> HJB
```

**Diagram 2 — Power and signal path with redundancy topology.**

```mermaid
flowchart LR
    subgraph SAFETY["Independent hardware safety path"]
      SEND["BMS 12 V to 5 V LDO and 10 mA constant source"] --> WIN["Send and return window comparators"]
      WIN --> SHUNT["Redundant shunt current sense"]
      SHUNT --> GATE["Hardware contactor disable AND gate"]
      VDEC["Contactor voltage decay sense"] --> WELD["Weld comparator and debounce"]
      WELD --> PYRO["Independent pyrofuse driver"]
    end
    subgraph CONTROL["ASIL D MCU and CP R24 11"]
      CDRV["ContactorDrv_SW"] --> PCHG["PrechargeSup_SW"]
      HVIL["HvilGuard_SW"] --> CDRV
      PYRG["PyroGuard_SW"] --> CDRV
      CAN["CAN FD E2E and SecOC"] --> CDRV
    end
    GATE -->|"Hardware disable overrides MCU"| COIL["Dual channel coil drivers with read back"]
    CDRV --> COIL
    COIL --> CONT["Main charge and precharge contactors"]
    CONT --> VDEC
    PYRO --> FUSE["Pyrofuse in pack trunk"]
    WIN --> HVIL
    SHUNT --> HVIL
    VDEC --> PYRG
```

**Diagram 3 — Operating-mode state machine.**

```mermaid
stateDiagram-v2
  state "HV_DEENERGISED" as HV_DEENERGISED
  state "HVIL_CHECK" as HVIL_CHECK
  state "PRECHARGE" as PRECHARGE
  state "ENERGISED_DRIVE" as ENERGISED_DRIVE
  state "ENERGISED_CHARGE" as ENERGISED_CHARGE
  state "ACTIVE_DISCHARGE" as ACTIVE_DISCHARGE
  state "WELD_CONTAINMENT" as WELD_CONTAINMENT
  state "SERVICE" as SERVICE
  [*] --> HV_DEENERGISED
  HV_DEENERGISED --> HVIL_CHECK: "Boot self test and closed HVIL window"
  HVIL_CHECK --> PRECHARGE: "Dual command and IMD OK"
  PRECHARGE --> ENERGISED_DRIVE: "DC link convergence and main closure confirmed"
  PRECHARGE --> ENERGISED_CHARGE: "Charge command and convergence confirmed"
  ENERGISED_DRIVE --> ACTIVE_DISCHARGE: "IG_OFF or fault"
  ENERGISED_CHARGE --> ACTIVE_DISCHARGE: "Charge stop or fault"
  ENERGISED_DRIVE --> WELD_CONTAINMENT: "Contactor weld confirmed"
  ENERGISED_CHARGE --> WELD_CONTAINMENT: "Contactor weld confirmed"
  ACTIVE_DISCHARGE --> HV_DEENERGISED: "DC link below safe threshold"
  WELD_CONTAINMENT --> HV_DEENERGISED: "Pyrofuse fired and discharge confirmed"
  HVIL_CHECK --> HV_DEENERGISED: "HVIL open or short or variant mismatch"
  PRECHARGE --> ACTIVE_DISCHARGE: "Convergence timeout"
  HV_DEENERGISED --> SERVICE: "UDS session and discharge confirmed"
  SERVICE --> HV_DEENERGISED: "Routines complete or reset"
```

**Software partitioning and interfaces (`SWE2-HVJB-001`).**

| SWC ID | Role | Partition | Principal ports / services | Scheduling *(illustrative)* |
|---|---|---|---|---|
| `SWC-PT-HVJB-HVIL` | `HvilGuard_SW` | ASIL-D CP safety partition | `HVIL_Send_Window`, `HVIL_Return_Window`, `HVIL_Shunt_mA`, `HVIL_State`, hardware `Disable_Req` | 2 ms runnable + hardware interrupt |
| `SWC-PT-HVJB-CDRV` | `ContactorDrv_SW` | ASIL-D CP safety partition | Dual BMS command, `Coil_I_Readback_A`, `Contactor_V_V`, `PT_HVJB_ContactorState` | 2 ms runnable |
| `SWC-PT-HVJB-PCHG` | `PrechargeSup_SW` | ASIL-D CP safety partition | `Precharge_En`, `V_Pack_V`, `V_DCLink_V`, `Discharge_Req`, `Precharge_R_Therm` | 2 ms runnable + 10 ms thermal |
| `SWC-PT-HVJB-PYRO` | `PyroGuard_SW` | ASIL-D CP safety partition + independent hardware latch | `Weld_Debounce_ms`, `Pyro_Fire_Req`, `IMD_Status`, `SafeState_Latch` | 2 ms runnable + hardware weld comparator |

---

## 6. Per-SWC Design (4 SWCs)

### 6.1 `SWC-PT-HVJB-HVIL` — `HvilGuard_SW` (HVIL Decode and Containment)

**Role (ASIL-D *(illustrative)*):** Decodes the BMS-sourced HVIL loop from send and return window comparators plus redundant shunt current into closed, open, short-to-battery or short-to-ground, and asserts hardware contactor disable on any non-closed state. Traces `REQ-PT-HVJB-FUN-002`, `REQ-PT-HVJB-PERF-001`, `REQ-PT-HVJB-SAF-002`, `REQ-PT-HVJB-IF-003` (gap `G-09`).

**Diagram 4 — Block architecture.**

```mermaid
flowchart LR
    SEND["HVIL Send window 2 bit"] --> DEC["Four state decode logic"]
    RET["HVIL Return window 2 bit"] --> DEC
    SH["Redundant shunt current sense"] --> PLAUS["Cross check differential voltage vs loop current"]
    DEC --> PLAUS
    PLAUS -->|"Closed and consistent"| OK["HVIL Closed flag"]
    PLAUS -->|"Open short to batt or short to gnd"| HW["Hardware disable latch"]
    HW --> CDRV["ContactorDrv_SW and coil drivers"]
    HW --> DIS["PrechargeSup_SW active discharge"]
    HW --> DEM["Dem event P0AA6 or U0293"]
    CFG["Signed loop resistance and connector count"] --> DEC
```

**Diagram 5 — Decision flowchart with fail-safe branch.**

```mermaid
flowchart TD
    START["2 ms HVIL supervision tick"] --> WIN{"Send above upper and return in window"}
    WIN -- "No" --> FS["Assert hardware contactor disable and active discharge"]
    WIN -- "Yes" --> CUR{"Shunt current within calibrated loop band"}
    CUR -- "No" --> FS
    CUR -- "Yes" --> DIFF{"V send minus V return equals load drop"}
    DIFF -- "No" --> FS
    DIFF -- "Yes" --> SHORT{"Short to battery or short to ground bits active"}
    SHORT -- "Yes" --> FS
    SHORT -- "No" --> OK["Publish HVIL_Closed and permit command gate"]
    FS --> DTC["Latch P0AA6 or P1A03 with HVIL freeze frame"]
```

**Diagram 6 — Interaction sequence.**

```mermaid
sequenceDiagram
    participant BMS as "ECU PT BMS HVIL source"
    participant CNCT as "HV connectors and service disconnect"
    participant WIN as "Window comparators and shunt"
    participant HVIL as "HvilGuard_SW"
    participant HW as "Hardware disable latch"
    participant CDRV as "ContactorDrv_SW"
    BMS->>CNCT: "5 V 10 mA constant current loop"
    CNCT->>WIN: "HVIL Send and Return voltages"
    WIN->>HVIL: "4 window bits and shunt current"
    HVIL->>HVIL: "Four state decode and plausibility"
    HVIL-->>BMS: "CAN FD E2E HVIL_State"
    alt Connector unplug or short detected
      CNCT-->>WIN: "Window violation before HV pins separate"
      WIN->>HW: "Hardware fault bit bypassing MCU"
      HW->>CDRV: "Force all coil outputs off"
      HVIL->>BMS: "HVIL not closed and discharge request"
    end
```

**Diagram 7 — State view.**

```mermaid
stateDiagram-v2
  state "INIT" as INIT
  state "CLOSED_OK" as CLOSED_OK
  state "OPEN_FAULT" as OPEN_FAULT
  state "SHORT_FAULT" as SHORT_FAULT
  state "DISABLE_LATCHED" as DISABLE_LATCHED
  [*] --> INIT
  INIT --> CLOSED_OK: "Window and shunt within signed loop dataset"
  INIT --> DISABLE_LATCHED: "Loop open or mismatch at boot"
  CLOSED_OK --> OPEN_FAULT: "Open connection detected"
  CLOSED_OK --> SHORT_FAULT: "Short to battery or ground or send return short"
  OPEN_FAULT --> DISABLE_LATCHED: "Hardware disable asserted"
  SHORT_FAULT --> DISABLE_LATCHED: "Hardware disable asserted"
  DISABLE_LATCHED --> INIT: "Diagnosed reset in SERVICE with HVIL restored"
```

**Inputs / outputs, scheduling and calibration (`MOD-HVJB-001`).**

| Item | Detail |
|---|---|
| Inputs | `HVIL_Send_Higher/Lower`, `HVIL_Return_Higher/Lower`, `HVIL_Shunt_mA`, signed loop resistance and connector count, `IMD_Status` |
| Outputs | `HVIL_State`, `HW_Disable_Req`, `ActiveDischarge_Req`, Dem `P0AA6`/`P1A03` and freeze frame |
| Scheduling | `TASK_SAFETY_2MS` 2 ms *(illustrative)*; hardware comparator path independent of CPU |
| Calibration *(illustrative)* | Loop current ~10 mA, 5 V LDO, 200 Ω four-connector load [S-08]; window thresholds calibrated per connector count; shunt current band; debounce <10 ms |
| Failure modes and DTC/UDS | Open connector, short-to-battery, short-to-ground, send-to-return short, shunt drift → contactor open + active discharge; `0x22` DID `0xF40D`, `0x19`/`0x14`, RID `0x0311` in `SERVICE` |

### 6.2 `SWC-PT-HVJB-CDRV` — `ContactorDrv_SW` (Dual-Channel Contactor Drive and Read-Back)

**Role (ASIL-D *(illustrative)*):** Enforces dual-channel BMS command agreement, precharge-before-main sequencing, coil-current and voltage read-back, and independent contactor-open assertion on any disagreement. Traces `REQ-PT-HVJB-FUN-001`, `REQ-PT-HVJB-SAF-004`, `REQ-PT-HVJB-IF-002`.

**Diagram 8 — Block architecture.**

```mermaid
flowchart LR
    CMD1["BMS hard wired command channel A"] --> AGR["Dual channel agreement and E2E gate"]
    CMD2["BMS hard wired command channel B"] --> AGR
    CANM["CAN FD mirror and SecOC status"] --> AGR
    AGR --> SEQ["Precharge before main sequencer"]
    PCH["PrechargeSup_SW convergence"] --> SEQ
    HVIL["HvilGuard_SW closed flag"] --> SEQ
    SEQ --> DRV["Dual coil driver with dual inverted enable"]
    DRV --> CONT["Main and charge contactors"]
    READ["Coil current and contactor voltage read back"] --> MON["Independent read back monitor"]
    CONT --> READ
    MON -- "Mismatch" --> OPEN["Force open and latch DTC"]
    MON -- "Match" --> PUB["Publish PT_HVJB_ContactorState"]
```

**Diagram 9 — Decision flowchart with fail-safe branch.**

```mermaid
flowchart TD
    START["Contactor command tick 2 ms"] --> HVIL{"HVIL closed and no hardware disable"}
    HVIL -- "No" --> OPEN["Open all contactors and request discharge"]
    HVIL -- "Yes" --> AGR{"Channel A equals channel B and SecOC valid"}
    AGR -- "No" --> OPEN
    AGR -- "Yes" --> PRE{"Precharge converged"}
    PRE -- "No" --> HOLD["Keep main open precharge only if not timed out"]
    HOLD --> TMO{"Precharge timeout"}
    TMO -- "Yes" --> OPEN
    TMO -- "No" --> START
    PRE -- "Yes" --> DRV["Energise main with dual inverted enable"]
    DRV --> RB{"Coil current and voltage drop match expected"}
    RB -- "No" --> OPEN
    RB -- "Yes" --> PUB["Confirm closed and publish E2E state"]
```

**Diagram 10 — Interaction sequence.**

```mermaid
sequenceDiagram
    participant BMS as "ECU PT BMS"
    participant CDRV as "ContactorDrv_SW"
    participant PCHG as "PrechargeSup_SW"
    participant HW as "Dual coil drivers"
    participant CONT as "Main contactors"
    BMS->>CDRV: "Dual hard wired closure request"
    CDRV->>PCHG: "Precharge enable request"
    PCHG-->>CDRV: "DC link convergence confirmed"
    CDRV->>HW: "Dual inverted enable words and coil PWM"
    HW->>CONT: "Energise coils"
    CONT-->>HW: "Coil current and contact voltage feedback"
    HW-->>CDRV: "Read back match"
    CDRV-->>BMS: "CAN FD E2E PT_HVJB_ContactorState closed"
    alt Read back mismatch or channel divergence
      CDRV->>HW: "Force dual channel open"
      CDRV-->>BMS: "Contactor fault and discharge request"
    end
```

**Diagram 11 — State view.**

```mermaid
stateDiagram-v2
  state "OPEN" as OPEN
  state "PRECHARGING" as PRECHARGING
  state "CLOSE_PENDING" as CLOSE_PENDING
  state "CLOSED" as CLOSED
  state "OPENING" as OPENING
  state "WELD_LOCKOUT" as WELD_LOCKOUT
  [*] --> OPEN
  OPEN --> PRECHARGING: "Dual command and HVIL closed"
  PRECHARGING --> CLOSE_PENDING: "DC link converged"
  PRECHARGING --> OPENING: "Timeout or HVIL open"
  CLOSE_PENDING --> CLOSED: "Coil and voltage read back match"
  CLOSE_PENDING --> OPENING: "Read back mismatch"
  CLOSED --> OPENING: "IG OFF or fault or pyro containment"
  OPENING --> OPEN: "Voltage decay below weld threshold"
  OPENING --> WELD_LOCKOUT: "Voltage stays near DC link beyond debounce"
  WELD_LOCKOUT --> OPEN: "Pyrofuse fired and diagnosed reset in SERVICE"
```

**Inputs / outputs, scheduling and calibration (`MOD-HVJB-002`).**

| Item | Detail |
|---|---|
| Inputs | Dual hard-wired BMS closure channels, SecOC/CAN FD mirror, `Precharge_Converged`, `HVIL_Closed`, coil current, contactor voltage, DC-link voltage |
| Outputs | `Contactor_Drv_A/B`, `Dual_Enable_Word`, `PT_HVJB_ContactorState`, Dem `P1A02`/`U0100`/`U0293` |
| Scheduling | `TASK_SAFETY_2MS` 2 ms *(illustrative)*; coil inrush current profile bounded by hardware current limit |
| Calibration *(illustrative)* | Convergence delta voltage, precharge timeout 500 ms drive / 3 s EVSE capability [S-12], coil hold PWM, read-back tolerance, weld debounce 100 ms |
| Failure modes and DTC/UDS | Channel divergence, coil open/short, stuck contactor, precharge timeout → open all contactors; `0x22` DID `0xF40C`, `0x31` RID `0x0310` only in `SERVICE` with HV de-energised |

### 6.3 `SWC-PT-HVJB-PCHG` — `PrechargeSup_SW` (Precharge, Discharge and Thermal Supervision)

**Role (ASIL-D *(illustrative)*):** Controls the precharge contactor and resistor, verifies DC-link convergence before main closure, and commands/verifies active discharge of the DC link within the sourced <1 s bound. Traces `REQ-PT-HVJB-FUN-003`, `REQ-PT-HVJB-PERF-002`, `REQ-PT-HVJB-PERF-003`, `REQ-PT-HVJB-ENV-005`.

**Diagram 12 — Block architecture.**

```mermaid
flowchart LR
    VPK["Pack voltage from BMS"] --> CMP["Convergence comparator"]
    VDC["DC link voltage sense"] --> CMP
    TMR["Precharge timeout timer"] --> CMP
    CMP --> PREL["Precharge relay control"]
    CMP --> ABT["Abort and discharge request"]
    DIS["Discharge switch command"] --> MON["Voltage decay monitor"]
    VDC --> MON
    RTH["Precharge resistor thermal model"] --> DER["Duty cycle and retry inhibit"]
    ABT --> DIS
    MON --> RPT["Discharge confirmed flag"]
```

**Diagram 13 — Decision flowchart with fail-safe branch.**

```mermaid
flowchart TD
    START["Precharge or discharge cycle request"] --> ISO{"Isolation and HVIL OK"}
    ISO -- "No" --> FS["Abort precharge and command active discharge"]
    ISO -- "Yes" --> CONV{"DC link within convergence band before timeout"}
    CONV -- "No" --> TMO{"Timeout elapsed or resistor over temperature"}
    TMO -- "No" --> START
    TMO -- "Yes" --> FS
    CONV -- "Yes" --> MAIN["Permit main closure"]
    FS --> DIS["Enable discharge switch and monitor decay"]
    DIS --> SAFE{"DC link below safe voltage within 1 s"}
    SAFE -- "No" --> ESC["Escalate fault and block READY"]
    SAFE -- "Yes" --> DONE["Report discharge confirmed"]
```

**Diagram 14 — Interaction sequence.**

```mermaid
sequenceDiagram
    participant BMS as "ECU PT BMS"
    participant PCHG as "PrechargeSup_SW"
    participant PRE as "Precharge contactor and resistor"
    participant DC as "HV DC link capacitance"
    participant DIS as "Active discharge switch"
    BMS->>PCHG: "Precharge enable with pack voltage"
    PCHG->>PRE: "Close precharge contactor"
    PRE->>DC: "Charge DC link through resistor"
    DC-->>PCHG: "DC link voltage feedback"
    PCHG-->>BMS: "Convergence confirmed within calibrated timeout"
    alt Timeout or isolation fault
      PCHG->>PRE: "Open precharge contactor"
      PCHG->>DIS: "Enable active discharge"
      DC-->>PCHG: "Voltage below safe threshold within 1 s"
      PCHG-->>BMS: "Discharge confirmed and P1A02"
    end
```

**Diagram 15 — State view.**

```mermaid
stateDiagram-v2
  state "IDLE" as IDLE
  state "PRECHARGING" as PRECHARGING
  state "CONVERGED" as CONVERGED
  state "DISCHARGING" as DISCHARGING
  state "DISCHARGED" as DISCHARGED
  state "THERMAL_INHIBIT" as THERMAL_INHIBIT
  [*] --> IDLE
  IDLE --> PRECHARGING: "Valid request and resistor within thermal budget"
  PRECHARGING --> CONVERGED: "DC link convergence before timeout"
  PRECHARGING --> DISCHARGING: "Timeout or fault"
  PRECHARGING --> THERMAL_INHIBIT: "Resistor over temperature"
  CONVERGED --> DISCHARGING: "De energisation command"
  DISCHARGING --> DISCHARGED: "Voltage below safe threshold"
  DISCHARGED --> IDLE: "Ready for next cycle"
  THERMAL_INHIBIT --> IDLE: "Cool down and retry count within limit"
```

**Inputs / outputs, scheduling and calibration (`MOD-HVJB-003`).**

| Item | Detail |
|---|---|
| Inputs | `V_Pack_V`, `V_DCLink_V`, `Precharge_En`, `HVIL_Closed`, `IMD_Status`, precharge resistor temperature estimate |
| Outputs | `Precharge_Relay_Cmd`, `Discharge_Switch_Cmd`, `Precharge_Converged`, `Discharge_Confirmed`, Dem `P1A02`/`P1A03` |
| Scheduling | `TASK_SAFETY_2MS` 2 ms *(illustrative)*; resistor thermal model 10 ms *(illustrative)* |
| Calibration *(illustrative)* | Drive precharge timeout 500 ms, EVSE capability 3 s and overall 7 s / 10 s [S-12][S-13], convergence band, safe discharge voltage, resistor thermal time constant |
| Failure modes and DTC/UDS | Precharge timeout, resistor overload, discharge switch stuck open → abort and propulsion unavailable; `0x19`/`0x22`, RID `0x0310`/`0x0312` in `SERVICE` |

### 6.4 `SWC-PT-HVJB-PYRO` — `PyroGuard_SW` (Weld Detection, Pyrofuse and Safe-State Latch)

**Role (ASIL-D *(illustrative)*):** Detects contactor weld from commanded-open contactor voltage decay, latches the minimum-risk state, and commands the independent pyrofuse path where equipped. Traces `REQ-PT-HVJB-SAF-003`, `REQ-PT-HVJB-PERF-004`, `REQ-PT-HVJB-SAF-005` (gap `G-09`).

**Diagram 16 — Block architecture.**

```mermaid
flowchart LR
    OPENCMD["Commanded open state"] --> WELD["Voltage decay and weld debounce"]
    VCONT["Contactor terminal voltage"] --> WELD
    VDC["DC link voltage"] --> WELD
    WELD -->|"Weld confirmed"| LATCH["Safe state latch"]
    PYROEN["Variant pyrofuse present"] --> FIRE["Independent pyrofuse driver"]
    LATCH --> FIRE
    LATCH --> DIS["Active discharge request"]
    LATCH --> RPT["Weld DTC P1A01 and propulsion unavailable"]
    IMD["ISOLATION FAULT OR CRASH SIGNAL"] --> LATCH
```

**Diagram 17 — Decision flowchart with fail-safe branch.**

```mermaid
flowchart TD
    START["Post open monitoring tick"] --> CMD{"Contactor commanded open"}
    CMD -- "No" --> NORM["Continue normal supervision"]
    CMD -- "Yes" --> DEC{"Voltage decayed below threshold"}
    DEC -- "Yes" --> OK["Open confirmed"]
    DEC -- "No" --> TMR{"Near DC link for over weld debounce"}
    TMR -- "No" --> START
    TMR -- "Yes" --> WELD["Latch weld fault and P1A01"]
    WELD --> PYRO{"Pyrofuse equipped and reserve energy OK"}
    PYRO -- "Yes" --> FIRE["Fire pyrofuse and confirm trunk open"]
    PYRO -- "No" --> DIS["Active discharge and inhibit READY"]
    FIRE --> DIS
    DIS --> SAFE["Propulsion unavailable to BMS and VCU"]
```

**Diagram 18 — Interaction sequence.**

```mermaid
sequenceDiagram
    participant CDRV as "ContactorDrv_SW"
    participant PYRG as "PyroGuard_SW"
    participant SENSE as "Contactor voltage and DC link sense"
    participant PYRO as "Independent pyrofuse driver"
    participant BMS as "ECU PT BMS"
    CDRV->>PYRG: "Commanded open transition"
    SENSE->>PYRG: "Contactor terminal voltage and DC link voltage"
    PYRG->>PYRG: "Voltage decay weld debounce"
    alt Weld detected beyond debounce
      PYRG->>PYRO: "Fire pyrofuse on independent reserve supply"
      PYRO-->>PYRG: "Firing current and trunk isolation feedback"
      PYRG->>BMS: "CAN FD E2E weld contained and propulsion unavailable"
      PYRG->>PYRG: "Report P1A01 freeze frame"
    else Voltage decayed normally
      PYRG-->>CDRV: "Open confirmed"
    end
```

**Diagram 19 — State view.**

```mermaid
stateDiagram-v2
  state "ARMED" as ARMED
  state "MONITOR_OPEN" as MONITOR_OPEN
  state "OPEN_CONFIRMED" as OPEN_CONFIRMED
  state "WELD_CONTAINMENT" as WELD_CONTAINMENT
  state "LOCKED_OUT" as LOCKED_OUT
  [*] --> ARMED
  ARMED --> MONITOR_OPEN: "Contactor open command issued"
  MONITOR_OPEN --> OPEN_CONFIRMED: "Voltage decay below threshold"
  MONITOR_OPEN --> WELD_CONTAINMENT: "Near DC link beyond weld debounce"
  WELD_CONTAINMENT --> LOCKED_OUT: "Pyrofuse fired or discharge confirmed"
  OPEN_CONFIRMED --> ARMED: "Next closure cycle"
  LOCKED_OUT --> ARMED: "Hardware replacement and authorised SERVICE reset"
```

**Inputs / outputs, scheduling and calibration (`MOD-HVJB-004`).**

| Item | Detail |
|---|---|
| Inputs | `Contactor_Cmd_State`, `V_Contactor_V`, `V_DCLink_V`, `Weld_Debounce_ms`, `Pyro_Equipped`, `IMD_Status`, crash signal via hard-wired safety line |
| Outputs | `Pyro_Fire_Req`, `SafeState_Latch`, `ActiveDischarge_Req`, Dem `P1A01` freeze frame, `Propulsion_Unavailable` |
| Scheduling | `TASK_SAFETY_2MS` 2 ms *(illustrative)*; weld comparator and pyrofuse firing path hardware-backed |
| Calibration *(illustrative)* | Weld voltage proximity band, weld debounce 100 ms [G-09], pyrofuse firing current and reserve-energy hold time, crash hard-wired assertion threshold *(OEM-specific)* |
| Failure modes and DTC/UDS | Welded main or charge contactor, pyrofuse driver open, reserve supply depleted → active discharge and propulsion unavailable; `0x19`/`0x14`, `0x27` SecurityAccess, RID `0x0312` in `SERVICE` |

### 6.5 MISRA C:2025 / CERT C-oriented SWE.4 pattern (`UTP-HVJB-004`)

```c
#include <stdint.h>
#include "Dem.h"
#include "HvilGuard_SW.h"

/* Dual-inverted safety enable and E2E return-code discipline (SWE4-HVJB-001). */
static uint16_t hv_enable_pos = 0x5A5AU;
static uint16_t hv_enable_inv = 0xA5A5U;

uint8_t HvilGuard_Evaluate(const uint8_t send_win, const uint8_t ret_win,
                           const uint16_t shunt_ma, uint8_t *const hw_disable)
{
    uint8_t rc = 0U;
    if ((hw_disable == NULL) || (send_win > 3U) || (ret_win > 3U)) {
        return 1U; /* Fail-safe: caller treats non-zero as disable. */
    }
    /* Explicit return-value checks are mandatory per AUTOSAR E2E guidance. */
    if ((send_win != 3U) || (ret_win != 1U) || (shunt_ma < 8000U) || (shunt_ma > 12000U)) {
        hv_enable_pos = 0x0000U;
        hv_enable_inv = 0xFFFFU;
        *hw_disable = 1U;
        (void)Dem_SetEventStatus(DEM_E_HVIL_OPEN_OR_SHORT, DEM_EVENT_STATUS_FAILED);
        rc = 1U;
    } else if ((hv_enable_pos != 0x5A5AU) || (hv_enable_inv != 0xA5A5U)) {
        *hw_disable = 1U;
        rc = 1U;
    } else {
        *hw_disable = 0U;
    }
    return rc;
}
```

*Static-analysis notes:* no dynamic allocation, bounded branches, explicit `NULL` check (CERT C EXP34-C), explicit oversized-value guard (CERT C INT30-C), dual-inverted enable read-back (MISRA C:2025 directional safety pattern), and `Dem_SetEventStatus` return deliberately ignored only for the non-safety reporting path with documented deviation *(assumption)*. Window bit encoding (send == 3, return == 1 for closed) follows the 2-bit window comparator decoding of the sourced HVIL reference design and must be bound to the signed harness dataset [S-08].

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC | Condition | Detection SWC | Safe state | UDS service / DID / RID |
|---|---|---|---|---|
| `P0AA6` | HVIL open, short-to-battery, short-to-ground or shunt disagreement | `HvilGuard_SW` | All contactors open + active discharge <1 s | `0x19`, `0x22` DID `0xF40D`, `0x14` |
| `P1A01` | Contactor weld >100 ms *(illustrative)* after open command | `PyroGuard_SW` | Pyrofuse fired + propulsion unavailable + discharge | `0x19`, RID `0x0312` in `SERVICE` |
| `P1A02` | Precharge timeout / DC-link non-convergence | `PrechargeSup_SW`, `ContactorDrv_SW` | Precharge abort, all contactors open | `0x19`, `0x31` RID `0x0310` |
| `P1A03` | Active discharge failure or residual HV voltage | `PrechargeSup_SW`, `HvilGuard_SW` | Inhibit `READY`, repeat discharge, tell-tale | `0x19`, `0x22` |
| `U0100` | Lost communication with `ECU-PT-BMS` | `ContactorDrv_SW` | No closure from CAN FD alone; open all contactors | `0x19`, freeze frame |
| `U0293` | SecOC/E2E freshness or CRC failure on safety frames | `ContactorDrv_SW`, `HvilGuard_SW` | Fail-silent rejection, contactors open | `0x19`, `0x27` SecurityAccess |
| `P1A20` | Diagnostic authentication or SecurityAccess failure *(illustrative)* | `PyroGuard_SW` | Diagnostic lockout; hardware HVIL unaffected | `0x27` vs `0x29` per [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) |

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **E2E profile payload budget (`G-09` alignment):** per [AUTOSAR E2E Protocol Specification](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), Profile 4 carries a **12-byte header** (16-bit length, 16-bit counter, 32-bit CRC `0xF4ACFB13`, 32-bit explicit Data ID), so a 64-byte CAN FD PDU leaves at most 52 bytes of user data before SecOC MAC/freshness and never fits an 8-byte Classic CAN or LIN frame; Profile 11 carries **2 bytes** (8-bit CRC-8-SAE J1850 plus 4-bit counter and 4-bit Data ID nibble in NIBBLE/BOTH mode), leaving 6 user bytes in an 8-byte frame; Profile 5 carries **3 bytes** (16-bit CRC `0x1021`, 8-bit counter, implicit 16-bit Data ID), leaving 5 user bytes in an 8-byte frame. Profile selection by PDU length is therefore mandatory; E2E is detection-only and requires consumer-side `MaxDeltaCounter` and timeout supervision (`VLP-012`).
1. **Gap `G-09` resolution — HVIL source, loop electrical design and weld criterion.** The D1 web-evidence ledger records that HVIL generation and monitoring is typically battery/BMS-centred and calls for explicit HVIL source, loop current, window thresholds, contactor voltage-decay weld criterion and active-discharge verification time. This dossier resolves each item: (a) source is `ECU-PT-BMS` with 12 V input stepped to a 5 V loop LDO and ~10 mA constant-current generator; (b) 200 Ω load for four HV connectors with break-before-make HVIL pins [S-08]; (c) modified window comparators on both HVIL-Send and HVIL-Return with 1.67 V / 3.33 V references in the cited reference design, plus redundant shunt current sensing to catch send-to-return shorts that current sensing alone misses [S-08]; (d) contactor weld declared when commanded-open contactor voltage stays near DC-link for >100 ms *(illustrative)*; (e) active discharge completes in **<1 s** [S-11], with EV disconnect contactor response <=100 ms and state E/F fault <=5 s [S-14]. Production window thresholds remain OEM-calibrated to connector count and harness resistance and are carried in the open calibration ledger.
2. **ISO 26262 scope boundary and mixed safety goals.** [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) does not address electric shock, fire or energy release unless directly caused by malfunctioning safety-related E/E systems, so the HV-JB safety case combines ISO 26262 for contactor/HVIL control with UN R100 [S-09] and FMVSS 305 [S-10] for shock, isolation and thermal propagation. Published MCU-level BMS examples distinguish thermal-runaway ASIL-D / FTTI <=800 ms from electric-shock ASIL-B / FTTI <=30 ms [S-06]; the catalog's blanket ASIL-D must therefore be read as *(illustrative pending OEM HARA)* and decomposed per safety goal via ISO 26262-9 Clause 5.4.9 / Table 1.
3. **Regulatory isolation and charging response times.** UN R100 [2024/1955] §5.1.3 and FMVSS 305 S5.3(a) require 100 Ω/V DC and 500 Ω/V AC isolation [S-09][S-10]. NLR analysis of SAE J1772:2024-01, IEC 61851-23:2023-12, DIN SPEC 70121, ISO 15118-2 and ISO 15118-20 gives 3 s EVSE precharge capability, 7 s overall timeout for DIN/ISO 15118-2/SAE J1772 and 10 s for ISO 15118-20 [S-12]; these are seconds-scale charging requirements, not millisecond torque-loop requirements.
4. **AUTOSAR E2E and SecOC caveats.** AUTOSAR R24-11 E2E Profile 4 (16-bit length/counter, 32-bit CRC 0xF4ACFB13, 32-bit Data ID) and Profile 11 (4-bit counter, 8-bit CRC-8-SAE J1850) are payload-dependent choices; E2E and SecOC are optional features, and the E2E Library alone is insufficient without network-level error-detection analysis and explicit SWC return-code checks [S-17][S-46][S-18]. `SWE4-HVJB-001` enforces explicit return-code handling and per-PDU profile binding.
5. **Cross-ECU note on gap `G-02` (FIC production integration).** The `ECU-PT-FIC` standalone ASIL-D injector controller in the catalogue is contradicted by production integration of injector/ignition pre-drivers, supplies and CAN FD into the homologated ECM/PCM [S-32][S-34][S-35]; `G-02` is treated in full in the fuel-supply dossier [ecu-pt-fuel.md](./ecu-pt-fuel.md) and owned by the `ECU-PT-FIC` dossier. The HV-JB has no direct injector or fuel-pump safety interface; fuel-cut requests remain under ECM/PCM and VCU authority.
6. **Open calibration and verification ledger.** `HVIL_Loop_mA`, `HVIL_Lower_V`, `HVIL_Upper_V`, `HVIL_Shunt_Band_mA`, `Weld_VDelta_V`, `Weld_Debounce_ms`, `Precharge_Timeout_ms`, `Discharge_Confirm_V`, `Contactor_Coil_Hold_Duty`, `Resistor_Thermal_Tau`, `Pyro_Reserve_Energy_J` and `Auth_Fail_Threshold` are OEM-, connector- and contactor-supplier-specific *(illustrative)* and require signed dataset sign-off, HIL fault injection and UN R100/UN R10 test evidence before production `**Status**: Approved` release.

---

## References

All sources accessed **2026-12-26**:

1. ISO 26262-3:2018, Road vehicles — Functional safety — Part 3: Concept phase — https://www.iso.org/standard/68385.html (accessed 2026-12-26)
2. ISO 26262-9:2018, ASIL-oriented and safety-oriented analyses — https://www.iso.org/standard/68391.html (accessed 2026-12-26)
3. ISO 14229-1:2026, Unified diagnostic services (UDS) — Part 1: Application layer — https://www.iso.org/standard/87962.html (accessed 2026-12-26)
4. ISO 16750-1:2023 and ISO 16750-2:2023, Environmental conditions and testing — https://www.iso.org/standard/77578.html and https://www.iso.org/standard/76119.html (accessed 2026-12-26)
5. ISO/SAE 21434:2021, Road vehicles — Cybersecurity engineering — https://www.iso.org/standard/70918.html (accessed 2026-12-26)
6. UNECE, UN Regulation No. 100 [2024/1955], electric power train safety — https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ%3AL_202401955 (accessed 2026-12-26)
7. UNECE, UN Regulation No. 10, 07 series amendment 4 — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf (accessed 2026-12-26)
8. UNECE, UN R155 / UN R156 01 series, cybersecurity and software updates — https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf (accessed 2026-12-26)
9. 49 CFR §571.305, FMVSS 305 electric-powered vehicles electrical shock protection — https://www.ecfr.gov/current/title-49/section-571.305 (accessed 2026-12-26)
10. Automotive High-Voltage Interlock Loop (HVIL) Reference Design, TIDA-020069 / TIDUF61 — https://www.ti.com/lit/ug/tiduf61/tiduf61.pdf and https://www.ti.com/tool/TIDA-020069 (accessed 2026-12-26)
11. ASE, Electrified Propulsion Vehicles (xEV) High-Voltage Electrical Safety Standards, 2025-01-14 — https://ase.com/wp-content/uploads/ASE_xEV_Electrical_Safety_Standards_Industry.pdf (accessed 2026-12-26)
12. National Renewable Energy Laboratory, Quantifying Time to Charge (FY25 OSTI 95535, 2025-07-16) — https://docs.nlr.gov/docs/fy25osti/95535.pdf (accessed 2026-12-26)
13. SAE J1772:2024-01, Electric Vehicle and Plug-in Hybrid Electric Vehicle Conductive Charge Coupler — https://www.sae.org/standards/j1772_202401-sae-electric-vehicle-plug-hybrid-electric-vehicle-conductive-charge-coupler (accessed 2026-12-26)
14. ISO 15118-20:2022, Vehicle-to-grid communication interface, 2nd generation — https://www.iso.org/standard/77845.html (accessed 2026-12-26)
15. SAE J2012_202509, Diagnostic Trouble Code Definitions — https://www.sae.org/standards/j2012_202509-diagnostic-trouble-code-definitions (accessed 2026-12-26)
16. AUTOSAR FO R24-11, E2E Protocol Specification — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf (accessed 2026-12-26)
17. AUTOSAR CP R24-11, Specification of SW-C End-to-End Communication Protection Library — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf (accessed 2026-12-26)
18. AUTOSAR CP R24-11, Specification of Secure Onboard Communication — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
19. AUTOSAR FO R24-11, Safety Requirements for Classic and Adaptive Platform — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf (accessed 2026-12-26)
20. Analog Devices, Improve Your Automotive ECU Design with a Low-IQ Buck Converter — https://www.analog.com/media/en/reference-design-documentation/design-notes/ds54-improve-your-automotive-ecu-design-with-a-low-iq-buck-converter.pdf (accessed 2026-12-26)
21. VDA QMC, Automotive SPICE Process Assessment / Reference Model Version 4.1 — https://vda-qmc.de/wp-content/uploads/2026/09/Automotive-SPICE-PAM-v41.pdf (accessed 2026-12-26)

