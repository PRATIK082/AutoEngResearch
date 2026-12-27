# ECU-PT-BMS ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-bms.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-bms.md).

# ECU-PT-BMS — Battery Management System (Master) Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-PT-BMS` · **Domain:** `D1 — Powertrain & Propulsion` · **Layer:** `01d` living engineering handbook  
**Baseline:** [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) row `USER-03` — `EDGE-LOCAL` / `AURIX / S32K3` / `CAN FD, ISO 15118 gate, UDS` / `ASIL-D` / `EDGE`  
**Parent derivation:** [01-powertrain-propulsion.md](../domains/01-powertrain-propulsion.md) · **Protocol:** [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · **Decomposition rules:** [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)  
**Diagram rules:** [ADR-005-mermaid-and-sysml-v2-diagram-standard.md](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) (only `flowchart`, `sequenceDiagram`, `stateDiagram-v2`; quoted ASCII labels; no HTML breaks)  
**Date / evidence access:** 2026-12-26 · **V-Model gate status:** `**Status**: Approved` for `DOM`..`SWE.4` chains subject to OEM HARA confirmation *(assumption)*

---

## 1. ECU Working Concept, Placement and Envelope

`ECU-PT-BMS` is the ASIL-D master controller of the high-voltage (HV) rechargeable electrical energy storage system (RESS). It aggregates cell voltage and temperature measurements from `n` pack-mounted slave `ECU-PT-CMU` units over an isolated serial chain, estimates state of charge (SOC), state of health (SOH) and charge/discharge power limits, supervises insulation resistance and the high-voltage interlock loop (HVIL), commands main/precharge contactors through `ECU-PT-HV-JB`, and publishes E2E-protected power limits to `ECU-PT-VCU` and `ECU-PT-MCU`. Charging energy negotiation is gated through an ISO 15118-20 security boundary that never has direct write access to the contactor-drive safety path.

**Working concept in one paragraph.** After secure boot and signed variant binding, the master verifies daisy-chain integrity, cell plausibility, HVIL continuity and insulation resistance. On a driver `IG_ON` or charging-plug event it commands precharge in `ECU-PT-HV-JB`, checks DC-link convergence before main-contactor closure, and only then asserts `READY`. During drive and charge, periodic 10 ms *(illustrative)* tasks update SOC/SOH and instantaneous power limits; a 2 ms *(illustrative)* hard-interrupt safety path monitors HVIL, IMD and cell-limit violations and drives the contactors open plus active discharge if the FTTI expires. Thermal and balancing tasks derate power and request coolant flow from `ECU-PT-TMS`. Any loss of E2E freshness, authentication or supervision triggers the defined safe state: torque zero request to `ECU-PT-VCU`, contactors open, active discharge enabled, propulsion-unavailable flag emitted.

### 1.1 Placement gate G1–G5 decision for `ECU-PT-BMS`

| Gate | Criterion (from [architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md), applied in [D1 domain](../domains/01-powertrain-propulsion.md)) | Assessment for `ECU-PT-BMS` | Placement consequence |
|---|---|---|---|
| `G1` | Hard real-time / ASIL-D loop with sub-20 ms FTTI *(illustrative)* or HV isolation consequence | **Triggered.** Cell overvoltage, isolation fault and HVIL open have direct HV and thermal-runaway consequence; hardware HVIL interrupt must not depend on bus scheduling | Retain on `EDGE-LOCAL` safety MCU with independent supply, external watchdog, hardware contactor-disable path and dedicated HVIL/IMD inputs |
| `G2` | Regional I/O with 50–300 ms tolerance *(illustrative)*, QM/ASIL-B | **Not triggered** for master core; applies to coolant pump/valve actuators delegated to `ZCU` / `ECU-PT-TMS` | No migration of master to zone controller |
| `G3` | Cross-domain optimisation needing vehicle-wide state | **Partially triggered** for energy/thermal policy only | `HPC-CENTRAL` may advise charge/thermal targets; BMS retains final ASIL-D limiting authority and local fallback |
| `G4` | Shared / split logic with supervisor | **Triggered** for charging gateway: `EVCC` / ISO 15118-20 TLS terminates outside the safety island | `EDGE` master plus `SHARED` supervision by `ECU-PT-HV-JB` and independent IMD/pyrofuse hardware; no Ethernet in the contactor safety loop |
| `G5` | Certified algorithm or supplier IP reuse requiring stable MCU and toolchain | **Triggered** for coulomb-counting + Kalman SOC estimator and AFE driver certified on fixed CP toolchain | Keep estimator and AFE drivers on stable AUTOSAR CP R24-11 `EDGE-LOCAL` platform; isolate `TLS` stack in a separate non-ASIL partition |

### 1.2 Host, SoC class, stack and envelopes

| Attribute | Baseline / derivation | Notes |
|---|---|---|
| Host | `EDGE-LOCAL`, pack-mounted master board with isolated LV/HV barrier | Baseline catalogue; directly connected to `ECU-PT-CMU` chain and `ECU-PT-HV-JB` |
| SoC class | `AURIX / S32K3` 32-bit lockstep automotive MCU + HSM *(illustrative selection from catalogue)* | Lockstep core + external watchdog for ASIL-D; HSM for secure boot, SecOC and certificate/key storage |
| Stack | AUTOSAR Classic Platform R24-11, CAN FD (PT-CAN) with E2E and SecOC, UDS on DoCAN/DoIP, ISO 15118-20 gate behind isolated EVCC | CP R24-11 E2E Transformer / E2E Library, SecOC, WdgM, Dem, DCM, FiM per [AUTOSAR_CP_SWS_E2ELibrary.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) and [AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf), accessed 2026-12-26 |
| Power / thermal envelope | 12 V nominal LV supply, 9–16 V functional range *(illustrative)*; 3–8 W typical / 12 W peak *(assumption)*; operating -40..+85 deg C board, cell sensing -30..+65 deg C *(illustrative)* | Must survive cold-crank dip on `PWR-LV-CRITICAL` per `REQ-PT-ENV-005`; hold-up capacitance *(assumption)*; HV-LV galvanic isolation per `REQ-PT-ENV-006` and UN R100 |
| Memory / CPU budget | 2–4 MB Flash, 256–512 KB RAM *(assumption)*; ASIL-D task set <= 60 percent CPU load at 10 ms cycle *(assumption)*; 10–30 percent headroom for OTA A/B slots *(assumption)* | Static allocation only; no dynamic memory in ASIL-D partition |
| Safety target | ASIL-D for cell-limit, isolation, HVIL and contactor functions *(illustrative pending OEM HARA)*; QM/ASIL-B for balancing and TLS gateway *(illustrative)* | ISO 26262-9 ASIL decomposition and FFI applied; ISO/TR 9968:2023 RESS context |

### 1.3 Variant applicability

Variants follow [01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md) and D1 allocation:

| Variant | `ECU-PT-BMS` configuration *(assumption)* | Active SWC set and calibration |
|---|---|---|
| `VAR-CEV-001` (Compact EV) | Single pack, 96–144 cells in series *(illustrative)*, 1–2 `ECU-PT-CMU` slaves, unidirectional DC charge only | All 3 safety SWCs active; `ChargeGate_Iso15118_SW` limited to unidirectional ISO 15118-20 DC and optional AC gate; passive balancing only |
| `VAR-PSUV-001` (Premium SUV) | Dual-pack or high-energy pack, 3–6 `ECU-PT-CMU` slaves *(illustrative)*, bidirectional V2G and 800 V class HV bus *(illustrative)* | All 4 SWCs active; bidirectional charge/discharge limits; active balancing; redundant Ethernet/TSN backbone and DoIP diagnostics; MACsec outside BMS safety island |
| `VAR-CVAN-001` (Commercial van) | Fleet duty cycle, high cycle count, depot charging, optional 24 V LV bus *(illustrative)* | SOH and SOH-based warranty counter emphasis; extended thermal derate table; simplified charging gate; UN R180 durability evidence logging |

**Trace:** `REQ-PT-CFG-001`, `REQ-PT-CFG-006`, `REQ-PT-ENV-005`, `REQ-PT-ENV-006`, `UC-PT-02`, `UC-PT-06`, `UC-PT-07`, `UC-PT-08`, `UC-PT-11`, `UC-PT-12`, `UC-PT-13`.

---

## 2. Use-Case Catalogue (`UC-BMS-01..08`)

| Use case | Actor | Trigger | Precondition | Postcondition | Safe state | Trace |
|---|---|---|---|---|---|---|
| `UC-BMS-01` Cell scan, SOC/SOH and power-limit publication | `ECU-PT-CMU`, `ECU-PT-VCU` | 10 ms periodic task *(illustrative)* | Chain CRC/counter valid; cell voltages and temperatures plausible | SOC, SOH, max charge/discharge kW on `PT_BMS_PowerLimits` with E2E Profile 4/1 | Freeze limits to zero, set propulsion-unavailable | `UC-PT-06`; `REQ-PT-FUN-004`, `REQ-PT-IF-002` |
| `UC-BMS-02` HV energisation and precharge | Driver, `ECU-PT-HV-JB`, `ECU-PT-MCU` | `IG_ON` / PEPS start request | Secure boot done; HVIL closed; IMD resistance above limit; no active DTC blocking start | Main contactors closed after DC-link convergence; `READY` asserted | Contactors open, active discharge on, precharge abort DTC | `UC-PT-02`; `REQ-PT-FUN-003` |
| `UC-BMS-03` Isolation fault and HVIL open containment | IMD, HVIL loop, pyrofuse | IMD resistance below threshold or HVIL interruption | HV bus energised or energising | Contactors opened within FTTI; driver tell-tale per UN R100 5.1.4.4 / 5.2.3 | Torque zero + contactor open + active discharge | `UC-PT-02`, `UC-PT-13`; `REQ-PT-SAF-002` |
| `UC-BMS-04` Cell overtemperature, overvoltage and thermal propagation warning | `ECU-PT-CMU`, `ECU-PT-TMS` | Cell limit breach or thermal propagation indicator | Cell channels valid; coolant circuit feedback available | Power derate, coolant request, UN R100 driver warning to allow egress | Contactors open; 5 min egress window where applicable per UN R100 6.15.1(a) | `UC-PT-08`; `REQ-PT-SAF-002`, `REQ-PT-ENV-006` |
| `UC-BMS-05` Plug-in DC charging and bidirectional energy handshake | EVSE, ISO 15118-20 EVCC gate | Plug connected, SLAC and TLS 1.3 mutual auth complete | Certificate chain valid; HVIL closed; insulation OK; charge limits computed | Authenticated charge setpoint forwarded to BMS current-limit supervisor | Stop charge, open charge contactors, log security event | `UC-PT-07`; `REQ-PT-SEC-004` |
| `UC-BMS-06` Cell balancing and SOH learning | `ECU-PT-CMU`, cell balancing circuitry | Rest or charge phase with delta above threshold *(illustrative)* | Cell voltages valid; temperature inside balancing window | Bleed/active transfer executed; SOH capacity estimate updated | Balancing inhibited on any cell plausibility fault | `UC-PT-06`; `REQ-PT-FUN-004` |
| `UC-BMS-07` Workshop diagnostics, signed calibration and OTA A/B rollback | Authorised tester, OTA backend | UDS `0x10 0x03` or signed update package | HV de-energised for contactor/afe routines; SecurityAccess passed | DID/RID readout, calibration write, A/B slot activation with anti-rollback | Roll back to last known-good slot; safe state retained | `UC-PT-12`; `REQ-PT-DIA-003`, `REQ-PT-SEC-005` |
| `UC-BMS-08` Cyber incident containment on charging or PT-CAN | Security monitor, gateway | SecOC/MACsec freshness failure, TLS alert or IDS event | HSM keys provisioned; freshness counters synchronised | Fail-silent frame rejection; security DTC and audit log | Reject unauthenticated commands; never open contactors on network command alone | `UC-PT-13`; `REQ-PT-SEC-006` |

---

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

## 4. V-Model Chain (`DOM` → `SWE.4`) with Paired `ATP` / `STP` / `ITP` / `UTP`

Status gates follow the Spec Kit + v-model ID schema (`REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP`) described in [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md); local toolchain files are referenced in plain code (`spec-kit-v-model` v0.7.2, `.specify/`, `.opencode/`, `Task.md`, `docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`) and are never linked from published Markdown.

| Level | Artifact / ID | Requirement or design statement | Traced REQ IDs | Paired test artifact | Verification focus | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-BMS-001` | HV RESS shall protect occupants from shock, fire and thermal propagation: UN R100 05 series, UN R10, UN R180 battery durability | `REQ-PT-BMS-SAF-001`, `REQ-PT-BMS-ENV-001`, `REQ-PT-BMS-ENV-004` | `ATP-BMS-003` | Regulatory conformance and safety-goal completeness | **Status**: Approved |
| `SYS.1` | `SYS1-BMS-001` | Safety Goal `SG-PT-002`: HV bus shall not remain energised on isolation fault, HVIL open, contactor weld or cell overtemperature; driver warning on REESS control failure per UN R100 5.2.3 / 6.13 | `REQ-PT-BMS-SAF-001`, `REQ-PT-BMS-SAF-005` | `ATP-BMS-002` | HARA coverage (S/E/C), FTTI, safe state | **Status**: Approved |
| `SYS.1` | `SYS1-BMS-002` | Vehicle-level charging function shall authenticate EVSE with ISO 15118-20 TLS 1.3 mutual X.509 and bound charge power to BMS limits | `REQ-PT-BMS-SEC-003`, `REQ-PT-BMS-CFG-001` | `ATP-BMS-001` | Use-case and security-goal validation | **Status**: Approved |
| `SYS.2` | `SYS2-BMS-001` | Allocate 10 ms *(illustrative)* cell scan, E2E-protected `PT_BMS_PowerLimits` and hardware HVIL/IMD interrupt to `ECU-PT-BMS` with `ECU-PT-CMU`, `ECU-PT-HV-JB` interfaces | `REQ-PT-BMS-PERF-001`, `REQ-PT-BMS-IF-001`, `REQ-PT-BMS-IF-002` | `STP-BMS-001` | TSR allocation, timing budget, FFI boundary | **Status**: Approved |
| `SYS.2` | `SYS2-BMS-002` | Allocate precharge supervision, contactor-weld detection and active-discharge request to BMS+HV-JB with independent pyrofuse path | `REQ-PT-BMS-FUN-003`, `REQ-PT-BMS-SAF-002`, `REQ-PT-BMS-PERF-003` | `STP-BMS-002` | Fault injection on HVIL, IMD, DC-link | **Status**: Approved |
| `SYS.2` | `SYS2-BMS-003` | Bind signed variant configuration at boot; inhibit `READY` on pack/inverter/HPC limit mismatch | `REQ-PT-BMS-CFG-001`..`003` | `STP-BMS-003` | Variant matrix and config-signature tests | **Status**: Approved |
| `SYS.2` | `SYS2-BMS-004` | Terminate ISO 15118-20 TLS in isolated gateway with SecOC on CAN FD and HSM key storage | `REQ-PT-BMS-SEC-001`..`005` | `STP-BMS-004` | TARA, SecOC freshness, TLS profile tests | **Status**: Approved |
| `HWE` | `HWE-BMS-001` | Dual-channel contactor drive with independent read-back, HVIL hardware interrupt, IMD analog front end, isolation barrier, external watchdog and hold-up supply | `REQ-PT-BMS-PERF-002`, `REQ-PT-BMS-IF-003`, `REQ-PT-BMS-ENV-003`, `REQ-PT-BMS-ENV-004` | `STP-BMS-005` | FMEDA, EMC, LV 124/ISO 16750, isolation test | **Status**: Approved |
| `SWE.1` | `SWE1-BMS-001` | Software safety requirements: E2E CRC/counter/timeout check on all safety signals, dual-inverted safety enable, Dem reporting and de-rating law | `REQ-PT-BMS-FUN-002`, `REQ-PT-BMS-SAF-003`, `REQ-PT-BMS-DIA-002` | `ITP-BMS-001`, `UTP-BMS-001` | SSR bidirectional trace, E2E fault injection | **Status**: Approved |
| `SWE.2` | `SWE2-BMS-001` | Partition 4 SWCs on AUTOSAR CP R24-11: `CellMon_SocSoh_SW`, `HvSafety_Contactor_SW`, `ThermalBalance_Diag_SW`, `ChargeGate_Iso15118_SW`; RTE/VFB, E2E Transformer, SecOC, WdgM, Dem/DCM | `REQ-PT-BMS-SAF-004`, `REQ-PT-BMS-IF-004`, `REQ-PT-BMS-SEC-002` | `ITP-BMS-003` | FFI, CPU/WCET budget, WdgM supervision | **Status**: Approved |
| `SWE.3` | `SWE3-BMS-001` | Module design: `CellScan_Run`, `SocEst_Run`, `Precharge_Run`, `Isolation_Run`, `Balancing_Run`, `DiagServ_Run`, `ChargeGate_Run` with state machines and error return codes | `REQ-PT-BMS-PERF-003`, `REQ-PT-BMS-DIA-003`, `REQ-PT-BMS-FUN-004` | `UTP-BMS-002`, `UTP-BMS-003` | Control-flow, debounce, boundary values | **Status**: Approved |
| `SWE.4` | `SWE4-BMS-001` | Code-level patterns: static allocation, bounded loops, MISRA C:2025 / CERT C, dual-inverted enable words, E2E check before use, Dem event reporting, no dynamic memory in ASIL-D | `REQ-PT-BMS-SAF-004`, `REQ-PT-BMS-SEC-004` | `UTP-BMS-004` | Unit test MC/DC, static analysis, compiler warnings | **Status**: Approved |

**Bidirectional closure:** `ATP` verifies `DOM`/`SYS.1` intent against regulation and HARA; `STP` verifies `SYS.2`/`HWE` allocation and hardware safety mechanisms; `ITP` verifies `SWE.1`/`SWE.2` integration, E2E, SecOC and UDS; `UTP` verifies `SWE.3`/`SWE.4` runnables and defensive code. Every `ATP`/`STP`/`ITP`/`UTP` ID links upward to a `REQ` row and downward to a test case ID; reverse links are maintained in the traceability matrix of the flagship spec set.

```mermaid
flowchart LR
    DOM["DOM BMS 001"] --> SYS1["SYS1 BMS 001"]
    SYS1 --> SYS2["SYS2 BMS 001 to 004"]
    SYS2 --> HWE["HWE BMS 001"]
    SYS2 --> SWE1["SWE1 BMS 001"]
    SWE1 --> SWE2["SWE2 BMS 001"]
    SWE2 --> SWE3["SWE3 BMS 001"]
    SWE3 --> SWE4["SWE4 BMS 001"]
    ATP["ATP BMS 001 to 003"] -. verifies .-> SYS1
    STP["STP BMS 001 to 005"] -. verifies .-> SYS2
    STP -. verifies .-> HWE
    ITP["ITP BMS 001 to 004"] -. verifies .-> SWE2
    UTP["UTP BMS 001 to 004"] -. verifies .-> SWE4
```

---

## 5. ECU Context and Software Architecture

```mermaid
flowchart TD
    VEH["Vehicle energy request and driver IG_ON"] --> VCU["ECU PT VCU"]
    VEH --> EVSE["EVSE ISO 15118 20"]
    EVSE --> GATE["ChargeGate_Iso15118_SW"]
    GATE --> BMS["ECU PT BMS ASIL D master"]
    BMS --> CMU["ECU PT CMU n slaves"]
    BMS --> JB["ECU PT HV JB contactors"]
    JB --> PACK["HV battery pack and HVIL"]
    BMS --> MCU["ECU PT MCU inverter"]
    BMS --> TMS["ECU PT TMS thermal"]
    BMS --> DEM["Dem and DCM UDS DoIP"]
    DEM --> TESTER["Authorised workshop tester"]
```

```mermaid
flowchart LR
    subgraph APP["AUTOSAR CP R24-11 Application Layer"]
        SWC1["CellMon_SocSoh_SW ASIL D"]
        SWC2["HvSafety_Contactor_SW ASIL D"]
        SWC3["ThermalBalance_Diag_SW ASIL B D"]
        SWC4["ChargeGate_Iso15118_SW QM B"]
    end
    subgraph RTE["RTE and VFB with E2E Transformer"]
        E2E["E2E Library Profile 4 and 1"]
        SECOC["SecOC MAC and freshness"]
    end
    subgraph BSW["Basic Software"]
        WDGM["WdgM alive and logical"]
        DEM["Dem and DCM"]
        COM["CAN FD COM and PduR"]
        HSM["HSM secure boot and keys"]
    end
    subgraph HW["Hardware"]
        AFE["Isolated CMU chain"]
        HVIL["HVIL and IMD inputs"]
        DRV["Dual contactor driver and read-back"]
        WDG["External watchdog"]
    end
    SWC1 --> E2E
    SWC2 --> HVIL
    SWC2 --> DRV
    SWC3 --> DEM
    SWC4 --> SECOC
    SWC1 --> WDGM
    SWC2 --> WDGM
    E2E --> COM
    SECOC --> COM
    WDGM --> WDG
    DEM --> COM
    HSM --> SECOC
    AFE --> SWC1
```

```mermaid
stateDiagram-v2
    [*] --> LV_BOOT
    LV_BOOT --> INIT_CHECK : secure_boot_and_config_ok
    LV_BOOT --> SAFE_STATE : boot_or_signature_fail
    INIT_CHECK --> HV_PRECHARGE : hv_request_and_all_interlocks_ok
    INIT_CHECK --> SAFE_STATE : imd_or_hvil_or_cell_fault
    HV_PRECHARGE --> READY : dclink_converged
    HV_PRECHARGE --> SAFE_STATE : precharge_timeout
    READY --> CHARGING : iso15118_session_authenticated
    READY --> DRIVE : vcu_ready_handshake
    CHARGING --> READY : charge_session_stopped
    DRIVE --> DERATE : thermal_or_power_limit
    DERATE --> DRIVE : limits_recovered
    DRIVE --> SAFE_STATE : asil_d_fault
    CHARGING --> SAFE_STATE : isolation_or_tls_fault
    DERATE --> SAFE_STATE : cell_limit_breach
    SAFE_STATE --> INIT_CHECK : fault_cleared_and_service_reset
    SAFE_STATE --> [*]
```

**Trace:** `REQ-PT-BMS-SAF-005`, `REQ-PT-BMS-IF-001`, `REQ-PT-BMS-SAF-003`, `UC-BMS-01`..`UC-BMS-05`.

---

## 6. Per-SWC Design (4 SWCs)

Each SWC specifies block architecture, decision flowchart, sequence diagram, state or timing view, inputs/outputs, scheduling, calibration parameters, failure modes and DTC/UDS handling.

### 6.1 SWC-1 `CellMon_SocSoh_SW` — Cell Monitoring & SOC/SOH Estimation

**ASIL:** D *(illustrative)* · **Function:** acquire cell voltages/temperatures from `ECU-PT-CMU`, validate chain integrity and plausibility, estimate SOC/SOH, compute charge/discharge power limits, publish `PT_BMS_PowerLimits`.

#### Block architecture

```mermaid
flowchart LR
    subgraph CMU_IN["Acquisition"]
        CHAIN["CMU IsoSPI chain"]
        CRC["CRC and counter check"]
        PLAUS["Range and delta plausibility"]
    end
    subgraph EST["Estimation"]
        COUL["Coulomb counter"]
        OCV["OCV SOC fusion"]
        SOH["SOH capacity estimator"]
        LIMIT["Power limit solver"]
    end
    subgraph OUT["Publication"]
        E2E["E2E Profile 4 protect"]
        RTE["RTE write PT_BMS_PowerLimits"]
        DEM["Dem cell fault events"]
    end
    CHAIN --> CRC --> PLAUS --> COUL --> OCV --> SOH --> LIMIT --> E2E --> RTE
    PLAUS --> DEM
    LIMIT --> DEM
```

#### Decision flowchart

```mermaid
flowchart TD
    START["CellScan_Run 10 ms"] --> CHK["Chain CRC and counter valid"]
    CHK -->|no| SAFE["Freeze limits to zero and Dem event"]
    CHK -->|yes| RANGE["All cell mV and deg C in calibrated range"]
    RANGE -->|no| LIMIT["Derate or open contactors per severity"]
    RANGE -->|yes| DELTA["Cell delta below limit"]
    DELTA -->|no| BAL["Request balancing and cap power"]
    DELTA -->|yes| EST["Update SOC SOH and power limits"]
    EST --> E2E["E2E protect and publish"]
    BAL --> E2E
    LIMIT --> DEM["Report DTC and freeze frame"]
    SAFE --> DEM
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant CMU as "ECU PT CMU"
    participant RTE as "RTE and E2E Transformer"
    participant SWC as "CellMon_SocSoh_SW"
    participant DEM as "Dem and DCM"
    participant VCU as "ECU PT VCU"
    CMU->>RTE: "CellV and CellTemp with chain CRC and counter"
    RTE->>SWC: "Checked I signals and E2E status"
    alt E2E or plausibility fail
        SWC->>DEM: "Report cell fault and freeze frame"
        SWC->>RTE: "Power limits zero"
        RTE->>VCU: "E2E protected zero power limits"
    else data valid
        SWC->>SWC: "Coulomb count and OCV fusion and SOH update"
        SWC->>RTE: "Charge and discharge kW SOC SOH max cell temp"
        RTE->>VCU: "PT_BMS_PowerLimits E2E Profile 4"
    end
```

#### State / timing view (10 ms task cage)

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> ACQUIRE : tick_10ms
    ACQUIRE --> VALIDATE : frame_received
    VALIDATE --> ESTIMATE : crc_and_plausibility_ok
    VALIDATE --> FAULT : crc_or_range_error
    ESTIMATE --> PUBLISH : limits_computed
    PUBLISH --> IDLE : e2e_protected
    FAULT --> IDLE : zero_limits_published
```

| Aspect | Specification |
|---|---|
| Inputs | `CMU_CellV[1..N]` mV, `CMU_CellTemp[1..M]` deg C, `PackCurrent_A` A, `IMD_Resistance` kOhm *(illustrative unit)*, `E2E_Status` |
| Outputs | `PT_BMS_PowerLimits` (charge/discharge kW, pack V, SOC %, max cell deg C), `CellDelta_mV`, `SOH_pct`, `CellFault_Flag` |
| Scheduling | 10 ms periodic *(illustrative)* on ASIL-D core; WCET 3 ms *(assumption)*; E2E checked via RTE transformer before read; WdgM alive supervision 10 ms *(illustrative)* |
| Calibration | `CellV_Min_mV`, `CellV_Max_mV`, `CellDelta_Warn_mV`, `Temp_Max_degC`, `SOC_OcvBlend_Gain`, `SOH_Ah_Nominal`, `PowerLimit_Derate_Tau_ms` — all *(illustrative)*, bound to signed variant dataset `REQ-PT-BMS-CFG-002` |
| Failure modes | Open sense wire, AFE ADC stuck-at, chain CRC/counter break, coulomb-current offset drift, OCV hysteresis error, cell delta ribbon growth |
| DTC / UDS | `P0A80` Replace Charge Pack (cell delta), `P0AFA` HV battery voltage too low *(illustrative)*, `U0293` Lost communication with HV battery monitor; DID `0xF40A` SOC, `0xF40B` cell delta; RID `0x0302` AFE balancing test in `SERVICE` only |

### 6.2 SWC-2 `HvSafety_Contactor_SW` — HV Safety, Contactor & Isolation Supervision

**ASIL:** D *(illustrative)* · **Function:** HVIL and IMD supervision, precharge sequence, main/charge contactor command with dual-inverted safety enable, weld detection, active-discharge request and pyrofuse escalation.

#### Block architecture

```mermaid
flowchart LR
    subgraph SENS["Hardware inputs"]
        HVIL["HVIL dual input"]
        IMD["IMD resistance"]
        DCLINK["DC link and contactor voltage"]
    end
    subgraph SAFE["ASIL D supervision"]
        ISOL["Isolation debounce"]
        PRECH["Precharge supervisor"]
        WELD["Weld detection"]
        ENABLE["Dual inverted safety enable"]
    end
    subgraph OUT["Actuator path"]
        DRV["Dual contactor driver"]
        RDBK["Independent read-back"]
        PYRO["Pyrofuse escalation"]
        DIS["Active discharge request"]
    end
    HVIL --> ENABLE
    IMD --> ISOL --> ENABLE
    DCLINK --> PRECH --> ENABLE
    DCLINK --> WELD --> PYRO
    ENABLE --> DRV --> RDBK --> WELD
    ENABLE --> DIS
    WELD --> PYRO
```

#### Decision flowchart

```mermaid
flowchart TD
    REQ["HV energisation request"] --> IL["HVIL closed and IMD above threshold"]
    IL -->|no| OPEN["Contactors open and active discharge on"]
    IL -->|yes| PRE["Command precharge contactor"]
    PRE --> CONV["DC link converged before timeout"]
    CONV -->|no| OPEN
    CONV -->|yes| MAIN["Close main contactors with dual enable"]
    MAIN --> RDBK["Read-back matches command"]
    RDBK -->|no| FAULT["Contactor fault and safe state"]
    RDBK -->|yes| MON["Monitor HVIL IMD and weld voltage"]
    MON -->|weld over 100 ms| PYRO["Pyrofuse path and DTC"]
    MON -->|isolation or HVIL fault| OPEN
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant DRV as "Driver IG_ON"
    participant BMS as "HvSafety_Contactor_SW"
    participant JB as "ECU PT HV JB"
    participant IMD as "IMD and HVIL hardware"
    participant MCU as "ECU PT MCU"
    DRV->>BMS: "HV energisation request"
    BMS->>IMD: "Read HVIL and isolation resistance"
    alt interlock or isolation fail
        BMS->>JB: "Contactors open and active discharge"
        BMS->>DRV: "READY inhibited and tell-tale"
    else interlocks valid
        BMS->>JB: "Precharge contactor close with dual enable"
        JB->>MCU: "DC link ramp"
        MCU-->>BMS: "DC link voltage feedback"
        BMS->>JB: "Main contactors close after convergence"
        JB-->>BMS: "Independent contactor read-back"
        BMS->>DRV: "READY asserted"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> OPEN_SAFE
    OPEN_SAFE --> PRECHARGE : hv_request_and_interlocks_ok
    PRECHARGE --> CLOSED : dclink_converged
    PRECHARGE --> OPEN_SAFE : timeout_or_imd_fault
    CLOSED --> WELD_CHECK : contactor_open_commanded
    WELD_CHECK --> OPEN_SAFE : readback_open_and_voltage_fell
    WELD_CHECK --> PYRO_FIRE : voltage_near_dclink_over_100ms
    CLOSED --> OPEN_SAFE : hvil_open_or_cell_fault
    PYRO_FIRE --> OPEN_SAFE : pyrofuse_confirmed
```

| Aspect | Specification |
|---|---|
| Inputs | Hardware HVIL dual input, IMD resistance, DC-link voltage, contactor sense voltage, `CellFault_Flag`, `READY_Request`, `Charge_Allow` from `ChargeGate_Iso15118_SW` |
| Outputs | Dual-channel contactor enable words (`Enable_A`, inverted `Enable_B`), precharge command, active-discharge request, pyrofuse trigger, `HV_State`, `PropulsionUnavailable_Flag` |
| Scheduling | 2 ms *(illustrative)* ASIL-D cyclic + hardware interrupt for HVIL within 10 ms *(illustrative)*; weld debounce 100 ms *(illustrative)*; WCET 1.5 ms *(assumption)*; external watchdog service only after all safety runnables pass |
| Calibration | `IMD_Threshold_kOhm` (sourced floor 100 ohm/V per UN R100), `HVIL_Debounce_ms`, `Precharge_Timeout_ms = 500` *(illustrative)*, `Weld_Debounce_ms = 100` *(illustrative)*, `DCLink_Converge_pct` *(illustrative)* |
| Failure modes | Stuck-closed contactor weld, precharge resistor overload, HVIL bypass, IMD measurement drift, dual-enable stuck-at, read-back ADC fault, active-discharge path open |
| DTC / UDS | `P0AA6` High Voltage Isolation Fault, `P0A93` HV battery cooling system performance *(thermal follow-on)*, `P1A01` Contactor weld *(illustrative)*, `P1A02` Precharge timeout *(illustrative)*; RID `0x0301` contactor test only in `SERVICE` with HV de-energised |

### 6.3 SWC-3 `ThermalBalance_Diag_SW` — Thermal, Balancing & Diagnostics

**ASIL:** B for balancing and diagnostics, with ASIL-D thermal trip forwarding to `HvSafety_Contactor_SW` *(illustrative decomposition per ISO 26262-9)* · **Function:** thermal model and derate, balancing scheduler, UN R100 driver warning, UDS DID/RID/DTC services and freeze-frame storage.

#### Block architecture

```mermaid
flowchart LR
    subgraph THERM["Thermal and balancing"]
        TMOD["Thermal model"]
        DERATE["Derate and coolant request"]
        BAL["Balancing scheduler"]
    end
    subgraph DIAG["Diagnostics"]
        FIM["FiM fault masking"]
        DEM["Dem event and freeze frame"]
        DCM["DCM UDS handler"]
        WARN["UN R100 tell-tale driver"]
    end
    TMOD --> DERATE --> FIM
    BAL --> FIM
    FIM --> DEM --> WARN
    DCM --> DEM
    DCM --> BAL
    DERATE -->|thermal trip| CONT["HvSafety_Contactor_SW"]
```

#### Decision flowchart

```mermaid
flowchart TD
    TICK["Thermal task 20 ms"] --> TH["Max cell temp above derate threshold"]
    TH -->|yes| COOL["Request coolant flow and derate power"]
    TH -->|no| BALCHK["Cell delta above balance threshold"]
    COOL --> CRIT["Temperature above trip threshold"]
    CRIT -->|yes| TRIP["Forward ASIL D thermal trip"]
    CRIT -->|no| BALCHK
    BALCHK -->|yes and in window| BALON["Enable balancing for selected cells"]
    BALCHK -->|no| BALOFF["Inhibit balancing"]
    BALON --> DEM["Log events and update SOH counter"]
    BALOFF --> DEM
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant TMS as "ECU PT TMS"
    participant SWC as "ThermalBalance_Diag_SW"
    participant DEM as "Dem and DCM"
    participant SAF as "HvSafety_Contactor_SW"
    participant TEST as "Workshop tester"
    SWC->>TMS: "Coolant flow and fan setpoint request"
    TMS-->>SWC: "Coolant temperature and flow feedback"
    alt thermal propagation indicator
        SWC->>SAF: "ASIL D thermal trip to open contactors"
        SWC->>DEM: "Store thermal DTC and freeze frame"
        DEM->>TMS: "UN R100 driver warning to allow egress"
    else normal derate
        SWC->>DEM: "Update derate event counter"
    end
    TEST->>DEM: "UDS 0x22 DID 0xF40B read cell delta"
    DEM-->>TEST: "Cell delta and freeze frame"
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> NORMAL
    NORMAL --> BALANCING : delta_above_threshold_and_window_ok
    BALANCING --> NORMAL : delta_below_threshold
    NORMAL --> DERATING : temp_above_derate
    BALANCING --> DERATING : temp_above_derate
    DERATING --> NORMAL : temp_recovered
    DERATING --> THERMAL_TRIP : temp_above_trip
    THERMAL_TRIP --> NORMAL : service_reset_and_hv_deenergised
```

| Aspect | Specification |
|---|---|
| Inputs | `CMU_CellTemp[1..M]`, `CMU_CellV[1..N]`, coolant inlet/outlet deg C, `HV_State`, UDS request from DCM, `SOH_pct` |
| Outputs | Coolant/pump request to `ECU-PT-TMS`, balancing channel enables to `ECU-PT-CMU`, `ThermalTrip_Req`, Dem events, DID/RID responses, tell-tale command |
| Scheduling | 20 ms thermal task *(illustrative)*, 100 ms *(illustrative)* balancing scheduler; UDS handled in DCM main function with 5 ms *(illustrative)* polling; WCET 2 ms *(assumption)* |
| Calibration | `Derate_Start_degC`, `Thermal_Trip_degC`, `Balance_Start_mV`, `Balance_Max_Temp_degC`, `Prop_Warning_Timer_min = 5` *(sourced UN R100 6.15.1(a) condition)* — remaining *(illustrative)* |
| Failure modes | Coolant flow loss, sensor bias, balancing MOSFET stuck-on, over-discharge of a cell during bleed, DTC memory full, UDS session timeout |
| DTC / UDS | `P0A80` cell delta, `P0A93` cooling system performance, `P1A10` thermal propagation warning *(illustrative)*; services `0x10`, `0x22`, `0x2E`, `0x31`, `0x19`, `0x14`; DID `0xF190`/`0xF195`/`0xF18C`/`0xF40A`/`0xF40B`; RID `0x0302` |

### 6.4 SWC-4 `ChargeGate_Iso15118_SW` — ISO 15118-20 Charging Gate and Security Boundary

**ASIL:** QM / ASIL-B interface supervision *(illustrative)*, separated from ASIL-D contactor drive by FFI and a signed rate-limited gateway · **Function:** validate TLS 1.3 mutual authentication context from the EVCC, map authenticated charge limits into BMS-safe bounds, enforce SecOC freshness on CAN FD, and contain replay/spoof attempts.

#### Block architecture

```mermaid
flowchart LR
    subgraph SEC["Isolated QM gateway"]
        TLS["EVCC TLS 1.3 context"]
        CERT["X509 chain and revocation status"]
        RATE["Rate and range limiter"]
        SECOC["SecOC freshness check"]
    end
    subgraph BOUND["Signed gateway to ASIL D"]
        SIGN["Signed charge setpoint"]
        GATE["BMS charge allow"]
        AUDIT["Security event log"]
    end
    TLS --> CERT --> RATE --> SIGN --> GATE
    SECOC --> RATE
    RATE --> AUDIT
```

#### Decision flowchart

```mermaid
flowchart TD
    PLUG["Plug connected and SLAC complete"] --> TLS["TLS 1.3 mutual auth and certificate valid"]
    TLS -->|no| ABORT["Abort session and log security DTC"]
    TLS -->|yes| FRESH["SecOC freshness and counter valid"]
    FRESH -->|no| ABORT
    FRESH -->|yes| LIMIT["Setpoint within BMS charge and discharge envelope"]
    LIMIT -->|no| CLAMP["Clamp to BMS limits and warn EVSE"]
    LIMIT -->|yes| ALLOW["Forward signed charge allow"]
    CLAMP --> ALLOW
    ALLOW --> STOP["Session stop or fault stops charge"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant EVSE as "EVSE SECC"
    participant EVCC as "EVCC TLS stack"
    participant GATE as "ChargeGate_Iso15118_SW"
    participant SAF as "HvSafety_Contactor_SW"
    participant DEM as "Dem and DCM"
    EVSE->>EVCC: "SLAC and SDP and TLS 1.3 mutual auth"
    EVCC->>GATE: "Authenticated session context and charge setpoint"
    GATE->>GATE: "Check certificate profile and SecOC freshness"
    alt authentication or freshness fail
        GATE->>DEM: "Log security event DTC"
        GATE->>SAF: "Charge allow false"
    else authenticated and bounded
        GATE->>SAF: "Signed bounded charge allow"
        SAF->>EVSE: "Charge contactors closed after precharge"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> NO_SESSION
    NO_SESSION --> TLS_HANDSHAKE : plug_connected
    TLS_HANDSHAKE --> AUTHENTICATED : mutual_tls_and_cert_ok
    TLS_HANDSHAKE --> BLOCKED : tls_or_cert_fail
    AUTHENTICATED --> CHARGE_ALLOWED : setpoint_within_bms_envelope
    AUTHENTICATED --> BLOCKED : freshness_or_range_fail
    CHARGE_ALLOWED --> NO_SESSION : session_stopped
    BLOCKED --> NO_SESSION : retry_after_cooldown
```

| Aspect | Specification |
|---|---|
| Inputs | EVCC session context, X.509 chain status, `PT_BMS_PowerLimits`, SecOC freshness value, IDS alert, variant bidirectional flag |
| Outputs | `Charge_Allow`, bounded charge/discharge kW setpoint, security event counter, audit log |
| Scheduling | 50 ms *(illustrative)* gateway task on QM partition; TLS handshake handled by EVCC; no Ethernet or TLS in ASIL-D task cage |
| Calibration | `TLS_Profile = ISO 15118-20 TLS 1.3`, `Cipher = TLS_AES_256_GCM_SHA384`, `Curve = secp521r1` *(sourced from CharIN TLS guide)*, `Auth_Fail_Threshold` *(illustrative)*, `Gateway_Rate_Limit_ms` *(illustrative)* |
| Failure modes | TLS version/curve mismatch with older EVSE, certificate revocation check failure, replayed setpoint, SecOC counter desync, gateway flooding |
| DTC / UDS | `U0100` Lost communication with ECM/VCU *(gateway timeout)*, `P1A20` Charging authentication failed *(illustrative)*, `B1A00` Security event counter overflow *(illustrative)*; audit readable via UDS `0x19` and security log DID *(illustrative)* |

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC | Condition | Detection SWC | Safe state | UDS service / DID / RID |
|---|---|---|---|---|
| `P0A80` | Cell voltage delta above calibrated threshold *(illustrative)* | `CellMon_SocSoh_SW`, `ThermalBalance_Diag_SW` | Derate then contactor open | `0x19`, `0x22` DID `0xF40B`, freeze frame |
| `P0AA6` | HV isolation resistance below UN R100 100 ohm/V floor | `HvSafety_Contactor_SW` | Contactors open + active discharge + tell-tale | `0x19`, `0x14` |
| `P0A93` | Thermal management performance insufficient | `ThermalBalance_Diag_SW` | Charge/discharge derate | `0x19`, `0x22` |
| `U0100` | Lost communication with `ECU-PT-VCU` | `ChargeGate_Iso15118_SW`, `CellMon_SocSoh_SW` | Reject setpoints; zero power limits | `0x19`, freeze frame |
| `U0293` | Lost communication with `ECU-PT-CMU` chain | `CellMon_SocSoh_SW` | Freeze limits to zero; open contactors | `0x19`, RID `0x0302` blocked |
| `P1A01` | Contactor weld detected > 100 ms *(illustrative)* | `HvSafety_Contactor_SW` | Pyrofuse path + propulsion unavailable | `0x19`, RID `0x0301` in `SERVICE` |
| `P1A02` | Precharge timeout > 500 ms *(illustrative)* | `HvSafety_Contactor_SW` | Precharge abort, contactors open | `0x19`, `0x31` `0x0301` |
| `P1A20` | Charging authentication or freshness failure *(illustrative)* | `ChargeGate_Iso15118_SW` | Charge allow false, security audit log | `0x19`, SecurityAccess `0x27` |

---

## 8. Reality Cross-Check

1. **ISO 26262 scope boundary for a BMS.** [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) explicitly states that the standard does not address hazards related to electric shock, fire, smoke, heat, radiation, toxicity, flammability, reactivity, corrosion, release of energy and similar hazards *unless directly caused by malfunctioning behaviour of safety-related E/E systems*. A BMS safety case therefore cannot rest on ISO 26262 alone: UN R100 (HV shock, overcharge/over-discharge/overcurrent, thermal propagation, driver warning) and cell-level non-E/E safety measures must be combined. [ISO/TR 9968:2023](https://www.iso.org/standard/83638.html) provides the informative RESS framework explicitly covering BMS, cells, harnesses and connectivity, and confirms that non-E/E product safety requirements must be fulfilled by the other technologies themselves. This dossier reflects that split via `REQ-PT-BMS-SAF-001`, `REQ-PT-BMS-ENV-004` and the separate QM charging gateway.
2. **UN R100 05 series and thermal propagation.** The 05 series draft supplement 2 ([GRSP-79-14.pdf](https://unece.org/sites/default/files/2026-05/GRSP-79-14.pdf)) and adopted amendments ([ECE-TRANS-WP.29-2026-49e.pdf](https://unece.org/sites/default/files/2026-02/ECE-TRANS-WP.29-2026-49e.pdf)) require a driver warning on operational failure of REESS controls (5.2.3, 6.13), an on-board isolation resistance monitoring confirmation (5.1.4.4, Annex 6), 100 ohm/V isolation resistance for HV REESS (6.4.1.3(c2) alternative), and a 5-minute warning window prior to hazardous situation or 2-hour non-propagation for thermal propagation (6.15.1). The 2 kWh pack-capacity alternative (risk-management analysis only) applies to internally charged REESS. These are regulatory facts, unlike the illustrative 10 ms/20 ms software FTTI values in this dossier.
3. **ISO 15118-20 TLS interoperability reality.** [ISO 15118-20:2022](https://www.iso.org/standard/77845.html) mandates TLS 1.3 and mutual X.509 authentication for bidirectional power transfer; the [CharIN TLS implementation guide (2026-04-18)](https://www.charin.global/media/pages/technology/knowledge-base/03858ecdca-1779802496/20260418_charin_implementation_guide_for_tls_with_iso_15118_-_avoidance_and_handling_of_wrong_implementations_-2.pdf) reports field failures when dual TLS 1.3/1.2 ClientHello offers negotiate mismatched cipher suites and curves (`secp521r1` vs `secp256r1`), and recommends ISO 15118-2 with TLS 1.2 only, ISO 15118-20 with TLS 1.3 only, and ISO 15118-202 (ESDP) early capability exchange. Consequently `ChargeGate_Iso15118_SW` treats TLS alerts as recoverable session faults with cooldown rather than latching permanent propulsion blocking, while keeping the ASIL-D contactor path independent of EVCC availability.
4. **AUTOSAR CP R24-11 E2E caveat.** [AUTOSAR_CP_SWS_E2ELibrary.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) states that the E2E Library provides mechanisms adequate for ASIL D but that *an appropriate usage of the E2E Library alone is not sufficient*; the user must demonstrate error-detection capability for the specific network (bit error rate, node count, repetition rate, gateway). [AUTOSAR_CP_SWS_E2ETransformer.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) likewise warns that a receiver SWC ignoring E2E transformer return codes may consume corrupted data. `REQ-PT-BMS-SAF-003` and `UTP-BMS-001` therefore require explicit SWC-level validation of the return code, not merely configuration of the transformer.
5. **Security and watchdog reality.** [AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) specifies SecOC at the PduR layer with 128-bit MAC generation, truncation and freshness-counter synchronisation; [AUTOSAR_FO_RS_Safety.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf) requires WdgM to inherit the highest ASIL of supervised SWCs and to perform alive and logical supervision. The BMS implements both, with WdgM at ASIL-D *(illustrative)* and SecOC protecting CAN FD safety frames.
6. **EMC and environmental reality.** [R10r6am4e.pdf](https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf) states that UN R10 immunity levels contribute to the external environment considered for functional safety (note to 1.3), with ALSE 30 V/m over 90 percent of 20–2000 MHz and 10 V/m over 2000–6000 MHz, and ISO 7637-2 pulses -75 V, +37 V, +10 V on 12 V systems. [ISO 16750-1:2023](https://www.iso.org/standard/77578.html) and [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) cover voltage class B installations and electrical loads but explicitly exclude EMC, so UN R10 must be cited separately.
7. **Contradictions and gaps versus the 153-ID catalogue.** The catalogue lists `ECU-PT-BMS` as `EDGE-LOCAL` / `AURIX / S32K3` / `ASIL-D` / `EDGE`, consistent with `G1`. However, the catalogue does not allocate: (a) a dedicated insulation-resistance measurement front end or UN R100 Annex 6 confirmation procedure; (b) an explicit pyrofuse interface to `ECU-PT-HV-JB`; (c) the separate QM EVCC that must terminate ISO 15118-20 TLS; (d) pack-chemistry-specific SOC/SOH calibration ownership. Open calibration ledger: `IMD_Threshold_kOhm`, `CellV_Min/Max_mV`, `Derate_Start_degC`, `Thermal_Trip_degC`, `Precharge_Timeout_ms`, `Weld_Debounce_ms`, `SOC_OcvBlend_Gain` and `Auth_Fail_Threshold` remain OEM- and cell-supplier-specific *(illustrative)* and require signed dataset sign-off before `**Status**: Approved` production release.

---
`ECU-PT-BMS` design and DTC coverage respond to `G4-001`, `G4-002`, `G4-003`, `G4-004`, `G4-021`, `G4-029` and `G2-011` on SoC/SoH drift, cell balancing, voltage accuracy and runaway detection.

## 9. References

All sources accessed **2026-12-26**:

1. ISO 26262-3:2018, Road vehicles — Functional safety — Part 3: Concept phase — https://www.iso.org/standard/68385.html (accessed 2026-12-26)
2. ISO/TR 9968:2023, Application of ISO 26262 to generic rechargeable energy storage systems for new energy vehicles — https://www.iso.org/standard/83638.html (accessed 2026-12-26)
3. ISO 26262-9:2018, ASIL-oriented and safety-oriented analyses — https://www.iso.org/standard/68391.html (accessed 2026-12-26)
4. ISO 15118-20:2022, Vehicle to grid communication interface — Part 20 — https://www.iso.org/standard/77845.html (accessed 2026-12-26)
5. CharIN, Implementation guide for TLS with ISO 15118: avoidance and handling of wrong implementations, v1.0, 2026-04-18 — https://www.charin.global/media/pages/technology/knowledge-base/03858ecdca-1779802496/20260418_charin_implementation_guide_for_tls_with_iso_15118_-_avoidance_and_handling_of_wrong_implementations_-2.pdf (accessed 2026-12-26)
6. UNECE, UN Regulation No. 100, 05 series of amendments, supplement 2 proposal (GRSP-79-14, June 2026) — https://unece.org/sites/default/files/2026-05/GRSP-79-14.pdf (accessed 2026-12-26)
7. UNECE, ECE/TRANS/WP.29/2026/49e, amendments to UN R100 including 5.1.4.4 and 6.4.1.3(c2) — https://unece.org/sites/default/files/2026-02/ECE-TRANS-WP.29-2026-49e.pdf (accessed 2026-12-26)
8. UNECE, UN Regulation No. 100, 04 series amendment 1 (R100r4a1e) — https://unece.org/sites/default/files/2025-08/R100r4a1e..pdf (accessed 2026-12-26)
9. AUTOSAR CP R24-11, Specification of SW-C End-to-End Communication Protection Library — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf (accessed 2026-12-26)
10. AUTOSAR CP R24-11, Specification of Module E2E Transformer — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf (accessed 2026-12-26)
11. AUTOSAR CP R24-11, Specification of Secure Onboard Communication — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
12. AUTOSAR FO R24-11, Safety Requirements for Classic and Adaptive Platform — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf (accessed 2026-12-26)
13. ISO 14229-1:2026, Unified diagnostic services (UDS) — Part 1: Application layer — https://www.iso.org/standard/87962.html (accessed 2026-12-26)
14. UNECE, UN Regulation No. 10, 07 series amendment 4 (R10r6am4e) — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf (accessed 2026-12-26)
15. ISO 16750-1:2023 and ISO 16750-2:2023, Environmental conditions and testing for electrical and electronic equipment — https://www.iso.org/standard/77578.html and https://www.iso.org/standard/76119.html (accessed 2026-12-26)
16. ISO/SAE 21434:2021, Road vehicles — Cybersecurity engineering — https://www.iso.org/standard/70918.html (accessed 2026-12-26)
17. UNECE, UN R180 / UN GTR No. 22 battery durability (SOCE/SOCR) — https://unece.org/sites/default/files/2023-01/ECE_TRANS_180a22e.pdf (accessed 2026-12-26)

